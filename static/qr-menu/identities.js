// Each print uses its own lettering, spacing and die-cut composition.
const identities = [
  {
    name:'Αυλή', colors:['#f6f2e3','#292d1f','#515d2b'],
    type:`<text x="0" y="21" font-family="Neohellenic" font-size="84" font-weight="700" letter-spacing="-3">Αυλή</text>
      <path d="M-78 32 Q-34 25 48 32 Q-24 30 -78 35Z"/>`,
    print:`<circle r="91" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle r="86" fill="none" stroke="currentColor" stroke-width=".6"/>`,
    angle:-11
  },
  {
    name:'Κύμα', colors:['#f1f8fb','#102443','#104ca8'],
    // A continuous brush line joins the tail of the mu to the baseline.
    type:`<g transform="skewX(-11)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="7">
      <path d="M-77 -27L-78 22 M-42 -29L-76 3Q-65 -3 -59 7Q-44 36 -20 26
      M-36 -9C-41 27 -9 24 -12 -9M-25 -20L-18 -29
      M0 -8L-3 31M0 1C-1 22 17 21 21 -9L21 6Q22 20 33 12
      M67 -5C43 -25 28 17 45 17Q58 18 67 -8Q61 20 79 11"/>
      <path d="M-3 31C18 17 35 38 73 24" stroke-width="4"/></g>`,
    print:`<g fill="none" stroke="currentColor" stroke-width="3">
      <path d="M-58 59q15 -12 30 0t30 0t30 0t30 0M-46 70q12 -10 24 0t24 0t24 0t24 0"/></g>`,
    angle:6
  },
  {
    name:'Στοά', colors:['#201f1e','#fff6e8','#ff874b'],
    type:`<text y="25" font-family="Fira Condensed" font-weight="900" font-size="75" letter-spacing="-3">ΣΤΟΑ</text>`,
    print:`<path d="M-44 -52H44M-44 52H44" stroke="currentColor" stroke-width="7"/>`,
    angle:-6
  },
  {
    name:'Ρόδι', colors:['#fff0e4','#381924','#8e1939'],
    type:`<text y="19" font-family="Didot" font-size="74" letter-spacing="-2">Ρόδι</text>`,
    print:`<g transform="translate(0 -53)" stroke="currentColor" fill="none" stroke-width="2.4">
      <path d="M-6 -12L-11 -22L-2 -18L2 -25L5 -17L13 -21L8 -11C30 0 14 21 0 18C-21 20 -24 -8 -6 -12ZM1 -12Q-8 -3 0 17"/>
      <path d="M4 -11Q20 -25 33 -13Q18 -8 4 -11Z" fill="currentColor"/>
      <path d="M6 -5L8 -2M10 1L11 5M5 5L6 9" stroke-width="3"/></g>
      <path d="M-35 62Q0 68 35 62" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
    get tablePrint() {
      return this.print.replace('translate(0 -53)', 'translate(-58 -10) scale(.8)');
    },
    angle:9
  },
  {
    name:'Άμμος', colors:['#f5e1c4','#382319','#a13f21'],
    type:`<text y="13" font-family="Commissioner" font-size="55" letter-spacing=".5" font-weight="560">άμμος</text>`,
    print:`<g stroke="currentColor" fill="none">${Array.from({length:7},(_,i)=>
      `<path d="M-98 ${45+i*6} C-12 ${10+i*8} 4 ${90+i*4} 98 ${37+i*7}" stroke-width="2"/>`).join('')}</g>`,
    angle:-8
  }
];

function artwork(preset, coaster=false) {
  const box=coaster ? '-100 -100 200 200' : '-104 -43 208 86';
  return `<svg aria-hidden="true" viewBox="${box}" fill="currentColor" text-anchor="middle">
    ${coaster ? preset.print : ''}
    <g transform="scale(${coaster ? .85 : 1})">${preset.type}</g>
  </svg>`;
}