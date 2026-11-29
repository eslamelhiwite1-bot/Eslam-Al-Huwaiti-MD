import moment from 'moment-timezone'

let handler = async (m, { conn, isOwner }) => {
  if (!isOwner) return m.reply('للأونر بس!')

  try {
    const groups = Object.values(await conn.groupFetchAllParticipating())
    if (!groups.length) return m.reply('❌ البوت مش داخل أي جروب.')

    let teks = `⬣ *LIST GROUP*\n`
    teks += `📊 إجمالي الجروبات: ${groups.length}\n\n`

    const buttons = []

    for (let i = 0; i < groups.length; i++) {
      const g = groups[i]
      const created = moment(g.creation * 1000)
        .tz('Asia/Jakarta')
        .format('DD/MM/YYYY HH:mm') + ' WIB'

      teks += `*${i + 1}. ${g.subject}*\n`
      teks += `🆔 ID: ${g.id}\n`
      teks += `👥 Member: ${g.participants?.length || 0}\n`
      teks += `🕐 Dibuat: ${created}\n\n`

      buttons.push({
        name: 'cta_copy',
        buttonParamsJson: JSON.stringify({
          display_text: `📋 Copy ID GC #${i + 1}`,
          copy_code: g.id
        })
      })
    }

    await conn.sendMessage(m.chat, {
      text: teks,
      footer: '📌 اضغط الزرار عشان تنسخ معرف الجروب',
      interactiveButtons: buttons
    }, { quoted: m })

  } catch (e) {
    console.error(e)
    m.reply('❌ فشل جلب بيانات الجروبات.')
  }
}

handler.help = ['listgc']
handler.tags = ['owner']
handler.command = /^listgc$/i
handler.owner = true

export default handler