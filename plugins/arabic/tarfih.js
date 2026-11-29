// قسم الترفيه: نسبه، زواج، طلاق، شخصيتك
// Clean-room implementation, Egyptian Arabic replies.

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)]
}

function name(conn, jid) {
    return '@' + jid.split('@')[0]
}

let handler = async (m, { conn, text, command, participants }) => {
    let who1 = m.mentionedJid?.[0] || (m.quoted ? m.quoted.sender : null)
    let who2 = m.mentionedJid?.[1] || null

    if (command === 'نسبه' || command === 'نسبة') {
        let pct = Math.floor(Math.random() * 101)
        let target = who1 ? name(conn, who1) : (text || 'انت')
        let line = pct >= 80 ? 'نسبة جامدة جداً 🔥' : pct >= 50 ? 'نسبة محترمة 👌' : pct >= 25 ? 'نسبة على قدها 😅' : 'النسبة وحشة خالص 💀'
        return m.reply(`📊 نسبة التوافق مع ${target}: *${pct}%*\n${line}`, null, { mentions: who1 ? [who1] : [] })
    }

    if (command === 'زواج') {
        if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')
        let chat = global.db.data.chats[m.chat]
        chat.arMarriages = chat.arMarriages || {}
        let partner = who1
        if (!partner) {
            let pool = participants.filter(p => p.id !== m.sender && !p.id.startsWith(conn.user.id.split('@')[0]))
            if (!pool.length) return m.reply('❌ مفيش حد في الجروب أجوزهولك 😅')
            partner = pick(pool).id
        }
        if (partner === m.sender) return m.reply('😅 هتتجوز نفسك؟ اختار حد تاني.')
        let pct = Math.floor(Math.random() * 101)
        chat.arMarriages[m.sender] = partner
        chat.arMarriages[partner] = m.sender
        let line = pct >= 70 ? 'مبارك الجوازة! قاعة ولا شقة؟ 💍' : pct >= 40 ? 'جوازة صالفة، ربنا يتمم على خير 💒' : 'جوازة مصلحة وخلاص 😂'
        return m.reply(`💒 *إعلان جوازة رسمي*\n\n${name(conn, m.sender)} ❤️ ${name(conn, partner)}\nنسبة النجاح: *${pct}%*\n${line}`, null, { mentions: [m.sender, partner] })
    }

    if (command === 'طلاق') {
        if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')
        let chat = global.db.data.chats[m.chat]
        chat.arMarriages = chat.arMarriages || {}
        let partner = chat.arMarriages[m.sender]
        if (!partner) return m.reply('😅 انت أصلاً مش متجوز، هتطلق مين؟')
        delete chat.arMarriages[m.sender]
        delete chat.arMarriages[partner]
        return m.reply(`💔 طلاق ${name(conn, m.sender)} و ${name(conn, partner)} وقع رسمياً.\nالقاعدة دفعت كشف الطبيب النفسي 😂`, null, { mentions: [m.sender, partner] })
    }

    if (command === 'شخصيتك') {
        let target = who1 || m.sender
        let verdict = pick([
            'شخصية قيادية، بس بتستعجل في قراراتك 🦁',
            'هادي وعاقل... لحد ما حد يضايقك 😌🔥',
            'قلبك طيب بس دمك خفيف، وده مش عيب 😂',
            'غامض، محدش فاهمك ولا انت فاهم نفسك 🕵️',
            'عملي جداً، بس عاطفتك بتغلبك في الآخر 💭',
            'نكتة الجروب الرسمية، من غيرك الدنيا تقل 😆',
            'عنيد لأبعد درجة، بس لما بتحب بتحب بجد 💪',
            'حكيم الجروب، كلمتك مسموعة دايماً 🦉'
        ])
        return m.reply(`🧠 تحليل شخصية ${name(conn, target)}:\n${verdict}`, null, { mentions: [target] })
    }
}

handler.help = ['نسبه', 'زواج', 'طلاق', 'شخصيتك']
handler.tags = ['arabic-fun']
handler.command = ['نسبه', 'نسبة', 'زواج', 'طلاق', 'شخصيتك']

export default handler
