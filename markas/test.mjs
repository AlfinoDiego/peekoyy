import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync('api/miles.js','utf8')
const db={auth:{getUser:async()=>({data:{user:{id:'real',email:'a',email_confirmed_at:'now',identities:[{provider:'google',identity_data:{email_verified:true,email:'a'}}]}}})},rpc:async(name,args)=>({data:args})}
const handler=Function('createClient',source.slice(source.indexOf('const env')).replace('export default','return'))(()=>db)
async function req(op,auth=false){
 const res={setHeader(){},status(n){this.code=n;return this},json(v){this.data=v},end(){}}
 await handler({method:'POST',body:{op,args:{actor:'fake',method:'gopay'}},headers:{'content-type':'application/json',authorization:auth?'Bearer test':''}},res)
 return res
}
assert.equal((await req('catalog')).data.actor,null)
assert.equal((await req('create')).code,401)
assert.equal((await req('approve',true)).code,403)
process.env.GAME_CHECKOUT_ENABLED='false'
assert.equal((await req('create',true)).code,409)
process.env.GAME_CHECKOUT_ENABLED='true'
assert.equal((await req('create',true)).data.actor,'real')
const ui=readFileSync('src/Miles.jsx','utf8')
const sessionStorage=new Map()
sessionStorage.setItem=sessionStorage.set
sessionStorage.getItem=sessionStorage.get
const buy=Function('sessionStorage','client','location','me','key',ui.slice(ui.indexOf('async function buy'),ui.indexOf('async function upload'))+';return buy')(sessionStorage,{auth:{signInWithOAuth:async()=>({})}},{origin:'https://example.org'},null,'miles-choice')
await buy('VIP7')
assert.equal(sessionStorage.get('miles-choice'),'VIP7')
assert.match(ui,/setChoice\(sessionStorage.getItem\(key\)\)/)
console.log('OK')
