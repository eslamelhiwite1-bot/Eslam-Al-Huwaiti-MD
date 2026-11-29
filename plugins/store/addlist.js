let handler = async (m, { text, command, usedPrefix }) => {
  if (!m.isGroup) throw 'الميزة دي للجروبات بس!'

  let chat = global.db.data.chats[m.chat] || (global.db.data.chats[m.chat] = {})
  chat.listmsg = chat.listmsg || {}

  if (command === 'addlist') {
    if (!m.quoted) throw 'رد على الرسالة اللي عايز تحفظها'
    if (!text) throw `مثال:\n${usedPrefix}addlist تجربة`

    let key = text.trim().toLowerCase()

    chat.listmsg[key] = m.quoted.fakeObj || m.quoted

    return m.reply(`✅ تم إضافة القايمة *${key}*`)
  }

  if (command === 'list') {
    let keys = Object.keys(chat.listmsg)

    if (!keys.length) throw 'القايمة لسه فاضية'

    let teks = '📋 *LIST MESSAGE*\n\n'
    teks += keys.map((v, i) => `${i + 1}. ${v}`).join('\n')

    return m.reply(teks)
  }

  if (command === 'dellist') {
    if (!text) throw `مثال:\n${usedPrefix}dellist تجربة`

    let key = text.trim().toLowerCase()

    if (!chat.listmsg[key]) throw 'القايمة مش موجودة'

    delete chat.listmsg[key]

    return m.reply(`🗑️ تم مسح القايمة *${key}*`)
  }
}

handler.before = async function (m) {
  if (!m.isGroup) return
  if (!m.text) return

  let chat = global.db.data.chats[m.chat]
  if (!chat?.listmsg) return

  let key = m.text.trim().toLowerCase()

  if (
    key.startsWith('.') ||
    key.startsWith('#') ||
    key.startsWith('!') ||
    key.startsWith('/')
  ) return

  let data = chat.listmsg[key]
  if (!data) return

  try {
    await this.copyNForward(m.chat, data, true)
    return true
  } catch (e) {
    console.error(e)
  }
}

handler.help = ['addlist', 'list', 'dellist']
handler.tags = ['store']
handler.command = /^(addlist|list|dellist)$/i
handler.group = true
handler.admin = true

export default handler