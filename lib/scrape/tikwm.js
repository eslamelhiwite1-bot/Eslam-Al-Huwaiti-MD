import axios from 'axios'

const headers = {
  'user-agent': 'Mozilla/5.0'
}

async function resolveUrl(url) {
  try {
    let res = await axios.head(url, {
      maxRedirects: 5,
      headers
    })

    return res.request?.res?.responseUrl || url

  } catch {
    return url
  }
}

export async function tiktokSearch(query) {
  try {
    const { data } = await axios.get(
      'https://www.tikwm.com/api/feed/search',
      {
        params: {
          keywords: query,
          count: 10,
          cursor: 0
        },
        headers
      }
    )

    let vids = data?.data?.videos

    if (!Array.isArray(vids) || !vids.length) {
      return []
    }

    return vids.map(v => ({
      title: v.title || 'TikTok Video',
      author: v.author?.nickname || 'Unknown',
      url: `https://www.tiktok.com/@${v.author?.unique_id}/video/${v.video_id}`
    }))

  } catch (e) {
    console.log('TikTok Search Error:', e)
    return []
  }
}

export async function tiktokScrape(url) {
  try {
    url = await resolveUrl(url)

    const { data } = await axios.get(
      'https://www.tikwm.com/api/',
      {
        params: {
          url,
          hd: 1
        },
        headers
      }
    )

    let r = data?.data

    if (!r) return null

    let video =
      r.hdplay ||
      r.play ||
      r.wmplay

    let images = Array.isArray(r.images)
      ? r.images
      : []

    let audio =
      r.music ||
      r.music_info?.play ||
      r.music_info?.url ||
      r.music_info?.play_url

    return {
      type: images.length ? 'image' : 'video',
      video,
      audio,
      images,
      title: r.title || 'TikTok Video',
      author: r.author?.nickname || 'Unknown'
    }

  } catch (e) {
    console.log('TikTok Scrape Error:', e)
    return null
  }
}
// نتيجة بنفس شكل tikdown عشان تتبدل بسهولة. بتجرب tikwm الأول وبعدين tikdown
export async function tiktokResolve(url) {
  let lastErr
  for (let i = 0; i < 3; i++) {
    try {
      const { data } = await axios.get('https://www.tikwm.com/api/', {
        params: { url, hd: 1 },
        headers,
        timeout: 45000,
        maxRedirects: 5
      })
      const r = data?.data
      if (r && (r.hdplay || r.play || r.wmplay || (r.images && r.images.length))) {
        const images = Array.isArray(r.images) ? r.images : []
        const videoUrl = r.hdplay || r.play || r.wmplay || null
        return {
          type: images.length ? 'image' : 'video',
          title: r.title || '-',
          author: r.author?.unique_id || r.author?.nickname || '-',
          images,
          videoUrl,
          video: { default: videoUrl },
          audio: r.music || r.music_info?.play || null
        }
      }
      lastErr = new Error(data?.msg || 'tikwm: no data')
    } catch (e) { lastErr = e }
    await new Promise(r => setTimeout(r, 1500))
  }
  try {
    const { tikdown } = await import('./tikdown.js')
    return await tikdown(url)
  } catch (e) {
    throw new Error(`تيك توك: كل المصادر فشلت (${lastErr?.message || '-'} / ${e?.message || '-'})`)
  }
}
