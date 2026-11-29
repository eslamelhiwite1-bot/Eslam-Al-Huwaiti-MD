import axios from 'axios'

let handler = async (m, { conn, args, usedPrefix, command }) => {
    let username = ''
    let caption = ''

    if (args.length) {
        const raw = args.join(' ')
        if (raw.includes('|')) {
            const [u, c] = raw.split('|')
            username = u.trim()
            caption = c.trim()
        }
    } else {
        return m.reply(`Contoh penggunaan:
${usedPrefix + command} username|caption`)
    }

    if (!username || !caption) {
        return m.reply(`الصيغة غلط!
${usedPrefix + command} username|الكابشن`)
    }

    const nama = m.pushName || 'User'
    const avatar = await conn.profilePictureUrl(m.sender, 'image')
        .catch(() => 'https://files.catbox.moe/nwvkbt.png')

    const url = `${global.APIs.deline}/maker/fakestory?username=${encodeURIComponent(username)}&caption=${encodeURIComponent(caption)}&avatar=${encodeURIComponent(avatar)}`

    try {
        const { data } = await axios.get(url, { responseType: 'arraybuffer' })
        await conn.sendFile(m.chat, data, 'fakestory.jpg', `ستوري مزيف من ${nama}`, m)
    } catch (e) {
        console.error(e)
        return m.reply('❌ فشل عمل الـ Fake Story.')
    }
}

handler.help = ['fakestory']
handler.tags = ['maker']
handler.command = /^fakestory$/i
handler.limit = true

export default handler