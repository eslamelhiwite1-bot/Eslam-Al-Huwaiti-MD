// LOSKER bridge service — one WhatsApp socket on the حمدان line (+9647801263726)
// plus a small HTTP bridge so Instinct can read the user's DMs and reply.
// Session state lives in MongoDB Atlas (db losker_hamdan) so the link survives
// Render restarts, redeploys and free-tier sleep.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import os from 'node:os'
import { execFile } from 'node:child_process'
import * as B from 'baileys'
import pino from 'pino'
import { MongoClient } from 'mongodb'

// ===== sticker bot (LOSKER) =================================================
// main.js is the bot itself: socket on the bot's own number, plugins, menu,
// stickers, downloads. It runs as a forked worker so a crash restarts it with
// backoff without touching the bridge socket, and so its stdout (where the
// pairing code prints) can be scanned.
import { setupPrimary, fork } from 'node:cluster'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { restoreSession } from './lib/sessionSync.js'
import { createTelegram } from './lib/tg.js'
import ffmpegPath from 'ffmpeg-static'

if (ffmpegPath) {
  process.env.FFMPEG_PATH = ffmpegPath
  process.env.PATH = path.dirname(ffmpegPath) + ':' + (process.env.PATH || '')
}

const BOT_ENTRY = 'main.js'
let botWorker = null
let botRunning = false
let botManualReset = false
let botRestartTimer = null
let botCrashStreak = 0
const BOT_MIN_DELAY = 3000
const BOT_MAX_DELAY = 30000
const BOT_STABLE_AFTER = 10000

const pairLines = []
let pairWindowUntil = 0
function scanOutput(buf) {
  const text = String(buf).replace(/\x1b\[[0-9;]*m/g, '')
  for (const line of text.split(/\r?\n/)) {
    if (Date.now() < pairWindowUntil && line.trim() && line.length < 400) {
      pairLines.push({ at: Date.now(), line: line.trim() })
      if (pairLines.length > 80) pairLines.shift()
    }
  }
}
export const botPairLines = () => pairLines.slice(-40)

// Last lines the bot worker printed, so its state (linked, plugins, errors) can
// be read without the dashboard. Only served behind the private bridge segment.
const botLog = []
function recordBotLine(line) {
  const s = String(line).trim()
  if (!s || s.length > 300) return
  botLog.push(s)
  if (botLog.length > 300) botLog.shift()
}

function startBotWorker() {
  if (botRunning) return
  botRunning = true
  try {
    return spawnBotWorker()
  } catch (e) {
    botRunning = false
    botWorker = null
    console.log('[bot] fork failed, retrying in 5s:', e && e.message ? e.message : e)
    clearTimeout(botRestartTimer)
    botRestartTimer = setTimeout(() => startBotWorker(), 5000)
  }
}

function spawnBotWorker() {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const args = [path.join(here, BOT_ENTRY), ...process.argv.slice(2)]
  setupPrimary({ exec: args[0], args: args.slice(1), silent: true })
  pairLines.length = 0
  pairWindowUntil = Date.now() + 240000
  const p = fork()
  p.process.stdout.on('data', (d) => {
    process.stdout.write(d)
    scanOutput(d)
    for (const line of String(d).split(/\r?\n/)) recordBotLine(line)
  })
  p.process.stderr.on('data', (d) => {
    process.stderr.write(d)
    scanOutput(d)
    for (const line of String(d).split(/\r?\n/)) recordBotLine(line)
  })
  botWorker = p
  const startedAt = Date.now()
  p.on('message', (data) => {
    if (data === 'reset') { botManualReset = true; try { p.kill() } catch {} }
  })
  p.on('exit', (code, signal) => {
    botRunning = false
    if (botWorker === p) botWorker = null
    console.log('[bot] worker exited code=' + code + (signal ? ' signal=' + signal : ''))
    if (botManualReset) { botManualReset = false; botCrashStreak = 0; return startBotWorker() }
    if (code !== 0) {
      botCrashStreak = Date.now() - startedAt < BOT_STABLE_AFTER ? botCrashStreak + 1 : 0
      const delay = Math.min(BOT_MIN_DELAY * 2 ** Math.max(botCrashStreak - 1, 0), BOT_MAX_DELAY)
      console.log('[bot] restarting worker in ' + delay / 1000 + 's')
      clearTimeout(botRestartTimer)
      botRestartTimer = setTimeout(() => startBotWorker(), delay)
    }
  })
}

const botStdin = createInterface({ input: process.stdin, output: process.stdout })
botStdin.on('line', (line) => { try { botWorker?.emit('message', line.trim()) } catch {} })
// ===========================================================================

// ===== session store =====
// Session storage for the حمدان bridge socket.
// Keeps ./sessions/hamdan (Baileys auth state) in MongoDB Atlas so the link
// survives Render restarts, redeploys and free-tier sleep.
//
// Guards:
// - never overwrite a stored creds.json that is registered with an unregistered one
// - never delete a stored creds.json that is registered
// - one rolling daily backup copy of creds.json in _backup

const HOST = process.env.MONGODB_HOST || 'cluster0.eym8ac5.mongodb.net'
const USER = process.env.MONGODB_USER || 'wabot'
const PASS = process.env.MONGODB_PASSWORD
const URI = process.env.MONGODB_URI ||
 (PASS ? `mongodb+srv://${encodeURIComponent(USER)}:${encodeURIComponent(PASS)}@${HOST}/?retryWrites=true&w=majority` : '')

export const HAMDAN_DB = process.env.HAMDAN_DB || 'losker_hamdan'
export const hasMongo = () => Boolean(URI)

let client = null
export async function getDb(name = HAMDAN_DB) {
 if (!URI) throw new Error('no MongoDB URI configured')
 if (!client) {
 client = new MongoClient(URI, { serverSelectionTimeoutMS: 15000 })
 await client.connect()
 }
 return client.db(name)
}

const registered = (data) => {
 try { return JSON.parse(data).registered === true } catch { return false }
}

export function createSessionStore({ dir, dbName = HAMDAN_DB, collection = 'sessions' }) {
 const credsPath = path.join(dir, 'creds.json')
 const backupName = `${collection}_backup`
 const known = new Map()
 let col = null
 let bcol = null
 let busy = false
 let lastBackupAt = 0
 let watcher = null
 let timer = null

 async function maybeBackup(force) {
 try {
 if (!bcol || !fs.existsSync(credsPath)) return
 const data = fs.readFileSync(credsPath, 'utf8')
 if (!registered(data)) return
 if (!force && Date.now() - lastBackupAt < 24 * 3600 * 1000) return
 const prev = await bcol.findOne({ _id: 'creds.json' })
 if (prev && prev.data === data) { lastBackupAt = Date.now(); return }
 await bcol.updateOne({ _id: 'creds.json' }, { $set: { data, at: new Date() } }, { upsert: true })
 lastBackupAt = Date.now()
 console.log('[session] daily creds backup updated')
 } catch (e) {
 console.log('[session] backup error:', e.message)
 }
 }

 async function syncNow() {
 if (!col || busy) return
 busy = true
 try {
 const files = fs.existsSync(dir) ? fs.readdirSync(dir) : []
 const seen = new Set()
 for (const f of files) {
 const p = path.join(dir, f)
 let data
 try { if (!fs.statSync(p).isFile()) continue; data = fs.readFileSync(p, 'utf8') } catch { continue }
 seen.add(f)
 if (known.get(f) === data) continue
 if (f === 'creds.json') {
 const stored = await col.findOne({ _id: f })
 if (stored && registered(stored.data) && !registered(data)) {
 console.log('[session] guard: refused to overwrite a registered creds.json with an unregistered one')
 try { fs.writeFileSync(p, stored.data) } catch {}
 known.set(f, stored.data)
 continue
 }
 }
 await col.updateOne({ _id: f }, { $set: { data, at: new Date() } }, { upsert: true })
 known.set(f, data)
 }
 for (const f of [...known.keys()]) {
 if (seen.has(f)) continue
 if (f === 'creds.json') {
 const stored = await col.findOne({ _id: f })
 if (stored && registered(stored.data)) {
 console.log('[session] guard: kept registered creds.json in MongoDB')
 continue
 }
 }
 await col.deleteOne({ _id: f })
 known.delete(f)
 }
 await maybeBackup(false)
 } catch (e) {
 console.log('[session] sync error:', e.message)
 } finally {
 busy = false
 }
 }

 function startSync() {
 try {
 watcher = fs.watch(dir, () => { clearTimeout(timer); timer = setTimeout(syncNow, 2000) })
 } catch (e) {
 console.log('[session] watch failed:', e.message)
 }
 setInterval(syncNow, 60000)
 for (const sig of ['SIGTERM', 'SIGINT']) {
 process.on(sig, async () => { await syncNow(); process.exit(0) })
 }
 }

 async function restore() {
 if (!URI) {
 console.log('[session] no MongoDB URI, session stays on local disk only')
 return false
 }
 try {
 const d = await getDb(dbName)
 col = d.collection(collection)
 bcol = d.collection(backupName)
 fs.mkdirSync(dir, { recursive: true })
 const docs = await col.find({}).toArray()
 for (const doc of docs) {
 fs.writeFileSync(path.join(dir, doc._id), doc.data)
 known.set(doc._id, doc.data)
 }
 console.log(`[session] restored ${docs.length} file(s) from ${dbName}.${collection}`)
 const local = fs.existsSync(credsPath) ? fs.readFileSync(credsPath, 'utf8') : ''
 if (!local || !registered(local)) {
 const bak = await bcol.findOne({ _id: 'creds.json' })
 if (bak && registered(bak.data)) {
 fs.writeFileSync(credsPath, bak.data)
 known.set('creds.json', bak.data)
 await col.updateOne({ _id: 'creds.json' }, { $set: { data: bak.data, at: new Date() } }, { upsert: true })
 console.log('[session] restored creds.json from the daily backup')
 }
 }
 const bakNow = await bcol.findOne({ _id: 'creds.json' })
 if (bakNow && bakNow.at) lastBackupAt = new Date(bakNow.at).getTime()
 startSync()
 await maybeBackup(true)
 return true
 } catch (e) {
 console.log('[session] restore failed:', e.message)
 return false
 }
 }

 return { restore, syncNow, maybeBackup }
}

// ===== bridge inbox =====
// Bridge inbox: WhatsApp DMs from Eslam's own number -> Mongo -> HTTP poller.

const BRIDGE_DB = process.env.BRIDGE_DB || HAMDAN_DB
const COLLECTION = 'bridge_inbox'

let col = null
async function inbox() {
 if (!col) {
 const d = await getDb(BRIDGE_DB)
 col = d.collection(COLLECTION)
 await col.createIndex({ msg_id: 1 }, { unique: true }).catch(() => {})
 await col.createIndex({ claimed: 1, ts: 1 }).catch(() => {})
 }
 return col
}

export async function saveInbound({ msg_id, ts, text }) {
 const c = await inbox()
 const res = await c.updateOne(
 { msg_id },
 { $setOnInsert: { msg_id, ts, text, claimed: false, created_at: new Date() } },
 { upsert: true }
 )
 // wake any long-poll waiting on the next inbound message
 if (res && (res.upsertedCount || res.upsertedId)) notifyInbound()
}

const REPLY_TTL_MS = 15 * 60 * 1000

export async function takePending(limit = 50) {
 const c = await inbox()
 const docs = await c.find({ claimed: false }).sort({ ts: 1 }).limit(limit).toArray()
 if (docs.length) {
 await c.updateMany(
 { _id: { $in: docs.map(d => d._id) } },
 { $set: { claimed: true, claimed_at: new Date() } }
 )
 }
 const out = []
 for (const d of docs) {
 const fresh = d.reply_token && d.reply_token_at && (Date.now() - new Date(d.reply_token_at).getTime() < REPLY_TTL_MS)
 let token = d.reply_token
 if (!fresh) {
 token = crypto.randomBytes(16).toString('hex')
 await c.updateOne({ _id: d._id }, { $set: { reply_token: token, reply_token_at: new Date() } })
 }
 out.push({ msg_id: d.msg_id, ts: d.ts, text: d.text, reply_token: token })
 }
 return out
}

export async function findReplyToken(token) {
 if (!token) return null
 const c = await inbox()
 const doc = await c.findOne({ reply_token: token })
 if (!doc) return null
 const at = doc.reply_token_at ? new Date(doc.reply_token_at).getTime() : 0
 if (!at || Date.now() - at > REPLY_TTL_MS) return null
 return doc
}

export async function consumeReplyToken(token) {
 const doc = await findReplyToken(token)
 if (!doc) return null
 const c = await inbox()
 const res = await c.updateOne({ _id: doc._id, reply_token: token }, { $set: { reply_token: null, replied_at: new Date() } })
 if (!res.modifiedCount) return null
 return doc
}

export async function pendingCount() {
 const c = await inbox()
 return c.countDocuments({ claimed: false })
}

// Telegram took the message: mark it claimed so the relay does not handle it a second time.
export async function claimForTelegram(msg_id) {
 const c = await inbox()
 await c.updateOne({ msg_id, claimed: false }, { $set: { claimed: true, claimed_at: new Date(), via: 'telegram' } })
}

// ===== long-poll =====
// One HTTP call blocks until the next inbound message is waiting or the window
// runs out, so a relay gets the message the moment it lands instead of polling.
const inboxWaiters = new Set()

function notifyInbound() {
 for (const fn of [...inboxWaiters]) {
 try { fn() } catch {}
 }
}

function waitForInbound(deadline) {
 return new Promise(resolve => {
 let done = false
 let timer = null
 const finish = () => {
 if (done) return
 done = true
 if (timer) clearTimeout(timer)
 inboxWaiters.delete(finish)
 resolve()
 }
 timer = setTimeout(finish, Math.max(0, deadline - Date.now()))
 inboxWaiters.add(finish)
 })
}

// ===== whatsapp socket =====
// One Baileys socket on the حمدان line (+9647801263726).
// Pairs with a phone-number code, keeps its own auth state, and feeds the bridge.

const makeWASocket = B.makeWASocket || (B.default && B.default.makeWASocket) || B.default
const useMultiFileAuthState = B.useMultiFileAuthState || (B.default && B.default.useMultiFileAuthState)
const fetchLatestBaileysVersion = B.fetchLatestBaileysVersion || (B.default && B.default.fetchLatestBaileysVersion)
const makeCacheableSignalKeyStore = B.makeCacheableSignalKeyStore || (B.default && B.default.makeCacheableSignalKeyStore)
const DisconnectReason = B.DisconnectReason || (B.default && B.default.DisconnectReason)
const Browsers = B.Browsers || (B.default && B.default.Browsers)
// WhatsApp's pairing-code flow rejects a custom browser label with 400 bad-request,
// so the socket must present a canonical one.
const BROWSER = (Browsers && Browsers.ubuntu) ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '22.04.4']

