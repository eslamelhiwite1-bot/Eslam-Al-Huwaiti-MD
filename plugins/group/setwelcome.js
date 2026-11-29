let handler = async (m, { conn, text, isROwner, isOwner, isAdmin, usedPrefix, command }) => {
  let chat = global.db.data.chats[m.chat] ||= {}
  if (text) {
    chat.sWelcome = text
    chat.welcome = true
    m.reply('✅ رسالة الترحيب اتحفظت\n@user (منشن العضو)\n@subject (اسم الجروب)\n@desc (وصف الجروب)')
  } else {
    chat.welcome = true
    m.reply('*❮✅┇ الترحيب اتفعل ❯*\nهستقبل الأعضاء الجدد بالكارت الافتراضي.\nعشان تخصص نص الترحيب:\n' + usedPrefix + command + ' أهلاً، @user!\nنورت جروب @subject\n\n@desc')
  }
}
handler.help = ['setwelcome']
handler.tags = ['group']
handler.command = /^(setwelcome|setw|ترحيب)$/i
handler.group = true
handler.admin = true

export default handler 
