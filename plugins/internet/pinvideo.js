/**
 🍀 Plugins Pinterest Video
 
 * CR Ponta Sensei
 * CH https://whatsapp.com/channel/0029VagslooA89MdSX0d1X1z
 * WEB https://api.codeteam.web.id
 
**/

import fetch from 'node-fetch'
import { exec } from 'child_process'
import fs from 'fs'
import { promisify } from 'util'

const execAsync = promisify(exec)

let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) {
        return m.reply(`⚠️ *طريقة الاستخدام:*\n${usedPrefix + command} [كلمة]\n\n*أمثلة:*\n${usedPrefix + command} anime\n${usedPrefix + command} landscape video\n${usedPrefix + command} cooking tutorial`)
    }
    
    try {
        conn.sendMessage(m.chat, { react: { text: '🕑', key: m.key } });
        
        const query = `${text} video`
        const apiUrl = `https://api.codeteam.web.id/api/v1/pinterest-search?query=${encodeURIComponent(query)}`
        
        const response = await fetch(apiUrl)
        const result = await response.json()
        
        if (!result.status === 'success' || !result.data || result.data.length === 0) {
            return m.reply('❌ *مفيش فيديو!* جرب كلمة تانية.')
        }
        
        const videoItems = result.data.filter(item => 
            item.videoUrl && 
            item.videoUrl.includes('.m3u8') && 
            item.videoUrl !== 'مفيش'
        )
        
        if (videoItems.length === 0) {
            return m.reply('❌ *الفيديو مش موجود!* مفيش فيديو .m3u8 في نتايج البحث.')
        }
        
        const randomVideo = videoItems[Math.floor(Math.random() * videoItems.length)]
        
        const tempDir = './tmp'
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true })
        }
        
        const timestamp = Date.now()
        const outputPath = `${tempDir}/pinvid_${timestamp}.mp4`
        
        const m3u8Url = randomVideo.videoUrl
        
        try {
            const ffmpegCmd = `ffmpeg -y -loglevel error -i "${m3u8Url}" -c copy -bsf:a aac_adtstoasc "${outputPath}"`
            await execAsync(ffmpegCmd)
            
            if (!fs.existsSync(outputPath)) {
                throw new Error('فشل تنزيل الفيديو')
            }
            
            const caption = `📌 *فيديو بنترست*\n\n` +
                          `*العنوان:* ${randomVideo.title || 'مفيش عنوان'}\n` +
                          `*الناشر:* ${randomVideo.pinner || 'غير معروف'}\n` +
                          `*اسم المستخدم:* ${randomVideo.pinnerUsername || 'غير معروف'}\n` +
                          `*اللوحة:* ${randomVideo.boardName || 'غير معروف'}\n` +
                          `*ID:* ${randomVideo.id}\n\n` +
                          `_Query: ${text}_`
            
            await conn.sendMessage(m.chat, {
                video: fs.readFileSync(outputPath),
                caption: caption,
                fileName: `pinvid_${timestamp}.mp4`,
                mimetype: 'video/mp4'
            }, { quoted: m })
            
            fs.unlinkSync(outputPath)
            
        } catch (ffmpegError) {
            console.error('FFmpeg error:', ffmpegError)
            
            const fallbackCaption = `🎬 *تفاصيل الفيديو*\n\n` +
                                  `*العنوان:* ${randomVideo.title || 'مفيش عنوان'}\n` +
                                  `*الناشر:* ${randomVideo.pinner || 'غير معروف'}\n` +
                                  `*اسم المستخدم:* ${randomVideo.pinnerUsername || 'غير معروف'}\n` +
                                  `*اللوحة:* ${randomVideo.boardName || 'غير معروف'}\n` +
                                  `*رابط الفيديو:* ${m3u8Url}\n` +
                                  `*Image:* ${randomVideo.imageUrl}\n` +
                                  `*ID:* ${randomVideo.id}\n\n` +
                                  `_فشل تحويل الفيديو، دي التفاصيل_`
            
            conn.sendMessage(m.chat, { react: { text: '', key: m.key } });
            await conn.sendMessage(m.chat, {
                text: fallbackCaption
            }, { quoted: m })
            
        }
        
    } catch (error) {
        console.error('Error:', error)
        m.reply('❌ *حصل خطأ!* فشل معالجة الطلب. جرب تاني بعدين.')
    }
}

handler.help = ['pinterestvideo', 'pinvid']
handler.tags = ['internet']
handler.command = /^(pinterestvideo|pinvid)$/i
handler.limit = true
handler.register = true

export default handler