import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const worker=(await import(process.cwd()+'/worker/index.js')).default
const db=new DatabaseSync(':memory:')
for(let f of readdirSync('drizzle').sort()) db.exec(readFileSync('drizzle/'+f,'utf8'))
const payloads=[];const calls=[],jobs=[]
let ok=false,code
globalThis.fetch=async(url,o)=>{
 if(o.method==='GET'){assert.equal(o.body,undefined);return Response.json({success:ok})}
 let data=JSON.parse(o.body);assert(!('password' in data));calls.push(data.type);payloads.push(data)
 if(data.company?.includes('SVP_MAIL_SECRET'))code=data.company.split('\n').at(-1)
 return Response.redirect('https://script.googleusercontent.com/macros/echo',302)
}
const env={MAIL_ENDPOINT:'https://script.google.com/macros/s/example/exec',MAIL_WRAP_KEY:'f'.repeat(64),STUDIO_ADMIN:'mock',DB:{prepare(q){const st=db.prepare(q);let args=[];return {bind(...a){args=a;return this},first:()=>st.get(...args),run:()=>st.run(...args),all:()=>({results:st.all(...args)})}},batch:a=>Promise.all(a.map(s=>s.run()))},BUCKET:{get:()=>null}}
let cookie='',csrf=''
async function post(p,b){
 const origin='https://studio.example'
 let r=await worker.fetch(new Request(origin+'/api/'+p,{method:'POST',headers:{origin,cookie,'x-csrf-token':csrf,'content-type':'application/json'},body:JSON.stringify(b)}),env,{waitUntil:j=>jobs.push(j)})
 await Promise.all(jobs)
 return r
}
const key={secret:'d'.repeat(64)},setup='mail/setup'
assert.equal((await post(setup,key)).status,403)
let login=await post('login',{password:'mock'})
cookie=login.headers.get('set-cookie').split(';')[0]
csrf=db.prepare('select csrf from sessions').get().csrf
assert.equal((await post(setup,key)).status,422)
assert.equal(code.length,64)
assert.equal((await post(setup,{secret:code})).status,200)
assert.equal((await post(setup,{secret:code})).status,409)
assert(!JSON.stringify(db.prepare('select * from registration_mail').all()).includes(key.secret))
ok=true
assert.equal((await post(setup,{secret:'b'.repeat(64)})).status,200)
let r=await post('client/register',{name:'Test',email:'test@example.com',password:'Test only secret',phone:'123456789',consent:true})
assert.equal(r.status,201);assert((await r.json()).configured)
assert.deepEqual(calls.slice(2).sort(),['client','studio'])
assert.equal((await post(setup,key)).status,200)
db.exec("delete from limits")
ok=false
assert.equal((await post(setup,{secret:'e'.repeat(64)})).status,422)
db.exec("update registration_mail set expires=0")
assert.equal((await post(setup,{secret:code})).status,409)
ok=true
let before=payloads.length
const req={name:'Example',email:'client@example.com',message:'Test inquiry',consent:true}
for(let extra of [{},{plan:'monthly1',price:6000},{plan:'annual2',price:7200}]){
 assert.equal((await post('request',{...req,...extra})).status,201)
 const data=payloads.at(-1)
 assert.equal(data.type,'studio')
 assert(data.company.includes(req.message))
 assert.equal(data.request.monthlyPrice,extra.price??null)
 assert(data.name.includes(extra.plan?String(extra.price):'استفسار عام'))
}
assert.equal((await post('request',{...req,plan:'monthly1',price:1})).status,409)
assert.equal((await post('request',{...req,consent:false})).status,400)
assert.equal(payloads.length,before+3)
ok=false
assert.equal((await post('request',req)).status,201)
assert.deepEqual(db.prepare('select mail_status from requests order by id').all().map(r=>r.mail_status),['accepted','accepted','accepted','unconfirmed'])
console.log('Passed registration, request notification, plan price, consent and delivery failure tests')
