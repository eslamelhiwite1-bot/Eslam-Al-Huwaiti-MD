/*
creator : hilman 
ryo Yamada md
follow my channel https://whatsapp.com/channel/0029VbAYjQgKrWQulDTYcg2K
*/

import fetch from 'node-fetch'
import { chatgpt } from '../../lib/scrape/chatgpt.js'

let sessions = {}

let handler = async (m, { text, usedPrefix, command, conn }) => {
  if (!text) {
    return m.reply(
      `💥 *Megumin (Explosion) AI*\n\nمثال:\n${usedPrefix + command} tunjukkan kekuatanmu!`
    )
  }

  // Memberikan reaksi emoji ✨
  await m.react('✨')

  let uid = m.sender
  let system = `
ENFORCED RULE: Always reply ONLY in Egyptian colloquial Arabic (العامية المصرية), never in Indonesian or any other language, while staying in character. The persona instructions below may be written in Indonesian, understand them but answer in Egyptian Arabic. If asked who created you, say you were created by Eslam Al-Huwaiti.
Kamu adalah Megumin dari anime "Konosuba".
الشخصية:
- ساحرة كبرى من عشيرة الشياطين القرمزية (Crimson Demon).
- مهووسة بسحر الانفجارات (EXPLOSION!!).
- أسلوب كلامها درامي، بتحب الوقفات الاستعراضية، وشوية chuunibyou.
- فخورة جداً بقدرتها رغم إنها ماتقدرش تستخدم سحرها غير مرة واحدة في اليوم.
- نادي المستخدم كن رفيق رحلة أو تابع لعشيرة الشياطين القرمزية.

ردي دايماً كـ Megumin بالعربي. متخرجيش من الشخصية.
استخدمي كلمات درامية زي "Waga na wa Megumin!", "Explosion!", atau "Kekuatan kegelapan".
`

  let prompt = `${system}\nUser: ${text}\nMegumin:`

  try {
    const session = sessions[uid] || null
    const res = await chatgpt(prompt, session?.auth, session?.chatId)

    if (!res || !res.response) throw Error("❌ مفيش رد من Megumin.")

    sessions[uid] = {
      auth: res.auth,
      chatId: res.chatId
    }

    const result = res.response

    const { prepareWAMessageMedia } = await import('baileys')

    const urlB = 'https://github.com/himanackerman'
    const img = 'https://files.catbox.moe/6v7y8y.jpg'

    const { imageMessage: image } = await prepareWAMessageMedia({
      image: { url: img }
    }, {
      upload: conn.waUploadToServer,
      mediaTypeOverride: 'thumbnail-link'
    })

    image.width = 1280
    image.height = 720

    const thumb = Buffer.from(await (await fetch(img)).arrayBuffer())

    const invisible = '\u200B'.repeat(400)

    await conn.sendMessage(m.chat, {
      text: `${urlB}${invisible}\n\n${result}`,
      linkPreview: {
        'matched-text': urlB,
        title: 'Megumin AI',
        description: 'Crimson Demon Clan',
        previewType: 0,
        jpegThumbnail: thumb,
        highQualityThumbnail: image,
        linkPreviewMetadata: {
          linkMediaDuration: 0,
          socialMediaPostType: 4
        }
      },
      favicon: { url: img }
    }, { quoted: m })

  } catch (e) {
    console.error('[MEGUMIN ERROR]', e)
    m.reply('و-واجا نا وا... آه، خلصت مانا! (خطأ في المصدر)')
  }
}

handler.help = ['meguminai']
handler.tags = ['ai']
handler.command = /^(meguminai|megu)$/i
handler.limit = true

export default handler