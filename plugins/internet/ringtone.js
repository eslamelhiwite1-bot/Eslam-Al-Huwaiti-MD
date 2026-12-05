// plugins/ringtone.js
// Ringtone Downloader
// API : https://anabot.my.id
// Author : Eslam Al-Huwaiti

import fetch from "node-fetch"

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) throw `مثال: ${usedPrefix + command} Iphone`

  await m.reply('✨ ثواني، بدور على نغمة...')

  try {
    let url = `https://anabot.my.id/api/download/ringtone?query=${encodeURIComponent(text)}&apikey=freeApikey`
    let res = await fetch(url)
    let json = await res.json()

    if (!json.success || !json.data?.result?.length) 
      throw '❌ النغمة مش موجودة.'

    let result = json.data.result

    for (let audio of result) {
      // kirim audio biasa 
      await conn.sendFile(
        m.chat,
        audio.audio,
        `${audio.title}.mpeg`,
        `🎵 *${audio.title}*`,
        m,
        false, 
        {
          mimetype: 'audio/mpeg'
        }
      )
      await new Promise(resolve => setTimeout(resolve, 1500)) // delay 1.5s biar ga spam
    }

  } catch (e) {
    console.error(e)
    m.reply('⚠️ Error: ' + e.message)
  }
}

handler.help = ['ringtone <judul>']
handler.tags = ['internet']
handler.command = /^ringtone$/i
handler.limit = true

export default handler