// قسم الملاحظات: ملاحظة، الملاحظات، مسح_ملاحظة
// Per-user note lists stored per group.

let handler = async (m, { text, command }) => {
    if (!m.isGroup) return m.reply('❌ الأمر ده جوه الجروبات بس.')

    let chat = global.db.data.chats[m.chat]
    chat.arNotes = chat.arNotes || {}
    let notes = chat.arNotes[m.sender] = chat.arNotes[m.sender] || []

    if (command === 'ملاحظة') {
        let note = (text || '').trim()
        if (!note) return m.reply('⚠️ اكتب الملاحظة بعد الأمر.\nمثال: .ملاحظة اشتري كشري من عند حج رضوان')
        if (notes.length >= 20) return m.reply('❌ وصلت الحد الأقصى (20 ملاحظة). امسح ملاحظات قديمة الأول.')
        notes.push({ text: note, at: Date.now() })
        return m.reply('📝 تمام، سجلت الملاحظة رقم *' + notes.length + '*.')
    }

    if (command === 'الملاحظات') {
        if (!notes.length) return m.reply('📝 مفيش ملاحظات مسجلة باسمك.\nسجل واحدة: .ملاحظة النص')
        let lines = notes.map((n, i) => '❮📝↜ ' + (i + 1) + '. ' + n.text + ' ❯')
        return m.reply('📝 *ملاحظاتك:*\n\n' + lines.join('\n') + '\n\nلمسح ملاحظة: .مسح_ملاحظة الرقم')
    }

    if (command === 'مسح_ملاحظة') {
        let arg = (text || '').trim()
        if (!notes.length) return m.reply('ℹ️ مفيش ملاحظات تمسحها أصلاً.')
        if (arg === 'الكل' || arg === 'كل') {
            chat.arNotes[m.sender] = []
            return m.reply('✅ مسحت كل ملاحظاتك.')
        }
        let num = parseInt(arg)
        if (isNaN(num) || num < 1 || num > notes.length)
            return m.reply('⚠️ اكتب رقم الملاحظة من قائمة .الملاحظات، أو .مسح_ملاحظة الكل')
        let removed = notes.splice(num - 1, 1)[0]
        return m.reply('✅ تم مسح الملاحظة: "' + removed.text.slice(0, 40) + '"')
    }
}

handler.help = ['ملاحظة', 'الملاحظات', 'مسح_ملاحظة']
handler.tags = ['arabic-tools']
handler.command = ['ملاحظة', 'الملاحظات', 'مسح_ملاحظة']
handler.group = true

export default handler
