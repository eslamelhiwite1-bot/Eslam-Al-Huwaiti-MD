import { sticker, addExif } from '../../lib/core/sticker.js'

let handler = async (m, { conn, args, usedPrefix, command, isAdmin }) => {
    if (!m.isGroup) return m.reply('❌ في الجروبات بس!')
    if (!isAdmin) return m.reply('❌ للأدمنز بس!')

    let chat = global.db.data.chats[m.chat]
    if (!chat) global.db.data.chats[m.chat] = {}

    if (args[0] === 'on') {
        chat.autoSticker = true
        m.reply('✅ الستيكر التلقائي شغال!')
    } else if (args[0] === 'off') {
        chat.autoSticker = false
        m.reply('❌ الستيكر التلقائي مقفول!')
    } else {
        m.reply(`مثال: *${usedPrefix + command} on* أو *off*`)
    }
}

handler.before = async function (m, { conn }) {
    if (!m.isGroup || m.fromMe || m.isBaileys) return 
    
    let chat = global.db.data.chats[m.chat]
    if (!chat?.autoSticker) return 

    let mime = (m.msg || m).mimetype || ''
    if (!mime) return

    if (/image|video|gif/.test(mime)) {
        if (/video/.test(mime) && (m.msg || m).seconds > 10) return 
        
        try {
            // Menggunakan fungsi download dari simple.js milik conn
            let img = await m.download?.()
            if (!img) return
            
            let stiker = false
            if (/image/.test(mime)) {
                stiker = await addExif(img, global.stickpack, global.stickauth)
            } else if (/video|gif/.test(mime)) {
                stiker = await sticker(img, false, global.stickpack, global.stickauth)
            }

            if (stiker) {
                await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
            }
        } catch (e) {
            console.error('AutoSticker Error:', e)
        }
    }
}

handler.help = ['autosticker <on/off>']
handler.tags = ['group']
handler.command = ['autosticker']
handler.group = true

export default handler