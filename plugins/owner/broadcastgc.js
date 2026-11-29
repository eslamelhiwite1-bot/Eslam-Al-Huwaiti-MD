const handler = async (m, { conn, text, quoted, mime, prefix, command }) => {
  if (!text) throw `*استخدام غلط!*\nاستخدم: ${prefix + command} النص\n\nممكن ترد على صورة/فيديو لبث ميديا.`;

  let getGroups = await conn.groupFetchAllParticipating();
  let groups = Object.entries(getGroups).map(entry => entry[1]);
  let groupIds = groups.map(v => v.id);

  m.reply(`🔰 ببعت البث لـ *${groupIds.length}* جروب...\nالوقت المتوقع *${groupIds.length * 5} ثانية*`);

  
  const fakeQuoted = {
    key: {
      fromMe: false,
      participant: "0@s.whatsapp.net",
      remoteJid: "status@broadcast"
    },
    message: {
      conversation: "ESLAM AL-HUWAITI - MD"
    }
  };

  for (let id of groupIds) {
    await new Promise(resolve => setTimeout(resolve, 5000)); 

    if (quoted && /image/.test(mime)) {
      let media = await quoted.download();
      await conn.sendMessage(id, { image: media, caption: text }, { quoted: fakeQuoted });
    } else if (quoted && /video/.test(mime)) {
      let media = await quoted.download();
      await conn.sendMessage(id, { video: media, caption: text }, { quoted: fakeQuoted });
    } else {
      await conn.sendMessage(id, { text }, { quoted: fakeQuoted });
    }
  }

  m.reply('✅ تم البث لكل الجروبات!');
};

handler.help = ['bcgc <teks>'];
handler.tags = ['owner'];
handler.command = /^bcgc|broadcast$/i;
handler.owner = true;

export default handler;