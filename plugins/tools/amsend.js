import { sendAmLink } from '../../lib/scrape/alightmotion.js'

let handler = async (m, { text, usedPrefix, command }) => {
  const email = (text || '').trim()

  if (!email || !email.includes('@')) {
    return m.reply(
      `*❮❗┇ الصيغة غلط ❯*\n\n` +
      `اكتب:\n` +
      `*${usedPrefix + command} email*\n\n` +
      `*مثال:* ${usedPrefix + command} user@example.com`
    )
  }

  await m.react('⏳')

  try {
    const res = await sendAmLink(email)

    const textSuccess = `*\`اتبعت رابط Alight Motion\`*

✿ Email : ${email}
✿ Status : Sukses terkirim
✿ Message : ${res?.message || '📧 بص على الإيميل/السبام عندك، هتلاقي لينك التفعيل.'}`

    await m.reply(textSuccess)
    await m.react('✅')
  } catch (e) {
    await m.react('❌')
    console.error('Error amsend:', e)
    throw e.response?.data?.message || e.message || 'فشل إرسال رابط Alight Motion.'
  }
}

handler.help = ['amsend <email>']
handler.tags = ['tools']
handler.command = /^(amsend)$/i
handler.limit = true

export default handler
