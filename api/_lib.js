import { createHash, timingSafeEqual } from 'node:crypto'

export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

const hash = (s) => createHash('sha256').update(s).digest()

// null = boleh lanjut, selain itu Response error
export async function cekAdmin(request) {
  const pass = process.env.ADMIN_PASSWORD
  if (!pass) return json({ error: 'ADMIN_PASSWORD belum diisi di Vercel.' }, 500)
  const kirim = (request.headers.get('authorization') || '').replace(/^Bearer /, '')
  let asli = ''
  try { asli = decodeURIComponent(kirim) } catch {}
  if (timingSafeEqual(hash(asli), hash(pass))) return null
  await new Promise((r) => setTimeout(r, 1000)) // perlambat tebak-tebakan
  return json({ error: 'Password salah.' }, 401)
}
