import {motion,watchMotion} from './motion.js'
import {initialLanguage,remember,swap} from './swap.js'
let switching=false
const main=document.querySelector('main')
const get=async path=>(await fetch(path)).json()
const [D,plans,profile]=await Promise.all(['/D.json','/api/plans','/api/profile'].map(get))
const prices=Object.fromEntries(plans.map(p=>[p.id,p.price]))
let ar=initialLanguage(),period='monthly',category=0,selected='',draft={}
const tr=(a,e)=>ar?a:e
const map=(items,fn)=>items.map(fn).join('')
const money=n=>n.toLocaleString('en-US')
const button=(label,active)=>`<button class="${active?'active':''}" aria-pressed="${active}">${label}</button>`
const $=s=>document.querySelector(s)
function render(){
 const lang=tr('ar','en'),t=D[lang]
 document.documentElement.lang=lang
 document.documentElement.dir=tr('rtl','ltr')
 const cards=items=>`<div class="grid">${map(items,(x,i)=>`<article><small>0${i+1}</small><h3>${x.name||x.label||x.title}</h3><p>${x.desc||x.text}</p></article>`)}</div>`
 main.innerHTML=`<header><a class="logo" href="/" dir="ltr">SVP Studio</a><nav>${map(['about','services','work','packages','contact'],(x,i)=>`<a href="#${x}">${[t.navAbout,t.navServices,t.navWork,t.navPackages,t.navCta][i]}</a>`)}</nav><a class="btn" href="/account?lang=${lang}">${profile.user?tr("حسابي","My account"):tr("تسجيل / دخول","Register / Sign in")}</a>${swap(ar,switching)}</header>
 <section class="hero">${motion}<small>${t.eyebrow} &nbsp; / &nbsp; ${t.tagB}</small><h1>${t.h1a}<br>${t.h1b}</h1><div class="row"><a class="btn active" href="#work">${t.heroBtn1}</a><a class="btn" href="#contact">${t.heroBtn2}</a></div></section>
 <section id="about"><small>01 / ${t.aboutLabel}</small><div class="half"><h2>${t.aboutTitle}</h2><p>${t.aboutText}</p></div><h3>${t.whyLabel}</h3>${cards(t.why)}</section>
 <section id="services"><small>02 / ${t.servicesLabel}</small><h2>${t.servicesTitle}</h2><p>${t.servicesSub}</p>${cards(t.services)}</section>
 <section id="work"><small>03 / ${t.workLabel}</small><h2>${t.workTitle}</h2><div class="tabs row" id="filters"></div><div class="gallery"></div></section>
 <section><small>04 / ${t.approachLabel}</small><h2>${t.approachTitle}</h2>${cards(t.steps)}</section>
 <section id="packages"><small>05 / ${t.packagesLabel}</small><h2>${t.packagesTitle}</h2><div id="offers"></div></section>
 <section id="contact" class="half"><div><small>06 / ${t.navCta}</small><h2>${t.contactTitle}</h2><a href="mailto:studio@example.com">studio@example.com</a></div>
 <form><label>${tr('الاسم','Name')}<input name="name" autocomplete="name" required minlength="2" maxlength="80"></label><label>${t.emailLabel}<input type="email" name="email" autocomplete="email" required maxlength="254"></label>
 <label>${t.packagesLabel}<select name="plan"><option value="">${tr('استفسار عام','General inquiry')}</option>${map(['monthly','annual'],k=>map(t[k],(p,i)=>`<option value="${k+i}">${k==='monthly'?t.tabMonthly:t.tabAnnual} · ${p.name} · ${money(prices[k+i])} ${t.unit}</option>`))}</select></label>
 <label>${tr('تفاصيل المشروع','Project brief')}<textarea rows="4" name="message" required minlength="3" maxlength="1500"></textarea></label>
 <label><input type="checkbox" required name="consent"> ${tr('أوافق على حفظ بياناتي لدى الاستوديو للتواصل معي بخصوص الطلب.','I agree to the studio storing my details to respond to this request.')}</label><br>
 <button type="submit">${tr('إرسال الطلب','Send request')}</button><output role="status"></output></form></section>
 <footer><span dir="ltr">© SVP Studio</span><span>${t.footer}</span><div class="footer-actions"><button type="button" id="motion-switch"></button><a class="admin-link" href="/admin?lang=${lang}" aria-label="${tr('دخول الإدارة','Admin sign in')}" title="${tr('دخول الإدارة','Admin sign in')}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/></svg></a></div></footer>`
 watchMotion()
 const motionSwitch=$('#motion-switch')
 const classes=document.documentElement.classList
 function syncMotion(){
  const off=classes?.contains('still')
  motionSwitch.textContent=off?tr('تشغيل الحركة','Enable motion'):tr('إيقاف الحركة','Disable motion')
 }
 syncMotion()
 motionSwitch.onclick=()=>{
  const off=classes.toggle('still')
  try{localStorage.setItem('svp-motion',off?'off':'on')}catch{}
  syncMotion()
 }
 const form=$('form')
 for(const k of ['name','email','message'])form.elements[k].value=draft[k]??profile.user?.[k]??''
 form.elements.plan.value=selected
 form.elements.plan.onchange=e=>selected=e.target.value
 if(switching){$('#lang').focus?.({preventScroll:true});switching=false}
 form.elements.consent.checked=!!draft.consent
 $('#lang').onclick=()=>{draft=Object.fromEntries(new FormData(form));ar=!ar;remember(ar);switching=true;render()}
 function gallery(){
 $('#filters').innerHTML=map([t.catAll,t.catCafe,t.catFashion,t.catExpo,tr('أخرى','Other'),tr('فيديوهات','Videos')],(v,i)=>button(v,i===category))
 $('#filters').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(category!==i){category=i;gallery()}})
 const escape=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const grid=$('.gallery')
 grid.innerHTML=map(profile.media.filter(m=>!category||category===m.category||(category===5&&m.mime==='video/mp4')),m=>{
 const caption=escape(ar?m.title:m.english||m.title),src='/api/file/'+m.id
 if(m.mime!=='video/mp4')return `<figure><img src="${src}" loading="lazy" decoding="async" alt="${caption}"><figcaption>${caption}</figcaption></figure>`
 return `<div class="film"><video controls playsinline preload="none" aria-label="${caption}" ${m.alternate?'poster="'+src+'.jpg"':''}><source src="${src}" type="video/mp4">${m.alternate?'<source src="'+src+'.webm" type="video/webm">':''}</video><div class="row"><span>${caption}</span><button type="button">${tr('تشغيل ▶','Play ▶')}</button></div><output role="status"></output></div>`
 })
 for(const card of grid.querySelectorAll('.film')){
  const player=card.querySelector('video'),control=card.querySelector('button'),notice=card.querySelector('output')
  if(!player.addEventListener)continue
  let tried=false
  function fail(){
   const backup=player.querySelector('source[type="video/webm"]')
   if(!tried&&backup){
    tried=true;player.src=backup.src;player.load()
    player.play().catch(()=>{notice.textContent=tr('اضغط تشغيل للمحاولة مرة أخرى','Press Play to retry')})
   }else notice.textContent=tr('تعذر التشغيل. جرّب فيديو MP4 بترميز H.264.','Playback failed. Try an H.264 MP4.')
  }
  player.addEventListener('error',fail)
  player.querySelector('source:last-child').addEventListener('error',fail)
  player.onplay=()=>{for(const other of grid.querySelectorAll('video'))if(other!==player)other.pause();control.textContent=tr('إيقاف مؤقت','Pause');notice.textContent=''}
  player.onpause=()=>control.textContent=tr('تشغيل ▶','Play ▶')
  control.onclick=()=>{if(player.paused)player.play().catch(e=>{if(e.name!=='AbortError')fail()});else player.pause()}
 }
 if(!$('.gallery').innerHTML) $('.gallery').textContent=tr('لا توجد أعمال في هذا القسم بعد.','No work in this category yet.')
 }
 function offers(){
 const annual=period==='annual'
 const discount=t.monthly.every((_,i)=>prices['monthly'+i]*9===prices['annual'+i]*10)
 $('#offers').innerHTML=`<div class="tabs row">${button(t.tabMonthly,!annual)}${button(t.tabAnnual,annual)}</div><p>${annual?(discount?t.introAnnual:tr('عقد لمدة 12 شهرًا.','12-month contract.')):t.introMonthly}</p><div class="grid">${map(t[period],(p,i)=>`<article class="plan"><h3>${p.name}</h3><strong>${money(prices[period+i])}</strong><small>${t.unit}</small><p>${p.tag}</p>${map(p.groups,([title,items])=>`<b>${title}</b><ul>${map(items,x=>`<li>${x}</li>`)}</ul>`)}<button>${t.cta}</button></article>`)}</div><p>${annual?t.noteAnnual:t.noteMonthly}</p>${annual?'':'<h3>'+t.extrasTitle+'</h3>'+map(t.extras,x=>`<div class="line row"><span>${x.name}</span><b>${x.price}</b></div>`)}`
 document.querySelectorAll('#offers .tabs button').forEach((b,i)=>b.onclick=()=>{period=i?'annual':'monthly';offers()})
 document.querySelectorAll('.plan button').forEach((b,i)=>b.onclick=()=>{form.elements.plan.value=selected=period+i;$('#contact').scrollIntoView()})
 }
 gallery();offers()
 form.onsubmit=async e=>{
 e.preventDefault()
 const out=$('output'),btn=form.querySelector('button')
 btn.disabled=true
 try{
 const r=await fetch('/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),consent:form.elements.consent.checked,price:prices[selected]})})
 if(r.ok){form.reset();selected='';draft={};out.textContent=tr('تم استلام طلبك. هنتواصل معاك على الإيميل.','Request received. We will contact you by email.')}
 else out.textContent=r.status===409?tr('السعر اتغير. حدّث الصفحة وراجع السعر.','Refresh to review the updated price.'):r.status===429?tr('حاول بعد ١٠ دقائق.','Try again in 10 minutes.'):tr('راجع البيانات وحاول تاني.','Check your details and retry.')
 }catch{out.textContent=tr('تعذر الاتصال.','Connection failed.')}finally{btn.disabled=false}
 }
}
render()
