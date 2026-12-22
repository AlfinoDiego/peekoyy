import { get, put } from '@vercel/blob'
import { cekAdmin, json } from './_lib.js'

const FILE = 'content.json'

export async function GET(request) {
  try {
    const hasil = await get(FILE, { access: 'public' })
    const content = hasil ? await new Response(hasil.stream).json() : null
    const auth = (request.headers.get('authorization') || '').startsWith('Bearer ')
    if (auth) {
      const tolak = await cekAdmin(request)
      if (tolak) return tolak
      return json({ content })
    }
    // Never expose buyer TikTok usernames to public visitors.
    const publik = content ? {
      ...content,
      premium: (content.premium || []).map(({ tiktok, ...buyer }) => buyer),
    } : null
    return json({ content: publik }, 200, { 'Cache-Control': 'public, max-age=0, s-maxage=30' })
  } catch (e) {
    console.error(e)
    return json({ error: 'Penyimpanan belum siap.' }, 503)
  }
}

export async function PUT(request) {
  const tolak = await cekAdmin(request)
  if (tolak) return tolak
  const teks = await request.text()
  if (teks.length > 300_000) return json({ error: 'Isinya kegedean.' }, 413)
  let data
  try { data = JSON.parse(teks) } catch { return json({ error: 'Data rusak.' }, 400) }
  if (!data || typeof data.nama !== 'string' || !Array.isArray(data.game) || !Array.isArray(data.galeri))
    return json({ error: 'Format data salah.' }, 400)
  try {
    await put(FILE, JSON.stringify(data), {
      access: 'public', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60,
    })
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'Gagal nyimpen. Cek Blob store sudah disambungkan.' }, 503)
  }
}
