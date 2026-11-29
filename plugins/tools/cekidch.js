const handler = async (m, { conn, text, command, isOwner }) => {
  try {
    await m.react('🆔')

    if (/^(cekidgc|cekidgrup)$/i.test(command)) {
      if (!isOwner) return m.reply('❌ للأونر بس.')
      if (!m.isGroup) return m.reply('❌ ❌ الفيچر دي في الجروبات بس.')

      let id = m.chat

      return await conn.sendMessage(m.chat, { text: `✨ *معرف الجروب:*\n${id}` }, { quoted: m })
    }

    if (/^(cekidch|idch)$/i.test(command)) {
      if (!text) {
        return m.reply('❌ ابعت لينك قناة الواتساب.')
      }

      if (!text.includes('https://whatsapp.com/channel/')) {
        return m.reply('❌ لينك القناة مش صح.')
      }

      let result = text.split('https://whatsapp.com/channel/')[1].split('?')[0].trim()

      let res = await conn.newsletterMetadata('invite', result).catch(() => null)

      let id = res?.id || result + '@newsletter'

      return await conn.sendMessage(m.chat, { text: `✨ *ID Channel:*\n${id}` }, { quoted: m })
    }

  } catch (e) {
    console.log(e)
    m.reply('❌ حصل خطأ.')
  }
}

handler.help = ['cekidgc', 'cekidgrup', 'cekidch', 'idch']
handler.tags = ['tools']
handler.command = /^(cekidgc|cekidgrup|cekidch|idch)$/i
handler.limit = false

export default handler