// القائمة الرئيسية بالعربي: .الاوامر / .اوامر / .قائمة / .القائمة
// Main card: header rows + 14 sections in 3 groups separated by ONE border line,
// border symbols rotating 👑 💎 🔥 🏆 in order.
// .ق1 ... .ق14 open one section block each: title + command groups of 4-5,
// one rotating-symbol border between groups.

// Symbol per group, by content: 🛡️ admin/group/titles/replies - 🛠️ tools/AI/utility -
// 🎥 media (downloads/audio) - 🎨 stickers/animals/anime/profile/fun
const border = sym => '❐═━━━═╊⊰' + sym + '⊱╉═━━━═❐'

// split rows into groups of 5, last group of 1 merges into groups of 4+... => 3+3 style
function chunk(rows) {
    if (rows.length <= 5) return [rows]
    let groups = []
    for (let i = 0; i < rows.length; i += 5) groups.push(rows.slice(i, i + 5))
    let last = groups[groups.length - 1]
    if (last.length === 1 && groups.length > 1) {
        let prev = groups[groups.length - 2]
        last.unshift(prev.pop(), prev.pop()) // 5+1 -> 3+3
    }
    return groups
}

function block(title, emoji, rows, sym) {
    let groups = chunk(rows)
    let out = border(sym) + '\n*↶┇' + emoji + ' ' + title + '↞👑*\n'
    groups.forEach((g, gi) => {
        out += g.map(r => '*❮' + r[0] + '↜' + r[2] + '┇ .' + r[1] + ' ❯*').join('\n')
        out += '\n' + border(sym)
        if (gi < groups.length - 1) out += '\n'
    })
    return out
}

