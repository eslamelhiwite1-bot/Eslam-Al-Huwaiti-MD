import { generateWAMessageFromContent } from "baileys"
var handler = async (m, { conn, usedPrefix: _p }) => {
    let info = `*اللي بيسلم كده بياخد ٣٠ حسنة، وبعدين اللي اتسلم عليه يرد بنفس الصيغة "وعليكم السلام ورحمة الله وبركاته" أو يزيد عليها. وده كمان دعاء بالسلامة وطلب من الله سبحانه وتعالى*`

    if (m.text.match(/assalamu'alaikum/i)) {
        info = `*اللي بيسلم كده بياخد ٣٠ حسنة، وبعدين اللي اتسلم عليه يرد بنفس الصيغة "وعليكم السلام ورحمة الله وبركاته" أو يزيد عليها. وده كمان دعاء بالسلامة وطلب من الله سبحانه وتعالى*`;
    }
    
    let waalaikumsalam = `📚 _وَعَلَيْكُمْ السَّلاَمُ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ_\n_wa\'alaikumussalam wa rahmatullahi wa barakatuh_\n 🙏`;

    await conn.sendMessage(m.chat, {
        react: {
            text: '🙏',
            key: m.key,
        }
    });
    await conn.reply(m.chat, waalaikumsalam, m);
    
let prep = generateWAMessageFromContent(m.chat, { liveLocationMessage: { 
degreesLatitude: 34.672314, degreesLongitude: 135.484802,
caption: info,
sequenceNumber: 1656662972682001, timeOffset: 8600, jpegThumbnail: null
}}, { quoted: m

					})
return conn.relayMessage(m.chat, prep.message, { messageId: prep.key.id })
}

// handler.customPrefix = /^(assalam(ualaikum)?|(salamualaiku|(sa(lamu|m)liku|sala))m)$/i;

handler.customPrefix = /^(assalamualaikum|assalam|salam|asalamualaikum|assalamualaykum|salamu|salamualaikum|samlikum|assalamu'alaikum|assalamu'alaykum|asalamu'alaykum|likum|samlikom|samlekom|assalamualaikum\s+wr\.\s+wb\.|assalamu'alaikum\s+wr\.\s+wb\.|Assalamu'alaikum\s+warahmatullahi\s+wabarakatuh|Assalamualaikum\s+warahmatullahi\s+wabarakatuh|Assalamu'alaikum\s+wr\s+wb|Assalamu'alaikum\s+wr\.\s+wb|Assalamualaikum\s+wr\s+wb|Assalamualaikum\s+wr\.\s+wb|Assalamualaikum\s+wa\s+rahmatullahi\s+wa\s+barakatuh|Assalamualaikum\s+wa\s+rahmatullahi\s+wabarakatuh|Assalamualaikum\s+warahmatullahi\s+wa\s+barakatuh|Assalamu'alaikum\s+wa\s+rahmatullahi\s+wa\s+barakatuh|Assalamu'alaikum\s+warahmatullahi\s+wa\s+barakatuh|Assalamu'alaikum\s+warahmatullahi\s+wa\s+barakatuh)$/i;


handler.command = new RegExp;

export default handler;
