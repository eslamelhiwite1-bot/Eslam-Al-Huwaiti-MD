let handler = async (m, { conn }) => {
  try {
    let url = 'https://api.siputzx.my.id/api/r/cecan/korea'
    let caption = `📸 *Random Cecan korea*\nSenyumnya bikin semangat 😳`

    await conn.sendFile(m.chat, url, 'cecan.jpg', caption, m)
  } catch (e) {
    console.error(e)
    m.reply(`❌ فشل جلب الصورة.\n${e}`)
  }
}

handler.help = ['cecankorea']
handler.tags = ['random']
handler.command = /^cecankorea$/i
handler.limit = true

export default handler