import { createCanvas, loadImage } from '@napi-rs/canvas'
import fs from 'fs'
import path from 'path'

let handler = async (m, { text, conn }) => {
  const nama = text || m.pushName || 'Kamu'
  const alasan = pick([
    'لأنه حلو لدرجة سخّن الكوكب',
    'لأن ابتسامته بتقلق الحي كله',
    'لأن حبه المزيف جرح قلوب كتير',
    'لأنه خلّى 7 من كل 10 ناس مش قادرين ينسوا',
    'لأنه عمل جوستنج بأناقة'
  ])

  try {
    const width = 800, height = 600
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext('2d')

    // Background
    ctx.fillStyle = '#fff0f5'
    ctx.fillRect(0, 0, width, height)

    // Judul
    ctx.fillStyle = '#e91e63'
    ctx.font = 'bold 36px Sans'
    ctx.textAlign = 'center'
    ctx.fillText('💘 شهادة حب مزيفة 💘', width / 2, 100)

    // Nama
    ctx.fillStyle = '#000'
    ctx.font = '28px Sans'
    ctx.fillText(`مُنحت إلى: ${nama}`, width / 2, 200)

    // Alasan
    ctx.font = '22px Sans'
    ctx.fillText(`تقديراً`, width / 2, 260)
    ctx.fillText(`لأن ${alasan}`, width / 2, 300)

    // Footer
    ctx.font = '18px Sans'
    ctx.fillText(`صادرة عن: الإدارة الدولية للحب المزيف`, width / 2, 450)
    ctx.fillText(`التاريخ: ${new Date().toLocaleDateString('ar-EG')}`, width / 2, 490)

    // TTD
    ctx.fillText(`____________________`, width / 2, 550)
    ctx.fillText(`Direktur Patah Hati Nasional`, width / 2, 575)

    const buffer = canvas.toBuffer('image/png')
    await conn.sendFile(m.chat, buffer, 'شهادة-الحب.jpg', `📜 شهادة *${nama}* اتعملت.`, m)
  } catch (e) {
    console.error(e)
    m.reply('❌ فشل عمل شهادة الحب المزيفة.')
  }
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

handler.help = ['sertifikatcinta <الاسم>']
handler.tags = ['maker', 'fun']
handler.command = /^sertifikatcinta$/i
handler.limit = false

export default handler