let handler = async (m, { conn, reply, participants }) => {
  const send = reply || ((txt) => m.reply(txt))

  if (!m.isGroup)
    return send('❌ الأمر ده جوه الجروبات بس.')

  let target =
    m.mentionedJid?.[0] ||
    m.msg?.contextInfo?.mentionedJid?.[0] ||
    (m.quoted ? m.quoted.sender : null)

  if (!target)
    return send('❌ اعمل منشن أو رد على اللي عايز تطرده.')

  if (target === conn.user.jid)
    return send('❌ مش هينفع تطردني أنا 😅')

  let isTargetAdmin = participants.find(p => p.id === target && p.admin)
  if (isTargetAdmin)
    return send('❌ مينفعش تطرد أدمن في الجروب.')

  let kicked = false
  try {
    const res = await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
    if (Array.isArray(res)) {
      kicked = res[0]?.status === '200' || res[0]?.status === 200
    } else kicked = true
  } catch (e) {
    console.error('[KICK ERROR]', e)
  }

  if (!kicked)
    return send('❌ معرفتش أطرد العضو.')
}

handler.help = ['kick @user', 'kick (رد على رسالة)']
handler.tags = ['group']
handler.command = ['kick', 'طرد']

handler.admin = true
handler.botAdmin = true

export default handler
