import axios from 'axios'
import FormData from 'form-data'

let handler = async (m, { conn }) => {
  let q = m.quoted ? m.quoted : m
  let mime = (q.msg || q).mimetype || ''

  if (!mime) return m.reply('✨ رد/ابعت الملف اللي عايز ترفعه.')

  try {
    await m.react('✨')

    let buffer = await q.download()
    if (!buffer) throw 'فشل تنزيل الميديا'

    let ext = mime.split('/')[1] || 'bin'
    let filename = `upload_${Date.now()}.${ext}`

    const form = new FormData()
    form.append('file', buffer, filename)

    const { data } = await axios.post(
      'https://cdn.nekohime.site/upload',
      form,
      { headers: form.getHeaders() }
    )

    if (!data?.files?.length) throw 'فشل الرفع'

    let url = data.files[0].url || data.files[0]

    await conn.sendMessage(m.chat, { text: `✨ *تم الرفع على CDN!*\n\n✨ ${url}` }, { quoted: m })

  } catch (e) {
    console.error(e)
    m.reply('✨ فشل الرفع على الـ CDN.')
  }
}

handler.help = ['tourl']
handler.tags = ['tools']
handler.command = /^tourl$/i
handler.limit = false
handler.register = false

export default handler
                             
