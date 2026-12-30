// Only pointer movement schedules work.
const original=['#106334','#35ed78','#e6ab37','#3e64bf'];
const custom=['var(--accent)','color-mix(in srgb,var(--accent) 60%,white)',
  'var(--menu-ink)','color-mix(in srgb,var(--accent) 80%,var(--menu-bg))'];
function trailPalette(){
  return manual && colors.some(c=>c.value!==c.defaultValue) ? custom : original;
}
for (const grid of document.querySelectorAll('.grid')) {
  const surface=grid.closest('.stage,.last-word,.setup-track');
  const responsive=surface.matches('.setup-track');
  let frame=0, previous, latest;
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;
    previous=latest=undefined;
  }
  function paint() {
    frame=0;
    const rect=grid.getBoundingClientRect();
    const pitch=responsive ? parseFloat(getComputedStyle(grid).getPropertyValue('--pitch')) || 14 : 14;
    const x=Math.floor((latest.clientX-rect.left)/pitch);
    const y=Math.floor((latest.clientY-rect.top)/pitch);
    if(x<0 || y<0 || latest.clientX>=rect.right || latest.clientY>=rect.bottom) return reset();
    const dx=x-(previous?.x ?? x), dy=y-(previous?.y ?? y);
    const steps=Math.max(Math.abs(dx),Math.abs(dy));
    if(previous && !steps) return;
    const palette=trailPalette();
    // Fill short gaps between mouse samples, bounding work on fast sweeps.
    for(let i=0;i<Math.min(steps || 1,16);i++) {
      const col=x-Math.round(dx*i/(steps || 1));
      const row=y-Math.round(dy*i/(steps || 1));
      if(grid.childElementCount>=96) grid.firstElementChild.remove();
      const tile=document.createElement('i');
      tile.style.left=col*pitch+'px';
      tile.style.top=row*pitch+'px';
      tile.style.background=palette[(col+row)%4];
      grid.append(tile);
      tile.animate([{opacity:1},{opacity:0,transform:'scale(.25)'}],820)
        .onfinish=()=>tile.remove();
    }
    previous={x,y};
  }
  surface.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' || !motion.matches) return;
    latest=event;
    if(!frame) frame=requestAnimationFrame(paint);
  },{passive:true});
  surface.addEventListener('pointerleave',reset);
  motion.addEventListener('change',()=>{
    reset();
    grid.replaceChildren();
  });
}

