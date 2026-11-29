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

import { resolveAny } from '../../lib/scrape/universal.js'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const MAX_BYTES = 95 * 1024 * 1024

async function fetchBuf(u, referer) {
    const res = await fetch(u, { headers: { 'User-Agent': UA, ...(referer ? { Referer: referer } : {}) }, signal: AbortSignal.timeout(120000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const len = Number(res.headers.get('content-length') || 0)
    if (len > MAX_BYTES) throw new Error('الملف كبير أوي')
    const buf = Buffer.from(await res.arrayBuffer())
    if (/text\/html|json/i.test(res.headers.get('content-type') || '') && /\.(mp4|webm)|download|convert/i.test(u) && buf.length < 5000) throw new Error('not media')
    if (buf.length > MAX_BYTES) throw new Error('الملف كبير أوي')
    return { buf, mime: res.headers.get('content-type') || '' }
}

// بيحاول يحمل ويبعت بنفسه. بيرجع true لو نجح
async function universalSend(m, conn, url) {
    const r = await resolveAny(url)
    if (r.none) { console.log('[TAHMIL] none', url, r.tried); return false }
    const caption = `*❮✅┇ تـم الـتـحـمـيـل ❯*\n${r.title && r.title !== '-' ? '\n' + String(r.title).slice(0, 200) : ''}`
    try {
        if (r.videos?.length) {
            let got = null, lastE = null
            if (r.getBuffer) { try { got = { buf: await r.getBuffer(), mime: 'video/mp4' } } catch (e) { lastE = e } }
            if (!got) for (const vu of r.videos) { try { got = await fetchBuf(vu); break } catch (e) { lastE = e } }
            if (!got) throw lastE || new Error('no video')
            const { buf, mime } = got
            if (buf.length > 60 * 1024 * 1024) await conn.sendMessage(m.chat, { document: buf, mimetype: 'video/mp4', fileName: 'video.mp4', caption }, { quoted: m })
            else await conn.sendMessage(m.chat, { video: buf, mimetype: /video/i.test(mime) ? mime : 'video/mp4', caption }, { quoted: m })
            return true
        }
        if (r.images?.length) {
            const imgs = r.images.slice(0, 10)
            for (let i = 0; i < imgs.length; i++) {
                const { buf } = await fetchBuf(imgs[i])
                await conn.sendMessage(m.chat, { image: buf, ...(i === 0 ? { caption } : {}) }, { quoted: m })
            }
            return true
        }
        if (r.audio) {
            const { buf } = await fetchBuf(r.audio)
            await conn.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg' }, { quoted: m })
            return true
        }
    } catch (e) {
        console.log('[TAHMIL] send failed', url, r.source, e?.message)
    }
    return false
}

let handler = async (m, { conn, text, usedPrefix, command, ...rest }) => {
    const raw = (text || m.quoted?.text || '').trim()
    const url = raw.match(/https?:\/\/\S+/i)?.[0]
    if (!url) {
        return m.reply(`ابعت اللينك بعد الأمر.\n\n*مثال:* ${usedPrefix + command} https://vt.tiktok.com/xxxx`)
    }

    try { await m.react('⏳') } catch {}
    if (await universalSend(m, conn, url)) { try { await m.react('✅') } catch {}; return }

    const route = ROUTES.find(([re]) => re.test(url))
    if (!route) {
        try { await m.react('❌') } catch {}
        return m.reply('❌ مقدرتش أحمل من اللينك ده. اتأكد إنه لينك فيديو أو صورة عام (مش خاص) وجرب تاني.')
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
