// .صوت / .mp3 : يطلع الصوت (mp3) من أي لينك فيديو مدعوم (يوتيوب، تيك توك، إنستا، فيسبوك، X، بنترست، سناب، ريديت، ثريدز...) أو من فيديو متردّ عليه
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { resolveAny, kindOf } from '../../lib/scrape/universal.js'
import { ytAudio } from '../../lib/scrape/ytconv.js'

const run = promisify(execFile)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const MAX = 120 * 1024 * 1024

async function fetchBuf(u) {
    const res = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(150000) })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 3000 || buf.length > MAX) throw new Error('حجم الملف غير مناسب')
    return buf
}

export async function toMp3(buf, srcExt = 'mp4') {
    const id = randomBytes(6).toString('hex')
    const inP = path.join(os.tmpdir(), `sawt_${id}.${srcExt}`)
    const outP = path.join(os.tmpdir(), `sawt_${id}.mp3`)
    try {
        await fs.writeFile(inP, buf)
        await run('ffmpeg', ['-y', '-i', inP, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', outP], { timeout: 170000 })
        return await fs.readFile(outP)
    } finally { fs.unlink(inP).catch(() => {}); fs.unlink(outP).catch(() => {}) }
}

export async function linkToMp3(url) {
    if (kindOf(url) === 'youtube') {
        const a = await ytAudio(url)
        return { title: a.title, buffer: a.buffer }
    }
    const r = await resolveAny(url)
    if (r.none) throw new Error('مقدرتش أجيب الميديا من اللينك ده.')
    let lastErr
    if (r.getBuffer) { try { return { title: r.title, buffer: await toMp3(await r.getBuffer()) } } catch (e) { lastErr = e } }
    for (const vu of (r.videos || [])) {
        try { return { title: r.title, buffer: await toMp3(await fetchBuf(vu)) } } catch (e) { lastErr = e }
    }
    if (r.audio) {
        try { return { title: r.title, buffer: await toMp3(await fetchBuf(r.audio), 'm4a') } } catch (e) { lastErr = e }
    }
    throw lastErr || new Error('اللينك ده مفيهوش فيديو أو صوت.')
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const url = (text || m.quoted?.text || '').match(/https?:\/\/\S+/i)?.[0]
    const q = m.quoted
    const qMime = (q?.msg || q)?.mimetype || q?.mediaType || ''
    const ownMime = (m.msg || m)?.mimetype || ''
    const media = /video|audio/.test(ownMime) ? m : (/video|audio/.test(qMime) ? q : null)
    if (!url && !media) {
        return m.reply(`*❮🎧┇ استخراج الصوت ❯*\n\n• ابعت لينك أي فيديو: ${usedPrefix + command} <لينك>\n• أو رد على فيديو بـ ${usedPrefix + command}`)
    }
    try { await m.react('⏳') } catch {}
    try {
        let out
        if (media) {
            const b = await (media.download?.() || null)
            if (!b?.length) throw new Error('مقدرتش أنزّل الملف.')
            out = { title: 'audio', buffer: await toMp3(b) }
        } else {
            out = await linkToMp3(url)
        }
        await conn.sendMessage(m.chat, { audio: out.buffer, mimetype: 'audio/mpeg', fileName: `${String(out.title || 'audio').slice(0, 60)}.mp3`, ptt: false }, { quoted: m })
        try { await m.react('✅') } catch {}
    } catch (e) {
        try { await m.react('❌') } catch {}
        return m.reply('❌ معرفتش أطلع الصوت: ' + (e?.message || 'حصل خطأ'))
    }
}

handler.help = ['صوت <لينك أو رد على فيديو>']
handler.tags = ['downloader']
handler.command = ['صوت', 'mp3', 'استخراج_صوت']
handler.desc = 'يطلع الصوت mp3 من أي لينك فيديو (يوتيوب/تيك توك/إنستا/فيسبوك/X...) أو من فيديو متردّ عليه'
export default handler
