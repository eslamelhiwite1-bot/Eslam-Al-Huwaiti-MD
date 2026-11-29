let handler = async (m, { conn }) => {
  await m.react('✨')

  let chats = global.db.data.chats || {}
  let banned = Object.entries(chats)
    .filter(([jid, data]) => jid.endsWith('@g.us') && data?.isBanned)

  if (!banned.length)
    return m.reply('✅ مفيش جروبات محظورة.')

  let teks = '📛 *قايمة الجروبات المحظورة*\n\n'
  let flows = []

  for (let i = 0; i < banned.length; i++) {
    let [jid] = banned[i]
    let name = 'Unknown Group'

    try {
      let meta = await conn.groupMetadata(jid)
      name = meta.subject
    } catch {}

    teks += `${i + 1}. ${name}\n`
    teks += `   ${jid}\n\n`

    flows.push({
      text: `📋 Copy ID GC #${i + 1}`,
      copy: jid
    })
  }

  await conn.sendMessage(m.chat, {
    text: teks.trim(),
    footer: '📌 اضغط الزرار عشان تنسخ معرف الجروب',
    nativeFlow: flows
  }, { quoted: m })
}

handler.help = ['listbanchat']
handler.tags = ['owner']
handler.command = /^listbanchat$/i
handler.owner = true
handler.limit = false

export default handler