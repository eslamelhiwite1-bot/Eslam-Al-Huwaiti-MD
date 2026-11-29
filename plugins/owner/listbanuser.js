let handler = async (m, { conn }) => {
  let users = global.db.data.users || {}
  let banned = Object.entries(users).filter(([jid, data]) => data?.banned)

  if (!banned.length)
    return m.reply('✅ مفيش مستخدمين محظورين.')

  let caption = `*\`قايمة المستخدمين المحظورين\`*\n\nTotal: ${banned.length} user\n\n`
  let mentions = []

  banned.forEach(([jid, data], i) => {
    let num = jid.split('@')[0]
    caption += `${i + 1}. @${num}\n`
    caption += `   ✿ السبب: ${data.banReason || 'من غير سبب'}\n\n`
    mentions.push(jid)
  })

  caption += `استخدم *.unban @user* أو *.unban <رقم>* عشان تفك الحظر.`

  await conn.reply(m.chat, caption.trim(), m, { mentions })
}

handler.help = ['listbanuser', 'listbanned']
handler.tags = ['owner']
handler.command = /^(listban(user)?|listbanned)$/i
handler.owner = true

export default handler
