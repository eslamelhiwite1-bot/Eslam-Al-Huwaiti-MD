/*

# Fitur : Gatau
# Type : Plugins ESM
# Created by : https://whatsapp.com/channel/0029Vb2qri6JkK72MIrI8F1Z
# Api : Local Logic

   ⚠️ _Note_ ⚠️
jangan hapus wm ini banggg

*/

let handler = async (m, { conn }) => {
  const alasanGagal = [
    "*خطأ: لسه محتفظ بصورتها في المعرض*",
    "*خطأ: لسه بيتفرج على الستوري بتاعها كل ليلة*",
    "*خطأ: ملف القلب مستخدم في عملية تانية: 'شوق.exe'*",
    "*خطأ: فشل المسح لأن الذكريات عميقة أوي*",
    "*Error: Sistem mendeteksi denyut jantung meningkat saat melihat namanya*",
    "*خطأ: وحدة 'رضا.dll' مش متثبتة*",
    "*خطأ: لسه عنده أمل من غير ما يحس*",
    "*خطأ: لسه فاكر كل الباسوردات بتاعتها*",
    "*خطأ: عملية النسيان وقفت لأن أغنية 'ذكريات حلوة.mp3' اتشغلت تاني*",
    "*خطأ: آخر شات لسه ما اتمسحش، بيتقرا مرة بعد مرة*"
  ]

  const teks = [
    "⏳ *بنفذ الأمر: moveon.exe*",
    "⌛ Mengakses direktori kenangan...",
    "⌛ Menemukan 1.042 file terkait: mantan.jpg, tawa.mp3, chat_kita.txt, pelukan terakhir.mp4",
    "⌛ Menghapus file: mantan.jpg",
    "⌛ Menghapus file: tawa.mp3",
    "⌛ Menghapus file: chat_kita.txt",
    "⌛ Menghapus file: pelukan terakhir.mp4",
    "⌛ Membersihkan folder: /hati/kenangan/spesial",
    "⌛ بمسح السجل: ليلة_العياط.log",
    "⌛ Menghapus config: harapan.yaml",
    "⌛ بوقف الوحدة: أمل_تاني.dll",
    "⌛ Menutup port luka_terbuka 4040",
    "⌛ Mencabut izin akses memori emosional",
    "⌛ Restart sistem perasaan...",
    "⌛ Verifikasi status...",
    "❌ *Gagal*"
  ]

  for (let i = 0; i < teks.length; i++) {
    setTimeout(() => {
      conn.sendMessage(m.chat, { text: teks[i] }, { quoted: m })
    }, i * 1600)
  }

  
  setTimeout(() => {
    let alasan = alasanGagal[Math.floor(Math.random() * alasanGagal.length)]
    conn.sendMessage(m.chat, { text: alasan }, { quoted: m })
  }, teks.length * 1600)
}

handler.help = ['moveon']
handler.tags = ['fun']
handler.command = /^moveon$/i

export default handler