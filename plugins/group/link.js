let handler = async (m, { conn }) => {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس!')

    try {
        // Ambil link grup terbaru
        let inviteCode;
        try {
            inviteCode = await conn.groupInviteCode(m.chat)
            inviteCode = `https://chat.whatsapp.com/${inviteCode}`
        } catch {
            inviteCode = '❌ معرفتش أجيب لينك الجروب'
        }

        m.reply(`*لينك الجروب:*\n${inviteCode}`)
    } catch (err) {
        console.log(err)
        m.reply('❌ حصلت مشكلة وأنا بجيب اللينك.')
    }
}

handler.help = ['linkgrup']
handler.tags = ['group']
handler.command = /^(linkgrup|لينك)$/i
handler.group = true 
handler.botAdmin = true

export default handler