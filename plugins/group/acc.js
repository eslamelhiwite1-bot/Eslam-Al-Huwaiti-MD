let handler = async (m, { conn, args, usedPrefix, command }) => {
  try {
    await m.react('🕒')

    if (!m.isGroup) {
      await m.react('❌')
      return m.reply('الأمر ده جوه الجروبات بس.')
    }

    const chi = await conn.groupRequestParticipantsList(m.chat)
    if (!chi || chi.length === 0) {
      await m.react('❌')
      return m.reply('مفيش طلبات انضمام مستنية في الجروب ده.')
    }

    if (args[0] && args[0].toLowerCase() === 'all') {
      const ids = chi.map(v => v.jid)
      await conn.groupRequestParticipantsUpdate(m.chat, ids, 'approve')
      await m.react('✨')
      return m.reply(`تم قبول ${ids.length} طلب انضمام ✅`)
    }

    const textList = chi.map((v, i) => `${i + 1}. @${v.jid.split('@')[0]}`).join('\n')
    await m.react('✨')
    await m.reply(`*طلبات الانضمام المستنية:*\n\n${textList}\n\nاكتب *${usedPrefix + command} all* عشان تقبل الكل.`, null, { mentions: chi.map(v => v.jid) })

  } catch (e) {
    console.error(e)
    await m.react('❌')
    m.reply(`في مشكلة: ${e.message || e}`)
  }
}

handler.help = ['acc']
handler.tags = ['group']
handler.command = ['acc', 'approve', 'قبول']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler