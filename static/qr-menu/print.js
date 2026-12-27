function updatePrint(preset,name,logo,[sheet,ink,accent]) {
  const guide=document.querySelector('.guidebook');
  const phone=guide.querySelector('.handset-mark');
  for(const [mode,bg] of [['light','#f8faf7'],['dark','#14241a']]) {
    const mix=readable(bg,accent)?'100%':'43%';
    guide.style.setProperty('--stamp-'+mode,'color-mix(in srgb,'+accent+' '+mix+',var(--ink))');
  }
  const print=readable(sheet,accent) ? accent : fallback(sheet);
  for(const [key,value] of Object.entries({sheet,print,type:readable(sheet,ink)?ink:fallback(sheet),reverse:sheet})) {
    guide.style.setProperty('--'+key,value);
  }
  guide.querySelector('.receipt-name').textContent=name;
  phone.replaceChildren();
  if(preset) {
    phone.innerHTML='<g text-anchor="middle" transform="translate(60 26) scale(.22)">'+preset.type+'</g>';
    return;
  }
  if(logo) {
    const icon=document.createElementNS(phone.namespaceURI,'image');
    for(const [key,value] of Object.entries({x:39,y:14,width:42,height:23,href:logo})) icon.setAttribute(key,value);
    phone.append(icon);
  }
  if(!logo) {
    const label=document.createElementNS(phone.namespaceURI,'text');
    label.setAttribute('x',60);
    label.setAttribute('y',29);
    label.setAttribute('text-anchor','middle');
    label.setAttribute('font-size',name.length>6 ? 8 : 10);
    const words=(name || '').trim().split(/\s+/);
    label.textContent=name && name.length>8 ? words.slice(0,3).map(word=>word[0]).join('').toLocaleUpperCase('el') : name || 'Μενού';
    phone.append(label);
    if(label.getComputedTextLength()>46) {
      label.setAttribute('textLength',46);
      label.setAttribute('lengthAdjust','spacingAndGlyphs');
    }
  }
}

function underlinePromise() {
  const line=document.querySelector('.promise-line');
  for(let i=0;i<36;i++) {
    const square=document.createElement('i');
    square.style.setProperty('--delay',i*15+'ms');
    square.style.setProperty('--rise',((i*7)%11-5)*.11+'em');
    line.append(square);
  }
}

// Trigger on the artwork itself. A partial retreat never restarts a sequence.
function animatePrint() {
  const root=document.documentElement;
  if(!root.classList.contains('print-motion')) return;
  const steps=Array.from(document.querySelectorAll('#setup li > svg'));
  const closing=document.querySelector('.last-word');
  const promise=closing.querySelector('strong span');
  const total=document.querySelector('#total');
  const line=document.querySelector('.promise-line');
  const seam=document.querySelector('.perforation');
  const receipt=total.closest('.limits');
  const active=new Set();
  const letters=new Map();
  let nextStart=0;
  line.classList.add('waiting');

  function reset(item) {
    active.delete(item);
    if(steps.includes(item)) {
      item.parentElement.classList.remove('sending');
      if(!steps.some(step=>active.has(step))) nextStart=0;
    } else if(item===line) line.classList.replace('drawn','waiting');
    else if(item===seam) seam.classList.remove('lit');
    else {
      letters.get(item)?.cancel();
      letters.delete(item);
      (item===promise ? closing : item).classList.remove('playing','signed');
    }
  }

  function play(item) {
    if(active.has(item) || !motion.matches) return;
    active.add(item);
    if(steps.includes(item)) {
      const now=performance.now();
      const delay=Math.max(0,nextStart-now);
      nextStart=now+delay+(item===steps[0]?450:830);
      item.parentElement.style.setProperty('--start',delay+'ms');
      item.parentElement.classList.add('sending');
      return;
    }
    if(item===line) return line.classList.replace('waiting','drawn');
    if(item===seam) return seam.classList.add('lit');
    const ending=item===promise;
    (ending ? closing : item).classList.add('playing');
    if(item.offsetHeight>parseFloat(getComputedStyle(item).lineHeight)*1.5 ||
       (ending && closing.matches(':focus-within'))) return;
    const anim=item.animate([{opacity:0},{opacity:0,offset:.77},{opacity:1}],{
      delay:ending?130:0,duration:ending?940:780,fill:'backwards'
    });
    letters.set(item,anim);
    const accent=getComputedStyle(total).color;
    assembleLetters(item,item.parentElement,anim,ending?originalPalette:[accent,accent,getComputedStyle(total).getPropertyValue('--print').trim()]);
    if(ending) closing.classList.add('signed');
  }

  // On wide screens the price can enter the viewport before the QR has landed.
  let priceVisible=false;
  receipt.addEventListener('qrlanded',()=>{if(priceVisible) play(total)});
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(entry.target===total) {
        priceVisible=entry.intersectionRatio>=.8;
        if(priceVisible && !receipt.classList.contains('landed')) continue;
      }
      if(!entry.isIntersecting) reset(entry.target);
      else if(entry.intersectionRatio>=.8) play(entry.target);
    }
  },{threshold:[0,.8]});
  for(const item of [...steps,line,seam,total,promise]) observer.observe(item);
  closing.addEventListener('focusin',()=>{
    play(promise);
    closing.classList.remove('signed');
    letters.get(promise)?.cancel();
  });
  motion.addEventListener('change',()=>{
    if(!motion.matches) {
      for(const item of active) reset(item);
      observer.disconnect();
      line.classList.remove('waiting');
      root.classList.remove('print-motion');
    }
  },{once:true});
}