// The coasters now live outside the opening scene. Draw the ripple only
// while it travels, with one half-resolution canvas behind the controls.
const customizer=document.querySelector('.customize');
let waveFrame=0;
const waveLayer=document.createElement('canvas');
waveLayer.className='coaster-wave';
waveLayer.setAttribute('aria-hidden','true');
function stopWave(){
  cancelAnimationFrame(waveFrame);
  waveLayer.remove();
}
motion.addEventListener('change',stopWave);
customizer.querySelector('.reset').addEventListener('click',stopWave);
customizer.querySelector('.edit-brand').addEventListener('click',stopWave);
customizer.querySelector('.swatches').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button || !motion.matches) return;
  stopWave();
  const ctx=waveLayer.getContext('2d');
  if(!ctx) return;
  const box=customizer.getBoundingClientRect();
  const rect=button.getBoundingClientRect();
  const x=rect.left+rect.width/2-box.left;
  const y=rect.top+rect.height/2-box.top;
  const reach=Math.min(900,Math.hypot(Math.max(x,box.width-x),Math.max(y,box.height-y)));
  const band=Math.min(126,Math.max(68,reach*.15));
  const left=Math.max(0,Math.floor((x-reach)/14)*14);
  const top=Math.max(0,Math.floor((y-reach)/14)*14);
  waveLayer.width=Math.ceil((Math.min(box.width,x+reach)-left)/14)*7;
  waveLayer.height=Math.ceil((Math.min(box.height,y+reach)-top)/14)*7;
  Object.assign(waveLayer.style,{left:left+'px',top:top+'px',width:waveLayer.width*2+'px',height:waveLayer.height*2+'px'});
  const quiet=Array.from(customizer.querySelectorAll('.settings > :not(.swatches),.preview'),el=>el.getBoundingClientRect());
  const cells=[];
  for(let j=0;j<waveLayer.height;j+=7) for(let i=0;i<waveLayer.width;i+=7){
    const n=Math.random();
    if(n<.29) continue;
    const dx=left+i*2+7,dy=top+j*2+7;
    const px=box.left+dx,py=box.top+dy;
    if(quiet.some(r=>px>r.left-7 && px<r.right+7 && py>r.top-7 && py<r.bottom+7)) continue;
    const distance=Math.hypot(dx-x,dy-y)+(Math.random()-.5)*band*.54;
    if(distance<reach) cells.push({i,j,distance,n});
  }
  customizer.append(waveLayer);
  const accent=colors[2].value;
  const tint='color-mix(in srgb,'+accent+' 60%,white)';
  const start=performance.now();
  const smooth=t=>t*t*(3-2*t);
  function draw(now){
    const t=Math.max(0,(now-start)/1120);
    if(t>=1) return stopWave();
    const radius=reach-(reach-rect.width/2)*(1-t)**1.37;
    const power=.84*(1-smooth(Math.max(0,(t-.66)/.34)));
    ctx.clearRect(0,0,waveLayer.width,waveLayer.height);
    for(const {i,j,distance,n} of cells){
      const age=(radius-distance)/band;
      if(age<=-.42 || age>=1) continue;
      ctx.globalAlpha=power*(.26+.65*n)*(age<0?smooth(1+age/.42):1-smooth(age));
      ctx.fillStyle=n>.5?accent:tint;
      ctx.fillRect(i,j,6,6);
    }
    waveFrame=requestAnimationFrame(draw);
  }
  waveFrame=requestAnimationFrame(draw);
});

const amount=document.querySelector('#amount');
const editor=document.querySelector('.editor');
const pending=document.querySelector('#pending');
const espresso=document.querySelector('.scene .catalog [data-price]');
const phonePreview=espresso.closest('.phone');
const priceStage=editor.closest('.stage');
const submitPrice=editor.querySelector('button');
let activePulse, submitted, messageTimer;

amount.addEventListener('focus',()=>amount.select());

function showEspresso() {
  if(!phonePreview.querySelector('.veil').hidden) phonePreview.dispatchEvent(new Event('dismissmenu'));
  // Return the demo to the changed item even after browsing other categories.
  if(espresso.closest('[hidden]')) {
    phonePreview.querySelector('.clear-filters').click();
    submitPrice.focus({preventScroll:true});
  }
  if(espresso.closest('.catalog').scrollTop) phonePreview.querySelector('.categories button').click();
  if(espresso.getBoundingClientRect().top<parseFloat(getComputedStyle(priceStage).top)+12) {
    const track=priceStage.parentElement;
    scrollTo(0,scrollY+track.getBoundingClientRect().bottom-priceStage.offsetHeight-parseFloat(getComputedStyle(priceStage).top));
  }
}

// Build the routes once per click. Each successive point is a grid neighbour.
function gridWalk(points){
  const cells=[points[0]];
  let [x,y]=cells[0];
  for(const [toX,toY] of points.slice(1)){
    while(x!==toX) cells.push([x+=Math.sign(toX-x),y]);
    while(y!==toY) cells.push([x,y+=Math.sign(toY-y)]);
  }
  return cells;
}

