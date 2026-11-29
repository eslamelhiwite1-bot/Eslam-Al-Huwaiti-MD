let handler = async (m, { conn, args, isOwner }) => {
  if (!isOwner) throw '❌ المالك الأساسي بس يقدر يستخدم الأمر ده!'
  if (!args[0]) throw 'مثال: .addowner 20xxxxxxxxxx'

  let number = args[0].replace(/[^0-9]/g, '')
  let jid = number + '@s.whatsapp.net'

  if (global.owner.find(([id]) => id === number)) {
    throw '✅ الرقم ده بقى أونر!'
  }

  global.owner.push([number, ''])
  conn.reply(m.chat, `✅ @${number} بقى أونر مؤقت`, m, {
    mentions: [jid]
  })
}

handler.help = ['addowner <رقم>']
handler.tags = ['owner']
handler.command = /^addowner$/i
handler.owner = true

export default handler