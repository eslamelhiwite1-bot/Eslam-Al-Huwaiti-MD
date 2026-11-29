import fs from 'fs'
import { createHash } from 'crypto'
import moment from 'moment-timezone'

const Reg = /^([\w\s]+)\s*,\s*(\d{1,3})$/i

let handler = async (m, { text, usedPrefix, command, conn }) => {
  const user = global.db.data.users[m.sender]
  const sn = createHash('md5').update(m.sender).digest('hex')

  if (user.registered) {
    return m.reply(`إنت مسجل أصلا يا معلم.\n\nلو عايز تمسح تسجيلك ابعت:\n${usedPrefix}unreg ${sn}`)
  }

  if (!Reg.test(text)) {
    return m.reply(`اكتب اسمك وسنك كده:\n${usedPrefix + command} إسلام,24`)
  }

  let [, name, ageStr] = text.match(Reg)
  name = name.trim()
  const age = parseInt(ageStr)

  if (!name || !age) return m.reply('الاسم أو السن مش صح.')
  if (name.length > 100) return m.reply('الاسم أطول من 100 حرف.')
  if (age < 5 || age > 100) return m.reply('السن لازم يكون بين 5 و 100 سنة.')

  await m.react('🕒')

  const d = new Date()
  const week = d.toLocaleDateString('ar-EG', { weekday: 'long' })
  const date = d.toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const time = moment.tz('Africa/Cairo').format('HH:mm:ss')

  user.name = name
  user.age = age
  user.regTime = +new Date()
  user.registered = true

  const caption = `*\`تم التسجيل بنجاح\`*

✿ الاسم : ${name}
✿ السن : ${age}
✿ SN : ${sn}

✿ التاريخ : ${week}, ${date}
✿ الوقت : ${time}

✿ الحالة : بياناتك اتسجلت تمام`

  const thumbnail = fs.readFileSync('./media/ryo1.jpg')

  const btn = new Button(conn)
    .setTitle('✿ التسجيل')
    .setBody(caption)
    .setFooter('ᴇsʟᴀᴍ ᴀʟ-ʜᴜᴡᴀɪᴛɪ - ᴍᴅ')

  if (thumbnail) btn.setImage(thumbnail)

  btn.addReply(' القائمة الرئيسية', `${usedPrefix}menu`)

  await btn.send(m.chat, { quoted: m })
  await m.react('✅')
}

handler.help = ['daftar']
handler.tags = ['main']
handler.command = /^(daftar|verify|reg(ister)?)$/i

export default handler