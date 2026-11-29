let handler = async (m, { conn, args, usedPrefix, command }) => {
    let action = (args[0] || '').toLowerCase()
    if (command === 'فتح') action = 'open'
    if (command === 'قفل') action = 'close'
    let isClose = { // Switch Case Like :v
        'open': 'not_announcement',
        'close': 'announcement',
    }[action]
    if (isClose === undefined)
        throw `
*الصيغة غلط! مثال :*
  *○ ${usedPrefix + command} close*
  *○ ${usedPrefix + command} open*
`.trim()
    await conn.groupSettingUpdate(m.chat, isClose)
}
handler.help = ['gc *open / close*']
handler.tags = ['group']
handler.command = /^(group|gc|فتح|قفل)$/i

handler.admin = true
handler.botAdmin = true

export default handler
