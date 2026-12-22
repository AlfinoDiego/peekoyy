import { useEffect, useRef, useState } from 'react'
import { api, kecilin, bacaLokal, safeUrl } from './util.js'
import { WARNA } from './defaults.js'

const DAFTAR = {
  info: ['Pengumuman', [['judul', 'Judul'], ['isi', 'Isi', 'area'], ['tanggal', 'Tanggal']]],
  sawer: ['Link sawer', [['nama', 'Nama'], ['ket', 'Keterangan'], ['url', 'Link']]],
  game: ['Game, link dan foto', [['nama', 'Nama game'], ['ket', 'Deskripsi', 'area'], ['url', 'Link game'], ['foto', 'Foto game', 'foto']]],
  galeri: ['Galeri game', [['judul', 'Judul foto'], ['game', 'Nama game (buat filter)'], ['foto', 'Foto', 'foto']]],
  bio: ['Biodata', [['k', 'Label'], ['v', 'Isi']]],
  sosmed: ['Sosmed', [['nama', 'Nama'], ['url', 'Link']]],
  premium: ['Premium Access buyers', [['day', 'Day (e.g. Day 1)'], ['name', 'Buyer display name'], ['tiktok', 'TikTok username (admin only)']]],
  vip: ['VIP Leaderboard', [['name', 'VIP display name'], ['detail', 'Note / title']]],
}

export default function Admin({ data, onSaved, onClose }) {
  const dlg = useRef(null)
  const [pass, setPass] = useState('')
  const [masuk, setMasuk] = useState(false)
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
    jalan('Ngecek password…', async () => {
      await api('login', pass, { method: 'POST' })
      const privat = await api('content', pass)
      const lokal = JSON.parse(bacaLokal('terakhir') || 'null')
      setD(privat.content ? { ...data, ...privat.content, premium: privat.content.premium || data.premium, vip: privat.content.vip || data.vip } : (lokal && lokal.updatedAt > data.updatedAt ? lokal : data))
      setMasuk(true); setStatus('')
    })
  }
  const simpan = () => jalan('Lagi nyimpen…', async () => {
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
          if (f) jalan('Upload foto…', async () => { set(await upload(f)); setStatus('Foto masuk. Jangan lupa Simpan.') })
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
    jalan('Upload foto…', async () => {
      for (const [i, f] of files.entries()) {
        setStatus(`Upload foto ${i + 1}/${files.length}…`)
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
          <label>Password<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus autoComplete="current-password" /></label>
          <button disabled={sibuk || !pass}>Masuk</button>
          <p role="status">{status}</p>
        </form>
      ) : (
        <>
          <div className="form">
            <details>
              <summary>Profil dan teks</summary>
              <div className="fields">
                {[['nama', 'Nama'], ['sapaan', 'Sapaan'], ['tagline', 'Tagline'], ['stiker', 'Teks stiker'], ['jalan', 'Teks berjalan'], ['kenalan', 'Perkenalan', 'area'], ['foto', 'Foto profil', 'foto']]
                  .map(([k, l, t]) => Kolom(l, d[k], (v) => edit((x) => { x[k] = v }), t))}
              </div>
            </details>
            {Object.entries(DAFTAR).map(([key, [judul, kolom]]) => (
              <details key={key}>
                <summary>{judul} ({d[key].length})</summary>
                <div className="fields">
                  {key === 'galeri' && <label>Upload banyak foto sekaligus<input type="file" accept="image/*" multiple disabled={sibuk} onChange={banyakFoto} /></label>}
                  {d[key].map((it, i) => (
                    <div className="row" key={i}>
                      {kolom.map(([k, l, t]) => Kolom(l, it[k], (v) => edit((x) => { x[key][i][k] = v }), t))}
                      <div className="aksi">
                        {[[-1, '↑ Naik'], [1, '↓ Turun']].map(([n, t]) => (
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
            <details>
              <summary>Judul bagian dan warna</summary>
              <div className="fields">
                {Object.keys(d.judul).map((k) => Kolom('Judul ' + k, d.judul[k], (v) => edit((x) => { x.judul[k] = v })))}
                {WARNA.map((k) => Kolom('Warna ' + k, d.warna[k], (v) => edit((x) => { x.warna[k] = v }), 'color'))}
              </div>
            </details>
          </div>
          <div className="bar bawah">
            <p role="status">{status}</p>
            <button disabled={sibuk} style={{ background: 'var(--green)' }} onClick={simpan}>Simpan</button>
          </div>
        </>
      )}
    </dialog>
  )
}
