/**
 ╔══════════════════════
      ⧉  [vocalremover] — [tools]
╚══════════════════════

  ✺ Type     : Plugin ESM
  ✺ Source   : https://whatsapp.com/channel/0029VbAXhS26WaKugBLx4E05
  ✺ Creator  : SXZnightmare
  ✺ Scrape      : 
  [ https://gist.github.com/ZenzzXD/03952e25468745c7a5c1c2e094e689ef ]
  [ https://whatsapp.com/channel/0029Vap84RE8KMqfYnd0V41A/3333 ]
  ✺ Scrape Maker : [ Zenz ]
  ✺ Note    : pada beberapa kasus, sisa vocal atau instrumen masih bisa terdengar dan hal tersebut merupakan batasan wajar AI, jadi gausah heran kalo ga rapih rapih amat
*/

import fs from "fs";
import path from "path";
import os from "os";

let handler = async (m, { conn, usedPrefix, command }) => {
    let tempFile;
    try {
        if (!m.quoted || !/audio/.test(m.quoted.mimetype || "")) {
            return m.reply(`*مثال: رد على أوديو واكتب ${usedPrefix + command}*`);
        }

        await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });

        const buffer = await m.quoted.download();
        if (!buffer) throw new Error("Gagal mengunduh audio");

        const tmpDir = os.tmpdir();
        tempFile = path.join(tmpDir, `${Date.now()}.mp3`);
        fs.writeFileSync(tempFile, buffer);

        const form = new FormData();
        form.append("fileName", new Blob([fs.readFileSync(tempFile)]), "audio.mp3");

        const upload = await fetch("https://aivocalremover.com/api/v2/FileUpload", {
            method: "POST",
            headers: {
                "User-Agent": "Mozilla/5.0 (Linux; Android 10)"
            },
            body: form
        }).then(r => r.json());

        if (!upload?.file_name) throw new Error("❌ رفع الأوديو فشل");

        const body = new URLSearchParams({
            file_name: upload.file_name,
            action: "watermark_video",
            key: "X9QXlU9PaCqGWpnP1Q4IzgXoKinMsKvMuMn3RYXnKHFqju8VfScRmLnIGQsJBnbZFdcKyzeCDOcnJ3StBmtT9nDEXJn",
            web: "web"
        });

        const process = await fetch("https://aivocalremover.com/api/v2/ProcessFile", {
            method: "POST",
            headers: {
                "User-Agent": "Mozilla/5.0 (Linux; Android 10)",
                "Content-Type": "application/x-www-form-urlencoded",
                origin: "https://aivocalremover.com",
                referer: "https://aivocalremover.com/"
            },
            body
        }).then(r => r.json());

        if (!process?.instrumental_path || !process?.vocal_path) {
            throw new Error("❌ فصل الأوديو فشل");
        }

        await conn.sendMessage(
            m.chat,
            {
                audio: { url: process.instrumental_path },
                mimetype: "audio/mpeg",
                ptt: false
            },
            { quoted: m }
        );

        await conn.sendMessage(
            m.chat,
            {
                audio: { url: process.vocal_path },
                mimetype: "audio/mpeg",
                ptt: false
            },
            { quoted: m }
        );

        await m.reply(`*✅ الأوديو اتفصل!* 🎶✨\n\n*• موسيقى*\n*• صوت*`);

    } catch (e) {
        await m.reply(`*❌ فشل تجهيز الأوديو* 🍂\n\n${e.message}`);
    } finally {
        if (tempFile && fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
        await conn.sendMessage(m.chat, { react: { text: "", key: m.key } });
    }
};

handler.help = ["vocalremover"];
handler.tags = ["tools"]; // atur aja sendiri, mau ai, audio, tools, sesuaikan path kalian
handler.command = /^(vocalremover|aivocal)$/i;
handler.limit = true;
handler.register = false; // true kan jika ada fitur register atau daftar di bot mu.

export default handler;