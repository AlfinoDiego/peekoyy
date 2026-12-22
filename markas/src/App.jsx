import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useScroll } from 'motion/react'
import DEFAULTS, { WARNA } from './defaults.js'
import Galeri from './Galeri.jsx'
import { safeUrl, warna, bacaLokal, simpanLokal } from './util.js'

const Admin = lazy(() => import('./Admin.jsx'))

const gabung = (c) => ({ ...DEFAULTS, ...c, warna: { ...DEFAULTS.warna, ...c?.warna }, judul: { ...DEFAULTS.judul, ...c?.judul } })
const pergi = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
const MENU = [['top', '⌂', 'Beranda'], ['info', '✉', 'Info'], ['sawer', '♥', 'Sawer'], ['game', '▶', 'Game'], ['galeri', '▦', 'Galeri']]

export default function App() {
  const [data, setData] = useState(null)
  const [admin, setAdmin] = useState(location.hash === '#admin')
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
      <div className="wrap" id="top">
        <header>
          <motion.button className="ava" onClick={ketukAvatar} whileTap={{ rotate: -12, scale: 0.9 }} aria-label="Foto profil">
            {safeUrl(data.foto) ? <img src={safeUrl(data.foto)} alt="" /> : data.nama.charAt(0).toUpperCase()}
          </motion.button>
          <div className="who"><span className="date">{tanggal}</span><strong>{data.nama}</strong></div>
          <nav className="topnav">{MENU.slice(1).map(([id, , t]) => <button key={id} onClick={() => pergi(id)}>{t}</button>)}</nav>
          <button className="icon" onClick={gantiTema} aria-label="Ganti tema">{tema === 'dark' ? '☀' : '☾'}</button>
        </header>

        <div className="hero">
          <Intro data={data} />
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
          <div className="games">{data.game.map((g, i) => <Game key={i} g={g} i={i} />)}</div>
        </Bagian>

        <Bagian id="galeri" judul={J.galeri} tag={`${data.galeri.length} foto`}><Galeri items={data.galeri} /></Bagian>

        <Bagian id="premium" judul="Premium Access" tag="BUYER LIST">
          <div className="premium-list">
            {(data.premium || []).filter((p) => p.name?.trim()).map((p, i) => (
              <article className="box premium-card" key={`${p.day}-${i}`}>
                <span className="premium-day">{p.day}</span>
                <strong>{p.name}</strong>
                <span className="premium-status">✓ Premium Unlocked</span>
              </article>
            ))}
            {!(data.premium || []).some((p) => p.name?.trim()) && <p className="box pad">No premium buyers listed yet.</p>}
          </div>
        </Bagian>

        <Bagian id="leaderboard" judul="VIP Leaderboard" tag="VIP MEMBERS">
          <div className="vip-list">
            {(data.vip || []).filter((v) => v.name?.trim()).map((v, i) => (
              <article className="box vip-card" key={`${v.name}-${i}`}>
                <span className="vip-rank">#{i + 1}</span>
                <div><strong>{v.name}</strong>{v.detail && <small>{v.detail}</small>}</div>
                <span className="vip-crown">♛ VIP</span>
              </article>
            ))}
            {!(data.vip || []).some((v) => v.name?.trim()) && <p className="box pad">The VIP leaderboard is waiting for its first members.</p>}
          </div>
        </Bagian>

        <p className="last-updated">Last updated: {data.updatedAt ? new Date(data.updatedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not updated yet'}</p>

        <Bagian id="sosmed" judul={J.sosmed}>
          <div className="socials">{data.sosmed.map((s, i) => <Tautan key={i} url={s.url} style={warna(i + 2)}>{s.nama}</Tautan>)}</div>
        </Bagian>
        <footer>© {new Date().getFullYear()} {data.nama}</footer>
      </div>

      <nav className="box dock">
        {MENU.map(([id, ic, t]) => <button key={id} className={id === 'sawer' ? 'main' : ''} onClick={() => pergi(id)}><b>{ic}</b>{t}</button>)}
      </nav>

      {admin && (
        <Suspense fallback={null}>
          <Admin data={data} onSaved={setData} onClose={() => { setAdmin(false); history.replaceState(null, '', location.pathname) }} />
        </Suspense>
      )}
    </>
  )
}

function Intro({ data }) {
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

function Game({ g, i }) {
  return (
    <motion.article className="box game" whileHover={{ y: -8, rotate: i % 2 ? 1 : -1 }}>
      <div className="cover color" style={warna(i + 2)}>
        {safeUrl(g.foto) ? <img src={safeUrl(g.foto)} alt={g.nama} loading="lazy" /> : g.nama.charAt(0).toUpperCase()}
      </div>
      <div className="body">
        <h3>{g.nama}</h3><p>{g.ket}</p>
        <Tautan url={g.url} style={warna(0)}>Mainkan ▶</Tautan>
      </div>
    </motion.article>
  )
}
