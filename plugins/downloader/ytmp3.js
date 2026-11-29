import yts from 'yt-search'
import { saveTube } from '../../lib/scrape/youtube.js'
import { ytAudio } from '../../lib/scrape/ytconv.js'

let handler = async (m, { conn, text }) => {
  if (!text) throw `مثال:
.ytmp3 https://youtube.com/watch?v=337-Aroj1Ew
.ytmp3 اسم الأغنية`

  await m.react('🕒')

  try {
    let url = text.trim()

    if (!/^https?:\/\//i.test(url)) {
      const search = await yts(url)
      const video = search.videos[0]
      if (!video) throw '❌ الفيديو مش موجود.'
      url = video.url
    }

    let conv = null
    try { conv = await ytAudio(url) } catch (e) { console.log('[ytmp3] converter route failed:', e?.message) }
    if (conv) {
      await conn.sendMessage(m.chat, {
        audio: conv.buffer,
        mimetype: 'audio/mpeg',
        fileName: `${conv.title || 'audio'}.mp3`,
        ptt: false
      }, { quoted: m })
    } else {
      const data = await saveTube(url, 'audio', '128')
      if (!data?.downloadUrl) throw new Error('فشل الحصول على ملف الصوت.')
      await conn.sendMessage(m.chat, {
        audio: { url: data.downloadUrl },
        mimetype: 'audio/mpeg',
        fileName: `${data.title || 'audio'}.mp3`,
        ptt: false
      }, { quoted: m })
    }

    await m.react('✅')
  } catch (e) {
    console.error(e)
    await m.react('❌')
    throw e.message || 'حصل خطأ وانا بنزل الصوت.'
  }
}

handler.help = ['ytmp3']
handler.tags = ['downloader']
handler.command = /^ytmp3$/i
handler.limit = true

export default handler
