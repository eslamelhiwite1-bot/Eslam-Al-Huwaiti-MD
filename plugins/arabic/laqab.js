// قسم الألقاب: لقبي، الالقاب، مسح_لقب
// Per-group nicknames stored in the chat record.

let handler = async (m, { conn, text, command, isAdmin, isOwner, participants }) => {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')

    let chat = global.db.data.chats[m.chat]
    chat.arLaqab = chat.arLaqab || {}

    if (command === 'لقبي') {
        let laqab = (text || '').trim()
        if (!laqab) {
            let current = chat.arLaqab[m.sender]
            return m.reply(current
                ? '🏷️ لقبك الحالي: *' + current + '*\nعشان تغيره: .لقبي اللقب الجديد'
                : '🏷️ مالكش لقب لسه.\nسجل واحد: .لقبي اللقب')
        }
        if (laqab.length > 30) return m.reply('❌ اللقب طويل، خليه أقل من 30 حرف.')
        chat.arLaqab[m.sender] = laqab
        return m.reply('✅ تمام! لقبك بقى: *' + laqab + '* 🏷️')
    }

    if (command === 'الالقاب') {
        let entries = Object.entries(chat.arLaqab)
        if (!entries.length) return m.reply('🏷️ مفيش ألقاب مسجلة في الجروب لسه.\nسجل لقبك: .لقبي اللقب')
        let mentions = []
        let lines = entries.map(([jid, laqab]) => {
            mentions.push(jid)
            return '❮🏷️↜ @' + jid.split('@')[0] + ' ┇ ' + laqab + ' ❯'
        })
        return m.reply('🏷️ *ألقاب الجروب:*\n\n' + lines.join('\n'), null, { mentions })
    }

    if (command === 'مسح_لقب') {
        let target = m.mentionedJid?.[0] || (m.quoted ? m.quoted.sender : null)
        if (target && target !== m.sender && !(isAdmin || isOwner))
            return m.reply('❌ تمسح لقب حد تاني؟ ده للأدمنز بس.')
        target = target || m.sender
        if (!chat.arLaqab[target]) return m.reply('ℹ️ ' + (target === m.sender ? 'مالكش' : 'مفيش') + ' لقب مسجل أصلاً.')
        delete chat.arLaqab[target]
        return m.reply('✅ تم مسح اللقب.')
    }
}

handler.help = ['لقبي', 'الالقاب', 'مسح_لقب']
handler.tags = ['arabic-fun']
handler.command = ['لقبي', 'الالقاب', 'مسح_لقب']
handler.group = true

export default handler
