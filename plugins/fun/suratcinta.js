let handler = async (m, { text }) => {
  if (!text) return m.reply('💌 اكتب اسم الشخص اللي عايز تبعتله جواب حب مزيف.\n\nمثال: .suratcinta إسلام')

  const target = text
  const pembuka = [
    `إلى اللي دايماً في بالي، ${target}،`,
    `Dear ${target},`,
    `إلى ${target} اللي بحبه في السر،`,
    `أهلاً ${target}، نجمة ليلتي،`,
    `يا ${target}، صاحب/ة الابتسامة اللي بتخرّب ميزانيتي،`
  ]

  const isi = [
    `كل ما أشوف حالتك قلبي بيدق زي إشارة واي فاي الجيران.`,
    `ظهرت في حياتي زي إشعار شحن في نص الليل، مفاجأة بس بتفرّح.`,
    `أعرف إنك مش محطة بنزين، بس إزاي دايماً بتملا قلبي؟`,
    `لو الحب أعمى، فأنا ضايع في متاهة وشك من زمان.`,
    `من غيرك حياتي زي المكرونة من غير ملح، مملة ومحزنة.`
  ]

  const penutup = [
    `مع أحر التحيات، من حد انت حتى مش حافظ رقمه.`,
    `مني أنا، اللي بس بقدر أتفرج عليك من حالة الواتساب.`,
    `بحب مزيف كبير،`,
    `اللي بيحبك في صمت وفي رسايل عمرك ما رديت عليها.`,
    `انتهى، قبل ما ترمي الجواب ده في السبام.`
  ]

  const surat = `${pick(pembuka)}\n\n${pick(isi)}\n\n${pick(penutup)}`
  m.reply(`💌 *جواب حب مزيف*\n\n${surat}`)
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

handler.help = ['suratcinta <الاسم>']
handler.tags = ['fun']
handler.command = /^suratcinta$/i
handler.limit = false

export default handler