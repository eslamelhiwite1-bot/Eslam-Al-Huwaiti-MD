let handler = async (m, { conn }) => {
  try {
    if (!m.quoted) {
      return m.reply('رد على الرسالة اللي عايز تجيب الـJSON بتاعها')
    }

    let json = m.quoted?.msg || m.quoted?.message || m.quoted
    let result = JSON.stringify(json, null, 2)

    if (result.length > 4000) {
      return conn.sendFile(
        m.chat,
        Buffer.from(result),
        'message.json',
        '📦 الـJSON طويل أوي، اتبعت كملف',
        m
      )
    }

    m.reply(`📦 *QUOTED MESSAGE JSON*\n\n\`\`\`json\n${result}\n\`\`\``)

  } catch (e) {
    m.reply('❌ Error:\n' + e.message)
  }
}

handler.help = ['q']
handler.tags = ['owner']
handler.command = /^q$/i

handler.owner = true
handler.limit = false

export default handler