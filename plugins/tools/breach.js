import axios from 'axios'
import cheerio from 'cheerio'

async function checkDataBreach(email) {
  try {
    const url = 'https://periksadata.com/'
    const formData = new URLSearchParams()
    formData.append('email', email)

    const response = await axios.post(url, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    })

    const $ = cheerio.load(response.data)
    const info = $('.text-center.col-md-6.col-lg-5 > div > h2').text()

    if (info === 'مبروك!') {
      return []
    }

    const breaches = []
    $('div.col-md-6').each((i, element) => {
      try {
        const img = $(element).find('div > div > img').attr('src')
        const title = $(element).find('div.feature__body > h5').text().trim()
        const boldElements = $(element).find('div.feature__body > p > b')

        if (boldElements.length >= 3) {
          const date = $(boldElements[0]).text().trim()
          const breachedData = $(boldElements[1]).text().trim()
          const totalBreach = $(boldElements[2]).text().trim()

          breaches.push({
            img,
            title,
            date,
            breached_data: breachedData,
            total_breach: totalBreach
          })
        }
      } catch (error) {
        console.error('Error parsing breach data:', error)
      }
    })

    return breaches
  } catch (error) {
    console.error('Error checking data breach:', error.message)
    throw error
  }
}

let handler = async (m, { conn, args, command }) => {
  if (!args[0] || !args[0].includes('@')) {
    return m.reply(`❮❗┇ ابعت إيميل صح ❯\nمثال: .${command} email@domain.com`)
  }

  try {
    m.reply('🔍 بفحص بيانات التسريبات...')

    const result = await checkDataBreach(args[0])

    if (result.length === 0) {
      return m.reply(`✅ الإيميل *${args[0]}* مش موجود في قواعد التسريبات.`)
    }

    let txt = `⚠️ الإيميل *${args[0]}* موجود في ${result.length} تسريب:\n\n`
    for (let i = 0; i < result.length; i++) {
      const item = result[i]
      txt += `*${i + 1}. ${item.title}*\n📅 التاريخ : ${item.date}\n🗂️ البيانات    : ${item.breached_data}\n📊 العدد  : ${item.total_breach}\n\n`
    }

    await conn.reply(m.chat, txt, m)

  } catch (e) {
    console.error(e)
    m.reply('❌ حصل خطأ وانا بفحص التسريبات.')
  }
}

handler.help = ['breach <email>']
handler.tags = ['tools']
handler.command = /^breach$/i
handler.limit = true

export default handler