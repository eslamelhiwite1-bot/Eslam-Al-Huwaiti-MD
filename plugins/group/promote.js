let handler = async (m, { conn, participants, command }) => {
    if (!m.isGroup) throw 'الأمر ده للجروبات بس!'

    const isPromote = ['promote', 'ترقية'].includes(command)

    let who = m.mentionedJid?.[0] || m.quoted?.sender
    if (!who) throw 'اعمل منشن أو رد على العضو اللي تحب تعملهو!'

    let user = participants.find(v => v.id === who)
    if (!user) throw 'العضو دا مش موجود في الجروب!'

    if (isPromote) {
        if (user.admin) throw 'ده أدمن أصلا!'
        await conn.groupParticipantsUpdate(m.chat, [who], 'promote')
        m.reply(`✅ تمت ترقية @${who.split('@')[0]} بقى أدمن.`, null, {
            mentions: [who]
        })
    } else {
        if (!user.admin) throw 'ده مش أدمن أصلا!'
        await conn.groupParticipantsUpdate(m.chat, [who], 'demote')
        m.reply(`✅ تم تنزيل @${who.split('@')[0]} من الأدمن.`, null, {
            mentions: [who]
        })
    }
}

handler.help = ['promote @user', 'demote @user']
handler.tags = ['group']
handler.command = /^(promote|demote|ترقية|تنزيل)$/i

handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler