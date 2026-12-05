import axios from 'axios'

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) {
        return m.reply(`Contoh penggunaan:
${usedPrefix + command} name|username|comment|verified

Contoh:
${usedPrefix + command} Eslam Al-Huwaiti|anu|halo Eslam Al-Huwaiti|true`)
    }

    let [name, username, comment, verified] = text.split('|')

    if (!name || !username || !comment) {
        return m.reply(`الصيغة غلط!
${usedPrefix + command} الاسم|اليوزر|التعليق|verified`)
    }

    verified = (verified || 'false').trim().toLowerCase()

    const avatar = await conn.profilePictureUrl(m.sender, 'image')
        .catch(() => `${global.APIs.deline}/Eu3BVf3K4x.jpg`)

    const url = `${global.APIs.deline}/maker/faketweet?name=${encodeURIComponent(name.trim())}&username=${encodeURIComponent(username.trim())}&comment=${encodeURIComponent(comment.trim())}&avatar=${encodeURIComponent(avatar)}&verified=${verified}`

    try {
        const { data } = await axios.get(url, { responseType: 'arraybuffer' })
        await conn.sendFile(m.chat, data, 'faketweet.jpg', '', m)
    } catch (e) {
        console.error(e)
        m.reply('فشل إنشاء التغريدة المزيفة.')
    }
}

handler.help = ['faketweet']
handler.tags = ['maker']
handler.command = /^faketweet$/i
handler.limit = true

export default handler