const digits = (v) => String(v || '').replace(/\D/g, '')
const NUMBER = digits(process.env.HAMDAN_NUMBER || process.env.BRIDGE_NUMBER || '9647801263726')
const OWNER = digits(process.env.BRIDGE_OWNER || '201033284645')
// WhatsApp delivers some chats under a linked ID (@lid) instead of the phone number,
// so the owner's LID is accepted too, and any @lid is resolved to a PN when possible.
const OWNER_LIDS = new Set(
 String(process.env.BRIDGE_OWNER_LIDS || '167967782391821')
 .split(',').map(s => digits(s)).filter(Boolean)
)
const DIR = process.env.HAMDAN_SESSION_DIR || './sessions/hamdan'
// Pairing is on demand: a code is only requested when POST /bridge/pair is called,
// so an expiring code never wastes WhatsApp's pairing rate limit.
const AUTO_PAIR = process.env.AUTO_PAIR === '1'
// Telegram destination. tg is created after the HTTP server so the endpoints exist first.
const TG_TAKEOVER = process.env.TG_TAKEOVER === '1'
let tg = null

// Ring buffer of this process's own log lines, so runtime state can be read over
// the segment-protected /mlog endpoint instead of the host's log pane.
const MAIN_LOG = []
const rawLog = console.log.bind(console)
console.log = (...a) => {
  try {
    MAIN_LOG.push(new Date().toISOString() + ' ' + a.map((x) => (typeof x === 'string' ? x : (() => { try { return JSON.stringify(x) } catch { return String(x) } })())).join(' '))
    while (MAIN_LOG.length > 400) MAIN_LOG.shift()
  } catch {}
  rawLog(...a)
}

const log = (...a) => console.log('[bridge]', ...a)
const state = { linked: false, number: null, connection: 'starting', lastCode: null, codeAt: 0, alert: null, downSince: null, lastOpenAt: null, reconnects: 0, alertNotified: false, presence: null }

let sock = null
let saveCreds = null
let authState = null
let attempts = 0
let lastCodeAt = 0
let nextCodeAt = 0
let reconnecting = false
let stopped = false

export const getState = () => ({ ...state, owner: OWNER, pairingNumber: NUMBER, nextAttemptAt: nextCodeAt ? new Date(nextCodeAt).toISOString() : null })

const store = createSessionStore({ dir: DIR, collection: 'sessions' })

function extractText(message) {
 if (!message) return ''
 const m = message
 return (
 m.conversation ||
 m.extendedTextMessage?.text ||
 m.imageMessage?.caption ||
 m.videoMessage?.caption ||
 m.documentMessage?.caption ||
 m.buttonsResponseMessage?.selectedDisplayText ||
 m.listResponseMessage?.title ||
 m.templateButtonReplyMessage?.selectedDisplayText ||
 ''
 ).trim()
}

function messageTs(msg) {
 const raw = msg.messageTimestamp
 let n = raw
 if (raw && typeof raw === 'object' && typeof raw.toNumber === 'function') n = raw.toNumber()
 if (raw && typeof raw === 'object' && typeof raw.low === 'number') n = raw.low
 n = Number(n)
 if (!Number.isFinite(n) || n <= 0) return Date.now()
 return n > 1e12 ? n : n * 1000
}

async function onMessages({ messages, type }) {
 if (type !== 'notify' || !Array.isArray(messages)) return
 for (const msg of messages) {
 try {
 // Every event is logged before any filter, so a dropped message is never invisible.
 log('upsert', msg?.key?.id || '-', 'fromMe=' + Boolean(msg?.key?.fromMe), 'jid=' + String(msg?.key?.remoteJid || '-'),
 'keys=' + (msg?.message ? Object.keys(msg.message).join('|') : 'no-message'), 'type=' + String(msg?.type || '-'))
 if (!msg?.message || msg.key?.fromMe) continue
 const jid = msg.key.remoteJid || ''
 if (!jid || jid === 'status@broadcast' || jid.endsWith('@g.us') || jid.endsWith('@newsletter')) continue
 // show «typing...» to him while the reply is being prepared
 await startComposing(msg.key.remoteJid)
 const ids = [msg.key.remoteJid, msg.key.remoteJidAlt, msg.key.participantAlt]
 .filter(Boolean)
 .map(j => digits(String(j).split('@')[0].split(':')[0]))
 let mine = ids.includes(OWNER) || ids.some(id => OWNER_LIDS.has(id))
 if (!mine && jid.endsWith('@lid')) {
 try {
 const pn = sock && sock.signalRepository && sock.signalRepository.lidMapping && sock.signalRepository.lidMapping.getPNForLID
 ? await sock.signalRepository.lidMapping.getPNForLID(jid)
 : null
 if (pn && digits(String(pn).split('@')[0].split(':')[0]) === OWNER) mine = true
 else log('lid did not resolve to the owner:', jid, String(pn || 'no mapping'))
 } catch (e) { log('lid resolve failed:', e.message) }
 }
 if (!mine) {
 log('DM ignored (not the owner number):', jid)
 continue
 }
 const body = unwrapMessage(msg.message)
 const text = extractText(body)
 const media = mediaOfWhatsApp(body)
 if (!text && !media) { log('DM with no text or media, skipped:', msg.key.id); continue }
 await saveInbound({ msg_id: msg.key.id, ts: messageTs(msg), text })
 log('stored inbound', msg.key.id, 'chars=' + text.length, 'jid=' + jid, 'alt=' + String(msg.key.remoteJidAlt || '-'), media ? 'media=' + media.kind + ' ' + (media.mime || '') : 'media=none')
 rememberInbound(msg.key, msg.message)
 // Telegram destination: post it into his chat with the bot as him, right away.
 // If that fails the message stays unclaimed and the relay still picks it up.
 if (tg && tg.ready()) {
 if (media) {
 // Never hold the inbound loop on a media download: WhatsApp's media fetch can stall,
 // and while it stalls every later message from him waits behind it. Run it on its own.
 void forwardInboundMedia(msg, media, text).catch((e) => log('inbound media forward failed:', msg.key.id, e.message))
 } else {
 try {
 const t0 = Date.now()
 const tgId = await tg.deliver(text)
 log('telegram: DM', msg.key.id, '-> tg', tgId, 'in', Date.now() - t0 + 'ms')
 if (TG_TAKEOVER && tgId) await claimForTelegram(msg.key.id)
 } catch (e) {
 log('telegram forward failed, leaving it for the relay:', e.message)
 }
 }
 }
 } catch (e) {
 log('inbound error:', e.message)
 }
 }
}

// Download one inbound media message and post it into the Telegram chat. Bounded by a
// timeout and one retry, because a stalled fetch used to hang the whole inbound loop.
async function forwardInboundMedia(msg, media, text) {
 const t0 = Date.now()
 const id = msg.key.id
 let buffer = null
 for (let attempt = 1; attempt <= 2 && !buffer; attempt += 1) {
 try {
 buffer = await Promise.race([
 B.downloadMediaMessage(msg, 'buffer', {}, { logger: mediaLogger, reuploadRequest: sock.updateMediaMessage }),
 new Promise((_, reject) => setTimeout(() => reject(new Error('timed out after 20s')), 20000)),
 ])
 } catch (e) {
 log('inbound media download failed:', id, 'attempt', attempt, e.message)
 }
 }
 if (!buffer || !buffer.length) {
 log('inbound media unavailable:', id, media.kind, 'falling back to', text ? 'text only' : 'nothing')
 if (text) {
 try { await tg.deliver(text) } catch (e) { log('telegram forward failed:', e.message) }
 }
 return
 }
 let outgoing = { buffer, mime: media.mime, caption: text, fileName: media.fileName, kind: media.kind }
 if (media.kind === 'sticker') {
 try {
 const converted = await stickerToTelegram(buffer, Boolean(media.animated))
 outgoing = { ...outgoing, ...converted }
 log('inbound sticker converted:', id, '->', converted.kind, converted.buffer.length + 'B')
 } catch (e) {
 log('inbound sticker could not be converted, posting the webp as a file:', id, e.message)
 }
 }
 try {
 const tgId = await tg.deliverFile(outgoing)
 log('telegram: DM media', id, outgoing.kind, outgoing.buffer.length + 'B', '-> tg', tgId, 'in', Date.now() - t0 + 'ms')
 if (TG_TAKEOVER && tgId) await claimForTelegram(id)
 } catch (e) {
 log('telegram media forward failed:', id, e.message)
 if (text) { try { await tg.deliver(text) } catch (e2) { log('telegram forward failed:', e2.message) } }
 }
 // The sound half of a sound sticker: without this the chat shows the picture and the
 // sticker arrives silent, which is half the message.
 if (media.kind === 'sticker' && media.sound) {
 try {
 const sound = await Promise.race([
 B.downloadMediaMessage({ key: msg.key, message: { audioMessage: media.sound } }, 'buffer', {}, { logger: mediaLogger, reuploadRequest: sock.updateMediaMessage }),
 new Promise((_, reject) => setTimeout(() => reject(new Error('timed out after 20s')), 20000)),
 ])
 if (sound && sound.length) {
 const tgId = await tg.deliverFile({ buffer: sound, mime: 'audio/ogg', fileName: 'sticker-sound.ogg', kind: 'audio', caption: 'sticker sound' })
 log('telegram: DM sticker sound', id, sound.length + 'B', '-> tg', tgId)
 if (TG_TAKEOVER && tgId) await claimForTelegram(id)
 }
 } catch (e) {
 log('inbound sticker sound failed:', id, e.message)
 }
 }
}

