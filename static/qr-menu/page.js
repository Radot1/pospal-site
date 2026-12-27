const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const openingStage = document.querySelector('.stage');
let openingProgress=0;
let readingHeadline = motion.matches && !scrollY && !location.hash;
if (readingHeadline) {
  openingStage.classList.add('reading');
  function startScene() {
    if (!readingHeadline) return;
    readingHeadline = false;
    openingStage.classList.add('headline-read');
    openingStage.classList.replace('reading','revealing');
    setTimeout(() => openingStage.classList.remove('revealing'), 450);
    window.removeEventListener('scroll',startScene);
    openingStage.removeEventListener('focusin',startScene);
  }
  window.addEventListener('scroll',startScene,{passive:true});
  openingStage.addEventListener('focusin',startScene);
  setTimeout(startScene,2200);
}
const originalPalette = ['#106334', '#35ed78', '#e6ab37', '#3e64bf'];
let palette = originalPalette;
const cellSize = 14;

// Sample the rendered headline so the squares follow the actual Greek lettering.
async function assembleHeadline() {
  const word = openingStage.querySelector('.intro h1 > strong');
  const animation = word.getAnimations().find(a => a.animationName === 'forever');
  if (!animation) return;
  await document.fonts.ready;
  const {delay} = animation.effect.getTiming();
  if (!readingHeadline || animation.currentTime > delay) return;
  assembleLetters(word,word.closest('.intro'),animation,originalPalette,true);
}

// Sample the final type in place so the last squares meet the printed glyphs.
function assembleLetters(word,parent,animation,inks,headline=false) {
  const {delay,duration}=animation.effect.getTiming();
  const style = getComputedStyle(word);
  const ink = style.color;
  const size = parseFloat(style.fontSize);
  const step = Math.max(3,Math.round(size / 11));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {if(!headline) animation.cancel(); return;}
  const pad = step * (headline ? 6 : 8);
  const box = word.getBoundingClientRect();
  const origin = parent.getBoundingClientRect();
  const w = canvas.width = Math.ceil(box.width) + 2*pad;
  const h = canvas.height = Math.ceil(box.height) + 2*pad;
  ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
  ctx.letterSpacing = style.letterSpacing;
  const metrics = ctx.measureText(word.textContent);
  const baseline = (h + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent)/2;
  ctx.fillText(word.textContent,pad,baseline);
  const mask = ctx.getImageData(0,0,w,h).data;
  const tiles = [];
  for (let y=pad; y<h-pad; y+=step) {
    for (let x=pad; x<w-pad; x+=step) {
      if (mask[(y*w+x)*4+3]<100) continue;
      const i = tiles.length;
      tiles.push({x,y,dx:((i*7)%11-5)*step,dy:((i*5)%9-4)*step,
        lag:.18*x/w+.12*(i%7)/7,color:inks[i%inks.length]});
    }
  }
  if (!tiles.length) {if(!headline) animation.cancel(); return;}
  ctx.clearRect(0,0,w,h);
  canvas.setAttribute('aria-hidden','true');
  canvas.style.inset = (box.top-origin.top-pad)+'px auto auto '+(box.left-origin.left-pad)+'px';
  parent.append(canvas);
  if(headline) word.classList.add('assembling');
  function draw() {
    const t = (animation.currentTime-delay)/duration;
    if ((headline && !readingHeadline) || !motion.matches || t>=1 || animation.playState==='idle' ||
        word.offsetWidth!==Math.round(box.width)) {
      canvas.remove();
      if(headline) word.classList.remove('assembling');
      else animation.cancel();
      return;
    }
    if (t>0) {
      ctx.clearRect(0,0,w,h);
      for (const tile of tiles) {
        const progress = Math.min(1,(t-tile.lag)/.47);
        if (progress<=0) continue;
        const drift = (1-progress)**3;
        ctx.globalAlpha = Math.min(1,progress*4,(1-t)*5);
        ctx.fillStyle = progress<.96 ? tile.color : ink;
        ctx.fillRect(Math.round(tile.x+tile.dx*drift-step/2),
          Math.round(tile.y+tile.dy*drift-step/2),step-1,step-1);
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
if (readingHeadline) assembleHeadline();

function pixel(parent, x, y, color) {
  const tile = document.createElement('i');
  tile.setAttribute('aria-hidden', 'true');
  tile.style.left = x * cellSize + 'px';
  tile.style.top = y * cellSize + 'px';
  tile.style.background = color;
  parent.append(tile);
  return tile;
}

for (const grid of document.querySelectorAll('.grid')) {
  let previous, pending, latest;
  const surface = grid.closest('.stage,.last-word,.guidebook');
  surface.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType === 'touch') return;
    latest = event;
    if (!pending) pending = requestAnimationFrame(paint);
  });
  function paint() {
    pending = 0;
    const event = latest;
    if (!grid.offsetWidth || (surface.closest('.tracking') && surface.querySelector('.settings').style.opacity > 0)) return;
    const bounds = grid.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientY > bounds.bottom) return;
    const x = Math.floor((event.clientX - bounds.left) / cellSize);
    const y = Math.floor((event.clientY - bounds.top) / cellSize);
    const dx = x - (previous?.x ?? x);
    const dy = y - (previous?.y ?? y);
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (previous && !steps) return;
    for (let i = 0; i < Math.min(steps || 1, 16); i++) {
      const col = x - Math.round(dx * i / (steps || 1));
      const row = y - Math.round(dy * i / (steps || 1));
      const tile = pixel(grid, col, row, palette[Math.abs(col + row) % 4]);
      tile.animate([{opacity:1}, {opacity:0, transform:'scale(.25)'}], 820)
        .onfinish = () => tile.remove();
    }
    previous = {x, y};
  }
  surface.addEventListener('pointerleave', () => {
    cancelAnimationFrame(pending);
    pending = previous = undefined;
  });
}

