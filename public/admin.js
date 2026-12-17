import {motion,watchMotion} from './motion.js'
document.querySelector('.ambient').innerHTML=motion
watchMotion()
const main=document.querySelector('main')
import {initialLanguage,remember,swap} from './swap.js'
const D=await (await fetch('/D.json')).json()
let ar=initialLanguage()
const tr=(a,e)=>ar?a:e
const bindings=new WeakMap()
function bind(el,fn){
 bindings.set(el,fn)
 el.dataset.translate='1'
 fn(el)
}
function language(animate=false){
 const lang=tr('ar','en')
 document.documentElement.lang=lang
 document.documentElement.dir=tr('rtl','ltr')
 document.title=tr('إدارة الاستوديو','Studio admin')+' · SVP Studio'
 const header=document.querySelector('header')
 header.innerHTML='<a class="logo" dir="ltr" href="/">SVP Studio</a>'+swap(ar,animate)
 const toggle=header.querySelector('#lang')
 toggle.onclick=()=>{ar=!ar;remember(ar);language(true)}
 if(animate)toggle.focus({preventScroll:true})
 bindings.get(main)?.(main)
 main.querySelectorAll('[data-translate]').forEach(el=>bindings.get(el)?.(el))
}
function markup(root,html){
 root.innerHTML=html
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 const texts=[]
 while(walker.nextNode()){
  const node=walker.currentNode,key=node.data.trim()
  if(Object.hasOwn(words,key))texts.push([node,key])
 }
 const attrs=Array.from(root.querySelectorAll('[aria-label]'),el=>[el,el.getAttribute('aria-label')])
 bind(root,()=>{
  for(const [node,key] of texts)node.data=tr(key,words[key])
  for(const [el,key] of attrs)el.setAttribute('aria-label',tr(key,words[key]||key))
 })
}
function text(el,fn){bind(el,node=>{node.textContent=fn()})}
const words={
  "دخول الإدارة": "Admin sign in",
  "كلمة المرور": "Password",
  "دخول": "Sign in",
  "خروج": "Sign out",
  "إدارة الطلبات": "Requests",
  "تعديل الأسعار بالدرهم شهريًا": "Monthly prices in AED",
  "الأحدث": "Newer",
  "الأقدم": "Older",
  "السعر": "Price",
  "حفظ": "Save",
  "الحالة": "Status",
  "جديد": "New",
  "تم التواصل": "Contacted",
  "مغلق": "Closed",
  "حذف": "Delete",
  "معرض الأعمال · إضافة أو إزالة الصور والفيديوهات": "Portfolio · Add or remove photos and videos",
  "صورة أو فيديو": "Photo or video",
  "إلغاء اختيار الملف": "Clear selection",
  "JPG · PNG · WebP حتى 10 MB أو MP4 حتى 100 MB. استخدم فقط مواد تملك حق نشرها.": "JPG, PNG or WebP up to 10 MB, or MP4 up to 100 MB. Only upload work you have permission to publish.",
  "عنوان العمل": "Title",
  "التصنيف": "Category",
  "رفع ونشر": "Upload and publish",
  "العملاء المسجلون · حالة الإيميلات": "Registered clients · Email status",
  "ظاهر للزوار": "Visible to visitors",
  "إزالة من المعرض": "Remove from gallery"
}
language()
const label=id=>!id?tr('استفسار عام','General inquiry'):D[tr('ar','en')][id.slice(0,-1)][Number(id.at(-1))].name+(id.startsWith('annual')?tr(' · سنوية',' · Annual'):tr(' · شهرية',' · Monthly'))
let csrf='',pages=[0]
async function post(path,body={}){
 try{
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(body)})
 if(r.ok)return true
 if(r.status===403)return login()
 alert(r.status===429?tr('حاول بعد ١٠ دقائق','Try again in 10 minutes.'):r.status===401?tr('كلمة المرور غير صحيحة','Incorrect password.'):tr('تعذر الحفظ. راجع البيانات.','Could not save. Check the details.'))
 }catch{alert(tr('تعذر الاتصال','Connection failed.'))}
 return false
}
function login(){
 csrf='';pages=[0]
 markup(main,'<section class="admin login"><small>SVP STUDIO / ADMIN</small><h2>دخول الإدارة</h2><form><label>كلمة المرور <input type="password" required autocomplete="current-password"></label><button type="submit">دخول</button></form></section>')
 document.querySelector('form').onsubmit=async e=>{e.preventDefault();if(await post('login',{password:document.querySelector('input').value}))load()}
}
async function load(){
 const r=await fetch('/api/admin?before='+(pages.at(-1)||''))
 if(!r.ok)return login()
 const data=await r.json()
 csrf=data.csrf
 markup(main,'<section class="admin dashboard"><div class="row"><small>SVP STUDIO / ADMIN</small><button id="exit">خروج</button></div><h2>إدارة الطلبات</h2><details><summary>تعديل الأسعار بالدرهم شهريًا</summary></details><div id="orders"></div><div class="row"><button id="prev">الأحدث</button><button id="next">الأقدم</button></div></section>')

 const mail=document.createElement('details')
 mail.innerHTML='<summary></summary><form><label for="mailKey">SVP_MAIL_SECRET</label><input id="mailKey" type="password" autocomplete="off" required pattern="[a-f0-9]{64}" maxlength="64"><button type="submit"></button><p role="status"></p></form>'
 main.querySelector('#orders').before(mail)
 text(mail.querySelector('summary'),()=>tr('إعداد بريد التسجيل','Registration email setup'))
 const submitMail=mail.querySelector('button'),statusMail=mail.querySelector('p')
 text(submitMail,()=>tr('إرسال اختبار للاستوديو وتفعيل البريد','Send a studio test and enable email'))
 mail.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  if(submitMail.disabled)return
  submitMail.disabled=true
  const input=mail.querySelector('input'),secret=input.value
  input.value=''
  statusMail.textContent=tr('جارٍ اختبار الإرسال…','Testing…')
  try{
   const res=await fetch('/api/mail/setup',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({secret})})
   if(res.ok && (await res.json()).enabled){
    statusMail.textContent=tr('تم تفعيل البريد. راجع رسالة الاختبار في إيميل الاستوديو وحدّث الصفحة.','Enabled. Check the studio inbox and refresh.')
   }else statusMail.textContent=res.status===429?tr('حاول بعد عشر دقائق','Try again in ten minutes'):tr('تعذر التفعيل. راجع المفتاح وصلاحيات السكريبت وتسجيل الدخول.','Check the key, script permissions and login.')
  }catch{statusMail.textContent=tr('تعذر الاتصال','Connection failed')}
  finally{submitMail.disabled=false}
 }
 document.querySelector('#exit').onclick=async()=>{if(await post('logout'))login()}
 for(const p of data.plans){
 const f=document.createElement('form')
 f.className='row line'
 markup(f,'<label></label><input aria-label="السعر" type="number" min="1" max="1000000" required><button type="submit">حفظ</button>')
 text(f.querySelector('label'),()=>label(p.id))
 f.querySelector('input').value=p.price
 f.onsubmit=async e=>{e.preventDefault();if(await post('price',{id:p.id,price:f.querySelector('input').valueAsNumber}))alert(tr('تم حفظ السعر','Price saved.'))}
 document.querySelector('details').append(f)
 }
 content()
 const list=document.querySelector('#orders')
 if(!data.orders.length)text(list,()=>tr('لا توجد طلبات في هذه الصفحة','No requests on this page.'))
 for(const o of data.orders.slice(0,50)){
 const el=document.createElement('article')
 markup(el,'<time></time><h3 dir="auto"></h3><b></b><p dir="auto"></p><div class="row"><select aria-label="الحالة"><option value="new">جديد</option><option value="contacted">تم التواصل</option><option value="closed">مغلق</option></select><button>حذف</button></div>')
 el.querySelector('time').textContent='#'+o.id+' · '+o.created+' UTC'
 el.querySelector('h3').textContent=o.name+' · '+o.email
 text(el.querySelector('b'),()=>label(o.plan)+(o.price?' · '+o.price+tr(' درهم شهريًا',' AED per month'):''))
 el.querySelector('p').textContent=o.message
 const select=el.querySelector('select')
 select.value=o.status
 select.onchange=async()=>{if(await post('status',{id:o.id,status:select.value}))o.status=select.value;else select.value=o.status}
 el.querySelector('button').onclick=async()=>{if(confirm(tr('حذف الطلب نهائيًا؟','Permanently delete this request?'))&&await post('delete',{id:o.id}))load()}
 list.append(el)
 }
 const prev=document.querySelector('#prev'),next=document.querySelector('#next')
 prev.disabled=pages.length===1;next.disabled=data.orders.length<=50
 prev.onclick=()=>{pages.pop();load()}
 next.onclick=()=>{pages.push(data.orders[49].id);load()}
}
load()
setTimeout(()=>location.reload(),3600000)