// What kind of media a WhatsApp DM carries, if any. Used to post his images, videos and
// documents into the Telegram chat instead of dropping them for having no text.
const mediaLogger = pino({ level: 'silent' })

// WhatsApp wraps some messages (view once, disappearing, document with caption) in an
// envelope. The real content only shows once the envelope is opened.
function unwrapMessage(message) {
 let m = message
 for (let i = 0; i < 4 && m; i += 1) {
 if (m.ephemeralMessage?.message) { m = m.ephemeralMessage.message; continue }
 if (m.viewOnceMessage?.message) { m = m.viewOnceMessage.message; continue }
 if (m.viewOnceMessageV2?.message) { m = m.viewOnceMessageV2.message; continue }
 if (m.viewOnceMessageV2Extension?.message) { m = m.viewOnceMessageV2Extension.message; continue }
 if (m.documentWithCaptionMessage?.message) { m = m.documentWithCaptionMessage.message; continue }
 break
 }
 return m
}

function mediaOfWhatsApp(message) {
 if (!message) return null
 const pick = (node, kind, mime, fileName) => (node ? { kind, mime: node.mimetype || mime, fileName: fileName || node.fileName || null } : null)
 return (
 stickerOfWhatsApp(message) ||
 pick(message.imageMessage, 'image', 'image/jpeg') ||
 pick(message.videoMessage, 'video', 'video/mp4') ||
 pick(message.audioMessage, 'audio', 'audio/ogg') ||
 pick(message.documentMessage, 'document', 'application/octet-stream') ||
 null
 )
}

// A WhatsApp sticker is a webp, and a sound sticker is wrapped the way WhatsApp hides it
// from older clients: audioStickerMessage { message: { stickerMessage } }, with the sound
// sitting on the sticker as its own audioMessage. Neither shape was recognised before, so
// a sound sticker was dropped as "no text or media" and reached nobody.
function stickerOfWhatsApp(message) {
 const node = message.audioStickerMessage?.message?.stickerMessage || message.stickerMessage || null
 if (!node) return null
 const animated = Boolean(node.isAnimated)
 return {
 kind: 'sticker',
 mime: 'image/webp',
 fileName: animated ? 'sticker-animated.webp' : 'sticker.webp',
 animated,
 sound: node.audioMessage || null,
 }
}

// Turn a sticker into something the chat can show: a still sticker becomes a png because
// Telegram will not take a webp as a photo, an animated one becomes an mp4. If ffmpeg is
// missing or refuses, the caller still posts the original webp as a file rather than drop it.
async function stickerToTelegram(buffer, animated) {
 const ff = process.env.FFMPEG_PATH || ffmpegPath
 if (!ff) throw new Error('ffmpeg is not available to convert the sticker')
 const dir = path.join(os.tmpdir(), 'tgsticker-' + process.pid)
 fs.mkdirSync(dir, { recursive: true })
 const src = path.join(dir, crypto.randomUUID() + '.webp')
 const out = path.join(dir, crypto.randomUUID() + (animated ? '.mp4' : '.png'))
 fs.writeFileSync(src, buffer)
 const run = (args) => new Promise((resolve, reject) => {
 execFile(ff, args, { timeout: 45000, maxBuffer: 4 << 20 }, (err, stdout, stderr) => {
 if (err) reject(new Error(String(stderr || err.message).trim().split('\n').slice(-2).join(' ')))
 else resolve(String(stderr || ''))
 })
 })
 try {
 let stderr = ''
 if (!animated) {
 stderr = await run(['-y', '-i', src, '-frames:v', '1', '-c:v', 'png', out])
 } else {
 try {
 stderr = await run(['-y', '-i', src, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '23', '-movflags', '+faststart', '-an', out])
 } catch (e) {
 if (/unknown encoder|encoder .* not found|libx264/i.test(e.message)) {
 log('sticker mp4: libx264 unavailable, trying mpeg4:', e.message)
 stderr = await run(['-y', '-i', src, '-pix_fmt', 'yuv420p', '-c:v', 'mpeg4', '-q:v', '4', '-an', out])
 } else {
 throw e
 }
 }
 }
 const converted = fs.readFileSync(out)
 if (!converted.length) throw new Error('ffmpeg produced an empty file')
 if (!animated) return { buffer: converted, mime: 'image/png', fileName: 'sticker.png', kind: 'image' }
 const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr)
 const seconds = m ? Math.max(1, Math.round(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]))) : null
 return { buffer: converted, mime: 'video/mp4', fileName: 'sticker.mp4', kind: 'video', meta: { w: 512, h: 512, duration: seconds } }
 } finally {
 for (const p of [src, out]) { try { fs.unlinkSync(p) } catch {} }
 }
}

// Out-of-band alert: the Telegram session is a separate connection, so it still works
// when the WhatsApp socket is down or logged out. One message per outage, one on recovery.
async function alertTelegram(text) {
 try {
   if (!tg) return
   await tg.deliver(text)
   console.log('[alert] telegram:', text)
 } catch (e) {
   console.log('[alert] telegram failed:', e.message)
 }
}

// ===== sent-message receipts =====
// Baileys reports acks through messages.update; keep them so a send can be answered
// with sent / delivered / read later instead of guessing.
const SENT_COL = 'sent_messages'
let sentCol = null
async function sentStore() {
 if (!sentCol) {
   const d = await getDb(BRIDGE_DB)
   sentCol = d.collection(SENT_COL)
 }
 return sentCol
}
const ACK_NAMES = { 0: 'error', 1: 'pending', 2: 'sent', 3: 'delivered', 4: 'read', 5: 'played' }
const ACK_RANK = { error: 0, pending: 1, sent: 2, delivered: 3, read: 4, played: 5 }
async function recordSent({ id, to, kind, bytes }) {
 if (!id) return
 try {
   const c = await sentStore()
   await c.updateOne({ _id: id }, { $set: { to: to || null, kind: kind || null, bytes: bytes || null, status: 'sent', sent_at: new Date(), updated_at: new Date() } }, { upsert: true })
 } catch (e) { log('receipt record failed:', e.message) }
}
async function applyAck(updates) {
 try {
   const c = await sentStore()
   for (const u of updates) {
     const id = u?.key?.id
     if (!id) continue
     const receipt = u?.receipt || null
     let name = null
     let code = u?.update?.status ?? null
     if (receipt) {
       if (receipt.receiptTimestamp) { name = 'delivered'; code = 3 }
       if (receipt.readTimestamp) { name = 'read'; code = 4 }
       if (receipt.playedTimestamp) { name = 'played'; code = 5 }
     } else if (code != null) {
       name = ACK_NAMES[code] || String(code)
     }
     if (!name) { log('ack', id, 'unhandled', JSON.stringify(u).slice(0, 300)); continue }
     // Acks arrive out of order (a late "sent" after "delivered"), so a status may only
     // ever move forward.
     const cur = await c.findOne({ _id: id })
     if (cur && (ACK_RANK[cur.status] ?? -1) > (ACK_RANK[name] ?? -1)) { log('ack', id, 'ignored stale', name, 'kept', cur.status); continue }
     log('ack', id, name, code)
     await c.updateOne({ _id: id }, { $set: { status: name, status_code: code, updated_at: new Date() } })
   }
 } catch (e) { log('receipt update failed:', e.message) }
}

// ===== presence =====
// «typing...» must be refreshed: WhatsApp drops presence after ~10s, and the reply
// often takes longer. Subscribe first, then re-send every 8s until the reply goes out.
const presenceTimers = new Map()
function presenceLog(entry) { state.presence = { ...entry, at: new Date().toISOString() }; console.log('[bridge] presence', JSON.stringify(state.presence)) }
async function startComposing(jid) {
 if (!jid || !sock) return
 try {
   await sock.presenceSubscribe(jid)
   presenceLog({ jid, step: 'subscribed', ok: true })
 } catch (e) { presenceLog({ jid, step: 'subscribe', ok: false, error: e.message }) }
 const beat = async () => {
   try {
     await sock.sendPresenceUpdate('composing', jid)
     presenceLog({ jid, step: 'composing', ok: true })
   } catch (e) { presenceLog({ jid, step: 'composing', ok: false, error: e.message }) }
 }
 await beat()
 if (presenceTimers.has(jid)) clearInterval(presenceTimers.get(jid))
 const t = setInterval(beat, 4000)
 presenceTimers.set(jid, t)
 setTimeout(() => { const x = presenceTimers.get(jid); if (x) { clearInterval(x); presenceTimers.delete(jid) } }, 180000)
}
async function stopComposing(jid) {
 const t = presenceTimers.get(jid)
 if (t) { clearInterval(t); presenceTimers.delete(jid) }
 if (!jid || !sock) return
 try {
   await sock.sendPresenceUpdate('paused', jid)
   presenceLog({ jid, step: 'paused', ok: true })
 } catch (e) { presenceLog({ jid, step: 'paused', ok: false, error: e.message }) }
}

async function requestCode(force = false) {
 if (!sock || authState?.creds?.registered) throw new Error('already linked')
 if (!force && Date.now() - lastCodeAt < 20000) throw new Error('cooldown, try again in a moment')
 lastCodeAt = Date.now()
 try {
 const raw = await sock.requestPairingCode(NUMBER)
 const code = (raw && raw.match && raw.match(/.{1,4}/g)) ? raw.match(/.{1,4}/g).join('-') : raw
 state.lastCode = code
 state.codeAt = Date.now()
 nextCodeAt = Date.now() + 15 * 60 * 1000
 console.log(`Pairing Code : ${code}`)
 log(`pairing code for +${NUMBER} printed at ${new Date().toISOString()} (valid about 1-3 minutes)`)
 return code
 } catch (e) {
 const msg = e?.message || String(e)
 log('requestPairingCode failed:', msg)
 nextCodeAt = Date.now() + (msg.includes('rate-overlimit') ? 20 : 10) * 60 * 1000
 log('backing off, next attempt at', new Date(nextCodeAt).toISOString())
 throw e
 }
}

