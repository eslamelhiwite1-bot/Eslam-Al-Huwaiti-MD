import * as cheerio from 'cheerio'

let handler = async (m, { text }) => {
  if (!text) throw 'اسمه إيه؟'

  try {
    const nama = text

    const url =
      `http://www.primbon.com/arti_nama.php?nama1=${encodeURIComponent(nama)}&proses=Submit`

    const res = await fetch(url)

    if (!res.ok) throw 'فشل جلب البيانات'

    const body = await res.text()
    const $ = cheerio.load(body)

    let y = $.html().split('arti:')[1]

    if (!y) throw 'معنى الاسم مش موجود'

    let t = y.split('method="get">')[1]
    let f = y.replace(t || '', '')
    let x = f.replace(/<br\s*\/?>/gi, '\n')
    let h = x.replace(/<[^>]*>?/gm, '').trim()

    m.reply(`معنى اسم ${nama}\n\n${h}`)
  } catch (e) {
    throw 'فشل البحث عن معنى الاسم.'
  }
}

handler.help = ['artinama']
handler.tags = ['internet']
handler.command = ['artinama']
handler.limit = true

export default handler