async function content(){
 const parent=document.querySelector('.admin')
 const box=document.createElement('div')
 parent.querySelector('h2').before(box)
 markup(box,`<details id="media"><summary>معرض الأعمال · إضافة أو إزالة الصور والفيديوهات</summary>
 <form class="upload"><label>صورة أو فيديو<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" required></label>
 <button type="reset">إلغاء اختيار الملف</button><div id="sample"></div><small>JPG · PNG · WebP حتى 10 MB أو MP4 حتى 100 MB. استخدم فقط مواد تملك حق نشرها.</small>
 <label>عنوان العمل<input type="text" required maxlength="100"></label><label>التصنيف<select></select></label>
 <button type="submit">رفع ونشر</button><progress max="100" value="0"></progress><output role="status"></output></form>
 <div class="grid"></div></details>
 <details id="people"><summary>العملاء المسجلون · حالة الإيميلات</summary><p></p><div id="records"></div><div class="row"><button id="newer">الأحدث</button><button id="older">الأقدم</button></div></details>`)
 const categories=[['كافيهات ومطاعم','Cafés and restaurants'],['أزياء','Fashion'],['معارض وفعاليات','Exhibitions and events'],['أخرى','Other']]
 const options=select=>categories.forEach((x,i)=>{const option=new Option('',i+1);select.add(option);text(option,()=>tr(...x))})
 const form=box.querySelector('form'),status=form.querySelector('output'),progress=form.querySelector('progress')
 options(form.querySelector('select'))
 const input=form.querySelector('[type=file]'),sample=box.querySelector('#sample')
 let objectUrl='',ready=false
 function clearSample(){
  sample.replaceChildren()
  if(objectUrl)URL.revokeObjectURL(objectUrl)
  objectUrl='';ready=false;text(status,()=>'');progress.value=0
 }
 form.onreset=clearSample
 input.onchange=()=>{
  clearSample()
  const file=input.files[0]
  if(!file)return
  const video=file.type==='video/mp4'
  if(file.size>(video?100:10)*1048576){text(status,()=>tr('الملف أكبر من الحد المسموح','File exceeds the size limit.'));return}
  const el=document.createElement(video?'video':'img')
  const url=objectUrl=URL.createObjectURL(file)
  const loaded=()=>{if(objectUrl===url){ready=true;text(status,()=>tr('المعاينة جاهزة. راجع الملف قبل النشر.','Preview ready. Check the file before publishing.'))}}
  el.onerror=()=>{if(objectUrl===url){ready=false;text(status,()=>video?tr('الفيديو غير قابل للتشغيل هنا. صدّره بصيغة MP4 بترميز H.264 وجرب تاني.','Cannot play this video. Export an H.264 MP4 and try again.'):tr('تعذر عرض الصورة','Unable to display this image.'))}}
  if(video){el.controls=true;el.preload='auto';el.playsInline=true;el.onloadeddata=()=>{if(el.videoWidth)loaded();else el.onerror()}}
  else el.onload=loaded
  el.src=url;sample.append(el)
 }
 const cursors=[0]
 form.onsubmit=e=>{
 e.preventDefault()
 const file=form.querySelector('[type=file]').files[0],title=form.querySelector('[type=text]').value.trim()
 if(!ready){text(status,()=>tr('انتظر معاينة الملف أو اختار ملف قابل للتشغيل','Wait for the preview or select a playable file.'));return}
 if(!file||!title||file.size>(file.type==='video/mp4'?100:10)*1048576){text(status,()=>tr('راجع العنوان وحجم الملف','Check the title and file size.'));return}
 const xhr=new XMLHttpRequest()
 xhr.open('POST','/api/upload')
 xhr.setRequestHeader('X-CSRF-Token',csrf)
 xhr.setRequestHeader('X-Title',encodeURIComponent(title))
 xhr.setRequestHeader('X-Category',form.querySelector('select').value)
 xhr.setRequestHeader('Content-Type',file.type)
 xhr.upload.onprogress=e=>{if(e.lengthComputable)progress.value=e.loaded/e.total*100}
 const btn=form.querySelector('[type=submit]')
 btn.disabled=true;input.disabled=true;form.querySelector('[type=reset]').disabled=true;text(status,()=>tr('جارٍ الرفع…','Uploading…'))
 xhr.onloadend=()=>{
 btn.disabled=false;input.disabled=false;form.querySelector('[type=reset]').disabled=false
 if(xhr.status===201){form.reset();progress.value=100;text(status,()=>tr('تم النشر في معرض الأعمال','Published to the gallery.'));refresh()}
 else{progress.value=0;text(status,()=>({403:tr('انتهت الجلسة. سجّل الدخول من جديد.','Session expired. Sign in again.'),413:tr('حجم الملف أكبر من الحد.','File too large.'),415:tr('محتوى الملف لا يطابق نوعه.','File contents do not match the file type.'),507:tr('مساحة الوسائط ممتلئة.','Media storage is full.')})[xhr.status]||tr('تعذر الرفع. راجع الصيغة والاتصال.','Upload failed. Check the format and connection.'))}
 }
 xhr.send(file)
 }
 async function refresh(){
 const r=await fetch('/api/admin/content?before='+(cursors.at(-1)||''))
 if(!r.ok)return login()
 const {media,customers,configured}=await r.json()
 const grid=box.querySelector('.grid')
 if(box.querySelector('#media').open){
 grid.replaceChildren()
 for(const item of media){
 const card=document.createElement('article')
 markup(card,'<input type="text" aria-label="عنوان العمل" maxlength="100"><select aria-label="التصنيف"></select><label><input type="checkbox"> ظاهر للزوار</label><div class="row"><button>حفظ</button><button class="remove">إزالة من المعرض</button></div>')
 const video=item.mime==='video/mp4',preview=document.createElement(video?'video':'img')
 if(video){preview.controls=true;preview.preload='none'}else{preview.alt=item.title;preview.loading='lazy';preview.decoding='async'}
 const src='/api/file/'+item.id
 if(video&&item.alternate){
  preview.poster=src+'.jpg'
  for(const [url,type] of [[src,'video/mp4'],[src+'.webm','video/webm']]){
   const source=document.createElement('source');source.src=url;source.type=type;preview.append(source)
  }
 }else preview.src=src
 const info=document.createElement('small')
 text(info,()=>(item.original?tr('من التصميم الأصلي','Original'):tr('مرفوع','Uploaded'))+' · '+(video?tr('فيديو','Video'):tr('صورة','Photo')))
 card.prepend(preview,info)
 const title=card.querySelector('[type=text]'),category=card.querySelector('select'),visible=card.querySelector('[type=checkbox]')
 title.value=item.title;options(category);category.value=item.category;visible.checked=!!item.visible
 const [save,remove]=card.querySelectorAll('button')
 save.onclick=async()=>{if(await post('media/edit',{id:item.id,title:title.value,category:Number(category.value),visible:visible.checked}))text(save,()=>tr('تم الحفظ','Saved'))}
 remove.onclick=async()=>{if(confirm(tr('إزالة «'+item.title+'» من المعرض؟','Remove “'+item.title+'” from the gallery?')+(item.original?'':tr(' سيتم حذف الملف المرفوع نهائيًا.',' This permanently deletes the uploaded file.')))&&await post('media/delete',{id:item.id})){card.remove();text(status,()=>tr('تمت الإزالة من المعرض','Removed from the gallery.'))}}
 grid.append(card)
 }
 }
 const records=box.querySelector('#records')
 records.replaceChildren();bindings.delete(records);delete records.dataset.translate
 text(box.querySelector('#people p'),()=>configured?tr('مقبول يعني أن خدمة الإرسال قبلت الرسالة، ولا يؤكد وصولها لصندوق الوارد.','Accepted means the email provider accepted the message. Delivery to the inbox is unconfirmed.'):tr('البريد غير مفعّل. الرسائل محفوظة في قائمة الانتظار.','Email is not configured. Messages are queued.'))
 const state=k=>({accepted:tr('مقبول','Accepted'),queued:tr('قيد الانتظار','Queued'),failed:tr('فشل','Failed')})[k]
 if(!customers.length)text(records,()=>tr('لا توجد تسجيلات في هذه الصفحة','No registrations on this page.'))
 for(const c of customers.slice(0,50)){
 const item=document.createElement('article')
 markup(item,'<b dir="auto"></b><p></p><small></small>')
 item.querySelector('b').textContent=[c.name,c.company].filter(Boolean).join(' · ')
 item.querySelector('p').textContent=[c.email,c.phone,c.created+' UTC'].join(' · ')
 text(item.querySelector('small'),()=>tr('الاستوديو — ','Studio — ')+state(c.studio)+tr(' · العميل — ',' · Client — ')+state(c.client))
 if(configured&&[c.studio,c.client].some(x=>x!=='accepted')){
 const retry=document.createElement('button')
 text(retry,()=>tr('إرسال الرسائل المعلّقة أو الفاشلة','Send pending or failed emails'))
 retry.onclick=async()=>{if(await post('retry',{id:c.id}))refresh()}
 item.append(retry)
 }
 records.append(item)
 }
 const newer=box.querySelector('#newer'),older=box.querySelector('#older')
 newer.disabled=cursors.length===1;older.disabled=customers.length<=50
 newer.onclick=()=>{cursors.pop();refresh()}
 older.onclick=()=>{cursors.push(customers[49].id);refresh()}
 }
 for(const key of ['#media','#people'])box.querySelector(key).ontoggle=e=>{if(e.target.open)refresh()}
}
