import { createCanvas } from '@napi-rs/canvas'

let handler = async (m, { text, conn }) => {
  const nama = text || m.pushName || 'بطيء'

  const alasan = pick([
    'لأنه بيرد على الشات كل يومين',
    'لأن التحميل واقف رغم إن النت ٥G',
    'لأن فتح الواتساب عنده زي انتظار مسلسل بيتعاد',
    'لأنه بيرد "أيوه" بعد ٣ أسابيع',
    'لأن سرعة رده بتسبق سلحفاة على المعاش'
  ])

  try {
    const canvas = createCanvas(800, 600)
    const ctx = canvas.getContext('2d')

    // Background
    ctx.fillStyle = '#f3f3f3'
    ctx.fillRect(0, 0, 800, 600)

    // Header
    ctx.fillStyle = '#000'
    ctx.font = 'bold 34px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('🐢 SERTIFIKAT KELEMBAMAN INTERNASIONAL 🐢', 400, 80)

    // Nama
    ctx.font = '28px Arial'
    ctx.fillText(`مُنحت إلى: ${nama}`, 400, 170)

    // Alasan
    ctx.font = '22px Arial'
    ctx.fillText(`اعتراف رسمي`, 400, 230)
    ctx.fillText(`${alasan}`, 400, 270)

    // Footer
    ctx.font = '18px Arial'
    ctx.fillText('صادرة عن: لجنة مكافحة بطء الرد العالمية', 400, 450)
    ctx.fillText(`التاريخ: ${new Date().toLocaleDateString('ar-EG')}`, 400, 490)

    ctx.fillText('_______________________', 400, 540)
    ctx.fillText('TTD: Ketua Lemot Nasional', 400, 570)

    const buffer = canvas.toBuffer('image/png')
    await conn.sendFile(m.chat, buffer, 'sertif-lemot.jpg', `📜 شهادة رسمية لـ *${nama}*`, m)
  } catch (e) {
    console.error(e)
    m.reply('❌ فشل عمل شهادة البطء.')
  }
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

handler.help = ['sertifikatlemot <الاسم>']
handler.tags = ['maker']
handler.command = /^sertifikatlemot$/i
handler.limit = false

export default handler