function sendPrice(){
  showEspresso();
  const box=priceStage.getBoundingClientRect();
  const button=submitPrice.getBoundingClientRect();
  const target=espresso.getBoundingClientRect();
  const phone=phonePreview.getBoundingClientRect();
  const small=box.width<=760 || matchMedia('(pointer:coarse)').matches;
  const stacked=phone.bottom<=button.top;
  const rand=(a,b)=>a+Math.random()*(b-a);
  const cell=n=>Math.floor(n/14);
  const col=x=>cell(x-box.left), row=y=>cell(y-box.top);
  const x=col(button.right-7),y=row(button.top+button.height/2);
  const cx=target.left-box.left+target.width/2,cy=target.top-box.top+target.height/2;
  const tx=cell(cx),ty=cell(cy);
  const end=small?2100:2400, reveal=small?1440:1650;
  const layer=document.createElement('div');
  layer.className='price-pulse';
  layer.setAttribute('aria-hidden','true');
  const palette=trailPalette();
  const xy=(x,y,k=1)=>'translate3d('+x+'px,'+y+'px,0) scale('+k+')';
  function tile(index){
    const t=document.createElement('i');
    t.style.background=palette[index%4];
    layer.append(t);
    return t;
  }
  const routeCount=small?2:3;
  const lanes=small?7:8;
  const topGap=row(espresso.closest('.catalog').getBoundingClientRect().top+6);
  const lowerGap=row(espresso.closest('.dish').getBoundingClientRect().bottom);
  const upperFirst=Math.random()<.5;
  for(let i=0;i<routeCount;i++){
    const upper=i===0 ? upperFirst : !upperFirst;
    const level=upper ? topGap : lowerGap;
    let points;
    if(stacked){
      // Branch out from the button and take the two free margins around the copy.
      const rail=i ? 0 : cell(box.width-14);
      const bend=row(phone.bottom)-Math.round(rand(1,5));
      const lane=i ? Math.max(0,col(phone.left)-Math.round(rand(1,3)))
                   : Math.min(rail,col(phone.right)+Math.round(rand(1,3)));
      const below=row(button.bottom)+1;
      points=i ? [[x-Math.round(rand(2,5)),y],[x-3,below],[rail,below]] : [[x,y],[rail,y]];
      points.push([rail,bend],[lane,bend],[lane,level]);
    } else {
      const gap=col(phone.left)-x;
      const turn=x+Math.max(1,Math.round(gap*rand(.12,.58)));
      const branch=x+Math.max(2,Math.round(gap*rand(.62,.95)));
      const bend=y+(upper?-1:1)*Math.round(rand(1,4));
      points=[[x,y+i-1],[turn,y+i-1],[turn,bend],[branch,bend],[branch,level]];
    }
    const gate=tx-Math.round(rand(0,2));
    if(i===2) {
      // The late stream branches around the top of the handset.
      const over=row(phone.top)+Math.round(rand(0,1));
      points.pop();
      points.push([points.at(-1)[0],over],[tx+1,over],[tx+1,ty]);
    } else {
      points.push([gate,level],[gate,ty+(upper?-1:1)]);
    }
    points.push([tx,ty]);
    const cells=gridWalk(points);
    const start=70+i*73+rand(0,55);
    const step=(reveal-430-start-rand(0,100))/cells.length;
    // Recycle a short tail. Invisible jumps place each fading square at
    // its next cell without a timer, layout read or DOM insertion per step.
    for(let j=0;j<lanes;j++){
      const frames=[];
      for(let n=j;n<cells.length;n+=lanes){
        const [gx,gy]=cells[n],time=n*step;
        const fade=Math.min(lanes*step*.96,480,reveal-time-1);
        frames.push({offset:time/reveal,transform:xy(gx*14,gy*14),opacity:1},
          {offset:(time+fade)/reveal,transform:xy(gx*14,gy*14,.25),opacity:0,easing:'steps(1,end)'});
      }
      if(frames.length){
        frames.unshift({...frames[0],offset:0,opacity:0,easing:'steps(1,end)'});
        frames.push({...frames.at(-1),offset:1});
        tile(j+i).animate(frames,{duration:reveal,delay:start});
      }
    }
  }

  // The perimeter folds into a solid mosaic. Those same pieces explode
  // outwards only after the new value is underneath them.
  const cols=small?8:10, rows=small?4:6;
  const span=Math.max(target.width+14,small?52:68);
  const unit=Math.max(span/(cols-1),(target.height+13)/(rows-1));
  const ring=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    if(!r || !c || r===rows-1 || c===cols-1) ring.push([c-(cols-1)/2,r-(rows-1)/2]);
  }
  const phase=Math.floor(rand(0,ring.length));
  const size=Math.max((target.width+8)/(ring.length/4),(target.height+4)/4);
  const at=(x,y,s)=>xy(cx+x-6.5,cy+y-6.5,s);
  ring.forEach(([a,b],i)=>{
    const angle=Math.atan2(b,a)+rand(-.22,.22);
    const radius=rand(small?36:55,small?78:106);
    const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius;
    const pos=(i+phase)%ring.length;
    const lock=at(a*unit,b*unit,(unit-1)/13);
    const cover=at((pos% (ring.length/4)-(ring.length/4-1)/2)*size,(Math.floor(pos/(ring.length/4))-1.5)*size,(size+1)/13);
    const first=reveal-555+rand(0,200);
    tile(pos).animate([
      {offset:first/end,transform:at(a*unit*1.35,b*unit*1.35,.15),opacity:0},
      {offset:(first+110)/end,transform:lock,opacity:1},
      {offset:(reveal-180)/end,transform:lock,opacity:1,easing:'ease-in'},
      {offset:(reveal-65)/end,transform:cover,opacity:1},
      {offset:reveal/end,transform:cover,opacity:1,easing:'cubic-bezier(.15,.7,.25,1)'},
      {offset:(reveal+215)/end,transform:at(dx*.86,dy*.86,rand(.36,.72)),opacity:.9},
      {offset:(reveal+rand(370,590))/end,transform:at(dx,dy,.1),opacity:0}
    ],{duration:end});
  });
  const pop=document.createElement('b');
  pop.className='price-pop';
  pop.textContent=submitted;
  pop.style.left=(target.right-box.left+4)+'px';
  pop.style.top=cy+'px';
  layer.append(pop);
  priceStage.append(layer);
  activePulse=layer;
  priceVisibility.observe(espresso);
  submitPrice.animate([{transform:'scale(1)'},{transform:'scale(.95)'},{transform:'scale(1)'}],210);
  const swap=pop.animate([{opacity:0},{opacity:0}],reveal-30);
  const label=pop.animate([.65,1.34,1,1.09,1,1,.97].map((scale,i)=>({
    transform:'translate(-100%,-50%) scale('+scale+')',opacity:[0,1,1,1,1,1,0][i],
    offset:[0,.16,.31,.47,.61,.8,1][i]
  })),{duration:end-reveal,delay:reveal});
  swap.onfinish=()=>{
    if(layer!==activePulse) return;
    applyPrice();
    espresso.classList.add('received');
  };
  label.onfinish=()=>{if(layer===activePulse) finishPulse(true)};
}

