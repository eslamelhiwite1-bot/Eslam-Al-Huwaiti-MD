// أمر تحميل موحد: يكتشف نوع اللينك ويمرره للأداة المناسبة الموجودة
const ROUTES = [
    [/youtu\.be|youtube\.com/i, 'ytmp4'],
    [/tiktok\.com|vt\.tiktok|vm\.tiktok/i, 'tiktok'],
    [/instagram\.com|instagr\.am/i, 'ig'],
    [/facebook\.com|fb\.watch|fb\.com/i, 'facebook'],
    [/twitter\.com|(?<![a-z])x\.com/i, 'twitter'],
    [/pinterest\.|pin\.it/i, 'pindl'],
    [/threads\.net/i, 'threads'],
    [/vimeo\.com/i, 'vimeo'],
    [/dailymotion\.com|dai\.ly/i, 'dailymotion'],
    [/reddit\.com/i, 'reddit'],
    [/capcut\.com/i, 'capcut'],
    [/bilibili\.|b23\.tv/i, 'bilibili'],
    [/douyin\.com/i, 'douyin'],
    [/mediafire\.com/i, 'mediafire'],
    [/drive\.google\.com/i, 'gdrive']
]

let handler = async (m, { conn, text, usedPrefix, command, ...rest }) => {
    const raw = (text || m.quoted?.text || '').trim()
    const url = raw.match(/https?:\/\/\S+/i)?.[0]
    if (!url) {
        return m.reply(`ابعت اللينك بعد الأمر.\n\n*مثال:* ${usedPrefix + command} https://vt.tiktok.com/xxxx`)
    }

    const route = ROUTES.find(([re]) => re.test(url))
    if (!route) {
        return m.reply('اللينك ده مش مدعوم حالياً.\nالمدعوم: يوتيوب، تيك توك، انستجرام، فيسبوك، تويتر/X، بنترست، ثريدز، فيميو، ديلي موشن، ريديت، كاب كات، بيلي بيلي، دوين، ميديا فاير، جوجل درايف.')
    }
    const target = route[1]

    const plugins = global.plugins || {}
    for (let name in plugins) {
        const p = plugins[name]
        if (!p || p.disabled) continue
        const pTags = Array.isArray(p.tags) ? p.tags : [p.tags]
        if (!pTags.includes('downloader')) continue
        const cmds = Array.isArray(p.command) ? p.command : [p.command]
        const match = cmds.some(c => c instanceof RegExp ? c.test(target) : String(c).toLowerCase() === target)
        if (match) {
            return p.call(conn, m, { conn, ...rest, text: url, usedPrefix: '.', command: target })
        }
    }
    return m.reply('أداة التحميل الخاصة باللينك ده مش متاحة دلوقتي.')
}

handler.help = ['تحميل <رابط>']
handler.tags = ['downloader']
handler.command = /^(تحميل|حمل)$/i
handler.limit = true

export default handler
