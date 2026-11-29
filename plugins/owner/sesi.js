import fs from 'fs'
let handler = async (m, { conn, text }) => {
    if (m.isGroup) return m.reply('❌ الأمر ده على الخاص بس. ابعتهولي في الشات الخاص.')
    m.reply('ثانية واحدة، بطلعلك ملف السيشن...')
    let sesi = await fs.readFileSync('./sessions/creds.json')
    return await conn.sendMessage(m.chat, { document: sesi, mimetype: 'application/json', fileName: 'creds.json' }, { quoted: m })
}
handler.help = ['getsession']
handler.tags = ['owner']
handler.command = /^(g(et)?ses?si(on)?(data.json)?)$/i

handler.rowner = true

export default handler
