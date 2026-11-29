const DEFAULT_GROUPS = [
    ['🤝', 'الاحـتـرام', [
        'احترم الكل، ممنوع قلة الأدب أو التنمر',
        'ممنوع الإساءة لأي حد بسبب دين أو بلد أو شكل',
        'ممنوع التدخل في خصوصيات الأعضاء'
    ]],
    ['🔗', 'الـمـحـتـوى والـروابـط', [
        'ممنوع اللينكات من غير إذن الأدمن',
        'ممنوع الإعلانات أو الترويج لأي حاجة',
        'ممنوع الصور أو الفيديوهات المخلة',
        'ممنوع السبام أو تكرار الرسايل',
        'ممنوع نشر أخبار من غير مصدر'
    ]],
    ['⚙️', 'الـنـظـام والأدمـنـز', [
        'خليك في موضوع الجروب',
        'اسمع كلام الأدمن',
        'مشاكلك مع حد حلها مع الأدمن، مش في الجروب',
        'ممنوع منشن الكل من غير داعي'
    ]],
    ['⚖️', 'الـعـقـوبـات', [
        'أول مخالفة = تحذير',
        'تكرار المخالفة = طرد من الجروب'
    ]]
]

const arDigits = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d])
const FOOTER = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
const MIDDLE_BORDERS = ['🛡️', '🛠️', '🎥', '🎨']
const border = sym => `❐═━━━═╊⊰${sym}⊱╉═━━━═❐`

function rulesCard(groups, custom) {
    let out = border('👑') + '\n*↶┇📜 قـوانـين الـجـروب↞👑*\n'
    let n = 0
    groups.forEach(([emoji, name, rules], gi) => {
        out += `*↶┇${emoji} ${name}↞*\n`
        out += rules.map(r => `*❮${arDigits(++n)}↜${r} ❯*`).join('\n') + '\n'
        out += (gi === groups.length - 1 ? border('⚜️') : border(MIDDLE_BORDERS[gi % MIDDLE_BORDERS.length])) + '\n'
    })
    if (custom) out += '*❮🖊️↜قوانين مخصصة من الأدمن ❯*\n'
    return out.trimEnd() + '\n' + FOOTER + '\n' + FOOTER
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
    let groups = custom ? [['🖊️', 'قـوانـين الـجـروب', custom.split('\n').map(s => s.trim()).filter(Boolean)]] : DEFAULT_GROUPS
    m.reply(rulesCard(groups, !!custom))
}
handler.help = ['rules']
handler.tags = ['group']
handler.command = /^(قوانين|القوانين|rules)$/i
handler.group = true

export default handler
