let handler = async (m, { conn, text }) => {
  try {
    await m.react('🕒')

    if (!text) {
      await m.react('❌')
      return m.reply('اكتب الاسم الجديد للجروب!')
    }

    if (text.length > 25) {
      await m.react('❌')
      return m.reply('اسم الجروب طويل أوي! الحد الأقصى ٢٥ حرف.')
    }

    await conn.groupUpdateSubject(m.chat, text)

    await m.react('✨')
    m.reply(`✅ اسم الجروب اتغير لـ:\n*${text}*`)

  } catch (e) {
    console.error(e)
    await m.react('❌')
    m.reply(`❌ مقدرتش: ${e.message || e}`)
  }
}

handler.help = ['setnamagc']
handler.tags = ['group']
handler.command = /^(setnamagc|اسم_الجروب)$/i

handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler