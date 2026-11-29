let handler = async (m, { text, command, usedPrefix }) => {
    if (!text) throw `Use example ${usedPrefix}${command} i'm alien?`
    m.reply(`"${[
        'يمكن في يوم من الأيام',
        'مش بالظبط',
        'ولا ده ولا ده',
        'مش متوقع',
        'Ya',
        'اسأل تاني',
        'مفيش'
    ].getRandom()}."`)
}
handler.help = ['kerang', 'kerangajaib'].map(v => v + ' <teks>')
handler.tags = ['fun']

handler.command = /^(kulit)?kerang(ajaib)?$/i

export default handler
