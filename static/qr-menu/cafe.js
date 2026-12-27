/* One plan, in drawing units. Phones and their signal endpoints share coordinates. */
const cafe = (() => {
  const stage = document.querySelector('.cafe');
  const use = (id,x,y,angle=0,scale=1) =>
    `<use href="#${id}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;
  const tables = [
    // The camera is anchored to the marble table.
    {x:500,y:390,r:66,chairs:[[-87,15,68],[73,-16,-98]],
      qr:[-24,-18,-5],phone:[23,5,12,.44],props:[['espresso',-18,19],['water-glass',9,-37]]},
    {x:217,y:354,w:162,h:92,chairs:[[-41,-59,171],[46,-61,186],[-46,66,8],[66,67,-27]],
      qr:[20,-24,0],phone:[-32,15,-8,.34],props:[['espresso',-55,-22,145],['water-glass',51,18,62],['freddo',49,-18,25]]},
    {x:787,y:179,w:146,h:86,chairs:[[-44,58,-5],[38,58,14]],
      qr:[-49,-20,4],phone:[19,-15,173,.34],props:[['water-glass',-19,18,-28],['espresso',49,19]]},
    {x:803,y:332,r:53,chairs:[[-71,-18,120],[39,55,-24]],
      qr:[14,-22,8],phone:[-23,-6,104,.34],props:[['espresso',19,14,68]]},
    {x:149,y:560,r:46,chairs:[[-59,7,83],[57,-11,-102]],
      qr:[-15,14,12],phone:[15,8,-45,.30],props:[['sipping',-13,-19]]},
    {x:367,y:602,w:97,h:82,chairs:[[-81,33,52],[72,-19,-112]],
      qr:[23,17,0],phone:[-22,-11,94,.32],props:[['espresso',21,-19,8],['espresso',-10,20,85]]},
    {x:722,y:562,w:163,h:90,chairs:[[-96,14,75],[19,65,-17],[97,-7,-89]],
      qr:[-21,-21,-14],phone:[-22,16,-14,.33],props:[['espresso',-55,-15,128],['water-glass',18,20],['freddo',63,5,39],['snack',29,-17]]}
  ];

  const definitions = `
    <g id="studio-stone" stroke="none">
      <path fill="#19392c" d="M-7 -66C-39.6 -63 -66.3 -35 -66.2 -.7C-66.5 36.3 -36.1 66.5 .1 66.1C38 66.1 66 35 66.2 .8C66.7 -38.2 33.1 -70 -7 -66Z"/>
      <clipPath id="stone-face"><path d="M-7 -65.2C-39 -62.1 -65.2 -34.8 -65.4 -.7C-65.4 35.6 -36 65 .1 65.2C37.4 65.3 65 34.8 65.5 .8C65.6 -37.9 33 -69.1 -7 -65.2Z"/></clipPath>
      <g clip-path="url(#stone-face)">
        <rect x="-67" y="-67" width="134" height="134" fill="#fcfaf2"/>
        <path fill="#e2e2d6" d="M-48 -54L-37 -58C-37 -49 -31 -50 -30 -45Q-29 -41 -23 -40C-21 -36 -22 -35 -16 -29L-21 -28Q-23 -34 -29 -35L-33 -40C-39 -41 -38 -46 -45 -47Z"/>
      </g>
    </g>
    <g id="espresso" stroke="#19392c" stroke-width=".66" stroke-linejoin="round" fill="#fffef9">
      <path id="saucer" d="M-5 -13.1C2 -16 11 -12 13.4 -4.4C16 3 12.1 11.6 4.1 13.6C-4 15.5 -12.2 11.1 -13.7 3C-15.1 -4.3 -11.2 -11 -5 -13.1Z"/>
      <g id="little-cup">
      <path transform="rotate(-29 0 -2)" fill-rule="evenodd" d="M-6 -5.3L-9.4 -7.5C-11 -8.7 -8.7 -12.1 -7 -11L-3.7 -8.3ZM-6 -6.5L-8.6 -8.3Q-9.4 -9.1 -8 -9.8L-5 -7.8Z" stroke-width=".48"/>
      <path d="M-8 -1.5C-8.3 -6.1 -4.7 -10.2 .1 -10.3C5.4 -10.6 9 -6.9 9.1 -2.3C9.3 2.8 5.3 6.7 .6 6.8C-4.3 7 -7.9 3.5 -8 -1.5Z"/>
      <path fill="#582c20" stroke="none" d="M-6.7 -1.6C-6.9 -5.6 -3.8 -8.9 .1 -9C4.4 -9.3 7.7 -6.1 7.8 -2.1C8 2.1 4.6 5.3 .7 5.5C-3.4 5.6 -6.4 2.7 -6.7 -1.6Z"/>
      </g>
      <path fill="#d7ded6" stroke-width=".5" transform="translate(-.6 .8) rotate(25 0 9)" d="M-5 9.4C-7 12.2 -12 11.3 -12 8.8C-12 6.2 -7 5.9 -5 8.4L10 8Q12 8.9 10 9.7Z"/>
    </g>
    <g id="sipping" stroke="#19392c" stroke-width=".66" stroke-linejoin="round" fill="#fffef9">
      <use href="#saucer"/>
      <g id="sip"><use href="#little-cup" transform="rotate(-40)"/></g>
    </g>
    <g id="water-glass" stroke-linejoin="round">
      <path fill="#c8e4e6" stroke="#19392c" stroke-width=".61" d="M-2 -8.2C3.2 -9.6 8.2 -5.7 8.4 -.5C8.7 4 5.1 8.5 .2 8.5C-4.6 8.6 -8.5 5 -8.4 .3C-8.5 -4 -5.8 -7.4 -2 -8.2Z"/>
      <path fill="#f3fbf9" stroke="#558084" stroke-width=".38" d="M-5.8 -3.4Q-6 -4 -5 -4.3L-1 -5.5Q0 -5.6 .1 -4.8L1 -1Q1.2 -.3 .5 0L-3.5 1Q-4.3 1.1 -4.5 .5ZM.6 .3Q1 .1 1.6 .3L5.1 1.6Q5.6 1.9 5.2 2.8L3.6 6Q3.1 6.7 2.3 6.3L-1.3 4.7Q-2 4.3 -1.5 3.4Z"/>
    </g>
    <g id="chair-left" stroke="#19392c" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-21 -17Q-22 -21 -18 -21Q-5 -23 19 -21Q23 -21 22 -16L19 12Q3 16 -19 13Q-22 0 -21 -17Z" fill="#faf8ef" stroke-width="1.25"/>
      <path d="M-20 -13Q-3 -15 20 -13M-21 -5Q-4 -6 19 -5M-19 4Q-4 5 19 3" fill="none" stroke-width=".76"/>
      <path d="M-21 10L-20 23M20 12L19 24" stroke-width="2.3"/>
      <path d="M-24 17C-11 21 9 22 22 17L22 22Q4 30 -24 22Z" fill="#60ab77" stroke-width="1.25"/>
    </g>
    <g id="chair-right" stroke="#19392c" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-22 -17Q-22 -20 -17 -20Q0 -22 18 -20Q22 -20 22 -16L20 13C12 15 -12 15 -19 12Z" fill="#faf8ef" stroke-width="1.2"/>
      <path d="M-20 -12Q-2 -14 22 -12M-20 -4Q-2 -5 19 -4M-18 4Q-4 6 20 4" fill="none" stroke-width=".8"/>
      <path d="M-20 12L-19 22M20 11L20 23" stroke-width="2.4"/>
      <path d="M-23 16Q-2 24 23 16L22 22C13 26 -9 27 -23 21Z" fill="#60ab77" stroke-width="1.3"/>
    </g>
    <g id="freddo" stroke="#19392c" stroke-linecap="round">
      <path d="M1 -11C16 -10 14 12 0 11C-15 11 -14 -12 1 -11Z" fill="#fbfaf4" stroke-width="1.2"/>
      <path d="M-1 -9C11 -10 13 9 0 9C-12 9 -12 -8 -1 -9" fill="#673421" stroke="none"/>
      <path d="M-7 -4Q-7 -5 -6 -5L-2 -6Q-1 -6 0 -1L-5 1Q-6 1 -7 -4ZM-2 2L3 .5L5 5Q5 6 0 7Z" fill="#dfb082" stroke="none"/>
      <path d="M3 -2L8 -14L14 -15" fill="none" stroke-width="1.9"/>
    </g>
    <g id="snack" stroke="#19392c" stroke-width="1">
      <path d="M-17 0C-17 -18 17 -18 17 0S-17 18 -17 0" fill="#fffdf4"/>
      <path d="M-11 -4L-3 -8L1 4L-7 7ZM3 -3L10 -5L12 3L5 6Z" fill="#cfaa71"/>
    </g>
    <g id="print">
      <rect x="-15" y="-15" width="30" height="30" fill="white" stroke="#c7c3b9" stroke-width=".23"/>
      <image href="/static/qr-menu-live-code.png" width="27" height="27" x="-13.5" y="-13.5"/>
    </g>`;
  function phone([x,y,angle,scale]) {
    const rows = products.filter(([group])=>group===0);
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <rect x="-30" y="-60" width="60" height="120" rx="9" fill="#19201c" stroke="#525651" stroke-width=".85"/>
      <rect x="-28" y="-58" width="56" height="116" rx="7.5" fill="var(--menu-bg)"/>
      <rect x="-7" y="-56" width="14" height="2.4" rx="1.2" fill="#19201c"/>
      <g font-family="Alegreya,Georgia,serif" fill="var(--menu-ink)">
        <text y="-40" font-size="4" fill="var(--accent)">ΜΕΝΟΥ</text>
        <text y="-30" font-size="2.1" opacity=".8">Καφές και πρωινό όλη μέρα.</text>
        <g font-size="2" fill="var(--accent)"><text x="-19" y="-24">ΦΙΛΤΡΑ</text><text x="21" y="-24">Α+</text></g>
        <path d="M-24 -21H24M-24 -14H24" stroke="var(--menu-ink)" opacity=".32" stroke-width=".28"/>
        <text x="-24" y="-16.5" text-anchor="start" font-size="2.05">ΚΑΦΕΔΕΣ　 ΠΡΩΙΝΟ　 ΓΛΥΚΑ ΚΑΙ ΦΡΟΥΤΑ</text>
        <path d="M-24 -14H-13M-7 -6H24" stroke="var(--accent)" stroke-width=".42"/>
        <text x="-24" y="-6" font-size="3.5" text-anchor="start">Καφέδες</text>
        ${rows.map(([,name,cents,desc,tags,,extras],i)=>`<g font-size="2.85" transform="translate(0 ${14*i})">
          <text x="-24" text-anchor="start">${name}</text>
          <text x="24" text-anchor="end" ${i ? '' : 'data-price'}>${euros(cents)}</text>
          <text x="-24" y="3.5" font-weight="400" font-size="1.95" text-anchor="start" opacity=".8">${desc}</text>
          <text x="-24" y="7.5" font-size="1.85" opacity=".7" text-anchor="start">${preferences[tags[0]]}</text>
          ${extras ? '<rect x="11" y="4.7" width="13" height="4" fill="none" stroke="var(--accent)" stroke-width=".2"/><text x="17.5" y="7.5" font-size="1.7" fill="var(--accent)">ΕΠΙΛΟΓΕΣ</text>' : ''}
          <path d="M-24 10H24" stroke="currentColor" opacity=".2" stroke-width=".25"/>
        </g>`).join('')}
      </g>
      <path d="M-9 54H9" stroke="var(--menu-ink)" stroke-width="1.2" stroke-linecap="round"/>
    </g>`;
  }

  function table({x,y,r,w,h,chairs,qr,phone:device,props}, i) {
    const top = r ? use('studio-stone',0,0,i*47,r/66) :
      `<path transform="scale(${w/160} ${h/90})" vector-effect="non-scaling-stroke"
        d="M-78 -44Q-16 -46 79 -44L80 43Q29 46 -79 44Q-81 17 -78 -45Z"
        fill="#fcfaf2" stroke="#19392c" stroke-width="1.15" stroke-linejoin="round"/>`;
    return `<g${i === 0 ? ' class="anchor"' : ''} transform="translate(${x} ${y})">
      <g${i === 0 ? ' id="marble-table"' : ''}>
      ${chairs.map(([a,b,angle],j)=>use((i+j)%2 ? 'chair-right' : 'chair-left',a,b,angle)).join('')}
      ${top}
      ${i===0 ? reader() : ''}
      ${i===6 ? '<path d="M-1 -44L1 44" stroke="#19392c" stroke-width="1.4"/>' : ''}
      <g style="opacity:var(--props,1)">
        ${i===0 ? `<g transform="translate(-26 29) scale(.213)" style="opacity:var(--souvenir,1)">
          <circle r="100" fill="var(--accent)"/>
        </g>` : ''}
        ${props.map(p=>use(...p)).join('')}
      </g>
      </g>
      ${use('print',...qr,i ? .68 : 1)}
      ${phone(device)}
    </g>`;
  }

  function planter() {
    return `<g transform="translate(883 456)" stroke="#19392c" stroke-width="2.4" stroke-linejoin="round">
      <path d="M-50 -16L47 -17L49 16L-49 18Z" fill="#fcfaf2"/>
      <path d="M-44 -10L41 -11L42 11L-44 12Z" fill="#365246"/>
      <path d="M-22 4Q-56 4 -64 -34Q-29 -31 -22 4ZM-21 2Q-22 -35 5 -46Q9 -12 -21 2ZM-18 6Q-28 33 -58 28Q-54 9 -18 6Z" fill="#95b39f"/>
      <path d="M17 3Q40 -33 65 -15Q50 7 17 3ZM18 3Q3 -20 16 -34Q33 -19 18 3ZM17 4Q46 1 50 32Q28 29 17 4Z" fill="#759e82"/>
      <path d="M-49 -20L-20 4L-4 -28M-20 5L-40 20M2 32L18 3L44 -9" fill="none" stroke-width="1.6"/>
      <path d="M-1 -4Q20 21 -3 44Q-15 17 -1 -4Z" fill="#adcaac"/>
    </g>`;
  }

  // This group belongs to the original tabletop, so it follows the existing camera.
  function reader() {
    return `<g style="opacity:var(--seated,1)">
      <g transform="translate(72 -15)">
        ${person(0,0,-109,accent,-2,1.08)}
      </g>
    </g>`;
  }

  function tableGuests() {
    return `<g>
      <g transform="translate(176 295) rotate(151)">
        <g id="speaker">${person(0,0,0,sage,4,1)}</g>
      </g>
      ${person(260,295,210,ivory,-4,.94)}
      ${person(170,418,21,accent,2,1.03)}
      ${person(807,111,203,sage,-1,1.06)}
      ${person(742,237,19,ivory,3,.94)}
      ${person(844,383,-33,ivory,-2,.96)}
      <g transform="translate(90 567)">
        <g id="drinker">${person(0,0,69,ivory,4,1)}</g>
      </g>
      ${person(207,549,-101,sage,2,.95)}
      ${person(625,575,91,accent,1,1)}
      <g transform="translate(741 627)"><g id="listener">${person(0,0,-21,ivory,3,.93)}</g></g>
      ${person(821,555,-96,sage,-2,.98)}
      <g transform="translate(867 585) rotate(-54)">
        <path d="M-10 13L-11 20M10 10L13 19" stroke="#19392c" stroke-linecap="round" stroke-width="8"/>
        ${person(0,0,0,ivory,3,1.01)}
      </g>
    </g>`;
  }

  // Local -Y faces the table. The forward shoulder carries the gesture.
  function person(x,y,angle,shirt,lean=0,size=1) {
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" stroke="#19392c" stroke-width="2.2">
      <path d="M-24 0Q-22 -13 -3 -12Q20 -15 24 -3C27 7 11 15 -2 14Q-24 13 -24 0Z" fill="${shirt}"/>
      <path transform="translate(${lean} -5)" d="M-1 -13C16 -14 18 11 1 13C-17 14 -17 -11 -1 -13Z" stroke="none" fill="#192d26"/>
    </g>`;
  }
  const sage='#95b39f', ivory='#fffdf4', accent='var(--accent)';
  const alley = `<g stroke-linecap="round" stroke-linejoin="round">
    <g style="display:var(--lane-ends,none)">
      <path fill="var(--terrace,#f1efe6)" d="M-190 468H-67V746H-190ZM1129 464H1190V746H1129Z"/>
      <path d="M-190 467H-67M-190 746H-67M1129 465H1190M1129 746H1190" stroke="#365246" stroke-width="3"/>
      <path d="M-190 495H-67M-190 546H-67M-190 598H-67M-190 652H-67M-190 704H-67M-155 496V545M-96 547V597M-160 598V651M-100 652V704M-157 704V745M1129 493H1190M1129 544H1190M1129 596H1190M1129 650H1190M1129 702H1190" stroke="var(--joints,#dbd9cc)" stroke-width="1.45" fill="none"/>
    </g>
    <path d="M-68 468L1130 464V779L-68 779Z" fill="var(--terrace,#f1efe6)"/>
    <g fill="none" stroke="var(--joints,#dbd9cc)" stroke-width="1.45">
      ${[495,546,598,652,704,754].map((y,row)=>{
        const joints=Array.from({length:10},(_,i)=>{
          const x=-52+123*i+(row%2)*64+Math.round(15*Math.sin(i+row*5));
          return 'M'+x+' '+y+'l'+(i%3-1)*2+' 50';
        }).join('');
        return '<path d="M-68 '+y+'q610 '+(row%2?4:-3)+' 1198 -2'+joints+'"/>';
      }).join('')}
    </g>
    <g stroke="#365246" fill="var(--floor,#fcfbf6)" stroke-width="3">
      <path d="M-68 467L90 468M-10 467V430M935 466L1128 465M991 464V404" fill="none"/>
      <path d="M-68 746L126 745L128 757L301 756L301 778L426 778L427 755L706 753L707 738L990 736L992 747L1130 746V798H-68" stroke="none"/>
      <path d="M-68 746L126 745L128 757L301 756L301 778L426 778L427 755L706 753L707 738L990 736L992 747L1130 746" fill="none" stroke-width="5"/>
      <path d="M307 758H421M309 767L419 766M320 781V795M410 781V795M148 757V793M719 743L718 798M976 741V791" fill="none" stroke-width="2"/>
      <path d="M761 748L921 747V762L761 764Z" fill="var(--joints,#dbd9cc)"/>
      <path d="M843 748V762M770 755L912 754" fill="none" stroke-width="1.6"/>
      <path d="M64 694L103 693V710L64 711ZM72 698V707M79 698V707M86 698V707M94 698V706" fill="none" stroke-width="2"/>
    </g>
    <g id="walk">
      <g id="walker">${person(0,0,83,sage,3,.97)}</g>
      <path id="lead" fill="none" stroke="#19392c" stroke-width="2"/>
      <g id="dog" stroke="#19392c" fill="#19392c" stroke-linecap="round">
        <path id="tail" d="M-12 0Q-26 3 -23 -10Q-21 -15 -18 -11" stroke-width="4" fill="none"/>
        <path d="M-15 -4Q-12 -11 -3 -7L9 -6L11 7L-5 8Q-17 10 -15 -4Z"/>
        <path d="M-7 -4L-13 -10M-5 5L-11 11M5 -4L10 -10M6 5L11 10" stroke-width="4"/>
        <g id="snout">
          <path d="M10 -6L9 -14L16 -9Q24 -10 23 -4L30 -3L30 3L23 4Q22 10 16 8L10 14L10 6Z"/>
          <path d="M10 -6L11 7" stroke="#fcfaf2" stroke-width="3"/>
        </g>
      </g>
    </g>
  </g>`;
  const shell = `
    <g stroke-linejoin="round" stroke-linecap="round">
      ${alley}
      <path d="M64 48Q510 44 940 48L939 468H65Z" fill="var(--floor,#fcfbf6)"/>
      <g stroke="#19392c" fill="none">
        <path class="room-frame" d="M375 469L65 468L64 47Q538 44 940 48L939 467L802 467" stroke-width="6"/>
        <path d="M51 201L77 200V401L51 400ZM64 209V394M53 299H76M115 458H359V480H114ZM128 468L342 469M242 458V479M386 467H789" fill="var(--floor,#fcfbf6)" stroke-width="2.6"/>
        <path d="M380 461H465V473H380ZM710 460H798V473H710Z" fill="#95b39f" stroke-width="2"/>
        <path d="M688 54L925 55L924 123Q788 120 687 123Z" fill="var(--upholstery)" stroke-width="2.6"/>
        <path d="M689 55H925V70L689 71Z" fill="var(--accent)" stroke-width="2"/>
        <path d="M762 72L761 121M839 71L840 121M928 178L952 179V407L928 408ZM940 190V397M930 302H951" stroke-width="2" fill="var(--floor,#fcfbf6)"/>
      </g>
    </g>`;
  const bar = `
    <g stroke="#19392c" fill="#fcfaf2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M68 165Q310 169 528 162Q548 162 548 186L547 231Q545 245 526 246L68 245Z"/>
      <path d="M94 176L237 177V232L94 233Z" fill="#95b39f"/>
      <path d="M100 181H231V200H100ZM102 222H228" fill="#fffdf4"/>
      <path d="M111 186H220M111 193H220" stroke-width="1.6"/>
      ${[133,192].map((x,i)=>`<g transform="translate(${x} 199) rotate(${i?11:-8})">
        <circle r="10" fill="#fffdf4"/><path d="M0 -7V-27" stroke-width="5"/>
      </g>`).join('')}
      <path d="M254 178L292 179L291 226H253Z" fill="#95b39f"/>
      <circle cx="273" cy="205" r="15" fill="#fffdf4"/>
      <circle cx="273" cy="205" r="10" fill="#582c20" stroke="none"/>
      <path d="M263 185H283" stroke-width="5"/>
      ${use('espresso',348,210,165,1.28)}
      ${use('espresso',384,193,119,1.18)}
      ${use('water-glass',397,219,32,1.14)}
    </g>
    <g class="register" transform="translate(484 199) scale(1.13)">
      <g id="counter-display" text-anchor="middle" stroke="none">
      <rect x="-46" y="-28" width="92" height="54" rx="3" fill="#252c26"/>
      <rect x="-42" y="-24" width="84" height="46" fill="#fafaf5"/>
      <path d="M-32 -14H-6V14H-32ZM2 -14H31V-4H2Z" fill="var(--upholstery)"/>
      <path d="M2 3H29M2 11H17M-26 -7H-14M-26 1H-19" stroke="#19392c" stroke-width="2.6"/>
      <path d="M22 8H32V16H22Z" fill="var(--accent)"/>
      <rect x="-29" y="30" width="58" height="11" rx="1" fill="#333931"/>
      <path d="M-26 33H26M-25 37H25" stroke="#d8dbd2" stroke-dasharray="3 1" stroke-width="2"/>
      <rect x="34" y="29" width="7" height="13" rx="3.5" fill="#393c36"/>
      </g>
    </g>`;

  stage.innerHTML = `<svg viewBox="0 0 1000 800" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>${definitions}</defs>
    ${shell}
    ${bar}
    <g id="barista">${person(0,0,180,accent,-2,1.04)}</g>
    ${tables.map(table).join('')}
    ${tableGuests()}
    <g class="plants">${planter()}</g>
    <g class="signals"></g>
  </svg>`;
  // Reuse the central table at its local origin. HTML keeps the QR and menu interactive.
  const scene = document.querySelector('.scene');
  const {r,qr,phone:device} = tables[0];
  const diameter = r * 2;
  scene.querySelector('.table').setAttribute('viewBox', `${-r} ${-r} ${diameter} ${diameter}`);
  function place(selector,[x,y,angle,scale=1],width) {
    const style = scene.querySelector(selector).style;
    style.left = (r+x)/diameter*100 + '%';
    style.top = (r+y)/diameter*100 + '%';
    style.width = width*scale/diameter*100 + '%';
    style.transform = `translate(-50%, -50%) rotate(calc(${angle}deg * var(--tilt,1)))`;
  }
  place('.code',qr,30);
  place('.phone',device,60);

  const svg = stage.querySelector('svg');
  const signals = svg.querySelector('.signals');
  const part=id=>svg.querySelector('#'+id);
  const walker=part('walk'), dog=part('dog'), lead=part('lead'), barista=part('barista');
  const listener=part('listener');
  const speaker=part('speaker'), cup=part('sip'), drinker=part('drinker');
  const tail=part('tail'), snout=part('snout'), owner=part('walker');
  const move=(node,value)=>{
    if(node.getAttribute('transform')!==value) node.setAttribute('transform',value);
  };
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  // One brief action followed by a much longer rest.
  function beat(time,start,duration,period) {
    const u=((time-start)%period)/duration;
    return u<=0 || u>=1 ? 0 : smooth(Math.min(u,1-u)*2.6);
  }
  let moment=1, onStage=false, inSight=false, updating=false;
  let frame=0, lastTime=0, elapsed=0;
  const motionOK=matchMedia('(prefers-reduced-motion: no-preference)');
  function pose(t,time) {
    const shift=beat(time,3.8,2.1,13.3);
    const sip=beat(time,.65,2.25,12.7);
    const reach=t*beat(time,6.6,4.6,19.1);
    const sniff=beat(time,2.5,2.9,14.4);
    const catchUp=beat(time,3.45,2.1,14.4);
    const stride=Math.sin(6*Math.PI*t);
    const pause=smooth((t-.3)/.19)-smooth((t-.53)/.22);
    const gap=74-33*pause+11*sniff-9*catchUp;
    const dy=7+13*pause+10*sniff;
    move(walker,`translate(${320+265*t+9*catchUp} ${689+7*t+2*stride})`);
    move(owner,`rotate(${3*stride+12*catchUp})`);
    move(dog,`translate(${gap} ${dy}) rotate(${-9+25*pause+18*sniff})`);
    const line=`M3 12Q36 ${40+12*pause} ${gap+9} ${dy}`;
    if(lead.getAttribute('d')!==line) lead.setAttribute('d',line);
    move(snout,`rotate(${23*sniff} 10 0)`);
    move(tail,`rotate(${sniff*27*Math.sin(time*10)} -12 0)`);
    move(barista,`translate(${205+263*t-245*reach} ${133-16*Math.sin(Math.PI*t)-10*Math.sin(Math.PI*reach)}) rotate(${-66*Math.sin(Math.PI*t)+57*Math.sin(Math.PI*reach)})`);
    move(listener,`rotate(${-30+54*t}) translate(0 ${-4*t})`);
    move(speaker,`rotate(${-24*shift}) translate(0 ${-6*shift})`);
    move(cup,`translate(${-26*sip} ${14*sip}) rotate(${-18*sip})`);
    move(drinker,`translate(${5*sip} ${-3*sip}) rotate(${-9*sip})`);
  }
  function tick(now) {
    if(!lastTime) lastTime=now;
    if(now-lastTime>=32) {
      elapsed+=Math.min(80,now-lastTime)/1000;
      lastTime=now;
      pose(moment,elapsed);
    }
    frame=requestAnimationFrame(tick);
  }
  function syncMotion() {
    const play=onStage && inSight && !updating && !document.hidden && motionOK.matches;
    if(play && !frame) {
      lastTime=0;
      frame=requestAnimationFrame(tick);
    } else if(!play && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
  }
  function setMoment(t,rest=false) {
    if(t===moment && rest===onStage) return;
    moment=t;
    onStage=rest;
    if(t===0) elapsed=0;
    pose(t,elapsed);
    syncMotion();
  }
  function setUpdating(value) {
    if(updating===value) return;
    updating=value;
    syncMotion();
  }
  new IntersectionObserver(([entry])=>{
    inSight=entry.isIntersecting;
    syncMotion();
  }).observe(stage);
  document.addEventListener('visibilitychange',syncMotion);
  motionOK.addEventListener('change',()=>{
    if(!motionOK.matches) {elapsed=0;pose(moment,0);}
    syncMotion();
  });
  // Capture the entrance pose once. Never bake the animated central
  // table, price trails, or a visitor's uploaded artwork into this layer.
  pose(0,0);
  const still=svg.cloneNode(true);
  still.querySelectorAll('.anchor,.signals').forEach(node=>node.remove());
  pose(1,0);

  function svgElement(parent, type, attributes, before=null) {
    const node = document.createElementNS(svg.namespaceURI, type);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.insertBefore(node,before);
    return node;
  }

  // Geometry is independent of the displayed price. Sample detached paths
  // once per grid spacing, outside the scrolling frame when idle time permits.
  let geometry;
  function routeGeometry(width) {
    // Use the same axis-aligned squares as the marble wave. Quantise in
    // floor-plan space so a camera move keeps the trails attached to the room.
    const step = Math.min(20, cellSize * 1000 / Math.max(1,width));
    if (geometry?.step===step) return geometry;
    const routes = tables.map(({x,y,phone:[px,py]}, index) => {
      const endX = x + px;
      const endY = y + py;
      // A cubic for each table. Terrace paths turn through the doorway.
      const route = [
        'M484 224 C484 318 545 280',
        'M484 224 C484 342 251 249',
        'M530 199 C639 199 595 131',
        'M484 224 C484 316 746 239',
        'M484 224 C484 325 593 231 593 474 C593 523 283 474',
        'M484 224 C484 315 631 253 631 472 C631 556 489 533',
        'M484 224 C484 314 656 225 671 453 C683 543 725 557'
      ][index];
      const d = `${route} ${endX} ${endY}`;
      const path = document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',d);
      const length = path.getTotalLength();
      const cells = [];
      const snap = n=>Math.round(n/step)*step;
      for(let distance=0;distance<length;distance+=step/3) {
        const point = path.getPointAtLength(distance);
        const x = snap(point.x), y = snap(point.y);
        const previous = cells.at(-1);
        if(previous && previous.x===x && previous.y===y) continue;
        if(Math.hypot(endX-x,endY-y)<step*.85) continue;
        cells.push({x,y,at:distance/length});
      }
      cells.push({x:endX,y:endY,at:1});
      const duration = 920 + (length-190)*.49;
      return {cells,duration,endX,endY};
    });
    geometry={step,routes};
    return geometry;
  }
  window.requestIdleCallback?.(()=>{
    if (motionOK.matches && !geometry) routeGeometry(stage.clientWidth);
  });

  let active;
  const plants = svg.querySelector('.plants');
  function broadcast(value, animate, onFirstArrival, scrub=false) {
    cancelAnimationFrame(active);
    signals.replaceChildren();
    setUpdating(animate);
    plants.getAnimations().forEach(animation => animation.cancel());
    const prices = svg.querySelectorAll('[data-price]');
    if (!animate) {
      prices.forEach(price => price.textContent = value);
      onFirstArrival();
      return;
    }
    plants.removeAttribute('transform');
    if (!scrub) plants.animate([
      {transform:'translate(0,0)'},{transform:'translate(3px,-2px)',offset:.38},
      {transform:'translate(-1px,1px)',offset:.7},{transform:'translate(0,0)'}
    ],{delay:1450,duration:2700,easing:'ease-in-out'});
    const width=stage.clientWidth;
    const mobile=width<520;
    const {step,routes:paths}=routeGeometry(width);
    const size=step*.86;
    const fragment=document.createDocumentFragment();
    const routes=paths.map(({cells:points,duration,endX,endY},index)=>{
      // The leading edge usually needs only a handful of squares. Attach
      // each once, on its first visible frame, and reuse it on reverse.
      const cells=points.map(point=>({...point,time:point.at*duration,opacity:0}));
      const arrival = svgElement(fragment,'g',{opacity:0});
      const text = svgElement(arrival,'text',{x:endX,y:endY-5,fill:'var(--signal)',
        'font-size':mobile ? 28 : 18,'font-weight':740,stroke:'#fffef8','stroke-width':mobile ? 7 : 5,
        'paint-order':'stroke','stroke-linejoin':'round'});
      text.textContent = value;
      return {cells,duration,arrival,price:prices[index],delay:[0,115,65,215,470,340,405][index]};
    });

    signals.append(fragment);
    const start = performance.now();
    function draw(now) {
      let running = false;
      for(const route of routes) {
        const {cells,duration,arrival,price,delay} = route;
        const t = now-start-delay;
        const since = t-duration;
        if(!scrub && route.done) continue;
        running = true;
        if(!scrub && t<0) continue;
        // Walk backwards so even a jump into the middle of a route can
        // insert missing tiles in their original SVG paint order.
        let next=arrival;
        for(let i=cells.length-1;i>=0;i--) {
          const cell=cells[i];
          if (cell.tile) next=cell.tile;
          const age = t-cell.time;
          if(!scrub && age<0) continue;
          if(!scrub && cell.done) continue;
          // One saturated leading square and a short tail of fading ink.
          const opacity = age<0 ? 0 : Math.max(0,1-Math.max(0,(age-55)/265));
          if (opacity && !cell.tile) {
            cell.tile=svgElement(signals,'rect',{
              x:cell.x-size/2,y:cell.y-size/2,width:size,height:size,
              fill:'var(--accent)',opacity:0,stroke:'var(--menu-bg)','stroke-width':step*.065
            },next);
            next=cell.tile;
          }
          if (cell.opacity!==opacity) cell.tile.style.opacity = opacity;
          cell.opacity=opacity;
          cell.done = opacity<=0;
        }
        if(since<0) {
          if(scrub && route.arrived) {
            route.arrived=false;
            price.textContent=euros(products[0][2]);
            arrival.style.opacity=0;
            if(route===routes[0]) onFirstArrival(price.textContent);
          }
          continue;
        }
        if(!route.arrived) {
          route.arrived = true;
          price.textContent = value;
          if(route===routes[0]) onFirstArrival(value);
        }
        const show = Math.min(1,since/155);
        arrival.style.opacity = Math.max(0,Math.min(show,(940-since)/260));
        arrival.setAttribute('transform',`translate(0 ${-show*(mobile?18:14)})`);
        route.done = since>=940;
      }
      if(scrub) return;
      if(running) active = requestAnimationFrame(draw);
      else { signals.replaceChildren(); setUpdating(false); }
    }
    if(scrub) return progress=>{
      setUpdating(progress>0 && progress<1);
      draw(start+(progress ? progress*3300 : -1));
      const sway=Math.sin(Math.PI*Math.max(0,(progress-.44)/.56)*2);
      plants.setAttribute('transform',`translate(${sway*2} ${-sway})`);
    };
    active = requestAnimationFrame(draw);
  }

  return {setUpdating, setMoment, broadcast, still, anchor:tables[0]};
})();
