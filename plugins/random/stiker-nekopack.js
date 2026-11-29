/* 
Fitur : Stiker nekopack
type : plugins esm
sumber : https://whatsapp.com/channel/0029VbAYjQgKrWQulDTYcg2K

*/

import fetch from 'node-fetch'
import { sticker } from '../../lib/core/sticker.js'

let handler = async (m, { conn, command }) => {
  
  let available = [
    'smug', 'woof', 'gasm', '8ball', 'goose', 'cuddle', 'avatar', 'slap',
    'v3', 'pat', 'gecg', 'feed', 'fox_girl', 'lizard', 'neko', 'hug',
    'meow', 'kiss', 'wallpaper', 'tickle', 'spank', 'waifu', 'lewd', 'ngif'
  ]

  if (!available.includes(command)) return m.reply('التصنيف مش متاح.')

  try {
    let res = await fetch(`https://nekos.life/api/v2/img/${command}`)
    if (!res.ok) throw 'فشل جلب الصورة.'
    let data = await res.json()
    let url = data.url

    // sticker(img, url, packname, author)
    let buffer = await sticker(false, url, 'ᴇsʟᴀᴍ ᴀʟ-ʜᴜᴡᴀɪᴛɪ - ᴍᴅ', 'ʙy ᴇsʟᴀᴍ')
    if (!buffer) throw 'فشل إنشاء الستيكر.'

    await conn.sendMessage(m.chat, { sticker: buffer }, { quoted: m })
  } catch (e) {
    console.error(e)
    m.reply(typeof e === 'string' ? e : 'حصل خطأ وانا بعمل الستيكر')
  }
}

handler.command = /^(smug|woof|gasm|8ball|goose|cuddle|avatar|slap|v3|pat|gecg|feed|fox_girl|lizard|neko|hug|meow|kiss|wallpaper|tickle|spank|waifu|lewd|ngif)$/i
handler.tags = ['random']
handler.help = ['smug', 'woof', 'gasm', '8ball', 'goose', 'cuddle', 'avatar', 'slap', 'v3', 'pat', 'gecg', 'feed', 'fox_girl', 'lizard', 'neko', 'hug', 'meow', 'kiss', 'wallpaper', 'tickle', 'spank', 'waifu', 'lewd', 'ngif']

export default handler