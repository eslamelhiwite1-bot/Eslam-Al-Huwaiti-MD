import axios from 'axios'

let handler = async (m, { text, usedPrefix, command }) => {
  const input = text?.trim()

  if (!input) {
    return m.reply(
      `أهلاً! حاسس إنك مش كويس أو عايز تفضفض؟\n\n` +
      `*مثال:* ${usedPrefix + command} أهلاً، النهارده تعبان ومضغوط جداً`
    )
  }

  await m.react('💚')

  try {
    const { data } = await axios.get(`${global.APIs.xrina}/ai/feelbetter`, {
      params: { text: input },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
      },
      timeout: 60000
    })

    if (!data?.status || !data?.data?.response) {
      throw new Error(data?.message || '❌ مفيش رد من FeelBetter AI.')
    }

    await m.reply(data.data.response)
    await m.react('✨')
  } catch (e) {
    console.error('[AI FeelBetter Error]:', e)
    await m.react('❌')
    throw e.response?.data?.message || e.message || 'حصل خطأ وانا بتكلم مع FeelBetter AI.'
  }
}

handler.help = ['feelbetter <فضفضة/رسالة>']
handler.tags = ['ai']
handler.command = /^(feelbetter|curhat|mentalhealth)$/i
handler.limit = true

export default handler
