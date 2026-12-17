export function initialLanguage(){
 try{return (new URLSearchParams(location.search).get('lang')||localStorage.getItem('svp-lang'))!=='en'}catch{return true}
}
export function remember(ar){
 const lang=ar?'ar':'en'
 try{localStorage.setItem('svp-lang',lang)}catch{}
 try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}catch{}
}
export function swap(ar,animate=false){
 return `<button id="lang" type="button" class="swap ${animate?'swapping':''}" dir="ltr" role="switch" aria-checked="${ar}" aria-label="${ar?'التبديل إلى الإنجليزية':'Switch to Arabic'}"><span>EN</span><span>عربي</span></button>`
}
