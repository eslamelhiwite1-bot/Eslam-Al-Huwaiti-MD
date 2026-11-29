let handler = async (m, { text }) => {
  const nama = text || m.pushName || 'Kamu'
  const persen = Math.floor(Math.random() * 101)

  const komentar = [
    'Normal... kayak batu bata.',
    'غريب شوية، بس لسه ينفع نتكلم معاه.',
    'بدأ يخرف، خلي بالك منه.',
    'يا نهار! ده مجنون بجد، مكانه في المستشفى.',
    'مستوى الآلهة... مجنون بس جامد.',
    'مجنون جداً لدرجة إن البوت نفسه دايخ من الشات بتاعك.',
    'شكله مفيش فايدة فيه 😭',
    'انت عاقل، بس وانت نايم.',
    'مجنون في صمت... مخيف أوي.',
    'Gila bergaya profesional. Respect.'
  ]

  const kata = komentar[Math.floor(Math.random() * komentar.length)]

  m.reply(`*\`اختبار الجنان النهاردة\`*\n\n✿ Nama : ${nama}\n✿ Tingkat Gila : ${persen}%\n✿ Komentar : ${kata}`)
}

handler.help = ['seberapagila <اسم اختياري>']
handler.tags = ['fun']
handler.command = /^seberapagila$/i
handler.limit = false

export default handler