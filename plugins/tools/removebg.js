import { pixelcutRemove, removalAi } from '../../lib/scrape/removebg.js'

let handler = async (m, { conn, usedPrefix, command }) => {
  let q = m.quoted || m
  let mime = (q.msg || q).mimetype || ''

  if (!mime.startsWith('image/')) {
    throw `رد على صورة أو ابعتها بالكابشن ${usedPrefix + command}`
  }

  await m.react('✨')

  let media = await q.download()
  if (!media) throw 'فشل جلب الصورة'

  if (media.length > 5 * 1024 * 1024) {
    throw 'حجم الصورة كبير أوي (الحد ٥ ميجا)'
  }

  let result

  try {
    result = await pixelcutRemove(media)
  } catch {
    try {
      result = await removalAi(media)
    } catch {
      throw 'فشل إزالة الخلفية، جرب تاني بعدين'
    }
  }

  await conn.sendMessage(
    m.chat,
    {
      image: result
    },
    { quoted: m }
  )

  await m.react('✅')
}

handler.help = ['removebg']
handler.tags = ['image']
handler.command = /^(remove(bg)?|امسح_الخلفية)$/i
handler.limit = true

export default handler