const opening = document.querySelector('.opening');
const dispatch = document.querySelector('.dispatch');
const template = document.querySelector('#menu');
for (const phone of document.querySelectorAll('[data-menu]')) {
  phone.append(template.content.cloneNode(true));
  setupMenu(phone);
}

const previewDialog=document.querySelector('#my-menu');
document.querySelector('.souvenir .code').addEventListener('click',()=>previewDialog.showModal());
previewDialog.querySelector('.exit-preview').onclick=()=>previewDialog.close();
previewDialog.onclose=()=>previewDialog.querySelector('.phone').dispatchEvent(new Event('dismissmenu'));
previewDialog.oncancel=event=>{
  if(previewDialog.querySelector('.veil:not([hidden])')) event.preventDefault();
};
// Windows tablets can run the installer directly.
if (!/Win/.test(navigator.userAgentData?.platform || navigator.platform) ||
    /Android|iPhone|iPad/.test(navigator.userAgent)) document.documentElement.classList.add('handoff');
for(const button of document.querySelectorAll('.save-link')) {
  const title=button.textContent;
  button.onclick=async()=>{
    const url='https://pospal.gr/qr-menu/#setup';
    if(navigator.share) {
      try {
        await navigator.share({title:'QR μενού | POSPal για Windows',text:'Δωρεάν QR μενού για πάντα. Κατέβασε το POSPal για Windows. Οι 30 ημέρες αφορούν μόνο την παραγγελιοληψία.',url});
        button.dispatchEvent(new CustomEvent('qr-handoff',{detail:'share'}));
        return;
      } catch(error) {
        if(error.name==='AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      button.dispatchEvent(new CustomEvent('qr-handoff',{detail:'copy'}));
      button.textContent='Ο σύνδεσμος αντιγράφηκε';
      setTimeout(()=>button.textContent=title,2600);
    } catch {
      window.prompt('Αντέγραψε τον σύνδεσμο για Windows',url);
    }
  };
}
const lookToggle=document.querySelector('.change-look');
const looks=document.querySelector('#looks');
function setLooks(open) {
  looks.hidden=!open;
  lookToggle.setAttribute('aria-expanded',String(open));
}
lookToggle.onclick=()=>setLooks(looks.hidden);
lookToggle.parentElement.addEventListener('keydown',event=>{
  if(event.key==='Escape') {setLooks(false);lookToggle.focus({preventScroll:true})}
});
document.addEventListener('pointerdown',event=>{
  if(!looks.hidden && !lookToggle.parentElement.contains(event.target)) setLooks(false);
});
const nameInput = document.querySelector('#venue');
const toolsPanel=document.querySelector('.tools');
const options=toolsPanel.querySelector('details');
function mountEditor(tracking) {
  const host=document.querySelector(tracking ? '.scene .phone' : '.preview .phone');
  host.append(toolsPanel);
  host.querySelector('.venue').append(nameInput);
}
nameInput.addEventListener('keydown',event=>{
  if(event.key==='Enter') nameInput.blur();
});
nameInput.addEventListener('focus',()=>nameInput.select());
toolsPanel.addEventListener('keydown',event=>{
  if (event.key==='Escape') options.open=false;
});
const colors = ['background','ink','accent'].map(id => document.getElementById(id));
const fields = [nameInput,...colors];
let sampleIdentity=null;
let manual=false;
let uploaded=false;
const strips=document.querySelectorAll('.swatches');
function takeControl() {
  manual=true;
  openingStage.classList.add('personalising');
}
function choose(preset) {
  sampleIdentity=nameInput.value.trim() || uploaded ? null : preset;
  colors.forEach((field,i)=>field.value=preset ? preset.colors[i] : field.defaultValue);
  personalize();
}
let nameShown=false;
function demonstrate(p) {
  if (manual) return;
  const next=p<.335 ? null : identities[p<.432 ? 0 : 1];
  if (sampleIdentity===next) return;
  const showName=!nameShown && motion.matches && sampleIdentity===identities[0] && next===identities[1] && p<.52;
  choose(next);
  if(showName) {
    nameShown=true;
    document.querySelector('.scene .venue svg')?.animate(
      [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],
      {duration:460,easing:'ease-out'}
    );
  }
}
for (const strip of strips) {
  identities.forEach(preset=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',preset.name);
    const [paper,ink,accent]=preset.colors;
    button.style.setProperty('--swatch',accent);
    button.style.setProperty('--stock',paper);
    button.style.setProperty('--type',ink);
    button.style.setProperty('--angle',preset.angle+'deg');
    button.innerHTML=artwork(preset,true);
    button.addEventListener('click',()=>{
      takeControl();
      choose(preset);
      if(strip===looks) {
        lookToggle.focus({preventScroll:true});
        requestAnimationFrame(()=>setLooks(false));
      }
    });
    strip.append(button);
  });
}
function luminance(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(channel => {
    const n = parseInt(channel,16)/255;
    return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
  });
  return r*.2126 + g*.7152 + b*.0722;
}
function readable(bg, fg) {
  const a = luminance(bg), b = luminance(fg);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05) >= 4.5;
}
function fallback(bg) {
  return luminance(bg) > .179 ? '#000000' : '#ffffff';
}
const repair = toolsPanel.querySelector('.contrast');
function improveContrast() {
  const bg = colors[0].value;
  for (const field of colors.slice(1)) {
    if (!readable(bg,field.value)) field.value = fallback(bg);
  }
}
repair.addEventListener('click',()=>{
  improveContrast();
  personalize();
  options.querySelector('summary').focus();
});

