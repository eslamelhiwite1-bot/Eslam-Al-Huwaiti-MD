import cp, { exec as _exec } from 'child_process'
import { promisify } from 'util'

const exec = promisify(_exec).bind(cp)

let handler = async (m, { conn, isROwner, usedPrefix, command, text }) => {
  if (!isROwner) return

  if (!text) {
    throw `ايه.. عايز تجيب أنهي بلجن؟\n\n*مثال:*\n${usedPrefix + command} owner/getplugin\n\nعشان تشوف كل البلجنات اكتب *${usedPrefix}listplugin*`
  }

  const plugins = Object.keys(global.plugins)
  const names = plugins.map(v => v.replace(/\.js$/, ''))

  let target = names.find(v => v === text || v.endsWith('/' + text))

  if (!target) {
    return m.reply(
      `❌ *البلجن مش موجود!*\n\nاتأكد من كتابة مسار الفولدر والاسم صح.\nاكتب *${usedPrefix}listplugin* عشان تشوف البلجنات الموجودة.`
    )
  }

  await m.react('🕒')

  try {
    const { stdout, stderr } = await exec(`cat plugins/${target}.js`)

    if (stderr) throw new Error(stderr)

    const code = stdout.trim()
    await conn.sendMessage(m.chat, { text: code }, { quoted: m })

    await m.react('✅')
  } catch (e) {
    console.error(e)
    await m.react('❌')
    throw e.message || String(e)
  }
}

handler.help = ['getplugin <folder/filename>']
handler.tags = ['owner']
handler.command = /^(getplugin|gp)$/i
handler.rowner = true

export default handler