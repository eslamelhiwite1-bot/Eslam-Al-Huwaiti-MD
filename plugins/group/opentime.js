let handler = async (m, { conn, args, isBotAdmin, isAdmin }) => {
  if (!m.isGroup) return m.reply('❌ الفيچر دي للجروبات بس!');
  if (!isAdmin) return m.reply('❌ الفيچر دي لأدمنز الجروب بس.');
  if (!isBotAdmin) return m.reply('❌ لازم أكون أدمن في الجروب!');

  let time = parseInt(args[0]);
  let unit = args[1];

  if (!time || !unit) {
    return m.reply(`*Contoh Penggunaan:*\n.opentime 10 second\n\n*Opsi Waktu:*\nsecond\nminute\nhour\nday`);
  }

  let timer;
  switch (unit) {
    case 'second': timer = time * 1000; break;
    case 'minute': timer = time * 60000; break;
    case 'hour': timer = time * 3600000; break;
    case 'day': timer = time * 86400000; break;
    default:
      return m.reply('*Opsi tidak valid!*\nGunakan: second, minute, hour, atau day');
  }

  m.reply(`⏳ الجروب هيتفتح بعد *${time} ${unit}*...`);

  setTimeout(async () => {
    await conn.groupSettingUpdate(m.chat, 'not_announcement');
    conn.sendMessage(m.chat, {
      text: '*[ OPEN TIME ]*\nالجروب اتفتح تاني. دلوقتي كل الأعضاء يقدروا يبعتوا.'
    });
  }, timer);
};

handler.command = ['opentime'];
handler.help = ['opentime <angka> <unit>'];
handler.tags = ['group'];
handler.group = true;
handler.botAdmin = true;
handler.admin = true;

export default handler;