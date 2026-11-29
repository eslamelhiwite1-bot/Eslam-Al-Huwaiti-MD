// قسم البروفايل: صورتي، صورته
// Fetches the user's own WhatsApp profile picture (respects their privacy setting).

let handler = async (m, { conn, command }) => {
    let target = m.sender
    if (command === 'صورته') {
        target = m.mentionedJid?.[0] || (m.quoted ? m.quoted.sender : null)
        if (!target) return m.reply('⚠️ اعمل منشن أو رد على الشخص اللي عايز صورته.')
    }
    try {
        let url = await conn.profilePictureUrl(target, 'image')
        await conn.sendFile(m.chat, url, null, target === m.sender ? '🖼️ صورة بروفايلك يا جميل' : '🖼️ صورة بروفايل @' + target.split('@')[0], '', m)
    } catch (e) {
        m.reply('❌ مقدرتش أجيب الصورة. غالباً البرايفيسي بتاع الصورة مقفول أو مفيش صورة أصلاً.')
    }
}

handler.help = ['صورتي', 'صورته']
handler.tags = ['arabic-tools']
handler.command = ['صورتي', 'صورته']

export default handler
