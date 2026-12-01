/*
 * Name   : Audio Sticker (Static & Animated GIF)
 * Type   : Plugin ESM
 * Note   : nggak tahu ambil aja
 * Author : Nimzz
 * Desc   : Stiker bersuara maks 25 detik (auto-animate video & session foto 60 detik)
 */

import {
	prepareWAMessageMedia,
	proto,
	downloadMediaMessage,
	downloadContentFromMessage
} from 'baileys'
import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

import { tiktokResolve as tikdown } from '../../lib/scrape/tikwm.js'
import { download as savefromDownload } from '../../lib/scrape/savefrom.js'

const _execFileRaw = promisify(execFile)
// hardening: max 2 concurrent ffmpeg/ffprobe jobs, per-call timeout, output cap
const MAX_CONCURRENT = 2
let _active = 0
const _waiters = []
async function _acquire() {
	if (_active < MAX_CONCURRENT) { _active++; return }
	await new Promise(r => _waiters.push(r))
}
function _release() {
	const next = _waiters.shift()
	if (next) next()
	else _active--
}
const execFileAsync = async (cmd, args, opts = {}) => {
	await _acquire()
	try {
		return await _execFileRaw(cmd, args, { timeout: 90000, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024, ...opts })
	} finally {
		_release()
	}
}
const TOTAL_TIMEOUT_MS = 180000
const MAX_STICKER_BYTES = 1000 * 1024
// clean stale temp files left by crashed jobs (older than 10 min)
;(async () => {
	try {
		const dir = os.tmpdir()
		for (const f of await fs.readdir(dir)) {
			if (!/^(as_|ptt_)/.test(f)) continue
			const p = path.join(dir, f)
			const st = await fs.stat(p).catch(() => null)
			if (st && Date.now() - st.mtimeMs > 600000) await fs.unlink(p).catch(() => {})
		}
	} catch {}
})()
const MAX_DURATION = 25
const SESSION_SECONDS = 60

if (!globalThis.__audioStickerSessions) {
	globalThis.__audioStickerSessions = new Map()
}
const sessions = globalThis.__audioStickerSessions

function patchProtoInstance(p) {
	const M = p?.Message
	if (!M || M.__audioStickerPatchedV3) return

	if (M.StickerMessage) {
		const prevStickerEncode = M.StickerMessage.encode
		M.StickerMessage.encode = function (message, writer) {
			const audio = message?.audioMessage
			if (audio && Object.prototype.hasOwnProperty.call(message, 'audioMessage')) {
				delete message.audioMessage
			}
			const w = prevStickerEncode.call(this, message, writer)
			if (audio && M.AudioMessage) {
				message.audioMessage = audio
				M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim()
			}
			return w
		}

		if (typeof M.StickerMessage.fromObject === 'function') {
			const prevStickerFromObj = M.StickerMessage.fromObject
			M.StickerMessage.fromObject = function (object) {
				const msg = prevStickerFromObj.call(this, object)
				if (object?.audioMessage) {
					msg.audioMessage = M.AudioMessage?.fromObject
						? M.AudioMessage.fromObject(object.audioMessage)
						: object.audioMessage
				}
				return msg
			}
		}
	}

	const prevMsgEncode = M.encode
	M.encode = function (message, writer) {
		const asm = message?.audioStickerMessage
		if (asm) {
			if (Object.prototype.hasOwnProperty.call(message, 'stickerMessage')) {
				delete message.stickerMessage
			}
			if (Object.prototype.hasOwnProperty.call(message, 'audioStickerMessage')) {
				delete message.audioStickerMessage
			}
		}
		const w = prevMsgEncode.call(this, message, writer)
		if (asm && M.FutureProofMessage) {
			message.audioStickerMessage = asm
			M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim()
		}
		return w
	}

	if (typeof M.fromObject === 'function') {
		const prevMsgFromObj = M.fromObject
		M.fromObject = function (object) {
			const msg = prevMsgFromObj.call(this, object)
			if (object?.audioStickerMessage) {
				const inner = object.audioStickerMessage.message || object.audioStickerMessage
				if (inner?.stickerMessage && object.audioStickerMessage.message?.stickerMessage?.audioMessage) {
					inner.stickerMessage.audioMessage = object.audioStickerMessage.message.stickerMessage.audioMessage
				}
				msg.audioStickerMessage = { message: inner }
				delete msg.stickerMessage
				if (inner) {
					Object.setPrototypeOf(msg, inner)
				}
			}
			return msg
		}
	}

	M.__audioStickerPatchedV3 = true
}

async function ensurePatched() {
	patchProtoInstance(proto)
	for (const pkg of ['@rexxhayanasi/elaina-baileys', 'baileys', '@whiskeysockets/baileys']) {
		try {
			const mod = await import(pkg)
			if (mod?.proto) patchProtoInstance(mod.proto)
			if (mod?.default?.proto) patchProtoInstance(mod.default.proto)
		} catch {}
	}
}

function getSessionKey(m) {
	return `${m.chat}:${m.sender}`
}

function clearUserSession(key) {
	const existing = sessions.get(key)
	if (existing?.timer) clearTimeout(existing.timer)
	sessions.delete(key)
}

function unwrapMessageContainer(raw) {
	let cur = raw
	for (let i = 0; i < 6 && cur; i++) {
		const next =
			cur.ephemeralMessage?.message ||
			cur.viewOnceMessageV2?.message ||
			cur.viewOnceMessageV2Extension?.message ||
			cur.viewOnceMessage?.message ||
			cur.documentWithCaptionMessage?.message ||
			cur.editedMessage?.message
		if (!next) break
		cur = next
	}
	return cur || {}
}

