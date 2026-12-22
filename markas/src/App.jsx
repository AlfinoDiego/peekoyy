import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useScroll } from 'motion/react'
import DEFAULTS, { WARNA } from './defaults.js'
import Galeri from './Galeri.jsx'
import { safeUrl, warna, bacaLokal, simpanLokal } from './util.js'\nimport { supabase, supabaseReady, ensureCommunityUser } from './supabase.js'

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

        <Bagian id="game" judul={J.game} tag={`${data.game.length} game`}>
          <div className="games">{data.game.map((g, i) => <Game key={i} g={g} i={i} onGuide={() => setGuideGame(g)} onConfirm={() => setPurchasePage(true)} />)}</div>
        </Bagian>

        <Bagian id="galeri" judul={J.galeri} tag={`${data.galeri.length} foto`}><Galeri items={data.galeri} /></Bagian>
        <Bagian id="updates" judul="Game Update History" tag="WHAT'S NEW">
          <div className="update-grid">{(data.updates || []).map((u, i) => <article className="box update-card" key={i}><span className="label">{u.version || 'UPDATE'}</span><h3>{u.title}</h3><b>{u.game} · {u.date}</b><p>{u.notes}</p></article>)}</div>
        </Bagian>
        <Bagian id="community" judul="Community Hub" tag="PLAY TOGETHER">
          <div className="community-grid">
            {(data.polls || []).map((poll, i) => <PollCard key={poll.id || i} poll={poll} index={i} />)}
            <article className="box community-card"><span className="label">SUPPORTER WALL</span><h3>Thanks for supporting Markas Gua!</h3><p>Check out the Premium Access page to see early supporters and VIP members.</p><button onClick={() => setPremiumPage(true)}>Open Members Area ↗</button></article>
          </div>
        </Bagian>
        <Bagian id="faq" judul="FAQ & Safety" tag="HELP CENTER">
          <div className="safety-alert box"><b>⚠ OFFICIAL PAYMENT & LINK SAFETY</b><p>SAWERIA is the only official payment channel. Bicolink is only a download-link step, never a place to transfer money. Avoid unofficial links and report suspicious links to the admin.</p></div>
          <div className="faq-list">{(data.faq || []).map((f, i) => <details className="box faq-item" key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
        </Bagian>

        <section className="premium-teaser">
          <div className="premium-teaser-copy"><span className="label">MEMBERS AREA</span><h2>Premium Access</h2><p>See the supporters and VIP members of the community.</p></div>
          <button className="premium-open" onClick={() => setPremiumPage(true)}>Explore Premium <b>↗</b></button>
        </section>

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
  const updated = data.updatedAt ? new Date(data.updatedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not updated yet'
  return (
    <main className="premium-page">
      <header className="premium-page-header">
        <button className="back-button" onClick={onBack}>← Back</button>
        <div><span className="eyebrow">MARKAS GUA · COMMUNITY</span><h1>Premium <mark>Access</mark></h1></div>
        <span className="premium-star">✦</span>
      </header>
      <section className="premium-intro box">
        <div><span className="eyebrow">SUPPORTER WALL</span><h2>Thanks for being here.</h2><p>Every supporter helps this little community grow.</p></div>
        <div className="premium-stats"><b>{buyers.length}<small>BUYERS</small></b><b>{members.length}<small>VIP MEMBERS</small></b></div>
      </section>
      <section className="premium-section">
        <div className="premium-section-head"><div><span className="eyebrow">EARLY SUPPORTERS</span><h2>Premium Buyers</h2></div><span className="count-pill">{buyers.length} PEOPLE</span></div>
        <div className="day-tabs" role="tablist" aria-label="Filter buyers by day">
          {['All', ...days].map((day) => <button key={day} aria-pressed={activeDay === day} onClick={() => setActiveDay(day)}>{day}</button>)}
        </div>
        <div className="buyer-grid">
          {shown.map((buyer, i) => <article className="buyer-tile" key={`${buyer.day}-${buyer.name}-${i}`}><span className="buyer-day">{buyer.day || 'SUPPORTER'}</span><strong>{buyer.name}</strong><span className="buyer-check">✓ PREMIUM UNLOCKED</span></article>)}
          {!shown.length && <div className="empty-premium">No supporters listed here yet.</div>}
        </div>
      </section>
      <section className="premium-section vip-section">
        <div className="premium-section-head"><div><span className="eyebrow">THE INNER CIRCLE</span><h2>VIP Leaderboard</h2></div><span className="count-pill">{members.length} MEMBERS</span></div>
        {members.length > 0 ? <div className="vip-board">
          {members.slice(0, 3).map((v, i) => <article className={`vip-podium podium-${i + 1}`} key={`${v.name}-${i}`}><span className="podium-crown">{['♛','✦','✧'][i]}</span><span className="podium-rank">{['1ST','2ND','3RD'][i]}</span><strong>{v.name}</strong>{v.detail && <small>{v.detail}</small>}</article>)}
          {members.slice(3).map((v, i) => <article className="vip-compact" key={`${v.name}-${i + 3}`}><b>#{i + 4}</b><span>{v.name}</span>{v.detail && <small>{v.detail}</small>}</article>)}
        </div> : <div className="empty-premium">The VIP leaderboard is waiting for its first members.</div>}
      </section>
      <footer className="premium-updated">LAST UPDATED <b>{updated}</b></footer>
    </main>
  )
}

function PurchasePage({ data, onBack }) {
  const [form, setForm] = useState({ name: '', tiktok: '', product: data.game[0]?.nama || '', amount: '', saweriaRef: '', note: '' })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [order, setOrder] = useState(null)
  const [lookupCode, setLookupCode] = useState('')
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
      const res = await fetch('/api/purchases', { method: 'POST', body })
      const result = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(result.error || 'Konfirmasi gagal dikirim.')
      setOrder(result); setMessage('Konfirmasi berhasil dikirim. Simpan kode pesanan kamu.')
    } catch (err) { setMessage(err.message) }
    finally { setBusy(false) }
  }
  const check = async (e) => {
    e.preventDefault(); setLookup(null); setMessage('Memeriksa status…')
    try { const res = await fetch(`/api/purchases?code=${encodeURIComponent(lookupCode.trim())}`); const result = await res.json(); if (!res.ok) throw new Error(result.error || 'Kode tidak ditemukan.'); setLookup(result); setMessage('') }
    catch (err) { setMessage(err.message) }
  }
  return <main className="purchase-page">
    <header className="subpage-header"><button className="back-button" onClick={onBack}>← Back</button><div><span className="eyebrow">MARKAS GUA · CHECKOUT</span><h1>Payment <mark>Confirmation</mark></h1></div></header>
    <div className="payment-warning box"><b>⚠ SAWERIA ONLY</b><p>Bayar hanya melalui link Saweria resmi di bawah. Bicolink hanya untuk melewati link download, bukan tempat transfer.</p>{saweria ? <a className="btn" href={saweria} target="_blank" rel="noreferrer">Open official Saweria ↗</a> : <small>Link Saweria belum dipasang admin.</small>}</div>
    <form className="purchase-form box" onSubmit={submit}>
      <div><span className="eyebrow">STEP 1 · SUBMIT PROOF</span><h2>Sudah transfer?</h2><p>Isi data dan unggah screenshot bukti pembayaran. Admin akan mengecek secara manual.</p></div>
      <label>Nama tampilan<input required maxLength="70" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama kamu" /></label>
      <label>Username TikTok (opsional)<input maxLength="50" value={form.tiktok} onChange={e => setForm({ ...form, tiktok: e.target.value })} placeholder="@username" /></label>
      <label>Game / produk<select required value={form.product} onChange={e => setForm({ ...form, product: e.target.value })}>{data.game.map((g,i) => <option key={i} value={g.nama}>{g.nama}</option>)}</select></label>
      <label>Nominal dibayar (Rp)<input required type="number" min="1" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Contoh: 15000" /></label>
      <label>ID / nama transaksi Saweria (jika ada)<input maxLength="100" value={form.saweriaRef} onChange={e => setForm({ ...form, saweriaRef: e.target.value })} placeholder="Opsional" /></label>
      <label>Screenshot bukti pembayaran<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] || null)} /><small>JPG, PNG, atau WEBP · maksimal 3 MB. Pastikan nominal dan status transaksi terlihat.</small></label>
      <label className="honeypot" aria-hidden="true">Website<input tabIndex="-1" autoComplete="off" value={form.website || ''} onChange={e => setForm({ ...form, website: e.target.value })} /></label>
      <button disabled={busy}>{busy ? 'Mengirim…' : 'Kirim bukti pembayaran →'}</button>
      {message && <p role="status" className="form-message">{message}</p>}
      {order && <div className="order-success"><b>Pesanan diterima!</b><span>Kode pesanan kamu:</span><strong>{order.code}</strong><small>Simpan kode ini untuk mengecek status. Link download baru muncul setelah admin menyetujui pembayaran.</small></div>}
    </form>
    <form className="track-form box" onSubmit={check}><span className="eyebrow">STEP 2 · TRACK YOUR ORDER</span><h2>Cek status pesanan</h2><div className="track-row"><input aria-label="Order code" value={lookupCode} onChange={e => setLookupCode(e.target.value)} placeholder="Masukkan kode MG-..." required /><button>Check</button></div>
      {lookup && <div className="tracking-result"><b>{lookup.status === 'approved' ? '✓ Payment approved' : lookup.status === 'rejected' ? 'Payment needs attention' : 'Waiting for verification'}</b><span>{lookup.product}</span>{lookup.status === 'approved' && lookup.downloadLink && <a className="btn" href={lookup.downloadLink} target="_blank" rel="noreferrer">Get your download link ↗</a>}{lookup.status === 'rejected' && <small>{lookup.rejectReason || 'Silakan hubungi admin melalui TikTok.'}</small>}</div>}
    </form>
    <p className="privacy-note">Your payment proof is stored in private storage and can only be viewed by the admin. Do not upload unrelated documents.</p>
  </main>
}

