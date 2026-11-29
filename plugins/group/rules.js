const DEFAULT_RULES = [
    'احترم الكل، ممنوع قلة الأدب أو التنمر',
    'ممنوع الإساءة لأي حد بسبب دين أو بلد أو شكل',
    'ممنوع التدخل في خصوصيات الأعضاء',
    'ممنوع اللينكات من غير إذن الأدمن',
    'ممنوع الإعلانات أو الترويج لأي حاجة',
    'ممنوع الصور أو الفيديوهات المخلة',
    'ممنوع السبام أو تكرار الرسايل',
    'ممنوع نشر أخبار من غير مصدر',
    'خليك في موضوع الجروب',
    'اسمع كلام الأدمن',
    'مشاكلك مع حد حلها مع الأدمن، مش في الجروب',
    'ممنوع منشن الكل من غير داعي',
    'أول مخالفة = تحذير',
    'تكرار المخالفة = طرد من الجروب'
]

const arDigits = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])
const FOOTER = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
const border = sym => `❐═━━━═╊⊰${sym}⊱╉═━━━═❐`

function rulesCard(rules, custom) {
    let rows = rules.map((r, i) => `*❮${arDigits(i + 1)}↜${r} ❯*`).join('\n')
    return `${border('⚖️')}
*↶┇📜 قـوانـين الـجـروب↞⚖️*
${rows}${custom ? '\n*❮🖊️↜قوانين مخصصة من الأدمن ❯*' : ''}
${border('⚜️')}
${FOOTER}
${FOOTER}`
}

export function buildRulesCard(chat) {
    let custom = (chat.sRules || '').trim()
    let rules = custom ? custom.split('\n').map(s => s.trim()).filter(Boolean) : DEFAULT_RULES
    return rulesCard(rules, !!custom)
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
    m.reply(buildRulesCard(chat))
}
handler.help = ['rules']
handler.tags = ['group']
handler.command = /^(قوانين|القوانين|rules)$/i
handler.group = true

export default handler
