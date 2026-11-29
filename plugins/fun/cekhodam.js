let handler = async (m, { conn, command, text }) => {
	
    if (!text) return conn.reply(m.chat, '• *مثال :* .cekkhodam إسلام', m)
	
  conn.reply(m.chat, `
╭━━━━°「 *الخادم الروحي بتاع ${text}* 」°
┊• الاسم : ${text}
┃• الخادم : ${pickRandom(['جني طيب','تنين النار','الأسد الذهبي','القط الأسود','النسر الأبيض','الدب الطيب','العصفورة الصغيرة','الذئب الوفي','الفهد السريع','الجمل الصبور','الدلفين الذكي','الباندا النايمة'])}
╰═┅═━––––––๑
`.trim(), m)
}
handler.help = ['cekkhodam *<name>*']
handler.tags = ['fun']
handler.command = /^cekkhodam/i

export default handler

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)]
}