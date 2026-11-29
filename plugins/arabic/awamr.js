// القائمة الرئيسية بالعربي: .الاوامر / .اوامر / .قائمة / .القائمة
// Main card: header rows + 15 sections in 3 groups, ONE border line between groups.
// .ق1 ... .ق15 open one section block each: title + LOGICAL command groups (4-5 each),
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

// Arabic-Indic digits for display; both .ق2 and .ق٢ trigger a section
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const arNum = v => String(v).replace(/[0-9]/g, d => AR_DIGITS[+d])
const enNum = s => String(s).replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)))

// Footer on every menu message: name in WhatsApp quote format.
// 🦅 exactly once per message: blocks carry it in the footer; the main card already has it in the المطور row, so its footer goes without.
const FOOTER_BLOCK = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★\n> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'
const FOOTER_CARD = '> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★\n> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★'

// groups: array of row-arrays; row = [emoji, command, description, inputSymbol?]
function block(title, emoji, groups, sym, palette = []) {
    let borders = borderSeq(sym, groups.length + 1, palette)
    let out = border(borders[0]) + '\n*↶┇' + emoji + ' ' + title + '↞👑*\n'
    groups.forEach((g, gi) => {
        out += g.map(r => '*❮' + r[0] + '↜' + r[2] + '┇ .' + r[1] + (r[3] ? ' ' + r[3] : '') + ' ❯*').join('\n')
        out += '\n' + border(borders[gi + 1])
        if (gi < groups.length - 1) out += '\n'
    })
    return out + '\n' + FOOTER_BLOCK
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
            ['👋', 'ترحيب', 'تشغيل/قفل الترحيب'],
            ['📜', 'قوانين', 'قوانين الجروب']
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
    images: ['الـصـور', '🎴', '🎨', [
        [
            ['🔎', 'بين', 'بحث صور Pinterest'],
            ['⚡', 'تخيل', 'توليد صورة بالذكاء الاصطناعي'],
            ['🪄', 'عدل_صورة', 'تعديل صورة بالذكاء الاصطناعي']
        ],
        [
            ['💎', 'جودة', 'رفع جودة الصورة x2/x4'],
            ['✨', 'تحسين', 'تحسين الصورة'],
            ['🖼️', 'وضح', 'توضيح الصورة']
        ],
        [
            ['🧊', 'ستايلات', 'ستايلات 3D وكرتون'],
            ['🎭', 'فلاتر', '٢٨ فلتر للصورة'],
            ['💇', 'اشقر', 'شعر أشقر']
        ],
        [
            ['✂️', 'امسح_الخلفية', 'إزالة خلفية الصورة'],
            ['📄', 'اقرا_الصورة', 'استخراج نص من صورة']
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

const AR_INFO = {
    'تحميل': ['تحميل فيديو من أي لينك', '⏬'],
    animebrat: ['ستيكر برات أنمي', '🎌'], animebratvid: ['برات أنمي متحرك', '🎞️'], brat: ['ستيكر نص برات', '😼'], bratanime: ['برات بشخصية أنمي', '🌸'],
    bratgojo: ['برات جوجو', '🕶️'], bratgojovid: ['برات جوجو متحرك', '⚡'], brathd: ['برات بجودة عالية', '💎'], bratimg: ['برات على صورة', '🌆'],
    bratspongebob: ['برات سبونج بوب', '🧽'], bratvid: ['ستيكر برات متحرك', '🎬'], bratvid2: ['برات فيديو تاني', '📼'], emojigif: ['إيموجي بيتحرك', '😉'],
    emojimix: ['دمج إيموجيهين', '🔀'], emojistick: ['إيموجي كستيكر', '😀'], jarvis: ['ستيكر جارفيس', '🤖'], qc: ['ستيكر من رسالة', '🗨️'],
    smeme: ['ستيكر ميم', '🤡'], sticker: ['ستيكر من صورة أو فيديو', '📸'], stickerly: ['ستيكر من Stickerly', '🎫'], stickersearch: ['بحث عن ستيكرات', '🔍'],
    stickertiktok: ['ستيكر من تيك توك', '🎭'], telestick: ['ستيكر من تليجرام', '✈️'], toimg: ['حوّل الستيكر لصورة', '🖼️'], tovideo: ['حوّل الستيكر لفيديو', '📹'],
    ttp: ['ستيكر نص', '✍️'], wm: ['حقوق على الستيكر', '©️'], audiosticker: ['ستيكر بصوت (صورة / فيديو)', '🔊'], saudio: ['ستيكر بصوت (صورة / فيديو)', '🔊'], ستيكر_صوت: ['ستيكر بصوت من لينك (.ست لينك 1:10 1:40)', '🔗'], ستيكر_صامت: ['ستيكر من غير صوت (.سص لينك 1:10 1:40)', '🔇'], سص: ['ستيكر من غير صوت (.سص لينك 1:10 1:40)', '🔇'], hd: ['تحسين جودة', '✨'], aio: ['تحميل من أي موقع', '🌐'],
    aio2: ['تحميل شامل تاني', '🌀'], amfinder: ['صور من تيك توك', '🌁'], applemusic: ['أغنية من آبل ميوزك', '🍎'], bilibili: ['فيديو من بيليبيلي', '📺'],
    capcut: ['قالب كاب كات', '✂️'], dailymotion: ['فيديو من ديلي موشن', '🎦'], dlit: ['تحميل منصات متعددة', '🗃️'], douyin: ['فيديو من دوين', '🐉'],
    facebook: ['تحميل من فيسبوك', '📘'], gdrive: ['ملف من جوجل درايف', '📁'], gitclone: ['تحميل مستودع جيتهاب', '🐙'], igaudio: ['صوت من انستجرام', '🔊'],
    instagram: ['تحميل من انستجرام', '📸'], instagram3: ['انستجرام جودة تانية', '🎇'], mediafire: ['تحميل من ميديافاير', '🗂️'], pindl: ['صورة من بنترست', '📌'],
    pindl2: ['بنترست طريقة تانية', '📍'], pixiv: ['صورة من بيكسيف', '🖌️'], play: ['تشغيل وتحميل أغنية', '▶️'], play2: ['تحميل أغنية تاني', '🎶'],
    playvid: ['فيديو أغنية', '🎬'], reddit: ['فيديو من ريديت', '👽'], sfile: ['ملف من SFile', '📄'], soundcloud: ['أغنية من ساوندكلاود', '☁️'],
    spotify: ['أغنية من سبوتيفاي', '🟢'], threads: ['تحميل من ثريدز', '🧵'], tiktokmusic: ['صوت تيك توك', '🎤'], tt: ['تحميل فيديو تيك توك', '🎞️'],
    tt2: ['تيك توك طريقة تانية', '📹'], ttimg: ['ألبوم صور تيك توك', '🏞️'], twitter: ['تحميل من تويتر', '🐦'], videy: ['فيديو من Videy', '🍿'],
    vimeo: ['فيديو من فيميو', '🎟️'], wallpaper: ['خلفيات HD', '🌄'], ytmp3: ['صوت من يوتيوب', '🎵'], صوت: ['استخراج صوت mp3 من أي لينك أو فيديو', '🎧'], mp3: ['استخراج صوت mp3 من أي لينك أو فيديو', '🎧'], ytmp3v2: ['صوت يوتيوب نسخة تانية', '🎙️'],
    ytmp3v3: ['صوت يوتيوب نسخة ثالثة', '🔉'], ytmp4: ['فيديو من يوتيوب', '🎬'], ytmp4v2: ['فيديو يوتيوب نسخة تانية', '📽️'], ytmp4v3: ['فيديو يوتيوب نسخة ثالثة', '📼'],
    mangkane: ['مؤثر صوتي برقم', '🎲'], music: ['موسيقى برقم', '🎼'], playncs: ['أغنية NCS', '🎹'], sad: ['مقطع حزين', '😢'],
    sound: ['مكتبة مؤثرات', '📚'], bass: ['تضخيم الباس', '🔊'], tomp3: ['تحويل لـ MP3', '💿'], tovn: ['تحويل لفويس', '🎙️'],
    zetavoice: ['تأثير على الصوت', '🎛️'], ara: ['قراءة نص عربي', '📢'], ondoku: ['صوت ياباني', '🗾'], tts: ['نص لصوت', '🔈'],
    ttsdracin: ['صوت صيني', '🀄'], ttsvoice: ['أصوات متنوعة', '🎚️'], airealtime: ['ذكاء بالبحث المباشر', '🌐'], algolia: ['بحث ذكي', '🧭'],
    alya: ['شات مع أليا', '🦋'], bard: ['اسأل Bard', '🎭'], blackbox: ['كود بالذكاء الاصطناعي', '💻'], bocchi: ['شات مع بوتشي', '🎸'],
    chatgpt: ['اسأل ChatGPT', '🤖'], gpt: ['اسأل ChatGPT', '🤖'], ai: ['اسأل الذكاء الاصطناعي', '🧠'], clara: ['شات مع كلارا', '🎀'],
    claude: ['اسأل Claude', '☁️'], deepseek: ['اسأل DeepSeek', '🐋'], dolphin: ['اسأل Dolphin', '🐬'], editimage: ['تعديل صور بالذكاء', '🖼️'],
    epsilon: ['اسأل Epsilon', '🔬'], feelbetter: ['كلام يطمنك', '💗'], felo: ['بحث Felo', '🔭'], flux: ['توليد صورة Flux', '⚡'],
    furina: ['شات مع فورينا', '💧'], gemini: ['اسأل Gemini', '♊'], gita: ['شات مع جيتا', '🎻'], gptprompt: ['برومبتات جاهزة', '📜'],
    hoshino: ['شات مع هوشينو', '⭐'], hutao: ['شات مع هوتاو', '👻'], imgprompt: ['برومبت للصور', '🖌️'], jeeves: ['مساعد جيفز', '🎩'],
    kita: ['شات مع كيتا', '☀️'], mahiru: ['شات مع ماهيرو', '🌙'], makima: ['شات مع ماكيما', '⛓️'], meguminai: ['شات مع ميجومي', '🐱'],
    mikasa: ['شات مع ميكاسا', '⚔️'], mikuai: ['شات مع ميكو', '🎤'], nijika: ['شات مع نيجيكا', '🥁'], oguri: ['شات مع أوجوري', '🏇'],
    perplexity: ['بحث Perplexity', '🔎'], powerbrain: ['ذكاء PowerBrain', '💪'], publicai: ['ذكاء مجاني', '🆓'], quillbot: ['إعادة صياغة نص', '🪶'],
    ryo: ['شات مع ريو', '🐉'], text2img: ['توليد صورة من نص', '🏙️'], waguri: ['شات مع واجوري', '🌷'], amsend: ['إرسال إيميل', '📧'],
    amverify: ['تأكيد إيميل', '✉️'], breach: ['فحص تسريب إيميل', '🕵️'], bypass: ['تخطي الروابط المختصرة', '🚪'], catbox: ['رفع ملف Catbox', '📤'],
    ccgen: ['توليد بطاقات تجريبية', '💳'], cekidgc: ['معرفة ID الجروب', '🆔'], cekml: ['فحص حساب موبايل ليجندز', '🎮'], cekrek: ['فحص حساب بنكي', '🏦'],
    cekresi: ['تتبع شحنة', '📦'], checkhost: ['فحص موقع من سيرفرات', '🖥️'], copynum: ['نسخ رقم', '📋'], ekspedisilist: ['قائمة شركات الشحن', '🚚'],
    encode: ['تشفير نص', '🔐'], ghstalk: ['معلومات حساب جيتهاب', '🐙'], ghuser: ['بحث مستخدم جيتهاب', '👤'], gsmarena: ['مواصفات موبايل', '📱'],
    hash: ['هاش لنص', '🔏'], hd2: ['تحسين جودة صورة', '✨'], hdvideo: ['تحسين جودة فيديو', '🎞️'], imagetoasci: ['صورة لأسكي', '🔡'],
    ip: ['معرفة عنوان IP', '🌐'], iqcv2: ['كارت معلومات', '🎴'], jadwaltv: ['جدول التلفزيون', '📺'], jarak: ['مسافة بين مدينتين', '🗺️'],
    morse: ['شفرة مورس', '📟'], nik: ['فحص رقم هوية', '🪪'], npmshield: ['فحص حزمة npm', '🧪'], nsfwcheck: ['فحص محتوى', '🔞'],
    numbgen: ['توليد أرقام', '🎰'], ocr: ['استخراج نص من صورة', '📄'], pastebin: ['قراءة باست بين', '📑'], potolive: ['صورة لايف', '🌇'],
    promptcode: ['كود من وصف', '⌨️'], pymodules: ['مكتبات بايثون', '🐍'], randomname: ['اسم عشوائي', '🎲'], rcweb: ['قراءة كود موقع', '🧾'],
    readmore: ['نص طويل منسق', '📏'], readqr: ['قراءة QR', '🔲'], removebg: ['إزالة خلفية', '🪄'], rvo: ['قراءة رسالة العرض مرة واحدة', '👁️'],
    searchgist: ['بحث في Gist', '🔎'], sfl: ['مشاركة ملف', '📎'], shareteks: ['مشاركة نص', '📨'], speedtest: ['قياس سرعة النت', '🚀'],
    ssweb: ['سكرين شوت لموقع', '📸'], tempmail: ['إيميل مؤقت', '⏳'], toesm: ['حروف صغيرة', '🔠'], toptv: ['أعلى القنوات', '🏆'],
    tourl: ['ارفع ملف وخد رابط', '🧷'], trackip: ['تتبع IP', '📍'], translate: ['ترجمة نص', '🌍'], tthashtag: ['هاشتاجات تيك توك', '#️⃣'],
    uguu: ['رفع ملف Uguu', '📂'], upload: ['رفع ملف', '⬆️'], upvidey: ['رفع فيديو', '🎬'], vgist: ['عرض Gist', '📃'],
    vocalremover: ['فصل الصوت عن الموسيقى', '🎤'], webtozip: ['موقع كملف مضغوط', '🗜️'], shortlink: ['اختصار رابط', '✂️'], ayatkursi: ['آية الكرسي', '🤲'],
    kisahnabi: ['قصة نبي', '📖'], ayah: ['آية من القرآن', '📖'], quran: ['القرآن الكريم', '🕋'], hadits: ['حديث شريف', '📿']
}

const INPUT_MARK = {
    // الإدارة
    'كتم': '@', 'فك_الكتم': '@', 'بلوك': '@', 'فك_البلوك': '@', 'تعطيل_امر': '📝', 'تفعيل_امر': '📝',
    // الجروب
    'طرد': '@', 'ترقية': '@', 'تنزيل': '@', 'اسم_الجروب': '📝', 'صورة_الجروب': '📷',
    'ثبت': '↩️', 'فك_ثبت': '↩️', 'منشن_للكل': '💬', 'منشن_خفي': '💬', 'منشن_الادمن': '💬', 'ترحيب': '✅/❌', 'قوانين': '📝',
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
    ayah: '🔢', hadits: '📝',
    tt: '🔗', tt2: '🔗', ttimg: '🔗', tiktokmusic: '📝', instagram3: '🔗', capcut: '🔗', pindl: '🔗', pindl2: '🔗',
    applemusic: '📝', spotify: '📝', soundcloud: '📝', play2: '📝', playvid: '📝', ytmp3v3: '🔗', ytmp4v3: '🔗',
    mangkane: '🔢', music: '🔢', sad: '🔢', sound: '🔢', bass: '↩️', tomp3: '↩️', tovn: '↩️', zetavoice: '↩️', ara: '📝',
    chatgpt: '📝', claude: '📝', epsilon: '📝', felo: '📝', gita: '📝', jeeves: '📝', makima: '📝', meguminai: '📝',
    mikuai: '📝', perplexity: '📝', powerbrain: '📝', publicai: '📝', quillbot: '📝', editimage: '↩️', text2img: '📝',
    flux: '📝', imgprompt: '↩️', kisahnabi: '📝',
    catbox: '↩️', ocr: '↩️', removebg: '↩️', readqr: '↩️', ssweb: '🔗', hd2: '↩️', hdvideo: '↩️',
    vocalremover: '↩️', upload: '↩️', ghstalk: '📝', ghuser: '📝', cekresi: '📝', cekml: '📝', checkhost: '🔗',
    encode: '📝', jarak: '📝', morse: '📝', readmore: '📝', rvo: '↩️', searchgist: '📝', vgist: '🔗',
    'تحميل': '🔗', 'بين': '📝', 'تخيل': '📝', 'عدل_صورة': '📝', 'جودة': '↩️', 'تحسين': '↩️', 'وضح': '↩️', 'ستايلات': '↩️', 'فلاتر': '↩️', 'اشقر': '↩️', 'امسح_الخلفية': '↩️', 'اقرا_الصورة': '↩️',
    webtozip: '🔗', pastebin: '🔗', rcweb: '🔗', sfl: '🔗', audiosticker: '↩️', saudio: '↩️', ستيكر_صوت: '🔗', ستيكر_صامت: '🔗'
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
// أسماء عربية بسيطة للصوتيات (بتتحول لأوامرها الإنجليزي في handler.js)
const AR_AUDIO_ROWS = [
    ['💿', 'شغل', 'شغّل أغنية (اسمها أو لينك)'], ['🎼', 'اغنية', 'ابحث عن أغنية وشغلها'], ['👂', 'سمعني', 'سمّعني أغنية'],
    ['📻', 'يوتيوب_صوت', 'صوت mp3 من يوتيوب'], ['📹', 'يوتيوب_فيديو', 'فيديو من يوتيوب'],
    ['🎚️', 'صوت', 'mp3 من أي لينك أو فيديو'], ['🥁', 'لصوت', 'فيديو لـ mp3 (رد عليه)'], ['🎙️', 'فويس', 'صوت لرسالة صوتية (رد)'],
    ['🎸', 'باص', 'تضخيم الباس (رد على صوت)'], ['⏩', 'سريع', 'تسريع الصوت (رد)'], ['⏪', 'بطيء', 'تبطيء الصوت (رد)'],
    ['🤖', 'روبوت', 'صوت روبوت (رد)'], ['🌙', 'ناي', 'تأثير نايتكور (رد)'], ['🎻', 'عميق', 'صوت عميق (رد)'],
    ['🔁', 'عكس', 'عكس الصوت (رد)'], ['🗣️', 'انطق', 'حوّل نص لصوت']
]
function groupSounds(rows) {
    let byTag = t => rows.filter(r => r[4] === t).map(r => r.slice(0, 4))
    let alias = AR_AUDIO_ROWS.map(r => [r[0], r[1], r[2], inferMark(r[1], r[1])])
    return [...chunk5(byTag('sound')), ...chunk5(byTag('voice')), ...chunk5(byTag('audio')), ...chunk5(alias)]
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
        let info = AR_INFO[cmdName]
        let rowEmoji = info ? info[1] : palette[rows.length % palette.length]
        let rowDesc = info ? info[0] : fallbackDesc
        let row = [rowEmoji, cmdName, rowDesc, mark, matchedTag]
        if (key === 'downloads' && cmdName === 'تحميل') rows.unshift(row)
        else if (rows.length < 30) rows.push(row)
    }
    let groups
    if (key === 'downloads') groups = groupDownloads(rows)
    else if (key === 'sounds') groups = groupSounds(rows)
    else groups = chunk5(rows)
    return { groups, total }
}

// Order = his grouping: [ادارة، جروب، القاب، ردود] [ستيكرات، تحميلات، صوتيات، حيوانات، انمي] [ذكاء، ادوات، اسلامي، بروفايل، بوت]
const ORDER = ['idara', 'group', 'laqab', 'radd', 'stickers', 'images', 'downloads', 'sounds', 'animals', 'anime', 'ai', 'tools', 'islamic', 'profile', 'bot']
const GROUP_SIZES = [4, 6, 5]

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

    if (/^ق[0-9٠-٩]{1,2}$/.test(command)) {
        let n = parseInt(enNum(command.slice(1)))
        let s = sections[n - 1]
        if (!s) return m.reply('❌ مفيش قسم بالرقم ده. الأقسام من .ق١ لـ .ق' + arNum(sections.length))
        let groups = s.groups
        if (s.total > s.count) groups = groups.concat([[['🔹', 'menu', 'وفيه ' + arNum(s.total - s.count) + ' أمر تاني في']]])
        return m.reply(block(s.title, s.emoji, groups, s.sym, s.palette))
    }

    // main card: first border 👑, last ⚜️, middle distinct: 🛡️ group 1, 🎨 group 2, 🛠️ group 3
    let cardBorders = ['👑', '🛡️', '🎨', '🛠️', '⚜️']
    let out = border(cardBorders[0]) + '\n' +
        '*❮👋↜اهـلا┇ @' + m.sender.split('@')[0] + ' ❯*\n' +
        '*❮🔢↜الـنـسـخـه┇١.٠ ❯*\n' +
        '*❮🤴↜الـمـطـور┇Eslam Al-Huwaiti ᯓ★ ❯*\n'
    let idx = 0
    GROUP_SIZES.forEach((size, gi) => {
        out += border(cardBorders[gi + 1]) + '\n'
        out += sections.slice(idx, idx + size).map((s, i) => '*❮' + s.emoji + '↜' + s.title + '┇ .ق' + arNum(idx + i + 1) + ' ❯*').join('\n')
        out += '\n'
        idx += size
    })
    out += border(cardBorders[4]) + '\n' + FOOTER_CARD
    m.reply(out, null, { mentions: [m.sender] })
}

handler.help = ['الاوامر']
handler.tags = ['arabic-main']
handler.command = ['الاوامر', 'اوامر', 'الأوامر', 'قائمة', 'القائمة', 'قايمة', 'القايمة', 'منيو', 'menu', /^ق[0-9٠-٩]{1,2}$/]

export default handler