function detectMediaInfo(node) {
	if (!node) return { kind: null, mime: '', seconds: 0, mediaObj: null, dlType: null }

	const container = unwrapMessageContainer(node.message || node.fakeObj?.message || {})
	const mtype =
		node.mtype ||
		node.type ||
		Object.keys(container).find(k =>
			/imageMessage|videoMessage|stickerMessage|audioMessage|documentMessage/i.test(k)
		) ||
		''

	const directMsg =
		node.msg && typeof node.msg === 'object' && (node.msg.mediaKey || node.msg.url || node.msg.directPath || node.msg.mimetype)
			? node.msg
			: null

	const mediaObj =
		directMsg ||
		container[mtype] ||
		container.videoMessage ||
		container.imageMessage ||
		container.stickerMessage ||
		container.audioMessage ||
		container.documentMessage ||
		(node.mediaKey || node.url || node.directPath ? node : null)

	const mime = String(node.mimetype || mediaObj?.mimetype || '').toLowerCase()
	const seconds = Number(mediaObj?.seconds || node.seconds || node.msg?.seconds || 0)

	if (/video/i.test(mime) || /videoMessage/i.test(mtype)) {
		const dlType = /documentMessage/i.test(mtype) ? 'document' : 'video'
		return { kind: 'video', mime: mime || 'video/mp4', seconds, mediaObj, dlType }
	}
	if (/webp/i.test(mime) || /stickerMessage/i.test(mtype)) {
		const isAnim = Boolean(mediaObj?.isAnimated)
		return { kind: 'webp', mime: 'image/webp', seconds, isAnimated: isAnim, mediaObj, dlType: 'sticker' }
	}
	if (/image/i.test(mime) || /imageMessage/i.test(mtype)) {
		const dlType = /documentMessage/i.test(mtype) ? 'document' : 'image'
		return { kind: 'image', mime: mime || 'image/jpeg', seconds: 0, mediaObj, dlType }
	}
	if (/audio|ogg|opus|mpeg|mp3|wav|m4a|aac/i.test(mime) || /audioMessage/i.test(mtype)) {
		const dlType = /documentMessage/i.test(mtype) ? 'document' : 'audio'
		return { kind: 'audio', mime: mime || 'audio/mpeg', seconds, mediaObj, dlType }
	}
	return { kind: null, mime: '', seconds: 0, mediaObj: null, dlType: null }
}

async function downloadBuffer(node, info, client) {
	if (!node) return null

	if (info?.mediaObj && info?.dlType && (info.mediaObj.mediaKey || info.mediaObj.directPath || info.mediaObj.url)) {
		try {
			const stream = await downloadContentFromMessage(info.mediaObj, info.dlType)
			const chunks = []
			for await (const chunk of stream) {
				chunks.push(chunk)
			}
			const buf = Buffer.concat(chunks)
			if (buf.length) return buf
		} catch {}
	}

	if (node.fakeObj?.message || node.message) {
		try {
			const msgObj = node.fakeObj?.message ? node.fakeObj : node
			const buf = await downloadMediaMessage(
				msgObj,
				'buffer',
				{},
				{
					logger: { info: () => {}, error: () => {}, warn: () => {} },
					reuploadRequest: client?.updateMediaMessage
				}
			)
			if (buf?.length) return buf
		} catch {}
	}

	if (info?.mediaObj && info?.dlType) {
		try {
			const synthetic = {
				key: node.key || { remoteJid: node.chat || 'status@broadcast', id: '0' },
				message: { [`${info.dlType}Message`]: info.mediaObj }
			}
			const buf = await downloadMediaMessage(
				synthetic,
				'buffer',
				{},
				{
					logger: { info: () => {}, error: () => {}, warn: () => {} },
					reuploadRequest: client?.updateMediaMessage
				}
			)
			if (buf?.length) return buf
		} catch {}
	}

	if (typeof node.download === 'function') {
		try {
			const buf = await node.download()
			if (buf?.length) return buf
		} catch {}
	}

	return null
}

function buildExifPayload(packname, author) {
	const json = {
		'sticker-pack-id': 'com.alya.ai.audiosticker',
		'sticker-pack-name': String(packname ?? ''),
		'sticker-pack-publisher': String(author ?? ''),
		emojis: ['🔊']
	}
	const exifAttr = Buffer.from([
		0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
		0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
		0x00, 0x00, 0x16, 0x00, 0x00, 0x00
	])
	const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8')
	const exif = Buffer.concat([exifAttr, jsonBuff])
	exif.writeUIntLE(jsonBuff.length, 14, 4)
	return exif
}

function injectExifRiffFallback(webpBuffer, exifData) {
	if (
		!Buffer.isBuffer(webpBuffer) ||
		webpBuffer.length < 16 ||
		webpBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
		webpBuffer.toString('ascii', 8, 12) !== 'WEBP'
	) {
		return webpBuffer
	}

	const chunks = []
	let offset = 12
	let hasVp8x = false
	let isAnim = false

	while (offset + 8 <= webpBuffer.length) {
		const id = webpBuffer.toString('ascii', offset, offset + 4)
		const size = webpBuffer.readUInt32LE(offset + 4)
		const padded = size + (size % 2)
		const end = Math.min(webpBuffer.length, offset + 8 + padded)
		const rawChunk = Buffer.from(webpBuffer.subarray(offset, end))

		if (id === 'VP8X') hasVp8x = true
		if (id === 'ANIM' || id === 'ANMF') isAnim = true
		if (id !== 'EXIF') chunks.push({ id, rawChunk })

		offset = end
	}

	if (!hasVp8x) {
		const vp8x = Buffer.alloc(18)
		vp8x.write('VP8X', 0, 4, 'ascii')
		vp8x.writeUInt32LE(10, 4)
		vp8x[8] = 0x18
		vp8x.writeUIntLE(511, 12, 3)
		vp8x.writeUIntLE(511, 15, 3)
		chunks.unshift({ id: 'VP8X', rawChunk: vp8x })
	} else {
		const vp8xEntry = chunks.find(c => c.id === 'VP8X')
		if (vp8xEntry && vp8xEntry.rawChunk.length >= 18) {
			vp8xEntry.rawChunk[8] |= 0x08
			if (isAnim) vp8xEntry.rawChunk[8] |= 0x02
		}
	}

	const padByte = exifData.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0)
	const exifHeader = Buffer.alloc(8)
	exifHeader.write('EXIF', 0, 4, 'ascii')
	exifHeader.writeUInt32LE(exifData.length, 4)
	chunks.push({ id: 'EXIF', rawChunk: Buffer.concat([exifHeader, exifData, padByte]) })

	const body = Buffer.concat(chunks.map(c => c.rawChunk))
	const header = Buffer.alloc(12)
	header.write('RIFF', 0, 4, 'ascii')
	header.writeUInt32LE(body.length + 4, 4)
	header.write('WEBP', 8, 4, 'ascii')

	return Buffer.concat([header, body])
}

