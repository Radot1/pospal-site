(()=>{
 const h=document.querySelector('#classic-head'), f=document.querySelector('#classic-foot')
 if(!h||!f)return
 const menu=h.querySelector('details'),toggle=menu.querySelector('summary'),root=document.documentElement
 const groups=[...f.querySelectorAll('.cc-group')]
 const narrow=matchMedia('(max-width:44em)')
 function groupLayout(){
  for(const g of groups){
   const heading=g.querySelector('h3'),nav=g.querySelector('nav'),details=g.querySelector('details')
   if(narrow.matches&&!details){
    const box=document.createElement('details'),summary=document.createElement('summary')
    summary.textContent=heading.textContent
    heading.hidden=true
    box.append(summary,nav);g.append(box)
   }else if(!narrow.matches&&details){
    heading.hidden=false;g.append(nav);details.remove()
   }
  }
 }
 narrow.addEventListener('change',groupLayout);groupLayout()
 // Match the QR page's platform decision, including non-Windows computers.
 const phone=/Android|iPhone|iPad/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&navigator.platform==='MacIntel'
 root.classList.toggle('cc-handoff',phone||root.classList.contains('handoff'))
 let previous=''
 function fit(){
  const bar=h.querySelector('.cc-bar'), wide=h.querySelector('.cc-wide')
  const key=[bar.clientWidth,getComputedStyle(bar).fontSize,root.classList.contains('cc-handoff')].join()
  if(key!==previous){
   previous=key;h.classList.remove('cc-compact')
   if(wide.offsetWidth&&(bar.scrollWidth>bar.clientWidth+1||[...wide.children].some(a=>a.offsetHeight>46)||h.querySelector('.cc-btn-primary').offsetHeight>48))h.classList.add('cc-compact')
   if(wide.offsetWidth)menu.open=false
  }
  root.style.setProperty('--cc-offset',getComputedStyle(h).position==='sticky'?h.offsetHeight+'px':'0px')
 }
 if(window.ResizeObserver)new ResizeObserver(fit).observe(h)
 else window.addEventListener('resize',fit)
 document.fonts.ready.then(()=>{previous='';fit()});fit()
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;toggle.focus()}})
 for(const evt of ['click','focusin']) document.addEventListener(evt,e=>{if(menu.open&&!menu.contains(e.target))menu.open=false})
 menu.addEventListener('toggle',()=>{if(menu.open){menu.querySelector('nav').scrollTop=0;if(h.getBoundingClientRect().top<0)h.scrollIntoView()}})
 h.querySelectorAll('[href="#classic-support"]').forEach(a=>a.onclick=e=>{
  e.preventDefault();menu.open=false
  const support=f.querySelector('#classic-support')
  scrollTo(0,scrollY+f.getBoundingClientRect().top-(getComputedStyle(h).position==='sticky'?h.offsetHeight:0))
  support.focus({preventScroll:true})
 })
 f.querySelector('[href="#classic-head"]').onclick=e=>{e.preventDefault();scrollTo(0,0);h.querySelector('.cc-logo').focus({preventScroll:true})}
 f.querySelector('[data-pospal-cookie-settings]').onclick=e=>{if(window.POSPALConsent?.openSettings){e.preventDefault();window.POSPALConsent.openSettings()}}
 for(const img of f.querySelectorAll('.directory-badges-list img[alt]:not([alt=""])')){
  function fallback(){
   img.hidden=true
   img.parentElement.classList.add('cc-fallback')
   img.after(new URL(img.parentElement.href).hostname.replace(/^www\./,''))
  }
  if(img.complete&&!img.naturalWidth)fallback()
  else img.addEventListener('error',fallback,{once:true})
 }
 const copy=f.querySelector('.cc-address button'),status=f.querySelector('[role=status]'),email=f.querySelector('[href^="mailto:"]')
 copy.hidden=false
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(email.textContent);status.textContent='Αντιγράφηκε'}
  catch{getSelection().selectAllChildren(email);status.textContent='Επίλεξε Αντιγραφή'}
  setTimeout(()=>status.textContent='',2600)
 }
 // The QR page owns its save-link actions and consent-gated events.
 document.querySelectorAll('.cc-share:not(.save-link)').forEach(button=>button.onclick=async()=>{
  const url='https://pospal.gr/guides/windows-installation/'
  if(navigator.share)try{await navigator.share({title:'POSPal',url});return}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);button.textContent='Αντιγράφηκε';setTimeout(()=>button.textContent='Στείλε οδηγίες',2400)}
  catch{prompt('Αντέγραψε τον σύνδεσμο',url)}
 })
})()
