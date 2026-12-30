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
const options=document.querySelector('.appearance');
nameInput.addEventListener('keydown',event=>{
  if(event.key==='Enter') nameInput.blur();
});
nameInput.addEventListener('focus',()=>nameInput.select());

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
  selectedPreset=preset;
  undo.hidden=true;
  sampleIdentity=nameInput.value.trim() || uploaded ? null : preset;
  colors.forEach((field,i)=>field.value=preset ? preset.colors[i] : field.defaultValue);
  personalize();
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
const repair = options.querySelector('.contrast');
const hexInputs=Array.from(options.querySelectorAll('.hex'));
const warning=options.querySelector('.contrast-note');
const undo=options.querySelector('.undo');
const statusLine=options.querySelector('.brand-status');
const hexError=options.querySelector('#hex-error');
let previousPalette;
let selectedPreset=identities[1];

function editPalette(values, message) {
  previousPalette=colors.map(field=>field.value);
  undo.hidden=false;
  colors.forEach((field,i)=>field.value=values[i]);
  takeControl();
  personalize();
  statusLine.textContent=message;
}
repair.addEventListener('click',()=>{
  const bg=colors[0].value;
  editPalette(colors.map((field,i)=>i && !readable(bg,field.value) ? fallback(bg) : field.value),'Η αντίθεση βελτιώθηκε.');
  undo.focus();
});
undo.addEventListener('click',()=>{
  colors.forEach((field,i)=>field.value=previousPalette[i]);
  undo.hidden=true;
  personalize();
  statusLine.textContent='Η αλλαγή αναιρέθηκε.';
  options.querySelector('.reset').focus();
});
options.querySelector('.reset').addEventListener('click',()=>{
  editPalette(selectedPreset.colors,'Επανήλθαν τα χρώματα του σουβέρ.');
});
const editBrand=document.querySelector('.edit-brand');
const settings=editBrand.closest('.settings');
const sheet=document.querySelector('#brand-editor');
const done=sheet.querySelector('.brand-done');
const back=options.querySelector('.back-coasters');
const desktopEditor=matchMedia('(min-width:761px)');
const hexToggle=options.querySelector('.show-hex');
function toggleCodes(show) {
  hexToggle.setAttribute('aria-expanded',String(show));
  hexInputs.forEach(input=>input.hidden=!show);
  hexError.textContent='';
}
hexToggle.onclick=()=>toggleCodes(hexInputs[0].hidden);
colors.forEach(field=>field.addEventListener('change',()=>toggleCodes(true)));

function showEditor() {
  if(desktopEditor.matches) {
    options.hidden=false;
    settings.classList.add('editing-brand');
    settings.scrollIntoView({block:'center',behavior:'instant'});
    settings.querySelector('h2').focus({preventScroll:true});
  } else {
    sheet.showModal();
    sheet.scrollTop=0;
    options.querySelector('.brand-scroll').scrollTop=0;
  }
}
function returnToCoasters() {
  settings.classList.remove('editing-brand');
  options.hidden=true;
  editBrand.focus({preventScroll:true});
}
function placeEditor() {
  // Keep the same inputs, uploaded logo and undo history across rotations.
  const editing=sheet.open || settings.classList.contains('editing-brand');
  if(sheet.open) sheet.close();
  settings.classList.remove('editing-brand');
  options.hidden=desktopEditor.matches;
  if(desktopEditor.matches) {
    nameInput.after(options);
    editBrand.removeAttribute('aria-haspopup');
    editBrand.setAttribute('aria-controls',options.id);
  } else {
    done.before(options);
    editBrand.setAttribute('aria-haspopup','dialog');
    editBrand.setAttribute('aria-controls',sheet.id);
  }
  if(editing) showEditor();
}
placeEditor();
desktopEditor.addEventListener('change',placeEditor);
editBrand.onclick=()=>{
  toggleCodes(false);
  showEditor();
};
back.onclick=returnToCoasters;
settings.addEventListener('keydown',event=>{
  if(event.key==='Escape' && settings.classList.contains('editing-brand')) returnToCoasters();
});
sheet.querySelector('.brand-close').onclick=done.onclick=()=>sheet.close();

function syncFields() {
  hexInputs.forEach((input,i)=>{
    if(document.activeElement!==input) input.value=colors[i].value.toUpperCase();
  });
}
hexInputs.forEach((input,i)=>{
  input.addEventListener('input',()=>{
    hexError.textContent='';
    const raw=input.value.trim().replace(/^#/,'');
    if(/^[a-f0-9]{6}$/i.test(raw)) {
      colors[i].value='#'+raw;
      colors[i].dispatchEvent(new Event('input'));
    }
  });
  input.addEventListener('blur',()=>{
    if(!/^#?[a-f0-9]{6}$/i.test(input.value.trim())) {
      hexError.textContent='Γράψε 6 ψηφία HEX, π.χ. #176B4D. Κρατήσαμε το προηγούμενο χρώμα.';
    }
    input.value=colors[i].value.toUpperCase();
  });
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter') input.blur();
  });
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
  syncFields();
  const weak=[];
  if(!safeInk) weak.push('κείμενο');
  if(!readable(background,accent)) weak.push('έμφαση');
  repair.hidden=!weak.length;
  warning.textContent=weak.length ? 'Χαμηλή αντίθεση στο φόντο ('+weak.join(' και ')+').' : '';
  theme.setProperty('--tool-ink',safeInk ? ink : fallback(background));
  theme.setProperty('--canopy-ink', light ? '#101910' : '#fffef7');
  theme.setProperty('--signal', light ? 'color-mix(in srgb,var(--accent) 46%,#101910)' : accent);
}
fields.forEach(field => field.addEventListener('input', () => {
  takeControl();
  if(field===nameInput) sampleIdentity=nameInput.value.trim() || uploaded ? null : selectedPreset;
  else {
    undo.hidden=true;
    hexError.textContent='';
    statusLine.textContent='';
  }
  personalize();
}));
choose(selectedPreset);

// Reveal the real QR once, without repainting a full-screen tile canvas.
document.querySelector('.scene .code').classList.add('show-tap','ready');
