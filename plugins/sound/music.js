let handler = async (m, { conn, args }) => {
  if (!args[0]) {
    return m.reply(
      `طريقة الاستخدام:\n` +
      `.music 1\n` +
      `.music 65`
    )
  }

  const num = parseInt(args[0])

  if (isNaN(num) || num < 1 || num > 65) {
    return m.reply('اكتب رقم من ١ لـ ٦٥.')
  }

  const musicUrl = `https://github.com/Rez4-3yz/Music-rd/raw/master/music/music${num}.mp3`

  try {
    await conn.sendMessage(
      m.chat,
      {
        audio: { url: musicUrl },
        mimetype: 'audio/mpeg',
        ptt: false,
        fileName: `music${num}.mp3`
      },
      { quoted: m }
    )
  } catch {
    m.reply('❌ الصوت مش موجود أو فشل جلبه.')
  }
}

handler.help = ['music <1-65>']
handler.tags = ['sound']
handler.command = /^music$/i
handler.limit = false

export default handler