async function connect() {
 if (stopped) return
 const auth = await useMultiFileAuthState(DIR)
 authState = auth.state
 saveCreds = auth.saveCreds
 let version
 try { ({ version } = await fetchLatestBaileysVersion()) } catch (e) { log('fetchLatestBaileysVersion failed:', e.message) }
 log('baileys version:', JSON.stringify(version), 'browser:', JSON.stringify(BROWSER))
 const logger = pino({ level: 'silent' })

 sock = makeWASocket({
 version,
 logger,
 auth: {
 creds: authState.creds,
 keys: makeCacheableSignalKeyStore(authState.keys, logger)
 },
 browser: BROWSER,
 printQRInTerminal: false,
 markOnlineOnConnect: false,
 syncFullHistory: false,
 generateHighQualityLinkPreview: false
 })

 sock.ev.on('creds.update', saveCreds)
 sock.ev.on('messages.upsert', onMessages)
 sock.ev.on('messages.update', (u) => { applyAck(u).catch(() => {}) })
 sock.ev.on('message-receipt.update', (u) => { applyAck(u).catch(() => {}) })

 sock.ev.on('connection.update', async (u) => {
 const { connection, lastDisconnect } = u
 if (connection) state.connection = connection

 if (connection === 'open') {
 state.linked = true
 state.number = sock.user?.id || null
 state.alert = null
 state.downSince = null
 state.lastOpenAt = Date.now()
 if (state.alertNotified) {
 state.alertNotified = false
 alertTelegram('WhatsApp socket back up')
 }
 attempts = 0
 console.log('✅ Tersambung')
 log('linked as', state.number)
 }

 if (connection === 'close') {
 state.linked = false
 if (!state.downSince) state.downSince = Date.now()
 const code = lastDisconnect?.error?.output?.statusCode
 const loggedOut = code === (DisconnectReason?.loggedOut ?? 401)
 log('connection closed, status', code, loggedOut ? '(logged out)' : '')
 if (loggedOut) {
 if (authState && !authState.creds.registered) {
 // A 408 during pairing makes Baileys reconnect with the half-finished pairing
 // creds and WhatsApp answers 401. Clear them and start a fresh pairing attempt.
 log('pairing attempt rejected (401) while unpaired; clearing pairing creds and retrying')
 try {
 delete authState.creds.me
 delete authState.creds.pairingCode
 if (saveCreds) await saveCreds()
 } catch (e) { log('could not clear pairing creds:', e.message) }
 nextCodeAt = Date.now() + 20000
 if (!reconnecting) {
 reconnecting = true
 setTimeout(() => { reconnecting = false; connect().catch(e => log('reconnect failed:', e.message)) }, 12000)
 }
 return
 }
 stopped = true
 state.alert = 'logged out - needs a relink code'
 log('ALERT: logged out, not reconnecting. A relink (fresh pairing code) is needed.')
 if (!state.alertNotified) {
 state.alertNotified = true
 alertTelegram('WhatsApp socket down, needs a relink')
 }
 return
 }
 if (reconnecting) return
 reconnecting = true
 // first retry is immediate, then a short backoff that never exceeds 15s
 const wait = attempts === 0 ? 0 : Math.min(2000 * 2 ** Math.min(attempts - 1, 3), 15000)
 attempts += 1
 state.reconnects = attempts
 if (state.downSince && Date.now() - state.downSince > 120000 && !state.alert) {
 state.alert = 'socket down over 2 minutes, still retrying'
 log('ALERT: socket has been down over 2 minutes; still reconnecting (attempt ' + attempts + ')')
 if (!state.alertNotified) {
 state.alertNotified = true
 alertTelegram('WhatsApp socket down for over 2 minutes, still retrying')
 }
 }
 setTimeout(() => { reconnecting = false; connect().catch(e => log('reconnect failed:', e.message)) }, wait)
 }
 })

 if (!authState.creds.registered && AUTO_PAIR) {
 await new Promise(r => setTimeout(r, 5000))
 await requestCode().catch(() => {})
 }
}

export async function startBot() {
 await store.restore()
 await connect()
 // keep a fresh code available while unpaired: if the code lapses, reconnect and print a new one
 if (AUTO_PAIR) setInterval(async () => {
 if (stopped || state.linked || !sock) return
 if (!authState || authState.creds.registered) return
 if (Date.now() < nextCodeAt) return
 log('requesting a fresh pairing code')
 await requestCode().catch(() => {})
 }, 60000)
}

export async function pairNow() {
 if (state.linked) throw new Error('already linked')
 return requestCode(true)
}

// His chat with this line is the linked-ID thread, not the phone-number one: sends to
// the phone jid land in a separate thread he never opens. Default to the LID, fall back
// to the phone jid if no LID is known.
function ownerJid() {
 const lid = [...OWNER_LIDS][0]
 return lid ? `${lid}@lid` : `${OWNER}@s.whatsapp.net`
}

// Quoted replies: remember the key of every inbound message so the reply that answers it
// can carry it as a quote. One key per reply, oldest first, and only for a few minutes.
// These live at module scope because the senders below need them, not only the inbound loop.
const replyQueue = new Map()
const QUOTE_TTL_MS = 10 * 60 * 1000
function rememberInbound(key, message) {
 if (!key?.id) return
 // WhatsApp delivers the same message under both the linked-ID jid and the phone-number
 // jid, and the reply may go out on either, so remember it under every jid it arrived as.
 const jids = [key.remoteJid, key.remoteJidAlt].filter(Boolean)
 for (const jid of new Set(jids)) {
 const list = replyQueue.get(jid) || []
 list.push({ id: key.id, message: message || null, at: Date.now() })
 while (list.length > 20) list.shift()
 replyQueue.set(jid, list)
 log('quote queued', jid, key.id, 'size', list.length)
 }
}
// Peek, do not take: a failed send attempt must not burn the quote, or the automatic
// retry goes out unquoted. The quote is removed only once WhatsApp accepts the message.
function peekQuote(jid) {
 const list = replyQueue.get(jid)
 log('quote lookup', jid, 'queued', list ? list.length : 'none', 'chats', replyQueue.size)
 if (!list || !list.length) return null
 const now = Date.now()
 while (list.length && now - list[0].at > QUOTE_TTL_MS) list.shift()
 if (!list.length) { replyQueue.delete(jid); return null }
 // Baileys wants a whole message object here (it reads quoted.key.remoteJid), so hand it
 // the original message with the key pointed at the chat the reply leaves on.
 return { key: { remoteJid: jid, fromMe: false, id: list[0].id }, message: list[0].message || null }
}
function consumeQuote(jid, id) {
 const list = replyQueue.get(jid)
 if (!list || !id) return
 const at = list.findIndex((x) => x.id === id)
 if (at >= 0) list.splice(at, 1)
 if (!list.length) replyQueue.delete(jid)
 log('quote used', jid, id, 'left', list.length)
}

export async function sendText(text, jidOverride, opts = {}) {
 await stopComposing(jidOverride || ownerJid())
 if (!sock || !state.linked) throw new Error('WhatsApp socket is not connected')
 const jid = jidOverride || ownerJid()
 let quoted = opts.noQuote ? null : peekQuote(jid)
 let sent
 try {
   sent = await sock.sendMessage(jid, { text }, quoted ? { quoted } : undefined)
 } catch (e) {
   // A reply must never be lost because the quote was rejected: send it plain instead.
   if (!quoted) throw e
   log('quoted text send failed, retrying unquoted:', e.message)
   quoted = null
   sent = await sock.sendMessage(jid, { text })
 }
 if (quoted) consumeQuote(jid, quoted.key?.id)
 log('text sent', jid, sent?.key?.id, quoted ? 'quoted ' + quoted.key?.id : 'no quote',
   'echo', sent?.message?.extendedTextMessage?.contextInfo?.stanzaId || '-')
 await recordSent({ id: sent?.key?.id, to: jid.split('@')[0].split(':')[0], kind: 'text' })
 return sent?.key?.id || null
}

export async function sendImage({ url, base64, mimetype, caption, noQuote }, jidOverride) {
 await stopComposing(jidOverride || ownerJid())
 if (!sock || !state.linked) throw new Error('WhatsApp socket is not connected')
 const jid = jidOverride || ownerJid()
 let quoted = noQuote ? null : peekQuote(jid)
 const content = url
 ? { image: { url }, caption: caption || undefined }
 : { image: Buffer.from(String(base64 || ''), 'base64'), mimetype: mimetype || 'image/jpeg', caption: caption || undefined }
 let sent
 try {
   sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined)
 } catch (e) {
   if (!quoted) throw e
   log('quoted image send failed, retrying unquoted:', e.message)
   quoted = null
   sent = await sock.sendMessage(jid, content)
 }
 if (quoted) consumeQuote(jid, quoted.key?.id)
 log('image sent', jid, sent?.key?.id, quoted ? 'quoted ' + quoted.key?.id : 'no quote',
   'echo', sent?.message?.imageMessage?.contextInfo?.stanzaId || '-')
 await recordSent({ id: sent?.key?.id, to: jid.split('@')[0].split(':')[0], kind: 'image' })
 return sent?.key?.id || null
}

// Video: same shape as an image, but WhatsApp shows it as a playable video bubble.
export async function sendVideo({ url, base64, mimetype, caption, noQuote }, jidOverride) {
 await stopComposing(jidOverride || ownerJid())
 if (!sock || !state.linked) throw new Error('WhatsApp socket is not connected')
 const jid = jidOverride || ownerJid()
 let quoted = noQuote ? null : peekQuote(jid)
 const content = url
 ? { video: { url }, mimetype: mimetype || 'video/mp4', caption: caption || undefined }
 : { video: Buffer.from(String(base64 || ''), 'base64'), mimetype: mimetype || 'video/mp4', caption: caption || undefined }
 let sent
 try {
   sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined)
 } catch (e) {
   if (!quoted) throw e
   log('quoted video send failed, retrying unquoted:', e.message)
   quoted = null
   sent = await sock.sendMessage(jid, content)
 }
 if (quoted) consumeQuote(jid, quoted.key?.id)
 log('video sent', jid, sent?.key?.id, quoted ? 'quoted ' + quoted.key?.id : 'no quote',
   'echo', sent?.message?.videoMessage?.contextInfo?.stanzaId || '-')
 await recordSent({ id: sent?.key?.id, to: jid.split('@')[0].split(':')[0], kind: 'video' })
 return sent?.key?.id || null
}

// Stickers. A WhatsApp sticker is a webp, still or animated; a sound sticker is that same
// webp plus one short Ogg-Opus (or m4a) clip that plays when it is tapped. The bridge takes
// the two pieces (sticker_base64 plus sound_base64) or one short mp4/webm with its own audio
// and splits it with ffmpeg, because an mp4 is the file people actually have.
// Every sticker cap sits behind one word. WhatsApp's published sticker-pack spec is 500 KB
// and 10 s, but that is the pack spec for third-party sticker apps; stickers sent straight
// through Baileys may take more, and the old bot here never capped the length at all.
// 'standard' is the published numbers, 'extended' is the longer trial. Flip the word to go back.
const STICKER_LIMITS_MODE = 'extended' // 'standard' | 'extended'
const STICKER_LIMITS = {
  standard: { stillBytes: 100 * 1024, animBytes: 500 * 1024, hardBytes: 1024 * 1024, maxSeconds: 10, soundBytes: 256 * 1024, soundSeconds: 10 },
  extended: { stillBytes: 100 * 1024, animBytes: 1024 * 1024, hardBytes: 2 * 1024 * 1024, maxSeconds: 25, soundBytes: 256 * 1024, soundSeconds: 25 }
}[STICKER_LIMITS_MODE]
const STICKER_STILL_MAX_BYTES = STICKER_LIMITS.stillBytes
const STICKER_ANIM_MAX_BYTES = STICKER_LIMITS.animBytes
const STICKER_HARD_MAX_BYTES = STICKER_LIMITS.hardBytes
const STICKER_MAX_SIDE = 512
const STICKER_MAX_SECONDS = STICKER_LIMITS.maxSeconds
const STICKER_SOUND_MAX_BYTES = STICKER_LIMITS.soundBytes
const STICKER_SOUND_MAX_SECONDS = STICKER_LIMITS.soundSeconds
// Files leave the same way stickers do: one base64 body in /sendto, one document in the
// chat with its own name, mime and caption, one receipt. The body cap sits above the
// biggest file we accept once base64 has inflated it by a third.
const FILE_MAX_BYTES = 48 * 1024 * 1024
const REQUEST_MAX_BYTES = 68 * 1024 * 1024

