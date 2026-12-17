import files from './assets.generated.js'
const catalog={}
const base={"annual0": 3600, "annual1": 5400, "annual2": 7200, "monthly0": 4000, "monthly1": 6000, "monthly2": 8000}
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
function equal(a,b){if(!a||!b||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function derive(p,s){
 let bytes=enc.encode(p)
 for(let i=0;i<6;i++){
 const k=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveBits'])
 bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:enc.encode(s+':'+i)},k,256)
 }
 return hex(bytes)
}
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',woff2:'font/woff2',jpg:'image/jpeg',webm:'video/webm',mp4:'video/mp4',txt:'text/plain'}
function asset(path,req,media=false){
 const entry=files[path]
 if(!Object.hasOwn(files,path)||(!media&&path.startsWith('/originals/')))return new Response('Not found',{status:404})
 const headers={'Content-Type':types[path.split('.').pop()]||'application/octet-stream','Cache-Control':media?'private, no-cache':path.endsWith('.html')?'no-cache':'public, max-age=180'}
 const size=entry.length*3/4-(entry.endsWith('==')?2:entry.endsWith('=')?1:0)
 let start=0,end=size-1,status=200
 if(media){
 headers['Accept-Ranges']='bytes'
 const range=req.headers.get('Range')
 if(range){
 const m=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416})
 if(!m[1])start=Math.max(0,size-Number(m[2]))
 else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 headers['Content-Range']='bytes '+start+'-'+end+'/'+size;status=206
 }}
 headers['Content-Length']=String(end-start+1)
 const offset=Math.floor(start/3)
 const raw=req.method==='HEAD'?null:Uint8Array.from(atob(entry.slice(offset*4,Math.ceil((end+1)/3)*4)),c=>c.charCodeAt(0)).subarray(start%3,start%3+end-start+1)
 return new Response(raw,{status,headers})
}
const json=(status,data={},headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})
const address=s=>s.length<=254&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(s)
async function route(req,env,ctx){
 const url=new URL(req.url),path=url.pathname,h=req.headers,get=req.method==='GET',head=req.method==='HEAD'
 if((get||head)&&!path.startsWith('/api/'))return asset(({'/':'/index.html','/admin':'/admin.html','/account':'/account.html'})[path]||path,req)
 const sql=(q,...args)=>args.length?env.DB.prepare(q).bind(...args):env.DB.prepare(q)
 const all=async(q,...a)=>(await sql(q,...a).all()).results
 const first=(q,...a)=>sql(q,...a).first(),run=(q,...a)=>sql(q,...a).run()
 const plans=async()=>{
 const p={...base};for(const x of await all('SELECT * FROM plans'))p[x.id]=x.price
 return Object.entries(p).map(([id,price])=>({id,price}))
 }
 if(get&&path==='/api/plans')return json(200,await plans())
 const now=Date.now()
 const cookie=name=>(h.get('cookie')||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
 const adminKey='__Host-svpadmin',clientKey='__Host-svpclient'
 const session=async name=>cookie(name)?first('SELECT * FROM sessions WHERE id=? AND expires>?',await sha(cookie(name)),now):null
 const admin=async()=>{const s=await session(adminKey);return s?.customer===0?s:null}
 const authCookie=(k,v)=>({'Set-Cookie':k+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(v?3600:0)})
 async function start(name,id){
 const token=random()
 await run('INSERT INTO sessions VALUES(?,?,?,?)',await sha(token),id,random(),now+3600000)
 return json(200,{},authCookie(name,token))
 }
 async function gallery(privateView=false){
 const map=new Map(Object.entries(catalog).map(([id,x])=>[id,{id,original:true,title:x.title,english:x.en,category:x.category,visible:1,alternate:!!x.poster,mime:x.poster?'video/mp4':'image/jpeg'}]))
 const uploads=[]
 for(const m of await all('SELECT * FROM media ORDER BY rowid DESC')){
 if(m.removed||(!privateView&&!m.visible)){map.delete(m.id);continue}
 if(map.has(m.id)){const old=map.get(m.id);map.set(m.id,{...old,...m,english:old.title===m.title?old.english:m.title})}
 else uploads.push(m)
 }
 return [...uploads,...map.values()]
 }
 if(get&&path==='/api/profile'){
 const s=await session(clientKey)
 const user=s?.customer?await first('SELECT name,email,phone,company FROM customers WHERE id=?',s.customer):null
 return json(200,{user,media:await gallery()})
 }
 if((get||head)&&path.startsWith('/api/file/')){
 const file=path.slice(10),id=file.replace(/\.(jpg|webm)$/,'')
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(id))return json(404)
 const m=await first('SELECT * FROM media WHERE id=?',id)
 if(m?.removed||(m&&!m.visible&&!await admin()))return json(404)
 if(Object.hasOwn(catalog,id)){
 const o=catalog[id]
 if(id!==file&&!o.poster)return json(404)
 return asset('/originals/'+(id===file?o.file:file.endsWith('.jpg')?o.poster:o.file.replace('.mp4','.webm')),req,true)
 }
 if(!m||id!==file)return json(404)
 const obj=await env.BUCKET.get(id,{range:h})
 if(!obj)return json(404)
 const headers={'Content-Type':m.mime,'Accept-Ranges':'bytes','Cache-Control':'private, no-cache'}
 const r=obj.range
 if(r&&r.length!==undefined)headers['Content-Range']='bytes '+r.offset+'-'+(r.offset+r.length-1)+'/'+obj.size
 return new Response(head?null:obj.body,{headers,status:headers['Content-Range']?206:200})
 }

 const storageKey='private/registration-mail-v1'
 async function wrapKey(){
  return crypto.subtle.importKey('raw',Uint8Array.from(env.MAIL_WRAP_KEY.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt','decrypt'])
 }
 async function unseal(record){
  const bytes=Uint8Array.from(record.match(/../g),s=>parseInt(s,16))
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await wrapKey(),bytes.slice(12)))
 }
 async function loadSecret(){
  if(!env.MAIL_WRAP_KEY)return null
  const active=await first("SELECT sealed FROM registration_mail WHERE slot='active'")
  if(active)return unseal(active.sealed)
  try{
   const obj=await env.BUCKET.get(storageKey)
   if(obj)return await unseal(hex(await obj.arrayBuffer()))
  }catch{}
  return null
 }
 async function activate(proof){
  const active=await first("UPDATE OR REPLACE registration_mail SET slot='active',proof=NULL,expires=0 WHERE slot='pending' AND proof=? AND expires>? RETURNING sealed",proof,Date.now())
  if(!active)return json(409)
  const verified=await loadSecret()
  if(!verified||!equal(verified,await unseal(active.sealed)))return json(503)
  return json(200,{enabled:true})
 }
 async function deliver(secret,type,row){
  const endpoint=env.MAIL_ENDPOINT
  if(!endpoint || !/^https:\/\/script[.]google[.]com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint))return false
  const signal=AbortSignal.timeout(20000)
  const payload={secret,type,email:row.email}
  if(type==='studio')Object.assign(payload,{name:row.name,company:row.company,phone:row.phone})
  if(type==='studio'&&row.request){
   // Existing Apps Script uses the studio template. New templates can use the structured fields.
   Object.assign(payload,{event:'request',request:row.request})
  }
  try{
   let res=await fetch(endpoint,{method:'POST',redirect:'manual',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   for(let n=0;n<4 && [301,302,303,307,308].includes(res.status);n++){
    const target=new URL(res.headers.get('location')||'',res.url||endpoint)
    if(target.origin!=='https://script.googleusercontent.com'||target.username||target.password)return false
    await res.body?.cancel().catch(()=>{})
    res=await fetch(target.href,{method:'GET',redirect:'manual',signal})
   }
   if(!res.ok){console.error('mail response status',res.status);return false}
   const result=JSON.parse((await res.text()).trim())
   return result.success===true
  }catch(err){console.error('mail acknowledgement unavailable',err.name);return false}
 }
 const mailSecret=['/api/admin/content','/api/client/register','/api/retry'].includes(path)?await loadSecret():null
 const configured=!!mailSecret
 async function notifyRequest(id){
  let status='failed'
  try{
   const row=await first("SELECT id,name,email,message,plan,price FROM requests WHERE id=? AND mail_status='queued'",id)
   if(!row)return
   const secret=await loadSecret()
   if(!secret)status='disabled'
   else{
    const title=['الباقة الأساسية','باقة النمو','الباقة المميزة'][Number(row.plan.slice(-1))]
    const planName=row.plan?title+' — '+(row.plan.startsWith('annual')?'عقد سنوي':'عقد شهري'):'استفسار عام'
    const price=row.plan?' — '+row.price+' درهم شهريًا':''
    const label='طلب رقم '+row.id+' — '+planName+price
    const cleanName=row.name.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ')
    const sent=await deliver(secret,'studio',{
      email:row.email,name:cleanName+'\n'+label,
      phone:'غير مطلوب في نموذج الطلب',company:'غير مطلوبة\n\nتفاصيل الطلب كما كتبها العميل:\n'+row.message,
      request:{id:row.id,name:cleanName,plan:planName,monthlyPrice:row.price,message:row.message}
    })
    status=sent?'accepted':'unconfirmed'
   }
  }catch{console.error('Request notification unavailable')}
  await run('UPDATE requests SET mail_status=? WHERE id=?',status,id)
 }
 async function notify(id){
  if(!configured)return
  const row=await first('SELECT id,name,email,company,phone,studio,client FROM customers WHERE id=?',id)
  if(!row)return
  await Promise.all(['studio','client'].map(async k=>{
   const claim=await first("UPDATE customers SET "+k+"=? WHERE id=? AND ("+k+" IN ('queued','failed') OR ("+k+" LIKE 'sending:%' AND CAST(substr("+k+",9) AS INTEGER)<?)) RETURNING id",'sending:'+Date.now(),id,Date.now()-120000)
   if(!claim)return
   const ok=await deliver(mailSecret,k,row)
   await run('UPDATE customers SET '+k+'=? WHERE id=?',ok?'accepted':'failed',id)
  }))
 }
 if(get&&(path==='/api/admin'||path==='/api/admin/content')){
 const s=await admin();if(!s)return json(401)
 const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER)
 if(!Number.isSafeInteger(before))return json(400)
 if(path==='/api/admin')return json(200,{csrf:s.csrf,plans:await plans(),orders:await all('SELECT * FROM requests WHERE id<? ORDER BY id DESC LIMIT 51',before)})
 return json(200,{configured,media:await gallery(true),customers:await all('SELECT id,name,email,phone,company,created,studio,client FROM customers WHERE id<? ORDER BY id DESC LIMIT 51',before)})
 }
 if(req.method!=='POST'||h.get('origin')!==url.origin)return json(403)
 const ip=h.get('cf-connecting-ip')||h.get('x-real-ip')||'shared'
 async function allowed(group,max){
 const bucket=Math.floor(now/600000)
 const key=await sha(group+':'+ip+':'+bucket)
 const v=await first('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits',key,now+1200000)
 if(v.hits===1)ctx.waitUntil(env.DB.batch([sql('DELETE FROM limits WHERE expires<?',now),sql('DELETE FROM sessions WHERE expires<?',now)]))
 return v.hits<=max
 }
 const publicPost=['/api/request','/api/login','/api/client/register','/api/client/login','/api/client/logout'].includes(path)
 if(!publicPost){
 const a=await admin()
 if(!a||!equal(a.csrf,h.get('x-csrf-token')))return json(403)
 }
 const validMeta=(title,c)=>typeof title==='string'&&title.trim().length&&title.length<=100&&[1,2,3,4].includes(c)
 if(path==='/api/upload'){
 let title
 try{title=decodeURIComponent(h.get('x-title')||'').trim()}catch{return json(400)}
 const cat=Number(h.get('x-category')),mime=h.get('content-type'),size=Number(h.get('content-length'))
 if(!validMeta(title,cat)||!['image/jpeg','image/png','image/webp','video/mp4'].includes(mime))return json(400)
 if(!req.body||size<32||size>(mime==='video/mp4'?100:10)*1048576)return json(413)
 if((await first('SELECT COALESCE(sum(size),0) total FROM media WHERE removed=0')).total+size>2147483648)return json(507)
 const id=crypto.randomUUID()
 await env.BUCKET.put(id,req.body)
 const sample=await env.BUCKET.get(id,{range:{offset:0,length:32}})
 const bytes=new Uint8Array(await sample.arrayBuffer()),str=new TextDecoder().decode(bytes)
 const detected=hex(bytes.slice(0,3))==='ffd8ff'?'image/jpeg':hex(bytes.slice(0,8))==='89504e470d0a1a0a'?'image/png':str.startsWith('RIFF')&&str.slice(8,12)==='WEBP'?'image/webp':str.slice(4,8)==='ftyp'?'video/mp4':''
 if(detected!==mime){await env.BUCKET.delete(id);return json(415)}
 await run('INSERT INTO media(id,mime,title,category,size) VALUES(?,?,?,?,?)',id,mime,title,cat,size)
 return json(201,{id})
 }
 if(h.get('content-type')?.split(';')[0]!=='application/json'||Number(h.get('content-length'))>8192)return json(400)
 let b
 try{const raw=await req.text();if(raw.length>8192)return json(413);b=JSON.parse(raw)}catch{return json(400)}
 if(!b||typeof b!=='object')return json(400)
 const clean=k=>typeof b[k]==='string'?b[k].trim():''
 const name=clean('name'),email=clean('email').toLowerCase(),phone=clean('phone'),company=clean('company'),message=clean('message'),plan=clean('plan')

 if(path==='/api/mail/setup'){
  if(!await allowed(path,5))return json(429)
  const secret=clean('secret')
  if(!/^[a-f0-9]{64}$/.test(secret)||!env.MAIL_WRAP_KEY)return json(400)
  if(secret.startsWith('c0de5ab1'))return activate(await sha(secret))
  if(equal(await loadSecret(),secret))return json(200,{enabled:true})
  const code='c0de5ab1'+random().slice(8)
  const proof=await sha(code)
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await wrapKey(),enc.encode(secret))
  const sealed=hex(new Uint8Array([...iv,...new Uint8Array(data)]))
  await run("INSERT OR REPLACE INTO registration_mail VALUES ('pending',?,?,?)",sealed,proof,now+900000)
  const saved=await first("SELECT sealed FROM registration_mail WHERE slot='pending' AND proof=?",proof)
  if(!saved||!equal(await unseal(saved.sealed),secret))return json(503)
  const ok=await deliver(secret,'studio',{email:'studio@example.com',name:'اختبار ربط البريد فقط',phone:'—',company:'SVP Studio — إذا لم يظهر نجاح التفعيل، أدخل الرمز التالي في خانة SVP_MAIL_SECRET خلال 15 دقيقة في لوحة الإدارة. لا تشاركه مع أي شخص. فقط إذا طلبت هذا الاختبار بنفسك.\n'+code})
  if(ok)return activate(proof)
  return json(422,{enabled:false,reason:'confirmation_required'})
 }
 if(path==='/api/request'){
 if(!await allowed(path,8))return json(429)
 if(name.length<2||name.length>80||!address(email)||message.length<3||message.length>1500||b.consent!==true)return json(400)
 const p=plan?(await plans()).find(x=>x.id===plan):null
 if(plan&&(!p||b.price!==p.price))return json(409)
 const saved=await first("INSERT INTO requests(name,email,message,plan,price,mail_status) VALUES(?,?,?,?,?,'queued') RETURNING id",name,email,message,plan,p?.price??null)
 ctx.waitUntil(notifyRequest(saved.id).catch(()=>console.error('Request notification status unavailable')))
 return json(201)
 }
 if(path==='/api/login'){
 if(!await allowed(path,8))return json(429)
 if(!env.STUDIO_ADMIN||!equal(await sha(clean('password')),await sha(env.STUDIO_ADMIN)))return json(401)
 return start(adminKey,0)
 }
 if(path==='/api/logout'||path==='/api/client/logout'){
 const k=path==='/api/logout'?adminKey:clientKey
 await run('DELETE FROM sessions WHERE id=?',await sha(cookie(k)||''))
 return json(200,{},authCookie(k,''))
 }
 if(path==='/api/client/register'||path==='/api/client/login'){
 const reg=path.endsWith('register')
 if(!await allowed(path,reg?5:10))return json(429)
 if(!address(email)||typeof b.password!=='string'||b.password.length<12||b.password.length>128)return json(400)
 if(reg&&(name.length<2||name.length>80||company.length>100||/[\x00-\x1f]/.test(name+company)||!/^\+?\d{7,15}$/.test(phone)||b.consent!==true))return json(400)
 const existing=await first('SELECT id,salt,hash FROM customers WHERE email=?',email)
 const salt=existing?.salt||random(),hash=await derive(b.password,salt)
 if(reg){
 if(existing)return json(409)
 const row=await first('INSERT OR IGNORE INTO customers(name,email,phone,company,salt,hash) VALUES(?,?,?,?,?,?) RETURNING id',name,email,phone,company,salt,hash)
 if(!row)return json(409)
 if(configured)ctx.waitUntil(notify(row.id))
 return json(201,{configured})
 }
 if(!existing||!equal(hash,existing.hash))return json(401)
 return start(clientKey,existing.id)
 }
 if(path==='/api/retry'&&configured&&Number.isSafeInteger(b.id)){ctx.waitUntil(notify(b.id));return json(200)}
 if(path==='/api/price'&&Object.hasOwn(base,clean('id'))&&Number.isSafeInteger(b.price)&&b.price>0&&b.price<=1000000)await run('INSERT OR REPLACE INTO plans VALUES(?,?)',b.id,b.price)
 else if(path==='/api/status'&&Number.isSafeInteger(b.id)&&['new','contacted','closed'].includes(b.status))await run('UPDATE requests SET status=? WHERE id=?',b.status,b.id)
 else if(path==='/api/delete'&&Number.isSafeInteger(b.id))await run('DELETE FROM requests WHERE id=?',b.id)
 else if(['/api/media/edit','/api/media/delete'].includes(path)){
 const id=clean('id'),orig=Object.hasOwn(catalog,id)?catalog[id]:null
 const m=await first('SELECT * FROM media WHERE id=?',id)
 if((!orig&&!m)||m?.removed)return json(404)
 if(orig&&!m)await run('INSERT OR IGNORE INTO media(id,mime,title,category) VALUES(?,?,?,?)',id,orig.poster?'video/mp4':'image/jpeg',orig.title,orig.category)
 if(path.endsWith('delete')){
 await run('UPDATE media SET removed=1 WHERE id=?',id)
 if(!orig)await env.BUCKET.delete(id)
 }else if(validMeta(b.title,b.category)&&typeof b.visible==='boolean')await run('UPDATE media SET title=?,category=?,visible=? WHERE id=?',b.title.trim(),b.category,+b.visible,id)
 else return json(400)
 }else return json(400)
 await run('INSERT INTO audit(event) VALUES(?)',path+' '+b.id)
 return json(200)
}
export default {async fetch(req,env,ctx){
 try{
 const res=await route(req,env,ctx)
 res.headers.set('X-Content-Type-Options','nosniff')
 res.headers.set('Referrer-Policy','no-referrer')
 res.headers.set('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 return res
 }catch(e){console.error('Request failed',e.name);return json(500)}
}}
