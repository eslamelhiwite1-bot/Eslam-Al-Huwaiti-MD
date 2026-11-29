const handler = async (m, { conn, text }) => {
  if (!text) return m.reply('اكتب لينك جروب واتساب.')

  const match = text.match(/chat\.whatsapp\.com\/([0-9A-Za-z]+)/)
  if (!match) return m.reply('لينك الجروب غلط.')

  const code = match[1]

  try {
    await conn.groupAcceptInvite(code)
    m.reply('دخلت الجروب.')
  } catch (e) {
    console.error(e)
    m.reply('فشل الدخول للجروب.')
  }
}

handler.help = ['join']
handler.tags = ['owner']
handler.command = ['join']
handler.owner = true

export default handler