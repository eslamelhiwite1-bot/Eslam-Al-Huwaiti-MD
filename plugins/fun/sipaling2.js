/* JANGAN HAPUS INI 
SCRIPT BY © VYNAA VALERIE 
•• recode kasih credits 
•• contacts: (6282389924037)
•• instagram: @vynaa_valerie 
•• (github.com/VynaaValerie) 
*/
let handler = async (m, { conn, command, usedPrefix, text, groupMetadata }) => {
    if (!text) throw `مثال:\n${usedPrefix + command} حلو`

    let emojis = ['😀','😂','😎','🤔','🤩','😜','🙃','😏','🥳','🥴','😇','🫡','😡']
    let praises = [
        "حاجة رهيبة! 😍",
        "ملوش منافس! 🤯",
        "Beneran juara! 🏆",
        "Sungguh fenomenal! 🚀",
        "Mantap kali! 💥",
        "جامد جداً! 🥳",
    ]

    function pickRandom(list) {
        return list[Math.floor(Math.random() * list.length)]
    }

    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[array[i], array[j]] = [array[j], array[i]]
        }
        return array
    }

    let participants = groupMetadata.participants
    let shuffled = shuffle([...participants])
    let target = shuffled[0].id

    let teks = `أكتر واحد *${text}* هو @${target.split('@')[0]} ${pickRandom(emojis)}\n${pickRandom(praises)}`

    conn.sendMessage(m.chat, {
        text: teks,
        mentions: [target]
    }, { quoted: m })
}

handler.help = ['sipaling <teks>']
handler.command = ['sipaling']
handler.tags = ['fun']
handler.group = true

export default handler