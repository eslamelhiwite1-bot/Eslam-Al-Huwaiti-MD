// ===== telegram destination (account mode) =====
// MTProto via GramJS, signed in as the owner's OWN Telegram account. A WhatsApp DM
// that reaches the bridge is posted into his chat with the Instinct bot exactly as
// if he typed it there, and the bot's reply in that chat is pushed back to him on
// WhatsApp. One round trip, no agent in the middle.
//
// Privacy and safety rules baked in here:
// - only the one confirmed chat is ever read (inbound filter on its peer id) or written;
// - his own outbound messages (m.out) are never forwarded back to WhatsApp;
// - nothing from other people, groups or channels is touched;
// - the api hash, login code and 2FA password are never logged;
// - the session lives in MongoDB, so a restart or redeploy needs no new login.
import { Api, TelegramClient } from 'telegram'
import { StringSession } from 'telegram/sessions/index.js'
import { NewMessage } from 'telegram/events/index.js'

const SETTINGS = 'tg_settings'
const SESSION = 'tg_session'
const REVOKED = new Set(['AUTH_KEY_UNREGISTERED', 'SESSION_REVOKED', 'SESSION_EXPIRED', 'USER_DEACTIVATED', 'USER_DEACTIVATED_BAN', 'AUTH_KEY_DUPLICATED'])
const isRevoked = (e) => REVOKED.has(e?.errorMessage)

const textOf = (t) => (typeof t === 'string' ? t : t?.text ?? '')

