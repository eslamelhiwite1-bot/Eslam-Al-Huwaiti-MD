// قسم الردود التلقائية: اضف_رد، الردود، مسح_رد
// Trigger/response pairs stored per group; the `all` hook answers matches.

function normalize(s) {
    return (s || '').trim().toLowerCase()
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/[ً-ْٰ]/g, '')
}

async function handler(m, { text, command, isAdmin, isOwner }) {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')

    let chat = global.db.data.chats[m.chat]
    chat.arReplies = chat.arReplies || {}

    if (command === 'الردود') {
        let keys = Object.keys(chat.arReplies)
        if (!keys.length) return m.reply('🤖 مفيش ردود متسجلة في الجروب لسه.\nضيف رد: .اضف_رد الكلمة | الرد')
        let lines = keys.map((k, i) => '❮🤖↜ ' + (i + 1) + '. ' + k + ' ❯')
        return m.reply('🤖 *الردود التلقائية:*\n\n' + lines.join('\n'))
    }

    if (command === 'اضف_رد') {
        if (!(isAdmin || isOwner)) return m.reply('❌ إضافة الردود للأدمنز بس.')
        let parts = (text || '').split('|')
        if (parts.length < 2 || !parts[0].trim() || !parts.slice(1).join('|').trim())
            return m.reply('⚠️ الصيغة: .اضف_رد الكلمة | الرد\nمثال: .اضف_رد السلام عليكم | وعليكم السلام يا هندسة')
        let key = normalize(parts[0])
        let value = parts.slice(1).join('|').trim()
        if (key.length < 2) return m.reply('❌ الكلمة قصيرة جداً.')
        if (Object.keys(chat.arReplies).length >= 50) return m.reply('❌ وصلت الحد الأقصى (50 رد). امسح ردود قديمة الأول.')
        chat.arReplies[key] = value
        return m.reply('✅ تم إضافة الرد:\n❮🤖↜ ' + key + ' ┇ ' + value + ' ❯')
    }

    if (command === 'مسح_رد') {
        if (!(isAdmin || isOwner)) return m.reply('❌ مسح الردود للأدمنز بس.')
        let arg = (text || '').trim()
        if (!arg) return m.reply('⚠️ اكتب الكلمة أو رقمها من قائمة .الردود')
        let keys = Object.keys(chat.arReplies)
        let key = null
        let num = parseInt(arg)
        if (!isNaN(num) && num >= 1 && num <= keys.length) key = keys[num - 1]
        else if (chat.arReplies[normalize(arg)]) key = normalize(arg)
        if (!key) return m.reply('❌ مفيش رد بالاسم أو الرقم ده.')
        delete chat.arReplies[key]
        return m.reply('✅ تم مسح رد "' + key + '".')
    }
}

handler.all = async function (m) {
    if (m.isBaileys || !m.text) return
    let chat = global.db?.data?.chats?.[m.chat]
    if (!chat?.arReplies) return
    if (m.text.trim().startsWith('.')) return // don't hijack commands
    let key = normalize(m.text)
    let reply = chat.arReplies[key]
    if (reply) {
        await m.reply(reply)
        return true
    }
}

handler.help = ['اضف_رد', 'الردود', 'مسح_رد']
handler.tags = ['arabic-tools']
handler.command = ['اضف_رد', 'الردود', 'مسح_رد']
handler.group = true

export default handler
