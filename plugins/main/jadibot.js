import { startSubBot } from '../../lib/core/jadibot.js'

let handler = async (m, { conn, args, usedPrefix, command }) => {
  const number = args[0]
  if (!number) {
    return m.reply(`اكتب رقم الواتساب اللي عايز تخليه بوت.\n\nمثال: *${usedPrefix + command} 20xxx*`)
  }

  await startSubBot(m, conn, number)
}

handler.help = ['jadibot <رقم>']
handler.tags = ['main']
handler.command = /^jadibot$/i
handler.premium = true

export default handler