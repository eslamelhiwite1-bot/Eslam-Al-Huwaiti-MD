// القائمة الرئيسية بالعربي: .الاوامر / .اوامر / .قائمة / .القائمة
// Main card + numbered section list. .ق1 ... .ق14 open one section block each.
// Section block format:
//   ❐═━━━═╊⊰👑⊱╉═━━━═❐
//   *↶┇emoji الـعـنـوان↞👑*
//   *❮emoji↜الوصف┇ .الأمر ❯*
//   ❐═━━━═╊⊰👑⊱╉═━━━═❐

const FRAME = '❐═━━━═╊⊰👑⊱╉═━━━═❐'

function block(title, emoji, rows) {
    let body = rows.map(r => '*❮' + r[0] + '↜' + r[2] + '┇ .' + r[1] + ' ❯*').join('\n')
    return FRAME + '\n*↶┇' + emoji + ' ' + title + '↞👑*\n' + body + '\n' + FRAME
}

// Sections 1-8: our Arabic plugins, static rows.
const STATIC_SECTIONS = [
    ['الـردود والـمـلاحـظـات', '🤖', [
        ['➕', 'اضف_رد', 'رد تلقائي على كلمة'],
        ['📋', 'الردود', 'كل الردود المتسجلة'],
        ['🗑️', 'مسح_رد', 'امسح رد تلقائي'],
        ['📝', 'ملاحظة', 'سجل ملاحظة لنفسك'],
        ['📓', 'الملاحظات', 'شوف ملاحظاتك'],
        ['🗑️', 'مسح_ملاحظة', 'امسح ملاحظة']
    ]],
    ['الألـقـاب', '🏷️', [
        ['🏷️', 'لقبي', 'سجل أو شوف لقبك'],
        ['📋', 'الالقاب', 'ألقاب أعضاء الجروب'],
        ['🗑️', 'مسح_لقب', 'امسح لقب']
    ]],
    ['الـحـيـوانـات', '🐾', [
        ['🐱', 'قطة', 'صورة قطة عشوائية'],
        ['🐶', 'كلب', 'صورة كلب عشوائي'],
        ['🦊', 'ثعلب', 'صورة ثعلب عشوائي'],
        ['🦆', 'بطة', 'صورة بطة عشوائية']
    ]],
    ['الأنـمـي', '🎌', [
        ['🎌', 'شخصية', 'شخصية أنمي عشوائية']
    ]],
    ['الـبـروفـايـل', '👤', [
        ['🖼️', 'صورتي', 'صورة بروفايلك'],
        ['🖼️', 'صورته', 'صورة بروفايل عضو']
    ]],
    ['الإدارة', '🛡️', [
        ['🔇', 'كتم', 'امسح رسايل عضو على طول'],
        ['🔊', 'فك_الكتم', 'ارجع عضو مكتوم'],
        ['⛔', 'بلوك', 'بلوك من البوت كله'],
        ['✅', 'فك_البلوك', 'فك بلوك عضو'],
        ['🚫', 'تعطيل_امر', 'عطل أمر في الجروب'],
        ['✅', 'تفعيل_امر', 'رجّع أمر معطل'],
        ['📋', 'الاوامر_المعطلة', 'شوف الأوامر المعطلة']
    ]],
    ['الـجـروب', '⚙️', [
        ['👢', 'طرد', 'طرد عضو من الجروب'],
        ['⬆️', 'ترقية', 'خلي عضو أدمن'],
        ['⬇️', 'تنزيل', 'شيل الأدمنية من عضو'],
        ['🔗', 'لينك', 'رابط الجروب'],
        ['🔓', 'فتح', 'افتح الجروب'],
        ['🔒', 'قفل', 'اقفل الجروب'],
        ['✏️', 'اسم_الجروب', 'غير اسم الجروب'],
        ['🖼️', 'صورة_الجروب', 'غير صورة الجروب'],
        ['📌', 'تثبيت', 'ثبت رسالة'],
        ['📍', 'شيل_التثبيت', 'شيل التثبيت'],
        ['📢', 'منشن_للكل', 'منشن لكل الأعضاء'],
        ['🤫', 'منشن_خفي', 'منشن خفي للكل'],
        ['🛡️', 'منشن_الادمن', 'منشن للأدمنز بس'],
        ['👋', 'ترحيب', 'شغل/اقفل الترحيب'],
        ['⚙️', 'انفو', 'معلومات الجروب']
    ]],
    ['الـبـوت', '🤖', [
        ['📜', 'menu', 'القائمة الكاملة بكل الأوامر'],
        ['👑', 'المطور', 'كارت مطور البوت']
    ]]
]