function personalize() {
  const name=nameInput.value.trim() || sampleIdentity?.name || '';
  document.querySelector('.scene').classList.toggle('has-print',Boolean(name || uploaded || manual && colors.some(c=>c.value!==c.defaultValue)));
  for (const strip of strips) {
    Array.from(strip.children).forEach((button,i)=>{
      const active=colors.every((field,k)=>field.value===identities[i].colors[k]);
      button.setAttribute('aria-pressed',String(active));
    });
  }
  const logo=document.querySelector('.scene .logo')?.src;
  updatePrint(sampleIdentity,name,logo,colors.map(input=>input.value));
  for(const venue of document.querySelectorAll('.venue')) {
    if (venue.dataset.sample===(sampleIdentity?.name || '')) continue;
    venue.dataset.sample=sampleIdentity?.name || '';
    venue.querySelector('svg')?.remove();
    if (sampleIdentity) venue.insertAdjacentHTML('afterbegin',artwork(sampleIdentity));
  }
  for (const label of document.querySelectorAll('.venue [data-name]')) {
    label.textContent=name;
    label.classList.toggle('long-name',name.length>22);
  }
  const [background, ink, accent] = colors.map(input => input.value);
  const theme = document.documentElement.style;
  theme.setProperty('--menu-bg', background);
  theme.setProperty('--menu-ink', ink);
  theme.setProperty('--accent', accent);
  const light = luminance(accent) > .179;
  const safeInk = readable(background,ink);
  repair.hidden = safeInk && readable(background,accent);
  theme.setProperty('--tool-ink',safeInk ? ink : fallback(background));
  theme.setProperty('--canopy-ink', light ? '#101910' : '#fffef7');
  theme.setProperty('--signal', light ? 'color-mix(in srgb,var(--accent) 46%,#101910)' : accent);
  palette = [...originalPalette];
  if (colors.every(input => input.value === input.defaultValue)) return;
  palette[0] = accent;
  palette[1] = 'color-mix(in srgb,' + accent + ' 60%, white)';
  palette[2] = ink;
  palette[3] = 'color-mix(in srgb,' + accent + ' 80%, ' + background + ')';
}
fields.forEach(field => field.addEventListener('input', () => {
  takeControl();
  if (field===colors[0]) improveContrast();
  if (field===nameInput) sampleIdentity=null;
  personalize();
}));
document.querySelector('.reset').addEventListener('click', () => {
  takeControl();
  sampleIdentity=null;
  fields.forEach(field => field.value = field.defaultValue);
  personalize();
});
personalize();

