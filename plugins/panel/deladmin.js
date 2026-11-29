
/*
📌 Nama Fitur: Cpanel 
🏷️ Type : Plugin ESM
🔗 Sumber : https://whatsapp.com/channel/0029VaxvdhJ6buMSjkRBNR2d
✍️ Convert By ZenzXD
Note : Gpp kalian ambil plugin nya tapi jan hapus wm bg :v ;(
*/

import fetch from 'node-fetch'
import '../../config.js'

const handler = async (m, { conn, text, args, command }) => {
  if (!text) return m.reply(`مثال:\n\n*${command} <معرف_الأدمن>*`)

  const { domain, apikey } = global

  try {
    const cek = await fetch(`${domain}/api/application/users`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + apikey
      }
    })

    const res = await cek.json()
    const users = res.data

    let target = users.find(e => e.attributes.id == args[0] && e.attributes.root_admin)

    if (!target) return m.reply("فشل مسح الحساب!\nالمعرف مش موجود أو مش أدمن.")

    const idadmin = target.attributes.id
    const username = target.attributes.username

    const delusr = await fetch(`${domain}/api/application/users/${idadmin}`, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + apikey
      }
    })

    if (!delusr.ok) {
      const err = await delusr.json()
      return m.reply("فشل المسح:\n" + JSON.stringify(err.errors?.[0] || err, null, 2))
    }

    await m.reply(`تم مسح حساب أدمن البانل *${username}* ✅`)
  } catch (err) {
    m.reply("حصل خطأ: " + err.message)
  }
}

handler.command = ['deladmin']
handler.tags = ['panel']
handler.help = ['deladmin <id_user_admin>']
handler.owner = true

export default handler