// قسم التحكم في الأوامر: تعطيل_امر، تفعيل_امر، الاوامر_المعطلة
// Per-group command disable list, enforced by the gate added in handler.js.

// Commands that can never be disabled (so admins can't lock themselves out)
const PROTECTED = ['تفعيل_امر', 'تعطيل_امر', 'الاوامر_المعطلة', 'الاوامر', 'اوامر', 'menu', 'enable']

let handler = async (m, { text, command, isAdmin, isOwner }) => {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')
    if (!(isAdmin || isOwner)) return m.reply('❌ الأمر ده للأدمنز بس.')

    let chat = global.db.data.chats[m.chat]
    chat.arDisabled = chat.arDisabled || []

    if (command === 'الاوامر_المعطلة') {
        if (!chat.arDisabled.length) return m.reply('✅ مفيش أوامر معطلة في الجروب ده.')
        let list = chat.arDisabled.map(c => '❮🚫↜ .' + c + ' ❯').join('\n')
        return m.reply('🚫 *الأوامر المعطلة هنا:*\n\n' + list)
    }

    let target = (text || '').trim().replace(/^\.+/, '').split(' ')[0]
    if (!target) {
        return m.reply(command === 'تعطيل_امر'
            ? '⚠️ اكتب اسم الأمر اللي عايز تعطله.\nمثال: .تعطيل_امر قمار'
            : '⚠️ اكتب اسم الأمر اللي عايز تفعله.\nمثال: .تفعيل_امر قمار')
    }

    if (PROTECTED.includes(target)) return m.reply('❌ الأمر ده ميتعطلش عشان محدش يقفل نفسه بره 😅')

    if (command === 'تعطيل_امر') {
        if (chat.arDisabled.includes(target)) return m.reply('ℹ️ الأمر .' + target + ' معطل أصلاً.')
        chat.arDisabled.push(target)
        return m.reply('✅ تم تعطيل الأمر .' + target + ' في الجروب ده.\nلترجيعه: .تفعيل_امر ' + target)
    }

    if (command === 'تفعيل_امر') {
        if (!chat.arDisabled.includes(target)) return m.reply('ℹ️ الأمر .' + target + ' مش معطل أصلاً.')
        chat.arDisabled = chat.arDisabled.filter(c => c !== target)
        return m.reply('✅ تم تفعيل الأمر .' + target + ' تاني.')
    }
}

handler.help = ['تعطيل_امر', 'تفعيل_امر', 'الاوامر_المعطلة']
handler.tags = ['arabic-admin']
handler.command = ['تعطيل_امر', 'تفعيل_امر', 'الاوامر_المعطلة']
handler.group = true
handler.admin = true

export default handler
