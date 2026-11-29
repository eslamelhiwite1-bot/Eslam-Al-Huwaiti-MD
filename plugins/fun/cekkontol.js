let handler = async (m, { conn, command, text }) => {
  if (!text) return conn.reply(m.chat, '• *مثال :* .cekkontol إسلام', m)

  conn.reply(m.chat, `
╭━━━━°「 *حالة ${text}* 」°
┃
┊• الاسم : ${text}
┃• الطاقة : ${pickRandom(['فل','تمام','مش أوي','محتاج راحة'])}
┃• الشجاعة : ${pickRandom(['أسد','أرنب','نص ونص','ملك'])}
┃• الأناقة : ${pickRandom(['ملوك','عادي','فوق الممتاز','شياكة'])}
╰═┅═━––––––๑
`.trim(), m)
}
handler.help = ['cekkontol <الاسم>']
handler.tags = ['fun']
handler.command = /^cekkontol|cekktl/i

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}
