// القائمة الرئيسية بالعربي: .الاوامر / .اوامر / .قائمة / .القائمة
// Main card: header rows + 14 sections in 3 groups, ONE border line between groups.
// .ق1 ... .ق14 open one section block each: title + command groups of 4-5.
// Border rule: within one message every border line has a DIFFERENT symbol -
// his four 🛡️ 🛠️ 🎥 🎨 first (content-matched where possible), then extras.

const FOUR = ['🛡️', '🛠️', '🎥', '🎨']
const EXTRAS = ['🧩', '📡', '🔖', '🎧', '🧰']
const border = sym => '❐═━━━═╊⊰' + sym + '⊱╉═━━━═❐'

// Border sequence for one message: first 👑, last ⚜️, middle lines distinct -
// content symbol first, then the rest of his four, then extras.
function borderSeq(contentSym, count, avoid = []) {
    let pool = [contentSym, ...FOUR.filter(s => s !== contentSym), ...EXTRAS.filter(s => s !== contentSym)]
        .filter(s => !avoid.includes(s) && s !== '👑' && s !== '⚜️')
    let middle = []
    for (let i = 0; i < Math.max(0, count - 2); i++) middle.push(pool[i % pool.length])
    return ['👑', ...middle, '⚜️']
}

// split rows into groups of 5, last group of 1 folds into 3+3
function chunk(rows) {
    if (rows.length <= 5) return [rows]
    let groups = []
    for (let i = 0; i < rows.length; i += 5) groups.push(rows.slice(i, i + 5))
    let last = groups[groups.length - 1]
    if (last.length === 1 && groups.length > 1) {
        let prev = groups[groups.length - 2]
        last.unshift(prev.pop(), prev.pop())
    }
    return groups
}

function block(title, emoji, rows, sym, palette = []) {
    let groups = chunk(rows)
    let borders = borderSeq(sym, groups.length + 1, palette)
    let out = border(borders[0]) + '\n*↶┇' + emoji + ' ' + title + '↞👑*\n'
    groups.forEach((g, gi) => {
        out += g.map(r => '*❮' + r[0] + '↜' + r[2] + '┇ .' + r[1] + (r[3] ? ' +' : '') + ' ❯*').join('\n')
        out += '\n' + border(borders[gi + 1])
        if (gi < groups.length - 1) out += '\n'
    })
    return out
}

const S = {
    idara: ['الإدارة', '👮', '🛡️', [
        ['🔇', 'كتم', 'امسح رسايل عضو على طول'],
        ['🔊', 'فك_الكتم', 'ارجع عضو مكتوم'],
        ['⛔', 'بلوك', 'بلوك من البوت كله'],
        ['✅', 'فك_البلوك', 'فك بلوك عضو'],
        ['🚫', 'تعطيل_امر', 'عطل أمر في الجروب'],
        ['♻️', 'تفعيل_امر', 'رجّع أمر معطل'],
        ['📋', 'الاوامر_المعطلة', 'شوف الأوامر المعطلة']
    ]],
    group: ['الـجـروب', '⚙️', '🛡️', [
        ['👢', 'طرد', 'طرد عضو من الجروب'],
        ['⬆️', 'ترقية', 'خلي عضو أدمن'],
        ['⬇️', 'تنزيل', 'شيل الأدمنية من عضو'],
        ['🔗', 'لينك', 'رابط الجروب'],
        ['🔓', 'فتح', 'افتح الجروب'],
        ['🔒', 'قفل', 'اقفل الجروب'],
        ['✏️', 'اسم_الجروب', 'غير اسم الجروب'],
        ['🖼️', 'صورة_الجروب', 'غير صورة الجروب'],
        ['📌', 'ثبت', 'ثبت رسالة'],
        ['📍', 'شيل_التثبيت', 'شيل التثبيت'],
        ['📢', 'منشن_للكل', 'منشن لكل الأعضاء'],
        ['🤫', 'منشن_خفي', 'منشن خفي للكل'],
        ['👮', 'منشن_الادمن', 'منشن للأدمنز بس'],
        ['👋', 'ترحيب', 'شغل/اقفل الترحيب'],
        ['ℹ️', 'انفو', 'معلومات الجروب']
    ]],
    laqab: ['الألـقـاب', '🏷️', '🛡️', [
        ['🎖️', 'لقبي', 'سجل أو شوف لقبك'],
        ['📋', 'الالقاب', 'ألقاب أعضاء الجروب'],
        ['🗑️', 'مسح_لقب', 'امسح لقب']
    ]],
    radd: ['الـردود والـمـلاحـظـات', '💬', '🛡️', [
        ['➕', 'اضف_رد', 'رد تلقائي على كلمة'],
        ['📋', 'الردود', 'كل الردود المتسجلة'],
        ['🗑️', 'مسح_رد', 'امسح رد تلقائي'],
        ['📝', 'ملاحظة', 'سجل ملاحظة لنفسك'],
        ['📓', 'الملاحظات', 'شوف ملاحظاتك'],
        ['❌', 'مسح_ملاحظة', 'امسح ملاحظة']
    ]],
    animals: ['الـحـيـوانـات', '🐾', '🎨', [
        ['🐱', 'قطة', 'صورة قطة عشوائية'],
        ['🐶', 'كلب', 'صورة كلب عشوائي'],
        ['🦊', 'ثعلب', 'صورة ثعلب عشوائي'],
        ['🦆', 'بطة', 'صورة بطة عشوائية']
    ]],
    anime: ['الأنـمـي', '🎌', '🎨', [
        ['🎌', 'شخصية', 'شخصية أنمي عشوائية']
    ]],
    profile: ['الـبـروفـايـل', '👤', '🎨', [
        ['🖼️', 'صورتي', 'صورة بروفايلك'],
        ['📸', 'صورته', 'صورة بروفايل عضو']
    ]],
    bot: ['الـبـوت', '🤖', '🛠️', [
        ['📜', 'menu', 'القائمة الكاملة بكل الأوامر'],
        ['🤴', 'المطور', 'كارت مطور البوت']
    ]]
}

