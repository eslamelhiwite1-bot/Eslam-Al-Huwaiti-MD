let handler = async (m, { conn, participants, text }) => {
  if (!m.isGroup) throw '❌ الأمر ده جوه الجروبات بس.'

  let admins = participants
    .filter(v => v.admin)
    .map(v => v.id)

  if (!admins.length) throw '❌ مفيش أدمنز في الجروب؟ غريبة.'

  let alasan = text ? `\n\nالسبب: ${text}` : ''

  let teks = `👮 *منشن للأدمنز...*\n\n`
  teks += admins.map(v => `@${v.split('@')[0]}`).join('\n')
  teks += `${alasan}\n\n_ردوا بسرعة لو سمحتوا._`

  await conn.sendMessage(m.chat, {
    text: teks,
    mentions: admins
  }, { quoted: m })
}

handler.help = ['tagadmin']
handler.tags = ['group']
handler.command = /^(tagadmin|منشن_الادمن)$/i
handler.group = true

export default handler