function startPrint(unpin){
  document.documentElement.classList.add('print-ready');
  document.fonts.ready.then(()=>{placeCode();animatePrint()});
  underlinePromise();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.querySelector('.stage');
  const souvenir=document.querySelector('.souvenir');
  const source=souvenir.querySelector('.code');
  const table=document.querySelector('#day-31');
  const caption=table.querySelector('#receipt-hint');
  const note=souvenir.querySelector('.scan-note');
  const target=source.cloneNode(true);
  target.removeAttribute('style');
  target.className='table-code';
  target.hidden=true;
  target.addEventListener('click',()=>source.click());
  const slot=table.querySelector('.receipt-code');
  const receipt=table.querySelector('.limits');
  target.setAttribute('aria-describedby','receipt-hint');
  slot.append(target);
  const seam=table.querySelector('.perforation');
  for(let i=0;i<28;i++) {
    const square=document.createElement('i');
    square.style.setProperty('--delay',i*20+'ms');
    seam.append(square);
  }
  let frame=0, docked=false;
  function revealPaper(progress) {
    receipt.style.setProperty('--border-in',smooth(progress/.36));
    receipt.style.setProperty('--seam-in',smooth((progress-.06)/.38));
    receipt.style.setProperty('--heading-in',smooth((progress-.11)/.4));
    receipt.style.setProperty('--settle',smooth((progress-.18)/.42));
  }
  const smooth=x=>{const s=Math.max(0,Math.min(1,x));return s*s*(3-2*s)};
  // The sticky stage starts moving up exactly when the cafe camera stops.
  function placeCode() {
    const tracking=stage.parentElement.classList.contains('tracking') && !reduced.matches;
    const inset=tracking ? parseFloat(getComputedStyle(stage).top) : 0;
    const travel=tracking ? inset-stage.getBoundingClientRect().top : 0;
    const flying=travel>0;
    const show=flying || !tracking;
    const previous=show?source:target;
    const transfer=target.hidden===show && document.activeElement===previous;
    if(show && target.hidden) target.hidden=false;
    if(!flying) source.style.visibility='';
    if(transfer) (show?target:source).focus({preventScroll:true});
    if(!show && !target.hidden) target.hidden=true;
    if(flying) source.style.visibility='hidden';
    note.style.visibility=show?'hidden':'';
    caption.style.visibility=show?'visible':'';
    docked=false;
    if(!show) {
      receipt.classList.remove('landed');
      revealPaper(0);
      receipt.style.setProperty('--named',0);
      return;
    }
    // Hold the QR at its last camera position until the moving paper catches it.
    let dx=0,dy=0,scale=1,progress=1;
    if(flying && travel<innerHeight*1.6) {
      const from=source.getBoundingClientRect(),to=slot.getBoundingClientRect();
      const anchor=from.top+travel+from.height/2;
      const remaining=to.top+to.height/2-anchor;
      const distance=remaining+travel;
      // Finish the handoff within the receipt anchor, even on a short laptop screen.
      const landing=Math.max(1,Math.min(distance,travel+table.getBoundingClientRect().top-inset));
      progress=travel/landing;
      const t=smooth(progress);
      dy=-Math.max(0,remaining)*(1-smooth((progress-.64)/.36));
      dx=(from.left+from.width/2-to.left-to.width/2)*(1-t);
      scale+=(from.width/to.width-1)*(1-t);
    }
    docked=flying && progress>=1;
    revealPaper(progress);
    receipt.style.setProperty('--named',smooth(1+dy/12));
    if(dy < -1) receipt.classList.remove('landed');
    else if(!receipt.classList.contains('landed')) {
      receipt.classList.add('landed');
      receipt.dispatchEvent(new Event('qrlanded'));
    }
    target.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
    caption.style.transform='translate('+dx+'px,'+(dy+(scale-1)*slot.offsetHeight/2)+'px)';
  }
  function check() {
    frame=0;
    placeCode();
  }
  function schedule() {
    if(!frame) frame=requestAnimationFrame(check);
  }
  new ResizeObserver(schedule).observe(table);
  addEventListener('scroll',()=>{
    const end=unpin();
    // Always handle the first reverse frame back across the seam.
    if(end!=null && scrollY<end-1 && target.hidden) return;
    if(end!=null && scrollY>end+innerHeight*1.6 && docked) return;
    schedule();
  },{passive:true});
  addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  document.fonts.ready.then(schedule);
}
