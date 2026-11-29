let handler = async(m, { conn, command }) => {
  let isPublic = command === "public";
  let self = global.opts["self"]

  if(self === !isPublic) return m.reply(`الوضع ${!isPublic ? "خاص" : "عام"} من الأول يا ${m.sender.split("@")[0] === global.owner[1] ? "باشا" : "باشا"} :v`)

  global.opts["self"] = !isPublic
  global.db.data.settings = global.db.data.settings || {}
  global.db.data.settings[conn.user.jid] = global.db.data.settings[conn.user.jid] || {}
  global.db.data.settings[conn.user.jid].self = global.opts["self"]
  await global.db.write?.().catch(() => null)

  m.reply(`تم تحويل البوت للوضع ${!isPublic ? "الخاص" : "العام"}!`)
}

handler.help = ["self", "public"]
handler.tags = ["owner"]

handler.rowner = true

handler.command = /^(self|public)/i

export default handler