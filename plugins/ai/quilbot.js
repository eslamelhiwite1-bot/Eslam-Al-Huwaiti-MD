import fetch from 'node-fetch'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  await m.react('✨')

  if (!text) {
    return conn.reply(
      m.chat,
      `*مثال :* ${usedPrefix + command} أنا بتعلم أعمل بوت واتساب`,
      m
    )
  }

  let url = `${global.APIs.faa}/faa/quillbot?text=${encodeURIComponent(text)}`
  let res = await fetch(url)
  let json = await res.json()

  if (!json.status) return

  conn.reply(m.chat, json.result.trim(), m)
}

handler.help = ['quillbot']
handler.tags = ['ai']
handler.command = /^quillbot$/i
handler.limit = true

export default handler