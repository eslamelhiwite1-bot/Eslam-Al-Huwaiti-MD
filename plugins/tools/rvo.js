let handler = async (m, { conn }) => {
  if (!m.quoted) throw '❌ رد على رسالة عرض مرة واحدة!'

  let q = m.quoted

  // Pastikan yang direply adalah media view once
  let mime = (q.msg || q).mimetype || ''
  if (!mime) throw '❌ دي مش رسالة ميديا عرض مرة واحدة!'

  let media = await q.download() // download media
  if (!media) throw '❌ فشل تنزيل الميديا!'

  await conn.sendFile(m.chat, media, 'media.' + mime.split('/')[1], q.text || '', m)
}

handler.help = ['rvo']
handler.tags = ['tools']
handler.command = /^rvo$/i
handler.limit = true

export default handler