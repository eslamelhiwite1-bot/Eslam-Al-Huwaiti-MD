// قسم الحيوانات: قطة، كلب، ثعلب، بطة
// Random animal photos from public read-only APIs.

import fetch from 'node-fetch'

const SOURCES = {
    'قطة': { url: 'https://api.thecatapi.com/v1/images/search', pick: j => j[0].url, caption: '🐱 قطة عشوائية تسلم عليك' },
    'كلب': { url: 'https://dog.ceo/api/breeds/image/random', pick: j => j.message, caption: '🐶 كلب عشوائي بيهز ديله' },
    'ثعلب': { url: 'https://randomfox.ca/floof/', pick: j => j.image, caption: '🦊 ثعلب عشوائي شاطر' },
    'بطة': { url: 'https://random-d.uk/api/random', pick: j => j.url, caption: '🦆 بطة عشوائية بتقول واك واك' }
}

let handler = async (m, { conn, command }) => {
    let src = SOURCES[command]
    if (!src) return
    try {
        let res = await fetch(src.url)
        if (!res.ok) throw new Error('API ' + res.status)
        let json = await res.json()
        let imgUrl = src.pick(json)
        if (!imgUrl) throw new Error('no image')
        await conn.sendFile(m.chat, imgUrl, null, src.caption, '', m)
    } catch (e) {
        console.error('[HAYAWANAT]', e)
        m.reply('❌ مقدرتش أجيب الصورة دلوقتي، جرب تاني كمان شوية.')
    }
}

handler.help = ['قطة', 'كلب', 'ثعلب', 'بطة']
handler.tags = ['arabic-fun']
handler.command = ['قطة', 'كلب', 'ثعلب', 'بطة']

export default handler
