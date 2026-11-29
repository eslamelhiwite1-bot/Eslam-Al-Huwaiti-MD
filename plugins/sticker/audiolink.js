// .ستيكر_صوت <لينك> — ستيكر بصوت من لينك فيديو (تيك توك / إنستجرام / فيسبوك)
// بيمرر لنفس هاندلر audiosticker (مسار اللينكات)، من غير نسخ كود.
import audioStickerHandler from '../tools/audiosticker.js'

let handler = async (m, extra = {}) => {
    return audioStickerHandler(m, { ...extra, command: 'ستيكر_صوت' })
}

handler.noWait = true // هاندلر audiosticker بيبعت رسالة الانتظار بنفسه في مسار اللينكات
handler.command = ['ستيكر_صوت', 'ستيكرصوت', 'stickersound', 'ست']
handler.tags = ['sticker'] // listed in .ق٥ الـسـتـيـكـرات
handler.help = ['ستيكر_صوت <لينك فيديو> [ثانية أو د:ث]']
handler.desc = 'ستيكر بصوت من لينك فيديو، ٢٥ ثانية، وممكن تبدأ من ثانية معينة: .ست لينك 1:30 أو من/إلى: .ست لينك 1:10 1:40'
handler.limit = true

export default handler
