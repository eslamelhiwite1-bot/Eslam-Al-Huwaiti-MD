let handler = async (m, { conn, args, usedPrefix, command, isAdmin }) => {
    if (!m.isGroup) return m.reply('❌ في الجروبات بس!')
    if (!isAdmin) return m.reply('❌ للأدمنز بس!')

    let chat = global.db.data.chats[m.chat]
    if (!chat) global.db.data.chats[m.chat] = {}

    if (!args[0]) return m.reply(`مثال: *${usedPrefix + command} on* أو *off*`)

    if (args[0] === 'on') {
        chat.antiHidetag = true
        m.reply('✅ منع الهايد تاج شغال!')
    } else if (args[0] === 'off') {
        chat.antiHidetag = false
        m.reply('❌ منع الهايد تاج مقفول!')
    }
}

handler.before = async function (m, { conn, isBotAdmin, participants }) {
    if (!m.isGroup || !isBotAdmin || m.fromMe) return 
    
    let chat = global.db.data.chats[m.chat]
    if (!chat || !chat.antiHidetag) return 

    const groupSize = participants.length
    const mentioned = m.msg?.contextInfo?.mentionedJid || []

    if (mentioned.length >= groupSize || (mentioned.length > 10 && !m.isAdmin)) {
        try {
            await conn.sendMessage(m.chat, {
                delete: {
                    remoteJid: m.chat,
                    fromMe: false,
                    id: m.key.id,
                    participant: m.sender
                }
            })
        } catch (e) {
            console.error(e)
        }
    }
}

handler.help = ['antihidetag <on/off>']
handler.tags = ['group']
handler.command = ['antihidetag']
handler.group = true
handler.admin = true

export default handler