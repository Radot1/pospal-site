// The camera follows native scroll position in both directions. All measurements
// are in viewport pixels except the café's viewBox, which uses floor-plan units.
(() => {
  const track = document.querySelector('.journey');
  const stage = track.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const scene = stage.querySelector('.scene');
  const phone = scene.querySelector('.phone');
  const code = scene.querySelector('.code');
  const settings = stage.querySelector('.settings');
  const guest = stage.querySelector('.guest');
  const editor = stage.querySelector('.editor');
  const grid = stage.querySelector('.grid');
  const slot = stage.querySelector('.cafe');
  const plan = slot.querySelector('svg');
  // A single, bounded bitmap for the masked zoom. The live SVG remains
  // mounted for its shared definitions, interactions and animated poses.
  const snapshot=document.createElement('canvas');
  snapshot.className='cafe-cache';
  snapshot.setAttribute('aria-hidden','true');
  snapshot.hidden=true;
  slot.append(snapshot);
  const dark=matchMedia('(prefers-color-scheme:dark)');
  const compact=matchMedia('(max-width:760px)');
  const idle=window.requestIdleCallback || (fn=>setTimeout(fn,60));
  let requested='', ready='', pending=false;

  function prepareRoom() {
    pending=false;
    if(!requested || requested===ready || !eligible.matches) return;
    const key=requested;
    const [paper,ink,accent]=key.split('|');
    const drawing=cafe.still;
    drawing.setAttribute('viewBox','-200 0 1400 800');
    drawing.setAttribute('width',1400);
    drawing.setAttribute('height',800);
    drawing.style.cssText=`--menu-bg:${paper};--menu-ink:${ink};--accent:${accent};
      --upholstery:color-mix(in srgb,var(--accent) 32%,#fffef7);
      font:600 16px sans-serif;text-anchor:middle;color:#11261a`;
    const palette=getComputedStyle(plan);
    for(const name of ['--lane-ends','--floor','--terrace','--joints'])
      drawing.style.setProperty(name,palette.getPropertyValue(name));
    drawing.querySelector('.room-frame').style.stroke=dark.matches?'#dbeae0':'';
    // Self-contained SVG images cannot load external resources. Reuse
    // the same QR modules as the opening instead of fetching an image.
    const qr=drawing.querySelector('#print image');
    if(qr) {
      const path=document.createElementNS(plan.namespaceURI,'path');
      let d='';
      modules.forEach((row,j)=>[...row].forEach((bit,i)=>{
        if(bit==='1') d+='M'+i+' '+j+'h1v1h-1Z';
      }));
      path.setAttribute('d',d);
      path.setAttribute('transform','translate(-12 -12) scale('+24/33+')');
      path.setAttribute('fill','#07120b');
      qr.replaceWith(path);
    }
    const image=new Image();
    image.onload=()=>{
      if(requested!==key || !eligible.matches) return;
      const ctx=snapshot.getContext('2d');
      if(!ctx) return;
      snapshot.width=1400;
      snapshot.height=800;
      ctx.drawImage(image,0,0);
      ready=key;
    };
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(drawing));
  }

  function warmRoom() {
    if(!eligible.matches) return;
    // At the end of the automatic phone demo the second preset is active.
    const palette=manual ? colors.map(field=>field.value) : identities[1].colors;
    const key=[...palette,dark.matches,compact.matches].join('|');
    if(requested===key) return;
    requested=key;
    if(!pending && key!==ready) {
      pending=true;
      idle(prepareRoom);
    }
  }
  function showSnapshot(show) {
    if(snapshot.hidden===!show) return;
    snapshot.hidden=!show;
    plan.style.opacity=show?'0':'';
    if(!show) snapshot.style.transform='';
  }
  const fixedStrokes=Array.from(plan.querySelectorAll('[vector-effect="non-scaling-stroke"]'),
    node=>({node,width:Number(node.getAttribute('stroke-width'))}));
  function resetPlan() {
    if (!plan.style.transform) return;
    plan.style.transform='';
    for(const {node} of fixedStrokes) node.style.strokeWidth='';
  }
  const signals = plan.querySelector('.signals');
  const material = gridMaterial(stage,scene,slot,plan);
  const ending = menuFinale(stage,scene,slot,material);
  const close = document.querySelector('.close');
  const guide=document.querySelector('.guidebook');
  const paper=guide.querySelector('#day-31');
  const table=scene.querySelector('.table');
  const venue=phone.querySelector('.venue');
  const menu=phone.querySelector('.menu');
  // The sticky stage releases at this document offset. Share it with the
  // receipt so it needn't measure the animated stage while it is pinned.
  const unpin=()=>dims && dims.start+dims.travel+dims.hold+dims.tail;
  const regions=[intro,code,phone,settings,lookToggle.parentElement,editor,guest,close];
  function syncAccess() {
    for(const region of regions) {
      const inactive=region===phone ? !scene.classList.contains('editing') : region.classList.contains('offstage');
      if(region.inert!==inactive) region.inert=inactive;
    }
  }
  const {x:ax,y:ay,r,phone:[px,py,,deviceScale]} = cafe.anchor;
  const routes = document.createElementNS(plan.namespaceURI,'svg');
  routes.classList.add('routes');
  routes.setAttribute('aria-hidden','true');
  routes.setAttribute('viewBox', [ax-r,ay-r,2*r,2*r].join(' '));
  const eligible = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:600px)');
  const narrow = matchMedia('(max-width:760px)');
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = t => Math.max(0,Math.min(1,t));
  const ease = (a,b,v) => {
    const t = clamp((v-a)/(b-a));
    return t*t*(3-2*t);
  };
  // Integrate a smoothly ramped speed. The middle of the move covers equal
  // ratios of magnification per scroll unit, with no stop at table height.
  function flight(t) {
    const ramp = .23, brake = .32;
    const distance = 1 - (ramp + brake)/2;
    const integral = u => u*u*u*(1-u/2);
    if (t < ramp) return ramp*integral(t/ramp)/distance;
    if (t > 1-brake) return 1-brake*integral((1-t)/brake)/distance;
    return (t-ramp/2)/distance;
  }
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
    const slotRect=slot.getBoundingClientRect();
    const stageRect=stage.getBoundingClientRect();
    const left=slotRect.left-stageRect.left;
    const top=slotRect.top-stageRect.top;
    const introHeight=intro.offsetHeight;
    const travel=Math.round(h*3.65);
    const hold=Math.round(h*.63);
    const tail=Math.round(h*.95);
    const peek=Math.max(0,Math.min(mobile ? 240 : 220,h-close.offsetHeight-16));
    track.style.setProperty('--peek',peek+'px');
    guide.style.setProperty('--peek',peek+'px');
    const targetRect=close.querySelector('.code').getBoundingClientRect();
    const next={w,h,mobile,hold,tail,qx:targetRect.left+targetRect.width/2-stageRect.left,
      qy:targetRect.top+targetRect.height/2-stageRect.top,qrSize:targetRect.width,diameter,rest,fieldTop:fieldTop+2*offset,width,slotWidth:slotRect.width,
      left,top,introHeight,travel,start:track.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top)};
    if (dims && Object.keys(next).every(key=>dims[key]===next[key])) return;
    dims=next;
    track.style.setProperty('--travel',(travel+hold+tail)+'px');
    lastProgress=undefined;
    scene.style.setProperty('--diameter',width*2*r/(60*deviceScale)+'px');
    settle();
  }

  let displaced=false;
  function render(p) {
    const {w,h,mobile,diameter,rest,fieldTop,width,slotWidth,left,top,introHeight,travel}=dims;
    if (p===lastProgress) return;
    lastProgress=p;
    const roomTime=(p-1)*travel;
    const end=clamp((roomTime-dims.hold)/dims.tail);
    p=Math.min(1,p)+end*dims.tail/travel;
    const center=ease(0,.108,p);
    const approach=ease(mobile ? .1 : .135,.355,p);
    const pull=flight(clamp((p-.505)/.46));
    const controls=ease(.29,.356,p)*(1-ease(.508,.573,p));
    const edit=ease(.874,.968,p)*(1-ease(.065,.265,end));

    const startY=introHeight+24+diameter/2;
    const initialSize=mix(diameter,rest,center);
    const initialY=mix(startY,h*.44,center);
    const closeScale=width/(60*deviceScale);
    const tableScale=initialSize/(2*r);
    const wideScale=slotWidth/1000;
    const distance=Math.log(closeScale/wideScale);
    const drawingScale=closeScale*Math.exp(
      (1-approach)*Math.log(tableScale/closeScale) - pull*distance
    );

    // Follow the handset into the room, then move the framing sideways
    // without changing the speed of the lens.
    const zoom=approach*(1-ease(0,.54,pull));
    // Let the last construction tiles clear before the walk and service begin.
    cafe.setMoment(ease(.912,1,p),p>=1 && !end);
    table.style.setProperty('--seated',ease(.54,.78,pull));
    const room=ease(.26,.87,pull);
    const shift=ease(.435,.985,pull);
    const closeX=mobile ? w/2-px*drawingScale : w/2+Math.min(w*.156,235)-px*closeScale;
    const closeY=(mobile ? fieldTop/2 : h/2)-py*drawingScale;
    const tableY=mix(initialY,h*(mobile ? .435 : .48),ease(0,.48,pull));
    const x=mix(mix(w/2,closeX,zoom),left+slotWidth*ax/1000,shift);
    const y=mix(mix(tableY,closeY,zoom),top+slotWidth*ay/1000,shift);

    // Keep layout at the maximum resolution. Only the camera transform scales
    // the table, avoiding rounding and text reflow at every change of size.
    const size=2*r*closeScale;
    const stageStyle=stage.style;
    // Keep the bottom line clear of the rim, even on short landscape screens.
    const clearance=introHeight+20-(y-r*drawingScale);
    intro.style.setProperty('--rise',-Math.min(Math.max(p*travel,clearance),introHeight+50)+'px');
    openingProgress=Math.max(openingProgress,clamp(p/.11));
    stageStyle.setProperty('--drawing',room*(1-ease(.18,.6,end)));
    const focus=ease(.48,.91,zoom);
    scene.style.setProperty('--wash',focus*(mobile ? .95 : .76));
    table.style.setProperty('--props',1-focus);
    code.style.opacity=1-focus;
    venue.style.setProperty('--mast',ease(.23,.334,p));
    scene.style.transform=`translate(${x-size/2}px,${y-size/2}px) scale(${drawingScale/closeScale})`;
    phone.style.setProperty('--tilt',1-zoom);
    grid.style.opacity=(1-.53*room+.53*ease(.15,.55,end))*(1-.8*ease(.7,.95,end));
    track.classList.toggle('past-table',p>.11);
    code.classList.toggle('show-tap',p<.21);
    const active=document.activeElement;
    if ((edit<.8 && (editor.contains(active) || lookToggle.parentElement.contains(active) || guest.contains(active))) ||
        (controls<.75 && (settings.contains(active) || phone.contains(active))) ||
        (end<.8 && close.contains(active)) || (p>.12 && intro.contains(active)) ||
        (zoom>.48 && code.contains(active))) displaced=true;
    reveal(intro,1-ease(.046,.109,p));
    demonstrate(p);
    if(!requested || (manual && p<.74)) warmRoom();
    reveal(lookToggle.parentElement,edit);
    if(edit<.8 && !looks.hidden) setLooks(false);
    reveal(settings,controls);
    venue.style.setProperty('--tools',controls);
    toolsPanel.style.opacity=controls;
    menu.style.setProperty('--menu-controls',controls);
    if (controls<=.75 && scene.classList.contains('editing')) {
      phone.dispatchEvent(new Event('dismissmenu'));
    }
    scene.classList.toggle('editing',controls>.75);
    if(controls<.5 && options.open) options.open=false;
    table.style.setProperty('--souvenir',scene.classList.contains('has-print') ? ease(.045,.215,pull) : 0);
    settings.style.setProperty('--stack',1-ease(.303,.37,p)*(1-ease(.515,.57,p)));
    reveal(editor,edit);
    if (edit<.8 && !guest.classList.contains('offstage')) {
      guest.querySelector('.phone').dispatchEvent(new Event('dismissmenu'));
    }
    reveal(guest,edit);
    code.classList.toggle('offstage',zoom>.48 || room>.15);
    phone.classList.toggle('offstage',room>.2);
    // The full-size interactive table and the vector plan share an anchor.
    // The plan is culled during the close-up, including its off-camera foliage.
    const visibility=end>=.58 ? 0 : ease(.36,.43,pull);
    // Reuse the floor plan's raster while the camera moves. Release the
    // layer at rest (even midway through a zoom) for a sharp vector repaint.
    const cached=visibility>0 && pull<.955 && ready!=='' && ready===requested &&
      !publication && !priceEdited;
    showSnapshot(cached);
    plan.style.willChange=!cached && frame && pull>.1 && pull<.996 ? 'transform' : '';
    slot.style.opacity=visibility;
    // Move the outer viewport, keeping the original vector drawing intact.
    // Compensate for the scale on the fixed-width tabletop outlines.
    if(cached) {
      resetPlan();
      snapshot.style.transform=`translate(${x-left-ax*wideScale}px,${y-top-ay*wideScale}px) scale(${drawingScale/wideScale})`;
    } else if (visibility && pull<1) {
      const k=drawingScale/wideScale;
      plan.style.transform=`translate(${x-left-ax*drawingScale}px,${y-top-ay*drawingScale}px) scale(${k})`;
      for(const {node,width} of fixedStrokes) node.style.strokeWidth=width/k;
    } else resetPlan();
    material.update({w,h,x,y,scale:drawingScale,closeScale,p,pull,left,top,zoom,start:dims.start});
    ending.draw(dims,end,x,y,closeScale/wideScale);
    const arrivalProgress=ease(.78,.97,end);
    paper.style.setProperty('--arrival',arrivalProgress);
    stageStyle.setProperty('--arrival',arrivalProgress);
    syncAccess();
    if(displaced && (edit>.8 || controls>.8 || end>.94 || p<.046)) {
      const destination=edit>.8 ? editor : controls>.8 ? settings : end>.94 ? close : intro;
      displaced=false;
      const heading=destination===close ? close : destination.querySelector('h1,h2');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
    routes.style.visibility=edit>.6 ? 'visible' : 'hidden';
    scrubPrice(clamp((roomTime+.035*travel)/dims.hold));
  }

  function target() {
    return Math.max(0,Math.min(1+(dims.hold+dims.tail)/dims.travel,(scrollY-dims.start)/dims.travel));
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
    // Once the stage unpins, the paper and the camera must share a frame.
    if (dims && scrollY-dims.start>=dims.travel+dims.hold+dims.tail-1) {
      if(frame || target()!==position) settle();
      return;
    }
    if (dims && !frame && target()!==position) {
      previousTime=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  function configure() {
    cancelDemo();
    const active=eligible.matches;
    track.classList.toggle('tracking',active);
    for (const screen of track.querySelectorAll('.phone')) screen.dispatchEvent(new Event('dismissmenu'));
    mountEditor(active);
    document.documentElement.classList.add('interactive');
    if (active) {
      stage.append(close);
      arrival.disconnect();
      scene.append(routes);
      routes.append(signals);
      measure();
    } else {
      cafe.setMoment(1,true);
      table.style.removeProperty("--seated");
      ending.reset();
      for(const region of regions) region.inert=false;
      paper.style.removeProperty('--arrival');
      guide.style.removeProperty('--peek');
      track.after(close);
      material.reset();
      dims=null;
      cancelAnimationFrame(frame);
      frame=0;
      plan.append(signals);
      routes.remove();
      track.classList.remove('past-table');
      code.classList.add('show-tap');
      for (const el of [scene,slot,grid,lookToggle.parentElement,settings,intro,guest,editor,phone,code]) {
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
      showSnapshot(false);
      requested=ready='';
      snapshot.width=snapshot.height=0;
      plan.style.willChange='';
      resetPlan();
      demonstrate(.38);
      observeArrival();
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
    displaced=false;
    if(!track.contains(event.target)) return;
    if (!dims || !event.target.matches(':focus-visible')) return;
    if(close.contains(event.target)) {
      if(close.classList.contains('offstage')) {
        scrollTo(0,dims.start+dims.travel+dims.hold+dims.tail);
        settle();
      }
      return;
    }
    if(phone.contains(event.target)){
      if(!scene.classList.contains('editing')) {
        scrollTo(0,dims.start+dims.travel*.41);
        settle();
      }
      return;
    }
    const area=event.target.closest(".guest") || event.target.closest('.settings,.room-choices,.editor,.guest,.intro,.code,.phone');
    if (!area || !area.classList.contains('offstage')) return;
    const progress=area===settings ? .43 : area===lookToggle.parentElement || editor.contains(event.target) || guest.contains(event.target)
      ? .98 : area===intro ? 0 : .136;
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
  for (const el of [stage,settings,slot,intro,close]) observer.observe(el);
  for(const field of fields) field.addEventListener('change',warmRoom);
  stage.addEventListener('click',event=>{
    if(event.target.closest('.swatches button,.reset')) warmRoom();
  });
  dark.addEventListener('change',warmRoom);
  compact.addEventListener('change',warmRoom);
  configure();
  startPrint(unpin);
  document.fonts.ready.then(measure);
})();