// Dynamic sections: rows generated from the bot's existing plugins, emoji cycles a palette.
const DYN = {
    stickers: ['الـسـتـيـكـرات', '🎭', '🎨', ['sticker'], ['🎭', '🃏', '🖼️', '✨', '😼']],
    downloads: ['الـتـحـمـيـلات', '📥', '🎥', ['downloader'], ['📥', '⬇️', '🎬', '🎞️', '📦']],
    sounds: ['الـصـوتـيـات', '🎵', '🎥', ['sound', 'audio', 'voice'], ['🎵', '🎧', '🎤', '🔊', '🎶']],
    ai: ['الـذكـاء الاصـطـنـاعـي', '🧠', '🛠️', ['ai'], ['🧠', '🤖', '💭', '🪄', '🧪']],
    tools: ['الأدوات', '🧰', '🛠️', ['tools'], ['🧰', '🔧', '⚙️', '📎', '🧲']],
    islamic: ['الإسـلامـي', '🕌', '🛠️', ['quran'], ['🕌', '📖', '🤲', '📿', '🕋']]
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

// commands that need an input after them (mention, text, number, or a replied message)
const NEEDS_INPUT = {
    idara: ['كتم', 'فك_الكتم', 'بلوك', 'فك_البلوك', 'تعطيل_امر', 'تفعيل_امر'],
    group: ['طرد', 'ترقية', 'تنزيل', 'اسم_الجروب', 'صورة_الجروب', 'ثبت', 'شيل_التثبيت', 'منشن_للكل', 'منشن_خفي', 'منشن_الادمن', 'ترحيب'],
    radd: ['اضف_رد', 'مسح_رد', 'ملاحظة', 'مسح_ملاحظة'],
    profile: ['صورته']
}
// existing plugins that need a replied message even though help shows no argument
const REPLY_INPUT = ['sticker', 'smeme', 'toimg', 'tourl', 'qc', 'hd', 'attp', 'ttp', 'brat']

function dynamicRows(tags, palette) {
    let seen = new Set(), rows = [], total = 0
    for (let name in (global.plugins || {})) {
        let p = global.plugins[name]
        if (!p || p.disabled || !Array.isArray(p.tags) || !tags.some(t => p.tags.includes(t))) continue
        if (!Array.isArray(p.help) || !p.help[0]) continue
        let cmdName = String(p.help[0]).split(' ')[0]
        if (!cmdName || seen.has(cmdName)) continue
        seen.add(cmdName)
        total++
        let needs = String(p.help[0]).trim().includes(' ') || REPLY_INPUT.includes(cmdName)
        if (rows.length < 30) rows.push([palette[rows.length % palette.length], cmdName, AR_DESC[cmdName] || String(p.help[0]), needs ? '+' : null])
    }
    return { rows, total }
}

// Order = his grouping: [ادارة، جروب، القاب، ردود] [ستيكرات، تحميلات، صوتيات، حيوانات، انمي] [ذكاء، ادوات، اسلامي، بروفايل، بوت]
const ORDER = ['idara', 'group', 'laqab', 'radd', 'stickers', 'downloads', 'sounds', 'animals', 'anime', 'ai', 'tools', 'islamic', 'profile', 'bot']
const GROUP_SIZES = [4, 5, 5]

function allSections() {
    return ORDER.map(key => {
        if (S[key]) {
            let d = S[key]
            let rows = d[3].map(r => NEEDS_INPUT[key]?.includes(r[1]) ? [...r, '+'] : r)
            return { key, title: d[0], emoji: d[1], sym: d[2], rows, total: rows.length, palette: [] }
        }
        let d = DYN[key]
        let { rows, total } = dynamicRows(d[3], d[4])
        return { key, title: d[0], emoji: d[1], sym: d[2], rows, total, palette: d[4] }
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
        return m.reply(block(s.title, s.emoji, rows, s.sym, s.palette))
    }

    // main card: first border 👑, last ⚜️, middle distinct: 🛡️ group 1, 🎨 group 2, 🛠️ group 3
    let cardBorders = ['👑', '🛡️', '🎨', '🛠️', '⚜️']
    let out = border(cardBorders[0]) + '\n' +
        '*❮👋↜اهـلا┇ @' + m.sender.split('@')[0] + ' ❯*\n' +
        '*❮🔢↜الـنـسـخـه┇1.0 ❯*\n' +
        '*❮🤴↜الـمـطـور┇Eslam Al-Huwaiti 🦅 ❯*\n'
    let idx = 0
    GROUP_SIZES.forEach((size, gi) => {
        out += border(cardBorders[gi + 1]) + '\n'
        out += sections.slice(idx, idx + size).map((s, i) => '*❮' + s.emoji + '↜' + s.title + '┇ .ق' + (idx + i + 1) + ' ❯*').join('\n')
        out += '\n'
        idx += size
    })
    out += border(cardBorders[4])
    m.reply(out, null, { mentions: [m.sender] })
}

handler.help = ['الاوامر']
handler.tags = ['arabic-main']
handler.command = ['الاوامر', 'اوامر', 'الأوامر', 'قائمة', 'القائمة', /^ق\d{1,2}$/]

export default handler
