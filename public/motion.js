// A static light pattern moves as one layer, without per-frame SVG filters.
export const motion=`<div aria-hidden="true" data-fx="0">
<svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" class="ribbons">
<defs><linearGradient id="silver"><stop stop-color="#ddd" stop-opacity=".06"/><stop offset=".27" stop-color="#eee" stop-opacity=".56"/><stop offset=".52" stop-color="#999" stop-opacity=".05"/><stop offset=".88" stop-color="#fff" stop-opacity=".76"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>
<path id="wave" d="M-100 620 C 300 120,640 920,1020 320 S 1500 200 1620 520"/>
<path id="arc" d="M-100 240 C 220 540,520 -80,920 420 S 1400 720 1620 320"/></defs>
<g stroke="url(#silver)" fill="none">
<use href="#wave" stroke-width="34" opacity=".055"/><use href="#wave" stroke-width="12" opacity=".14"/><use href="#wave" class="trail t1" stroke-width="3"/>
<use href="#arc" stroke-width="24" opacity=".07"/><use href="#arc" stroke-width="1.8" opacity=".68"/>
<path d="M-100 720 C400 300,800 800,1100 200 S1500 500 1620 100" opacity=".42"/></g></svg></div>`
let observer
export function watchMotion(){
 if(typeof IntersectionObserver==='undefined')return
 observer?.disconnect()
 const target=document.querySelector('[data-fx="0"]')
 if(!target)return
 let onscreen=true
 function update(){target.classList.toggle('paused',document.hidden||!onscreen)}
 observer=new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;update()})
 observer.observe(target)
 document.onvisibilitychange=update
 update()
}
try{document.documentElement.classList.toggle('still',localStorage.getItem('svp-motion')==='off')}catch{}