async function addStickerExif(webpBuffer, packname, author) {
	const exifData = buildExifPayload(packname, author)
	try {
		const webpMod = await import('node-webpmux')
		const WebpImage = webpMod.default?.Image || webpMod.Image || webpMod.default
		if (WebpImage) {
			const img = new WebpImage()
			await img.load(webpBuffer)
			img.exif = exifData
			return await img.save(null)
		}
	} catch {}
	return injectExifRiffFallback(webpBuffer, exifData)
}

function isWebpAnimated(buf) {
	if (!Buffer.isBuffer(buf) || buf.length < 22) return false
	if (buf.toString('ascii', 12, 16) === 'VP8X' && (buf[20] & 0x02) !== 0) return true
	return buf.includes(Buffer.from('ANIM'))
}

import { resolveAny } from '../../lib/scrape/universal.js'

const STICKER_LINK_RE = /https?:\/\/[^\s<>()]+/i

function isSupportedVideoLink(url) {
	return /^https?:\/\/[^\s]+\.[a-z]{2,}/i.test(url)
}

// يجيب الفيديو من أي لينك مدعوم (تيك توك / إنستا / فيسبوك / يوتيوب / X / بنترست / سناب / ريديت / ثريدز وغيرهم)
async function resolveLinkToVideoBuffer(link) {
	let url = link
	if (/(?:vt|vm)\.tiktok\.com|fb\.watch/i.test(url)) url = await resolveShortLink(url)
	let lastErr = null
	try {
		const r = await resolveAny(url)
		if (r?.getBuffer) { try { return await r.getBuffer() } catch (e) { lastErr = e } }
		for (const vu of (r?.videos || [])) {
			try { return await fetchVideoBuffer(vu) } catch (e) { lastErr = e }
		}
	} catch (e) { lastErr = e }
	try {
		const videoUrl = /tiktok\.com/i.test(url)
			? await resolveTikTokVideoUrl(url)
			: /instagram\.com/i.test(url)
				? await resolveInstagramVideoUrl(url)
				: /facebook\.com|fb\.com|fb\.watch/i.test(url)
					? await resolveFacebookVideoUrl(url)
					: null
		if (videoUrl) return await fetchVideoBuffer(videoUrl)
	} catch (e) { lastErr = e }
	throw new Error(lastErr?.message || 'مقدرتش ألاقي فيديو في اللينك ده.')
}

async function resolveShortLink(url) {
	try {
		const res = await fetch(url, {
			redirect: 'follow',
			headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' }
		})
		return res.url || url
	} catch {
		return url
	}
}

// يحول 10 أو 1:30 أو 1:02:03 لثواني
function parseOffsetSeconds(tok) {
	const parts = String(tok).split(':').map(n => parseInt(n, 10))
	if (parts.some(n => Number.isNaN(n))) return 0
	return parts.reduce((acc, n) => acc * 60 + n, 0)
}

// يقص الفيديو من ثانية معينة. لو الثانية أكبر من طول الفيديو يرجع من الأول
async function trimVideoFrom(buffer, offset, length = MAX_DURATION) {
	const id = randomBytes(6).toString('hex')
	const inP = path.join(os.tmpdir(), `as_trim_in_${id}.mp4`)
	const outP = path.join(os.tmpdir(), `as_trim_out_${id}.mp4`)
	try {
		await fs.writeFile(inP, buffer)
		let dur = 0
		try {
			const { stdout } = await execFileAsync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', inP])
			dur = parseFloat(String(stdout).trim()) || 0
		} catch {}
		if (!dur || offset >= dur - 0.5) offset = 0
		const len = Math.max(1, Math.min(MAX_DURATION, length || MAX_DURATION))
		await execFileAsync('ffmpeg', [
			'-y', '-ss', String(offset), '-i', inP,
			'-t', String(len),
			'-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p',
			'-c:a', 'aac', '-b:a', '128k', outP
		])
		const out = await fs.readFile(outP)
		return out.length ? out : buffer
	} catch {
		return buffer
	} finally {
		fs.unlink(inP).catch(() => {})
		fs.unlink(outP).catch(() => {})
	}
}

// يطلع البداية والنهاية من نص زي "10 30" أو "1:10 1:40"
function extractRange(text) {
	let rest = String(text || '').trim()
	let start = 0
	let len = MAX_DURATION
	let found = false
	let has = false
	const timeRe = /(^|\s)(\d{1,5}(?::\d{1,2}){0,2})(?=\s|$)/
	const a = rest.match(timeRe)
	if (a) {
		found = true
		start = parseOffsetSeconds(a[2])
		rest = rest.replace(a[0], ' ').trim()
		const b = rest.match(timeRe)
		if (b) {
			const end = parseOffsetSeconds(b[2])
			rest = rest.replace(b[0], ' ').trim()
			if (end > start) { len = end - start; has = true }
		}
	}
	return { rest, start, len, has, found }
}

