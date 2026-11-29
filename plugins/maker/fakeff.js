// fake ff 
// note : instal dulu npm i fake-ff

import generateFF from 'fake-ff'
import fs from 'fs'
import path from 'path'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  let [username, lobbyInput] = text ? text.split('|') : []

  if (!username && !text) {
    throw `*— FAKE FF LOBBY —*\n\n` +
          `الصيغة : *${usedPrefix + command} <الاسم|اللوبي>*\n` +
          `مثال : *${usedPrefix + command} mark | 3*\n` +
          `معلومة : اختيارات اللوبي من ١ لـ ٣٠`
  }

  const name = username?.trim() || m.pushName || 'Ditzzx'
  const selectedLobby = lobbyInput ? parseInt(lobbyInput.trim()) : Math.floor(Math.random() * 30) + 1

  await m.react('🕒')

  try {
    const res = await generateFF({
      username: name,
      lobby: selectedLobby
    })

    if (!res || !res.result) {
      throw new Error('فشل رسم لوبي FF المزيف.')
    }

    const originalPath = path.resolve(res.result)

    if (!fs.existsSync(originalPath)) {
      throw new Error('ملف الناتج مش موجود.')
    }

    const tmpDir = path.resolve('./tmp')
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })

    const fileName = path.basename(originalPath)
    const tmpPath = path.join(tmpDir, fileName)

    fs.renameSync(originalPath, tmpPath)

    const fakeFfDir = path.dirname(originalPath)
    if (fs.existsSync(fakeFfDir) && fs.readdirSync(fakeFfDir).length === 0) {
      fs.rmdirSync(fakeFfDir)
    }

    const buffer = fs.readFileSync(tmpPath)

    try {
      fs.unlinkSync(tmpPath)
    } catch (e) {}

    const caption =
      `*\`Fake FF Lobby\`*\n\n` +
      `✿ Username : ${name}\n` +
      `✿ Lobby ID : #${selectedLobby}`

    await conn.sendMessage(
      m.chat,
      {
        image: buffer,
        caption: caption
      },
      { quoted: m }
    )

    await m.react('✅')
  } catch (e) {
    await m.react('❌')
    await m.reply(`❌ Error: ${e.message || e}`)
  }
}

handler.help = ['fakeff']
handler.tags = ['maker']
handler.command = /^(fakeff|fflobby)$/i

export default handler