const price = dispatch.querySelector('.guest [data-price]');
price.setAttribute('role','status');
const amount = document.querySelector('#amount');
const form = document.querySelector('form');
amount.addEventListener('invalid',showPending);
let publication = false, previewTimer, priceEdited = false;
let demo, demoFrame, lastStep=0, shown=0, pausedAt=0, reverseFrom;
function setMenuPrice(value) {
  for(const label of document.querySelectorAll('.phone [data-price], .setup-price')) label.textContent=value;
}
function cancelDemo() {
  clearTimeout(previewTimer);
  previewTimer=0;
  cancelAnimationFrame(demoFrame);
  if(demo) {
    document.querySelector('.signals').replaceChildren();
    document.querySelector('.plants').removeAttribute('transform');
    cafe.setUpdating(false);
    demo=null;
  }
  lastStep=shown=0;
  reverseFrom=null;
}
// Scroll drives the wave. At rest let it finish so visitors can watch hands-free.
function scrubPrice(step) {
  if(priceEdited || publication || step===lastStep) return;
  if(!demo && step===0) return;
  if(!demo) demo=cafe.broadcast(amount.defaultValue+' €',true,value=>{
    setMenuPrice(value);
    if(value!==euros(products[0][2]) && shown<1) pulsePrice();
  },true);
  cancelAnimationFrame(demoFrame);
  const reverse=step<lastStep;
  // Anchor the return trip to what actually finished playing, including idle time.
  if(reverse) {
    reverseFrom ??= {at:lastStep,progress:shown};
    const threshold=Math.max(.001,reverseFrom.at-Math.min(.065,reverseFrom.at*.25));
    shown=reverseFrom.progress*Math.min(1,step/threshold);
  } else {
    reverseFrom=null;
    shown=Math.max(step,shown);
  }
  lastStep=step;
  demo(shown);
  if(!step || step===1 || reverse || shown===1) return;
  pausedAt=performance.now();
  const from=shown;
  function finish(now) {
    if(now>pausedAt+150) {
      shown=Math.min(1,from+(now-pausedAt-150)/3300);
      demo(shown);
    }
    if(shown<1) demoFrame=requestAnimationFrame(finish);
  }
  demoFrame=requestAnimationFrame(finish);
}
function previewPrice(visible) {
  if (publication || priceEdited) return;
  if (!visible) {
    clearTimeout(previewTimer);
    previewTimer = 0;
  } else if (!previewTimer) {
    previewTimer = setTimeout(()=>sendPrice(amount.defaultValue + ' €'),motion.matches ? 650 : 0);
  }
}
const pending=document.querySelector('#pending');
function showPending() {
  pending.textContent=!amount.validity.valid ? 'Γράψε μια τιμή όπως 2,50.' :
    euros(Math.round(Number(amount.value.replace(',','.'))*100))!==price.textContent ? 'Η αλλαγή δεν εφαρμόστηκε ακόμη.' : '';
}
amount.addEventListener('input',()=>{
  showPending();
  if(demo) {
    const current=price.textContent;
    cancelDemo();
    cafe.broadcast(current,false,()=>setMenuPrice(current));
  }
  previewPrice(false);
  priceEdited = true;
  arrival.disconnect();
});
function pulsePrice() {
  if (motion.matches) price.animate([{transform:'scale(1.2)'},{transform:'scale(1)'}], 440);
}
function sendPrice(value) {
  cancelDemo();
  publication = true;
  pending.textContent='';
  document.querySelector('#my-menu [data-price]').textContent=value;
  dispatch.querySelector('.guest .catalog').scrollTop = 0;
  cafe.broadcast(value, motion.matches, () => {
    setMenuPrice(value);
    pulsePrice();
  });
}

