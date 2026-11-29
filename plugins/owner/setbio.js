let handler = async (m, { conn, text }) => {
  if (!text) throw `اكتب النص للنبذة الجديدة للبوت`
    try {
   await conn.updateProfileStatus(text).catch(_ => _)
   conn.reply(m.chat, 'تم تغيير نبذة البوت', m)
} catch {
      throw 'Yah Error.. :D'
    }
}
handler.help = ['setbio']
handler.tags = ['owner']
handler.command = /^(setbio)$/i
handler.owner = true

export default handler