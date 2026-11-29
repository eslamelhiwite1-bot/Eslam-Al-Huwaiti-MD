// القائمة الرئيسية بالعربي: .الاوامر / .اوامر / .قائمة / .القائمة
// Main card: header rows + 14 sections in 3 groups, ONE border line between groups.
// .ق1 ... .ق14 open one section block each: title + LOGICAL command groups (4-5 each),
// one border between groups. Borders: first 👑, last ⚜️, middle lines distinct -
// content-matched from his 🛡️ 🛠️ 🎥 🎨 first, extras after.
// Rows needing an input after the command carry a typed symbol after the command name:
// @ member, 📝 text, 📷 photo/media, 🔗 link, 🔢 number, ↩️ reply-to-message, 💬 message text, ✅/❌ on-off.

const FOUR = ['🛡️', '🛠️', '🎥', '🎨']
const EXTRAS = ['🧩', '📡', '🔖', '🎧', '🧰']
const border = sym => '❐═━━━═╊⊰' + sym + '⊱╉═━━━═❐'

function borderSeq(contentSym, count, avoid = []) {
    let pool = [contentSym, ...FOUR.filter(s => s !== contentSym), ...EXTRAS.filter(s => s !== contentSym)]
        .filter(s => !avoid.includes(s) && s !== '👑' && s !== '⚜️')
    let middle = []
    for (let i = 0; i < Math.max(0, count - 2); i++) middle.push(pool[i % pool.length])
    return ['👑', ...middle, '⚜️']
}

// groups: array of row-arrays; row = [emoji, command, description, inputSymbol?]
function block(title, emoji, groups, sym, palette = []) {
    let borders = borderSeq(sym, groups.length + 1, palette)
    let out = border(borders[0]) + '\n*↶┇' + emoji + ' ' + title + '↞👑*\n'
    groups.forEach((g, gi) => {
        out += g.map(r => '*❮' + r[0] + '↜' + r[2] + '┇ .' + r[1] + (r[3] ? ' ' + r[3] : '') + ' ❯*').join('\n')
        out += '\n' + border(borders[gi + 1])
        if (gi < groups.length - 1) out += '\n'
    })
    return out
}

// Static sections: groups are hand-ordered so each holds truly similar commands.
const S = {
    idara: ['الإدارة', '👮', '🛡️', [
        [
            ['🔇', 'كتم', 'كتم عضو (مسح رسايله)'],
            ['🔊', 'فك_الكتم', 'فك كتم عضو']
        ],
        [
            ['⛔', 'بلوك', 'بلوك من البوت'],
            ['✅', 'فك_البلوك', 'فك البلوك']
        ],
        [
            ['🚫', 'تعطيل_امر', 'تعطيل أمر'],
            ['♻️', 'تفعيل_امر', 'تفعيل أمر'],
            ['📋', 'الاوامر_المعطلة', 'الأوامر المعطلة']
        ]
    ]],
    group: ['الـجـروب', '⚙️', '🛡️', [
        [
            ['👢', 'طرد', 'طرد عضو'],
            ['⬆️', 'ترقية', 'ترقية عضو لأدمن'],
            ['⬇️', 'تنزيل', 'تنزيل أدمن لعضو']
        ],
        [
            ['✏️', 'اسم_الجروب', 'تغيير اسم الجروب'],
            ['🖼️', 'صورة_الجروب', 'تغيير صورة الجروب'],
            ['🔗', 'لينك', 'رابط الجروب'],
            ['🔓', 'فتح', 'فتح الجروب'],
            ['🔒', 'قفل', 'قفل الجروب']
        ],
        [
            ['📌', 'ثبت', 'تثبيت رسالة'],
            ['📍', 'فك_ثبت', 'فك التثبيت'],
            ['ℹ️', 'انفو', 'معلومات الجروب'],
            ['👋', 'ترحيب', 'تشغيل/قفل الترحيب']
        ],
        [
            ['📢', 'منشن_للكل', 'منشن لكل الأعضاء'],
            ['🤫', 'منشن_خفي', 'منشن خفي'],
            ['👮', 'منشن_الادمن', 'منشن للأدمنز']
        ]
    ]],
    laqab: ['الألـقـاب', '🏷️', '🛡️', [
        [
            ['🎖️', 'لقبي', 'تسجيل لقبك'],
            ['📋', 'الالقاب', 'ألقاب الأعضاء'],
            ['🗑️', 'مسح_لقب', 'مسح لقب']
        ]
    ]],
    radd: ['الـردود والـمـلاحـظـات', '💬', '🛡️', [
        [
            ['➕', 'اضف_رد', 'إضافة رد تلقائي'],
            ['📋', 'الردود', 'عرض الردود'],
            ['🗑️', 'مسح_رد', 'مسح رد']
        ],
        [
            ['📝', 'ملاحظة', 'تسجيل ملاحظة'],
            ['📓', 'الملاحظات', 'عرض ملاحظاتك'],
            ['❌', 'مسح_ملاحظة', 'مسح ملاحظة']
        ]
    ]],
    animals: ['الـحـيـوانـات', '🐾', '🎨', [
        [
            ['🐱', 'قطة', 'صورة قطة'],
            ['🐶', 'كلب', 'صورة كلب'],
            ['🦊', 'ثعلب', 'صورة ثعلب'],
            ['🦆', 'بطة', 'صورة بطة']
        ]
    ]],
    anime: ['الأنـمـي', '🎌', '🎨', [
        [
            ['🎌', 'شخصية', 'شخصية أنمي عشوائية']
        ]
    ]],
    profile: ['الـبـروفـايـل', '👤', '🎨', [
        [
            ['🖼️', 'صورتي', 'صورة بروفايلك'],
            ['📸', 'صورته', 'صورة بروفايل عضو']
        ]
    ]],
    bot: ['الـبـوت', '🤖', '🛠️', [
        [
            ['📜', 'menu', 'القائمة الكاملة'],
            ['🤴', 'المطور', 'كارت المطور']
        ]
    ]]
}

