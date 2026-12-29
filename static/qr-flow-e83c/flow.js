const amount=document.querySelector('#amount');
const editor=document.querySelector('.editor');
const pending=document.querySelector('#pending');
const seats=[...document.querySelectorAll('.seat')];
let wave=[];
const headline=editor.querySelector('h2');
const menuPhone=document.querySelector('.scene .phone');
const focusMenu=document.createElement('section');
focusMenu.className='focus-menu';
focusMenu.setAttribute('aria-label','Τιμές καφέ');
focusMenu.innerHTML='<h3>Καφέδες</h3>'+products.slice(0,3).map(([,name,cents],i)=>
  '<div><span>'+name+'</span><b '+(i===0?'data-price':'')+'>'+euros(cents)+'</b></div>'
).join('');
menuPhone.querySelector('.mast').after(focusMenu);
amount.addEventListener('focus',()=>amount.select());
function clearWave(){
  for(const id of wave) clearTimeout(id);
  wave=[];
  for(const seat of seats) seat.querySelector('b').textContent=focusMenu.querySelector('b').textContent;
}
amount.addEventListener('invalid',()=>{
  amount.setCustomValidity('Γράψε μια τιμή όπως 2,50.');
  pending.textContent='Γράψε μια τιμή όπως 2,50.';
});
amount.addEventListener('input',()=>{
  clearWave();
  amount.setCustomValidity('');
  pending.textContent='';
  editor.classList.remove('published');
});
editor.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  const cents=Math.round(Number(amount.value.replace(',','.'))*100);
  const value=euros(cents);
  amount.value=value.slice(0,-2);
  if(document.activeElement===amount) amount.blur();
  clearWave();
  const animate=motion.matches;
  const price=animate ? focusMenu.querySelector('b') : editor.querySelector('[data-price]');
  if(price.textContent===value){
    pending.textContent='Η τιμή είναι ήδη '+value;
    return;
  }
  for(const item of document.querySelectorAll('[data-price], .setup-price')) item.textContent=value;
  if(animate) {
    price.animate([{transform:'scale(1)'},{transform:'scale(1.25)',offset:.38},{transform:'scale(1)'}],{duration:420,easing:'ease-out'});
    for(let i=0;i<8;i++){
      const dot=document.createElement('i');
      const a=i*Math.PI/4;
      dot.className='signal-dot';
      price.append(dot);
      dot.animate([{transform:'scale(.6)'},{opacity:1,offset:.35},{transform:'translate('+Math.cos(a)*34+'px,'+Math.sin(a)*28+'px) scale(.45)',opacity:0}],{duration:480,easing:'ease-out'}).onfinish=()=>dot.remove();
    }
  }
  pending.textContent='';
  seats.forEach((seat,i)=>{
    const update=()=>{
      seat.querySelector('b').textContent=value;
      if(animate) seat.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)',offset:.38,color:'var(--green)'},{transform:'translateY(0)'}],350);
      if(i===seats.length-1) {
        editor.classList.add('published');
        pending.textContent='Νέα τιμή εσπρέσο '+value;
      }
    };
    if(animate) wave.push(setTimeout(update,230+i*120));
    else update();
  });
});

