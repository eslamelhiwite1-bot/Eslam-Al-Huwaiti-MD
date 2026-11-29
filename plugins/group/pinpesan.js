let handler = async (m, { conn, command }) => {
  try {
    await m.react('🕒')

    if (!m.quoted) {
      await m.react('❌')
      return m.reply('رد على الرسالة اللي عايز تثبتها!')
    }

    const type = (command === 'unpinpesan' || command === 'شيل_التثبيت' || command === 'فك_ثبت' || command === 'فك') ? 2 : 1

    await conn.sendMessage(m.chat, {
      pin: {
        remoteJid: m.quoted.chat,
        fromMe: m.quoted.fromMe,
        id: m.quoted.id,
        participant: m.quoted.sender
      },
      type: type
    })

    await m.react('✨')
    m.reply(type === 1 ? '📌 الرسالة اتثبتت تمام.' : '📌 اتشال تثبيت الرسالة.')

  } catch (e) {
    console.error(e)
    await m.react('❌')
    m.reply(`في مشكلة: ${e.message || e}`)
  }
}

handler.help = ['pinpesan', 'unpinpesan']
handler.tags = ['group']
handler.command = /^(pinpesan|unpinpesan|ثبت|تثبيت|فك_ثبت|فك|شيل_التثبيت)$/i

handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler