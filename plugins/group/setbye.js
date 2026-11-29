let handler = async (m, {
    conn, text, isROwner, isOwner, isAdmin, usedPrefix, command
}) => {
    let chat = global.db.data.chats[m.chat] ||= {}
    if (text) {
        chat.sBye = text
        chat.welcome = true
        m.reply('✅ رسالة الوداع اتحددت...\n@user [منشن]')
    } else {
        chat.welcome = true
        m.reply('*❮✅┇ الوداع اتفعل ❯*\nهودع الأعضاء اللي بتسيب بالكارت الافتراضي.\nعشان تخصص نص الوداع:\n' + usedPrefix + command + ' مع السلامة يا @user')
    }
}
handler.help = ['setbye']
handler.tags = ['group']
handler.command = /^(setbye|وداع)$/i
handler.group = true
handler.admin = true

export default handler