// Render (and any env UI) can leave stray whitespace or wrapping quotes on a pasted secret.
const clean = (v) => String(v ?? '').trim().replace(/^["']|["']$/g, '').trim()

export function createTelegram({ apiId, apiHash, phone, getDb, onReply, log = console.log }) {
  apiId = clean(apiId)
  apiHash = clean(apiHash)
  phone = clean(phone)
  const enabled = Number(apiId) > 0 && String(apiHash ?? '').length >= 16
  const state = {
    connection: enabled ? 'logged_out' : 'disabled',
    me: null,
    chat: null,
    lastError: null,
    sent: 0,
    received: 0,
  }
  let client = null
  let chatEntity = null
  let chatTarget = ''
  let chatUsername = ''
  let loginPhone = String(phone ?? '')
  let phoneCodeHash = null
  let passwordPending = false
  let booting = null
  const seen = new Set()
  let queue = Promise.resolve()

  const note = (...a) => log('[tg]', ...a)

  async function settings() {
    const db = await getDb()
    return db.collection(SETTINGS)
  }
  async function sessions() {
    const db = await getDb()
    return db.collection(SESSION)
  }

  function paced(fn) {
    const p = queue.catch(() => {}).then(fn)
    queue = p.catch(() => {})
    return p
  }

  async function dropClient() {
    const c = client
    client = null
    try { await c?.disconnect() } catch {}
    try { await c?.destroy?.() } catch {}
  }

  async function newClient(session = '') {
    await dropClient()
    client = new TelegramClient(new StringSession(session), Number(apiId), String(apiHash), {
      connectionRetries: 10,
      autoReconnect: true,
    })
    client.setLogLevel?.('error')
    await client.connect()
  }

  async function saveSession() {
    const session = client?.session?.save?.() || ''
    if (!session) return
    const col = await sessions()
    await col.updateOne({ _id: 'account' }, { $set: { session, at: new Date() } }, { upsert: true })
  }

  async function loadSession() {
    const col = await sessions()
    const doc = await col.findOne({ _id: 'account' })
    return doc?.session || ''
  }

  async function saveChat(target) {
    const col = await settings()
    await col.updateOne({ _id: 'chat' }, { $set: { target: String(target), username: chatUsername || null, at: new Date() } }, { upsert: true })
  }
  async function loadChat() {
    const col = await settings()
    const doc = await col.findOne({ _id: 'chat' })
    return { target: doc?.target || '', username: doc?.username || '' }
  }

  async function resolve(target) {
    const t = String(target)
    try {
      return await client.getEntity(t)
    } catch (e) {
      // A bare numeric id is only known to Telegram once the entity is cached,
      // so after a restart the chat has to be found in the dialog list first.
      const dialogs = await client.getDialogs({ limit: 100 })
      const hit = dialogs.find((d) => String(d.entity?.id ?? d.id) === t)
      if (hit?.entity) return hit.entity
      throw e
    }
  }

  // A reply can be a voice note or a file, not only text. Pull the bytes here so the
  // WhatsApp side can mirror it; without this the media never leaves Telegram.
  async function mediaOf(m) {
    try {
      const media = m.media
      if (!media) return null
      const cls = media?.className || ''
      if (cls !== 'MessageMediaDocument' && cls !== 'MessageMediaPhoto') return null
      const doc = media.document || null
      const mime = doc?.mimeType || (cls === 'MessageMediaPhoto' ? 'image/jpeg' : 'application/octet-stream')
      let kind = 'document'
      if (m.voice || mime.startsWith('audio/')) kind = 'audio'
      else if (cls === 'MessageMediaPhoto' || mime.startsWith('image/')) kind = 'image'
      const buf = await client.downloadMedia(m, {})
      if (!buf || !buf.length) return null
      return {
        kind,
        mime,
        bytes: buf.length,
        base64: Buffer.from(buf).toString('base64'),
        fileName: m.file?.name || (kind === 'audio' ? 'voice-note.ogg' : kind === 'image' ? 'photo.jpg' : 'file.bin'),
      }
    } catch (e) {
      note('media download failed:', e.message)
      return null
    }
  }

  // Auto-delete: the Telegram chat must stay empty. Messages the bridge posts there as
  // the owner are deleted once the bot has answered them; the bot's replies are deleted
  // from this account's side once they have been forwarded to WhatsApp. A failed delete
  // is logged and never blocks the relay.
  const postedToTelegram = []

  async function deleteMessages(ids, revoke) {
    const list = (ids || []).filter(Boolean)
    if (!list.length || !client || state.connection !== 'open' || !chatEntity) return
    try {
      await client.deleteMessages(chatEntity, list, { revoke: Boolean(revoke) })
      note('deleted', list.join(','), revoke ? '(both sides)' : '(this side)')
    } catch (e) {
      note('delete failed for', list.join(','), ':', e.message)
    }
  }

  async function clearPostedToTelegram() {
    const ids = postedToTelegram.splice(0).map((x) => x.id)
    if (ids.length) await deleteMessages(ids, true)
  }

  // Anything the bot has not answered within a minute is removed anyway, so the chat
  // cannot fill up with messages the bot chose to ignore.
  setInterval(() => {
    const cutoff = Date.now() - 60000
    const ready = []
    for (let i = postedToTelegram.length - 1; i >= 0; i -= 1) {
      if (postedToTelegram[i].at < cutoff) ready.push(postedToTelegram.splice(i, 1)[0].id)
    }
    if (ready.length) deleteMessages(ready, true)
  }, 30000).unref?.()

  async function onIncoming(m) {
    try {
      if (!m || m.out) return // our own sends, and edits of them, never go back
      const peer = m.peerId
      if (!chatEntity || peer?.className !== 'PeerUser') return
      if (String(peer.userId) !== String(chatEntity.id)) return
      const key = String(m.id)
      if (seen.has(key)) return
      seen.add(key)
      if (seen.size > 2000) seen.delete(seen.values().next().value)
      const text = String(m.message ?? '').trim()
      const media = await mediaOf(m)
      if (!text && !media) {
        note('reply', key, 'has no text and no media, skipped')
        return
      }
      state.received += 1
      note('reply', key, 'chars=' + text.length, 'media=' + (media ? media.kind + ' ' + media.bytes + 'B' : 'none'), '-> whatsapp')
      try {
        await onReply({ text, id: key, date: m.date, media })
      } finally {
        // The reply is now on WhatsApp (or the forward gave up after its retries), and
        // the messages the bridge posted for this exchange have been answered: clear both
        // so his Telegram chat stays empty.
        await deleteMessages([m.id], false)
        await clearPostedToTelegram()
      }
    } catch (e) {
      note('inbound failed:', e.message)
    }
  }

  async function onAuthorized() {
    const me = await client.getMe()
    state.me = {
      id: String(me.id),
      username: me.username ?? null,
      name: [me.firstName, me.lastName].filter(Boolean).join(' ') || me.username || String(me.id),
    }
    client.addEventHandler((e) => onIncoming(e.message), new NewMessage({}))
    await saveSession()
    Object.assign(state, { connection: 'open', lastError: null })
    phoneCodeHash = null
    passwordPending = false
    note('connected as', state.me.name, state.me.username ? '@' + state.me.username : '')
    if (!chatTarget) {
      const saved = await loadChat()
      chatTarget = saved.target
      chatUsername = saved.username || ''
    }
    if (chatTarget || chatUsername) {
      try {
        await setChat(chatUsername ? '@' + String(chatUsername).replace(/^@/, '') : chatTarget)
      } catch (e) {
        note('saved chat could not be resolved:', e.message)
        try {
          await setChat(chatTarget)
        } catch (e2) {
          note('saved chat retry failed:', e2.message)
        }
      }
    }
  }

  async function handleError(e) {
    if (isRevoked(e)) {
      state.connection = 'revoked'
      state.lastError = e.errorMessage ?? 'session_revoked'
      await dropClient()
      try {
        const col = await sessions()
        await col.deleteOne({ _id: 'account' })
      } catch {}
      note('session ended outside the bridge:', state.lastError)
    }
  }

  async function start() {
    if (!enabled) {
      note('disabled: set TG_API_ID and TG_API_HASH on the service')
      return false
    }
    if (booting) return booting
    booting = (async () => {
      try {
        const session = await loadSession()
        if (!session) {
          state.connection = 'logged_out'
          note('no stored session: login needed')
          return false
        }
        await newClient(session)
        let ok = false
        try { ok = await client.checkAuthorization() } catch {}
        if (!ok) {
          state.connection = 'revoked'
          note('stored session is not authorized; login needed')
          const col = await sessions()
          await col.deleteOne({ _id: 'account' }).catch(() => {})
          return false
        }
        await onAuthorized()
        return true
      } catch (e) {
        state.lastError = e.message
        note('start failed:', e.message)
        return false
      } finally {
        booting = null
      }
    })()
    return booting
  }

  async function startLogin() {
    if (!enabled) throw new Error('telegram disabled: TG_API_ID/TG_API_HASH not set')
    if (state.connection === 'open') return { ok: true, already: true, ...status() }
    await newClient('')
    let sent
    try {
      sent = await client.sendCode({ apiId: Number(apiId), apiHash: String(apiHash) }, loginPhone)
    } catch (e) {
      note('login start failed:', e.errorMessage ?? e.message)
      if (e.seconds) throw new Error('rate limited: retry after ' + e.seconds + 's')
      throw new Error(e.errorMessage ?? e.message)
    }
    phoneCodeHash = sent.phoneCodeHash
    passwordPending = false
    Object.assign(state, { connection: 'code_sent', lastError: null })
    note('login code sent via', sent.isCodeViaApp ? 'telegram app' : 'sms')
    return { ok: true, via_app: Boolean(sent.isCodeViaApp), connection: state.connection }
  }

  async function submitCode(code) {
    if (state.connection !== 'code_sent' || !client) throw new Error('request a code first')
    try {
      const res = await client.invoke(new Api.auth.SignIn({
        phoneNumber: loginPhone,
        phoneCodeHash,
        phoneCode: String(code ?? '').trim(),
      }))
      if (res?.className === 'auth.AuthorizationSignUpRequired') throw new Error('this number has no Telegram account')
    } catch (e) {
      if (e.errorMessage === 'SESSION_PASSWORD_NEEDED') {
        const pw = await client.invoke(new Api.account.GetPassword()).catch(() => null)
        passwordPending = true
        state.connection = 'password_needed'
        return { ok: true, password_needed: true, hint: pw?.hint ?? null }
      }
      if (e.seconds) throw new Error('rate limited: retry after ' + e.seconds + 's')
      throw new Error(e.errorMessage ?? e.message)
    }
    await onAuthorized()
    return { ok: true, ...status() }
  }

  async function submitPassword(password) {
    if (!passwordPending || !client) throw new Error('no password requested')
    let failure = null
    try {
      await client.signInWithPassword({ apiId: Number(apiId), apiHash: String(apiHash) }, {
        password: async () => String(password ?? ''),
        onError: async (e) => { failure = e; return true },
      })
    } catch (e) {
      failure = failure || e
    }
    if (failure) {
      if (failure.seconds) throw new Error('rate limited: retry after ' + failure.seconds + 's')
      throw new Error(failure.errorMessage ?? failure.message ?? 'wrong password')
    }
    await onAuthorized()
    return { ok: true, ...status() }
  }

  /** Resolve and lock the one chat the bridge is allowed to use. */
  async function setChat(target) {
    if (!client || state.connection !== 'open') throw new Error('telegram is not logged in')
    const entity = await resolve(target)
    if (entity?.className !== 'User') throw new Error('not a private user/bot chat: ' + (entity?.className || 'unknown'))
    chatEntity = entity
    chatTarget = String(entity.id)
    chatUsername = entity.username || ''
    await saveChat(chatTarget)
    state.chat = {
      id: String(entity.id),
      username: entity.username ?? null,
      name: [entity.firstName, entity.lastName].filter(Boolean).join(' ') || entity.username || String(entity.id),
      bot: Boolean(entity.bot),
    }
    note('chat locked to', state.chat.name, state.chat.bot ? '(bot)' : '', state.chat.id)
    return state.chat
  }

  /** Recent dialogs, for picking the Instinct chat. Names and ids only, nothing is read from them. */
  async function listDialogs(limit = 40) {
    if (!client || state.connection !== 'open') throw new Error('telegram is not logged in')
    const dialogs = await client.getDialogs({ limit: Math.min(Math.max(Number(limit) || 40, 1), 100) })
    return dialogs.map((d) => {
      const e = d.entity || {}
      return {
        id: String(e.id ?? d.id),
        name: d.name || [e.firstName, e.lastName].filter(Boolean).join(' ') || e.username || String(e.id),
        username: e.username ?? null,
        kind: e.bot ? 'bot' : e.className === 'User' ? 'user' : d.isGroup ? 'group' : 'channel',
        unread: d.unreadCount ?? 0,
      }
    })
  }

  async function deliver(text) {
    if (state.connection !== 'open' || !client || !chatEntity) throw new Error('telegram is not ready')
    const body = String(text ?? '').slice(0, 4000)
    const sent = await paced(() => client.sendMessage(chatEntity, { message: body, linkPreview: false }))
    state.sent += 1
    if (sent?.id) postedToTelegram.push({ id: sent.id, at: Date.now() })
    return sent?.id ?? null
  }

  function ready() {
    return state.connection === 'open' && Boolean(client) && Boolean(chatEntity)
  }

  function status() {
    return {
      enabled,
      connection: state.connection,
      me: state.me,
      chat: state.chat,
      phone_masked: loginPhone ? '••••' + String(loginPhone).replace(/\D/g, '').slice(-4) : null,
    diag: {
      api_id_len: String(apiId ?? '').length,
      api_id_numeric: Number.isInteger(Number(apiId)),
      api_hash_len: String(apiHash ?? '').length,
      phone_len: String(loginPhone ?? '').length,
    },
      sent: state.sent,
      received: state.received,
      last_error: state.lastError,
    }
  }

  async function logout() {
    try { await client?.invoke(new Api.auth.LogOut()) } catch {}
    await dropClient()
    chatEntity = null
    state.chat = null
    Object.assign(state, { connection: 'logged_out', me: null })
    try {
      const col = await sessions()
      await col.deleteOne({ _id: 'account' })
    } catch {}
    return { ok: true }
  }

  return { start, startLogin, submitCode, submitPassword, setChat, listDialogs, deliver, ready, status, logout, handleError }
}
