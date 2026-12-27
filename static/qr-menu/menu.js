// The menu is local. Prices are stored in cents, including option supplements.
const menuGroups = ['Καφέδες','Πρωινό','Γλυκά και φρούτα','Χυμοί και ποτά','Σάντουιτς'];
const preferences = ['Βίγκαν','Χορτοφαγικά','Χωρίς γλουτένη'];
const products = [
  [0,'Εσπρέσο',180,'Πλούσιο χαρμάνι με απαλή κρέμα.',[0],'',[['Διπλή δόση',70],['Χωρίς καφεΐνη',0]]],
  [0,'Καπουτσίνο',320,'Εσπρέσο με γάλα και αφρόγαλα.',[1],'Γάλα',[['Γάλα βρώμης',50],['Επιπλέον δόση',70]]],
  [0,'Κρύος λάτε',380,'Εσπρέσο με κρύο γάλα και πάγο.',[1],'Γάλα',[['Σιρόπι βανίλιας',40],['Γάλα βρώμης',50]]],
  [0,'Κολντ μπρου',420,'Αργή εκχύλιση με νότες σοκολάτας.',[0],'',null,true],
  [1,'Τοστ αβοκάντο',850,'Προζυμένιο ψωμί, αβοκάντο, ντοματίνια και μυρωδικά.',[1],'Γλουτένη, αυγά',[['Αυγό ποσέ',150],['Καπνιστός σολομός',350]],true],
  [1,'Αυγά Μπένεντικτ',1050,'Μπριός, αυγά ποσέ, μπέικον και σάλτσα ολαντέζ.',[],'Αυγά, γλουτένη, γάλα',[['Σολομός αντί για μπέικον',200],['Έξτρα ολαντέζ',80]],true],
  [1,'Μεσογειακή ομελέτα',890,'Τρία αυγά, φέτα, πιπεριές και μυρωδικά.',[1],'Αυγά, γάλα',[['Μανιτάρια',80],['Γαλοπούλα',160]]],
  [1,'Γιαούρτι με φρούτα',720,'Στραγγιστό γιαούρτι, μέλι, γκρανόλα και αμύγδαλα.',[1],'Γάλα, ξηροί καρποί, γλουτένη',[['Φρούτα του δάσους',120],['Φυστικοβούτυρο',90]],true],
  [2,'Κέικ μπανάνας',450,'',[]],
  [2,'Τηγανίτες',890,'Με σιρόπι σφενδάμου, φρούτα και κρέμα.',[1],'Αυγά, γάλα, γλουτένη',[['Πραλίνα',100],['Φρούτα του δάσους',120]],true],
  [2,'Φρούτα εποχής',680,'Με λάιμ και δυόσμο.',[0,2]],
  [3,'Χυμός πορτοκάλι',440,'Φρεσκοστυμμένος.',[0,2]],
  [3,'Πράσινος χυμός',520,'Μήλο, αγγούρι, σπανάκι, λεμόνι και τζίντζερ.',[0,2]],
  [3,'Σπιτική λεμονάδα',390,'Με δυόσμο και σόδα.',[0]],
  [4,'Κλαμπ κοτόπουλο',980,'Κοτόπουλο, μπέικον, ντομάτα, μαρούλι, αυγό και μαγιονέζα.',[],'Αυγά, γλουτένη',[['Πατάτες',250],['Χωρίς μπέικον',0]]],
  [4,'Πίτα με χαλούμι',840,'Χαλούμι, ντομάτα, αγγούρι και γιαούρτι με δυόσμο.',[1],'Γάλα, γλουτένη',[['Αβοκάντο',150],['Πικάντικη σάλτσα',40]]],
  [4,'Μπέιγκελ σολομού',1120,'Τυρί κρέμα, καπνιστός σολομός, κάπαρη και άνηθος.',[],'Ψάρι, γάλα, γλουτένη',[['Έξτρα σολομός',300],['Ψωμί χωρίς γλουτένη',100]]]
];
const euros = cents => (cents/100).toFixed(2).replace('.',',')+' €';

