import {useState,useEffect} from 'react'
import {createClient} from '@supabase/supabase-js'
import './miles.css'

const env=import.meta.env, key='miles-choice'
const client=env.VITE_GAME_SUPABASE_URL && env.VITE_GAME_SUPABASE_PUBLISHABLE_KEY ?
 createClient(env.VITE_GAME_SUPABASE_URL,env.VITE_GAME_SUPABASE_PUBLISHABLE_KEY,{auth:{storageKey:'mas-store',flowType:'pkce',detectSessionInUrl:false}}):null
const price=n=>'Rp'+Number(n).toLocaleString('id-ID')
const stages={pending:['Menunggu bukti',25],review:['Diperiksa admin',50],approved:['Hadiah dalam antrean',75],delivered:['Hadiah diterima',100],rejected:['Bukti ditolak',0],cancelled:['Dibatalkan',0]}
async function api(op,args={}){
 const token=op==='catalog'?null:(await client.auth.getSession()).data.session?.access_token
 const response=await fetch('/api/miles',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({op,args})})
 const json=await response.json().catch(()=>null)
 if(!response.ok||json===null)throw Error(json?.error||'Toko belum terhubung.')
 return json
}
export default function Miles(){
 const [items,setItems]=useState([]),[me,setMe]=useState(null),[choice,setChoice]=useState(''),[orders,setOrders]=useState([]),[queue,setQueue]=useState([])
 const [message,say]=useState(''),[busy,lock]=useState(false),[method,pay]=useState('gopay'),[hasSession,session]=useState(false)
 const item=items.find(x=>x.code===choice)
 async function run(fn){
  if(busy)return
  lock(true);say('')
  try{await fn()}catch(e){say(e.message)}finally{lock(false)}
 }
 async function refresh(){
  const profile=await api('profile')
  setMe(profile);setOrders(await api('mine'))
  if(profile.admin)setQueue(await api('queue'))
 }
 useEffect(()=>{run(async()=>{
  if(!client)throw Error('Konfigurasi toko belum tersedia.')
  const q=new URLSearchParams(location.search)
  if(location.pathname==='/auth/callback'){
   history.replaceState(null,'','/?miles')
   if(q.get('code')){
    const {error}=await client.auth.exchangeCodeForSession(q.get('code'))
    if(error)say('Login kedaluwarsa. Tekan Beli untuk mencoba lagi.')
    else setChoice(sessionStorage.getItem(key))
   }else say('Login dibatalkan.')
   sessionStorage.removeItem(key)
  }
  setItems(await api('catalog'))
  if((await client.auth.getSession()).data.session){session(true);await refresh()}
 })},[])
 async function buy(code){
  if(me){setChoice(code);scrollTo(0,0);return}
  sessionStorage.setItem(key,code)
  const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/auth/callback'}})
  if(error)throw error
 }
 async function upload(id,file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)throw Error('Pilih JPG, PNG, atau WebP maksimal 5 MB.')
  const {path,token}=await api('upload',{id})
  const {error}=await client.storage.from('miles-away-receipts').uploadToSignedUrl(path,token,file)
  if(error)throw Error('Unggahan gagal. Jika sudah pernah diunggah, pilih Periksa ulang.')
  await api('submit',{id});await refresh()
 }
 function row(o,admin=false){
  const [label,n]=stages[o.status]
  return <article key={o.id}>
   <b>{o.title} · {price(o.amount)}</b>
   <p>{o.recipient} / {o.payment_method} / {new Date(o.created_at).toLocaleString('id-ID')}</p>
   <small>{o.id}</small>
   <progress value={n} max="100"/>{label} · {n}%
   {admin?<div>
    <button onClick={()=>run(async()=>{location.href=(await api('proof',{id:o.id})).signedUrl})}>Unduh bukti</button>
    <button onClick={()=>run(async()=>{const reference=prompt('Cek dana masuk dan nominal di akun penerima. Masukkan ID transaksi asli untuk menyetujui.');if(reference){await api('approve',{id:o.id,reference});await refresh()}})}>Verifikasi</button>
    <button onClick={()=>run(async()=>{if(confirm('Tolak bukti ini?')){await api('reject',{id:o.id});await refresh()}})}>Tolak</button>
   </div>:o.status==='pending'&&<>
    <p>{o.payment_method==='gopay'?'GoPay · '+me.gopay:<a href={me.saweria} target="_blank" rel="noreferrer">Buka Saweria</a>} · Transfer {price(o.amount)}</p>
    <label>Unggah bukti · maksimal 5 MB<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>run(()=>upload(o.id,e.target.files[0]))}/></label>
    <button onClick={()=>run(async()=>{await api('submit',{id:o.id});await refresh()})}>Periksa ulang unggahan</button>
   </>}
  </article>
 }
 return <main className="mas">
  <a href="/">← Kembali ke Peekoyy</a>
  <h1>Miles Away</h1>
  <p>Gunakan akun Google yang sama dengan akun game. Pastikan karakter penerima sudah benar sebelum membayar.</p>
  <p>{me?me.id:'Lihat semua paket. Masuk dengan Google saat membeli.'}</p>
  {hasSession&&<button onClick={async()=>{await client.auth.signOut({scope:'local'});location.replace('/?miles')}}>Keluar</button>}
  <div role="status">{busy?'Memuat…':message}</div>
  <fieldset disabled={busy}>
  {me&&<button onClick={()=>run(refresh)}>Perbarui status</button>}
  {me?.admin&&<><h2>Verifikasi · {queue.length}</h2>{queue.map(o=>row(o,true))}</>}
  {me&&item&&<article>
   <h2>{item.name}</h2>
   {!me.characters.length?<p>Tautkan karakter di game dengan akun Google ini sebelum membayar.</p>:!me.open?<p>Pembelian belum dibuka.</p>:
    <form onSubmit={e=>{e.preventDefault();const character=e.target.character.value;run(async()=>{await api('create',{code:item.code,character,method});setChoice('');await refresh()})}}>
     <label>Karakter penerima<select required name="character"><option value="">Pilih karakter</option>{me.characters.map(c=><option key={c.id} value={c.id}>{c.name} · {c.id.slice(0,8)}</option>)}</select></label>
     <select aria-label="Pembayaran" value={method} onChange={e=>pay(e.target.value)}><option value="gopay">GoPay</option><option value="saweria">Saweria (+Rp1.500)</option></select>
     <button>Buat pesanan · {price(item.price+(method==='saweria'?1500:0))}</button>
    </form>}
  </article>}
  {orders.length>0&&<><h2>Pesanan kamu</h2><p>Nyalakan data saat membuka game untuk menerima hadiah. Belum masuk setelah 3 jam? <a href="https://www.tiktok.com/@peekoy84">Hubungi admin</a>.</p>{orders.map(o=>row(o))}</>}
  <h2>Paket premium</h2>
  <div className="offers">{items.map(i=><article key={i.code}><b>{i.name}</b><p>{price(i.price)}</p><button onClick={()=>run(()=>buy(i.code))}>Beli →</button></article>)}</div>
  </fieldset>
 </main>
}
