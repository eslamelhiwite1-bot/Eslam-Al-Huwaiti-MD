import { initUser } from '../../lib/core/database.js'

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  let who
  let reason = ''

  if (m.quoted) {
    who = m.quotedSenderPN || m.quoted.sender
    reason = text ? text.trim() : 'من غير سبب'
  } else if (m.mentionedJid && m.mentionedJid[0]) {
    who = m.mentionedJidPN?.[0] || m.mentionedJid[0]
    reason = text ? text.replace(/@[0-9]+/g, '').trim() : ''
    reason = reason || 'من غير سبب'
  } else if (args[0]) {
    let number = args[0].replace(/[^0-9]/g, '')
    if (!number) throw `طريقة الاستخدام:\n${usedPrefix + command} @user [السبب]\n${usedPrefix + command} 20xxx [السبب]\nأو رد على رسالة الشخص بـ: *${usedPrefix + command} [السبب]*`
    who = number + '@s.whatsapp.net'
    reason = args.slice(1).join(' ').trim() || 'Tidak ada alasan'
  } else {
    throw `طريقة الاستخدام:\n${usedPrefix + command} @user [السبب]\n${usedPrefix + command} 20xxx [السبب]\nأو رد على رسالة الشخص بالأمر: *${usedPrefix + command} [السبب]*`
  }

  if (!who) throw 'المستخدم المستهدف مش موجود!'

  if (!who.includes('@')) who = who + '@s.whatsapp.net'

  let botNumber = (conn.user?.id || conn.user?.jid || '').split(':')[0].replace(/[^0-9]/g, '')
  let targetNumber = who.split('@')[0].replace(/[^0-9]/g, '')

  if (targetNumber === botNumber) {
    return conn.reply(m.chat, '❌ مينفعش أحظر البوت نفسه!', m)
  }

  let isTargetOwner = (global.owner || []).some(([ownerNum]) => ownerNum.replace(/[^0-9]/g, '') === targetNumber)
  if (isTargetOwner) {
    return conn.reply(m.chat, '❌ مينفعش أحظر أونر البوت!', m)
  }

  global.db.data.users = global.db.data.users || {}
  let user = global.db.data.users[who]
  if (!user) {
    user = initUser(who)
  }

  if (user.banned) {
    return conn.reply(m.chat, `⚠️ المستخدم @${targetNumber} محظور قبل كده.\n\nالسبب: ${user.banReason || 'من غير سبب'}`, m, {
      mentions: [who]
    })
  }

  user.banned = true
  user.banReason = reason

  let caption = `*\`BAN USER\`*

✿ Status  : Terbanned ❌
✿ User    : @${targetNumber}
✿ Alasan  : ${reason}

User ini tidak dapat menggunakan bot lagi sampai di-unban oleh Owner.`

  await conn.reply(m.chat, caption, m, {
    mentions: [who]
  })
}

handler.help = ['banuser <@user/رقم/رد> [السبب]', 'ban <@user/رقم/رد> [السبب]']
handler.tags = ['owner']
handler.command = /^(ban|banuser)$/i
handler.owner = true

export default handler
