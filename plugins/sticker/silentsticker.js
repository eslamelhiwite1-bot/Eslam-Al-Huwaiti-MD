// .ستيكر_صامت / .سص — ستيكر متحرك من غير صوت، من لينك أو فيديو متردّ عليه، وممكن تحدد من/إلى
import audio from '../tools/audiosticker.js'
import { stickerTools as T } from '../tools/audiosticker.js'

let handler = async (m, extra = {}) => {
    const { conn, usedPrefix = '.', command = 'ستيكر_صامت' } = extra
    const client = conn || extra.sock
    const react = async (e) => { try { await client.sendMessage(m.chat, { react: { text: e, key: m.key } }) } catch {} }
    let raw = String(extra.text || '').trim()
    try {
        const own = T.detectMediaInfo(m)
        const q = T.detectMediaInfo(m.quoted)
        const node = own.kind === 'video' ? m : (q.kind === 'video' ? m.quoted : null)
        const info = node === m ? own : q
        const link = raw.match(T.STICKER_LINK_RE)?.[0]
        if (!node && !link) {
            return m.reply(`*❮🔇┇ ستيكر من غير صوت ❯*\n\n• رد على فيديو بـ ${usedPrefix}${command}\n• أو ابعت لينك: ${usedPrefix}${command} <لينك>\n• تقص جزء: ${usedPrefix}${command} 10 30 أو 1:10 1:40\n• أقصى مدة ${T.MAX_DURATION} ثانية\n• اسم مخصص: ${usedPrefix}${command} باكدج|اسمك`)
        }
        await react('⏳')
        if (link) raw = raw.replace(link, ' ').trim()
        const r = T.extractRange(raw)
        const [pack, auth] = r.rest.includes('|') ? r.rest.split('|').map(x => x.trim()) : [r.rest, '']
        const packname = pack || global.packname || global.stickpack || 'Eslam Al-Huwaiti MD'
        const author = auth || global.author || global.stickauth || m.pushName || 'Sticker'
        await T.ensurePatched()
        let buf
        if (node) buf = await T.downloadBuffer(node, info, client)
        else buf = await T.resolveLinkToVideoBuffer(link)
        if (!buf || !buf.length) throw new Error('مقدرتش أنزّل الفيديو.')
        if (r.found || link) buf = await T.trimVideoFrom(buf, r.start, r.len)
        const sticker = await T.buildStickerWithExif(buf, 'video', packname, author)
        await client.sendMessage(m.chat, { sticker }, { quoted: m })
        await react('✅')
    } catch (e) {
        await react('❌')
        return m.reply('❌ معرفتش أعمل الستيكر: ' + (e?.message || 'حصل خطأ'))
    }
}

handler.noWait = true
handler.command = ['ستيكر_صامت', 'سص', 'silentsticker']
handler.tags = ['sticker']
handler.help = ['ستيكر_صامت <لينك أو رد على فيديو> [من إلى]']
handler.desc = 'ستيكر متحرك من غير صوت، من لينك أو فيديو، وممكن تحدد من/إلى: .سص 1:10 1:40 (أقصى ٢٥ ثانية)'
export default handler