function applyPrice(){
  if(!submitted) return;
  for(const item of document.querySelectorAll('[data-price], .setup-price')) item.textContent=submitted;
  document.querySelector('#setup').dispatchEvent(new Event('pricechanged'));
  submitted=null;
}
// Stop drawing as soon as the changed price scrolls out of sight.
const priceVisibility=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting && (activePulse || messageTimer)) finishPulse();
},{rootMargin:'-65px 0px 0px'});
function showMessage(){
  priceVisibility.disconnect();
  messageTimer=null;
  editor.classList.add('published');
  pending.textContent='Νέα τιμή εσπρέσο '+espresso.textContent;
}
function finishPulse(pause=false){
  if(messageTimer){
    clearTimeout(messageTimer);
    showMessage();
  }
  if(!activePulse) return;
  for(const animation of activePulse.getAnimations({subtree:true})) animation.cancel();
  activePulse.remove();
  activePulse=null;
  espresso.classList.remove('received');
  applyPrice();
  // Hold the final price alone before moving attention back to the copy.
  if(pause===true && motion.matches) messageTimer=setTimeout(showMessage,420);
  else showMessage();
}
motion.addEventListener('change',finishPulse);
phonePreview.addEventListener('pointerdown',finishPulse);
phonePreview.addEventListener('keydown',finishPulse);

