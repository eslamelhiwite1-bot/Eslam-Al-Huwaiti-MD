let handler = async (m, { command, text }) => m.reply(`
*\`Pertanyaan & Jawaban\`*\n\n✿ Pertanyaan : ${command} ${text}
✿ Jawaban : ${['Ya', 'يمكن أيوه', 'Mungkin', 'يمكن لأ', 'Tidak', 'مستحيل'].getRandom()}
  `.trim(), null, m.mentionedJid ? {
  mentions: m.mentionedJid
} : {})

handler.help = ['apakah <teks>?']
handler.tags = ['fun']
handler.command = /^apakah$/i

export default handler