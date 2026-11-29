let handler = async (m, { text }) => {
  if (!text) return m.reply('اكتب معرف الجروب.\nمثال:\n.banchat2 1203630xxxxx@g.us')

  let id = text.trim()

  if (!id.endsWith('@g.us'))
    return m.reply('معرف الجروب غلط.\nالصيغة: 12036xxxxx@g.us')

  if (!global.db.data.chats[id])
    global.db.data.chats[id] = {}

  global.db.data.chats[id].isBanned = true

  m.reply(`✅ الجروب اتحظر:\n${id}`)
}

handler.help = ['banchat2']
handler.tags = ['owner']
handler.command = /^banchat2$/i
handler.owner = true
handler.limit = false

export default handler