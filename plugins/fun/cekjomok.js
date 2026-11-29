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

  const jomokLevel = Math.floor(Math.random() * 101);
  
  const jomokStatus = jomokLevel < 20 ? 'Warga Normal (Mencurigakan)' : 
                      jomokLevel < 40 ? 'Selingkuhan Rehan Wangsaf' : 
                      jomokLevel < 60 ? 'Murid Tetap Ironi Ngawi' : 
                      jomokLevel < 80 ? 'Kloning Mas Rusdi' : 
                      'Duta Amba Ngawi (RAJA JOMOK)';
  
  const deskripsi = jomokLevel < 20 ? 'لسه كويس، بس قلبه بيدق لما يسمع أغنية رومانسية. خد بالك من العدوى.' : 
                    jomokLevel < 40 ? 'عاقل نوعاً ما، بس في معرض موبايله فيديو ضحك غريب.' :
                    jomokLevel < 60 ? 'نص نص. بيضحك لوحده لما يكون في أوضته.' :
                    jomokLevel < 80 ? 'خرج عن الخط المستقيم. بيحب يدور على الأشكال الغريبة.' :
                    'يا نهار أسود!!! ده وصل لأعلى مستوى من الجنان. جلده بيسمر ومبسوط وجاهز للضحك!';

  const pesan = `— DETEKSI KADAR JOMOK NGAWI —

😈 *Nama Korban:* ${nama}

🔥 *Level Jomok:* ${jomokLevel}%

🗣️ *Status Sekte:* ${jomokStatus}

📌 *Analisis:* "${deskripsi}"
`;

  await conn.sendMessage(m.chat, { 
    text: pesan, 
    mentions: target ? [target] : [] 
  }, { quoted: m });
};

handler.help = ['jomok'];
handler.tags = ['fun'];
handler.command = /^jomok$/i;
handler.limit = true;
handler.register = true;

export default handler;