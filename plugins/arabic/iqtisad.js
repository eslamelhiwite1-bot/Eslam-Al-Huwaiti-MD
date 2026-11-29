// قسم النقاط: يومي، محفظة، ايداع، سحب، تحويل، قمار، سلوت، سرقة، المتصدرين
// Simple points economy on the framework's existing user.money / user.bank fields.

const DAILY_MS = 24 * 60 * 60 * 1000
const ROB_COOLDOWN_MS = 10 * 60 * 1000

function parseAmount(text, max) {
    let t = (text || '').trim().toLowerCase()
    if (t === 'الكل' || t === 'كل') return max
    let n = parseInt(t.replace(/[^0-9]/g, ''))
    return isNaN(n) ? NaN : n
}

function fmt(n) {
    return n.toLocaleString('en-US')
}

function timeLeft(ms) {
    let h = Math.floor(ms / 3600000)
    let min = Math.floor((ms % 3600000) / 60000)
    return (h ? h + ' ساعة و ' : '') + min + ' دقيقة'
}

let handler = async (m, { conn, text, command, args }) => {
    let user = global.db.data.users[m.sender]
    if (!user) return m.reply('❌ حصل خطأ، جرب تاني.')
    user.money = user.money || 0
    user.bank = user.bank || 0

    if (command === 'يومي') {
        let now = Date.now()
        if (user.arDaily && now - user.arDaily < DAILY_MS)
            return m.reply('⏳ خدت جايزتك اليوم.\nاستنى ' + timeLeft(DAILY_MS - (now - user.arDaily)) + ' وارجع.')
        let reward = 500 + Math.floor(Math.random() * 501) // 500 - 1000
        user.arDaily = now
        user.money += reward
        return m.reply('🎁 *الجايزة اليومية*\n\nخدت: *' + fmt(reward) + '* نقطة\nرصيدك دلوقتي: *' + fmt(user.money) + '* 💰')
    }

    if (command === 'محفظة') {
        let target = m.mentionedJid?.[0] || m.sender
        let u = global.db.data.users[target]
        if (!u) return m.reply('❌ الشخص ده لسه مكلمش البوت أبداً.')
        let total = (u.money || 0) + (u.bank || 0)
        return m.reply('👛 *محفظة* @' + target.split('@')[0] + '\n\n💵 الكاش: ' + fmt(u.money || 0) + '\n🏦 البنك: ' + fmt(u.bank || 0) + '\n💰 الإجمالي: ' + fmt(total), null, { mentions: [target] })
    }

    if (command === 'ايداع') {
        let amount = parseAmount(text, user.money)
        if (isNaN(amount) || amount <= 0) return m.reply('⚠️ الصيغة: .ايداع المبلغ  أو  .ايداع الكل')
        if (amount > user.money) return m.reply('❌ معاكش المبلغ ده في الكاش. معاك: ' + fmt(user.money))
        user.money -= amount
        user.bank += amount
        return m.reply('🏦 تم إيداع *' + fmt(amount) + '* في البنك.\n💵 الكاش: ' + fmt(user.money) + ' | 🏦 البنك: ' + fmt(user.bank))
    }

    if (command === 'سحب') {
        let amount = parseAmount(text, user.bank)
        if (isNaN(amount) || amount <= 0) return m.reply('⚠️ الصيغة: .سحب المبلغ  أو  .سحب الكل')
        if (amount > user.bank) return m.reply('❌ مفيش المبلغ ده في البنك. عندك: ' + fmt(user.bank))
        user.bank -= amount
        user.money += amount
        return m.reply('💵 تم سحب *' + fmt(amount) + '* من البنك.\n💵 الكاش: ' + fmt(user.money) + ' | 🏦 البنك: ' + fmt(user.bank))
    }

    if (command === 'تحويل') {
        let target = m.mentionedJid?.[0]
        if (!target) return m.reply('⚠️ الصيغة: .تحويل @الشخص المبلغ')
        if (target === m.sender) return m.reply('😅 هتحول لنفسك؟')
        let tu = global.db.data.users[target]
        if (!tu) return m.reply('❌ الشخص ده لسه مكلمش البوت أبداً.')
        let amountText = (args || []).filter(a => !a.startsWith('@')).join(' ')
        let amount = parseAmount(amountText, user.money)
        if (isNaN(amount) || amount <= 0) return m.reply('⚠️ اكتب مبلغ صحيح. مثال: .تحويل @الشخص 500')
        if (amount < 100) return m.reply('❌ أقل تحويل 100 نقطة.')
        if (amount > user.money) return m.reply('❌ معاكش المبلغ ده في الكاش. معاك: ' + fmt(user.money))
        user.money -= amount
        tu.money = (tu.money || 0) + amount
        return m.reply('💸 تم تحويل *' + fmt(amount) + '* نقطة لـ @' + target.split('@')[0] + '\nرصيدك الكاش: ' + fmt(user.money), null, { mentions: [target] })
    }

    if (command === 'قمار') {
        let amount = parseAmount(text, user.money)
        if (isNaN(amount) || amount <= 0) return m.reply('⚠️ الصيغة: .قمار المبلغ  أو  .قمار الكل')
        if (amount > user.money) return m.reply('❌ معاكش المبلغ ده. معاك: ' + fmt(user.money))
        if (Math.random() < 0.45) {
            user.money += amount
            return m.reply('🎲 *كسبت!* 🎉\n\n+' + fmt(amount) + ' نقطة\nرصيدك: ' + fmt(user.money))
        }
        user.money -= amount
        return m.reply('🎲 *خسرت!* 💀\n\n-' + fmt(amount) + ' نقطة\nرصيدك: ' + fmt(user.money))
    }

    if (command === 'سلوت') {
        let amount = parseAmount(text, user.money)
        if (isNaN(amount) || amount <= 0) return m.reply('⚠️ الصيغة: .سلوت المبلغ  أو  .سلوت الكل')
        if (amount > user.money) return m.reply('❌ معاكش المبلغ ده. معاك: ' + fmt(user.money))
        let symbols = ['🍒', '🍋', '🍇', '⭐', '💎', '7️⃣']
        let a = symbols[Math.floor(Math.random() * symbols.length)]
        let b = symbols[Math.floor(Math.random() * symbols.length)]
        let c = symbols[Math.floor(Math.random() * symbols.length)]
        let board = '🎰 | ' + a + ' | ' + b + ' | ' + c + ' |'
        if (a === b && b === c) {
            let win = amount * 5
            user.money += win
            return m.reply(board + '\n\n🎉 *جاك بوت!* كسبت ' + fmt(win) + ' نقطة\nرصيدك: ' + fmt(user.money))
        }
        if (a === b || b === c || a === c) {
            user.money += amount
            return m.reply(board + '\n\n✨ اتنين زي بعض! كسبت ' + fmt(amount) + ' نقطة\nرصيدك: ' + fmt(user.money))
        }
        user.money -= amount
        return m.reply(board + '\n\n💀 خسرت ' + fmt(amount) + ' نقطة\nرصيدك: ' + fmt(user.money))
    }

    if (command === 'سرقة') {
        if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')
        let target = m.mentionedJid?.[0]
        if (!target) return m.reply('⚠️ اعمل منشن للي عايز تسرقه: .سرقة @الشخص')
        if (target === m.sender) return m.reply('😅 هتسرق نفسك؟')
        let tu = global.db.data.users[target]
        if (!tu) return m.reply('❌ الشخص ده لسه مكلمش البوت أبداً.')
        let now = Date.now()
        if (user.arRob && now - user.arRob < ROB_COOLDOWN_MS)
            return m.reply('⏳ الشرطة لسه وريب منك 😅 استنى ' + timeLeft(ROB_COOLDOWN_MS - (now - user.arRob)))
        user.arRob = now
        tu.money = tu.money || 0
        if (tu.money < 100) return m.reply('❌ الشخص ده فقير، معاهوش ولا 100 نقطة في الكاش. سيبه في حاله 😂')
        if (Math.random() < 0.4) {
            let steal = Math.max(1, Math.floor(tu.money * (0.05 + Math.random() * 0.2)))
            tu.money -= steal
            user.money += steal
            return m.reply('🥷 *سرقة ناجحة!*\n\nسرقت ' + fmt(steal) + ' نقطة من @' + target.split('@')[0] + '\nرصيدك: ' + fmt(user.money), null, { mentions: [target] })
        }
        let fine = Math.max(1, Math.floor(user.money * 0.05))
        user.money -= fine
        tu.money += fine
        return m.reply('🚔 *اتمسكت!*\n\nالشرطة غرمتك ' + fmt(fine) + ' نقطة وراحت لـ @' + target.split('@')[0] + '\nرصيدك: ' + fmt(user.money), null, { mentions: [target] })
    }

    if (command === 'المتصدرين') {
        let entries = Object.entries(global.db.data.users)
            .map(([jid, u]) => ({ jid, total: (u.money || 0) + (u.bank || 0) }))
            .filter(e => e.total > 0)
            .sort((x, y) => y.total - x.total)
            .slice(0, 10)
        if (!entries.length) return m.reply('💰 لسه محدش جمع نقاط.\nابدأ بـ .يومي')
        let mentions = []
        let medals = ['🥇', '🥈', '🥉']
        let lines = entries.map((e, i) => {
            mentions.push(e.jid)
            return (medals[i] || (i + 1) + '.') + ' @' + e.jid.split('@')[0] + ' ┇ ' + fmt(e.total)
        })
        return m.reply('🏆 *أغنى 10 في البوت:*\n\n' + lines.join('\n'), null, { mentions })
    }
}

handler.help = ['يومي', 'محفظة', 'ايداع', 'سحب', 'تحويل', 'قمار', 'سلوت', 'سرقة', 'المتصدرين']
handler.tags = ['arabic-eco']
handler.command = ['يومي', 'محفظة', 'ايداع', 'سحب', 'تحويل', 'قمار', 'سلوت', 'سرقة', 'المتصدرين']

export default handler
