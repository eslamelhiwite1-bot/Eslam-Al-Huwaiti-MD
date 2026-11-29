const handler = async (m, { conn }) => {
  try {
    await m.react('🕒')

    await conn.removeProfilePicture(m.chat)

    await m.react('✨')
    m.reply('صورة الجروب اتمسحت.')
  } catch (e) {
    console.error(e)
    await m.react('❌')
    m.reply(`فشل: ${e.message || e}`)
  }
}

handler.help = ['delppgc']
handler.tags = ['group']
handler.command = ['delppgc', 'removeppgc', 'حذف_الصورة']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler