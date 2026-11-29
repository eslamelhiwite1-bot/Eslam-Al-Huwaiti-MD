import { initUser } from '../../lib/core/database.js'

let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  let who

  if (m.quoted) {
    who = m.quotedSenderPN || m.quoted.sender
  } else if (m.mentionedJid && m.mentionedJid[0]) {
    who = m.mentionedJidPN?.[0] || m.mentionedJid[0]
  } else if (args[0]) {
    let number = args[0].replace(/[^0-9]/g, '')
    if (!number) throw `طريقة الاستخدام:\n${usedPrefix + command} @user\n${usedPrefix + command} 20xxx\nأو رد على رسالة الشخص بـ: *${usedPrefix + command}*`
    who = number + '@s.whatsapp.net'
  } else {
    throw `طريقة الاستخدام:\n${usedPrefix + command} @user\n${usedPrefix + command} 20xxx\nأو رد على رسالة الشخص بالأمر: *${usedPrefix + command}*`
  }

  if (!who) throw 'المستخدم المستهدف مش موجود!'

  if (!who.includes('@')) who = who + '@s.whatsapp.net'

  let targetNumber = who.split('@')[0].replace(/[^0-9]/g, '')

  global.db.data.users = global.db.data.users || {}
  let user = global.db.data.users[who]

  if (!user || !user.banned) {
    return conn.reply(m.chat, `⚠️ المستخدم @${targetNumber} مش محظور.`, m, {
      mentions: [who]
    })
  }

  user.banned = false
  user.banReason = ''

  let caption = `*\`UNBAN USER\`*

✿ Status  : Aktif Kembali ✅
✿ User    : @${targetNumber}

User ini sekarang sudah dapat menggunakan bot kembali.`

  await conn.reply(m.chat, caption, m, {
    mentions: [who]
  })
}

handler.help = ['unbanuser <@user/رقم/رد>', 'unban <@user/رقم/رد>']
handler.tags = ['owner']
handler.command = /^(unban|unbanuser)$/i
handler.owner = true

export default handler