const MIME_BY_EXT = {
  pdf: 'application/pdf',
  apk: 'application/vnd.android.package-archive',
  zip: 'application/zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
  json: 'application/json',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

function extOf(name) {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(String(name || '').trim())
  return m ? m[1].toLowerCase() : ''
}

function mimeForName(name, fallback) {
  return MIME_BY_EXT[extOf(name)] || fallback || 'application/octet-stream'
}

// WhatsApp will not carry a .apk as a document, so an APK leaves wrapped in a zip it can
// carry. Stored, not deflated: an APK is already compressed, so deflating it buys nothing
// and a stored zip is built here without pulling in a dependency.
const CRC_TABLE = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

// One entry, no compression, no extra fields: the smallest zip a phone will open.
function zipStore(name, buf) {
  const fileName = Buffer.from(name, 'utf8')
  const crc = crc32(buf)
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50, 0)
  local.writeUInt16LE(20, 4)
  local.writeUInt16LE(0x0800, 6)
  local.writeUInt16LE(0, 8)
  local.writeUInt16LE(0, 10)
  local.writeUInt16LE(0x21, 12)
  local.writeUInt32LE(crc, 14)
  local.writeUInt32LE(buf.length, 18)
  local.writeUInt32LE(buf.length, 22)
  local.writeUInt16LE(fileName.length, 26)
  local.writeUInt16LE(0, 28)
  const central = Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50, 0)
  central.writeUInt16LE(20, 4)
  central.writeUInt16LE(20, 6)
  central.writeUInt16LE(0x0800, 8)
  central.writeUInt16LE(0, 10)
  central.writeUInt16LE(0, 12)
  central.writeUInt16LE(0x21, 14)
  central.writeUInt32LE(crc, 16)
  central.writeUInt32LE(buf.length, 20)
  central.writeUInt32LE(buf.length, 24)
  central.writeUInt16LE(fileName.length, 28)
  central.writeUInt16LE(0, 30)
  central.writeUInt16LE(0, 32)
  central.writeUInt16LE(0, 34)
  central.writeUInt16LE(0, 36)
  central.writeUInt32LE(0, 38)
  central.writeUInt32LE(0, 42)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt32LE(1, 8)
  end.writeUInt32LE(1, 10)
  end.writeUInt32LE(central.length + fileName.length, 12)
  end.writeUInt32LE(local.length + fileName.length + buf.length, 16)
  return Buffer.concat([local, fileName, buf, central, fileName, end])
}

// The name inside stays the original, so "PhoneDive.apk" arrives as "PhoneDive.apk.zip"
// and unzipping hands back the APK under the name it had.
function wrapApk(name, buf) {
  const inner = name || 'app.apk'
  return { buffer: zipStore(inner, buf), name: inner + '.zip', mime: 'application/zip' }
}
// The two lines WhatsApp shows under a sticker: pack name, then publisher.
const STICKER_PACK_NAME = '𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
const STICKER_PUBLISHER = ''

// Write the sticker metadata WhatsApp reads, as its own EXIF chunk in the webp.
// Same layout the bot's own sticker code writes, done here without a dependency.
function setStickerExif(webpBuffer, packname, publisher) {
  if (!Buffer.isBuffer(webpBuffer) || webpBuffer.length < 12) return webpBuffer
  if (webpBuffer.toString('ascii', 0, 4) !== 'RIFF' || webpBuffer.toString('ascii', 8, 12) !== 'WEBP') return webpBuffer
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
    'sticker-pack-name': packname,
    'sticker-pack-publisher': publisher,
    emojis: ['']
  }), 'utf8')
  const exif = Buffer.concat([
    Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]),
    json
  ])
  exif.writeUIntLE(json.length, 14, 4)
  const chunkHeader = Buffer.alloc(8)
  chunkHeader.write('EXIF', 0, 'ascii')
  chunkHeader.writeUInt32LE(exif.length, 4)
  const pad = exif.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0)
  // Walk the chunks in order, drop any EXIF already there, and append ours last,
  // which is where the webp spec puts it. The VP8X flags bit 0x08 marks it present.
  const parts = []
  let off = 12
  let sawVp8x = false
  while (off + 8 <= webpBuffer.length) {
    const id = webpBuffer.toString('ascii', off, off + 4)
    const size = webpBuffer.readUInt32LE(off + 4)
    const end = off + 8 + size + (size % 2)
    if (end > webpBuffer.length) break
    const chunk = Buffer.from(webpBuffer.subarray(off, end))
    if (id === 'VP8X' && size >= 10) { chunk[8] = chunk[8] | 0x08; sawVp8x = true }
    if (id !== 'EXIF') parts.push(chunk)
    off = end
  }
  if (!sawVp8x) return webpBuffer
  parts.push(chunkHeader, exif, pad)
  const body = Buffer.concat(parts)
  const header = Buffer.alloc(12)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(body.length + 4, 4)
  header.write('WEBP', 8, 'ascii')
  return Buffer.concat([header, body])
}

// Read the real shape of the file from its bytes, so a wrong mimetype from the caller
// cannot make WhatsApp reject it silently.
function stickerInfo(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return null
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    let width = 0
    let height = 0
    let animated = false
    let off = 12
    while (off + 8 <= buf.length) {
      const id = buf.toString('ascii', off, off + 4)
      const size = buf.readUInt32LE(off + 4)
      const d = off + 8
      if (id === 'VP8X' && d + 10 <= buf.length) {
        animated = Boolean(buf[d] & 0x02)
        width = 1 + buf.readUIntLE(d + 4, 3)
        height = 1 + buf.readUIntLE(d + 7, 3)
      } else if (id === 'VP8 ' && d + 10 <= buf.length && !width) {
        if (buf[d + 3] === 0x9d && buf[d + 4] === 0x01 && buf[d + 5] === 0x2a) {
          width = buf.readUInt16LE(d + 6) & 0x3fff
          height = buf.readUInt16LE(d + 8) & 0x3fff
        }
      } else if (id === 'VP8L' && d + 5 <= buf.length && !width) {
        if (buf[d] === 0x2f) {
          const bits = buf.readUInt32LE(d + 1)
          width = (bits & 0x3fff) + 1
          height = ((bits >> 14) & 0x3fff) + 1
        }
      }
      if (!size) break
      off = d + size + (size % 2)
    }
    return { kind: 'webp', mime: 'image/webp', width, height, animated, seconds: null }
  }
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    let seconds = null
    const at = buf.indexOf('mvhd')
    if (at > 0 && at + 32 < buf.length) {
      try {
        if (buf[at + 4] === 0) {
          const timescale = buf.readUInt32BE(at + 16)
          const duration = buf.readUInt32BE(at + 20)
          if (timescale > 0) seconds = Math.round((duration / timescale) * 10) / 10
        } else if (at + 44 < buf.length) {
          const timescale = buf.readUInt32BE(at + 24)
          const duration = Number(buf.readBigUInt64BE(at + 28))
          if (timescale > 0) seconds = Math.round((duration / timescale) * 10) / 10
        }
      } catch { seconds = null }
    }
    return { kind: 'mp4', mime: 'video/mp4', width: 0, height: 0, animated: true, seconds }
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { kind: 'webm', mime: 'video/webm', width: 0, height: 0, animated: true, seconds: null }
  }
  return null
}

// A sticker sound is Ogg Opus or m4a audio, nothing else.
function stickerSoundInfo(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null
  if (buf.toString('ascii', 0, 4) === 'OggS') return { kind: 'opus', mime: 'audio/ogg' }
  if (buf.toString('ascii', 4, 8) === 'ftyp') return { kind: 'm4a', mime: 'audio/mp4' }
  return null
}

// Split a short video into the two halves of a sound sticker: a silent 512x512 animated
// webp, and the sound as mono Ogg Opus the way WhatsApp's sticker guide asks for it.
async function videoToSticker(buf) {
  const ff = process.env.FFMPEG_PATH || ffmpegPath
  if (!ff) throw new Error('ffmpeg is not available here, so the mp4 cannot be split into a sticker and its sound')
  const dir = path.join(os.tmpdir(), 'sticker-' + process.pid)
  fs.mkdirSync(dir, { recursive: true })
  const src = path.join(dir, crypto.randomUUID() + '.mp4')
  const webpPath = path.join(dir, crypto.randomUUID() + '.webp')
  const soundPath = path.join(dir, crypto.randomUUID() + '.opus')
  fs.writeFileSync(src, buf)
  const run = (args) => new Promise((resolve, reject) => {
    execFile(ff, args, { timeout: 60000 }, (err, stdout, stderr) => {
      if (err) reject(new Error(String(stderr || err.message).trim().split('\n').slice(-2).join(' ')))
      else resolve()
    })
  })
  try {
    await run(['-y', '-i', src, '-t', String(STICKER_MAX_SECONDS),
      '-vf', 'fps=15,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black',
      '-c:v', 'libwebp', '-lossless', '0', '-q:v', '55', '-loop', '0', '-an', webpPath])
    const webp = fs.readFileSync(webpPath)
    if (!webp.length) throw new Error('ffmpeg produced an empty webp')
    let sound = null
    try {
      await run(['-y', '-i', src, '-t', String(STICKER_MAX_SECONDS), '-vn', '-ac', '1',
        '-af', 'loudnorm,aresample=48000:async=1:first_pts=0',
        '-c:a', 'libopus', '-b:a', '32k', '-map_metadata', '-1', soundPath])
      const opus = fs.readFileSync(soundPath)
      if (opus.length) sound = opus
    } catch (e) {
      log('sticker video has no usable audio track:', e.message)
    }
    return { webp, sound }
  } finally {
    for (const p of [src, webpPath, soundPath]) { try { fs.unlinkSync(p) } catch {} }
  }
}

