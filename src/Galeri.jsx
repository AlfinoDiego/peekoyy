import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { safeUrl, warna } from './util.js'

function Foto({ it, i }) {
  return safeUrl(it.foto)
    ? <img src={safeUrl(it.foto)} alt={it.judul} loading="lazy" draggable="false" />
    : <div className="kosong color" style={warna(i)}>Belum ada foto</div>
}

export default function Galeri({ items }) {
  const [filter, setFilter] = useState('Semua')
  const [buka, setBuka] = useState(null)
  const dlg = useRef(null)
  const kategori = ['Semua', ...new Set(items.map((i) => i.game).filter(Boolean))]
  const aktif = kategori.includes(filter) ? filter : 'Semua'
  const list = items.filter((i) => aktif === 'Semua' || i.game === aktif)
  const item = buka === null ? null : list[buka]
  const geser = (d) => setBuka((b) => (b + d + list.length) % list.length)

  useEffect(() => {
    if (item && !dlg.current.open) dlg.current.showModal()
    if (!item && dlg.current.open) dlg.current.close()
  }, [item])

  return (
    <>
      <div className="filter">
        {kategori.map((k) => (
          <button key={k} aria-pressed={k === aktif} onClick={() => { setFilter(k); setBuka(null) }}>{k}</button>
        ))}
      </div>
      {!list.length && <p className="box pad">Galeri masih kosong.</p>}
      <motion.div layout className="galeri">
        <AnimatePresence mode="popLayout">
          {list.map((it, i) => (
            <motion.button layout key={items.indexOf(it)} className="kartu" onClick={() => setBuka(i)}
              initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
              whileHover={{ rotate: i % 2 ? 2 : -2, scale: 1.03 }}>
              <Foto it={it} i={i} /><span>{it.judul}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>

      <dialog ref={dlg} className="lightbox" onClose={() => setBuka(null)}
        onClick={(e) => e.target === dlg.current && setBuka(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') geser(1); if (e.key === 'ArrowLeft') geser(-1) }}>
        {item && (
          <div className="box">
            <motion.div key={buka} className="besar" drag="x" dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => { if (info.offset.x < -60) geser(1); else if (info.offset.x > 60) geser(-1) }}
              initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
              <Foto it={item} i={buka} />
            </motion.div>
            <p><b>{item.judul}</b><br />{item.game} · {buka + 1}/{list.length}</p>
            <div className="aksi">
              <button onClick={() => geser(-1)}>← Sebelumnya</button>
              <button onClick={() => geser(1)}>Berikutnya →</button>
              <button style={warna(1)} onClick={() => setBuka(null)}>Tutup</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
