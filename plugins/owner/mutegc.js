let handler = async (m, { conn, command, isAdmin, isOwner }) => {
  if (!m.isGroup) return m.reply('الأمر ده بيشتغل في الجروبات بس :v')
  if (!(isAdmin || isOwner)) return global.dfail('admin', m, conn)

  let isMute = command === 'mutegc'

  global.db.data.chats = global.db.data.chats || {}
  let chat = global.db.data.chats[m.chat]
  if (!chat) chat = global.db.data.chats[m.chat] = {}

  if (chat.mutegc === isMute) return m.reply(`الجروب ده ${isMute ? 'متكتم' : 'مش متكتم'} من الأول :v`)

  chat.mutegc = isMute
  await global.db.write?.().catch(() => null)

  m.reply(isMute
    ? '🔇 الجروب ده اتكتم. الأونر بس يقدر يستخدم البوت هنا دلوقتي.'
    : '🔊 الجروب ده اتفك كتمه. كل الأعضاء يقدروا يستخدموا البوت تاني.')
}

handler.help = ['mutegc', 'unmutegc']
handler.tags = ['owner']
handler.command = /^(mutegc|unmutegc)$/i
handler.owner = true

export default handler