export async function sendSticker({ base64, soundBase64, mimetype, noQuote }, jidOverride) {
  await stopComposing(jidOverride || ownerJid())
  if (!sock || !state.linked) throw new Error('WhatsApp socket is not connected')
  const jid = jidOverride || ownerJid()
  let stickerBuf = Buffer.from(String(base64 || '').replace(/\s+/g, ''), 'base64')
  if (!stickerBuf.length) throw new Error('sticker_base64 is required: the bridge does not fetch sticker urls')
  if (stickerBuf.length > STICKER_HARD_MAX_BYTES) {
    throw new Error('sticker source is ' + stickerBuf.length + ' bytes, over the 1 MB limit')
  }
  let soundBuf = soundBase64 ? Buffer.from(String(soundBase64).replace(/\s+/g, ''), 'base64') : null
  let info = stickerInfo(stickerBuf)
  if (!info) throw new Error('not a sticker file: expected a webp, or an mp4/webm with its own sound')
  if (info.kind === 'mp4' || info.kind === 'webm') {
    const split = await videoToSticker(stickerBuf)
    stickerBuf = split.webp
    if (!soundBuf) soundBuf = split.sound
    info = stickerInfo(stickerBuf)
    if (!info || info.kind !== 'webp') throw new Error('the video did not convert into a webp sticker')
  }
  const cap = info.animated ? STICKER_ANIM_MAX_BYTES : STICKER_STILL_MAX_BYTES
  if (stickerBuf.length > cap) {
    throw new Error('sticker is ' + stickerBuf.length + ' bytes; WhatsApp caps ' + (info.animated ? 'animated' : 'still') +
      ' stickers at ' + Math.round(cap / 1024) + ' KB')
  }
  if (info.width && info.height && (info.width > STICKER_MAX_SIDE || info.height > STICKER_MAX_SIDE)) {
    throw new Error('sticker is ' + info.width + 'x' + info.height + '; WhatsApp wants 512x512 or smaller')
  }
  let sound = null
  if (soundBuf && soundBuf.length) {
    const si = stickerSoundInfo(soundBuf)
    if (!si) throw new Error('the sticker sound must be Ogg Opus (.opus) or AAC in .m4a')
    if (soundBuf.length > STICKER_SOUND_MAX_BYTES) {
      throw new Error('sticker sound is ' + soundBuf.length + ' bytes; WhatsApp caps it at 256 KB')
    }
    const secs = stickerInfo(soundBuf)?.seconds || null
    if (secs && secs > STICKER_SOUND_MAX_SECONDS) {
      throw new Error('sticker sound is ' + secs + 's long; WhatsApp allows ' + STICKER_SOUND_MAX_SECONDS + 's or less')
    }
    sound = { kind: si.kind, bytes: soundBuf.length, seconds: secs }
  }
  stickerBuf = setStickerExif(stickerBuf, STICKER_PACK_NAME, STICKER_PUBLISHER)
  const content = { sticker: stickerBuf, mimetype: 'image/webp', isAnimated: info.animated }
  if (soundBuf && soundBuf.length) content.sound = soundBuf
  let quoted = noQuote ? null : peekQuote(jid)
  let sent
  try {
    sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined)
  } catch (e) {
    if (!quoted) throw e
    log('quoted sticker send failed, retrying unquoted:', e.message)
    quoted = null
    sent = await sock.sendMessage(jid, content)
  }
  if (quoted) consumeQuote(jid, quoted.key?.id)
  log('sticker sent', jid, sent?.key?.id, info.animated ? 'animated' : 'still', stickerBuf.length + 'B',
    info.width ? info.width + 'x' + info.height : '', sound ? 'sound ' + sound.kind + ' ' + sound.bytes + 'B' : 'no sound',
    'pack', STICKER_PACK_NAME + '/' + STICKER_PUBLISHER,
    quoted ? 'quoted ' + quoted.key?.id : 'no quote',
    'echo', sent?.message?.stickerMessage?.contextInfo?.stanzaId || '-')
  await recordSent({ id: sent?.key?.id, to: jid.split('@')[0].split(':')[0], kind: sound ? 'sticker-sound' : 'sticker', bytes: stickerBuf.length })
  return { id: sent?.key?.id || null, kind: info.animated ? 'animated' : 'still', bytes: stickerBuf.length, width: info.width, height: info.height, sound }
}

// Voice notes: a short one goes as a real PTT bubble; a long one goes as an audio
// file so it is never truncated or silently dropped. Hard cap is WhatsApp's 16 MB.
const PTT_MAX_BYTES = 2 * 1024 * 1024
const AUDIO_MAX_BYTES = 16 * 1024 * 1024

export async function sendAudio({ url, base64, mimetype, ptt, fileName, seconds, noQuote }, jidOverride) {
 // a voice note is coming: show «recording audio» for a moment instead of typing
 try {
   const jidR = jidOverride || ownerJid()
   await sock.sendPresenceUpdate('recording', jidR)
   presenceLog({ jid: jidR, step: 'recording', ok: true })
   await new Promise(r => setTimeout(r, 3000))
 } catch (e) { presenceLog({ jid: jidOverride || null, step: 'recording', ok: false, error: e.message }) }
 await stopComposing(jidOverride || ownerJid())
 if (!sock || !state.linked) throw new Error('WhatsApp socket is not connected')
 const jid = jidOverride || ownerJid()
 // WhatsApp drops voice messages that arrive without the opus codecs suffix and the
 // duration, so the server never acks them and nothing shows on the phone. Always send
 // the full audio/ogg; codecs=opus mimetype plus a duration in seconds.
 const mimeRaw = mimetype || 'audio/ogg'
 const mime = /^audio\/ogg/i.test(mimeRaw) ? 'audio/ogg; codecs=opus' : mimeRaw
 const durSec = Number.isFinite(Number(seconds)) && Number(seconds) > 0 ? Math.round(Number(seconds)) : null
 const buf = url ? null : Buffer.from(String(base64 || ''), 'base64')
 const size = buf ? buf.length : null
 if (size !== null && size > AUDIO_MAX_BYTES) throw new Error('audio is ' + size + ' bytes, over the 16 MB WhatsApp limit')
 const asFile = size !== null ? size > PTT_MAX_BYTES : false
 const content = asFile
 ? { document: buf, mimetype: mime, fileName: fileName || 'voice-note.ogg' }
 : url
 ? { audio: { url }, mimetype: mime, ptt: ptt !== false, ...(durSec ? { seconds: durSec } : {}) }
 : { audio: buf, mimetype: mime, ptt: ptt !== false, ...(durSec ? { seconds: durSec } : {}) }
 let quoted = noQuote ? null : peekQuote(jid)
 let sent
 try {
   sent = await sock.sendMessage(jid, content, quoted ? { quoted } : undefined)
 } catch (e) {
   if (!quoted) throw e
   log('quoted audio send failed, retrying unquoted:', e.message)
   quoted = null
   sent = await sock.sendMessage(jid, content)
 }
 if (quoted) consumeQuote(jid, quoted.key?.id)
 console.log('[bridge] audio sent', jid, sent?.key?.id, asFile ? 'file' : 'ptt', size, 'mime', mime, 'seconds', durSec,
   quoted ? 'quoted ' + quoted.key?.id : 'no quote',
   'echo', (sent?.message?.audioMessage?.contextInfo?.stanzaId || sent?.message?.documentMessage?.contextInfo?.stanzaId || '-'))
 await recordSent({ id: sent?.key?.id, to: jid.split('@')[0].split(':')[0], kind: asFile ? 'audio-file' : 'audio-ptt', bytes: size })
 return { id: sent?.key?.id || null, asFile, size }
}

// ===== http server =====
// LOSKER bridge service.
// Runs one WhatsApp socket on the حمدان line (+9647801263726) and exposes a small
// HTTP bridge so Instinct can read the user's messages and reply from that number.

const PORT = Number(process.env.PORT || 3000)
// The public path segment is derived from a seed that only lives in the Render env,
// so rotating it is a code change here (bump BRIDGE_SALT) and never needs the seed
// to be handled or re-entered anywhere.
const BRIDGE_SEED = String(process.env.BRIDGE_SEED || process.env.BRIDGE_PATH || '').trim()
const BRIDGE_SALT = 'v2'
const BRIDGE_PATH = BRIDGE_SEED
 ? crypto.createHash('sha256').update(BRIDGE_SEED + ':' + BRIDGE_SALT).digest('hex').slice(0, 32)
 : ''

const json = (res, code, body) => {
 const data = JSON.stringify(body)
 res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
 res.end(data)
}

const readBody = (req) => new Promise((resolve, reject) => {
 let raw = ''
 let size = 0
 req.on('data', (chunk) => {
 size += chunk.length
 if (size > REQUEST_MAX_BYTES) { reject(new Error('body too large')); req.destroy(); return }
 raw += chunk
 })
 req.on('end', () => resolve(raw))
 req.on('error', reject)
})

