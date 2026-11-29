// يوتيوب عن طريق سيرفر التحويل (روابط googlevideo المباشرة مربوطة بالـIP فبنتجنبها)
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import savefrom from './savefrom.js'

const run = promisify(execFile)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const MAX_BYTES = 120 * 1024 * 1024

export async function ytInfo(url) {
  const d = await (savefrom.download || savefrom)(url)
  if (!d?.status && !d?.url) throw new Error('مقدرتش أجيب بيانات الفيديو.')
  const vids = (d.url || []).filter(v => v?.url && !/googlevideo\.com/i.test(v.url) && /mp4|video/i.test(v.type || v.ext || ''))
  const q = v => parseInt(v.subname || v.quality || '0', 10) || 0
  vids.sort((a, b) => (a._r = q(a) === 480 ? 0 : q(a) === 720 ? 1 : q(a) === 360 ? 2 : 3) - (b._r = q(b) === 480 ? 0 : q(b) === 720 ? 1 : q(b) === 360 ? 2 : 3))
  return { title: d.meta?.title || '-', duration: d.meta?.duration || '-', thumb: d.thumb, links: vids, d }
}

async function grab(u) {
  let last
  for (let i = 0; i < 6; i++) {
    try {
      const res = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(170000) })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const len = Number(res.headers.get('content-length') || 0)
      if (len > MAX_BYTES) throw new Error('الفيديو كبير أوي')
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 5000 || /text\/html|json/i.test(res.headers.get('content-type') || '')) { last = new Error('الرد مش فيديو: ' + buf.toString('utf8', 0, 120)); await new Promise(r => setTimeout(r, 4000)); continue }
      if (buf.length > MAX_BYTES) throw new Error('الفيديو كبير أوي')
      return buf
    } catch (e) { last = e; if (/كبير/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 3000)) }
  }
  throw last
}

// فيديو mp4 كـbuffer
export async function ytVideo(url) {
  const info = await ytInfo(url)
  if (!info.links.length) throw new Error('الفيديو ده مش متاح للتحميل دلوقتي (جرب فيديو تاني أو لينك Shorts).')
  let err
  for (const l of info.links) {
    try { return { ...info, quality: l.subname || l.quality, buffer: await grab(l.url) } } catch (e) { err = e }
  }
  throw err
}

// صوت mp3 بيتطلع من الفيديو بـffmpeg
export async function ytAudio(url) {
  const v = await ytVideo(url)
  const id = randomBytes(6).toString('hex')
  const inP = path.join(os.tmpdir(), `yta_${id}.mp4`)
  const outP = path.join(os.tmpdir(), `yta_${id}.mp3`)
  try {
    await fs.writeFile(inP, v.buffer)
    await run('ffmpeg', ['-y', '-i', inP, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', outP], { timeout: 170000 })
    return { ...v, buffer: await fs.readFile(outP), video: undefined }
  } finally {
    fs.unlink(inP).catch(() => {}); fs.unlink(outP).catch(() => {})
  }
}
