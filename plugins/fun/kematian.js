function getRandomDate() {
  const now = new Date()
  const future = new Date(now.getFullYear() + 70, 0, 1)
  const deathTime = new Date(now.getTime() + Math.random() * (future.getTime() - now.getTime()))
  return deathTime.toDateString()
}

let handler = async (m, { text }) => {
  const nama = text || m.pushName || 'Kamu'

  const sebab = [
    'keracunan cilok expired 😵',
    'ditabrak mobil odading 😩',
    'اتزحلق في الحمام وهو بيغني مهرجانات 🚿🎤',
    'اتعلق بتيك توك ٤٨ ساعة متواصلة 📱💀',
    'زعل من البوت بتاعه وبعدين استسلم 😭',
    'kelamaan jomblo sampe badan menghilang 🫥',
    'أكل مكرونة بالقهوة واللبن 🤢',
    'diculik alien terus dikira bahan eksperimen 👽🔬',
    'أخد جزاءه عشان بيسرق الميمز 🙃',
    'ketawa ngakak sampai lupa napas 😂'
  ]

  let tanggal = getRandomDate()
  let penyebab = sebab[Math.floor(Math.random() * sebab.length)]

  m.reply(`*\`Ramalan Kematian\`*\n\n✿ Nama : ${nama}\n✿ Tanggal : ${tanggal}\n✿ Penyebab : ${penyebab}`)
}

handler.help = ['kematian <اسم اختياري>']
handler.tags = ['fun']
handler.command = /^kematian$/i
handler.limit = false

export default handler