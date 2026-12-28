// The only variant-specific behaviour is the entrance to the illustration.
(() => {
  const variant=document.documentElement.dataset.variant;
  const room=document.querySelector('.cafe');
  const cover=document.createElement('div');
  cover.className='cafe-reveal';
  cover.setAttribute('aria-hidden','true');
  cover.hidden=true;
  const pixels=variant==='b';
  const layer=document.createElement(pixels?'canvas':'div');
  const replay=document.querySelector('.replay');
  const duration=900;
  room.append(cover);
  if(variant==='a') cover.style.background='var(--surface)';
  else cover.append(layer);

  // Eight tiny, deterministic frames. Nothing is calculated from scroll position.
  const frames=[];
  if(pixels) {
    layer.width=32;
    layer.height=24;
    for(let n=0;n<8;n++) {
      const tile=document.createElement('canvas');
      tile.width=32;
      tile.height=24;
      frames.push(tile);
    }
  } else layer.className='awning';

  function paintFrames() {
    const css=getComputedStyle(room);
    const paper=css.getPropertyValue('--surface').trim();
    const ink=[css.getPropertyValue('--accent').trim(),'#35ad79','#e6ab37','#3e64bf'];
    frames.forEach((frame,n)=>{
      const ctx=frame.getContext('2d');
      ctx.clearRect(0,0,32,24);
      for(let j=0;j<24;j++) for(let i=0;i<32;i++) {
        const seed=((i*37+j*71+i*j*11)%101)/101;
        const edge=Math.hypot(i-15.5,j-11.2)+seed*4;
        const distance=edge-n*3;
        if(distance<0) continue;
        ctx.fillStyle=distance<2.8 && seed>.38 ? ink[(i+j)%4] : paper;
        ctx.fillRect(i,j,1,1);
      }
    });
  }

  let raf=0, shutter, played=false, start=null, last=-1;
  function clearCover() {
    cancelAnimationFrame(raf);
    shutter?.cancel();
    shutter=null;
    cover.hidden=true;
  }
  function showFrame(n) {
    const ctx=layer.getContext('2d');
    ctx.clearRect(0,0,32,24);
    ctx.drawImage(frames[n],0,0);
    last=n;
  }
  function tick(now) {
    // Use the browser's frame clock throughout. Its first timestamp can
    // precede the click handler's performance.now() on a busy device.
    start ??= now;
    const n=Math.floor((now-start)*frames.length/duration);
    if(n>=frames.length) return clearCover();
    if(n!==last) showFrame(n);
    raf=requestAnimationFrame(tick);
  }
  function reveal() {
    if(variant==='a') {
      // Brief reset, then the baseline café returns in one frame.
      pause=setTimeout(clearCover,300);
    } else if(pixels) {
      paintFrames();
      showFrame(0);
      start=null;
      raf=requestAnimationFrame(tick);
    } else {
      shutter=layer.animate([{transform:'translateY(0)'},{transform:'translateY(-101%)'}],
        {duration,easing:'steps(8,end)',fill:'forwards'});
      shutter.onfinish=clearCover;
    }
  }

  // Rearm after a complete exit, including a jump over the entire section. Backtracking from the QR never hides a result.
  let armed=false, pause;
  function arm() {
    clearTimeout(pause);
    clearCover();
    armed=variant!=='a' && motion.matches;
    if(!armed) return;
    if(pixels) {
      const ctx=layer.getContext('2d');
      ctx.fillStyle=getComputedStyle(room).getPropertyValue('--surface').trim();
      ctx.fillRect(0,0,32,24);
    }
    cover.hidden=false;
  }
  function skip() {
    clearTimeout(pause);
    armed=false;
    clearCover();
  }
  replay.addEventListener('click',()=>{
    skip();
    if(pixels && room.getBoundingClientRect().top<72) {
      room.scrollIntoView({block:'center',behavior:'instant'});
    }
    cover.hidden=false;
    reveal();
  });
  function onControl(event) {
    if(event.target.closest('input,button,a') && !replay.contains(event.target)) skip();
  }
  dispatch.addEventListener('focusin',onControl);
  dispatch.addEventListener('pointerdown',onControl,{passive:true});
  motion.addEventListener('change',skip);
  // A restored tab can start with the café already in view.
  if(pixels) arm();
  new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(!entry.isIntersecting) {
        played=false;
        previewPrice(false);
        arm();
        continue;
      }
      if(armed && entry.boundingClientRect.top<0) skip();
      if(entry.intersectionRatio>=.45 && armed) {
        clearTimeout(pause);
        armed=false;
        reveal();
      }

      if(entry.intersectionRatio>=.58 && !played) {
        played=true;
        previewPrice(true);
      }
    }
  },{threshold:[0,.45,.58]}).observe(room);
  cafe.setMoment(1,true);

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
