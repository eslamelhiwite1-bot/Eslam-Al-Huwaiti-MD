let handler = async (m, { conn }) => {
  try {
    let url = 'https://api.siputzx.my.id/api/r/cecan/japan'
    let caption = `🇯🇵 *عشوائي - اليابان*\nجمال يخليك عايز تسافر طوكيو 😳`

    await conn.sendFile(m.chat, url, 'cecan-japan.jpg', caption, m)
  } catch (e) {
    console.error(e)
    m.reply(`❌ فشل جلب الصورة.\n${e}`)
  }
}

handler.help = ['cecanjapan']
handler.tags = ['random']
handler.command = /^cecanjapan$/i
handler.limit = true

export default handler