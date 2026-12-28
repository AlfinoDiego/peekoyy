import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useScroll } from 'motion/react'
import DEFAULTS, { WARNA } from './defaults.js'
import Galeri from './Galeri.jsx'
import { safeUrl, warna, bacaLokal, simpanLokal } from './util.js'
import { supabase, supabaseReady, ensureCommunityUser } from './supabase.js'

const Admin = lazy(() => import('./Admin.jsx'))

const gabung = (c) => ({ ...DEFAULTS, ...c, warna: { ...DEFAULTS.warna, ...c?.warna }, judul: { ...DEFAULTS.judul, ...c?.judul },
  updates: c?.updates || DEFAULTS.updates, faq: c?.faq || DEFAULTS.faq, polls: c?.polls || DEFAULTS.polls, reviews: c?.reviews || DEFAULTS.reviews })
const pergi = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const MENU = [['top', '⌂', 'Beranda'], ['info', '✉', 'Info'], ['sawer', '♥', 'Sawer'], ['game', '▶', 'Game'], ['galeri', '▦', 'Galeri']]

export default function App() {
  const [data, setData] = useState(null)
  const [admin, setAdmin] = useState(location.hash === '#admin')
  const [premiumPage, setPremiumPage] = useState(false)
  const [purchasePage, setPurchasePage] = useState(false)
  const [guideGame, setGuideGame] = useState(null)
  const [tema, setTema] = useState(() => bacaLokal('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const taps = useRef([])
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    fetch('/api/content').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => setData(gabung(d?.content)))
    const h = () => location.hash === '#admin' && setAdmin(true)
    addEventListener('hashchange', h)
    return () => removeEventListener('hashchange', h)
  }, [])
  useEffect(() => { document.documentElement.dataset.theme = tema }, [tema])
  useEffect(() => { if (premiumPage || purchasePage || guideGame) scrollTo(0, 0) }, [premiumPage, purchasePage, guideGame])
  useEffect(() => {
    if (!data) return
    WARNA.forEach((k) => document.documentElement.style.setProperty('--' + k, data.warna[k]))
    document.title = 'Markas ' + data.nama
  }, [data])

  if (!data) return <div className="loading"><div className="box">Lagi dimuat…</div></div>

  const ketukAvatar = () => {
    const n = Date.now()
    taps.current = [...taps.current.filter((t) => n - t < 3000), n]
    if (taps.current.length >= 5) { taps.current = []; setAdmin(true) }
  }
  const gantiTema = () => { const t = tema === 'dark' ? 'light' : 'dark'; setTema(t); simpanLokal('tema', t) }
  const J = data.judul
  const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <>
      <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
      {premiumPage ? (
        <PremiumPage data={data} onBack={() => setPremiumPage(false)} />
      ) : purchasePage ? (
        <PurchasePage data={data} onBack={() => setPurchasePage(false)} />
      ) : guideGame ? (
        <GuidePage game={guideGame} onBack={() => setGuideGame(null)} />
      ) : <div className="wrap" id="top">
        <header>
          <motion.button className="ava" onClick={ketukAvatar} whileTap={{ rotate: -12, scale: 0.9 }} aria-label="Foto profil">
            {safeUrl(data.foto) ? <img src={safeUrl(data.foto)} alt="" /> : data.nama.charAt(0).toUpperCase()}
          </motion.button>
          <div className="who"><span className="date">{tanggal}</span><strong>{data.nama}</strong></div>
          <nav className="topnav">{MENU.slice(1).map(([id, , t]) => <button key={id} onClick={() => pergi(id)}>{t}</button>)}<button onClick={() => setPremiumPage(true)}>♛ Premium</button></nav>
          <button className="icon" onClick={gantiTema} aria-label="Ganti tema">{tema === 'dark' ? '☀' : '☾'}</button>
        </header>

        <div className="hero">
          <Intro data={data} onPremium={() => setPremiumPage(true)} />
          <a className="back-button" href="/?miles">Toko Miles Away →</a>
          <section id="info">
            <motion.div className="box color news" initial={{ rotate: 2, y: 30 }} animate={{ rotate: 0, y: 0 }} transition={{ type: 'spring' }}>
              {data.stiker && <motion.span className="sticker" drag dragSnapToOrigin whileHover={{ scale: 1.1 }} animate={{ rotate: [7, -4, 7] }} transition={{ repeat: Infinity, duration: 3 }}>{data.stiker}</motion.span>}
              <span className="label">{J.info}</span>
              {data.info.length ? data.info.map((n, i) => (
                <article key={i}><h3>{n.judul}</h3><p>{n.isi}</p><small>{n.tanggal}</small></article>
              )) : <p>Belum ada pengumuman.</p>}
            </motion.div>
          </section>
        </div>

        <Bagian id="game" judul={J.game} tag={`${data.game.length} game`}>
          <p className="hint">Unduh game hanya dari link resmi di halaman ini.</p>
          <div className="games">{data.game.map((g, i) => <Game key={i} g={g} i={i} onGuide={() => setGuideGame(g)} onConfirm={() => setPurchasePage(true)} />)}</div>
        </Bagian>

        <Bagian id="galeri" judul={J.galeri} tag={`${data.galeri.length} foto`}><Galeri items={data.galeri} /></Bagian>
        <Bagian id="sawer" judul={J.sawer}>
          <div className="sawer">{data.sawer.map((s, i) => <Sawer key={i} s={s} i={i} />)}</div>
          <div className="payment-callout box"><div><b>Sudah bayar lewat Saweria?</b><span>Upload bukti pembayaran agar admin bisa memeriksanya.</span></div><button onClick={() => setPurchasePage(true)}>Konfirmasi pembayaran ↗</button></div>
        </Bagian>

        {data.jalan && (
          <div className="marquee" aria-label={data.jalan}>
            <div aria-hidden="true">{[0, 1].map((k) => <span key={k}>{`${data.jalan} ★ `.repeat(4)}</span>)}</div>
          </div>
        )}

        <div className="dua">
          <Bagian id="kenalan" judul={J.kenalan}><p className="box pad">{data.kenalan}</p></Bagian>
          <Bagian id="bio" judul="Biodata">
            <dl className="box color" style={{ background: 'var(--green)' }}>
              {data.bio.map((b, i) => <div key={i}><dt>{b.k}</dt><dd>{b.v}</dd></div>)}
            </dl>
          </Bagian>
        </div>

        <Bagian id="updates" judul="Riwayat update">
          <div className="update-grid">{(data.updates || []).map((u, i) => <article className="box update-card" key={i}><span className="label">{u.version || 'UPDATE'}</span><h3>{u.title}</h3><b>{u.game} · {u.date}</b><p>{u.notes}</p></article>)}</div>
        </Bagian>
        <Bagian id="community" judul="Komunitas">
          <div className="community-grid">
            {(data.polls || []).map((poll, i) => <PollCard key={poll.id || i} poll={poll} index={i} />)}
            <article className="box community-card"><h3>Daftar pendukung</h3><p>Lihat siapa aja pembeli Premium dan member VIP di markas ini.</p><button onClick={() => setPremiumPage(true)}>♛ Buka Premium</button></article>
          </div>
        </Bagian>
        <Bagian id="faq" judul="Tanya jawab">
          <div className="safety-alert box"><b>⚠ Bayar cuma lewat Saweria</b><p>Saweria adalah satu-satunya tempat pembayaran resmi. Bicolink cuma langkah menuju link download, jangan pernah transfer di sana. Kalau nemu link mencurigakan, laporin ke admin.</p></div>
          <div className="faq-list">{(data.faq || []).map((f, i) => <details className="box faq-item" key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </Bagian>

        <Bagian id="sosmed" judul={J.sosmed}>
          <div className="socials">{data.sosmed.map((s, i) => <Tautan key={i} url={s.url} style={warna(i + 2)}>{s.nama}</Tautan>)}</div>
        </Bagian>
        <footer>© {new Date().getFullYear()} {data.nama}</footer>
      </div>}

      {!premiumPage && !purchasePage && !guideGame && <nav className="box dock">
        {MENU.map(([id, ic, t]) => <button key={id} className={id === 'sawer' ? 'main' : ''} onClick={() => pergi(id)}><b>{ic}</b>{t}</button>)}
      </nav>}

      {admin && (
        <Suspense fallback={null}>
          <Admin data={data} onSaved={setData} onClose={() => { setAdmin(false); history.replaceState(null, '', location.pathname) }} />
        </Suspense>
      )}
    </>
  )
}

