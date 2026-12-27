// Both the cutouts and the moving squares use the same coordinates and
// scroll position. There are no timers to replay when the visitor reverses.
function menuFinale(stage,scene,slot,material) {
  const close=document.querySelector('.close');
  const print=close.querySelector('.code');
  const image=print.querySelector('img');
  const canvas=document.createElement('canvas');
  canvas.className='last-print';
  canvas.setAttribute('aria-hidden','true');
  canvas.hidden=true;
  stage.append(canvas);
  const ctx=canvas.getContext('2d');
  const mix=(a,b,t)=>a+(b-a)*t;
  function ease(a,b,v) {
    const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function seed(i,j) {
    const n=Math.sin(i*37.18+j*91.73)*43758.55;
    return n-Math.floor(n);
  }
  const targets=[];
  modules.forEach((row,j)=>[...row].forEach((bit,i)=>{
    if(bit==='1') targets.push({x:i-16,y:j-16,corner:(i<7 && (j<7 || j>=26)) || (j<7 && i>=26)});
  }));
  let cache;
  function layout(d) {
    const {w,h,left,top,slotWidth}=d;
    const density=Math.min(2,devicePixelRatio);
    canvas.width=w*density;
    canvas.height=h*density;
    canvas.style.width=w+'px';
    canvas.style.height=h+'px';
    ctx.setTransform(density,0,0,density,0,0);
    const particles=[];
    const unit=slotWidth/1000;
    const x=left+500*unit, y=top+390*unit;
    // Use 12px on phones. Scale up on wide floor plans to keep the particle
    // budget bounded, including at the desktop breakpoint.
    const step=Math.max(12,Math.round(slotWidth/34));
    const rows=[];
    for(let j=Math.floor((y-456*unit)/step);j<Math.ceil((y+456*unit)/step);j++){
      const cells=[];
      for(let i=Math.floor((x-710*unit)/step);i<Math.ceil((x+710*unit)/step);i++){
        const px=(i+.5)*step,py=(j+.5)*step;
        const u=(px-x)/unit,v=(py-y)/unit;
        const n=seed(i,j),m=seed(j+7,i+3);
        const mark=u>189 && u<425 && v>-336 && v<-268;
        const radius=Math.min(1,Math.hypot(u,v)/644);
        const birth=Math.min(.57,.105+.392*(1-radius)+.05*n+(mark ? .08 : 0));
        cells.push({i,birth});
        const tint=material.marble?.(u,v) || material.floor(u+500,v+390);
        if(!tint) continue;
        particles.push({x:px,y:py,n,m,birth,step,mark,tint,
          dx:(px-x)*.08+(m-.5)*step*4,dy:(py-y)*.08+(n-.5)*step*4});
      }
      rows.push({j,cells});
    }
    // Keep an evenly distributed subset in flight, one square per ink module.
    const priority=cell=>seed(cell.x,cell.y)-(cell.mark ? .13 : 0);
    const pool=particles.map(cell=>({cell,rank:priority(cell)})).sort((a,b)=>a.rank-b.rank);
    targets.forEach((target,i)=>{
      const cell=pool[i%pool.length]?.cell;
      if(!cell) return;
      const dot=i<pool.length ? cell : {...cell};
      if(i>=pool.length) particles.push(dot);
      dot.target=target;
      dot.begin=dot.birth+.045+dot.n*.05;
      dot.end=target.corner ? .655+dot.m*.035 : .717+dot.m*.09;
    });
    return {d,particles,rows,step};
  }

  function clip(el,grid,t,ox,oy,ratio) {
    const {rows,step}=grid;
    let path='';
    for(const {j,cells} of rows) {
      let run;
      for(let k=0;k<=cells.length;k++){
        const cell=cells[k];
        if(cell && t<cell.birth) {
          if(run===undefined) run=cell.i;
        } else if(run!==undefined) {
          const end=cell ? cell.i : cells[k-1].i+1;
          const x=((run*step-ox)*ratio).toFixed(2);
          const y=((j*step-oy)*ratio).toFixed(2);
          path+='M'+x+' '+y+'h'+((end-run)*step*ratio+.15).toFixed(2)+'v'+(step*ratio+.15).toFixed(2)+'H'+x+'Z';
          run=undefined;
        }
      }
    }
    el.style.clipPath='path("'+(path || 'M0 0Z')+'")';
  }

  function reset() {
    scene.style.clipPath=scene.style.visibility='';
    canvas.hidden=true;
    close.classList.remove('offstage');
    close.style.removeProperty('opacity');
    print.style.removeProperty('opacity');
    print.classList.add('ready');
    cache=null;
  }
  function draw(d,t,x,y,ratio) {
    scene.style.visibility=t>=.58 ? 'hidden' : '';
    if(t<.105 || t>=.58) scene.style.clipPath='';
    const copy=ease(.675,.935,t);
    close.classList.toggle('offstage',copy<.8);
    close.style.opacity=copy;
    print.style.opacity=ease(.81,.91,t);
    print.classList.toggle('ready',t>=.91);
    canvas.hidden=t<.105 || t>=.94 || !ctx || !material.floor;
    if(canvas.hidden) return;
    if(!cache || cache.d!==d) cache=layout(d);
    const {particles}=cache;
    if(t<.58) {
      // The central table shares the room's mask and never moves independently.
      clip(slot,cache,t,d.left,d.top,1);
      const r=66*d.slotWidth/1000;
      clip(scene,cache,t,x-r,y-r,ratio);
    }
    ctx.clearRect(0,0,d.w,d.h);

    const {qx:cx,qy:cy,qrSize:size}=d;
    const pitch=size*.906*512/576/modules.length;
    ctx.globalAlpha=ease(.49,.69,t);
    ctx.fillStyle='white';
    ctx.fillRect(cx-size/2,cy-size/2,size,size);
    if(t>=.81 && image.naturalWidth) {
      ctx.drawImage(image,cx-size*.453,cy-size*.453,size*.906,size*.906);
      return;
    }
    const accent=colors[2].value;
    for(const cell of particles) {
      if(t<cell.birth) continue;
      const {x,y,n,m,step,target}=cell;
      const drift=ease(cell.birth,cell.birth+.16,t);
      const settle=target ? ease(cell.begin,cell.end,t) : 0;
      const alpha=target ? mix(.46+.45*n,1,settle) :
        (1-ease(cell.birth+.024,cell.birth+.13,t))*.78;
      if(alpha<=0) continue;
      const dx=x+cell.dx*drift,dy=y+cell.dy*drift;
      const px=target ? mix(dx,cx+target.x*pitch,settle) : dx;
      const py=target ? mix(dy,cy+target.y*pitch,settle) : dy;
      const side=mix(step*(.92-drift*(.31+m*.32)),pitch+.11,settle);
      // Carry the selected ink across the pale floor as the print gathers.
      const ink=cell.mark || (target && m<.36 && drift>.12) ? accent : cell.tint;
      ctx.fillStyle=settle>.73+.2*m ? '#07120b' : ink;
      ctx.globalAlpha=alpha;
      ctx.fillRect(px-side/2,py-side/2,side,side);
    }
  }
  return {draw,reset};
}