const arrival = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  if(document.querySelector('.journey.tracking')) return;
  arrival.disconnect();
  previewPrice(true);
});
function observeArrival() {
  if (!publication) arrival.observe(document.querySelector('.reveal-point'));
}

form.addEventListener('submit', event => {
  event.preventDefault();
  priceEdited=true;
  amount.value = Number(amount.value.replace(',', '.')).toFixed(2).replace('.', ',');
  const displayPrice=amount.value.replace(/,00$/, '');
  document.querySelector('#price-title span').textContent='Ο εσπρέσο στα '+displayPrice+' €.';
  sendPrice(amount.value + ' €');
});

// Sampled from the 33 by 33 modules of qr-menu-live-code.png for file:// previews.
const modules = [
  '111111100101001110110010101111111',
  '100000100111111101111110101000001',
  '101110101010001101110101101011101',
  '101110101000001101000101101011101',
  '101110100001011110110111001011101',
  '100000100010010100000110101000001',
  '111111101010101010101010101111111',
  '000000000001010011101011000000000',
  '000110110101000110100011000001100',
  '101101001000100000100011010110100',
  '010000101000010110001101011100111',
  '001111011100011100010000010110110',
  '001000111010000001100110111101000',
  '110001001000101100000111010101010',
  '001111111011001010111000100111000',
  '011111011000110001001000110011110',
  '001011100001101001011001011110010',
  '011111010011101100011010111111001',
  '111100101010101101110011011101101',
  '111100000101111000100011101111111',
  '010010111100100111100000100001010',
  '111111011001110110110100100111100',
  '101100100010100111101011101110111',
  '101000000011010101000001000100100',
  '111011111111101000100000111111011',
  '000000001110101001111110100011010',
  '111111101101101101110001101010100',
  '100000100101100110001110100010110',
  '101110101101111000101111111111010',
  '101110101111010101101111010101110',
  '101110100000110010101111100010011',
  '100000100000100111111111000001111',
  '111111100000111011011011111011000',
];