async function fetchVideoBuffer(url) {
	const res = await fetch(url, {
		headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' },
		signal: AbortSignal.timeout(150000)
	})
	if (!res.ok) throw new Error(`مقدرتش أنزّل الفيديو (HTTP ${res.status}).`)
	const fb = Buffer.from(await res.arrayBuffer())
	if (/text\/html|json/i.test(res.headers.get('content-type') || '') || fb.length < 3000) throw new Error('اللينك مرجعش فيديو.')
	return fb
}

async function resolveTikTokVideoUrl(url) {
	try {
		const res = await tikdown(url)
		const direct =
			res?.videoUrl ||
			res?.video?.fhd ||
			res?.video?.hd ||
			res?.video?.sd ||
			res?.video?.default
		if (direct) return direct
	} catch {}
	const apiUrl = `https://tiktok-dl-api.dilawargithub.workers.dev/api/download?url=${encodeURIComponent(url)}&type=video&filename=video.mp4`
	const check = await fetch(apiUrl, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } }).catch(() => null)
	if (check && check.ok) return apiUrl
	throw new Error('مقدرتش أجيب الفيديو من تيك توك من كل المصادر.')
}

async function resolveFacebookVideoUrl(url) {
	try {
		const sf = await savefromDownload(url)
		const chosen = sf?.url?.find(v => v.subname === 'HD' || v.type === 'mp4' || v.ext === 'mp4') || sf?.url?.[0]
		if (chosen?.url) return chosen.url
	} catch {}
	const page = await fetch('https://fbdownloader.to/id', {
		headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' }
	})
	const html = await page.text()
	const tm = html.match(/k_exp="(.*?)".*?k_token="(.*?)"/s)
	if (!tm) throw new Error('مقدرتش أجيب الفيديو من فيسبوك.')
	const form = new URLSearchParams({ k_exp: tm[1], k_token: tm[2], p: 'home', q: url, lang: 'id', v: 'v2', W: '' })
	const apiRes = await fetch('https://fbdownloader.to/api/ajaxSearch', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
			'User-Agent': 'Mozilla/5.0',
			'X-Requested-With': 'XMLHttpRequest',
			'Origin': 'https://fbdownloader.to',
			'Referer': 'https://fbdownloader.to/id'
		},
		body: form
	})
	const data = await apiRes.json().catch(() => null)
	const rows = [...String(data?.data || '').matchAll(/<td class="video-quality">(.*?)<\/td>[\s\S]*?(?:href="(.*?)"|data-videourl="(.*?)")/g)]
	const found = rows.map(r => r[2] || r[3]).find(Boolean)
	if (found) return found.replace(/&amp;/g, '&')
	throw new Error('مقدرتش أجيب الفيديو من فيسبوك من كل المصادر.')
}

async function resolveInstagramVideoUrl(url) {
	try {
		const isReel = /instagram\.com\/(?:reel|reels|tv)\//i.test(url)
		const endpoint = isReel
			? 'https://igexport.com/api/ig-reels/?url='
			: 'https://igexport.com/api/ig-photo/?url='
		const res = await fetch(endpoint + encodeURIComponent(url), {
			headers: {
				'User-Agent': 'Mozilla/5.0',
				'Accept': 'application/json',
				'Referer': 'https://igexport.com/id/video-download/'
			}
		})
		const data = await res.json().catch(() => null)
		if (res.ok && data?.ok) {
			if (isReel && data.media?.videoUrl) return data.media.videoUrl
			const items = (data.media?.items || []).filter(i => i?.url)
			const videoItem = items.find(i => i.type === 'video')
			if (videoItem) return videoItem.url
			if (!isReel && items.length) throw new Error('بوست إنستجرام ده مش فيديو.')
		}
	} catch (e) {
		if (/bukan video/i.test(e?.message || '')) throw e
	}
	try {
		const sf = await savefromDownload(url)
		const chosen = sf?.url?.find(v => v.subname === 'HD' || v.type === 'mp4' || v.ext === 'mp4') || sf?.url?.[0]
		if (chosen?.url) return chosen.url
	} catch {}
	throw new Error('مقدرتش أجيب الفيديو من إنستجرام من كل المصادر.')
}

async function normalizeVideoForSticker(srcPath, tmpId) {
	const fixedPath = path.join(os.tmpdir(), `as_fix_${tmpId}.mp4`)
	await execFileAsync('ffmpeg', [
		'-y',
		'-i', srcPath,
		'-t', String(MAX_DURATION),
		'-vf', 'format=yuv420p',
		'-color_range', 'tv',
		'-colorspace', 'bt709',
		'-color_primaries', 'bt709',
		'-color_trc', 'bt709',
		'-c:v', 'libx264',
		'-preset', 'veryfast',
		'-crf', '20',
		'-c:a', 'aac',
		'-b:a', '128k',
		fixedPath
	])
	return fixedPath
}

