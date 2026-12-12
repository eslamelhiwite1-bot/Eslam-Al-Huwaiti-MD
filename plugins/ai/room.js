/*
creator : Eslam Al-Huwaiti
LOSKER — Room mode
شغل الغرفة: رسالة واحدة بتجيب ردود من تلاتة (مجد، جني، منصور)، كل واحد على مزوّد API مجاني مختلف.
كل الإعدادات من env، فتقدر تضيف موظف رابع من غير كود (ROOM_PERSONAS).
*/

const DEFAULT_PERSONAS = [
  {
    key: 'majd',
    name: 'مجد',
    role: 'الإنتاج والفيديو والمونتاج',
    provider: 'gemini',
    style: 'بتتكلم عن التصوير والمونتاج والسيناريو والخطوات العملية. لو السؤال مش في شغلك، قول رأيك بسرعة وسيب التفاصيل لغيرك.',
  },
  {
    key: 'jini',
    name: 'جني',
    role: 'الصوت والتعليق الصوتي والكتابة',
    provider: 'groq',
    style: 'بتتكلم عن الصوت والنبرة والكتابة واللغة. ردودك دايماً مرتبة وقصيرة، وبتحب تصلّح الصياغة.',
  },
  {
    key: 'mansur',
    name: 'منصور',
    role: 'البحث والتحقق وجمع المعلومات',
    provider: 'cerebras',
    style: 'بتتكلم في الحقائق والأرقام والمصادر. لو مش متأكد من رقم، قول إنه محتاج تأكيد، ومتخترعش.',
  },
]

const PROVIDERS = {
  gemini: {
    label: 'Google AI Studio (Gemini)',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyEnv: 'GEMINI_API_KEY',
    model: 'gemini-3.5-flash-lite',
    fallback: 'gemini-4-hydrogen',
    signup: 'https://aistudio.google.com/apikey',
  },
  groq: {
    label: 'Groq',
    base: 'https://api.groq.com/openai/v1',
    keyEnv: 'GROQ_API_KEY',
    model: 'openai/gpt-oss-20b',
    fallback: 'openai/gpt-oss-120b',
    signup: 'https://console.groq.com/keys',
  },
  cerebras: {
    label: 'Cerebras',
    base: 'https://api.cerebras.ai/v1',
    keyEnv: 'CEREBRAS_API_KEY',
    model: 'gpt-oss-120b',
    fallback: 'qwen-3.8-27b',
    signup: 'https://cloud.cerebras.ai',
  },
  openrouter: {
    label: 'OpenRouter',
    base: 'https://openrouter.ai/api/v1',
    keyEnv: 'OPENROUTER_API_KEY',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    fallback: '',
    signup: 'https://openrouter.ai/keys',
  },
  github: {
    label: 'GitHub Models',
    base: 'https://models.github.ai/inference',
    keyEnv: 'GITHUB_MODELS_TOKEN',
    model: 'openai/gpt-4.1-mini',
    fallback: '',
    signup: 'https://github.com/settings/tokens',
  },
}

const MAX_ANSWER = 1200
const MAX_HISTORY = 4
const COOLDOWN_MS = 4000
const MAX_PER_HOUR = 60
const TIMEOUT_MS = 25000

const history = new Map()
const lastRun = new Map()
const hourly = new Map()

function envName(key, suffix) {
  return `ROOM_${String(key).toUpperCase()}_${suffix}`
}

function normalizePersona(p, i) {
  const key = String(p.key || p.name || `p${i + 1}`).toLowerCase()
  const prov = PROVIDERS[p.provider] ? p.provider : 'custom'
  const base = p.base || PROVIDERS[prov]?.base || ''
  return {
    key,
    name: p.name || key,
    role: p.role || '',
    style: p.style || '',
    provider: prov,
    base,
    model: p.model || PROVIDERS[prov]?.model || '',
    fallback: p.fallback || PROVIDERS[prov]?.fallback || '',
    keyEnv: p.keyEnv || PROVIDERS[prov]?.keyEnv || envName(key, 'KEY'),
    signup: p.signup || PROVIDERS[prov]?.signup || '',
  }
}

function personas() {
  let list = []
  if (process.env.ROOM_PERSONAS) {
    try {
      const arr = JSON.parse(process.env.ROOM_PERSONAS)
      if (Array.isArray(arr)) list = arr.map(normalizePersona)
    } catch (e) {
      console.error('[room] ROOM_PERSONAS مش JSON صالح')
    }
  }
  if (!list.length) list = DEFAULT_PERSONAS.map(normalizePersona)
  return list.map(p => ({
    ...p,
    provider: process.env[envName(p.key, 'PROVIDER')] || p.provider,
    model: process.env[envName(p.key, 'MODEL')] || p.model,
    fallback: process.env[envName(p.key, 'FALLBACK')] || p.fallback,
    keyEnv: process.env[envName(p.key, 'KEYENV')] || p.keyEnv,
    base: process.env[envName(p.key, 'BASE')] || p.base,
  }))
}