const openingCode = opening.querySelector('.code');
openingCode.classList.add('show-tap');
function assembleCode() {
  if (opening.querySelector(':scope > canvas')) return;
  if (!motion.matches || opening.closest('.past-table')) {
    openingCode.classList.add('ready');
    return;
  }
  const image = opening.querySelector('.code img');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) return;
  opening.append(canvas);
  const bounds = opening.getBoundingClientRect();
  const target = image.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = bounds.width * scale;
  canvas.height = bounds.height * scale;
  canvas.style.width = bounds.width + 'px';
  canvas.style.height = bounds.height + 'px';
  context.scale(scale, scale);
  // Assemble on the page grid, then align each module with the tilted print.
  const rotation = new DOMMatrix(getComputedStyle(image.parentElement).transform);
  const angle = Math.atan2(rotation.b,rotation.a);
  // The camera scales the entire table, including the print.
  const projectedWidth = target.width / (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)));
  const size = projectedWidth * 512 / 576 / modules.length;
  const centerModule = (modules.length - 1) / 2;
  const top = target.top - bounds.top;
  const intro = opening.querySelector('.intro').getBoundingClientRect();
  const particles = [];
  modules.forEach((row, y) => {
    [...row].forEach((bit, x) => {
      if (bit === '0') return;
      const finder = (x < 7 && (y < 7 || y >= 26)) || (x >= 26 && y < 7);
      const side = Math.random() < .5 ? 1 : -1;
      const distance = Math.random() * bounds.width * .42;
      const startX = bounds.width / 2 + side * (bounds.width / 2 - distance);
      const insideText = startX > intro.left - bounds.left && startX < intro.right - bounds.left;
      const minY = insideText ? intro.bottom - bounds.top : 0;
      const startY = minY + Math.random() * (top + 140 - minY);
      const dx = (x - centerModule) * size;
      const dy = (y - centerModule) * size;
      particles.push({
        x: Math.floor(startX / cellSize) * cellSize,
        y: Math.floor(startY / cellSize) * cellSize,
        offsetX: dx*rotation.a + dy*rotation.c - size/2,
        offsetY: dx*rotation.b + dy*rotation.d - size/2,
        delay: finder ? Math.random() * 280 : 360 + Math.random() * 1260,
        color: palette[(x + y) % palette.length]
      });
    });
  });
  openingCode.classList.remove('ready');
  image.style.opacity = '0';
  let start;
  function draw(now) {
    if (readingHeadline && motion.matches) return requestAnimationFrame(draw);
    start ??= now;
    const elapsed = Math.max(now-start,2830*openingProgress);
    if (elapsed >= 2830 || opening.closest('.past-table') || !motion.matches || opening.clientWidth !== Math.round(bounds.width)) {
      image.style.opacity = '';
      canvas.remove();
      openingCode.classList.add('ready');
      return;
    }
    // The print moves with the table even when scrolling during the assembly.
    const liveTarget = image.getBoundingClientRect();
    const viewport = opening.getBoundingClientRect();
    const cx = liveTarget.left - viewport.left + liveTarget.width / 2;
    const cy = liveTarget.top - viewport.top + liveTarget.height / 2;
    const ratio = liveTarget.width / target.width;
    const heading = opening.querySelector('.intro').getBoundingClientRect();
    context.clearRect(0, 0, bounds.width, bounds.height);
    for (const point of particles) {
      const t = Math.min(1, (elapsed - point.delay) / 1100);
      if (t <= 0) continue;
      const progress = t * t * (3 - 2 * t);
      const x = point.x + (cx + point.offsetX * ratio - point.x) * progress;
      const y = point.y + (cy + point.offsetY * ratio - point.y) * progress;
      if (y < heading.bottom - viewport.top && x > heading.left - viewport.left && x < heading.right - viewport.left) continue;
      const width = 13 + (size * ratio - 13) * progress;
      context.globalAlpha = Math.min(1, t * 3) * (.22 + .78 * progress);
      context.fillStyle = progress > .83 ? '#07120b' : point.color;
      context.save();
      context.translate(x + width/2,y + width/2);
      context.rotate(angle * progress);
      context.fillRect(-width/2-.15,-width/2-.15,width+.3,width+.3);
      context.restore();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

const assembly = new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= .35) assembleCode();
}, {threshold:.35});
document.fonts.ready.then(() => assembly.observe(opening.querySelector('.code')));
