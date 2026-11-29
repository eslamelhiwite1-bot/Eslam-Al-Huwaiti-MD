const handler = async (m, { conn, text, args, usedPrefix, command }) => {
  let target = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : null;
  let nama = '';

  if (target) {
    nama = '@' + target.split('@')[0];
  } else if (text) {
    nama = text.trim();
  } else {
    return m.reply(`استخدم: ${usedPrefix}${command} <اسم الشخص أو منشنه>`);
  }

  const femboyLevel = Math.floor(Math.random() * 101);
  
  const femboyStatus = femboyLevel < 20 ? 'Giga Chad Shounen' : 
                       femboyLevel < 40 ? 'Karakter Sampingan Mencurigakan' : 
                       femboyLevel < 60 ? 'Trap Magang Otaku' : 
                       femboyLevel < 80 ? 'Spek Waifu Berjakun' : 
                       'Kloning Legendaris Astolfo';
  
  const deskripsi = femboyLevel < 20 ? 'آمن، قوة الشخصية لسه زي ما هي.' : 
                    femboyLevel < 40 ? 'بدأت تظهر موهبة مدفونة. بيتفرج على الأنمي ويقول "بما إنه كيوت كده يبقى حلو".' :
                    femboyLevel < 60 ? 'دخل مرحلة حساسة. صوته في الفويس بيلخبط الجروب كله، وبيحب الهودي الواسع.' :
                    femboyLevel < 80 ? 'مستوى فيليكس! جلده ناعم وبيعرف يعمل بوز الـ"بيس" ومع الباروكة بيلخبط الكل!' :
                    'ياميتييي!!! ده قمة الكيوتنس. أكيوت من أي شخصية أنمي لدرجة إنها تلخبط الكبار!';

  const pesan = `— DETEKSI FEMBOY —

🎀 *Nama Target:* ${nama}

🌸 *Level Imut/Trap:* ${femboyLevel}%

🎐 *Kasta Karakter:* ${femboyStatus}

📌 *Analisis:* "${deskripsi}"
`;

  await conn.sendMessage(m.chat, { 
    text: pesan, 
    mentions: target ? [target] : [] 
  }, { quoted: m });
};

handler.help = ['cekfemboy'];
handler.tags = ['fun'];
handler.command = /^(cek)?femboy$/i;
handler.limit = true;
handler.register = true;

export default handler;