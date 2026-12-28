import {createClient} from '@supabase/supabase-js'
const env=process.env
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return res.status(405).end()
 try{
  const db=createClient(env.VITE_GAME_SUPABASE_URL,env.GAME_SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
  const {op,args={}}=req.body
  let actor=null
  if(op!=='catalog'){
   const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
   const user=token && (await db.auth.getUser(token)).data.user
   if(!user?.email_confirmed_at || !user.identities?.some(i=>i.provider==='google' && i.identity_data?.email_verified && i.identity_data.email===user.email))return res.status(401).json({error:'Masuk lagi dengan Google.'})
   actor=user.id
   if(['approve','reject','queue','proof'].includes(op) && user.email!==env.GAME_ADMIN_EMAIL)return res.status(403).end()
  }
  if(op==='create' && (!['gopay','saweria'].includes(args.method)||env.GAME_CHECKOUT_ENABLED!=='true'))return res.status(409).json({error:'Pembelian belum dibuka.'})
  const {data,error}=await db.rpc('mas_shop',{actor,op,args})
  if(error)return res.status(400).json({error:error.code==='23505'?'Referensi sudah dipakai.':'Permintaan gagal. Cek akun, status pesanan, dan konfigurasi toko.'})
  if(op==='upload'||op==='proof'){
   const bucket=db.storage.from('miles-away-receipts'),path=data+'/proof'
   const signed=op==='upload'?await bucket.createSignedUploadUrl(path,{upsert:false}):await bucket.createSignedUrl(path,60,{download:'bukti'})
   if(signed.error)throw signed.error
   return res.json(signed.data)
  }
  if(op==='profile')return res.json({...data,gopay:env.GAME_GOPAY_NUMBER,saweria:env.GAME_SAWERIA_URL,open:env.GAME_CHECKOUT_ENABLED==='true'})
  return res.json(data)
 }catch{return res.status(500).json({error:'Layanan toko belum tersedia.'})}
}