function PremiumPage({ data, onBack }) {
  const buyers = (data.premium || []).filter((p) => p.name?.trim())
  const members = (data.vip || []).filter((v) => v.name?.trim())
  const days = [...new Set(buyers.map((p) => p.day || 'Other'))]
  const [activeDay, setActiveDay] = useState('All')
  const shown = activeDay === 'All' ? buyers : buyers.filter((p) => (p.day || 'Other') === activeDay)
  const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'belum pernah'
  return (
    <main className="premium-page">
      <header className="premium-page-header">
        <button className="back-button" onClick={onBack}>← Kembali</button>
        <div><h1>Premium <mark>Access</mark></h1></div>
        
      </header>
      <p><a className="back-button" href="/?miles">Miles Away · Lihat toko →</a></p>
      <section className="premium-intro box">
        <div><h2>Makasih udah dukung.</h2><p>Tiap dukungan bikin markas ini terus jalan.</p></div>
        <div className="premium-stats"><b>{buyers.length}<small>Pembeli</small></b><b>{members.length}<small>Member VIP</small></b></div>
      </section>
      <section className="premium-section">
        <div className="premium-section-head"><div><h2>Pembeli Premium</h2></div><span className="count-pill">{buyers.length} orang</span></div>
        {days.length > 0 && <div className="day-tabs" role="tablist" aria-label="Filter buyers by day">
          {['All', ...days].map((day) => <button key={day} aria-pressed={activeDay === day} onClick={() => setActiveDay(day)}>{day === 'All' ? 'Semua' : day}</button>)}
        </div>}
        <div className="buyer-grid">
          {shown.map((buyer, i) => <article className="buyer-tile" key={`${buyer.day}-${buyer.name}-${i}`}><span className="buyer-day">{buyer.day || 'Pendukung'}</span><strong>{buyer.name}</strong><span className="buyer-check">✓ Premium aktif</span></article>)}
          {!shown.length && <div className="empty-premium">Belum ada pendukung di daftar ini.</div>}
        </div>
      </section>
      <section className="premium-section vip-section">
        <div className="premium-section-head"><div><h2>Peringkat VIP</h2></div><span className="count-pill">{members.length} member</span></div>
        {members.length > 0 ? <div className="vip-board">
          {members.slice(0, 3).map((v, i) => <article className={`vip-podium podium-${i + 1}`} key={`${v.name}-${i}`}><span className="podium-crown">{['♛','✦','✧'][i]}</span><span className="podium-rank">{['1ST','2ND','3RD'][i]}</span><strong>{v.name}</strong>{v.detail && <small>{v.detail}</small>}</article>)}
          {members.slice(3).map((v, i) => <article className="vip-compact" key={`${v.name}-${i + 3}`}><b>#{i + 4}</b><span>{v.name}</span>{v.detail && <small>{v.detail}</small>}</article>)}
        </div> : <div className="empty-premium">Belum ada member VIP.</div>}
      </section>
      <footer className="premium-updated">Terakhir diperbarui <b>{updated}</b></footer>
    </main>
  )
}

function PurchasePage({ data, onBack }) {
  const [form, setForm] = useState({ name: '', tiktok: '', product: data.game[0]?.nama || '', amount: '', saweriaRef: '', note: '' })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [order, setOrder] = useState(() => {
    try { const saved = localStorage.getItem('mg_purchase_queue'); return saved ? JSON.parse(saved) : null } catch { return null }
  })
  const [lookupCode, setLookupCode] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mg_purchase_queue') || 'null')?.code || '' } catch { return '' }
  })
  const [codeCopied, setCodeCopied] = useState(false)
  const [deviceId] = useState(() => {
    try { let id = localStorage.getItem('mg_purchase_device'); if (!id) { id = crypto.randomUUID(); localStorage.setItem('mg_purchase_device', id) } return id }
    catch { return crypto.randomUUID() }
  })
  const [lookup, setLookup] = useState(null)
  const saweria = data.sawer.find((s) => /saweria/i.test(s.nama))?.url || ''
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMessage('Mengirim bukti…')
    try {
      if (!file) throw new Error('Pilih screenshot bukti pembayaran dulu.')
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => body.append(k, v))
      body.append('receipt', file)
      body.append('website', form.website || '')
      const res = await fetch('/api/purchases', { method: 'POST', headers: { 'X-Purchase-Device': deviceId }, body })
      const result = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (result.code) {
          setOrder(result)
          setLookupCode(result.code)
          localStorage.setItem('mg_purchase_queue', JSON.stringify(result))
        }
        throw new Error(result.error || 'Konfirmasi gagal dikirim.')
      }
      setOrder(result)
      setLookupCode(result.code)
      localStorage.setItem('mg_purchase_queue', JSON.stringify(result))
      setLookup(result)
      setMessage('Konfirmasi berhasil diterima. Simpan nomor antrean kamu.')
    } catch (err) { setMessage(err.message) }
    finally { setBusy(false) }
  }
  const copyQueueCode = async () => {
    if (!order?.code) return
    try {
      await navigator.clipboard.writeText(order.code)
      setCodeCopied(true)
    } catch {
      setMessage('Tidak bisa menyalin otomatis. Tekan lama kode antrean untuk menyalinnya.')
    }
  }
  const check = async (e) => {
    e.preventDefault(); setLookup(null); setMessage('Memeriksa status…')
    try { const res = await fetch(`/api/purchases?code=${encodeURIComponent(lookupCode.trim())}`, { cache: 'no-store' }); const result = await res.json(); if (!res.ok) throw new Error(result.error || 'Kode tidak ditemukan.'); setLookup(result); setMessage('') }
    catch (err) { setMessage(err.message) }
  }
  return <main className="purchase-page">
    <header className="subpage-header"><button className="back-button" onClick={onBack}>← Kembali</button><div><h1>Konfirmasi <mark>bayar</mark></h1></div></header>
    <div className="payment-warning box"><b>⚠ Cuma lewat Saweria</b><p>Bayar hanya melalui link Saweria resmi di bawah. Bicolink hanya untuk melewati link download, bukan tempat transfer.</p>{saweria ? <a className="btn" href={saweria} target="_blank" rel="noreferrer">Buka Saweria resmi ↗</a> : <small>Link Saweria belum dipasang admin.</small>}</div>
    {!order && <div className="queue-reminder box" role="note">
      <b>⚠ PENTING — KONFIRMASI HANYA SEKALI</b>
      <p>Pastikan semua data dan bukti pembayaran benar sebelum mengirim. Setelah berhasil, <strong>simpan kode / nomor antrean</strong> yang muncul. Kode itu dipakai untuk cek status pembayaran. Jangan kirim konfirmasi kedua kali.</p>
    </div>}
    {!order ? <form className="purchase-form box" onSubmit={submit}>
      <div><span className="eyebrow">LANGKAH 1 DARI 2 · KIRIM SEKALI SAJA</span><h2>Konfirmasi pembayaran</h2><p>Isi data satu kali saja. Admin akan memeriksa bukti pembayaran secara manual. Satu IP/jaringan atau perangkat hanya dapat mengirim satu konfirmasi.</p></div>
      <label>Nama tampilan<input required maxLength="70" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama kamu" /></label>
      <label>Username TikTok (opsional)<input maxLength="50" value={form.tiktok} onChange={e => setForm({ ...form, tiktok: e.target.value })} placeholder="@username" /></label>
      <label>Game / produk<select required value={form.product} onChange={e => setForm({ ...form, product: e.target.value })}>{data.game.map((g,i) => <option key={i} value={g.nama}>{g.nama}</option>)}</select></label>
      <label>Nominal dibayar (Rp)<input required type="number" min="1" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Contoh: 15000" /></label>
      <label>ID / nama transaksi Saweria (jika ada)<input maxLength="100" value={form.saweriaRef} onChange={e => setForm({ ...form, saweriaRef: e.target.value })} placeholder="Opsional" /></label>
      <label>Screenshot bukti pembayaran<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] || null)} /><small>JPG, PNG, atau WEBP · maksimal 3 MB. Pastikan nominal dan status transaksi terlihat.</small></label>
      <label className="honeypot" aria-hidden="true">Website<input tabIndex="-1" autoComplete="off" value={form.website || ''} onChange={e => setForm({ ...form, website: e.target.value })} /></label>
      <button disabled={busy || !!order}>{busy ? 'Mengirim…' : order ? 'Konfirmasi sudah terkirim ✓' : 'Kirim bukti pembayaran →'}</button>
      {message && <p role="status" className="form-message">{message}</p>}
    </form> : <section className="order-success queue-success queue-only">
      <b>✓ KONFIRMASI SUDAH TERCATAT</b>
      <span>NOMOR ANTREAN KAMU — SIMPAN</span>
      <strong>{order.code}</strong>
      <button type="button" className="copy-queue-code" onClick={copyQueueCode}>{codeCopied ? '✓ Nomor antrean tersalin' : 'Salin nomor antrean'}</button>
      <small>Form konfirmasi sudah ditutup agar tidak terkirim dua kali. Gunakan nomor antrean di bawah untuk memeriksa hasilnya.</small>
    </section>}
    <form className="track-form box" onSubmit={check}><span className="eyebrow">LANGKAH 2 DARI 2 · GUNAKAN NOMOR ANTREAN</span><h2>Cek status pembayaran</h2><div className="track-row"><input aria-label="Kode pesanan" value={lookupCode} onChange={e => setLookupCode(e.target.value)} placeholder="Masukkan kode MG-..." required /><button>Cek status</button></div>
      {lookup && <div className={`tracking-result tracking-${lookup.status}`}>
      <b>{lookup.status === 'approved' ? '✓ BERHASIL — PEMBAYARAN DISETUJUI' : lookup.status === 'rejected' ? '✕ DITOLAK — PEMBAYARAN TIDAK DISETUJUI' : '◷ MENUNGGU — SEDANG DIPERIKSA'}</b>
      <span>{lookup.product || order?.product || 'Pesanan'} · {lookup.code || lookupCode}</span>
      {lookup.status === 'approved' && lookup.downloadLink && <a className="btn" href={lookup.downloadLink} target="_blank" rel="noreferrer">Ambil link download ↗</a>}
      {lookup.status === 'rejected' && <small>{lookup.rejectReason || 'Bukti pembayaran ditolak. Hubungi admin jika perlu klarifikasi.'}</small>}
      {lookup.status === 'pending' && <small>Nomor antrean sudah tercatat. Tidak perlu mengirim formulir lagi.</small>}
    </div>}
    </form>
    <p className="privacy-note">Bukti pembayaran disimpan privat dan cuma bisa dilihat admin. Jangan upload dokumen lain.</p>
  </main>
}

