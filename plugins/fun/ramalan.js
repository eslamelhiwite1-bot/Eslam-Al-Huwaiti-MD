let handler = async (m, { text }) => {
  const nama = text || m.pushName || 'Kamu'

  const ramalan = [
    '💸 هتبقى مليونير فجأة من مسابقة اشتركت فيها بالغلط.',
    '💔 صاحبك هياخد منك اللي بتحبه، بس هترضى لأن النصيب مكتوب.',
    '🛌 هتنام ١٤ ساعة وتصحى تعبان برضه.',
    '📱 موبايلك هيقع ومش هيتخدش. بس نفسيتك اللي هتتكسر.',
    '🎓 هتتخرج... من علاقة من غير وضوح.',
    '📉 هتستثمر في كريبتو بس تشتري عملة نصب.',
    '🛍️ هتتسوق كتير بس هتنسى تدفع فاتورة الكهربا.',
    '👽 كائنات فضائية هتخطفك لأنها فاكراك نوع نادر.',
    '💘 هتحب واحد فاكرك بوت.',
    '😂 هتضحك النهاردة عشان قريت الرسالة دي.'
  ]

  const hasil = ramalan[Math.floor(Math.random() * ramalan.length)]
  m.reply(`🔮 *توقع المستقبل*\n\n${nama}، ${hasil}`)
}

handler.help = ['ramal <اسم اختياري>']
handler.tags = ['fun']
handler.command = /^ramal$/i
handler.limit = false

export default handler