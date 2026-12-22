import { useEffect, useRef, useState } from 'react'
import { api, kecilin, bacaLokal, safeUrl } from './util.js'
import { WARNA } from './defaults.js'

const DAFTAR = {
  info: ['Pengumuman', [['judul', 'Judul'], ['isi', 'Isi', 'area'], ['tanggal', 'Tanggal']]],
  sawer: ['Link sawer', [['nama', 'Nama'], ['ket', 'Keterangan'], ['url', 'Link']]],
  updates: ['Game Update History', [['game', 'Game'], ['version', 'Version'], ['title', 'Update title'], ['date', 'Date'], ['notes', 'Changelog', 'area']]],
  faq: ['FAQ', [['q', 'Question'], ['a', 'Answer', 'area']]],
  polls: ['Community Voting', [['question', 'Poll question'], ['options', 'Options (pisahkan dengan koma)'], ['votes', 'Votes (pisahkan dengan koma)']]],
  reviews: ['Player Reviews', [['name', 'Player name'], ['game', 'Game'], ['rating', 'Rating'], ['text', 'Review', 'area']]],
  game: ['Game, link, foto dan panduan', [['nama', 'Nama game'], ['ket', 'Deskripsi', 'area'], ['url', 'Link game'], ['foto', 'Foto game', 'foto'], ['panduan', 'How to Play - satu langkah per baris', 'area']]],
  galeri: ['Galeri game', [['judul', 'Judul foto'], ['game', 'Nama game (buat filter)'], ['foto', 'Foto', 'foto']]],
  bio: ['Biodata', [['k', 'Label'], ['v', 'Isi']]],
  sosmed: ['Sosmed', [['nama', 'Nama'], ['url', 'Link']]],
  premium: ['Premium Access buyers', [['day', 'Day (e.g. Day 1)'], ['name', 'Buyer display name'], ['tiktok', 'TikTok username (admin only)']]],
  vip: ['VIP Leaderboard', [['name', 'VIP display name'], ['detail', 'Note / title']]],
}

function KelolaOrang({ title, kind, items, onChange }) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(kind === 'premium' ? { day: 'Day 1', name: '', tiktok: '' } : { name: '', detail: '' })
  const filtered = items.map((item, index) => ({ item, index })).filter(({ item }) =>
    [item.name, item.day, item.detail, item.tiktok].join(' ').toLowerCase().includes(query.toLowerCase())
  )
  const update = (index, key, value) => onChange(items.map((item, i) => i === index ? { ...item, [key]: value } : item))
  const remove = (index) => onChange(items.filter((_, i) => i !== index))
  const add = () => {
    if (!draft.name.trim()) return
    onChange([...items, { ...draft, name: draft.name.trim() }])
    setDraft(kind === 'premium' ? { day: 'Day 1', name: '', tiktok: '' } : { name: '', detail: '' })
    setAdding(false)
  }
  return (
    <details className="people-manager">
      <summary>{title} <span className="manager-count">{items.length}</span></summary>
      <div className="people-tools">
        <input aria-label={`Search ${title}`} placeholder="Search names..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" onClick={() => setAdding((v) => !v)}>{adding ? 'Cancel' : '+ Add'}</button>
      </div>
      {adding && <div className="person-add-grid">
        {kind === 'premium' && <label>Purchase day<input value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} placeholder="Day 1" /></label>}
        <label>Display name<input autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Buyer name" /></label>
        {kind === 'premium' ? <label> TikTok username (admin only)<input value={draft.tiktok} onChange={(e) => setDraft({ ...draft, tiktok: e.target.value })} placeholder="@username" /></label> : <label>Note / title<input value={draft.detail} onChange={(e) => setDraft({ ...draft, detail: e.target.value })} placeholder="Optional" /></label>}
        <button type="button" className="person-add-save" onClick={add} disabled={!draft.name.trim()}>Save entry</button>
      </div>}
      <div className="people-list">
        {filtered.map(({ item, index }) => <div className="person-row" key={`${kind}-${index}`}>
          {kind === 'premium' && <input aria-label="Purchase day" value={item.day || ''} onChange={(e) => update(index, 'day', e.target.value)} placeholder="Day" />}
          <input aria-label="Display name" value={item.name || ''} onChange={(e) => update(index, 'name', e.target.value)} placeholder="Display name" />
          {kind === 'premium' ? <input aria-label="TikTok username, admin only" value={item.tiktok || ''} onChange={(e) => update(index, 'tiktok', e.target.value)} placeholder="TikTok (admin only)" /> : <input aria-label="Note or title" value={item.detail || ''} onChange={(e) => update(index, 'detail', e.target.value)} placeholder="Note / title" />}
          <button type="button" className="person-delete" aria-label="Delete entry" onClick={() => remove(index)}>&times;</button>
        </div>)}
        {!filtered.length && <p className="people-empty">No matching entries.</p>}
      </div>
      <p className="manager-hint">Edit directly in the fields. Changes are included when you press Save below.</p>
    </details>
  )
}

