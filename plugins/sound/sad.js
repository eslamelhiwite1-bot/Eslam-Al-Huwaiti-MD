import axios from 'axios'

let handler = async (m, { conn, args }) => {
  const sadNumber = parseInt(args[0] || '', 10)

  if (isNaN(sadNumber) || sadNumber < 1 || sadNumber > 34)
    throw 'اكتب رقم بين ١ و ٣٤\nمثال: .sad 2'

  const audioUrl = `https://github.com/Rangelofficial/Sad-Music/raw/main/audio-sad/sad${sadNumber}.mp3`

  m.reply('🍬 Mengirim audio...')

  const res = await fetch(audioUrl)
  if (!res.ok) throw 'فشل تنزيل الصوت.'
  const audioBuffer = Buffer.from(await res.arrayBuffer())

  const thumbUrl = 'https://files.catbox.moe/y5b7l6.jpg'
  const thumb = (await axios.get(thumbUrl, { responseType: 'arraybuffer' })).data

  await conn.sendMessage(m.chat, {
    audio: audioBuffer,
    mimetype: 'audio/mpeg',
    ptt: false,
    contextInfo: {
      externalAdReplyOffOffOff: {
        title: "🎧 Sad Music",
        body: "Powered by Eslam Al-Huwaiti MD",
        thumbnail: thumb,
        sourceUrl: "https://github.com/Rangelofficial/Sad-Music",
        mediaType: 2,
        renderLargerThumbnail: false
      }
    }
  }, { quoted: m })
}

handler.help = ['sad <رقم>']
handler.tags = ['sound']
handler.command = /^sad$/i
handler.limit = true

export default handler