async function videoBufferToAnimatedWebp(buffer) {
	const tmpId = randomBytes(6).toString('hex')
	const inPath = path.join(os.tmpdir(), `as_vid_${tmpId}.mp4`)
	const outPath = path.join(os.tmpdir(), `as_out_${tmpId}.webp`)

	const encodeAttempt = async (srcPath, fps, qv) => {
		await execFileAsync('ffmpeg', [
			'-y',
			'-i', srcPath,
			'-t', String(MAX_DURATION),
			'-vf', `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`,
			'-c:v', 'libwebp',
			'-lossless', '0',
			'-compression_level', '6',
			'-q:v', String(qv),
			'-loop', '0',
			'-preset', 'picture',
			'-an',
			'-vsync', '0',
			outPath
		])
		return await fs.readFile(outPath)
	}

	let fixedPath = null
	try {
		await fs.writeFile(inPath, buffer)
		const profiles = [
			[10, 50],
			[8, 36],
			[6, 24],
			[5, 16]
		]
		let webp = null
		let lastErr = null
		let srcPath = inPath
		for (let pass = 0; pass < 2 && !webp; pass++) {
			try {
				for (const [fps, qv] of profiles) {
					webp = await encodeAttempt(srcPath, fps, qv)
					if (webp.length <= 880 * 1024) break
				}
			} catch (e) {
				lastErr = e
				webp = null
				if (pass === 0) {
					try {
						fixedPath = await normalizeVideoForSticker(inPath, tmpId)
						srcPath = fixedPath
					} catch {
						throw lastErr
					}
				}
			}
		}
		if (!webp) throw lastErr || new Error('❌ تحويل الفيديو لستيكر فشل.')
		if (webp.length > MAX_STICKER_BYTES) throw new Error('❌ الستيكر طلع كبير أوي، جرب فيديو أقصر.')
		return webp
	} finally {
		await fs.unlink(inPath).catch(() => {})
		await fs.unlink(outPath).catch(() => {})
		if (fixedPath) await fs.unlink(fixedPath).catch(() => {})
	}
}

async function imageBufferToWebp(buffer) {
	try {
		const sharp = (await import('sharp')).default
		return await sharp(buffer, { animated: true })
			.rotate()
			.resize(512, 512, {
				fit: 'contain',
				background: { r: 0, g: 0, b: 0, alpha: 0 }
			})
			.webp({ quality: 82 })
			.toBuffer()
	} catch {
		const tmpId = randomBytes(6).toString('hex')
		const inPath = path.join(os.tmpdir(), `as_img_${tmpId}.jpg`)
		const outPath = path.join(os.tmpdir(), `as_img_out_${tmpId}.webp`)
		try {
			await fs.writeFile(inPath, buffer)
			await execFileAsync('ffmpeg', [
				'-y',
				'-i', inPath,
				'-vf', 'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1',
				'-c:v', 'libwebp',
				'-lossless', '0',
				'-q:v', '80',
				'-an',
				outPath
			])
			return await fs.readFile(outPath)
		} finally {
			await fs.unlink(inPath).catch(() => {})
			await fs.unlink(outPath).catch(() => {})
		}
	}
}

async function buildStickerWithExif(buffer, kind, packname, author) {
	let rawWebp = buffer
	if (kind === 'video') {
		rawWebp = await videoBufferToAnimatedWebp(buffer)
	} else if (kind === 'image') {
		rawWebp = await imageBufferToWebp(buffer)
	}
	return await addStickerExif(rawWebp, packname, author)
}

function parseFfmpegDuration(stderrText) {
	const matches = [...String(stderrText || '').matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)]
	if (!matches.length) return 0
	const last = matches[matches.length - 1]
	const sec = Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3])
	return Number.isFinite(sec) ? sec : 0
}

function generateWaveform(seedBuf, length = 64) {
	const wf = Buffer.alloc(length)
	for (let i = 0; i < length; i++) {
		const b = seedBuf && seedBuf.length ? seedBuf[(i * 19 + 7) % seedBuf.length] : i * 11
		wf[i] = 18 + (b % 76)
	}
	return wf
}

async function convertToOggOpus(buffer, ext = 'mp3') {
	const tmpId = randomBytes(6).toString('hex')
	const inPath = path.join(os.tmpdir(), `ptt_in_${tmpId}.${ext}`)
	const outPath = path.join(os.tmpdir(), `ptt_out_${tmpId}.ogg`)
	try {
		await fs.writeFile(inPath, buffer)
		const { stderr } = await execFileAsync('ffmpeg', [
			'-y',
			'-i', inPath,
			'-vn',
			'-map', '0:a:0',
			'-t', String(MAX_DURATION),
			'-af', 'aresample=48000:async=1:first_pts=0',
			'-c:a', 'libopus',
			'-b:a', '48k',
			'-vbr', 'on',
			'-compression_level', '10',
			'-ac', '1',
			'-ar', '48000',
			'-application', 'audio',
			'-avoid_negative_ts', 'make_zero',
			'-f', 'ogg',
			outPath
		])
		const oggBuffer = await fs.readFile(outPath)
		if (!oggBuffer || oggBuffer.length < 200) {
			throw new Error('مسار الصوت فاضي أو قصير أوي.')
		}
		const realSeconds = parseFfmpegDuration(stderr)
		return { oggBuffer, realSeconds }
	} finally {
		await fs.unlink(inPath).catch(() => {})
		await fs.unlink(outPath).catch(() => {})
	}
}