function GuidePage({ game, onBack }) {
  const steps = String(game.panduan || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  return <main className="guide-page"><header className="subpage-header"><button className="back-button" onClick={onBack}>← Back</button><div><span className="eyebrow">MARKAS GUA · PLAYER GUIDE</span><h1>How to <mark>Play</mark></h1></div></header>
    <section className="guide-hero box"><span className="eyebrow">GAME MANUAL</span><h2>{game.nama}</h2><p>{game.ket}</p></section>
    <section className="guide-steps"><h2>Getting started</h2>{steps.length ? steps.map((step,i) => <article className="guide-step box" key={i}><b>{String(i+1).padStart(2,'0')}</b><p>{step}</p></article>) : <div className="box guide-empty">Panduan untuk game ini belum ditambahkan admin.</div>}</section>
    <section className="guide-help box"><b>Need help?</b><p>Kalau mengalami kendala, hubungi admin melalui tautan sosial media di halaman utama.</p><button onClick={onBack}>Back to games</button></section>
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
  return <article className="box community-card"><span className="label">COMMUNITY VOTE · ONLINE</span><h3>{question}</h3>
    {options.map((option, i) => <button key={i} className="poll-option" aria-pressed={choice === i} disabled={choice !== null || busy || !supabaseReady} onClick={() => vote(i)}><span>{option}</span><b>{votes[i] || 0} · {total ? Math.round((votes[i] || 0) / total * 100) : 0}%</b></button>)}
    <small>{total} votes · {message}</small>
    <button type="button" className="poll-refresh" onClick={() => refresh().catch(e => setMessage(e.message))}>↻ Refresh results</button>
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
    <motion.section id={id} initial={{ y: 40 }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ type: 'spring', bounce: 0.35 }}>
      <div className="head"><h2>{judul}</h2>{tag && <span className="tag">{tag}</span>}</div>
      {children}
    </motion.section>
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
  return (
    <motion.article className="box game" whileHover={{ y: -8, rotate: i % 2 ? 1 : -1 }}>
      <div className="cover color" style={warna(i + 2)}>
        {safeUrl(g.foto) ? <img src={safeUrl(g.foto)} alt={g.nama} loading="lazy" /> : g.nama.charAt(0).toUpperCase()}
      </div>
      <div className="body">
        <h3>{g.nama}</h3><p>{g.ket}</p>
        <div className="game-safety-note">⚠ Download only from official Markas Gua links.</div><div className="game-actions"><Tautan url={g.url} style={warna(0)}>Mainkan ▶</Tautan><button type="button" style={warna(2)} onClick={onGuide}>How to Play</button><button type="button" style={warna(1)} onClick={onConfirm}>Sudah bayar? Konfirmasi</button></div>
      </div>
    </motion.article>
  )
}
