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
  const settings = stage.querySelector('.settings');
  const art=scene.querySelector('.table-art');
  const nextPrice=settings.querySelector('.next-price');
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
  const phoneHome='translate(-50%,-50%) rotate(12deg)';
  phone.style.transform=phoneHome;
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
  let dims, lastProgress;
  function measure() {
    if (!eligible.matches) return;
    const w=stage.clientWidth, h=stage.clientHeight;
    const mobile=narrow.matches;
    const diameter=Math.min(w*.90,820,h*.84);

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
    const next={w,h,mobile,diameter,fieldTop:fieldTop+2*offset,width,introHeight,travel,
      start:track.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top)};
    if (dims && Object.keys(next).every(key=>dims[key]===next[key])) return;
    dims=next;
    track.style.setProperty('--travel',Math.round(travel*stop)+'px');
    lastProgress=undefined;
    // Lay out the handset at reading size once. The illustration stays at
    // opening size throughout, including when returning from the editor.
    scene.style.setProperty('--diameter',width*5+'px');
    scene.style.left=(w/2-width*2.5)+'px';
    scene.style.top=(introHeight+24+diameter/2-width*2.5)+'px';
    art.style.width=diameter+'px';
    settle();
  }

  function settle() {
    const progress=target();
    manage(progress>(managing ? .52 : .57));
    const p=Math.min(.32,progress);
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
    intro.classList.toggle('offstage',p>.055);
    art.style.opacity=1-fade;
    code.classList.toggle('offstage',p>.155);
    grid.style.opacity=1-.86*fade;
    // Avoid touching the full menu subtree during the initial scroll.
    if(lastProgress===undefined || p>.125 || lastProgress>.125) {
      const dx=mix(diameter*23/132,mobile ? 0 : Math.min(w*.156,235),zoom);
      const dy=mix(diameter*5/132,(mobile ? fieldTop : h)/2-center+lift,zoom);
      const scale=mix(diameter/(5*width),1,zoom);
      const tilt=12*(1-zoom);
      phone.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+tilt+'deg) scale('+scale+')';
    }
    lastProgress=p;
    const ready=p>=(mobile ? .278 : .31);
    if(!ready && scene.classList.contains('editing')) {
      phone.dispatchEvent(new Event('dismissmenu'));
      options.open=false;
    }
    demonstrate(ready);
    scene.classList.toggle('editing',ready);
    settings.classList.toggle('offstage',!ready);
    syncAccess();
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
    mountEditor(active);
    document.documentElement.classList.add('interactive');
    if(active) {
      measure();
    } else {
      manage(false);

      dims=null;
      for(const region of regions) region.inert=false;
      scene.classList.remove('editing');
      for (const el of [scene,settings,intro,phone,code]) {
        el.classList.remove('offstage');
        el.style.removeProperty('opacity');
      }
      grid.style.opacity=scene.style.transform=intro.style.transform=scene.style.left=scene.style.top='';
      phone.style.transform=phoneHome;
      art.style.opacity=art.style.width='';
      demonstrate(true);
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
  // Static receipt in document flow. No pinned-stage geometry or scroll listener.
  document.querySelector('.limits').classList.add('landed');
  const seam=document.querySelector('.perforation');
  for(let i=0;i<28;i++) {
    const dot=document.createElement('i');
    seam.append(dot);
  }
  underlinePromise();
})();