async function buildAudioMessageFromBuffer(client, buffer, ext, fallbackSeconds = 0) {
	const { oggBuffer, realSeconds } = await convertToOggOpus(buffer, ext)

	const { audioMessage } = await prepareWAMessageMedia(
		{ audio: oggBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
		{ upload: client.waUploadToServer }
	)

	const chosenSec = realSeconds > 0 ? realSeconds : fallbackSeconds > 0 ? fallbackSeconds : 5
	const finalSeconds = Math.max(1, Math.min(MAX_DURATION, Math.round(chosenSec)))

	audioMessage.seconds = finalSeconds
	audioMessage.ptt = true
	audioMessage.mimetype = 'audio/ogg; codecs=opus'
	if (!audioMessage.waveform || !audioMessage.waveform.length) {
		audioMessage.waveform = generateWaveform(oggBuffer)
	}

	return audioMessage
}

async function sendCombinedAudioSticker(client, chat, stickerBuffer, isAnimated, audioMsg) {
	await ensurePatched()

	const prepared = await prepareWAMessageMedia(
		{ sticker: stickerBuffer, isAnimated },
		{ upload: client.waUploadToServer }
	)

	prepared.stickerMessage.isAnimated = Boolean(isAnimated)
	prepared.stickerMessage.audioMessage = audioMsg

	const payload = {
		__proto__: prepared,
		audioStickerMessage: { message: prepared },
		messageContextInfo: { messageSecret: randomBytes(32) }
	}

	await client.relayMessage(chat, payload, {})
}

function startStickerSession({ m, client, send, stickerBuffer, isAnimated, packname, author, usedPrefix, command }) {
	const key = getSessionKey(m)
	clearUserSession(key)

	const timer = setTimeout(() => {
		if (sessions.has(key)) {
			sessions.delete(key)
			if (client?.sendMessage) {
				client.sendMessage(m.chat, {
					text: `⏰ *جلسة الستيكر بصوت خلصت*\n> _مدة الـ ${SESSION_SECONDS} ثانية عدّت. ابعت الصورة تاني لو عايز تعمل ستيكر بصوت._`
				}, { quoted: m }).catch(() => {})
			}
		}
	}, SESSION_SECONDS * 1000)

	sessions.set(key, {
		stickerBuffer,
		isAnimated,
		packname,
		author,
		expiresAt: Date.now() + SESSION_SECONDS * 1000,
		processing: false,
		timer
	})

	return send(
		`✦ *جلسة الستيكر بصوت شغالة* ✦\n` +
		`> _اتحفظت صورة الستيكر في جلسة مؤقتة._\n\n` +
		`╭─「 *تفاصيل الجلسة* 」\n` +
		`│ ◦ *الباكدج* : *${packname}*\n` +
		`│ ◦ *الاسم* : *${author}*\n` +
		`│ ◦ *النوع* : \`${isAnimated ? 'متحرك' : 'ثابت'}\`\n` +
		`│ ◦ *أقصى مدة للصوت* : \`${MAX_DURATION} ثانية\`\n` +
		`│ ◦ *مدة الجلسة* : \`${SESSION_SECONDS} ثانية\`\n` +
		`╰───────────────\n\n` +
		`╭─「 *الخطوة الجاية* 」\n` +
		`│ 1. ابعت *أغنية MP3 / فويس / فيديو* هنا على طول\n` +
		`│ 2. أو *رد على صوت / فويس / فيديو* بأمر \`${usedPrefix}${command}\`\n` +
		`│ 3. اكتب \`${usedPrefix}${command} الغاء\` عشان تلغي\n` +
		`╰───────────────`
	)
}

async function consumeSessionWithAudio(m, client, send, react, session, audioNode, audioInfo) {
	const key = getSessionKey(m)
	session.processing = true
	await react('⏳')
	await send('*❮⏳┇ لـحـظـات يـا أبـويـا ❯*')

	try {
		const audioBuf = await downloadBuffer(audioNode, audioInfo, client)
		if (!audioBuf || !audioBuf.length) throw new Error('مقدرتش أنزّل ملف الصوت/الفيديو.')

		const ext =
			audioInfo.kind === 'video'
				? 'mp4'
				: /ogg|opus/i.test(audioInfo.mime)
					? 'ogg'
					: /mp4|m4a|aac/i.test(audioInfo.mime)
						? 'm4a'
						: 'mp3'

		const audioMsg = await buildAudioMessageFromBuffer(client, audioBuf, ext, audioInfo.seconds)

		await sendCombinedAudioSticker(
			client,
			m.chat,
			session.stickerBuffer,
			session.isAnimated,
			audioMsg
		)

		clearUserSession(key)
		await react('✅')
	} catch (err) {
		session.processing = false
		console.error('[AUDIOSTICKER SESSION ERROR]', err)
		await react('❌')
		await send(`❌ مقدرتش أدمج الصوت مع الستيكر: ${err?.message || String(err)}`)
	}
}

const handler = (m, extra = {}) => {
	let t
	return Promise.race([
		handlerInner(m, extra),
		new Promise((_, rej) => { t = setTimeout(() => rej(new Error('❌ خد وقت طويل أوي، جرب تاني بفيديو أقصر.')), TOTAL_TIMEOUT_MS) })
	]).finally(() => clearTimeout(t))
}
const handlerInner = async (m, extra = {}) => {
	const { sock, conn, text, reply, usedPrefix = '.', command = 'audiosticker' } = extra
	const client = sock || conn || m.conn || global.conn || global.sock
	const send = reply || (t => client.sendMessage(m.chat, { text: t }, { quoted: m }))
	const react = async (emoji) => {
		if (client?.sendMessage) {
			await client.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => {})
		}
	}

	const key = getSessionKey(m)
	const activeSession = sessions.get(key)
	let rawText = String(text || '').trim()
	if (command === 'ملصق' && rawText.startsWith('صوتي')) rawText = rawText.slice('صوتي'.length).trim()

	if (/^(batal|cancel|stop|الغاء|إلغاء|كنسل)$/i.test(rawText)) {
		if (!activeSession) return send('⚠️ مفيش جلسة ستيكر بصوت شغالة دلوقتي.')
		clearUserSession(key)
		await react('✅')
		return send('✅ اتلغت جلسة الستيكر بصوت.')
	}

	const ownInfo = detectMediaInfo(m)
	const quoted = m.quoted
	const quotedInfo = detectMediaInfo(quoted)

	const hasOwnVisual = ownInfo.kind === 'video' || ownInfo.kind === 'image' || ownInfo.kind === 'webp'
	const hasQuotedVisual = quotedInfo.kind === 'video' || quotedInfo.kind === 'image' || quotedInfo.kind === 'webp'
	const hasOwnAudio = ownInfo.kind === 'audio'
	const hasQuotedAudio = quotedInfo.kind === 'audio'

	if (activeSession && !activeSession.processing && (hasOwnAudio || hasQuotedAudio) && !hasOwnVisual) {
		const targetAudioNode = hasOwnAudio ? m : quoted
		const targetAudioInfo = hasOwnAudio ? ownInfo : quotedInfo
		return await consumeSessionWithAudio(m, client, send, react, activeSession, targetAudioNode, targetAudioInfo)
	}

	const linkMatch = rawText.match(STICKER_LINK_RE)
	if (!hasOwnVisual && !hasQuotedVisual && !hasOwnAudio && !hasQuotedAudio && linkMatch && isSupportedVideoLink(linkMatch[0])) {
		await react('⏳')
		await send('*❮⏳┇ لـحـظـات يـا أبـويـا ❯*')
		try {
			await ensurePatched()

			let link = linkMatch[0].replace(/[.,!?\])]+$/, '')
			let packText = rawText.replace(linkMatch[0], '').trim()
			const lr = extractRange(packText)
			packText = lr.rest
			const startOffset = lr.start
			const rangeLen = lr.len
			const hasRange = lr.has
			const [customPack, customAuth] = packText.includes('|')
				? packText.split('|').map(s => s.trim())
				: [packText, '']
			const packname = customPack || global.packname || global.stickpack || global.namaBot || 'Eslam Al-Huwaiti MD'
			const author = customAuth || global.author || global.stickauth || global.namaOwner || m.pushName || 'Sticker'

			let videoBuf = await resolveLinkToVideoBuffer(link)
			if (!videoBuf || !videoBuf.length) throw new Error('مقدرتش أنزّل الفيديو من اللينك.')
			if (startOffset > 0 || hasRange) videoBuf = await trimVideoFrom(videoBuf, startOffset, rangeLen)

			const stickerBuffer = await buildStickerWithExif(videoBuf, 'video', packname, author)
			try {
				const audioMsg = await buildAudioMessageFromBuffer(client, videoBuf, 'mp4', MAX_DURATION)
				await sendCombinedAudioSticker(client, m.chat, stickerBuffer, true, audioMsg)
				clearUserSession(key)
				await react('✅')
				return
			} catch {
				await react('⏳')
				return await startStickerSession({
					m,
					client,
					send,
					stickerBuffer,
					isAnimated: true,
					packname,
					author,
					usedPrefix,
					command
				})
			}
		} catch (e) {
			console.error('[AUDIOSTICKER LINK ERROR]', e)
			await react('❌')
			return send(`❌ مقدرتش أعمل ستيكر من اللينك ده: ${e?.message || String(e)}`)
		}
	}

	if (!hasOwnVisual && !hasQuotedVisual && !hasOwnAudio && !hasQuotedAudio) {
		if (activeSession) {
			const remSec = Math.max(1, Math.ceil((activeSession.expiresAt - Date.now()) / 1000))
			return send(
				`⏳ *الجلسة لسه شغالة (${remSec} ثانية)*\n\n` +
				`ابعت *أغنية MP3 / فويس* أو رد على صوت بأمر \`${usedPrefix}${command}\`.\n` +
				`اكتب \`${usedPrefix}${command} الغاء\` عشان تلغي الجلسة.`
			)
		}

		return send(
			`✦ *صانع الستيكر بصوت* ✦\n` +
			`> _اعمل ستيكر صورة أو متحرك يطلع صوت لما تدوس عليه._\n\n` +
			`╭─「 *الطريقة (بصورة)* 」\n` +
			`│ 1. ابعت أو رد على *صورة* بأمر \`${usedPrefix}${command}\`\n` +
			`│ 2. البوت هيفتح جلسة *${SESSION_SECONDS} ثانية*\n` +
			`│ 3. ابعت أو رد على *أغنية MP3 / فويس* (حد أقصى ${MAX_DURATION} ثانية)!\n` +
			`╰───────────────\n\n` +
			`╭─「 *الطريقة (بفيديو)* 」\n` +
			`│ ◦ ابعت أو رد على *فيديو (حد أقصى ${MAX_DURATION} ثانية)* بأمر \`${usedPrefix}${command}\`\n` +
			`│   _(هيطلع ستيكر متحرك + صوت الفيديو على طول)_\n` +
			`│ ◦ اسم مخصص: \`${usedPrefix}${command} اسم_الباكدج|اسمك\`\n` +
			`│ ◦ تقص جزء: رد على الفيديو بـ \`${usedPrefix}${command} 10 30\` (من ثانية ١٠ لـ ٣٠، أقصى ${MAX_DURATION} ثانية)\n` +
			`│ ◦ من لينك: \`${usedPrefix}${command} <لينك تيك توك / إنستا / فيسبوك>\`\n` +
			`╰───────────────`
		)
	}

	if (!hasOwnVisual && !hasQuotedVisual && (hasOwnAudio || hasQuotedAudio)) {
		return send(
			`⚠️ *لسه ماخترتش صورة / ستيكر*\n\n` +
			`ابعت أو رد على *صورة / ستيكر* الأول بأمر \`${usedPrefix}${command}\`، وبعدها هيكون عندك *${SESSION_SECONDS} ثانية* ترد على الصوت ده.`
		)
	}

	await react('⏳')

	try {
		await ensurePatched()

		let vidRange = { start: 0, len: MAX_DURATION, has: false, found: false }
		{
			const vi = hasOwnVisual ? ownInfo : quotedInfo
			if (vi.kind === 'video') {
				vidRange = extractRange(rawText)
				rawText = vidRange.rest
			}
		}
		const [customPack, customAuth] = rawText.includes('|')
			? rawText.split('|').map(s => s.trim())
			: [rawText, '']

		const packname =
			customPack ||
			global.packname ||
			global.stickpack ||
			global.namaBot ||
			'Eslam Al-Huwaiti MD'

		const author =
			customAuth ||
			global.author ||
			global.stickauth ||
			global.namaOwner ||
			m.pushName ||
			'Sticker'

		const visualNode = hasOwnVisual ? m : quoted
		const visualInfo = hasOwnVisual ? ownInfo : quotedInfo
		const isVideo = visualInfo.kind === 'video'
		let videoSeconds = visualInfo.seconds || 0
		const wantsTrim = isVideo && vidRange.found

		if (isVideo && videoSeconds > MAX_DURATION && !wantsTrim) {
			await react('❌')
			return send(`⚠️ أقصى مدة للفيديو *${MAX_DURATION} ثانية* عشان يتعمل ستيكر بصوت.`)
		}

		let visualData = await downloadBuffer(visualNode, visualInfo, client)
		if (!visualData || !visualData.length) {
			throw new Error('مقدرتش أنزّل الصورة/الفيديو.')
		}
		if (wantsTrim) {
			visualData = await trimVideoFrom(visualData, vidRange.start, vidRange.len)
			videoSeconds = Math.min(MAX_DURATION, vidRange.len)
		}

		const stickerBuffer = await buildStickerWithExif(visualData, visualInfo.kind, packname, author)
		const isAnimated = isVideo || isWebpAnimated(stickerBuffer)

		if (hasOwnVisual && hasQuotedAudio) {
			await send('*❮⏳┇ لـحـظـات يـا أبـويـا ❯*')
			const audioBuf = await downloadBuffer(quoted, quotedInfo, client)
			if (!audioBuf || !audioBuf.length) throw new Error('مقدرتش أنزّل الصوت اللي رديت عليه.')
			const ext = /ogg|opus/i.test(quotedInfo.mime) ? 'ogg' : /mp4|m4a|aac/i.test(quotedInfo.mime) ? 'm4a' : 'mp3'
			const audioMsg = await buildAudioMessageFromBuffer(client, audioBuf, ext, quotedInfo.seconds)
			await sendCombinedAudioSticker(client, m.chat, stickerBuffer, isAnimated, audioMsg)
			clearUserSession(key)
			await react('✅')
			return
		}

		if (isVideo) {
			try {
				await send('*❮⏳┇ لـحـظـات يـا أبـويـا ❯*')
				const audioMsg = await buildAudioMessageFromBuffer(client, visualData, 'mp4', videoSeconds)
				await sendCombinedAudioSticker(client, m.chat, stickerBuffer, true, audioMsg)
				clearUserSession(key)
				await react('✅')
				return
			} catch {
				await react('⏳')
				return await startStickerSession({
					m,
					client,
					send,
					stickerBuffer,
					isAnimated: true,
					packname,
					author,
					usedPrefix,
					command
				})
			}
		}

		return await startStickerSession({
			m,
			client,
			send,
			stickerBuffer,
			isAnimated,
			packname,
			author,
			usedPrefix,
			command
		})
	} catch (e) {
		console.error('[AUDIOSTICKER ERROR]', e)
		await react('❌')
		await send(`❌ مقدرتش أعالج الميديا: ${e?.message || String(e)}`)
	}
}

