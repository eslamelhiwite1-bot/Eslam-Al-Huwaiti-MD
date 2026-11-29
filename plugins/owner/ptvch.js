import {
    prepareWAMessageMedia,
    generateMessageIDV2,
    proto,
    downloadContentFromMessage
} from 'baileys'

let handler = async (m, { conn, usedPrefix, command }) => {
    const quoted = m.quoted

    if (!quoted) {
        return m.reply(
            `رد على الفيديو اللي عايز تبعته كـPTV للقناة!\n\nمثال:\n${usedPrefix + command}`
        )
    }

    const mime = quoted.mimetype || ''

    if (!mime.startsWith('video/')) {
        return m.reply(
            '❗ الصيغة مش مدعومة!\n' +
            'أقدر بس أحول الفيديو لـPTV (فيديو دايري).'
        )
    }

    const channelId = global.chId

    await m.reply('برفع الـPTV على القناة...')
    await m.react('🕒')

    try {
        const msgType = quoted.mtype?.replace('Message', '') || mime.split('/')[0]

        const stream = await downloadContentFromMessage(
            quoted.msg || quoted,
            msgType
        )

        const chunks = []

        for await (const chunk of stream) {
            chunks.push(chunk)
        }

        const buffer = Buffer.concat(chunks)

        const mediaObj = {
            video: buffer,
            ptv: true,
            mimetype: mime
        }

        const msg = await prepareWAMessageMedia(
            mediaObj,
            {
                upload: conn.waUploadToServer,
                jid: channelId
            }
        )

        const node = {
            tag: 'message',
            attrs: {
                to: channelId,
                id: generateMessageIDV2(),
                type: 'media'
            },
            content: [
                {
                    tag: 'plaintext',
                    attrs: {
                        mediatype: 'ptv'
                    },
                    content: await proto.Message.encode(msg).finish()
                }
            ]
        }

        await conn.query(node)

        await m.reply('تم إرسال الـPTV للقناة!')
        await m.react('✅')

    } catch (e) {
        console.error('[ptvch]', e)
        await m.react('❌')
        await m.reply(`❌ فشل رفع الـPTV: ${e.message}`)
    }
}

handler.command = /^ptvch$/i
handler.help = ['ptvch']
handler.tags = ['owner']
handler.rowner = true

export default handler