const server = http.createServer(async (req, res) => {
 try {
 const url = new URL(req.url || '/', 'http://localhost')
 const parts = url.pathname.split('/').filter(Boolean)
 // Never log the query string: message text and reply tokens travel there.
 res.on('finish', () => {
 const safePath = (BRIDGE_PATH && parts[0] === 'bridge' && parts[1] === BRIDGE_PATH)
 ? '/bridge/[seg]' + (parts[2] ? '/' + parts[2] : '')
 : url.pathname
 console.log(`[bridge] ${req.method} ${safePath} -> ${res.statusCode}`)
 })

 if (url.pathname === '/' || url.pathname === '/health') {
 res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
 return res.end('LOSKER bridge ok')
 }

 // public, safe for a watcher: no secrets, no message content
 if (parts.length === 2 && parts[0] === 'bridge' && parts[1] === 'health') {
 const state = getState()
 const pending = await pendingCount().catch(() => null)
 const digitsOnly = String(state.number || '').split('@')[0].split(':')[0].replace(/\D/g, '')
 const masked = digitsOnly ? '••••' + digitsOnly.slice(-4) : null
 return json(res, 200, { linked: Boolean(state.linked), number_masked: masked, pending })
 }

 if (parts.length === 3 && parts[0] === 'bridge' && BRIDGE_PATH && parts[1] === BRIDGE_PATH) {
 const action = parts[2]

 if (action === 'pending' && req.method === 'GET') {
 const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 50, 1), 100)
 const messages = await takePending(limit)
 return json(res, 200, { ok: true, count: messages.length, messages })
 }

 if (action === 'wait' && req.method === 'GET') {
 // long-poll: return the moment an inbound message exists, or empty when the window ends
 const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 50, 1), 100)
 const ms = Math.min(Math.max(Number(url.searchParams.get('ms')) || 55000, 1000), 58000)
 const started = Date.now()
 const deadline = started + ms
 let messages = await takePending(limit)
 while (!messages.length && Date.now() < deadline) {
 await waitForInbound(deadline)
 messages = await takePending(limit)
 }
 return json(res, 200, { ok: true, count: messages.length, waited_ms: Date.now() - started, messages })
 }

 if (action === 'send') {
   // POST only: the GET form is gone, so no message text or reply token ever rides in a URL
   if (req.method !== 'POST') {
     res.setHeader('allow', 'POST')
     return json(res, 405, { error: 'method not allowed: POST only' })
   }
   const raw = await readBody(req)
   let body = {}
   try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
   const text = typeof body.text === 'string' ? body.text.trim() : ''
   const replyToken = body.reply_token ? String(body.reply_token) : ''
   const caption = typeof body.caption === 'string' ? body.caption.trim() : ''
   const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : ''
   const b64 = typeof body.base64 === 'string' ? body.base64.replace(/^data:[^,]*,/, '').trim() : ''
   const mime = typeof body.mime_type === 'string' ? body.mime_type.trim() : ''
   const hasImage = Boolean(imageUrl || b64)
   if (!hasImage && !text) return json(res, 400, { error: 'text or an image is required' })
   if (!hasImage && text.length > 4000) return json(res, 400, { error: 'text too long' })
   if (!replyToken) return json(res, 400, { error: 'reply_token is required' })
   if (b64 && !mime) return json(res, 400, { error: 'mime_type is required with base64' })
   const doc = await findReplyToken(replyToken)
   if (!doc) return json(res, 410, { error: 'reply_token is invalid, expired or already used' })
   try {
     const id = hasImage
       ? await sendImage({ url: imageUrl || null, base64: b64 || null, mimetype: mime || null, caption: caption || text || '' })
       : await sendText(text)
     await consumeReplyToken(replyToken)
     console.log('[bridge] replied to', doc.msg_id, 'as', id, hasImage ? '(image)' : '')
     return json(res, 200, { ok: true, id, msg_id: doc.msg_id, kind: hasImage ? 'image' : 'text' })
   } catch (e) {
     return json(res, 503, { ok: false, error: e.message })
   }
 }

 if (action === 'sendto') {
   // Send to any WhatsApp number from this line (not only the owner). The number is
   // checked with onWhatsApp first so a typo cannot silently create a new chat.
   if (req.method !== 'POST') {
     res.setHeader('allow', 'POST')
     return json(res, 405, { error: 'method not allowed: POST only' })
   }
   const raw = await readBody(req)
   let body = {}
   try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
   const toRaw = String(body.to || '').trim()
   const toJid = toRaw.includes('@') ? toRaw : null
   const to = toJid ? toRaw.split('@')[0].split(':')[0] : toRaw.replace(/[^0-9]/g, '')
   const text = typeof body.text === 'string' ? body.text.trim() : ''
   const caption = typeof body.caption === 'string' ? body.caption.trim() : ''
   const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : ''
   const b64 = typeof body.base64 === 'string' ? body.base64.replace(/^data:[^,]*,/, '').trim() : ''
   const mime = typeof body.mime_type === 'string' ? body.mime_type.trim() : ''
   const audioUrl = typeof body.audio_url === 'string' ? body.audio_url.trim() : ''
   const audioB64 = typeof body.audio_base64 === 'string' ? body.audio_base64.replace(/^data:[^,]*,/, '').trim() : ''
   const vidUrl = typeof body.video_url === 'string' ? body.video_url.trim() : ''
   const vidB64 = typeof body.video_base64 === 'string' ? body.video_base64.replace(/^data:[^,]*,/, '').trim() : ''
   const hasVideo = Boolean(vidUrl || vidB64)
   const docUrl = typeof body.document_url === 'string' ? body.document_url.trim() : ''
   const docB64 = typeof body.document_base64 === 'string' ? body.document_base64.replace(/^data:[^,]*,/, '').trim() : ''
   const hasDoc = Boolean(docUrl || docB64)
   const stickerB64 = typeof body.sticker_base64 === 'string' ? body.sticker_base64.replace(/^data:[^,]*,/, '').trim() : ''
   const soundB64 = typeof body.sound_base64 === 'string' ? body.sound_base64.replace(/^data:[^,]*,/, '').trim() : ''
   const hasSticker = Boolean(stickerB64)
   const hasAudio = Boolean(audioUrl || audioB64)
   const hasImage = Boolean(imageUrl || b64)
   if (to.length < 8) return json(res, 400, { error: 'to must be a full international number, digits only' })
   if (!hasImage && !hasAudio && !hasDoc && !hasVideo && !hasSticker && !text) return json(res, 400, { error: 'text, an image, audio, a video, a document or a sticker is required' })
   if (!hasImage && text.length > 4000) return json(res, 400, { error: 'text too long' })
   if (b64 && !mime) return json(res, 400, { error: 'mime_type is required with base64' })
   if (!sock || !state.linked) return json(res, 503, { ok: false, error: 'WhatsApp socket is not connected' })
   const jid = toJid || `${to}@s.whatsapp.net`
   let exists = toJid ? true : null
   try {
     if (!toJid) {
     const hit = await sock.onWhatsApp(jid)
     const first = Array.isArray(hit) ? hit[0] : null
     exists = first ? Boolean(first.exists) : false
     }
   } catch (e) {
     return json(res, 502, { ok: false, error: 'whatsapp lookup failed: ' + e.message })
   }
   if (!exists) return json(res, 404, { ok: false, to, error: 'number is not on WhatsApp' })
   try {
     const sticker = hasSticker
       ? await sendSticker({ base64: stickerB64, soundBase64: soundB64 || null, mimetype: mime, noQuote: body.quote !== true }, jid)
       : null
     const audio = hasAudio
       ? await sendAudio({ url: audioUrl || null, base64: audioB64 || null, mimetype: mime || 'audio/ogg', ptt: body.ptt !== false, fileName: body.file_name || undefined, seconds: body.seconds }, jid)
       : null
     let docId = null
     let docInfo = null
     if (hasDoc) {
       if (!docB64) throw new Error('document_url is not supported, send document_base64')
       let dbuf = Buffer.from(docB64, 'base64')
       if (!dbuf.length) throw new Error('document is empty')
       if (dbuf.length > FILE_MAX_BYTES) {
         throw new Error('document is ' + dbuf.length + ' bytes, over the ' + Math.round(FILE_MAX_BYTES / (1024 * 1024)) + ' MB limit')
       }
       let dname = String(body.file_name || '').trim() || 'file.bin'
       let dmime = mime || mimeForName(dname)
       let wrapped = false
       if (body.wrap_apk !== false && (extOf(dname) === 'apk' || dmime === 'application/vnd.android.package-archive')) {
         const z = wrapApk(dname, dbuf)
         dbuf = z.buffer
         dname = z.name
         dmime = z.mime
         wrapped = true
       }
       const dres = await sock.sendMessage(jid, { document: dbuf, mimetype: dmime, fileName: dname, caption: caption || text || '' })
       docId = dres?.key?.id || null
       docInfo = { bytes: dbuf.length, fileName: dname, mime: dmime, wrapped }
       console.log('[bridge] document sent', jid, docId, dbuf.length, 'mime', dmime, wrapped ? 'wrapped apk' : '')
       await recordSent({ id: docId, to: jid.split('@')[0].split(':')[0], kind: 'document', bytes: dbuf.length })
     }
     const videoId = hasVideo
       ? await sendVideo({ url: vidUrl || null, base64: vidB64 || null, mimetype: mime || 'video/mp4', caption: caption || text || '', noQuote: body.quote !== true }, jid)
       : null
     const id = hasSticker
       ? sticker.id
       : hasVideo
       ? videoId
       : hasDoc
       ? docId
       : hasAudio
       ? audio.id
       : hasImage
       ? await sendImage({ url: imageUrl || null, base64: b64 || null, mimetype: mime || null, caption: caption || text || '', noQuote: body.quote !== true }, jid)
       : await sendText(text, jid, { noQuote: body.quote !== true })
     const kind = hasSticker ? 'sticker' : hasVideo ? 'video' : hasDoc ? 'document' : hasAudio ? (audio.asFile ? 'audio-file' : 'audio-ptt') : hasImage ? 'image' : 'text'
     console.log('[bridge] sendto', to, id, kind, hasAudio ? '(' + audio.size + ' bytes)' : hasSticker ? '(' + sticker.bytes + ' bytes ' + sticker.kind + (sticker.sound ? ' + sound ' + sticker.sound.bytes + 'B' : '') + ')' : '')
     return json(res, 200, { ok: true, id, to, kind, bytes: hasSticker ? sticker.bytes : hasAudio ? audio.size : undefined, sound: hasSticker ? sticker.sound : undefined, document: docInfo || undefined })
   } catch (e) {
     return json(res, 503, { ok: false, error: e.message })
   }
 }

 if (action === 'notify') {
   // Owner push: text or an image to the owner's own chat, no reply token needed, so
   // scheduled briefings can reach him even when he has not written first.
   if (req.method !== 'POST') {
     res.setHeader('allow', 'POST')
     return json(res, 405, { error: 'method not allowed: POST only' })
   }
   const raw = await readBody(req)
   let body = {}
   try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
   const text = typeof body.text === 'string' ? body.text.trim() : ''
   const caption = typeof body.caption === 'string' ? body.caption.trim() : ''
   const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : ''
   const b64 = typeof body.base64 === 'string' ? body.base64.replace(/^data:[^,]*,/, '').trim() : ''
   const mime = typeof body.mime_type === 'string' ? body.mime_type.trim() : ''
   const hasImage = Boolean(imageUrl || b64)
   if (!hasImage && !text) return json(res, 400, { error: 'notify needs text or an image' })
   if (!hasImage && text.length > 4000) return json(res, 400, { error: 'text too long' })
   if (b64 && !mime) return json(res, 400, { error: 'mime_type is required with base64' })
   try {
     const id = hasImage
       ? await sendImage({ url: imageUrl || null, base64: b64 || null, mimetype: mime || null, caption: caption || text || '', noQuote: true })
       : await sendText(text, null, { noQuote: true })
     console.log('[bridge] notify sent', id, hasImage ? '(image)' : '')
     return json(res, 200, { ok: true, id, kind: hasImage ? 'image' : 'text' })
   } catch (e) {
     return json(res, 503, { ok: false, error: e.message })
   }
 }

 if (action === 'botrepair' && (req.method === 'POST' || req.method === 'GET')) {
 // Wipe the bot's dead session on disk and in Atlas, then restart the worker so
 // it asks WhatsApp for a fresh pairing code (the code prints to its stdout).
 let files = 0
 try {
 const dir = path.join(process.cwd(), 'sessions')
 for (const f of fs.readdirSync(dir)) {
 const p = path.join(dir, f)
 try { if (fs.statSync(p).isFile()) { fs.unlinkSync(p); files++ } } catch {}
 }
 } catch (e) { console.log('[bot] session wipe:', e.message) }
 let docs = 0
 try {
 if (URI) {
 const c = new MongoClient(URI, { serverSelectionTimeoutMS: 15000 })
 await c.connect()
 const r = await c.db(process.env.MONGODB_DB || 'wabot').collection('sessions').deleteMany({})
 docs = r.deletedCount || 0
 await c.close()
 }
 } catch (e) { console.log('[bot] atlas wipe:', e.message) }
 botManualReset = true
 try { if (botWorker) botWorker.kill() } catch {}
 return json(res, 200, { ok: true, files, docs, restarting: true })
 }

 if (action === 'botrestart' && (req.method === 'POST' || req.method === 'GET')) {
 botManualReset = true
 try { if (botWorker) botWorker.kill() } catch {}
 botRunning = false
 botWorker = null
 startBotWorker()
 return json(res, 200, { ok: true, restarted: true, running: botRunning, pid: botWorker ? botWorker.pid : null })
 }

 if (action === 'botlog' && req.method === 'GET') {
 return json(res, 200, { ok: true, running: botRunning, pid: botWorker ? botWorker.pid : null, lines: botLog.slice(-120) })
 }

 if (action === 'mlog' && req.method === 'GET') {
 return json(res, 200, { ok: true, count: MAIN_LOG.length, lines: MAIN_LOG.slice(-200) })
 }

 if (action === 'status' && req.method === 'GET') {
 const state = getState()
 const pending = await pendingCount().catch(() => null)
 return json(res, 200, { ok: true, ...state, pending })
 }

 if (action === 'relink' && req.method === 'POST') {
   // Recover from an unlinked device: WhatsApp closed the socket with 401 and the
   // stored creds still say "registered", so requestCode() refuses to mint a code.
   // Wipe the bridge session on disk and in Atlas, start a clean socket, then pair.
   try {
     try { sock?.end?.(undefined) } catch {}
     const c = new MongoClient(URI, { serverSelectionTimeoutMS: 15000 })
     await c.connect()
     const db = c.db(HAMDAN_DB)
     await db.collection('sessions').deleteMany({})
     await db.collection('sessions_backup').deleteMany({})
     await c.close()
     try {
       for (const f of fs.readdirSync(DIR)) {
         const p = path.join(DIR, f)
         try { if (fs.statSync(p).isFile()) fs.unlinkSync(p) } catch {}
       }
     } catch {}
     sock = null
     authState = null
     saveCreds = null
     state.linked = false
     state.number = null
     state.connection = 'starting'
     state.lastCode = null
     state.codeAt = 0
     stopped = false
     reconnecting = false
     attempts = 0
     await connect()
     let code = null
     let lastErr = null
     for (let i = 0; i < 4 && !code; i++) {
       await new Promise(r => setTimeout(r, 3000))
       try { code = await requestCode(true) } catch (e) { lastErr = e.message }
     }
     if (!code) return json(res, 503, { ok: false, error: lastErr || 'could not request a pairing code' })
     return json(res, 200, { ok: true, code, at: new Date().toISOString() })
   } catch (e) {
     return json(res, 503, { ok: false, error: e.message })
   }
 }

 if (action === 'receipt' && req.method === 'GET') {
   // sent / delivered / read for a message we sent, straight from Baileys' acks
   const id = String(url.searchParams.get('id') || '').trim()
   if (!id) return json(res, 400, { error: 'id is required' })
   try {
     const c = await sentStore()
     const doc = await c.findOne({ _id: id })
     if (!doc) return json(res, 404, { ok: false, error: 'unknown message id' })
     return json(res, 200, { ok: true, id, status: doc.status, status_code: doc.status_code ?? null, to: doc.to ?? null, kind: doc.kind ?? null, bytes: doc.bytes ?? null, sent_at: doc.sent_at ?? null, updated_at: doc.updated_at ?? null })
   } catch (e) {
     return json(res, 503, { ok: false, error: e.message })
   }
 }

 if (action === 'pair' && req.method === 'POST') {
 try {
 const code = await pairNow()
 return json(res, 200, { ok: true, code, at: new Date().toISOString() })
 } catch (e) {
 return json(res, 503, { ok: false, error: e.message })
 }
 }

 // ----- telegram destination (account mode) -----
 if (action === 'tgstatus' && req.method === 'GET') {
 return json(res, 200, { ok: true, ...tg.status(), takeover: TG_TAKEOVER })
 }

 if (action === 'tglogin' && req.method === 'POST') {
 try {
 const r = await tg.startLogin()
 return json(res, 200, r)
 } catch (e) {
 return json(res, 503, { ok: false, error: e.message })
 }
 }

 if (action === 'tgcode' && req.method === 'POST') {
 const raw = await readBody(req)
 let body = {}
 try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
 try {
 const r = await tg.submitCode(body.code)
 return json(res, 200, r)
 } catch (e) {
 return json(res, 422, { ok: false, error: e.message })
 }
 }

 if (action === 'tgpass' && req.method === 'POST') {
 const raw = await readBody(req)
 let body = {}
 try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
 try {
 const r = await tg.submitPassword(body.password)
 return json(res, 200, r)
 } catch (e) {
 return json(res, 422, { ok: false, error: e.message })
 }
 }

 if (action === 'tgdialogs' && req.method === 'GET') {
 try {
 const dialogs = await tg.listDialogs(url.searchParams.get('limit') || 40)
 return json(res, 200, { ok: true, dialogs })
 } catch (e) {
 return json(res, 503, { ok: false, error: e.message })
 }
 }

 if (action === 'tgchat' && req.method === 'POST') {
 const raw = await readBody(req)
 let body = {}
 try { body = JSON.parse(raw || '{}') } catch { return json(res, 400, { error: 'invalid json' }) }
 try {
 const chat = await tg.setChat(body.chat)
 return json(res, 200, { ok: true, chat })
 } catch (e) {
 return json(res, 422, { ok: false, error: e.message })
 }
 }

 // One-off password page: the vault types the 2FA password straight in, so it
 // never travels through chat and never reaches an agent's context.
 const page = (body) => {
 res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
 res.end('<!doctype html><html><head><meta name=viewport content="width=device-width,initial-scale=1"><title>Telegram sign-in</title>' +
 '<style>body{font-family:system-ui,sans-serif;background:#0f1720;color:#e7edf3;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}' +
 'form{background:#17222d;padding:28px;border-radius:14px;width:min(92vw,360px)}h1{font-size:18px;margin:0 0 6px}p{font-size:13px;color:#93a4b5;margin:0 0 18px}' +
 'input,button{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border-radius:9px;border:1px solid #2b3a49;background:#0f1720;color:#e7edf3}' +
 'button{margin-top:12px;background:#2f81f7;border:0;font-weight:600;cursor:pointer}button:disabled{opacity:.6}</style></head><body><form method=post>' +
 '<h1>Telegram sign-in</h1><p>' + body + '</p>' +
 '<input type=password name=password autocomplete=current-password placeholder="Telegram password" required autofocus>' +
 '<button type=submit>Sign in</button></form></body></html>')
 return
 }
 if (action === 'tg2fa' && req.method === 'GET') {
 return page('Enter the Telegram two-step password to finish signing in.')
 }
 if (action === 'tg2fa' && req.method === 'POST') {
 const raw = await readBody(req)
 let pw = ''
 const ct = String(req.headers['content-type'] || '')
 if (ct.includes('application/x-www-form-urlencoded')) {
 pw = new URLSearchParams(raw).get('password') || ''
 } else {
 try { pw = JSON.parse(raw || '{}').password || '' } catch {}
 }
 if (!pw) return page('Password was empty. Go back and try again.')
 try {
 await tg.submitPassword(pw)
 console.log('[tg] 2fa accepted')
 return page('Signed in. You can close this page.')
 } catch (e) {
 console.log('[tg] 2fa failed:', e.message)
 return page('That did not work: ' + String(e.message).replace(/[<>&]/g, '') + '. Go back and try again.')
 }
 }

 if (action === 'tglogout' && req.method === 'POST') {
 try {
 const r = await tg.logout()
 return json(res, 200, r)
 } catch (e) {
 return json(res, 503, { ok: false, error: e.message })
 }
 }

 return json(res, 404, { error: 'not found' })
 }

 res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
 res.end('Not found')
 } catch (e) {
 json(res, 500, { error: e.message })
 }
})

