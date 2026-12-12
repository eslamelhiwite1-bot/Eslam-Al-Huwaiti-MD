/*
creator : Eslam Al-Huwaiti
LOSKER — .روم يبعت لينك الغرفة
*/

const ROOM_URL = 'https://app.gotincan.com/app?view=channel&room=rm_20ec71e796504e561433a4c1627d64cc&channel=ch_plain_d6fdd5dedf33d9165020fd26ab7f6e64'

let handler = async (m) => {
  try {
    await m.reply('*الروم* — الغرفة اللي فيها مجد وجني ومنصور:\n' + ROOM_URL)
  } catch (e) {
    console.error('[room]', e?.message || e)
  }
}

handler.help = ['روم']
handler.tags = ['ai']
handler.command = /^(روم|room)$/i
handler.noWait = true
handler.limit = false

export default handler
