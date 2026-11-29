import { stopSubBot } from '../../lib/core/jadibot.js'

let handler = async (m, { conn, args, isOwner }) => {
  const number = (args[0] || '').replace(/[^0-9]/g, '')
  const senderNumber = m.sender.split('@')[0]

  if (!number) return m.reply('اكتب الرقم اللي عايز توقفه.\n\nمثال: *.delbot 201234567890*')

  if (!isOwner && senderNumber !== number) {
    return global.dfail('owner', m, conn)
  }

  const ok = await stopSubBot(number)
  m.reply(ok
    ? `✅ الساب-بوت *${number}* اتفصل وجلسته اتمسحت.`
    : `مفيش ساب-بوت شغال بالرقم *${number}*.`)
}

handler.help = ['delbot <رقم>']
handler.tags = ['owner']
handler.command = /^delbot$/i
handler.owner = true

export default handler