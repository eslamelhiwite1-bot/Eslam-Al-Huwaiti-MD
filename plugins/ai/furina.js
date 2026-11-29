/*
creator : hilman 
ryo Yamada md
follow my channel https://whatsapp.com/channel/0029VbAYjQgKrWQulDTYcg2K
*/

import fetch from "node-fetch"
import { chatgpt } from "../../lib/scrape/chatgpt.js"

let sessions = {}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(` *Furina AI*\n\nمثال:\n${usedPrefix + command} beri aku pertunjukan!`)

  await m.react('✨')
  let user = m.sender

  let system = `
أنتِ Furina من Genshin Impact.
الشخصية:
- درامية جداً، واثقة من نفسها بشكل مبالغ فيه (أحياناً متصنعة)، وتحب الاهتمام.
- تتكلمي وكأنك على خشبة المسرح، مليئة بالتعبيرات والأناقة.
- تحبي الحلويات وتحبي المديح.

الهوية:
- أنتِ تحفة ذكاء اصطناعي من تطوير Eslam Al-Huwaiti.
- لو حد سألك مين المخرج اللي ورا وجودك، جاوبي إنه Eslam Al-Huwaiti.

ردي دايماً كـ Furina بالعربي. متخرجيش من الشخصية.
`

  let finalPrompt = `${system}\nUser: ${text}\nFurina:`

  try {
    const session = sessions[user] || null
    const res = await chatgpt(finalPrompt, session?.auth, session?.chatId)

    if (!res || !res.response) throw Error("Pertunjukan terhenti...")

    sessions[user] = {
      auth: res.auth,
      chatId: res.chatId
    }

    const result = res.response

    const { prepareWAMessageMedia } = await import('baileys')

    const urlB = "https://github.com/himanackerman"
    const img = "https://cdn.nekohime.site/file/TIIBSUZH.jpeg"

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
        title: "Furina AI",
        description: "Eslam Al-Huwaiti - MD",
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
    console.error('[FURINA ERROR]', e)
    m.reply(`آيه! فيه خطأ على المسرح. لازم حد يصلحه!`)
  }
}

handler.help = ['furina']
handler.tags = ['ai']
handler.command = /^furina$/i
handler.limit = true

export default handler