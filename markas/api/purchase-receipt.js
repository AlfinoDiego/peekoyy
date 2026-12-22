import { get } from '@vercel/blob'
import { cekAdmin, json } from './_lib.js'

export async function GET(request) {
  const denied = await cekAdmin(request)
  if (denied) return denied
  const token = process.env.PAYMENT_BLOB_READ_WRITE_TOKEN
  if (!token) return json({ error: 'Private payment storage belum disambungkan.' }, 503)
  const id = new URL(request.url).searchParams.get('id')
  if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return json({ error: 'ID bukti tidak valid.' }, 400)
  try {
    const data = await get('payment-review/orders.json', { access: 'private', token })
    const orders = data ? await new Response(data.stream).json() : []
    const order = orders.find((o) => o.id === id)
    if (!order?.receiptPath) return json({ error: 'Bukti pembayaran tidak ditemukan.' }, 404)
    const file = await get(order.receiptPath, { access: 'private', token })
    if (!file) return json({ error: 'File bukti tidak ditemukan.' }, 404)
    return new Response(file.stream, { headers: { 'Content-Type': file.blob.contentType || 'application/octet-stream', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } })
  } catch (e) { console.error(e); return json({ error: 'Tidak bisa membuka bukti pembayaran.' }, 503) }
}
