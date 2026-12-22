import { get, put } from '@vercel/blob'
import { randomUUID, createHash } from 'node:crypto'
import { cekAdmin, json } from './_lib.js'

const DATA = 'payment-review/orders.json'
const token = () => process.env.PAYMENT_BLOB_READ_WRITE_TOKEN
const readOrders = async () => {
  if (!token()) throw new Error('Private payment Blob belum disambungkan.')
  const result = await get(DATA, { access: 'private', token: token() })
  return result ? await new Response(result.stream).json() : []
}
const writeOrders = async (orders) => put(DATA, JSON.stringify(orders), {
  access: 'private', token: token(), allowOverwrite: true,
  contentType: 'application/json', cacheControlMaxAge: 0,
})
const makeCode = () => 'MG-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()
const fingerprint = (value) => createHash('sha256').update(String(value || '')).digest('hex')
const clientIp = (request) => {
  // Vercel supplies x-forwarded-for; only the first address is used.
  const forwarded = request.headers.get('x-forwarded-for') || ''
  return forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown'
}

export async function GET(request) {
  const auth = (request.headers.get('authorization') || '').startsWith('Bearer ')
  if (auth) {
    const denied = await cekAdmin(request)
    if (denied) return denied
    try {
      const orders = await readOrders()
      return json({ orders: orders.map(({ receiptPath, ipHash, deviceHash, ...o }) => o) })
    } catch (e) { console.error(e); return json({ error: e.message || 'Gagal membaca pesanan.' }, 503) }
  }
  const code = new URL(request.url).searchParams.get('code')?.trim().toUpperCase()
  if (!code || !/^MG-[A-F0-9]{16}$/.test(code)) return json({ error: 'Masukkan kode pesanan yang valid.' }, 400)
  try {
    const orders = await readOrders()
    const order = orders.find((o) => o.code === code)
    if (!order) return json({ error: 'Kode pesanan tidak ditemukan.' }, 404)
    return json({ code: order.code, product: order.product, status: order.status,
      downloadLink: order.status === 'approved' ? order.downloadLink : '',
      rejectReason: order.status === 'rejected' ? order.rejectReason : '' })
  } catch (e) { console.error(e); return json({ error: e.message || 'Status belum bisa diperiksa.' }, 503) }
}

export async function POST(request) {
  try {
    if (!token()) return json({ error: 'Konfirmasi belum aktif. Admin perlu menyambungkan private payment storage.' }, 503)
    const form = await request.formData()
    const deviceId = String(request.headers.get('x-purchase-device') || '').trim()
    if (!/^[a-f0-9-]{20,80}$/i.test(deviceId)) return json({ error: 'Identitas perangkat tidak valid. Muat ulang halaman lalu coba lagi.' }, 400)
    const ipHash = fingerprint(clientIp(request))
    const deviceHash = fingerprint(deviceId)
    const orders = await readOrders()
    const sameDevice = orders.find((o) => o.deviceHash === deviceHash)
    if (sameDevice) return json({ error: `Konfirmasi dari perangkat ini sudah pernah dikirim (${sameDevice.code}). Gunakan nomor antrean tersebut untuk cek status.`, code: sameDevice.code, status: sameDevice.status, product: sameDevice.product, downloadLink: sameDevice.status === 'approved' ? sameDevice.downloadLink : '', rejectReason: sameDevice.status === 'rejected' ? sameDevice.rejectReason : '' }, 409)
    const sameIp = orders.find((o) => o.ipHash === ipHash)
    if (sameIp) return json({ error: 'Jaringan/IP ini sudah pernah mengirim konfirmasi. Untuk menjaga privasi, masukkan nomor antrean yang sudah diberikan sebelumnya atau hubungi admin.' }, 409)
    if (String(form.get('website') || '').trim()) return json({ error: 'Permintaan tidak valid.' }, 400)
    const name = String(form.get('name') || '').trim().slice(0, 70)
    const tiktok = String(form.get('tiktok') || '').trim().slice(0, 50)
    const product = String(form.get('product') || '').trim().slice(0, 100)
    const amount = Number(form.get('amount'))
    const saweriaRef = String(form.get('saweriaRef') || '').trim().slice(0, 100)
    const receipt = form.get('receipt')
    if (!name || !product || !Number.isSafeInteger(amount) || amount < 1) return json({ error: 'Lengkapi nama, produk, dan nominal pembayaran.' }, 400)
    if (!receipt || typeof receipt.arrayBuffer !== 'function') return json({ error: 'Screenshot bukti pembayaran wajib diunggah.' }, 400)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(receipt.type)) return json({ error: 'Format bukti harus JPG, PNG, atau WEBP.' }, 415)
    if (receipt.size > 3 * 1024 * 1024) return json({ error: 'Ukuran screenshot maksimal 3 MB.' }, 413)
    const ext = receipt.type === 'image/png' ? 'png' : receipt.type === 'image/webp' ? 'webp' : 'jpg'
    const id = randomUUID()
    const uploaded = await put(`payment-review/receipts/${id}.${ext}`, Buffer.from(await receipt.arrayBuffer()), {
      access: 'private', token: token(), addRandomSuffix: false,
      contentType: receipt.type, cacheControlMaxAge: 0,
    })
    const order = { id, code: makeCode(), name, tiktok, product, amount, saweriaRef, ipHash, deviceHash,
      receiptPath: uploaded.pathname, status: 'pending', downloadLink: '', rejectReason: '',
      createdAt: new Date().toISOString() }
    orders.unshift(order)
    await writeOrders(orders)
    return json({ ok: true, code: order.code, status: order.status }, 201)
  } catch (e) { console.error(e); return json({ error: e.message || 'Gagal mengirim konfirmasi.' }, 503) }
}

export async function PUT(request) {
  const denied = await cekAdmin(request)
  if (denied) return denied
  let input
  try { input = await request.json() } catch { return json({ error: 'Data tidak valid.' }, 400) }
  if (!input?.id || !['approved', 'rejected', 'archived'].includes(input.status)) return json({ error: 'Perubahan pesanan tidak valid.' }, 400)
  if (input.status === 'approved' && !/^https?:\/\//i.test(String(input.downloadLink || ''))) return json({ error: 'Masukkan link download HTTPS/HTTP yang valid sebelum approve.' }, 400)
  try {
    const orders = await readOrders()
    const index = orders.findIndex((o) => o.id === input.id)
    if (index < 0) return json({ error: 'Pesanan tidak ditemukan.' }, 404)
    const current = orders[index]
    if (current.status !== 'pending' && input.status !== 'archived') return json({ error: 'Pesanan ini sudah diputuskan. Approval hanya boleh sekali.' }, 409)
    if (current.status === 'archived' && input.status !== 'archived') return json({ error: 'Pesanan sudah diarsipkan.' }, 409)
    orders[index] = { ...current, status: input.status,
      downloadLink: input.status === 'approved' ? String(input.downloadLink).trim().slice(0, 2000) : current.downloadLink || '',
      rejectReason: String(input.rejectReason || '').trim().slice(0, 250),
      reviewedAt: new Date().toISOString() }
    await writeOrders(orders)
    return json({ ok: true })
  } catch (e) { console.error(e); return json({ error: e.message || 'Gagal menyimpan keputusan.' }, 503) }
}
