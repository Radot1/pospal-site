// A single pass through the setup illustrations. No scroll or frame loop.
(() => {
  const section=document.querySelector('#setup');
  const list=section.querySelector('ol');
  const steps=Array.from(list.children);
  const pictures=steps.map(step=>step.querySelector('svg'));
  const [source,phone,printer]=pictures;
  const [sourcePrice,phonePrice]=section.querySelectorAll('.setup-price');
  const result=section.querySelector('.update-result');
  const oldPrice=result.querySelector('s').textContent;
  const newPrice=result.querySelector('b');
  const narrow=matchMedia('(max-width:760px)');
  const visible=new Set();
  const running=new Set();
  const route=document.createElement('div');
  route.className='route';
  route.setAttribute('aria-hidden','true');
  // A sibling of the list keeps its three semantic steps intact.
  list.after(route);
  const dots=Array.from({length:15},()=>route.appendChild(document.createElement('i')));
  let phase=0, timer=0, targetPrice;
  function refreshPrice(){
    const current=document.querySelector('.scene .catalog [data-price]').textContent;
    targetPrice=current===oldPrice ? '2,00 €' : current;
    newPrice.textContent=targetPrice;
    if(phase===4) sourcePrice.textContent=phonePrice.textContent=targetPrice;
  }
  refreshPrice();
  section.addEventListener('pricechanged',refreshPrice);
  if(!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  function animate(element,frames,duration,delay=0,easing='ease-out'){
    const a=element.animate(frames,{duration,delay,easing,fill:'backwards'});
    running.add(a);
    a.onfinish=()=>running.delete(a);
  }
  function rise(el,delay=0){
    if(el instanceof SVGElement) return animate(el,[{opacity:0},{opacity:1}],280,delay);
    animate(el,[{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],280,delay);
  }
  function highlight(el){
    const fill=el.closest('svg').querySelector('.price-flash');
    const peak=el===sourcePrice?1:.35;
    animate(fill,[{opacity:0},{opacity:peak,offset:.12},{opacity:peak,offset:.58},{opacity:0}],710);
  }

  // Read geometry once per trip. Each stream has one bend and a fading tail.
  function send(from,to,update=false){
    const vertical=narrow.matches;
    const rect=route.getBoundingClientRect();
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const pitch=vertical?11:14;
    const half=vertical?3.5:4.5;
    const cx=r=>r.left+r.width/2-rect.left-half;
    const cy=r=>r.top+r.height/2-rect.top-half;
    const begin=vertical ? a.bottom-rect.top-half-6 : cx(a)+a.width*(from===phone ? .17:.38);
    const end=vertical ? b.top-rect.top-half+6 : cx(b)-b.width*(to===phone ? .18:.34);
    const base=vertical ? cx(a) : cy(a);
    const duration=vertical?550:720;
    const tails=vertical?4:5;
    const count=vertical?2:3;
    const point=(u,v)=>vertical?'translate3d('+v+'px,'+u+'px,0)':'translate3d('+u+'px,'+v+'px,0)';
    for(let k=0;k<count;k++){
      const sign=k===0?-1:1;
      const offset=k===2?0:sign*pitch;
      const x=begin+(end-begin)*(.17+Math.random()*.15);
      const y=begin+(end-begin)*(.67+Math.random()*.15);
      const bend=base+offset+(k===2?0:sign*pitch*(Math.random()<.5?1:2));
      const lane=base+offset;
      const arrival=base+(update?0:offset*.65);
      const approach=end-(vertical?9:14);
      const path=[
        [begin,lane,0],[x,lane,.19],[x,bend,.34],[y,bend,.66],
        [y,arrival,.81],[approach,arrival,.91],[end,arrival,1]
      ];
      for(let j=0;j<tails;j++){
        const s=1-j*.13;
        const frames=path.map(([u,v,t],i)=>({
          transform:point(u,v)+' scale('+s+')',offset:t,
          opacity:i===0 || i===6 ? 0 : 1-j*.15
        }));
        animate(dots[k*tails+j],frames,duration,k*48+j*44,'linear');
      }
    }
  }

  function after(ms,fn){
    timer=setTimeout(()=>{timer=0;fn()},ms);
  }
  function advance(){
    if(timer || phase===4 || !visible.has(pictures[phase])) return;
    if(phase===0){
      refreshPrice();
      sourcePrice.textContent=phonePrice.textContent=oldPrice;
      steps[0].classList.remove('pending');
      source.querySelectorAll('.order-row').forEach((row,i)=>rise(row,i*160));
      highlight(sourcePrice);
      phase=1;
      after(420,advance);
    } else if(phase===1){
      send(source,phone);
      after(narrow.matches?550:720,()=>{
        steps[1].classList.remove('pending');
        animate(phone.querySelector('.screen'),[{opacity:.18},{opacity:1}],300);
        rise(phone.querySelector('.handset-mark'));
        rise(phone.querySelector('.items'),130);
        phase=2;
        after(540,advance);
      });
    } else if(phase===2){
      send(phone,printer);
      after(narrow.matches?550:720,()=>{
        steps[2].classList.remove('pending');
        animate(printer.querySelector('.light'),[{opacity:1},{opacity:1},{opacity:.15}],620);
        animate(printer.querySelector('.slip'),[
          {transform:'translateY(-46px)'},{transform:'translateY(-20px)',offset:.52},
          {transform:'translateY(-20px)',offset:.59},{transform:'translateY(0)'}
        ],570,90,'ease-in-out');
        animate(printer.querySelector('.receipt-sparks'),[
          {opacity:0},{opacity:1,offset:.45},{opacity:0}
        ],340,560);
        phase=3;
        after(920,update);
      });
    }
  }
  function update(){
    // The second trip deliberately ends at the handset. The QR never moves.
    sourcePrice.textContent=targetPrice;
    highlight(sourcePrice);
    send(source,phone,true);
    after(narrow.matches?570:740,()=>{
      phonePrice.textContent=targetPrice;
      highlight(phonePrice);
      after(280,()=>{
        section.classList.remove('waiting');
        rise(result.querySelector('.change'));
        rise(result.querySelector('p'),140);
        phase=4;
      });
    });
  }
  function finish(){
    clearTimeout(timer);
    timer=0;
    for(const animation of running) animation.cancel();
    running.clear();
    phase=4;
    refreshPrice();
    steps.forEach(step=>step.classList.remove('pending'));
    section.classList.remove('waiting');
  }
  function prepare(){
    if(!motion.matches || document.hidden) return;
    phase=0;
    steps.forEach(step=>step.classList.add('pending'));
    section.classList.add('waiting');
  }
  prepare();
  if(!motion.matches) finish();
  // Don't hide the conclusion while it is still visible below the illustrations.
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target===section){
        if(!entry.isIntersecting && phase>0){
          finish();
          prepare();
        }
      } else if(entry.intersectionRatio>=.35) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    if(!motion.matches || document.hidden) return;
    if(!visible.size && phase>0 && (phase<4 || running.size)) finish();
    if(visible.size){
      if(!phase && !visible.has(source) && source.getBoundingClientRect().bottom<65) finish();
      advance();
    }
  },{threshold:[0,.35],rootMargin:'-48px 0px 0px'});
  observer.observe(section);
  pictures.forEach(el=>observer.observe(el));
  motion.addEventListener('change',finish);
  narrow.addEventListener('change',()=>{if(phase>0) finish()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && phase>0) finish()});
})();