function GuidePage({ game, onBack }) {
  const steps = String(game.panduan || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  return <main className="guide-page"><header className="subpage-header"><button className="back-button" onClick={onBack}>← Kembali</button><div><h1>Cara <mark>main</mark></h1></div></header>
    <section className="guide-hero box"><h2>{game.nama}</h2><p>{game.ket}</p></section>
    <section className="guide-steps"><h2>Mulai dari sini</h2>{steps.length ? steps.map((step,i) => <article className="guide-step box" key={i}><b>{String(i+1).padStart(2,'0')}</b><p>{step}</p></article>) : <div className="box guide-empty">Panduan untuk game ini belum ditambahkan admin.</div>}</section>
    <section className="guide-help box"><b>Butuh bantuan?</b><p>Kalau mengalami kendala, hubungi admin melalui tautan sosial media di halaman utama.</p><button onClick={onBack}>Balik ke daftar game</button></section>
  </main>
}

function PollCard({ poll, index = 0 }) {
  const pollId = poll.id || (index === 0 ? 'game-next-release' : `community-poll-${index + 1}`)
  const [question, setQuestion] = useState(poll.question)
  const [options, setOptions] = useState(Array.isArray(poll.options) ? poll.options : String(poll.options || '').split(',').map(s => s.trim()).filter(Boolean))
  const [votes, setVotes] = useState([])
  const [choice, setChoice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(supabaseReady ? 'Memuat voting online…' : 'Voting online belum dikonfigurasi admin.')
  const refresh = async () => {
    if (!supabase) return
    const [{ data: pollRow, error: pollError }, { data: counts, error: countError }] = await Promise.all([
      supabase.from('community_polls').select('id,question,options,active').eq('id', pollId).eq('active', true).maybeSingle(),
      supabase.rpc('community_poll_results', { p_poll_id: pollId })
    ])
    if (pollError) throw pollError
    if (!pollRow) { setMessage('Polling belum diterbitkan admin di Supabase.'); return }
    if (countError) throw countError
    setQuestion(pollRow.question)
    setOptions(pollRow.options || [])
    const next = (pollRow.options || []).map((_, i) => Number((counts || []).find(x => x.option_index === i)?.vote_count || 0))
    setVotes(next)
    const user = await ensureCommunityUser()
    const { data: own, error: ownError } = await supabase.from('community_votes').select('option_index').eq('poll_id', pollId).eq('voter_id', user.id).maybeSingle()
    if (ownError) throw ownError
    setChoice(own?.option_index ?? null)
    setMessage(own ? 'Suara kamu sudah tercatat.' : 'Pilih satu jawaban. Satu akun hanya dapat memilih sekali.')
  }
  useEffect(() => {
    let live = true
    const init = async () => { try { await refresh() } catch (e) { if (live) setMessage(e.message || 'Gagal memuat voting.') } }
    init()
    const channel = supabase?.channel(`poll-${pollId}`).on('postgres_changes', { event: '*', schema: 'public', table: 'community_votes', filter: `poll_id=eq.${pollId}` }, () => { if (live) refresh().catch(() => {}) }).subscribe()
    return () => { live = false; if (channel) supabase.removeChannel(channel) }
  }, [pollId])
  const vote = async (i) => {
    if (choice !== null || busy || !supabase) return
    setBusy(true)
    try {
      const user = await ensureCommunityUser()
      const { error } = await supabase.from('community_votes').insert({ poll_id: pollId, option_index: i, voter_id: user.id })
      if (error) {
        if (error.code === '23505') { setMessage('Kamu sudah pernah memilih polling ini.'); await refresh(); return }
        throw error
      }
      setChoice(i)
      await refresh()
    } catch (e) { setMessage(e.message || 'Vote gagal dikirim.') }
    finally { setBusy(false) }
  }
  const total = votes.reduce((a, b) => a + b, 0)
  return <article className="box community-card"><h3>{question}</h3>
    {options.map((option, i) => <button key={i} className="poll-option" aria-pressed={choice === i} disabled={choice !== null || busy || !supabaseReady} onClick={() => vote(i)}><span>{option}</span><b>{votes[i] || 0} · {total ? Math.round((votes[i] || 0) / total * 100) : 0}%</b></button>)}
    <small>{total} suara. {message}</small>
    <button type="button" className="poll-refresh" onClick={() => refresh().catch(e => setMessage(e.message))}>↻ Muat ulang hasil</button>
  </article>
}


function Intro({ data, onPremium }) {
  const x = useMotionValue(0), y = useMotionValue(0)
  const rotateY = useSpring(x), rotateX = useSpring(y)
  const gerak = (e) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set(((e.clientX - r.left) / r.width - 0.5) * 8)
    y.set(-((e.clientY - r.top) / r.height - 0.5) * 8)
  }
  return (
    <motion.div className="box intro" style={{ rotateX, rotateY, transformPerspective: 900 }} onPointerMove={gerak} onPointerLeave={() => { x.set(0); y.set(0) }}>
      <h1>{data.sapaan} <mark>{data.nama}</mark></h1>
      <p>{data.tagline}</p>
      <div className="aksi">
        <button style={warna(1)} onClick={() => pergi('sawer')}>♥ Sawer</button>
        <button style={warna(2)} onClick={() => pergi('game')}>▶ Main game</button>
        <button onClick={onPremium}>♛ Premium</button>
      </div>
      {['★', '✦', '●'].map((s, i) => (
        <motion.span key={s} className={'mainan m' + i} drag dragSnapToOrigin whileHover={{ rotate: 25, scale: 1.2 }} whileDrag={{ scale: 1.4 }} aria-hidden="true">{s}</motion.span>
      ))}
    </motion.div>
  )
}

function Bagian({ id, judul, tag, children }) {
  return (
    <section id={id}>
      <div className="head"><h2>{judul}</h2>{tag && <span className="tag">{tag}</span>}</div>
      {children}
    </section>
  )
}

function Tautan({ url, children, onGo, ...p }) {
  const [kosong, setKosong] = useState(false)
  const href = safeUrl(url)
  return (
    <motion.a className="btn" href={href || '#'} target={href ? '_blank' : undefined} rel="noopener noreferrer"
      whileHover={{ y: -3 }} whileTap={{ y: 3 }} {...p}
      onClick={(e) => {
        if (!href) { e.preventDefault(); setKosong(true); setTimeout(() => setKosong(false), 1500) } else onGo?.()
      }}>
      {kosong ? 'Link belum dipasang' : children}
    </motion.a>
  )
}

function Sawer({ s, i }) {
  const [hujan, setHujan] = useState(0)
  return (
    <div className="sawer-item">
      <Tautan url={s.url} style={warna(i + 1)} onGo={() => setHujan(Date.now())}>
        <span><b>{s.nama}</b>{s.ket}</span><i>↗</i>
      </Tautan>
      {hujan > 0 && Array.from({ length: 14 }, (_, k) => (
        <motion.span key={`${hujan}-${k}`} className="konfeti" style={warna(k)} aria-hidden="true"
          initial={{ x: 0, y: 0, opacity: 1 }}
          animate={{ x: (k - 7) * 18, y: [0, -70 - (k % 4) * 18, 60], rotate: k * 70, opacity: [1, 1, 0] }}
          transition={{ duration: 1 }} />
      ))}
    </div>
  )
}

function Game({ g, i, onGuide, onConfirm }) {
  const foto = safeUrl(g.foto)
  return (
    <article className="game" style={{ '--shell': `var(--${WARNA[(i + 2) % WARNA.length]})` }}>
      <div className="grip" aria-hidden="true" />
      <div className="cover">
        {foto ? <img src={foto} alt={g.nama} loading="lazy" /> : <span aria-hidden="true">{g.nama}</span>}
      </div>
      <div className="body">
        <h3>{g.nama}</h3><p>{g.ket}</p>
        <div className="game-actions">
          <Tautan url={g.url} style={warna(0)}>▶ Mainkan</Tautan>
          <button type="button" onClick={onGuide}>Cara main</button>
          <button type="button" onClick={onConfirm}>Konfirmasi bayar</button>
        </div>
      </div>
    </article>
  )
}

