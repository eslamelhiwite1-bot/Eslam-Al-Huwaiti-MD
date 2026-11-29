// محمّل شامل: بيحدد نوع اللينك وبيجرب أكتر من مصدر بالترتيب لحد ما واحد ينجح.
// الناتج دايماً: { source, title, author, videos:[url], images:[url], audio:url|null }
import { download as savefrom } from './savefrom.js'
import { tiktokResolve } from './tikwm.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fsp from 'node:fs/promises'
import osm from 'node:os'
import pathm from 'node:path'
import { randomBytes } from 'node:crypto'
const runff = promisify(execFile)
const BOT_UA = 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)'

// ريديت بيفصل الفيديو عن الصوت، فبندمجهم بـffmpeg
async function redditMerge(videoUrl, audioUrls) {
  const id = randomBytes(6).toString('hex')
  const vP = pathm.join(osm.tmpdir(), `rd_v_${id}.mp4`), aP = pathm.join(osm.tmpdir(), `rd_a_${id}.mp4`), oP = pathm.join(osm.tmpdir(), `rd_o_${id}.mp4`)
  try {
    const vr = await fetch(videoUrl, { headers: { 'User-Agent': BOT_UA }, signal: AbortSignal.timeout(120000) })
    if (!vr.ok) throw new Error('HTTP ' + vr.status)
    const vb = Buffer.from(await vr.arrayBuffer())
    let ab = null
    for (const au of audioUrls) {
      try { const ar = await fetch(au, { headers: { 'User-Agent': BOT_UA }, signal: AbortSignal.timeout(60000) }); if (ar.ok) { const b = Buffer.from(await ar.arrayBuffer()); if (b.length > 2000) { ab = b; break } } } catch {}
    }
    if (!ab) return vb
    await fsp.writeFile(vP, vb); await fsp.writeFile(aP, ab)
    await runff('ffmpeg', ['-y', '-i', vP, '-i', aP, '-c', 'copy', '-shortest', oP], { timeout: 120000 })
    return await fsp.readFile(oP)
  } finally { for (const f of [vP, aP, oP]) fsp.unlink(f).catch(() => {}) }
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

async function jget(url, opts = {}, ms = 25000) {
  const r = await fetch(url, { ...opts, headers: { 'User-Agent': UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(ms), redirect: 'follow' })
  return r
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase() } catch { return '' }
}

export function kindOf(url) {
  const h = hostOf(url)
  if (/(^|\.)(tiktok\.com)$/.test(h)) return 'tiktok'
  if (/(^|\.)(instagram\.com|instagr\.am)$/.test(h)) return 'instagram'
  if (/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/.test(h)) return 'facebook'
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube'
  if (/(^|\.)(twitter\.com|x\.com|t\.co)$/.test(h)) return 'twitter'
  if (/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/.test(h)) return 'pinterest'
  if (/(^|\.)(snapchat\.com)$/.test(h)) return 'snapchat'
  if (/(^|\.)(reddit\.com|redd\.it)$/.test(h)) return 'reddit'
  if (/(^|\.)(threads\.net|threads\.com)$/.test(h)) return 'threads'
  return 'generic'
}

// ---- مصادر مفردة ----
async function viaTikTok(url) {
  const r = await tiktokResolve(url)
  if (!r) return null
  const videos = r.videoUrl ? [r.videoUrl] : []
  return { title: r.title, author: r.author, videos, images: r.images || [], audio: r.audio || null }
}

async function viaSavefrom(url) {
  const d = await savefrom(url)
  const list = (d?.url || []).filter(v => v?.url)
  if (!list.length) return null
  const isImg = v => /^(jpg|jpeg|png|webp)$/i.test(v.ext || v.type || '')
  const isAud = v => /^(mp3|m4a|opus|audio)$/i.test(v.ext || v.type || '') || v.audio === true
  const vids = list.filter(v => !isImg(v) && !isAud(v))
  // روابط googlevideo مربوطة بـIP اللي طلبها (بتدي 403 من السيرفر). روابط سيرفر التحويل بتشتغل، فنرتبها الأول
  const locked = v => /googlevideo\.com/i.test(v.url)
  const q = v => parseInt(String(v.subname || v.quality || '0'), 10) || 0
  const rank = v => (locked(v) ? 1000 : 0) + (q(v) === 480 ? 0 : q(v) === 720 ? 1 : q(v) === 360 ? 2 : q(v) > 720 ? 5 : 3)
  const ordered = [...vids].sort((a, b) => rank(a) - rank(b))
  const best = ordered[0]
  return {
    title: d?.meta?.title || d?.id || '-',
    author: d?.meta?.source || d?.hosting || '-',
    videos: ordered.map(v => v.url).slice(0, 4),
    images: list.filter(isImg).map(v => v.url),
    audio: list.find(isAud)?.url || null
  }
}

async function viaFxTwitter(url) {
  const m = url.match(/(?:twitter|x)\.com\/(?:([A-Za-z0-9_]+)|i\/web)\/status\/(\d+)/i) || url.match(/(?:twitter|x)\.com\/i\/status\/(\d+)/i)
  const id = m?.[2] || m?.[1]
  if (!id || !/^\d+$/.test(id)) return null
  for (const base of ['https://api.fxtwitter.com/i/status/', 'https://api.vxtwitter.com/i/status/']) {
    try {
      const res = await jget(base + id)
      if (!res.ok) continue
      const j = await res.json()
      const t = j.tweet || j
      const vids = (t.media?.videos || []).map(v => v.url).filter(Boolean)
      const imgs = (t.media?.photos || []).map(v => v.url).filter(Boolean)
      const vx = (j.media_extended || []).filter(x => x.type === 'video' || x.type === 'gif').map(x => x.url)
      const vxi = (j.media_extended || []).filter(x => x.type === 'image').map(x => x.url)
      const videos = vids.length ? vids : vx
      const images = imgs.length ? imgs : vxi
      if (videos.length || images.length) {
        return { title: t.text || j.text || '-', author: t.author?.screen_name || j.user_screen_name || '-', videos: videos.slice(0, 1), images, audio: null }
      }
    } catch {}
  }
  return null
}

function decodeHtml(s) { return String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>') }

// صفحة عادية: og:video / video src / ملف مباشر
async function viaPageMeta(url, ua = UA) {
  const res = await jget(url, { headers: { 'User-Agent': ua, 'Accept-Language': 'en-US,en;q=0.9' } })
  const ct = res.headers.get('content-type') || ''
  if (/^(video|audio)\//i.test(ct)) return { title: url.split('/').pop(), author: hostOf(url), videos: /^video/i.test(ct) ? [res.url || url] : [], images: [], audio: /^audio/i.test(ct) ? (res.url || url) : null }
  if (/^image\//i.test(ct)) return { title: url.split('/').pop(), author: hostOf(url), videos: [], images: [res.url || url], audio: null }
  if (!res.ok) return null
  const html = await res.text()
  const pick = re => { const m = html.match(re); return m ? decodeHtml(m[1]) : null }
  const vid = pick(/<meta[^>]+property=["']og:video(?::secure_url|:url)?["'][^>]+content=["']([^"']+)["']/i)
    || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:video(?::secure_url|:url)?["']/i)
    || pick(/<meta[^>]+name=["']twitter:player:stream["'][^>]+content=["']([^"']+)["']/i)
    || pick(/<video[^>]+src=["']([^"']+)["']/i)
    || pick(/<source[^>]+src=["']([^"']+\.mp4[^"']*)["']/i)
    || pick(/"contentUrl"\s*:\s*"([^"]+\.mp4[^"]*)"/i)
    || pick(/"video_versions"\s*:\s*\[\s*\{[^\]]*?"url"\s*:\s*"([^"]+)"/i)
  const title = pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i) || pick(/<title[^>]*>([^<]*)<\/title>/i) || '-'
  if (!vid) return null
  const abs = new URL(vid.replace(/\\u0026/g, '&').replace(/\\\//g, '/'), res.url || url).toString()
  return { title, author: hostOf(url), videos: [abs], images: [], audio: null }
}

async function viaSaveTwitter(url) {
  const res = await jget('https://savetwitter.net/api/ajaxSearch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest', Origin: 'https://savetwitter.net', Referer: 'https://savetwitter.net/en' },
    body: new URLSearchParams({ q: url, lang: 'en', cftoken: '' })
  })
  const j = await res.json().catch(() => null)
  const html = j?.data
  if (!html) return null
  const mp4 = [...String(html).matchAll(/href="(https:\/\/dl\.snapcdn\.app\/get\?token=[^"]+)"/g)].map(v => v[1])
  if (!mp4.length) return null
  return { title: html.match(/<h3>(.*?)<\/h3>/)?.[1]?.trim() || '-', author: 'X', videos: [mp4[0]], images: [], audio: null }
}

async function viaReddit(url) {
  let u = url
  if (/redd\.it\//i.test(u) && !/i\.redd\.it/i.test(u)) u = (await jget(u)).url
  const jsonUrl = u.replace(/\/?(\?.*)?$/, '/.json')
  for (const host of ['old.reddit.com', 'www.reddit.com']) {
    try {
      const res = await jget(jsonUrl.replace(/\/\/[^/]+/, `//${host}`), { headers: { Accept: 'application/json', 'User-Agent': BOT_UA } })
      if (!res.ok) continue
      const j = await res.json()
      const post = j?.[0]?.data?.children?.[0]?.data
      const v = post?.secure_media?.reddit_video || post?.media?.reddit_video || post?.crosspost_parent_list?.[0]?.secure_media?.reddit_video
      if (v?.fallback_url) {
        const video = v.fallback_url.replace(/\?.*$/, '')
        const base = video.replace(/DASH_\d+\.mp4$/, '')
        const auds = [`${base}DASH_AUDIO_128.mp4`, `${base}DASH_audio.mp4`, `${base}DASH_AUDIO_64.mp4`]
        return { title: post.title, author: post.author, videos: [video], images: [], audio: null, getBuffer: () => redditMerge(video, auds) }
      }
      const gal = post?.media_metadata ? Object.values(post.media_metadata).map(x => decodeHtml(x?.s?.u || x?.s?.gif || '')).filter(Boolean) : []
      if (gal.length) return { title: post.title, author: post.author, videos: [], images: gal, audio: null }
      if (post?.url_overridden_by_dest && /\.(mp4|gif|jpg|jpeg|png|webp)(\?|$)/i.test(post.url_overridden_by_dest)) {
        const isImg = /\.(jpg|jpeg|png|webp)(\?|$)/i.test(post.url_overridden_by_dest)
        return { title: post.title, author: post.author, videos: isImg ? [] : [post.url_overridden_by_dest], images: isImg ? [post.url_overridden_by_dest] : [], audio: null }
      }
    } catch {}
  }
  return null
}

const CHAINS = {
  tiktok: [viaTikTok, viaSavefrom],
  instagram: [viaSavefrom, viaPageMeta],
  facebook: [viaSavefrom, viaPageMeta],
  youtube: [viaSavefrom],
  twitter: [viaFxTwitter, viaSaveTwitter, viaSavefrom],
  pinterest: [viaSavefrom, viaPageMeta],
  snapchat: [viaPageMeta, viaSavefrom],
  reddit: [viaReddit, viaSavefrom, viaPageMeta],
  threads: [viaPageMeta, viaSavefrom],
  generic: [viaPageMeta, viaSavefrom]
}

// بيرجع { kind, ...نتيجة } أو null. errors بترجع في .tried للتشخيص
export async function resolveAny(url) {
  const kind = kindOf(url)
  const tried = []
  for (const fn of CHAINS[kind]) {
    try {
      const r = await fn(url)
      if (r && (r.videos?.length || r.images?.length || r.audio)) return { kind, source: fn.name, ...r, tried }
      tried.push(`${fn.name}: فاضي`)
    } catch (e) {
      tried.push(`${fn.name}: ${String(e?.message || e).slice(0, 80)}`)
    }
  }
  return { kind, none: true, tried }
}
