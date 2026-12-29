// Match the 14px grid in page.css. Only pointer movement schedules work.
for (const grid of document.querySelectorAll('.grid')) {
  const surface=grid.closest('.stage,.last-word');
  const original=['#106334','#35ed78','#e6ab37','#3e64bf'];
  const custom=['var(--accent)','color-mix(in srgb,var(--accent) 60%,white)',
    'var(--menu-ink)','color-mix(in srgb,var(--accent) 80%,var(--menu-bg))'];
  let frame=0, previous, latest;
  function reset() {
    cancelAnimationFrame(frame);
    frame=0;
    previous=latest=undefined;
  }
  function paint() {
    frame=0;
    const rect=grid.getBoundingClientRect();
    const x=Math.floor((latest.clientX-rect.left)/14);
    const y=Math.floor((latest.clientY-rect.top)/14);
    if(x<0 || y<0 || x*14>=rect.width || y*14>=rect.height) return reset();
    const dx=x-(previous?.x ?? x), dy=y-(previous?.y ?? y);
    const steps=Math.max(Math.abs(dx),Math.abs(dy));
    if(previous && !steps) return;
    const palette=manual && colors.some(c=>c.value!==c.defaultValue) ? custom : original;
    // Fill short gaps between mouse samples, bounding work on fast sweeps.
    for(let i=0;i<Math.min(steps || 1,16);i++) {
      const col=x-Math.round(dx*i/(steps || 1));
      const row=y-Math.round(dy*i/(steps || 1));
      if(grid.childElementCount>=96) grid.firstElementChild.remove();
      const tile=document.createElement('i');
      tile.style.left=col*14+'px';
      tile.style.top=row*14+'px';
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

const amount=document.querySelector('#amount');
const editor=document.querySelector('.editor');
const pending=document.querySelector('#pending');
const seats=[...document.querySelectorAll('.seat')];
let wave=[];
const espresso=document.querySelector('.scene .catalog [data-price]');
amount.addEventListener('focus',()=>amount.select());
function clearWave(){
  for(const id of wave) clearTimeout(id);
  wave=[];
  for(const seat of seats) seat.querySelector('b').textContent=espresso.textContent;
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
  const price=animate ? espresso : editor.querySelector('[data-price]');
  if(price.textContent===value){
    pending.textContent='Η τιμή είναι ήδη '+value;
    return;
  }
  for(const item of document.querySelectorAll('[data-price], .setup-price')) item.textContent=value;
  if(animate) {
    price.animate([{transform:'scale(1)'},{transform:'scale(1.1)',offset:.38},{transform:'scale(1)'}],{duration:220,easing:'ease-out'});
  }
  pending.textContent='';
  seats.forEach((seat,i)=>{
    const update=()=>{
      seat.querySelector('b').textContent=value;
      if(animate) seat.querySelector('b').animate([{opacity:.45},{opacity:1}],150);
      if(i===seats.length-1) {
        editor.classList.add('published');
        pending.textContent='Νέα τιμή εσπρέσο '+value;
      }
    };
    if(animate) wave.push(setTimeout(update,100+i*65));
    else update();
  });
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
    const fade=ease(.125,mobile ? .23 : .29,p);

    // The opening moves together until the table is centred. After that
    // only the phone moves. No trailing frames after the user stops.
    if(lastProgress===undefined || lastProgress<=.11 || p<=.11) {
      scene.style.transform=intro.style.transform='translate3d(0,'+(-rise)+'px,0)';
      intro.style.opacity=1-ease(.025,.105,p);
    }
    if(intro.inert !== (p>=.105)) intro.inert=p>=.105;
    art.style.opacity=1-fade;
    if(code.inert!==(fade===1)) code.inert=fade===1;
    grid.style.opacity=1-.86*fade;
    // Avoid touching the full menu subtree during the initial scroll.
    if(lastProgress===undefined || p>.125 || lastProgress>.125) {
      const dx=mix(diameter*23/132,mobile ? 0 : Math.min(w*.156,235),zoom);
      const dy=mix(diameter*5/132,(mobile ? fieldTop : h)/2-center+lift,zoom);
      const scale=mix(diameter/5,width,zoom)/Math.max(width,220);
      const tilt=12*(1-zoom);
      phone.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+tilt+'deg) scale('+scale+')';
    }
    lastProgress=p;
    const ready=p>=(mobile ? .27 : .29);
    stage.classList.toggle('managing',ready);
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
      stage.classList.remove('managing');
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
