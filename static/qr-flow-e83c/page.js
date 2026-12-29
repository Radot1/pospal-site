const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const openingStage = document.querySelector('.stage');
const template = document.querySelector('#menu');
for (const phone of document.querySelectorAll('[data-menu]')) {
  phone.append(template.content.cloneNode(true));
  setupMenu(phone);
}

const previewDialog=document.querySelector('#my-menu');
for (const trigger of document.querySelectorAll('.see-menu')) {
  trigger.addEventListener('click',()=>previewDialog.showModal());
}
previewDialog.querySelector('.exit-preview').onclick=()=>previewDialog.close();
previewDialog.onclose=()=>previewDialog.querySelector('.phone').dispatchEvent(new Event('dismissmenu'));
previewDialog.oncancel=event=>{
  if(previewDialog.querySelector('.veil:not([hidden])')) event.preventDefault();
};
document.querySelector(document.documentElement.classList.contains('handoff')
  ? '.site-header a.header-download' : '.header-share').remove();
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
      button.textContent=button.classList.contains('header-share')?'Αντιγράφηκε':'Ο σύνδεσμος αντιγράφηκε';
      setTimeout(()=>button.textContent=title,2600);
    } catch {
      window.prompt('Αντέγραψε τον σύνδεσμο για Windows',url);
    }
  };
}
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

function demonstrate(ready) {
  if (manual) return;
  const next=ready ? identities[1] : null;
  if(sampleIdentity!==next) choose(next);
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

// Reveal the real QR once, without repainting a full-screen tile canvas.
document.querySelector('.scene .code').classList.add('show-tap','ready');
