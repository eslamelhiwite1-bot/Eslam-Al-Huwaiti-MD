// كاروسيل صور (كروت جنب بعض تتسحب يمين وشمال) كخيار في أوامر البحث عن الصور
// الاستخدام: .بين كاروسيل غوجو   (أو  -c  /  carousel)
import { Carousel, Button } from './core/MessageBuilder.js'

const ALBUM = /(^|\s)(البوم|ألبوم|album)(?=\s|$)/i
const FLAG = /(^|\s)(كاروسيل|كاروسل|-c|--carousel|carousel)(?=\s|$)/i
const AR = '٠١٢٣٤٥٦٧٨٩'
const arNum = v => String(v).replace(/[0-9]/g, d => AR[+d])

export function takeCarouselFlag(text) {
  const raw = String(text || '')
  const album = ALBUM.test(raw)
  return { carousel: !album, album, query: raw.replace(FLAG, ' ').replace(ALBUM, ' ').replace(/\s+/g, ' ').trim() }
}

// items: [{ image: url | Buffer }]  (حد أقصى ١٠ كروت). بيرمي خطأ لو الإرسال فشل عشان الأمر يرجع للألبوم العادي
export async function sendImageCarousel(conn, jid, { query, items }, { quoted } = {}) {
  const list = (items || []).filter(i => i && i.image).slice(0, 10)
  if (list.length < 2) throw new Error('محتاج صورتين على الأقل للكاروسيل')
  const FOOT = '𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
  const carousel = new Carousel(conn)
    .setBody(`*↶┇🔎 نـتـائـج الـبـحـث↞👑*\n*❮🖼️↜البحث┇ ${query} ❯*\n*❮🔢↜عدد الصور┇ ${arNum(list.length)} ❯*\nاسحب يمين وشمال 👈`)
    .setFooter(FOOT)
  for (let i = 0; i < list.length; i++) {
    carousel.addCard(
      await new Button(conn)
        .setTitle(`صورة ${arNum(i + 1)}`)
        .setBody(`*❮🖼️↜صورة ${arNum(i + 1)}┇ ${query} ❯*`)
        .setFooter(FOOT)
        .setImage(list[i].image)
        .toCard()
    )
  }
  await carousel.send(jid, { quoted })
}