function KelolaPesanan({ pass }) {
  const [orders, setOrders] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(null)
  const [filter, setFilter] = useState('pending')
  const [query, setQuery] = useState('')
  const load = async () => {
    setBusy(true)
    try { const result = await api('purchases', pass, { cache: 'no-store' }); setOrders(result.orders || []); setMessage('') }
    catch (e) { setMessage(e.message) }
    finally { setBusy(false) }
  }
  useEffect(() => { load() }, [])
  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url) }, [preview])
  const patch = (id, changes) => setOrders((old) => old.map((o) => o.id === id ? { ...o, ...changes } : o))
  const save = async (order, status) => {
    if (order.status !== 'pending' && status !== 'archived') return setMessage('Pesanan ini sudah diputuskan sebelumnya.')
    if (status === 'approved' && !window.confirm(`Setujui ${order.code} dan berikan link download? Keputusan hanya bisa sekali.`)) return
    if (status === 'rejected' && !window.confirm(`Tolak pesanan ${order.code}?`)) return
    setBusy(true); setMessage('Menyimpan keputusan...')
    try {
      await api('purchases', pass, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: order.id, status, downloadLink: order.downloadLink || '', rejectReason: order.rejectReason || '' }) })
      // Update the admin list immediately; don't depend on a second read of Blob storage.
      setOrders((current) => current.map((item) => item.id === order.id
        ? { ...item, status, downloadLink: status === 'approved' ? order.downloadLink.trim() : item.downloadLink,
            rejectReason: order.rejectReason || '', reviewedAt: new Date().toISOString() }
        : item))
      setFilter(status === 'archived' ? 'archived' : 'done')
      setPreview((current) => {
        if (current?.id === order.id && current.url) URL.revokeObjectURL(current.url)
        return null
      })
      setMessage(status === 'approved' ? 'BERHASIL: pembayaran disetujui. Pesanan dipindahkan ke tab SELESAI.' : status === 'rejected' ? 'DITOLAK: pesanan dihapus dari PENDING dan dipindahkan ke SELESAI.' : 'Pesanan dipindahkan ke arsip.')
    } catch (e) { setMessage(e.message) }
    finally { setBusy(false) }
  }
  const showReceipt = async (order) => {
    setBusy(true)
    try {
      const response = await fetch(`/api/purchase-receipt?id=${encodeURIComponent(order.id)}`, { headers: { Authorization: 'Bearer ' + encodeURIComponent(pass) } })
      if (!response.ok) throw new Error('Bukti tidak bisa dibuka.')
      const blob = await response.blob()
      setPreview((old) => { if (old?.url) URL.revokeObjectURL(old.url); return { id: order.id, url: URL.createObjectURL(blob) } })
    } catch (e) { setMessage(e.message) }
    finally { setBusy(false) }
  }
  const copyMessage = async (order) => {
    const text = `Hai ${order.name}! Pembayaran ${order.product} sudah kami verifikasi. Ini link download kamu: ${order.downloadLink}\nKode pesanan: ${order.code}\nTerima kasih sudah mendukung Markas Gua!`
    try { await navigator.clipboard.writeText(text); setMessage('Pesan pengiriman disalin. Kirim manual ke pembeli lewat TikTok DM.') }
    catch { setMessage('Clipboard tidak tersedia di browser ini.') }
  }
  const counts = { pending: orders.filter(o => o.status === 'pending').length, done: orders.filter(o => ['approved','rejected'].includes(o.status)).length, archived: orders.filter(o => o.status === 'archived').length }
  const visible = orders.filter(o => (filter === 'done' ? ['approved','rejected'].includes(o.status) : o.status === filter) && [o.code,o.name,o.product,o.tiktok].join(' ').toLowerCase().includes(query.toLowerCase()))
  return <section className="orders-manager">
    <div className="orders-toolbar"><span><b>{counts.pending}</b> perlu diperiksa · {orders.length} total</span><button type="button" onClick={load} disabled={busy}>↻ Refresh</button></div>
    <div className="order-filter-tabs" role="tablist" aria-label="Filter pesanan">
      {[['pending',`PENDING · ${counts.pending}`],['done',`SELESAI · ${counts.done}`],['archived',`ARSIP · ${counts.archived}`]].map(([key,label]) => <button key={key} type="button" aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</button>)}
    </div>
    <input className="order-search" aria-label="Cari pesanan" placeholder="Cari kode, nama, produk, TikTok..." value={query} onChange={e=>setQuery(e.target.value)} />
    {message && <p className="orders-message" role="status">{message}</p>}
    {visible.map((o) => <article className="order-card" key={o.id}>
      <div className="order-top"><b>{o.code}</b><span className={`order-status ${o.status}`}>{o.status === 'pending' ? 'MENUNGGU' : o.status === 'approved' ? 'DISETUJUI' : o.status === 'rejected' ? 'DITOLAK' : 'ARSIP'}</span></div>
      <div className="order-info"><strong>{o.name}</strong><span>{o.product} · Rp {Number(o.amount || 0).toLocaleString('id-ID')}</span><small>TikTok: {o.tiktok || '-'} · {new Date(o.createdAt).toLocaleString('id-ID')}</small><small>Ref Saweria: {o.saweriaRef || '-'}</small></div>
      <button type="button" className="order-proof-button" onClick={() => showReceipt(o)} disabled={busy}>▣ LIHAT / PERBESAR BUKTI PEMBAYARAN</button>
      {preview?.id === o.id && <div className="proof-viewer"><img className="order-proof-preview" src={preview.url} alt={`Bukti pembayaran ${o.code}`} /><a href={preview.url} target="_blank" rel="noreferrer">Buka gambar ukuran penuh ↗</a></div>}
      {o.status === 'pending' ? <>
        <label>LINK DOWNLOAD UNTUK PEMBELI<input value={o.downloadLink || ''} onChange={(e) => patch(o.id, { downloadLink: e.target.value })} placeholder="https://..." /></label>
        <label>ALASAN PENOLAKAN (OPSIONAL)<input value={o.rejectReason || ''} onChange={(e) => patch(o.id, { rejectReason: e.target.value })} placeholder="Contoh: bukti tidak valid" /></label>
        <div className="order-actions"><button type="button" disabled={busy || !o.downloadLink?.trim()} onClick={() => save(o, 'approved')}>✓ SETUJUI & KIRIM LINK</button><button type="button" disabled={busy} onClick={() => save(o, 'rejected')}>TOLAK PEMBAYARAN</button></div>
      </> : <>
        {o.status === 'approved' && <><p className="order-complete-note">✓ Sudah disetujui · {o.reviewedAt ? new Date(o.reviewedAt).toLocaleString('id-ID') : ''}</p><button type="button" className="copy-delivery" disabled={!o.downloadLink} onClick={() => copyMessage(o)}>SALIN PESAN + LINK DOWNLOAD</button></>}
        {o.status === 'rejected' && <p className="order-complete-note">Ditolak · {o.rejectReason || 'Tanpa catatan'}</p>}
        {o.status !== 'archived' && <button type="button" className="archive-order" disabled={busy} onClick={() => save(o, 'archived')}>PINDAHKAN KE ARSIP</button>}
      </>}
    </article>)}
    {!visible.length && <p className="orders-message">{filter === 'pending' ? 'Tidak ada pembayaran yang menunggu.' : 'Belum ada pesanan di bagian ini.'}</p>}
    <p className="manager-hint">Approval dikunci satu kali per pesanan. Gunakan tab Pending untuk antrean baru, Selesai untuk keputusan yang sudah dibuat, dan Arsip untuk menyembunyikan pesanan lama.</p>
  </section>
}

