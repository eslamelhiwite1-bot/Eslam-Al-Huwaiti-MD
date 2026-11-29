let handler = async (m, { conn, text, usedPrefix, command }) => {
	if (!db.data.sticker) db.data.sticker = {}
	let sticker = db.data.sticker

	let getHash = () => {
		if (!m.quoted) throw `رد على ستيكر بالأمر *${usedPrefix + command}*`
		let mime = m.quoted.mimetype || ''
		if (!/webp/.test(mime)) throw 'رد على *ستيكر*!'
		if (!m.quoted.fileSha256) throw 'SHA256 Hash Missing'
		return m.quoted.fileSha256.toString('base64')
	}

	switch (command) {

		case 'setcmd': {
			if (!text) throw `Penggunaan:\n${usedPrefix}setcmd <teks>`
			let hash = getHash()

			if (sticker[hash]?.locked) throw 'الستيكر ده مقفول!'

			sticker[hash] = {
				text,
				mentionedJid: m.mentionedJid || [],
				creator: m.sender,
				at: Date.now(),
				locked: false
			}

			m.reply(`✅ تم تعيين الأمر!\n📝 ${text}`)
		}
		break

		case 'delcmd': {
			let hash = getHash()

			if (!sticker[hash]) throw 'الستيكر ملوش أمر'
			if (sticker[hash].locked) throw 'الستيكر ده مقفول!'

			delete sticker[hash]

			m.reply('🗑️ أمر الستيكر اتمسح!')
		}
		break

		case 'listcmd': {
			let teks = Object.entries(sticker).map(([hash, data], i) => {
				return `${i + 1}. ${data.text}\n   Locked: ${data.locked ? 'Yes' : 'No'}`
			}).join('\n\n')

			if (!teks) teks = 'مفيش أوامر ستيكرات'

			m.reply(`📋 *List Sticker CMD:*\n\n${teks}`)
		}
		break

		case 'lockcmd': {
			let hash = getHash()

			if (!sticker[hash]) throw 'الستيكر ملوش أمر'

			sticker[hash].locked = true
			m.reply('🔒 الستيكر اتقفل!')
		}
		break

		case 'unlockcmd': {
			let hash = getHash()

			if (!sticker[hash]) throw 'الستيكر ملوش أمر'

			sticker[hash].locked = false
			m.reply('🔓 الستيكر اتفتح!')
		}
		break
	}
}

handler.help = [
	'setcmd <teks>',
	'delcmd',
	'listcmd',
	'lockcmd',
	'unlockcmd'
]
handler.tags = ['owner']
handler.command = /^(setcmd|delcmd|listcmd|lockcmd|unlockcmd)$/i
handler.owner = true 
export default handler