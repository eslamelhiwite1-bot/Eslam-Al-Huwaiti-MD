
/*
📌 Nama Fitur: Cpanel 
🏷️ Type : Plugin ESM
🔗 Sumber : https://whatsapp.com/channel/0029VaxvdhJ6buMSjkRBNR2d
✍️ Convert By ZenzXD
Note : Gpp kalian ambil plugin nya tapi jan hapus wm bg :v ;(
*/

import fetch from 'node-fetch';
import '../../config.js';

const handler = async (m, { conn }) => {
  const domain = global.domain;
  const apikey = global.apikey;

  try {
    const response = await fetch(`${domain}/api/application/users`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + apikey
      }
    });

    const res = await response.json();
    const users = res.data;

    if (!users || users.length === 0) return m.reply("مفيش أدمن للبانل.");

    let teks = "*قايمة أدمن البانل:*\n";

    for (const i of users) {
      if (i.attributes.root_admin !== true) continue;
      teks += `
📡 *${i.attributes.id} [ ${i.attributes.first_name} ]*
• Nama: ${i.attributes.first_name}
• Created: ${i.attributes.created_at.split("T")[0]}
`;
    }

    if (teks.trim() === "*قايمة أدمن البانل:*") return m.reply("مفيش أدمن للبانل.");

    await conn.sendMessage(m.chat, { text: teks.trim() }, { quoted: m });
  } catch (err) {
    m.reply("فشل جلب بيانات أدمن البانل:\n" + err.message);
  }
};

handler.command = /^listadmin$/i;
handler.tags = ['panel'];
handler.help = ['listadmin'];
handler.owner = false
handler.premium = true


export default handler;