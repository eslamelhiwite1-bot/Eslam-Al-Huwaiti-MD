// .ستيكر_صوت <لينك> — ستيكر بصوت من لينك فيديو (تيك توك / إنستجرام / فيسبوك)
// بيمرر لنفس هاندلر audiosticker (مسار اللينكات)، من غير نسخ كود.
import audioStickerHandler from '../tools/audiosticker.js'

let handler = async (m, extra = {}) => {
    return audioStickerHandler(m, { ...extra, command: 'ستيكر_صوت' })
}

handler.noWait = true // هاندلر audiosticker بيبعت رسالة الانتظار بنفسه في مسار اللينكات
handler.command = ['ستيكر_صوت', 'ستيكرصوت', 'stickersound']
handler.tags = ['sticker'] // listed in .ق٥ الـسـتـيـكـرات
handler.help = ['ستيكر_صوت <لينك فيديو>']
handler.desc = 'ستيكر بصوت من لينك فيديو (تيك توك / إنستجرام / فيسبوك)، أول ٢٥ ثانية، من غير علامة مائية'
handler.limit = true

export default handler