handler.before = async (m, extra = {}) => {
	if (!m || m.fromMe) return false
	const key = getSessionKey(m)
	const session = sessions.get(key)
	if (!session || session.processing) return false

	if (Date.now() > session.expiresAt) {
		clearUserSession(key)
		return false
	}

	const bodyText = String(m.text || m.body || '').trim()
	if (/^[./!#]?(audiosticker|stikeraudio|stickeraudio|figurinhasom|saudio|ss|ملصق_صوتي|ملصق)\b/i.test(bodyText)) {
		return false
	}

	const ownInfo = detectMediaInfo(m)
	const quoted = m.quoted
	const quotedInfo = detectMediaInfo(quoted)

	const isDirectAudio = ownInfo.kind === 'audio'
	const isReplyToAudio = !bodyText && quotedInfo.kind === 'audio'

	if (!isDirectAudio && !isReplyToAudio) return false

	const { sock, conn, reply } = extra
	const client = sock || conn || m.conn || global.conn || global.sock
	const send = reply || (t => client.sendMessage(m.chat, { text: t }, { quoted: m }))
	const react = async (emoji) => {
		if (client?.sendMessage) {
			await client.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => {})
		}
	}

	const targetNode = isDirectAudio ? m : quoted
	const targetInfo = isDirectAudio ? ownInfo : quotedInfo

	await consumeSessionWithAudio(m, client, send, react, session, targetNode, targetInfo)
	return true
}

handler.noWait = true // بيبعت رسالة الانتظار بنفسه في مكانها الدقيق
handler.command = ['audiosticker', 'stikeraudio', 'stickeraudio', 'figurinhasom', 'saudio', 'ss', 'ملصق_صوتي', 'ملصق']
handler.tags = ['sticker']  // listed in .ق٥ الـسـتـيـكـرات
handler.help = ['audiosticker [pack|author|<لينك>]']
handler.desc = 'ستيكر بصوت من صورة أو فيديو أو لينك تيك توك/إنستا/فيسبوك (حد أقصى ٢٥ ثانية)'
handler.limit = true

export default handler

export const stickerTools = { extractRange, trimVideoFrom, resolveLinkToVideoBuffer, buildStickerWithExif, detectMediaInfo, downloadBuffer, ensurePatched, STICKER_LINK_RE, isSupportedVideoLink, MAX_DURATION }