// Telegram is his second path to me: if WhatsApp is linked but Telegram is not, his
// messages reach nobody. Flag it in status so the watchdog can speak up, and clear it
// on its own once Telegram reconnects. Telegram cannot alert on its own outage.
setInterval(() => {
 try {
   if (!tg) return
   const tgOk = tg.ready()
   if (state.linked && !tgOk) {
     if (state.alert !== 'whatsapp up, telegram not connected') {
       state.alert = 'whatsapp up, telegram not connected'
       log('ALERT: WhatsApp linked but Telegram is not connected; his DMs reach nobody')
     }
   } else if (state.alert === 'whatsapp up, telegram not connected') {
     state.alert = null
     log('telegram reconnected; clearing the alert')
   }
 } catch {}
}, 60000)

server.listen(PORT, '0.0.0.0', () => {
  console.log('[bridge] HTTP listening on :' + PORT)
  // Which Baileys build is installed, and does it carry sticker sound support?
  try {
    const pkgPath = path.join(process.cwd(), 'node_modules', 'baileys', 'package.json')
    const ver = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version
    let hits = -1
    for (const rel of ['lib/Utils/messages.js', 'lib/Utils/messages.cjs', 'lib/index.js']) {
      try {
        const src = fs.readFileSync(path.join(process.cwd(), 'node_modules', 'baileys', rel), 'utf8')
        hits = (src.match(/sound/gi) || []).length
        if (hits > 0) { log('baileys', ver, 'sound mentions in', rel + ':', hits); break }
      } catch {}
    }
    if (hits === 0) log('baileys', ver, 'no sound support found in its messages module')
    else if (hits < 0) log('baileys', ver, 'could not read its messages module')
  } catch (e) {
    log('baileys build check failed:', e.message)
  }
})

process.on('unhandledRejection', (e) => console.log('[bridge] unhandled rejection:', e?.message || e))
process.on('uncaughtException', (e) => console.log('[bridge] uncaught exception:', e?.message || e))

startBot().catch((e) => console.log('[bridge] start failed:', e.message))

// ===== telegram destination =====
// Signs in as the owner's own Telegram account, posts his WhatsApp DMs into his chat
// with the bot there, and pushes the bot's replies back to him on WhatsApp.
tg = createTelegram({
 apiId: process.env.TG_API_ID,
 apiHash: process.env.TG_API_HASH,
 phone: process.env.TG_PHONE || '+' + OWNER,
 getDb: () => getDb(BRIDGE_DB),
 onReply: async ({ text, id, media }) => {
 // The socket is briefly down during a restart or reconnect; a reply must not be
 // dropped because of that, so keep trying for up to a minute before giving up.
 const t0 = Date.now()
 const body = String(text || '').slice(0, 4000)
 // Mirror the media too: his Telegram reply may be a voice note, and text alone
 // never reaches him there. Audio goes as a PTT bubble (or a file above the cap).
 if (media && media.base64) {
   const mm = String(media.mime || '').toLowerCase()
   try {
     if (media.kind === 'sticker' || mm === 'image/webp' || mm.includes('webm') || mm.includes('x-tgs')) {
       // A sticker reply from Telegram: webp goes straight out, a webm video sticker is
       // converted to mp4 first, and a Lottie tgs has no WhatsApp equivalent.
       if (mm.includes('x-tgs')) {
         console.log('[tg] reply', id, 'animated tgs sticker skipped: WhatsApp has no Lottie stickers')
       } else {
         const r = await sendSticker({ base64: media.base64, mimetype: mm || 'image/webp' })
         console.log('[tg] reply', id, '-> whatsapp sticker', r.id, r.kind, r.bytes + 'B')
       }
     } else if (media.kind === 'audio') {
       const r = await sendAudio({ base64: media.base64, mimetype: media.mime || 'audio/ogg', ptt: true, fileName: media.fileName })
       console.log('[tg] reply', id, '-> whatsapp audio', r.id, r.asFile ? '(file)' : '(ptt)', r.size + 'B')
     } else if (media.kind === 'image' || String(media.mime || '').startsWith('image/')) {
       const wid = await sendImage({ base64: media.base64, mimetype: media.mime || 'image/jpeg' })
       console.log('[tg] reply', id, '-> whatsapp image', wid)
     } else if (String(media.mime || '').startsWith('video/')) {
       // Video keeps its own bubble; the media classifier calls anything that is not audio
       // or an image a document, so the mimetype decides here.
       const wid = await sendVideo({ base64: media.base64, mimetype: media.mime || 'video/mp4' })
       console.log('[tg] reply', id, '-> whatsapp video', wid, media.bytes + 'B')
     } else {
       console.log('[tg] reply', id, 'media kind', media.kind, 'not mirrored')
     }
   } catch (e) {
     console.log('[tg] media mirror failed for reply', id + ':', e.message)
   }
 }
 if (!body) return
 for (let attempt = 1; attempt <= 30; attempt++) {
 try {
 const wid = await sendText(body)
 console.log('[tg] reply', id, '-> whatsapp', wid, 'in', Date.now() - t0 + 'ms', attempt > 1 ? '(attempt ' + attempt + ')' : '')
 return
 } catch (e) {
 console.log('[tg] reply', id, 'attempt', attempt, 'failed:', e.message)
 if (attempt === 30) {
 console.log('[tg] whatsapp send failed for reply', id, 'after', attempt, 'attempts:', e.message)
 return
 }
 await new Promise(r => setTimeout(r, 2000))
 }
 }
 },
})
tg.start().catch((e) => console.log('[tg] start failed:', e.message))

// Bot session first (it lives in ./sessions, restored from Atlas), then the bot worker.
try {
  const restored = await restoreSession()
  console.log('[bot] session restore:', restored ? 'ok' : 'skipped')
} catch (e) {
  console.log('[bot] session restore failed:', e.message)
}
startBotWorker()

// Watchdog: the bot code can die on its own uncaught errors, and a fork can fail
// under memory pressure. If no worker is alive, start one.
setInterval(() => {
  if (!botRunning || !botWorker) {
    console.log('[bot] watchdog: no worker alive, restarting')
    botRunning = false
    botManualReset = true
    startBotWorker()
  }
}, 120000)