const S = {
    idara: ['الإدارة', '🛡️', [
        ['🔇', 'كتم', 'امسح رسايل عضو على طول'],
        ['🔊', 'فك_الكتم', 'ارجع عضو مكتوم'],
        ['⛔', 'بلوك', 'بلوك من البوت كله'],
        ['✅', 'فك_البلوك', 'فك بلوك عضو'],
        ['🚫', 'تعطيل_امر', 'عطل أمر في الجروب'],
        ['✅', 'تفعيل_امر', 'رجّع أمر معطل'],
        ['📋', 'الاوامر_المعطلة', 'شوف الأوامر المعطلة']
    ]],
    group: ['الـجـروب', '⚙️', [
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
    laqab: ['الألـقـاب', '🏷️', [
        ['🏷️', 'لقبي', 'سجل أو شوف لقبك'],
        ['📋', 'الالقاب', 'ألقاب أعضاء الجروب'],
        ['🗑️', 'مسح_لقب', 'امسح لقب']
    ]],
    radd: ['الـردود والـمـلاحـظـات', '🤖', [
        ['➕', 'اضف_رد', 'رد تلقائي على كلمة'],
        ['📋', 'الردود', 'كل الردود المتسجلة'],
        ['🗑️', 'مسح_رد', 'امسح رد تلقائي'],
        ['📝', 'ملاحظة', 'سجل ملاحظة لنفسك'],
        ['📓', 'الملاحظات', 'شوف ملاحظاتك'],
        ['🗑️', 'مسح_ملاحظة', 'امسح ملاحظة']
    ]],
    animals: ['الـحـيـوانـات', '🐾', [
        ['🐱', 'قطة', 'صورة قطة عشوائية'],
        ['🐶', 'كلب', 'صورة كلب عشوائي'],
        ['🦊', 'ثعلب', 'صورة ثعلب عشوائي'],
        ['🦆', 'بطة', 'صورة بطة عشوائية']
    ]],
    anime: ['الأنـمـي', '🎌', [
        ['🎌', 'شخصية', 'شخصية أنمي عشوائية']
    ]],
    profile: ['الـبـروفـايـل', '👤', [
        ['🖼️', 'صورتي', 'صورة بروفايلك'],
        ['🖼️', 'صورته', 'صورة بروفايل عضو']
    ]],
    bot: ['الـبـوت', '🤖', [
        ['📜', 'menu', 'القائمة الكاملة بكل الأوامر'],
        ['👑', 'المطور', 'كارت مطور البوت']
    ]]
}

// Dynamic sections: rows generated from the bot's existing plugins.
const DYN = {
    stickers: ['الـسـتـيـكـرات', '🎭', ['sticker']],
    downloads: ['الـتـحـمـيـلات', '📥', ['downloader']],
    sounds: ['الـصـوتـيـات', '🎵', ['sound', 'audio', 'voice']],
    ai: ['الـذكـاء الاصـطـنـاعـي', '🧠', ['ai']],
    tools: ['الأدوات', '🛠️', ['tools']],
    islamic: ['الإسـلامـي', '🕌', ['quran']]
}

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

// Order = his grouping: [ادارة، جروب، القاب، ردود] [ستيكرات، تحميلات، صوتيات، حيوانات، انمي] [ذكاء، ادوات، اسلامي، بروفايل، بوت]
const ORDER = ['idara', 'group', 'laqab', 'radd', 'stickers', 'downloads', 'sounds', 'animals', 'anime', 'ai', 'tools', 'islamic', 'profile', 'bot']
const GROUP_SIZES = [4, 5, 5]

// Border symbol per section, by content type
const SYM = {
    idara: '🛡️', group: '🛡️', laqab: '🛡️', radd: '🛡️',
    stickers: '🎨', animals: '🎨', anime: '🎨', profile: '🎨',
    downloads: '🎥', sounds: '🎥',
    ai: '🛠️', tools: '🛠️', islamic: '🛠️', bot: '🛠️'
}
const HEADER_SYM = '🛡️' // card header: bot identity
const GROUP_SYM = ['🛡️', '🎨', '🛠️'] // main-card group separators, by each group's content

function allSections() {
    return ORDER.map(key => {
        let def = S[key] || DYN[key]
        if (S[key]) return { key, title: def[0], emoji: def[1], rows: def[2], total: def[2].length }
        let { rows, total } = dynamicRows(def[2], def[1])
        return { key, title: def[0], emoji: def[1], rows, total }
    })
}

let handler = async (m, { conn, command }) => {
    let sections = allSections()

    if (/^ق\d{1,2}$/.test(command)) {
        let n = parseInt(command.slice(1))
        let s = sections[n - 1]
        if (!s) return m.reply('❌ مفيش قسم بالرقم ده. الأقسام من .ق1 لـ .ق' + sections.length)
        let rows = s.rows
        if (s.total > rows.length) rows = rows.concat([['🔹', 'menu', 'وفيه ' + (s.total - rows.length) + ' أمر تاني في']])
        return m.reply(block(s.title, s.emoji, rows, SYM[s.key]))
    }

    // main card: header, then section groups; each border carries the symbol of the group it opens
    let out = border(HEADER_SYM) + '\n' +
        '*❮👋↜اهـلا┇ @' + m.sender.split('@')[0] + ' ❯*\n' +
        '*❮🏷️↜الـنـسـخـه┇1.0 ❯*\n' +
        '*❮👑↜الـمـطـور┇Eslam Al-Huwaiti 🦅 ❯*\n'
    let idx = 0
    GROUP_SIZES.forEach((size, gi) => {
        out += border(GROUP_SYM[gi]) + '\n'
        out += sections.slice(idx, idx + size).map((s, i) => '*❮' + s.emoji + '↜' + s.title + '┇ .ق' + (idx + i + 1) + ' ❯*').join('\n')
        out += '\n'
        idx += size
    })
    out += border(GROUP_SYM[GROUP_SIZES.length - 1])
    m.reply(out, null, { mentions: [m.sender] })
}

handler.help = ['الاوامر']
handler.tags = ['arabic-main']
handler.command = ['الاوامر', 'اوامر', 'الأوامر', 'قائمة', 'القائمة', /^ق\d{1,2}$/]

export default handler
