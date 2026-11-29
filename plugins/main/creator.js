let handler = async (m, { conn }) => {
  const number = '201033284645'
  const name = 'Eslam Al-Huwaiti 🦅'

  const vcard =
    'BEGIN:VCARD\n' +
    'VERSION:3.0\n' +
    `FN:${name}\n` +
    `ORG:${global.namebot};\n` +
    `TEL;type=CELL;type=VOICE;waid=${number}:+${number}\n` +
    'END:VCARD'

  await conn.sendMessage(
    m.chat,
    {
      contacts: {
        displayName: name,
        contacts: [{ vcard }]
      }
    },
    { quoted: m }
  )
}

handler.help = ['owner', 'infoowner', 'creator']
handler.tags = ['main']
handler.command = /^(owner|infoowner|creator|المطور|مطور|المالك|مشرف)$/i

export default handler