export default function Admin({ data, onSaved, onClose }) {
  const dlg = useRef(null)
  const [pass, setPass] = useState('')
  const [masuk, setMasuk] = useState(false)
  const [tabAdmin, setTabAdmin] = useState('inbox')
  const [d, setD] = useState(data)
  const [status, setStatus] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const ubah = useRef(false)

  useEffect(() => { dlg.current.showModal() }, [])

  const jalan = async (pesan, fn) => {
    setSibuk(true); setStatus(pesan)
    try { await fn() } catch (e) { setStatus(e.message) }
    setSibuk(false)
  }
  const edit = (fn) => { ubah.current = true; setD((lama) => { const baru = structuredClone(lama); fn(baru); return baru }) }

  const login = (e) => {
    e.preventDefault()
    jalan('Ngecek password...', async () => {
      await api('login', pass, { method: 'POST' })
      const privat = await api('content', pass)
      const lokal = JSON.parse(bacaLokal('terakhir') || 'null')
      setD(privat.content ? { ...data, ...privat.content, premium: privat.content.premium || data.premium, vip: privat.content.vip || data.vip } : (lokal && lokal.updatedAt > data.updatedAt ? lokal : data))
      setMasuk(true); setStatus('')
    })
  }
  const simpan = () => jalan('Lagi nyimpen...', async () => {
    const isi = { ...d, updatedAt: Date.now() }
    await api('content', pass, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) })
    try { localStorage.setItem('terakhir', JSON.stringify(isi)) } catch {}
    ubah.current = false; setD(isi); onSaved(isi)
    setStatus('Tersimpan. Pengunjung lihat perubahannya dalam 1-2 menit.')
  })
  const upload = async (file) => {
    const blob = await kecilin(file)
    return (await api('upload', pass, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob })).url
  }
  const tutup = () => {
    if (ubah.current && !window.confirm('Ada perubahan belum disimpan. Tutup aja?')) return
    onClose()
  }

  const Kolom = (label, value, set, tipe) => {
    if (tipe === 'foto') return (
      <div className="foto-input" key={label}>
        {safeUrl(value) && <img src={safeUrl(value)} alt="" />}
        <label>{label}<input type="file" accept="image/*" disabled={sibuk} onChange={(e) => {
          const f = e.target.files[0]; e.target.value = ''
          if (f) jalan('Upload foto...', async () => { set(await upload(f)); setStatus('Foto masuk. Jangan lupa Simpan.') })
        }} /></label>
        {value && <button type="button" onClick={() => set('')}>Hapus foto</button>}
      </div>
    )
    return (
      <label key={label}>{label}
        {tipe === 'area'
          ? <textarea rows="3" value={value} onChange={(e) => set(e.target.value)} />
          : <input type={tipe || 'text'} value={value} onChange={(e) => set(e.target.value)} />}
      </label>
    )
  }

  const banyakFoto = (e) => {
    const files = [...e.target.files]; e.target.value = ''
    jalan('Upload foto...', async () => {
      for (const [i, f] of files.entries()) {
        setStatus(`Upload foto ${i + 1}/${files.length}...`)
        const url = await upload(f)
        edit((x) => x.galeri.push({ judul: f.name.replace(/\.\w+$/, ''), game: x.game[0]?.nama || '', foto: url }))
      }
      setStatus('Foto masuk galeri. Jangan lupa Simpan.')
    })
  }

  return (
    <dialog ref={dlg} className="admin" onCancel={(e) => { e.preventDefault(); tutup() }}>
      <div className="bar"><b>Panel Admin</b><button onClick={tutup}>Tutup</button></div>
      {!masuk ? (
        <form className="form" onSubmit={login}>
          <span className="eyebrow">PRIVATE ACCESS - ADMIN ONLY</span>
          <label>Password<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus autoComplete="current-password" /></label>
          <button disabled={sibuk || !pass}>Masuk ke Admin</button>
          <p role="status">{status}</p>
        </form>
      ) : (
        <>
          <div className="admin-workspace-head">
            <div><span className="eyebrow">MARKAS GUA · RUANG ADMIN</span><h2>Admin <mark>Dashboard</mark></h2><p>Kelola pembayaran dan konten website dari satu tempat.</p></div>
            <span className="admin-lock">PRIVATE</span>
          </div>
          <nav className="admin-tabs" aria-label="Admin sections">
            <button type="button" aria-pressed={tabAdmin === 'inbox'} onClick={() => setTabAdmin('inbox')}>Konfirmasi Pembayaran</button>
            <button type="button" aria-pressed={tabAdmin === 'editor'} onClick={() => setTabAdmin('editor')}>Edit Website</button>
          </nav>
          {tabAdmin === 'inbox' ? (
            <div className="admin-page-content">
              <div className="admin-page-title"><div><span className="eyebrow">KHUSUS ADMIN · PRIVAT</span><h3>Konfirmasi Pembayaran</h3><p>Periksa bukti transfer, lalu setujui atau tolak satu kali. Pesanan selesai bisa dipindahkan ke arsip.</p></div><span className="admin-inbox-icon">💳</span></div>
              <KelolaPesanan pass={pass} />
            </div>
          ) : (
            <div className="form admin-editor">
              <div className="admin-page-title"><div><span className="eyebrow">CONTENT MANAGEMENT</span><h3>Website Editor</h3><p>Kelola konten publik Markas Gua dari sini.</p></div><span className="admin-inbox-icon">Edit</span></div>
              <button type="button" onClick={() => { const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `markas-gua-backup-${new Date().toISOString().slice(0,10)}.json`; link.click(); URL.revokeObjectURL(url); setStatus('Backup JSON berhasil diunduh.') }}>Download content backup</button>
              <details>
                <summary>Profil dan teks</summary>
                <div className="fields">
                  {[['nama', 'Nama'], ['sapaan', 'Sapaan'], ['tagline', 'Tagline'], ['stiker', 'Teks stiker'], ['jalan', 'Teks berjalan'], ['kenalan', 'Perkenalan', 'area'], ['foto', 'Foto profil', 'foto']]
                    .map(([k, l, t]) => Kolom(l, d[k], (v) => edit((x) => { x[k] = v }), t))}
                </div>
              </details>
              {Object.entries(DAFTAR).filter(([key]) => !['premium', 'vip'].includes(key)).map(([key, [judul, kolom]]) => (
                <details key={key}>
                  <summary>{judul} ({d[key].length})</summary>
                  <div className="fields">
                    {key === 'galeri' && <label>Upload banyak foto sekaligus<input type="file" accept="image/*" multiple disabled={sibuk} onChange={banyakFoto} /></label>}
                    {d[key].map((it, i) => (
                      <div className="row" key={i}>
                        {kolom.map(([k, l, t]) => Kolom(l, it[k], (v) => edit((x) => { x[key][i][k] = v }), t))}
                        <div className="aksi">
                          {[[-1, 'Naik'], [1, 'Turun']].map(([n, t]) => (
                            <button key={t} disabled={sibuk || !d[key][i + n]} onClick={() => edit((x) => { const a = x[key];[a[i], a[i + n]] = [a[i + n], a[i]] })}>{t}</button>
                          ))}
                          <button disabled={sibuk} style={{ background: 'var(--pink)' }} onClick={() => edit((x) => x[key].splice(i, 1))}>Hapus</button>
                        </div>
                      </div>
                    ))}
                    <button disabled={sibuk} style={{ background: 'var(--green)' }} onClick={() => edit((x) => x[key].push(Object.fromEntries(kolom.map(([k]) => [k, '']))))}>+ Tambah</button>
                  </div>
                </details>
              ))}
              <KelolaOrang title="Premium Access buyers" kind="premium" items={d.premium || []} onChange={(items) => edit((x) => { x.premium = items })} />
              <KelolaOrang title="VIP Leaderboard" kind="vip" items={d.vip || []} onChange={(items) => edit((x) => { x.vip = items })} />
              <details>
                <summary>Judul bagian dan warna</summary>
                <div className="fields">
                  {Object.keys(d.judul).map((k) => Kolom('Judul ' + k, d.judul[k], (v) => edit((x) => { x.judul[k] = v })))}
                  {WARNA.map((k) => Kolom('Warna ' + k, d.warna[k], (v) => edit((x) => { x.warna[k] = v }), 'color'))}
                </div>
              </details>
            </div>
          )}
          <div className="bar bawah">
            <p role="status">{status}</p>
            {tabAdmin === 'editor' && <button disabled={sibuk} style={{ background: 'var(--green)' }} onClick={simpan}>Simpan perubahan</button>}
          </div>
        </>
      )}
    </dialog>
  )
}
