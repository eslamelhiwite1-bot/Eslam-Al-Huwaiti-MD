let handler = async (m) => {
  await m.reply(
    `❐═━━═╊⊰👑⊱╉═━━═❐
*❮🤖↜الاسـم┇ Eslam Al-Huwaiti MD ❯*
*❮📜↜الاوامـر┇ .الاوامر ❯*
❐═━━═╊⊰⚜️⊱╉═━━═❐

> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★
> 𝐁𝐲 ➤ 𝐄𝐬𝐥𝐚𝐦 𝐀𝐥-𝐇𝐮𝐰𝐚𝐢𝐭𝐢 ᯓ★`
  )
}

handler.help = ['sc', 'script']
handler.tags = ['info']
handler.command = /^(sc|script)$/i

export default handler
