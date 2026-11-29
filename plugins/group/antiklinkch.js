let handler = async (m, { args, isAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply("❌ الفيچر دي في الجروبات بس.")
  if (!(isAdmin || isOwner)) return m.reply("❌ للأدمنز بس.")

  global.db.data.chats = global.db.data.chats || {}
  global.db.data.chats[m.chat] = global.db.data.chats[m.chat] || {}

  if (!args[0]) {
    return m.reply("استخدم:\n.antilinkch on / off")
  }

  if (args[0] === "on") {
    if (global.db.data.chats[m.chat].antilinkch) {
      return m.reply("منع لينكات القنوات شغال بالفعل.")
    }
    global.db.data.chats[m.chat].antilinkch = true
    return m.reply("✅ تم تفعيل منع لينكات القنوات.")
  }

  if (args[0] === "off") {
    if (!global.db.data.chats[m.chat].antilinkch) {
      return m.reply("منع لينكات القنوات مقفول بالفعل.")
    }
    global.db.data.chats[m.chat].antilinkch = false
    return m.reply("❌ تم قفل منع لينكات القنوات.")
  }

  return m.reply("اختيار غلط.\nاستخدم:\n.antilinkch on / off")
}

handler.before = async (m, { conn, isBotAdmin, usedPrefix, isAdmin }) => {
  if (!m.isGroup) return
  if (!isBotAdmin) return

  if (typeof m.text === "string") {
    const txt = m.text.toLowerCase()
    if (txt.startsWith((usedPrefix || ".") + "antilinkch")) return
  }

  global.db.data.chats = global.db.data.chats || {}
  global.db.data.chats[m.chat] = global.db.data.chats[m.chat] || {}

  if (!global.db.data.chats[m.chat].antilinkch) return

  let text = m.text || ''

  let isChannel = /https?:\/\/(www\.)?whatsapp\.com\/channel\/[^\s]+/i.test(text)

  if (!isChannel) return

  if (isAdmin) return

  try {
    await conn.sendMessage(m.chat, {
      delete: {
        remoteJid: m.chat,
        fromMe: false,
        id: m.key.id,
        participant: m.sender
      }
    })
  } catch {}

  let who = m.mentionedJid[0] || m.quoted?.sender || m.sender

  return conn.sendMessage(m.chat, {
    text: `@${who.split('@')[0]} ممنوع تبعت لينكات القنوات هنا.`,
    mentions: [who]
  })
}

handler.help = ['antilinkch']
handler.tags = ['group']
handler.command = /^antilinkch$/i
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler