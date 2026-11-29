let handler = async (m, { conn, text }) => {
  const n = parseInt(text?.trim())

  if (![1, 2, 3].includes(n)) {
    return m.reply(`اختار شكل القايمة:\n\n*setmenu 1* — أزرار\n*setmenu 2* — معاينة رابط بصورة كبيرة\n*setmenu 3* — أزرار V2`)
  }

  global.menuStyle = n

  // FIX: persist ke db biar nggak reset pas bot restart
  global.db.data.settings = global.db.data.settings || {}
  global.db.data.settings[conn.user.jid] = global.db.data.settings[conn.user.jid] || {}
  global.db.data.settings[conn.user.jid].menuStyle = n
  await global.db.write?.().catch(() => null)

  m.reply(`✅ شكل القايمة اتغير لـ *الشكل ${n}*`)
}

handler.help = ['setmenu <1/2/3>']
handler.tags = ['owner']
handler.command = /^setmenu$/i
handler.owner = true

export default handler