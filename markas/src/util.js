export const safeUrl = (u) => {
  u = String(u || '').trim()
  if (!u) return ''
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u
  return /^https?:\/\//i.test(u) ? u : ''
}
export const warna = (i) => ({ background: `var(--${['yellow', 'pink', 'blue', 'green', 'orange'][i % 5]})` })

export const simpanLokal = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
export const bacaLokal = (k) => { try { return localStorage.getItem(k) } catch { return null } }

async function cek(res) {
  const d = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(d.error || `Server error (${res.status}). Di komputer sendiri, pakai "vercel dev".`)
  return d
}
export const api = (path, pass, opts = {}) =>
  fetch('/api/' + path, { ...opts, headers: { Authorization: 'Bearer ' + encodeURIComponent(pass), ...opts.headers } }).then(cek)

// kecilin foto di HP sebelum dikirim
export async function kecilin(file, max = 1280) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const s = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * s)
    c.height = Math.round(img.height * s)
    const x = c.getContext('2d')
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82))
  } catch {
    throw new Error('File itu bukan foto yang bisa dibaca.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
