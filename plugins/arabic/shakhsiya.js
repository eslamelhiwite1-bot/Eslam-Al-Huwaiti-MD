// قسم الشخصيات: شخصية
// Random anime character via the public Jikan (MyAnimeList) API, read-only.

import fetch from 'node-fetch'

let handler = async (m, { conn }) => {
    try {
        let res = await fetch('https://api.jikan.moe/v4/random/characters')
        if (!res.ok) throw new Error('API ' + res.status)
        let json = await res.json()
        let c = json?.data
        if (!c?.name) throw new Error('no data')

        let about = (c.about || '').replace(/\n+/g, ' ').trim()
        if (about.length > 350) about = about.slice(0, 350) + '...'
        let caption = '🎌 *' + c.name + '*' + (c.nicknames?.length ? ' (' + c.nicknames.slice(0, 3).join('، ') + ')' : '') +
            '\n⭐ المفضلة عند: ' + (c.favorites ?? 0) + ' شخص' +
            (about ? '\n\n' + about : '')

        let img = c.images?.jpg?.image_url
        if (img) await conn.sendFile(m.chat, img, null, caption, '', m)
        else m.reply(caption)
    } catch (e) {
        console.error('[SHAKHSIYA]', e)
        m.reply('❌ مقدرتش أجيب شخصية دلوقتي، جرب تاني كمان شوية.')
    }
}

handler.help = ['شخصية']
handler.tags = ['arabic-fun']
handler.command = ['شخصية']

export default handler
