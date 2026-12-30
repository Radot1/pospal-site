(() => {
  const input = document.querySelector('#logo-file');
  const label = input.closest('label');
  const remove = document.querySelector('.remove-logo');
  const error = document.querySelector('.file-error');
  let version = 0;
  let suggested;
  const thumb=options.querySelector('.thumb');
  const usePalette=options.querySelector('.use-palette');
  usePalette.onclick=()=>editPalette(suggested,'Εφαρμόστηκαν τα χρώματα του λογότυπου.');

  function brightness(rgb) {
    const linear = rgb.map(value => {
      const c = value / 255;
      return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    });
    return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
  }

  function hex(rgb) {
    return '#' + rgb.map(c => Math.round(c).toString(16).padStart(2,'0')).join('');
  }

  // Group neighbouring colours so anti-aliased edges don't win over the logo's solid fills.
  function sampleColors(image) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 80;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, 80, 80);
    const pixels = context.getImageData(0, 0, 80, 80).data;
    const buckets = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i+3] < 128) continue;
      const rgb = [pixels[i], pixels[i+1], pixels[i+2]];
      const key = rgb.map(c => c >> 4).join(',');
      const bucket = buckets.get(key) || {sum:[0,0,0], count:0};
      rgb.forEach((value, channel) => bucket.sum[channel] += value);
      bucket.count++;
      buckets.set(key, bucket);
    }
    if (!buckets.size) throw new Error('Empty image');
    const swatches = Array.from(buckets.values(), ({sum, count}) => {
      const rgb = sum.map(c => c / count);
      const chroma = Math.max(...rgb) - Math.min(...rgb);
      const weight = brightness(rgb) > .88 ? .01 : 1;
      return {rgb, score: Math.sqrt(count) * (20 + chroma) * weight};
    });
    const main = swatches.sort((a,b) => b.score - a.score)[0].rgb;
    const lightLogo = brightness(main) > .69;
    const background = main.map(c => lightLogo ? 13 + c * .06 : 242 + c * .05);
    const text = main.map(c => lightLogo ? 231 + c * .09 : 17 + c * .12);
    let highlight = main;
    while ((brightness(background) + .05) / (brightness(highlight) + .05) < 4.6 && !lightLogo) {
      highlight = highlight.map(c => c * .92);
    }
    return [background, text, highlight].map(hex);
  }

  function showLogo(url) {
    uploaded=Boolean(url);
    sampleIdentity=uploaded || nameInput.value.trim() ? null : selectedPreset;
    thumb.hidden=usePalette.hidden=!url;
    if(url) thumb.src=url;
    else thumb.removeAttribute('src');
    for (const container of document.querySelectorAll('.venue')) {
      container.querySelector('.logo')?.remove();
      if (!url) continue;
      const image = new Image();
      image.className = 'logo';
      image.alt = '';
      image.src = url;
      image.width=100;
      image.height=48;
      container.prepend(image);
    }
    label.querySelector('span').textContent = url ? 'Αλλαγή' : 'Πρόσθεσε λογότυπο';
    remove.hidden = !url;
    error.textContent = '';
  }

  async function loadLogo(file) {
    if (!file) return;
    const current = ++version;
    input.value = '';
    statusLine.textContent='';
    if (file.size > 12 * 1024 * 1024) {
      error.textContent = 'Διάλεξε εικόνα έως 12 MB.';
      return;
    }
    statusLine.textContent='Φόρτωση…';
    error.textContent='';
    const source = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      if (current !== version) return;
      const palette = sampleColors(image);
      const logo = document.createElement('canvas');
      const scale = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
      logo.width = Math.max(1, Math.round(image.naturalWidth * scale));
      logo.height = Math.max(1, Math.round(image.naturalHeight * scale));
      logo.getContext('2d').drawImage(image, 0, 0, logo.width, logo.height);
      takeControl();
      showLogo(logo.toDataURL());
      suggested=palette;
      statusLine.textContent='Το λογότυπο προστέθηκε.';
      personalize();
    } catch {
      if (current === version) statusLine.textContent='';
      if (current === version) error.textContent = 'Δοκίμασε άλλη εικόνα, π.χ. PNG ή JPG.';
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  input.addEventListener('change', () => loadLogo(input.files[0]));
  label.addEventListener('dragover', event => {
    event.preventDefault();
    label.classList.add('dragging');
  });
  label.addEventListener('dragleave', () => label.classList.remove('dragging'));
  label.addEventListener('drop', event => {
    event.preventDefault();
    label.classList.remove('dragging');
    loadLogo(event.dataTransfer.files[0]);
  });
  function clearLogo() {
    version++;
    showLogo(null);
    suggested=null;
    statusLine.textContent='Το λογότυπο αφαιρέθηκε.';
    input.focus();
    personalize();
  }
  remove.addEventListener('click', clearLogo);

})();