// Dynamic sections: rows from the bot's existing plugins, emoji cycles a palette.
const DYN = {
    stickers: ['الـسـتـيـكـرات', '🎭', '🎨', ['sticker'], ['🎭', '🃏', '🖼️', '✨', '😼'], 'ستيكر'],
    downloads: ['الـتـحـمـيـلات', '📥', '🎥', ['downloader'], ['📥', '⬇️', '🎬', '🎞️', '📦'], 'تحميل'],
    sounds: ['الـصـوتـيـات', '🎵', '🎥', ['sound', 'audio', 'voice'], ['🎵', '🎧', '🎤', '🔊', '🎶'], 'صوت'],
    ai: ['الـذكـاء الاصـطـنـاعـي', '🧠', '🛠️', ['ai'], ['🧠', '🤖', '💭', '🪄', '🧪'], 'ذكاء'],
    tools: ['الأدوات', '🧰', '🛠️', ['tools'], ['🧰', '🔧', '⚙️', '📎', '🧲'], 'أداة'],
    islamic: ['الإسـلامـي', '🕌', '🛠️', ['quran'], ['🕌', '📖', '🤲', '📿', '🕋'], 'إسلامي']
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

const INPUT_MARK = {
    // الإدارة
    'كتم': '@', 'فك_الكتم': '@', 'بلوك': '@', 'فك_البلوك': '@', 'تعطيل_امر': '📝', 'تفعيل_امر': '📝',
    // الجروب
    'طرد': '@', 'ترقية': '@', 'تنزيل': '@', 'اسم_الجروب': '📝', 'صورة_الجروب': '📷',
    'ثبت': '↩️', 'فك_ثبت': '↩️', 'منشن_للكل': '💬', 'منشن_خفي': '💬', 'منشن_الادمن': '💬', 'ترحيب': '✅/❌',
    // الردود والملاحظات
    'اضف_رد': '📝', 'مسح_رد': '📝', 'ملاحظة': '✏️', 'مسح_ملاحظة': '📝',
    // الألقاب
    'لقبي': '📝', 'مسح_لقب': '@',
    // البروفايل
    'صورته': '@',
    // الأوامر القديمة المعروفة
    sticker: '↩️', smeme: '↩️', toimg: '↩️', tourl: '↩️', qc: '↩️', hd: '↩️',
    attp: '📝', ttp: '📝', brat: '📝',
    play: '📝', ytmp3: '🔗', ytmp4: '🔗', tiktok: '🔗', instagram: '🔗', facebook: '🔗', mediafire: '🔗', gitclone: '🔗',
    gpt: '📝', gemini: '📝', ai: '📝', translate: '📝', shortlink: '🔗',
    ayah: '🔢', hadits: '📝'
}

// For unknown old commands: guess the symbol from the help-line args
function inferMark(cmdName, helpLine) {
    if (INPUT_MARK[cmdName]) return INPUT_MARK[cmdName]
    if (REPLY_INPUT.includes(cmdName)) return '↩️'
    let args = String(helpLine).trim().split(/\s+/).slice(1).join(' ')
    if (!args) return null
    if (/url|link|http/i.test(args)) return '🔗'
    if (/num|amount|count|code/i.test(args)) return '🔢'
    return '📝'
}

const REPLY_INPUT = ['sticker', 'smeme', 'toimg', 'tourl', 'qc', 'hd', 'attp', 'ttp', 'brat']

function chunk5(rows) {
    if (rows.length <= 5) return rows.length ? [rows] : []
    let groups = []
    for (let i = 0; i < rows.length; i += 5) groups.push(rows.slice(i, i + 5))
    let last = groups[groups.length - 1]
    if (last.length === 1 && groups.length > 1) {
        let prev = groups[groups.length - 2]
        last.unshift(prev.pop(), prev.pop())
    }
    return groups
}

// downloads grouped by service family: يوتيوب / سوشيال ميديا / باقي
function groupDownloads(rows) {
    let yt = rows.filter(r => /^(play|song|yt|يوتيوب)/i.test(r[1]) || /yt/i.test(r[1]))
    let social = rows.filter(r => !yt.includes(r) && /tiktok|insta|^ig|face|^fb|twitter|pinterest|snap|threads|likee|capcut|pinterest/i.test(r[1]))
    let rest = rows.filter(r => !yt.includes(r) && !social.includes(r))
    return [...chunk5(yt), ...chunk5(social), ...chunk5(rest)]
}

// sounds grouped by their plugin tag family
function groupSounds(rows) {
    let byTag = t => rows.filter(r => r[4] === t).map(r => r.slice(0, 4))
    return [...chunk5(byTag('sound')), ...chunk5(byTag('voice')), ...chunk5(byTag('audio'))]
}

function dynamicGroups(key, def) {
    let [title, emoji, sym, tags, palette, fallbackDesc] = def
    let seen = new Set(), rows = [], total = 0
    for (let name in (global.plugins || {})) {
        let p = global.plugins[name]
        if (!p || p.disabled || !Array.isArray(p.tags) || !tags.some(t => p.tags.includes(t))) continue
        if (!Array.isArray(p.help) || !p.help[0]) continue
        let cmdName = String(p.help[0]).split(' ')[0]
        if (!cmdName || seen.has(cmdName)) continue
        seen.add(cmdName)
        total++
        let mark = inferMark(cmdName, p.help[0])
        let matchedTag = tags.find(t => p.tags.includes(t))
        if (rows.length < 30) rows.push([palette[rows.length % palette.length], cmdName, AR_DESC[cmdName] || fallbackDesc, mark, matchedTag])
    }
    let groups
    if (key === 'downloads') groups = groupDownloads(rows)
    else if (key === 'sounds') groups = groupSounds(rows)
    else groups = chunk5(rows)
    return { groups, total }
}

// Order = his grouping: [ادارة، جروب، القاب، ردود] [ستيكرات، تحميلات، صوتيات، حيوانات، انمي] [ذكاء، ادوات، اسلامي، بروفايل، بوت]
const ORDER = ['idara', 'group', 'laqab', 'radd', 'stickers', 'downloads', 'sounds', 'animals', 'anime', 'ai', 'tools', 'islamic', 'profile', 'bot']
const GROUP_SIZES = [4, 5, 5]

function allSections() {
    return ORDER.map(key => {
        if (S[key]) {
            let d = S[key]
            let groups = d[3].map(g => g.map(r => INPUT_MARK[r[1]] ? [...r, INPUT_MARK[r[1]]] : r))
            let count = groups.reduce((a, g) => a + g.length, 0)
            return { key, title: d[0], emoji: d[1], sym: d[2], groups, total: count, count, palette: [] }
        }
        let d = DYN[key]
        let { groups, total } = dynamicGroups(key, d)
        let count = groups.reduce((a, g) => a + g.length, 0)
        return { key, title: d[0], emoji: d[1], sym: d[2], groups, total, count, palette: d[4] }
    })
}

let handler = async (m, { conn, command }) => {
    let sections = allSections()

    if (/^ق\d{1,2}$/.test(command)) {
        let n = parseInt(command.slice(1))
        let s = sections[n - 1]
        if (!s) return m.reply('❌ مفيش قسم بالرقم ده. الأقسام من .ق1 لـ .ق' + sections.length)
        let groups = s.groups
        if (s.total > s.count) groups = groups.concat([[['🔹', 'menu', 'وفيه ' + (s.total - s.count) + ' أمر تاني في']]])
        return m.reply(block(s.title, s.emoji, groups, s.sym, s.palette))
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