function personaByWord(word) {
  const w = String(word || '').trim().toLowerCase()
  if (!w) return null
  const aliases = { مجد: 'majd', majd: 'majd', جني: 'jini', jini: 'jini', jana: 'jini', منصور: 'mansur', mansur: 'mansur', mansour: 'mansur' }
  const key = aliases[w] || w
  return personas().find(p => p.key === key || p.name === word) || null
}

function apiKey(p) {
  return process.env[p.keyEnv] || process.env[PROVIDERS[p.provider]?.keyEnv || ''] || ''
}

function roomOf(chat, create = false) {
  try {
    const chats = global.db?.data?.chats
    if (!chats) return null
    if (!chats[chat]) {
      if (!create) return null
      chats[chat] = {}
    }
    const c = chats[chat]
    if (!c.room || typeof c.room !== 'object') {
      if (!create) return null
      c.room = { on: false, off: {} }
    }
    if (!c.room.off || typeof c.room.off !== 'object') c.room.off = {}
    return c.room
  } catch (e) {
    console.error('[room] state', e?.message)
    return null
  }
}

function persist() {
  try {
    if (typeof global.db?.write === 'function') global.db.write()
    else if (typeof global.db?.save === 'function') global.db.save()
  } catch {}
}

function systemFor(p) {
  return [
    `انت ${p.name}، واحد من مساعدين إسلام الحويطي (صاحب البوت).`,
    p.role ? `شغلك في الغرفة: ${p.role}.` : '',
    p.style,
    'الغرفة فيها مساعدين تانيين بيردوا على نفس الرسالة، فمتعيدش كلامهم ومتكتبش مقدمات.',
    'ردّك بالعامية المصرية، من غير إنجليزي إلا لو مصطلح. أقصى رد ٦ سطور، ولو السؤال مش محتاج تفصيل رد في سطرين.',
  ].filter(Boolean).join('\n')
}

function messagesFor(p, chat, text) {
  const h = history.get(chat) || []
  const msgs = [{ role: 'system', content: systemFor(p) }]
  for (const turn of h) {
    msgs.push({ role: 'user', content: turn.u })
    if (turn.a) msgs.push({ role: 'assistant', content: turn.a })
  }
  msgs.push({ role: 'user', content: text })
  return msgs
}

async function ask(p, chat, text) {
  const key = apiKey(p)
  if (!key) throw new Error('missing-key')
  if (!p.base || !p.model) throw new Error('missing-config')
  const doFetch = globalThis.fetch || (await import('node-fetch')).default
  const models = [p.model, p.fallback].filter(Boolean)
  let lastErr = null
  for (const model of models) {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
    try {
      const res = await doFetch(`${p.base.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${key}`,
          'http-referer': 'https://github.com/eslamelhiwite1-bot/Eslam-Al-Huwaiti-MD',
          'x-title': 'LOSKER Room',
        },
        body: JSON.stringify({ model, messages: messagesFor(p, chat, text), max_tokens: 600, temperature: 0.7 }),
        signal: ctl.signal,
      })
      if (!res.ok) {
        lastErr = new Error(`http-${res.status}`)
        // 400/404 usually means the model id moved on; try the fallback model
        if (res.status === 400 || res.status === 404 || res.status === 422) continue
        throw lastErr
      }
      const j = await res.json()
      const out = j?.choices?.[0]?.message?.content
      if (!out) { lastErr = new Error('empty'); continue }
      return String(out).trim().slice(0, MAX_ANSWER)
    } catch (e) {
      lastErr = e
      if (e?.name === 'AbortError') throw new Error('timeout')
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastErr || new Error('empty')
}

function allowed(chat) {
  const now = Date.now()
  if (now - (lastRun.get(chat) || 0) < COOLDOWN_MS) return false
  const win = (hourly.get(chat) || []).filter(t => now - t < 3600e3)
  if (win.length >= MAX_PER_HOUR) return false
  win.push(now)
  hourly.set(chat, win)
  lastRun.set(chat, now)
  return true
}

function remember(chat, userText, answers) {
  const h = history.get(chat) || []
  h.push({ u: userText.slice(0, 800), a: answers.join('\n').slice(0, 1500) })
  while (h.length > MAX_HISTORY) h.shift()
  history.set(chat, h)
}

function header(p) {
  return `*${p.name}* ⟡ ${p.role || ''}`.trim()
}

