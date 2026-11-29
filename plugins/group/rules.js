const DEFAULT_RULES = [
    'احترم الكل، ممنوع قلة الأدب أو التنمر',
    'ممنوع السبام أو تكرار الرسايل',
    'ممنوع اللينكات أو الإعلانات من غير إذن الأدمن',
    'ممنوع الصور أو الكلام المخل',
    'ممنوع المواضيع اللي بتعمل مشاكل بين الأعضاء',
    'اسمع كلام الأدمن',
    'المخالفة = تحذير، وبعدها طرد'
]

const arDigits = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])
const FOOTER = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'

function rulesCard(rules, custom) {
    let rows = rules.map((r, i) => `*❮${arDigits(i + 1)}↜${r} ❯*`).join('\n')
    return `❐═━━━═╊⊰👑⊱╉═━━━═❐
*↶┇📜 قـوانـين الـجـروب↞👑*
${rows}${custom ? '\n*❮🖊️↜قوانين مخصصة من الأدمن ❯*' : ''}
❐═━━━═╊⊰⚜️⊱╉═━━━═❐
${FOOTER}
${FOOTER}`
}

let handler = async (m, { conn, text, isAdmin, usedPrefix, command }) => {
    let chat = global.db.data.chats[m.chat]
    if (text) {
        if (!isAdmin) return m.reply('❌ الأمر ده للأدمن بس')
        if (/^(حذف|مسح)$/i.test(text.trim())) {
            chat.sRules = ''
            return m.reply('✅ رجعت القوانين الافتراضية')
        }
        chat.sRules = text
        return m.reply('✅ القوانين اتحفظت، أي حد يكتب .قوانين يشوفها')
    }
    let custom = (chat.sRules || '').trim()
    let rules = custom ? custom.split('\n').map(s => s.trim()).filter(Boolean) : DEFAULT_RULES
    m.reply(rulesCard(rules, !!custom))
}
handler.help = ['rules']
handler.tags = ['group']
handler.command = /^(قوانين|القوانين|rules)$/i
handler.group = true

export default handler
