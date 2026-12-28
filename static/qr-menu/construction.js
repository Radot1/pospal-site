// Each strip contains twenty 112 × 64 frames sampled from
// the 1400 × 800 café plan. Transparent pixels expose the live SVG.
(() => {
  const room=document.querySelector('.cafe');
  const cover=document.createElement('div');
  cover.className='cafe-reveal';
  cover.setAttribute('aria-hidden','true');
  cover.hidden=true;
  room.append(cover);
  const view=document.createElement('canvas');
  view.width=112;
  view.height=64;
  cover.append(view);
  const ctx=view.getContext('2d');
  if(!ctx) {
    cafe.setMoment(1,true);
    return;
  }
  const dark=matchMedia('(prefers-color-scheme: dark)');
  const lean=(navigator.deviceMemory<=4 || navigator.hardwareConcurrency<=4);
  const end=20;
  let strip, ready=false, frame=0, position=0, target=0, drawn=-1;
  const enter=.72, center=.58;
  let visible=0, above=false, generation=0, resume, interacted=false;
  function paint(value) {
    const stride=lean ? 2 : 1;
    const index=Math.floor(value/stride)*stride;
    if(index===drawn) return;
    drawn=index;
    cover.hidden=index===end;
    if(cover.hidden) return;
    ctx.clearRect(0,0,112,64);
    if(index===0 || !ready) {
      ctx.fillStyle=dark.matches ? '#1c3124' : '#f9f8f2';
      ctx.fillRect(0,0,112,64);
    } else ctx.drawImage(strip,0,index*64,112,64,0,0,112,64);
  }
  function stop(value) {
    clearTimeout(resume);
    cancelAnimationFrame(frame);
    frame=0;
    target=position=value;
    paint(position);
    cafe.setMoment(1,value===end);
    if(visible>=center && value===end) previewPrice(true);
    else previewPrice(false);
  }
  function play(to) {
    if(target===to) return;
    clearTimeout(resume);
    cancelAnimationFrame(frame);
    target=to;
    const from=position;
    const forward=to>from;
    const duration=Math.max(120,Math.abs(to-from)*(forward?65:42));
    cafe.setMoment(1,false);
    previewPrice(false);
    let start;
    function tick(now) {
      start ??= now;
      const t=Math.min(1,(now-start)/duration);
      // Soften the first few blocks and let the last details settle.
      const k=t*(.65+1.05*t-.7*t*t);
      position=from+(to-from)*k;
      if(t===1) {
        stop(to);
        // Never leave an unfinished café on screen when the reader pauses.
        if(to<end && visible>=center) resume=setTimeout(()=>play(end),750);
        return;
      }
      paint(position);
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  // Keep the centre table in view for the reveal. A small overshoot past
  // the top edge still counts as a landing, even on a single wheel jump.
  function update(previous) {
    if(!ready) return;
    if(!motion.matches || interacted) return stop(end);
    if(visible>=enter) {
      play(end);
    } else if(above) {
      if(visible<center && target!==end) stop(end);
      else if(visible>=center) play(end);
    } else if(visible<previous && position>0) {
      play(Math.min(position,visible<.3 ? 4 : visible<center ? 9 : 14));
    } else if(visible>=center && target!==end) {
      // Allow a pause with the centre visible, without firing at the first sliver.
      clearTimeout(resume);
      resume=setTimeout(()=>play(end),400);
    } else if(visible<center) {
      clearTimeout(resume);
    }
    if(visible>=center && position===end) previewPrice(true);
  }
  function reload() {
    const request=++generation;
    ready=false;
    drawn=-1;
    stop(motion.matches && !above ? 0 : end);
    const image=new Image();
    image.src='/static/qr-menu/plan'+(dark.matches?'-dark':'')+'.png?v=1';
    // A slow connection must not keep the illustration hidden.
    const fallback=setTimeout(()=>{
      if(request===generation) stop(end);
    },1200);
    image.decode().then(()=>{
      if(request!==generation) return;
      strip=image;
      ready=true;
      drawn=-1;
      // The timeout exposed the static illustration, not a completed playback.
      stop(0);
      update(0);
    }).catch(()=>{
      if(request!==generation) return;
      stop(end);
    }).finally(()=>clearTimeout(fallback));
  }
  reload();
  dark.addEventListener('change',reload);
  motion.addEventListener('change',()=>{
    if(!ready || !motion.matches) return stop(end);
    stop(0);
    update(0);
  });
  function interact(event) {
    if(event.target.closest('button,input,a')) {
      interacted=true;
      stop(end);
    }
  }
  dispatch.addEventListener('focusin',interact);
  dispatch.addEventListener('pointerdown',interact,{passive:true});
  // Ignore tiny scroll reversals around the trigger. Rearm on a full exit.
  new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const previous=visible;
      visible=entry.intersectionRatio;
      above=entry.boundingClientRect.top<0;
      if(!entry.isIntersecting || !visible) {
        interacted=false;
        if(ready) stop(above || !motion.matches ? end : 0);
        continue;
      }
      update(previous);
    }
  },{threshold:[0,.01,.3,center,enter]}).observe(room);
})();

(() => {
  // The final QR assembles separately. The actual sample image stays intact.
  const source=document.querySelector('.souvenir .code');
  const image=source.querySelector('img');
  const ink=document.createElement('canvas');
  ink.width=ink.height=33;
  ink.setAttribute('aria-hidden','true');
  ink.hidden=true;
  source.append(ink);
  let frame=0, seen=false;
  function finish() {
    cancelAnimationFrame(frame);
    image.style.opacity='';
    ink.hidden=true;
  }
  function assemble() {
    const ctx=ink.getContext('2d');
    const then=performance.now();
    const accent=colors[2].value;
    image.style.opacity=0;
    ink.hidden=false;
    function draw(now) {
      const t=(now-then)/520;
      if(t>=1) return finish();
      ctx.clearRect(0,0,33,33);
      modules.forEach((row,j)=>[...row].forEach((bit,i)=>{
        if(bit!=='1') return;
        const age=t-Math.hypot(i-16,j-16)/32-((i*71+j*53)%19)/85;
        if(age<0) return;
        ctx.fillStyle=age<.12?accent:'#07120b';
        ctx.fillRect(i,j,1,1);
      }));
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) {seen=false;finish()}
    else if(!seen && entry.intersectionRatio>.25) {
      seen=true;
      if(motion.matches && !source.matches(':focus')) assemble();
    }
  },{threshold:[0,.26]}).observe(source);
  source.addEventListener('focus',finish);
  source.addEventListener('pointerdown',finish);
  motion.addEventListener('change',finish);

  // Static receipt in document flow. No pinned-stage geometry or scroll listener.
  document.querySelector('.limits').classList.add('landed');
  const seam=document.querySelector('.perforation');
  for(let i=0;i<28;i++) {
    const dot=document.createElement('i');
    dot.style.setProperty('--delay',i*20+'ms');
    seam.append(dot);
  }
  document.documentElement.classList.add('print-ready');
  underlinePromise();
  document.fonts.ready.then(animatePrint);
})();
