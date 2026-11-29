let handler = async (m, { text }) => {
  if (!text)
    return m.reply('اكتب معرف الجروب.\nمثال:\n.unbanchat2 1203630xxxxx@g.us')

  let id = text.trim()

  if (!id.endsWith('@g.us'))
    return m.reply('معرف الجروب غلط.\nالصيغة: 12036xxxxx@g.us')

  if (!global.db.data.chats[id])
    global.db.data.chats[id] = {}

  global.db.data.chats[id].isBanned = false

  m.reply(`✅ الجروب اتفك حظره:\n${id}`)
}

handler.help = ['unbanchat2']
handler.tags = ['owner']
handler.command = /^unbanchat2$/i
handler.owner = true
handler.limit = false

export default handler