import { put } from '@vercel/blob'
import { cekAdmin, json } from './_lib.js'

export async function POST(request) {
  const tolak = await cekAdmin(request)
  if (tolak) return tolak
  const buf = Buffer.from(await request.arrayBuffer())
  if (buf.length > 4_000_000) return json({ error: 'Foto kegedean.' }, 413)
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return json({ error: 'Harus foto JPEG.' }, 415)
  try {
    const blob = await put('foto/gambar.jpg', buf, { access: 'public', addRandomSuffix: true, contentType: 'image/jpeg' })
    return json({ url: blob.url })
  } catch (e) {
    console.error(e)
    return json({ error: 'Upload gagal. Cek Blob store.' }, 503)
  }
}