function setupMenu(phone) {
  const guest = !!phone.closest('.guest');
  const get = selector => phone.querySelector(selector);
  const menu = get('.menu'), rail = get('.categories'), list = get('.catalog');
  const veil = get('.veil'), sheet = get('.sheet'), body = get('.sheet-body');
  const [up,down] = phone.querySelectorAll('.browse button');
  const filters = get('.filters'), enlarge = get('.enlarge');
  let chosen = [], opener;
  const tabs = [], sections = [], rows = [];
  for (const [i,title] of menuGroups.entries()) {
    const tab = document.createElement(guest ? 'span' : 'button');
    tab.textContent = title;
    tab.setAttribute('aria-pressed',String(i===0));
    rail.append(tab);
    tabs.push(tab);
    const section = document.createElement('div');
    section.innerHTML = '<h3>'+title+'</h3>';
    list.append(section);
    sections.push(section);
  }
  for (const [i,[group,title,cents,desc,tags,allergens,extras,pick]] of products.entries()) {
    const row = document.createElement('div');
    row.className = 'dish';
    const details = [pick ? '<em>Πρόταση του καταστήματος</em>' : '', ...tags.map(t=>preferences[t])].filter(Boolean).join(' · ');
    row.innerHTML = `<div class="dish-line">${title}<b ${i===0?'data-price':''}>${euros(cents)}</b></div>
      ${desc ? '<div class="description">'+desc+'</div>' : ''}
      ${details || extras ? '<div class="facts"><span>'+details+'</span>'+(extras && (!guest || i===0) ? '<button type="button" aria-haspopup="dialog">Επιλογές</button>' : '')+'</div>' : ''}
      ${allergens ? '<div class="allergens">Περιέχει: '+allergens+'</div>' : ''}`;
    if (extras && (!guest || i===0)) {
      const button = row.querySelector('button');
      button.setAttribute('aria-label','Επιλογές για '+title);
      button.onclick = () => open(button,'Επιλογές για '+title,extras.map(([name,price])=>
        '<div class="extra">'+name+'<b>+'+euros(price)+'</b></div>').join(''));
    }
    rows.push(row);
    sections[group].append(row);
    if (guest && i===1) break;
  }
  if (guest) {
    get('.menu-bar').remove();
    get('.browse').remove();
  } else {
    enableBrowsing();
  }

  function open(button,title,html) {
    opener = button;
    sheet.setAttribute('aria-label',title);
    body.innerHTML = '<h3>'+title+'</h3>'+html;
    veil.hidden = false;
    menu.inert = true;
    if (get('.tools')) get('.tools').inert = true;
    get('.dismiss').focus({preventScroll:true});
  }
  function close(restore=true) {
    veil.hidden = true;
    menu.inert = false;
    if (get('.tools')) get('.tools').inert = false;
    if (restore) opener.focus({preventScroll:true});
  }
  phone.addEventListener('dismissmenu',()=>close(false));
  veil.onclick = e=>{if(e.target===veil || e.target===get('.dismiss')) close()};
  veil.onkeydown = e=>{
    if (e.key==='Escape') { e.preventDefault(); close(); }
    if (e.key!=='Tab') return;
    const buttons = veil.querySelectorAll('button:not(:disabled)');
    const first = buttons[0], last = buttons[buttons.length-1];
    if (e.shiftKey ? e.target===first : e.target===last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus({preventScroll:true});
    }
  };

  function enableBrowsing() {
    tabs.forEach((tab,i)=>{
      tab.onclick = () => {
        list.scrollTop = sections[i].offsetTop;
        rail.scrollLeft = tab.offsetLeft - (rail.clientWidth-tab.offsetWidth)/2;
        sync();
      };
    });
    const empty = document.createElement('p');
    empty.textContent = 'Δεν βρέθηκαν προϊόντα. Δοκίμασε άλλα φίλτρα.';
    empty.hidden = true;
    const clear=document.createElement('button');
    clear.className='clear-filters';
    clear.textContent='Καθαρισμός φίλτρων';
    empty.append(clear);
    list.append(empty);

    // Move only the printed catalogue. Wheel and vertical touch remain native page scroll.
    function sync() {
      if (!list.clientHeight) return;
      const current = sections.findLastIndex(section=>!section.hidden && section.offsetTop<=list.scrollTop+2);
      tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(current===i)));
      const tab = tabs[current];
      if (tab && (tab.offsetLeft<rail.scrollLeft || tab.offsetLeft+tab.offsetWidth>rail.scrollLeft+rail.clientWidth)) {
        rail.scrollLeft = tab.offsetLeft-rail.clientWidth*.2;
      }
      up.disabled = list.scrollTop<1;
      down.disabled = list.scrollTop+list.clientHeight>=list.scrollHeight-1;
      for (const row of rows) {
        const button = row.querySelector('button');
        const fits=row.offsetTop>=list.scrollTop-1 && row.offsetTop+row.offsetHeight<=list.scrollTop+list.clientHeight+1;
        const partial=row.offsetTop>list.scrollTop+1 && row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight+1;
        row.style.visibility=!phone.closest('dialog') && partial && row.offsetHeight<list.clientHeight ? 'hidden' : '';
        if (button) button.tabIndex = fits || phone.closest('dialog') ? 0 : -1;
      }
    }
    list.addEventListener('scroll',sync);
    new ResizeObserver(sync).observe(list);
    function page(direction) {
      const starts = [...sections,...rows].filter(el=>el.offsetHeight).map(el=>el.offsetTop).sort((a,b)=>a-b);
      const y=list.scrollTop;
      const next=direction>0 ? starts.findLast(pos=>pos>y+1 && pos<=y+list.clientHeight+1)
        : starts.find(pos=>pos<y-1 && pos>=y-list.clientHeight-1);
      list.scrollTop=next ?? y+direction*list.clientHeight;
      sync();
    }
    up.onclick=()=>page(-1);
    down.onclick=()=>page(1);
    enlarge.onclick = () => {
      const on = menu.classList.toggle('larger');
      enlarge.setAttribute('aria-pressed',String(on));
      enlarge.textContent = on ? 'A+ ενεργό' : 'A+';
      sync();
    };
    function applyFilters(tags) {
      chosen=tags;
      filters.querySelector('span').textContent=chosen.length ? ' · '+chosen.length : '';
      rows.forEach((row,i)=>row.hidden=!chosen.every(tag=>products[i][4].includes(tag)));
      sections.forEach((section,i)=>section.hidden=tabs[i].hidden=!section.querySelector('.dish:not([hidden])'));
      empty.hidden=rows.some(row=>!row.hidden);
      rail.hidden=get('.browse').hidden=!empty.hidden;
      list.scrollTop=rail.scrollLeft=0;
      sync();
    }
    clear.onclick=()=>{applyFilters([]);filters.focus({preventScroll:true})};
    filters.onclick = () => {
      const draft = new Set(chosen);
      open(filters,'Φίλτρα','<p>Διάλεξε τις διατροφικές σου προτιμήσεις.</p>'+preferences.map((name,i)=>
        `<button class="diet" aria-pressed="${draft.has(i)}">${name}<span>${products.filter(p=>p[4].includes(i)).length}</span></button>`).join('')+
        '<div class="filter-actions"><button>Καθαρισμός</button><button></button></div>');
      const [reset,apply] = body.querySelectorAll('.filter-actions button');
      const buttons = body.querySelectorAll('.diet');
      function update() {
        buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(draft.has(i))));
        apply.textContent = 'Εμφάνιση μενού · '+products.filter(item=>[...draft].every(tag=>item[4].includes(tag))).length;
      }
      buttons.forEach((button,i)=>button.onclick=()=>{
        if(draft.has(i)) draft.delete(i);
        else {
          if(i<2) draft.delete(1-i);
          draft.add(i);
        }
        update();
      });
      reset.onclick = ()=>{draft.clear();update()};
      apply.onclick = ()=>{
        applyFilters([...draft]);
        close();
      };
      update();
    };
  }
}
