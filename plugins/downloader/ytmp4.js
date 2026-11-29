import yts from 'yt-search'
import { saveTube } from '../../lib/scrape/youtube.js'
import { ytVideo } from '../../lib/scrape/ytconv.js'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    throw (
      'مثال:\n' +
      usedPrefix + command + ' https://youtu.be/dQw4w9WgXcQ\n' +
      usedPrefix + command + ' dj remix\n' +
      usedPrefix + command + ' dj remix|720'
    )
  }

  await m.react('🕒')

  try {
    let [query, resolusi = '720'] = text.split('|')

    query = query.trim()
    resolusi = resolusi.trim().replace(/[^0-9]/g, '') || '720'

    let url = query

    if (!/^https?:\/\//i.test(query)) {
      const search = await yts(query)
      const video = search.videos[0]

      if (!video) {
        throw '❌ الفيديو مش موجود.'
      }

      url = video.url
    }

    let conv = null
    try { conv = await ytVideo(url) } catch (e) { console.log('[ytmp4] converter route failed:', e?.message) }
    if (conv) {
      await conn.sendMessage(m.chat, {
        video: conv.buffer,
        caption: 'Title: ' + (conv.title || '-') + '\nDuration: ' + (conv.duration || '-') + '\nQuality: ' + (conv.quality || '-') + 'p',
        mimetype: 'video/mp4'
      }, { quoted: m })
    } else {
      const data = await saveTube(url, 'video', resolusi)
      if (!data?.downloadUrl) throw new Error('فشل الحصول على ملف الفيديو.')
      await conn.sendMessage(m.chat, {
        video: { url: data.downloadUrl },
        caption: 'Title: ' + (data.title || '-') + '\nDuration: ' + (data.duration || '-') + '\nQuality: ' + (data.quality || resolusi) + 'p',
        mimetype: 'video/mp4'
      }, { quoted: m })
    }

    await m.react('✅')

  } catch (e) {
    console.error(e)
    await m.react('❌')
    throw e.message || String(e)
  }
}

handler.help = ['playvid', 'ytmp4']
handler.tags = ['downloader']
handler.command = /^(playvid|ytmp4)$/i
handler.limit = true

export default handler
