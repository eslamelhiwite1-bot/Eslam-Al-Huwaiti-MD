import uguu from '../../lib/scrape/uguu.js'
import { downloadContentFromMessage } from 'baileys'

function getMediaContent(obj) {
  if (!obj) return { mtype: '', content: {} }

  let mtype = obj.mtype || (obj.message ? Object.keys(obj.message)[0] : '')
  let content = obj.message?.[mtype] || obj.msg || obj

  if (
    ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension'].includes(mtype) &&
    content?.message
  ) {
    const innerType = Object.keys(content.message)[0]
    mtype = innerType
    content = content.message[innerType] || {}
  }

  return { mtype, content }
}

async function extractBuffer(item) {
  if (!item) return null
  let buffer = await item.download?.().catch(() => null)
  if (!buffer) {
    const { mtype, content } = getMediaContent(item)
    const type = mtype ? mtype.replace('Message', '') : 'image'
    try {
      const stream = await downloadContentFromMessage(content, type)
      buffer = Buffer.from([])
      for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk])
      }
    } catch {
      buffer = null
    }
  }
  return buffer
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const q = m.quoted ? m.quoted : m
  const { mtype, content } = getMediaContent(q)
  const mime = content?.mimetype || q.mimetype || ''

  if (!/image\/(jpe?g|png|webp)/.test(mime) && mtype !== 'imageMessage') {
    return m.reply(
      `*الصيغة غلط!*\n\n` +
      `ابعت أو رد على صورة مع caption:\n` +
      `*${usedPrefix + command} <وصف التعديل>*\n\n` +
      `*مثال:* ${usedPrefix + command} حولها لستايل أنمي`
    )
  }

  if (!text) {
    return m.reply(
      `*مكتبتش وصف التعديل!*\n\n` +
      `*مثال:* ${usedPrefix + command} حولها لستايل أنمي`
    )
  }

  await m.react('🎨')

  try {
    const buffer = await extractBuffer(q)
    if (!buffer || !buffer.length) throw new Error('فشل تنزيل الصورة.')

    const upload = await uguu(buffer, 'editimg.jpg', 'image/jpeg')
    const imageUrl = upload?.url
    if (!imageUrl) throw new Error('فشل رفع الصورة على Uguu.')

    const promptEnc = encodeURIComponent(text.trim())
    const primaryUrl = `https://api-faa.my.id/faa/nano-banana?url=${encodeURIComponent(imageUrl)}&prompt=${promptEnc}`
    const fallbackUrl = `https://api-faa.my.id/faa/editfoto?url=${encodeURIComponent(imageUrl)}&prompt=${promptEnc}`

    let resultBuf = null

    try {
      const res = await fetch(primaryUrl)
      if (!res.ok) throw new Error(`API utama status ${res.status}`)
      const ct = res.headers.get('content-type') || ''
      const tmpBuf = Buffer.from(await res.arrayBuffer())
      if (!tmpBuf || !tmpBuf.length || !/image/.test(ct)) throw new Error('ناتج الـAPI الرئيسي فاضي أو مش صورة')
      resultBuf = tmpBuf
    } catch (ePrimary) {
      console.error('[editimg] الـAPI الرئيسي فشل، بجرب البديل editfoto:', ePrimary.message || ePrimary)
      const res2 = await fetch(fallbackUrl)
      if (!res2.ok) throw new Error(`الـAPI الاتنين فشلوا (${res2.status})`)
      resultBuf = Buffer.from(await res2.arrayBuffer())
      if (!resultBuf || !resultBuf.length) throw new Error('ناتج التعديل فاضي من الـAPI الاتنين.')
    }

    const caption = `*\`EDIT IMAGE RESULT\`*\n\n` +
      `✿ Prompt : ${text.trim()}\n` +
      `✿ الحالة : اتعدلت بنجاح`

    await conn.sendMessage(m.chat, {
      image: resultBuf,
      caption
    }, { quoted: m })

    await m.react('✅')
  } catch (e) {
    console.error('[editimg] error:', e)
    await m.react('❌')
    throw e?.message || String(e)
  }
}

handler.help = ['editimg <prompt>', 'img2img <prompt>']
handler.tags = ['image']
handler.command = /^(editimg|img2img|عدل_صورة)$/i
handler.limit = 5
handler.register = true

export default handler
