// قسم الكتم والبلوك: كتم، فك_الكتم، بلوك، فك_البلوك
// كتم = per-group mute: the bot deletes the muted member's messages (needs bot admin).
// بلوك = global command ban using the framework's existing user.banned flag (owner only).

async function handler(m, { conn, command, isAdmin, isOwner, isROwner, isBotAdmin }) {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')

    let chat = global.db.data.chats[m.chat]
    chat.arMuted = chat.arMuted || []

    let target = m.mentionedJid?.[0] || (m.quoted ? m.quoted.sender : null)
    if (!target) return m.reply('⚠️ اعمل منشن أو رد على الشخص.')

    if (command === 'كتم' || command === 'فك_الكتم') {
        if (!(isAdmin || isOwner)) return m.reply('❌ الأمر ده للأدمنز بس.')
        if (command === 'كتم') {
            if (!isBotAdmin) return m.reply('❌ محتاج أكون أدمن في الجروب عشان أمسح رسايل المكتوم.')
            if (chat.arMuted.includes(target)) return m.reply('ℹ️ الشخص ده مكتوم أصلاً.')
            chat.arMuted.push(target)
            return m.reply('🔇 تم كتم @' + target.split('@')[0] + '.\nأي رسالة منه هتمسح على طول.\nالفك: .فك_الكتم + منشن', null, { mentions: [target] })
        }
        if (!chat.arMuted.includes(target)) return m.reply('ℹ️ الشخص ده مش مكتوم أصلاً.')
        chat.arMuted = chat.arMuted.filter(j => j !== target)
        return m.reply('🔊 تم فك الكتم عن @' + target.split('@')[0] + '.', null, { mentions: [target] })
    }

    if (command === 'بلوك' || command === 'فك_البلوك') {
        if (!isROwner) return m.reply('❌ البلوك للمالك بس.')
        let user = global.db.data.users[target]
        if (!user) return m.reply('❌ الشخص ده لسه مكلمش البوت أبداً.')
        if (command === 'بلوك') {
            if (user.banned) return m.reply('ℹ️ الشخص ده متعمله بلوك أصلاً.')
            user.banned = true
            user.banReason = 'بلوك يدوي من المالك'
            return m.reply('⛔ تم عمل بلوك لـ @' + target.split('@')[0] + '.\nمش هيقدر يستخدم أي أمر في البوت.', null, { mentions: [target] })
        }
        if (!user.banned) return m.reply('ℹ️ الشخص ده مش متعمله بلوك أصلاً.')
        user.banned = false
        user.banReason = ''
        return m.reply('✅ تم فك البلوك عن @' + target.split('@')[0] + '.', null, { mentions: [target] })
    }
}

handler.all = async function (m) {
    if (m.isBaileys || !m.isGroup) return
    let chat = global.db?.data?.chats?.[m.chat]
    if (!chat?.arMuted?.length) return
    if (!chat.arMuted.includes(m.sender)) return
    try {
        await this.sendMessage(m.chat, { delete: m.key })
    } catch (e) {
        // bot is not admin or message too old: nothing to do
    }
    return true
}

handler.help = ['كتم', 'فك_الكتم', 'بلوك', 'فك_البلوك']
handler.tags = ['arabic-admin']
handler.command = ['كتم', 'فك_الكتم', 'بلوك', 'فك_البلوك']
handler.group = true

export default handler
