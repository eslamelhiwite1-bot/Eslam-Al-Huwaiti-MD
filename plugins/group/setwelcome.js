let handler = async (m, { conn, text, isROwner, isOwner, isAdmin, usedPrefix, command }) => {
  if (text) {
    global.db.data.chats[m.chat].sWelcome = text
    m.reply('✅ رسالة الترحيب اتحفظت\n@user (منشن العضو)\n@subject (اسم الجروب)\n@desc (وصف الجروب)')
  } else return m.reply(`فين النص؟\n\nمثال:\n${usedPrefix + command} أهلاً، @user!\nنورت جروب @subject\n\n@desc`)
}
handler.help = ['setwelcome']
handler.tags = ['group']
handler.command = /^(setwelcome|setw|ترحيب)$/i
handler.group = true
handler.admin = true

export default handler 