(() => {
  const track = document.querySelector('.journey');
  const stage = track.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const scene = stage.querySelector('.scene');
  const phone = scene.querySelector('.phone');
  const code = scene.querySelector('.code');
  const settings = stage.querySelector('.settings');
  const table=scene.querySelector('.table');
  const nextPrice=settings.querySelector('.next-price');
  const venue=phone.querySelector('.venue');
  const menu=phone.querySelector('.menu');
  const regions=[intro,code,phone,settings,editor];
  const stop=.84;
  function syncAccess() {
    for(const region of regions) {
      let inactive=region.classList.contains('offstage');
      if(region===editor) inactive=!managing;
      if(region===settings && managing) inactive=true;
      if(region===phone) inactive=!scene.classList.contains('editing');
      if(region.inert!==inactive) region.inert=inactive;
    }
  }
  const r=66,px=23,py=5,deviceScale=.44;
  function place(el,x,y,w,a) {
    el.style.cssText='left:'+(r+x)/1.32+'%;top:'+(r+y)/1.32+'%;width:'+w/1.32+'%;transform:translate(-50%,-50%) rotate(calc('+a+'deg * var(--tilt,1)))';
  }
  place(code,-24,-18,30,-5);
  place(phone,px,py,60*deviceScale,12);
  let managing=false;
  function manage(active) {
    if(active===managing) return;
    managing=active;
    stage.classList.toggle('managing',active);
    if(active) {
      options.open=false;
      phone.dispatchEvent(new Event('dismissmenu'));
    }
    toolsPanel.inert=nameInput.inert=active;
    editor.inert=!active;
    settings.inert=active;
  }
  function jump(toPrice,keyboard){
    if(!dims) return;
    stage.classList.add('jumping');
    scrollTo(0,dims.start+dims.travel*(toPrice ? .72 : .46));
    settle();
    const destination=toPrice ? (keyboard ? amount : headline) : nextPrice;
    destination.focus({preventScroll:true});
    requestAnimationFrame(()=>stage.classList.remove('jumping'));
  }
  nextPrice.onclick=event=>jump(true,event.detail===0);
  const eligible = motion;
  const narrow = matchMedia('(max-width:559px), (max-width:760px) and (min-height:521px)');
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = t => Math.max(0,Math.min(1,t));
  const ease = (a,b,v) => {
    const t = clamp((v-a)/(b-a));
    return t*t*(3-2*t);
  };
  function reveal(el,value) {
    el.style.opacity = value;
    el.classList.toggle('offstage',value < .8);
  }

  let dims, frame, lastProgress, position, velocity, previousTime;
  function measure() {
    if (!eligible.matches) return;
    const w=stage.clientWidth, h=stage.clientHeight;
    const mobile=narrow.matches;
    const diameter=Math.min(w*.90,820,h*.84);
    const rest=Math.min(diameter,h*.70);
    const viewport=window.visualViewport;
    const editing=mobile && document.activeElement===nameInput && viewport &&
      viewport.scale===1 && h-viewport.height>110;
    // Keep the input and preview together as the software keyboard opens.
    const offset=editing ? viewport.offsetTop : 0;

    const bottom=parseFloat(getComputedStyle(editor).bottom)||0;
    const fieldTop=mobile ? h-Math.max(settings.offsetHeight+h*.04,editor.offsetHeight+bottom+8) : h;
    const width=mobile ? Math.min(w*.78,Math.max(80,(fieldTop-24)/2)) : Math.min(359,w*.36,h*.415);
    const introHeight=intro.offsetHeight;
    const travel=Math.round(h*3.65);
    const next={w,h,mobile,diameter,rest,fieldTop:fieldTop+2*offset,width,introHeight,travel,
      start:track.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top)};
    if (dims && Object.keys(next).every(key=>dims[key]===next[key])) return;
    dims=next;
    track.style.setProperty('--travel',Math.round(travel*stop)+'px');
    lastProgress=undefined;
    scene.style.setProperty('--diameter',width*2*r/(60*deviceScale)+'px');
    settle();
  }

  function render(p) {
    manage(p>(managing ? .52 : .57));
    // Once zoomed in, scrolling only switches the controls. Keep the phone still.
    p=Math.min(.49,p);
    if(p===lastProgress) {syncAccess();return}
    lastProgress=p;
    const {w,h,mobile,diameter,rest,fieldTop,width,introHeight,travel}=dims;
    const center=ease(0,.108,p);
    const zoom=ease(mobile ? .1 : .135,.355,p);
    const controls=ease(.29,.356,p);
    const startY=introHeight+24+diameter/2;
    const initialSize=mix(diameter,rest,center);
    const initialY=mix(startY,h*.44,center);
    const closeScale=width/(60*deviceScale);
    const tableScale=initialSize/(2*r);
    const drawingScale=closeScale*Math.pow(tableScale/closeScale,1-zoom);
    const closeX=mobile ? w/2-px*drawingScale : w/2+Math.min(w*.156,235)-px*closeScale;
    const closeY=(mobile ? fieldTop/2 : h/2)-py*drawingScale;
    const x=mix(w/2,closeX,zoom),y=mix(initialY,closeY,zoom);
    const size=2*r*closeScale;
    // Keep the bottom line clear of the rim, even on short landscape screens.
    const clearance=introHeight+20-(y-r*drawingScale);
    intro.style.setProperty('--rise',-Math.min(Math.max(p*travel,clearance),introHeight+50)+'px');
    openingProgress=Math.max(openingProgress,clamp(p/.11));
    const focus=ease(.48,.91,zoom);
    scene.style.setProperty('--wash',focus*(mobile ? .95 : .76));
    table.style.setProperty('--props',1-focus);
    code.style.opacity=1-focus;
    venue.style.setProperty('--mast',ease(.23,.334,p));
    scene.style.transform=`translate(${x-size/2}px,${y-size/2}px) scale(${drawingScale/closeScale})`;
    phone.style.setProperty('--tilt',1-zoom);
    track.classList.toggle('past-table',p>.11);
    code.classList.toggle('show-tap',p<.21);
    reveal(intro,1-ease(.046,.109,p));
    demonstrate(p);
    reveal(settings,controls);
    venue.style.setProperty('--tools',controls);
    toolsPanel.style.opacity=controls;
    menu.style.setProperty('--menu-controls',controls);
    if (controls<=.75 && scene.classList.contains('editing')) {
      phone.dispatchEvent(new Event('dismissmenu'));
    }
    scene.classList.toggle('editing',controls>.75);
    if(controls<.5 && options.open) options.open=false;
    settings.style.setProperty('--stack',1-ease(.303,.37,p));
    code.classList.toggle('offstage',zoom>.48);
    syncAccess();
  }
  function target() {
    return Math.max(0,Math.min(stop,(scrollY-dims.start)/dims.travel));
  }

  // Scroll remains native. Only the camera follows a short critically damped
  // response, integrated in real time so trackpads and wheel ticks both work.
  function tick(now) {
    frame=0;
    if (!dims) return;
    const goal=target();
    const dt=Math.min(.064,Math.max(0,(now-previousTime)/1000));
    previousTime=now;
    const delta=position-goal;
    const rate=32+Math.min(50,Math.abs(delta)*160);
    const decay=Math.exp(-rate*dt);
    const step=(velocity+rate*delta)*dt;
    velocity=(velocity-rate*step)*decay;
    position=goal+(delta+step)*decay;
    if (Math.abs(position-goal)*dims.travel<.15 || (position-goal)*delta<=0) {
      position=goal;
      velocity=0;
    } else {
      frame=requestAnimationFrame(tick);
    }
    render(position);
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame=0;
    velocity=0;
    position=target();
    render(position);
  }

  function queue() {
    if (dims && !frame && target()!==position) {
      previousTime=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  function configure(){
    const active=eligible.matches;
    track.classList.toggle('tracking',active);
    mountEditor(active);
    document.documentElement.classList.add('interactive');
    if(active) {
      measure();
    } else {
      manage(false);

      dims=null;
      cancelAnimationFrame(frame);
      frame=0;
      for(const region of regions) region.inert=false;
      track.classList.remove('past-table');
      scene.classList.remove('editing');
      code.classList.add('show-tap');
      for (const el of [scene,settings,intro,phone,code]) {
        el.classList.remove('offstage');
        el.style.removeProperty('opacity');
      }
      toolsPanel.style.removeProperty('opacity');
      venue.style.removeProperty('--tools');
      menu.style.removeProperty('--menu-controls');
      phone.style.removeProperty('--tilt');
      table.style.removeProperty('--props');
      table.style.removeProperty('--souvenir');
      scene.style.removeProperty('transform');
      settings.style.removeProperty('bottom');
      demonstrate(.38);
    }
  }
  // Expose the next control for native Tab traversal. The focus handler brings
  // its chapter on screen before the browser paints or scrolls to the control.
  document.addEventListener('keydown',event=>{
    if(event.key!=='Tab' || !dims || event.defaultPrevented || previewDialog.open) return;
    if((event.target===nextPrice && !event.shiftKey) || (event.target===amount && event.shiftKey)){
      event.preventDefault();
      jump(!event.shiftKey,true);
      return;
    }
    for(const region of regions) region.inert=false;
    requestAnimationFrame(()=>{if(dims) syncAccess()});
  });
  // Keyboard navigation can jump straight to each set of controls.
  document.addEventListener('focusin',event=>{
    if(!track.contains(event.target)) return;
    if (!dims || !event.target.matches(':focus-visible')) return;
    if(phone.contains(event.target)){
      if(!scene.classList.contains('editing')) {
        scrollTo(0,dims.start+dims.travel*.41);
        settle();
      }
      return;
    }
    const area=event.target.closest('.settings,.editor,.intro,.code');
    if(!area || (area===editor && managing) || (area!==editor && !area.classList.contains('offstage') && !(area===settings && managing))) return;
    const progress=area===editor ? .72 : area===settings ? .43 : area===intro ? 0 : .136;
    scrollTo(0,dims.start+dims.travel*progress);
    settle();
  });
  addEventListener('scroll',queue,{passive:true});
  window.visualViewport?.addEventListener('resize',measure);
  window.visualViewport?.addEventListener('scroll',()=>{
    if (document.activeElement===nameInput) measure();
  });
  nameInput.addEventListener('blur',measure);
  eligible.addEventListener('change',configure);
  const observer=new ResizeObserver(measure);
  for (const el of [stage,settings,editor,intro,document.querySelector("#pospal-consent-root")]) observer.observe(el);
  configure();
  document.fonts.ready.then(measure);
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