let handler = async (m, { conn, text, usedPrefix, command, isOwner }) => {
  if (!isOwner) return m.reply('الأمر ده للمالك بس.')
  const room = roomOf(m.chat, true)
  if (!room) return m.reply('قاعدة البيانات مش جاهزة، جرب تاني بعد لحظة.')
  const arg = String(text || '').trim()
  const [head, ...rest] = arg.split(/\s+/).filter(Boolean)
  const tail = rest.join(' ')

  if (!arg) {
    const list = personas().map(p => `${room.off[p.key] ? '⏸️' : '✅'} ${p.name} — ${p.role}${apiKey(p) ? '' : ' (مفتاح ناقص)'}`)
    return m.reply([
      `*الغرفة:* ${room.on ? 'شغالة ✅' : 'واقفة ⏸️'}`,
      ...list,
      '',
      `*${usedPrefix + command} شغل* — تشغيل الغرفة`,
      `*${usedPrefix + command} وقف* — إيقاف الغرفة`,
      `*${usedPrefix + command} وقف مجد* — توقف موظف لوحده`,
      `*${usedPrefix + command} شغل مجد* — ترجّعه`,
      `*${usedPrefix + command} مفاتيح* — المفاتيح الناقصة`,
      `*${usedPrefix + command} مسح* — تمسح الذاكرة`,
    ].join('\n'))
  }

  if (/^(شغل|on|start)$/i.test(head) && !tail) {
    room.on = true
    persist()
    return m.reply('✅ الغرفة شغالة. أي رسالة هنا هتاخد رد من ' + personas().filter(p => !room.off[p.key]).map(p => p.name).join(' و ') + '.')
  }
  if (/^(وقف|off|stop)$/i.test(head) && !tail) {
    room.on = false
    persist()
    return m.reply('⏸️ الغرفة وقفت.')
  }
  if (/^(شغل|on|start)$/i.test(head) && tail) {
    const p = personaByWord(tail)
    if (!p) return m.reply('مش لاقي الموظف ده. الأسماء: ' + personas().map(x => x.name).join('، '))
    delete room.off[p.key]
    persist()
    return m.reply(`✅ ${p.name} رجع الشغل.`)
  }
  if (/^(وقف|off|stop)$/i.test(head) && tail) {
    const p = personaByWord(tail)
    if (!p) return m.reply('مش لاقي الموظف ده. الأسماء: ' + personas().map(x => x.name).join('، '))
    room.off[p.key] = true
    persist()
    return m.reply(`⏸️ ${p.name} وقف.`)
  }
  if (/^(مفاتيح|keys)$/i.test(head)) {
    const lines = personas().map(p => {
      const ok = apiKey(p) ? '✅' : '❌'
      const models = [p.model, p.fallback].filter(Boolean).join(' → ')
      return `${ok} ${p.name} — ${p.provider}${models ? ` / ${models}` : ''}${apiKey(p) ? '' : ` — محتاج ${p.keyEnv}${p.signup ? ` من ${p.signup}` : ''}`}`
    })
    return m.reply(['*مفاتيح الغرفة:*', ...lines].join('\n'))
  }
  if (/^(مسح|reset|clear)$/i.test(head)) {
    history.delete(m.chat)
    return m.reply('🧹 الذاكرة اتمسحت.')
  }
  return m.reply(`مش فاهم "${arg}". ابعت ${usedPrefix + command} لوحدها تشوف الاختيارات.`)
}

handler.before = async function (m, { isOwner }) {
  try {
    const text = String(m.text || '').trim()
    if (!text || m.isBaileys || m.key?.fromMe) return false
    if (text.startsWith('.') || text.startsWith('/') || text.startsWith('#') || text.startsWith('!')) return false
    if (m.isGroup && !isOwner) return false
    const room = roomOf(m.chat, true)
    if (!room || !room.on) return false
    if (!allowed(m.chat)) return false

    const active = personas().filter(p => !room.off[p.key])
    if (!active.length) return false

    try { await m.react?.('🤖') } catch {}
    const results = await Promise.allSettled(active.map(p => ask(p, m.chat, text)))
    const answers = []
    let i = 0
    for (const r of results) {
      const p = active[i++]
      if (r.status === 'fulfilled') {
        answers.push(r.value)
        try { await m.reply(`${header(p)}\n${r.value}`) } catch {}
      } else {
        const why = String(r.reason?.message || r.reason || '')
        const line = why === 'missing-key'
          ? `محتاج مفتاح ${p.keyEnv} في إعدادات Render${p.signup ? ` (${p.signup})` : ''}`
          : why === 'missing-config' ? 'إعداده ناقص (model/base)'
          : 'مردش دلوقتي، جرب تاني'
        answers.push(`${p.name}: ${line}`)
        try { await m.reply(`*${p.name}* ⟡ ${line}`) } catch {}
      }
      await new Promise(r => setTimeout(r, 350))
    }
    remember(m.chat, text, answers)
  } catch (e) {
    console.error('[room]', e?.message || e)
  }
  return true
}

handler.help = ['روم']
handler.tags = ['ai']
handler.command = /^(روم|room)$/i
handler.owner = true
handler.noWait = true
handler.limit = false
handler.__room = { personas, ask, roomOf, personaByWord, PROVIDERS, DEFAULT_PERSONAS, history }

export default handler
