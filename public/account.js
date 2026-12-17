import {motion,watchMotion} from './motion.js'
document.querySelector('.ambient').innerHTML=motion
watchMotion()
import {initialLanguage,remember,swap} from './swap.js'
let switching=false
const main=document.querySelector('main')
let ar=initialLanguage()
const tr=(x,y)=>ar?x:y
let signup=true
async function api(action,b){
 return fetch('/api/client/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
}
async function render(notice=''){
 document.documentElement.lang=tr('ar','en')
 document.documentElement.dir=tr('rtl','ltr')
 const {user}=await (await fetch('/api/profile')).json()
 main.innerHTML=`<header><a class="logo" href="/">SVP Studio</a>${swap(ar,switching)}</header><section class="account"><small>SVP STUDIO / DUBAI</small><h2>${user?tr('حسابي','My account'):signup?tr('إنشاء حساب','Create an account'):tr('تسجيل الدخول','Sign in')}</h2><div id="panel"></div><output role="status"></output></section>`
 if(switching){document.querySelector('#lang').focus({preventScroll:true});switching=false}
 document.querySelector('#lang').onclick=async()=>{
  const fields=Array.from(main.querySelectorAll('input'),el=>[el.name,el.value,el.checked])
  ar=!ar;remember(ar);switching=true;await render()
  for(const [name,value,checked] of fields){const el=main.querySelector('input[name="'+name+'"]');if(el){el.value=value;el.checked=checked}}
 }
 const panel=document.querySelector('#panel'),out=document.querySelector('output')
 out.textContent=notice
 if(user){
 panel.innerHTML=`<p></p><div class="row"><a class="btn" href="/?lang=${ar?'ar':'en'}#packages">${tr('تصفح الباقات','Browse packages')}</a><button>${tr('خروج','Sign out')}</button></div>`
 panel.querySelector('p').textContent=[user.name,user.email,user.phone,user.company].filter(Boolean).join(' · ')
 panel.querySelector('button').onclick=async()=>{if((await api('logout',{})).ok){signup=false;render()}}
 return
 }
 panel.innerHTML=`<form>${signup?`<label>${tr('الاسم الكامل','Full name')}<input name="name" autocomplete="name" required minlength="2" maxlength="80"></label>
 <label>${tr('رقم الهاتف مع كود الدولة','Phone with country code')}<input name="phone" type="tel" dir="ltr" placeholder="+971…" autocomplete="tel" required maxlength="25"></label>
 <label>${tr('الشركة (اختياري)','Company (optional)')}<input name="company" maxlength="100" autocomplete="organization"></label>`:''}
 <label>${tr('البريد الإلكتروني','Email')}<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
 <label>${tr('كلمة المرور','Password')}${signup?' <small>('+tr('١٢ حرفًا على الأقل','At least 12 characters')+')</small>':''}<input type="password" name="password" autocomplete="${signup?'new-password':'current-password'}" required minlength="12" maxlength="128"></label>
 ${signup?`<label>${tr('تأكيد كلمة المرور','Confirm password')}<input type="password" name="confirm" autocomplete="new-password" required></label><label><input name="consent" type="checkbox" required> ${tr('أوافق على حفظ بياناتي لدى الاستوديو وإرسال بيانات التواصل لبريده عند تفعيل الخدمة.','I agree to the studio storing my contact details and receiving them by email when the service is enabled.')}</label><br>`:''}
 <button type="submit">${signup?tr('إنشاء حساب','Register'):tr('دخول','Sign in')}</button> <button type="button">${signup?tr('عندي حساب','Already registered?'):tr('حساب جديد','Create account')}</button></form>`
 panel.querySelector('[type=button]').onclick=()=>{signup=!signup;render()}
 panel.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const form=e.currentTarget,b=Object.fromEntries(new FormData(form)),btn=form.querySelector('[type=submit]')
 if(signup){
 if(b.password!==b.confirm){out.textContent=tr('كلمتا المرور غير متطابقتين','Passwords do not match');return}
 delete b.confirm;b.consent=true;b.phone=b.phone.replace(/[ ()-]/g,'')
 }
 btn.disabled=true
 try{
 const r=await api(signup?'register':'login',b)
 if(r.ok){
 const created=signup;signup=false
 const data=await r.json()
 await render(created?(data.configured?tr('تم التسجيل. جارٍ إرسال التأكيد إلى بريدك. تقدر تسجل دخول دلوقتي.','Registered. Confirmation queued. You can now sign in.'):tr('تم إنشاء الحساب. إرسال التأكيد بالبريد غير مفعّل حاليًا.','Account created. Confirmation emails are currently unavailable.')):'')
 }else out.textContent=({409:tr('الإيميل مسجّل بالفعل. جرّب الدخول.','Already registered. Try signing in.'),429:tr('حاول لاحقًا','Try again later'),401:tr('راجع البريد وكلمة المرور','Invalid credentials'),503:tr('التسجيل غير متاح مؤقتًا','Registration temporarily unavailable')})[r.status]||tr('راجع البيانات ورقم الهاتف (٧ إلى ١٥ رقمًا بالإنجليزية).','Check details and phone (7–15 digits).')
 }catch{out.textContent=tr('تعذر الاتصال','Connection failed')}finally{btn.disabled=false}
 }
}
render()
