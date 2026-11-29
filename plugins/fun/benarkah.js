// Jangan buly saya om saya cuma bercanda:)


let handler = async (m, { conn, text }) => {
  conn.reply(m.chat, `
*\`Pertanyaan & Jawaban\`*\n\n✿ Pertanyaan : ${m.text}
✿ Jawaban : ${pickRandom(['Iya','أكيد','أكيد ممكن','Tidak','طبعاً لأ','أكيد لأ'])}
`.trim(), m, {quoted:{key : {participant : '0@s.whatsapp.net'},message: {documentMessage: {title: wm,jpegThumbnail: Buffer.alloc(0)}}}})
}
handler.help = ['benarkah'].map(v => v + ' <text>')
handler.tags = ['fun']
handler.command = /^benarkah/i
handler.owner = false

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}

