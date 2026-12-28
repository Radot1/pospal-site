// Preview B. Each strip contains twenty 112 × 64 frames sampled from
// the 1400 × 800 café plan. Transparent pixels expose the live SVG.
function buildCafe(room, cover, replay) {
  const view=document.createElement('canvas');
  view.width=112;
  view.height=64;
  cover.append(view);
  const ctx=view.getContext('2d');
  if(!ctx) {
    replay.hidden=true;
    cafe.setMoment(1,true);
    return;
  }
  const dark=matchMedia('(prefers-color-scheme: dark)');
  const lean=(navigator.deviceMemory<=4 || navigator.hardwareConcurrency<=4);
  const end=20;
  let strip, ready=false, frame=0, position=0, target=0, drawn=-1;
  let visible=0, above=false, manual=false, generation=0, resume;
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
    if(visible>=.58 && value===end) previewPrice(true);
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
        if(to<end && visible>=.3) resume=setTimeout(()=>play(end),750);
        return;
      }
      paint(position);
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function reload() {
    const request=++generation;
    ready=false;
    replay.disabled=true;
    drawn=-1;
    stop(motion.matches && !above ? 0 : end);
    const image=new Image();
    image.src='/static/qr-check-7cb9/plan'+(dark.matches?'-dark':'')+'.png?v=1';
    // A slow connection must not keep the illustration hidden.
    const fallback=setTimeout(()=>{
      if(request===generation) stop(end);
    },1200);
    image.decode().then(()=>{
      if(request!==generation) return;
      strip=image;
      ready=true;
      drawn=-1;
      replay.disabled=false;
      if(!motion.matches || above || (visible>0 && position===end)) stop(end);
      else if(visible>=.3) {stop(0);play(end)}
      else stop(0);
    }).catch(()=>{
      if(request!==generation) return;
      stop(end);
      replay.disabled=true;
    }).finally(()=>clearTimeout(fallback));
  }
  reload();
  dark.addEventListener('change',reload);
  motion.addEventListener('change',()=>{manual=false;stop(end)});
  replay.addEventListener('click',()=>{
    if(!ready) return;
    manual=true;
    const box=room.getBoundingClientRect();
    if(box.top<72 || box.bottom>innerHeight) room.scrollIntoView({block:'center',behavior:'instant'});
    stop(0);
    play(end);
  });
  function interact(event) {
    if(event.target.closest('button,input,a') && !replay.contains(event.target)) {
      manual=false;
      stop(end);
    }
  }
  dispatch.addEventListener('focusin',interact);
  dispatch.addEventListener('pointerdown',interact,{passive:true});
  // Follow crossings only. Leave part of the drawing visible if scrolling stops.
  new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const previous=visible;
      visible=entry.intersectionRatio;
      above=entry.boundingClientRect.top<0;
      if(!entry.isIntersecting) {
        manual=false;
        if(ready) stop(above || !motion.matches ? end : 0);
        continue;
      }
      if(!ready) continue;
      if(!motion.matches) {
        if(!manual) stop(end);
        continue;
      }
      if(above) {
        if(!manual && target!==end) stop(end);
      } else if(visible<previous && visible<.85) {
        manual=false;
        play(visible<.3 ? 4 : visible<.58 ? 9 : 14);
      } else if(visible>=.3 && visible>=previous) play(end);
      if(visible>=.58 && position===end) previewPrice(true);
    }
  },{threshold:[0,.3,.58,.85]}).observe(room);
}
