let handler = async (m, { conn, text }) => {
if (!text) {
return m.reply(`❏ مثال

.lapor فيه مشكلة في أمر play

اكتب البلاغ أو الاقتراح اللي عايز يوصل للأونر 🌷`)
}

let owner = Array.isArray(global.owner)
? global.owner[0]
: global.owner

owner = owner.toString().replace(/[^0-9]/g, '')

let laporan = `🌷 Laporan Pengguna

❏ Nama : ${m.pushName}
❏ Laporan : ${text}
❏ Waktu : ${new Date().toLocaleString('id-ID')}

✨ Eslam Al-Huwaiti MD`

await conn.sendMessage(owner + '@s.whatsapp.net', {
text: laporan
})

await m.reply(`🌷 البلاغ اتبعت

❏ شكراً على بلاغك واقتراحك.
❏ الأونر هيراجع البلاغ.`)
}

handler.help = ['lapor <pesan>']
handler.tags = ['info']
handler.command = /^(lapor|report)$/i

export default handler