amount.addEventListener('invalid',()=>{
  amount.setCustomValidity('Γράψε μια τιμή όπως 2,50.');
  pending.textContent='Γράψε μια τιμή όπως 2,50.';
});
amount.addEventListener('input',()=>{
  finishPulse();
  amount.setCustomValidity('');
  pending.textContent='';
  editor.classList.remove('published');
});
function play(value){
  pending.textContent='';
  editor.classList.remove('published');
  submitted=value;
  if(motion.matches) sendPrice();
  else {
    applyPrice();
    showMessage();
  }
}
editor.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();
  const value=euros(Math.round(Number(amount.value.replace(',','.'))*100));
  amount.value=value.slice(0,-2);
  if(document.activeElement===amount) amount.blur();
  finishPulse();
  if(espresso.textContent===value){
    pending.textContent='Η τιμή είναι ήδη '+value;
    return;
  }
  play(value);
});

(() => {
  const track = document.querySelector('.journey');
  const stage = track.querySelector('.stage');
  const intro = stage.querySelector('.intro');
  const grid=stage.querySelector('.grid');
  const scene = stage.querySelector('.scene');
  const phone = scene.querySelector('.phone');
  const code = scene.querySelector('.code');
  const art=scene.querySelector('.table-art');
  const eligible=motion;
  // Only pin the opening. The price form leaves with the handset, and
  // the coasters, name and upload controls scroll in normal document order.
  const stop=.32;
  const phoneHome='translate(-50%,-50%) rotate(12deg)';
  phone.style.transform=phoneHome;
  const narrow = matchMedia('(max-width:559px), (max-width:760px) and (min-height:521px)');
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = t => Math.max(0,Math.min(1,t));
  const ease = (a,b,v) => {
    const t = clamp((v-a)/(b-a));
    return t*t*(3-2*t);
  };
  let dims, lastProgress;
  function measure() {
    if (!eligible.matches) return;
    const w=stage.clientWidth, h=stage.clientHeight;
    const mobile=narrow.matches;
    const diameter=Math.min(w*.90,820,h*.84);

    const bottom=parseFloat(getComputedStyle(editor).bottom)||0;
    const fieldTop=mobile ? h-(editor.offsetHeight+bottom+8) : h;
    const width=mobile ? Math.min(w*.78,Math.max(80,(fieldTop-24)/2)) : Math.min(359,w*.36,h*.415);
    const introHeight=intro.offsetHeight;
    const travel=Math.round(h*3.65);
    const next={w,h,mobile,diameter,fieldTop,width,introHeight,travel,
      start:track.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top)};
    if (dims && Object.keys(next).every(key=>dims[key]===next[key])) return;
    if(activePulse && dims && (w!==dims.w || h!==dims.h)) finishPulse();
    dims=next;
    track.style.setProperty('--travel',Math.round(travel*stop)+'px');
    lastProgress=undefined;
    // Lay out the handset at reading size once. The illustration stays at
    // opening size throughout, including when returning from the editor.
    // Keep the full catalogue laid out even when the handset is tiny.
    const layoutWidth=Math.max(width,220);
    scene.style.setProperty('--diameter',layoutWidth*5+'px');
    scene.style.left=(w/2-layoutWidth*2.5)+'px';
    scene.style.top=(introHeight+24+diameter/2-layoutWidth*2.5)+'px';
    art.style.width=diameter+'px';
    settle();
  }

  function settle() {
    const p=target();
    if(p===lastProgress) return;

    const {w,h,mobile,diameter,fieldTop,width,introHeight}=dims;
    const center=introHeight+24+diameter/2;
    const lift=Math.max(0,center-h/2);
    const rise=lift*clamp(p/.11);
    const zoom=mobile ? ease(.145,.285,p) : ease(.125,.32,p);
    const fade=ease(.115,mobile ? .21 : .20,p);

    // The opening moves together until the table is centred. After that
    // only the phone moves. No trailing frames after the user stops.
    if(lastProgress===undefined || lastProgress<=.11 || p<=.11) {
      scene.style.transform=intro.style.transform='translate3d(0,'+(-rise)+'px,0)';
      intro.style.opacity=1-ease(.025,.105,p);
    }
    if(intro.inert !== (p>=.105)) intro.inert=p>=.105;
    art.style.opacity=1-fade;
    if(code.inert!==(fade===1)) code.inert=fade===1;
    grid.style.opacity=1-.52*fade;
    // Avoid touching the full menu subtree during the initial scroll.
    if(lastProgress===undefined || p>.125 || lastProgress>.125) {
      const dx=mix(diameter*23/132,mobile ? 0 : Math.min(w*.156,235),zoom);
      const dy=mix(diameter*5/132,(mobile ? fieldTop : h)/2-center+lift,zoom);
      const scale=mix(diameter/5,width,zoom)/Math.max(width,220);
      const tilt=12*(1-zoom);
      // Clear the lower corner of the rotating phone on shorter screens.
      if(mobile){
        const lowerEdge=center-rise+dy+mix(diameter/5,width,zoom)*(1+.1*(1-zoom));
        editor.style.setProperty('--clearance',Math.max(0,lowerEdge-fieldTop)+'px');
      }
      phone.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+tilt+'deg) scale('+scale+')';
    }
    lastProgress=p;
    const ready=p>=(mobile ? .27 : .29);
    stage.classList.toggle('question',p>=(mobile ? .17 : .19));
    stage.classList.toggle('managing',ready);
    if(!ready && activePulse) finishPulse();
    if(phone.inert===ready) {
      if(!ready) phone.dispatchEvent(new Event('dismissmenu'));
      phone.inert=!ready;
    }
    if(editor.inert===ready) editor.inert=!ready;
  }

  function target() {
    return Math.max(0,Math.min(stop,(scrollY-dims.start)/dims.travel));
  }

  function queue() {
    if(dims) settle();
  }

  function configure(){
    const active=eligible.matches;
    track.classList.toggle('tracking',active);

    document.documentElement.classList.add('interactive');
    if(active) {
      measure();
    } else {
      stage.classList.remove('managing','question');
      phone.dispatchEvent(new Event('dismissmenu'));
      phone.inert=true;

      dims=null;
      intro.inert=code.inert=editor.inert=false;
      intro.style.opacity='';
      grid.style.opacity=scene.style.transform=intro.style.transform=scene.style.left=scene.style.top='';
      phone.style.transform=phoneHome;
      art.style.opacity=art.style.width='';
    }
  }
  const settingsFirst=document.querySelector('.swatches button');
  // A keyboard user can cross the sticky transition without a wheel.
  document.addEventListener('keydown',event=>{
    if(event.key!=='Tab' || !dims || event.defaultPrevented || previewDialog.open) return;
    const forward=!event.shiftKey;
    const from=event.target;
    let destination, progress;
    if(forward && from===code) {
      destination=phone.querySelector('.filters');
      progress=stop;
    } else if(!forward && from===phone.querySelector('.filters')) {
      destination=code;
      progress=.11;
    } else if(!forward && from===code && intro.inert) {
      destination=intro.querySelector(document.documentElement.classList.contains('handoff') ? '.save-link' : 'a.action');
      progress=0;
    } else if(!forward && from===settingsFirst && editor.inert) {
      destination=editor.querySelector('button');
      progress=stop;
    } else return;
    event.preventDefault();
    scrollTo(0,dims.start+dims.travel*progress);
    settle();
    destination.focus({preventScroll:true});
  });
  addEventListener('scroll',queue,{passive:true});
  window.visualViewport?.addEventListener('resize',measure);
  eligible.addEventListener('change',configure);
  const observer=new ResizeObserver(measure);
  for (const el of [stage,editor,intro,document.querySelector("#pospal-consent-root")]) observer.observe(el);
  configure();
  document.fonts.ready.then(measure);
})();
(() => {
  // Static receipt in document flow. No pinned-stage geometry or scroll listener.
  document.querySelector('.limits').classList.add('landed');
  const seam=document.querySelector('.perforation');
  for(let i=0;i<28;i++) {
    const dot=document.createElement('i');
    seam.append(dot);
  }
  underlinePromise();
})();
