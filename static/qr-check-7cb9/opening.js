// Only the opening table and phone are pinned. The café is a sibling.
(() => {
  const track = document.querySelector('.journey');
  const stage = track.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const scene = stage.querySelector('.scene');
  const phone = scene.querySelector('.phone');
  const code = scene.querySelector('.code');
  const settings = stage.querySelector('.settings');
  const slot=document.querySelector('.cafe');
  const material=gridMaterial(stage,scene,slot,slot.querySelector('svg'));
  const table=scene.querySelector('.table');
  const venue=phone.querySelector('.venue');
  const menu=phone.querySelector('.menu');
  const regions=[intro,code,phone,settings];
  const stop=.49;
  function syncAccess() {
    for(const region of regions) {
      const inactive=region===phone ? !scene.classList.contains('editing') : region.classList.contains('offstage');
      if(region.inert!==inactive) region.inert=inactive;
    }
  }
  const {r,phone:[px,py,,deviceScale]} = cafe.anchor;
  const eligible = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:600px)');
  const narrow = matchMedia('(max-width:760px)');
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

    const fieldTop=mobile ? h-settings.offsetHeight-h*.04 : h;
    const width=mobile ? Math.min(w*.78,(fieldTop-24)/2) : Math.min(359,w*.36,h*.415);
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
    if(p===lastProgress) return;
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
    material.update({w,h,x,y,scale:drawingScale,closeScale,p,pull:0,zoom,start:dims.start});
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
      material.reset();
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
    const area=event.target.closest('.settings,.intro,.code');
    if(!area?.classList.contains('offstage')) return;
    const progress=area===settings ? .43 : area===intro ? 0 : .136;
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
  for (const el of [stage,settings,intro]) observer.observe(el);
  configure();
  document.fonts.ready.then(measure);
})();
