let handler = async (m, { conn, command, text }) => {
  if (!text) return conn.reply(m.chat, '• *مثال :* .cekmemek إسلام', m)

  conn.reply(m.chat, `
╭━━━━°「 *طاقة ${text}* 」°
┃
┊• الاسم : ${text}
┃• الحظ : ${pickRandom(['معاك','حلو','جامد','ببلاش'])}
┃• المزاج : ${pickRandom(['رايق','متعكنن','فرفوش','نايم'])}
┃• الذكاء : ${pickRandom(['عبقري','شاطر','ماشي حاله','محتاج قهوة'])}
╰═┅═━––––––๑
`.trim(), m)
}
handler.help = ['cekmemek <الاسم>']
handler.tags = ['fun']
handler.command = /^cekmemek|cekmmk/i

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}
