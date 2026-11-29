import os from 'os'

let handler = async (m, { conn }) => {
  try {
    let uptime = process.uptime()
    let hours = Math.floor(uptime / 3600)
    let minutes = Math.floor((uptime % 3600) / 60)
    let seconds = Math.floor(uptime % 60)

    let text = `🌷 Runtime Bot

❏ Runtime : ${hours} Jam ${minutes} Menit ${seconds} Detik

❏ System : ${os.platform()}
❏ Arch : ${os.arch()}
❏ RAM : ${(os.totalmem() / 1024 / 1024).toFixed(0)} MB

✨ Eslam Al-Huwaiti MD`

    await new Button(conn)
      .setTitle('مدة تشغيل البوت')
      .setBody(text)
      .addButton('inapp_signup', {})
      .send(m.chat, { quoted: m })

  } catch (e) {
    m.reply('🌷 حصل خطأ وأنا بجيب بيانات التشغيل.')
  }
}

handler.help = ['runtime']
handler.tags = ['info']
handler.command = ['runtime']

export default handler