// Sections 9-14: the bot's existing plugins, rows generated from global.plugins.
const DYNAMIC_SECTIONS = [
    ['الـسـتـيـكـرات', '🎭', ['sticker']],
    ['الـتـحـمـيـلات', '📥', ['downloader']],
    ['الـصـوتـيـات', '🎵', ['sound', 'audio', 'voice']],
    ['الـذكـاء الاصـطـنـاعـي', '🧠', ['ai']],
    ['الأدوات', '🛠️', ['tools']],
    ['الإسـلامـي', '🕌', ['quran']]
]

// Short Arabic descriptions for the most common existing commands.
const AR_DESC = {
    sticker: 'ستيكر من صورة أو فيديو', smeme: 'ستيكر ميم', toimg: 'حوّل الستيكر لصورة',
    attp: 'نص متحرك', ttp: 'ستيكر نص', brat: 'ستيكر نص برات', qc: 'ستيكر من رسالة',
    play: 'تشغيل وتحميل أغنية', ytmp3: 'صوت من يوتيوب', ytmp4: 'فيديو من يوتيوب',
    tiktok: 'تحميل فيديو تيك توك', instagram: 'تحميل من انستجرام', facebook: 'تحميل من فيسبوك',
    mediafire: 'تحميل من ميديافاير', gitclone: 'تحميل مستودع جيتهاب',
    gpt: 'اسأل ChatGPT', gemini: 'اسأل Gemini', ai: 'اسأل الذكاء الاصطناعي',
    translate: 'ترجمة نص', tourl: 'ارفع ملف وخد رابط', shortlink: 'اختصار رابط',
    ayah: 'آية من القرآن', quran: 'القرآن الكريم', hadits: 'حديث شريف'
}

function dynamicRows(tags, emoji) {
    let seen = new Set(), rows = [], total = 0
    for (let name in (global.plugins || {})) {
        let p = global.plugins[name]
        if (!p || p.disabled || !Array.isArray(p.tags) || !tags.some(t => p.tags.includes(t))) continue
        if (!Array.isArray(p.help) || !p.help[0]) continue
        let cmdName = String(p.help[0]).split(' ')[0]
        if (!cmdName || seen.has(cmdName)) continue
        seen.add(cmdName)
        total++
        if (rows.length < 30) rows.push([emoji, cmdName, AR_DESC[cmdName] || String(p.help[0])])
    }
    return { rows, total }
}

function allSections() {
    let sections = STATIC_SECTIONS.map(s => ({ title: s[0], emoji: s[1], rows: s[2], total: s[2].length }))
    for (let d of DYNAMIC_SECTIONS) {
        let { rows, total } = dynamicRows(d[2], d[1])
        sections.push({ title: d[0], emoji: d[1], rows, total })
    }
    return sections
}

let handler = async (m, { conn, command }) => {
    let sections = allSections()

    // .قN -> open one section block
    if (/^ق\d{1,2}$/.test(command)) {
        let n = parseInt(command.slice(1))
        let s = sections[n - 1]
        if (!s) return m.reply('❌ مفيش قسم بالرقم ده. الأقسام من .ق1 لـ .ق' + sections.length)
        let out = block(s.title, s.emoji, s.rows)
        if (s.total > s.rows.length) out += '\n*❮🔹↜وفيه ' + (s.total - s.rows.length) + ' أمر تاني┇ .menu ❯*'
        return m.reply(out)
    }

    // main card + section list
    let card = FRAME + '\n' +
        '*↶┇حــمــدان بــوت↞👑*\n' +
        '*❮👋↜اهـلا┇ @' + m.sender.split('@')[0] + ' ❯*\n' +
        '*❮🏷️↜الـنـسـخـه┇1.0 ❯*\n' +
        '*❮👑↜الـمـطـور┇Eslam Al-Huwaiti 🦅 ❯*\n' +
        FRAME
    let list = sections.map((s, i) => '*❮' + s.emoji + '↜' + s.title + '┇ .ق' + (i + 1) + ' ❯*').join('\n')
    m.reply(card + '\n\n' + list, null, { mentions: [m.sender] })
}

handler.help = ['الاوامر']
handler.tags = ['arabic-main']
handler.command = ['الاوامر', 'اوامر', 'الأوامر', 'قائمة', 'القائمة', /^ق\d{1,2}$/]

export default handler
