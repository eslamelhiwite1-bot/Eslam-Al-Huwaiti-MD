import pinterest from '../../lib/scrape/pinterest.js'
import { takeCarouselFlag, sendImageCarousel } from '../../lib/carousel-images.js'

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const arNum = v => String(v).replace(/[0-9]/g, d => AR_DIGITS[+d])
const FOOTER = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
const border = sym => '❐═━━━═╊⊰' + sym + '⊱╉═━━━═❐'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const flagged = takeCarouselFlag(m.quoted ? m.quoted.text : text)
  const query = flagged.query
  if (!query) {
    return m.reply(`بتدور على إيه في Pinterest؟\n\n*مثال:* ${usedPrefix + command} غوجو`)
  }

  await m.react('🕒')

  try {
    const { results } = await pinterest.search(query)
    if (!results?.length) {
      await m.react('❌')
      return m.reply(`مفيش نتائج لـ "${query}" على Pinterest.`)
    }

    const slice = results.slice(0, 8)

    // خيار الكاروسيل: لو فشل بنرجع للألبوم العادي تحت
    if (flagged.carousel && slice.length >= 2) {
      try {
        await sendImageCarousel(conn, m.chat, { query, items: slice.map(v => ({ image: v.image || v.thumb })) }, { quoted: m })
        await m.react('✅')
        return
      } catch (e) {
        console.error('[carousel] failed, falling back to album:', e?.message)
      }
    }
    const downloaded = (await Promise.all(slice.map(async (v, i) => {
      try {
        const buf = await pinterest.download(v.image || v.thumb)
        return { image: buf, caption: `*❮🖼️↜صورة ${arNum(i + 1)}┇ ${query} ❯*` }
      } catch { return null }
    }))).filter(Boolean)

    if (!downloaded.length) {
      await m.react('❌')
      return m.reply('الصور متاحتش للتحميل دلوقتي، جرب كلمة تانية.')
    }

    const card = `${border('👑')}\n*↶┇🔎 نـتـائـج الـبـحـث↞👑*\n*❮🖼️↜البحث┇ ${query} ❯*\n*❮🔢↜عدد الصور┇ ${arNum(downloaded.length)} ❯*\n${border('⚜️')}\n${FOOTER}\n${FOOTER}`
    await conn.sendMessage(m.chat, { text: card }, { quoted: m })

    if (downloaded.length >= 2) {
      await conn.sendAlbum(m.chat, downloaded, { quoted: m, delay: 800 })
    } else {
      await conn.sendMessage(m.chat, downloaded[0], { quoted: m })
    }
    await m.react('✅')
  } catch (err) {
    console.error('Pinterest Search Error:', err)
    await m.react('❌')
    m.reply('حصلت مشكلة أثناء البحث، جرب تاني.')
  }
}

handler.command = /^((pin(terest)?)|بين)$/i
handler.help = ['بين <كلمة> [كاروسيل]']
handler.tags = ['image']
handler.limit = true

export default handler
