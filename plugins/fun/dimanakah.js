let handler = async (m, { conn, command, text }) => {
  conn.reply(m.chat, `
*\`Pertanyaan & Jawaban\`*\n\n✿ Pertanyaan : ${command} ${text}
✿ Jawaban : ${pickRandom(['في جهنم','في الجنة','على المريخ','في نص البحر','في الصدر :v','في قلبك >///<'])}
`.trim(), m, m.mentionedJid ? {
    contextInfo: {
      mentionedJid: m.mentionedJid
    }
  } : {})
}
handler.help = ['dimanakah <pertanyaan>']
handler.tags = ['fun']
handler.command = /^dimanakah$/i
handler.owner = false

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}
