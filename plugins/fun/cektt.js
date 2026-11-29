let handler = async (m, { conn, command, text }) => {
  if (!text) return conn.reply(m.chat, '• *مثال :* .cektt إسلام', m)

  conn.reply(m.chat, `
╭━━━━°「 *شخصية ${text}* 」°
┃
┊• الاسم : ${text}
┃• الطيبة : ${pickRandom(['عالية أوي','متوسطة','قمر','ملاك'])}
┃• الهدوء : ${pickRandom(['هادي','شقي شوية','بركان','نسمة'])}
┃• الكاريزما : ${pickRandom(['خرافية','٩٠٪','٨٥٪','١٠٠٪'])}
╰═┅═━––––––๑
`.trim(), m)
}
handler.help = ['cektt <الاسم>']
handler.tags = ['fun']
handler.command = /^cekpentil|cektt/i

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}
