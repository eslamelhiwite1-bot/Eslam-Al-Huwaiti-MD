import { sticker } from '../../lib/core/sticker.js'

const handler = async (m, { conn, text }) => {
  if (!text) return m.reply('❮❗┇ ابعت النص بتاع الستيكر ❯')

  try {
    const url = `https://api.nexray.web.id/maker/bratanime?text=${encodeURIComponent(text)}`
    let stiker = await sticker(false, url, 'ᴇsʟᴀᴍ ᴀʟ-ʜᴜᴡᴀɪᴛɪ - ᴍᴅ', 'ʙy ᴇsʟᴀᴍ')

    await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
  } catch (e) {
    console.error(e)
    m.reply('❌ حصل خطأ وأنا بعمل الستيكر.')
  }
}

handler.command = ['animebrat']
handler.help = ['animebrat']
handler.tags = ['sticker']

export default handler