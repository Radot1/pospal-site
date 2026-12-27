// A low-resolution colour proof of each existing vector drawing supplies the
// moving edge. The finished artwork, QR and handset stay at native resolution.
function gridMaterial(stage, scene, slot, plan) {
  const marble = scene.querySelector('.table');
  const layer = document.createElement('canvas');
  layer.className = 'material';
  layer.setAttribute('aria-hidden','true');
  stage.append(layer);
  const ctx = layer.getContext('2d');
  // Keep the café build behind the table, even when both waves overlap.
  const wash=layer.cloneNode();
  wash.classList.add('rubbing');
  wash.hidden=true;
  stage.append(wash);
  const brush=wash.getContext('2d');
  const clamp = v=>Math.max(0,Math.min(1,v));
  const smooth = v=>clamp(v)**2*(3-2*clamp(v));
  const grain=Float32Array.from({length:4096},(_,i)=>{
    const n=Math.sin(i*37.18)*43758.55;
    return n-Math.floor(n);
  });
  const noise=(i,j)=>grain[(i+j*193)&4095];
  let tableImage, floorImage;
  function sample(table) {
    const svg = plan.cloneNode(true);
    svg.querySelectorAll('image,.signals').forEach(el=>el.remove());
    const width=table ? 240 : 700, height=table ? 144 : 400;
    if (table) {
      const drawing = svg.querySelector('#marble-table');
      svg.replaceChildren(svg.querySelector('defs'),drawing);
    } else {
      svg.querySelector('.anchor').remove();
    }
    svg.setAttribute('viewBox',table ? '-120 -72 240 144' : '-200 0 1400 800');
    svg.setAttribute('width',width);
    svg.setAttribute('height',height);
    svg.setAttribute('style','--props:1;--souvenir:0;--accent:#176b4d;--menu-bg:#fff7ed;--menu-ink:#111827;--upholstery:#becbc0');
    const palette=getComputedStyle(plan);
    for(const key of ['--terrace','--joints','--floor','--lane-ends']) {
      svg.style.setProperty(key,palette.getPropertyValue(key));
    }
    const image = new Image();
    image.onload = ()=>{
      const proof = document.createElement('canvas');
      proof.width=width;
      proof.height=height;
      const sampler = proof.getContext('2d');
      sampler.drawImage(image,0,0);
      const pixels = sampler.getImageData(0,0,width,height).data;
      const colour = (x,y)=>{
        const col=Math.floor(table ? x+120 : (x+200)/2), row=Math.floor(table ? y+72 : y/2);
        if(col<0 || row<0 || col>=width || row>=height) return;
        const k=(row*width+col)*4;
        if(pixels[k+3]<28) return;
        return 'rgb('+pixels[k]+','+pixels[k+1]+','+pixels[k+2]+')';
      };
      if(table) tableImage=colour;
      else floorImage=colour;
    };
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }

  let view, start, frame, assembled=false, loaded=false;
  let pulse, selected=false;
  stage.addEventListener('click',event=>{
    const button=event.target.closest('.swatches button');
    if(!view || !button || !motion.matches) return;
    const rect=button.getBoundingClientRect();
    const bounds=stage.getBoundingClientRect();
    const x=rect.left-bounds.left+rect.width/2;
    const y=rect.top-bounds.top+rect.height/2;
    const room=!!button.closest('.room');
    const extent=room ? slot.getBoundingClientRect() : bounds;
    const radius=Math.hypot(
      Math.max(x+bounds.left-extent.left,extent.right-x-bounds.left),
      Math.max(y+bounds.top-extent.top,extent.bottom-y-bounds.top)
    );
    const heading=stage.querySelector('.settings h2').getBoundingClientRect();
    const quiet={left:heading.left-bounds.left,right:heading.right-bounds.left,
      top:heading.top-bounds.top,bottom:heading.bottom-bounds.top};
    selected=true;
    pulse={x,y,room,radius,quiet,start:performance.now(),size:rect.width/2};
    queue();
  });
  stage.querySelector('.reset').addEventListener('click',()=>{
    selected=false;
    pulse=null;
  });
  const trail = new Map();
  function queue() {
    if (!frame) frame=requestAnimationFrame(draw);
  }
  function update(next) {
    if (!ctx || !brush) return;
    if (!loaded) {
      sample(true);
      sample(false);
      loaded=true;
    }
    if(view && view.p!==next.p) trail.clear();
    view=next;
    if(layer.width!==next.w || layer.height!==next.h) {
      layer.width=wash.width=next.w;
      layer.height=wash.height=next.h;
    }
    draw(performance.now());
  }
  function reset() {
    view=null;
    pulse=null;
    cancelAnimationFrame(frame);
    frame=0;
    trail.clear();
    marble.style.clipPath=slot.style.clipPath='';
    layer.hidden=wash.hidden=true;
  }
  function tile(x,y,size,color,opacity,gap=1) {
    ctx.globalAlpha=opacity;
    ctx.fillStyle=color;
    ctx.fillRect(x+gap,y+gap,size-gap,size-gap);
  }

  // Keep the grid beneath the objects on the table as the camera rotates.
  function occupied(u,v) {
    const {scale,zoom}=view;
    function inside(cx,cy,angle,rx,ry) {
      const c=Math.cos(angle),s=Math.sin(angle);
      return Math.abs((u-cx)*c+(v-cy)*s)<rx+11/scale && Math.abs((v-cy)*c-(u-cx)*s)<ry+11/scale;
    }
    if(inside(23,5,12*(1-zoom)*Math.PI/180,13.2,26.4)) return true;
    if(zoom>.92) return false;
    return inside(-24,-18,-5*Math.PI/180,15,15) ||
      Math.hypot(u+18,v-19)<16+10/scale || Math.hypot(u-9,v+37)<9+10/scale ||
      (scene.classList.contains('has-print') && Math.hypot(u+26,v-29)<22+10/scale);
  }

  // The press travels in screen coordinates. The second part is anchored to
  // the printed coaster, so pausing in the editor never spends the reveal.
  function wave(cx,cy,radius,width,power,room,quiet) {
    const {x,y,w,h,scale}=view;
    const reach=radius+width;
    const from=Math.max(0,Math.floor((cx-reach)/cellSize));
    const to=Math.min(w/cellSize,(cx+reach)/cellSize);
    const low=Math.max(0,Math.floor((cy-reach)/cellSize));
    const high=Math.min(h/cellSize,(cy+reach)/cellSize);
    for(let j=low;j<high;j++) for(let i=from;i<to;i++) {
      const n=noise(i,j);
      if(n<.29) continue;
      const px=i*cellSize,py=j*cellSize;
      const dx=px+cellSize/2,dy=py+cellSize/2;
      const distance=Math.sqrt((dx-cx)**2+(dy-cy)**2);
      const age=(radius-distance)/width+(noise(j,i)-.5)*.54;
      if(age<-.42 || age>1) continue;
      const u=(dx-x)/scale,v=(dy-y)/scale;
      if(room) {
        if(Math.hypot(u,v)<67 || !floorImage?.(u+500,v+390)) continue;
      } else if(Math.hypot(u,v)>66 || occupied(u,v)) continue;
      const crest=smooth((age+.42)/.42)*(1-smooth(age));
      const margin=quiet ? Math.max(quiet.left-dx,dx-quiet.right,quiet.top-dy,dy-quiet.bottom) : 40;
      const alpha=power*crest*(.26+.65*n)*(.08+.92*smooth(margin/40));
      brush.globalAlpha=alpha;
      brush.fillStyle=n>.5 ? colors[2].value : palette[1];
      brush.fillRect(px+1,py+1,cellSize-1,cellSize-1);
    }
  }

  function ripple(now) {
    const {x,y,pull,scale}=view;
    if(pulse) {
      const time=clamp((now-pulse.start)/1120);
      const fade=pulse.room ? smooth((pull-.88)/.1) : 1-smooth(pull/.19);
      if(time===1 || fade===0) pulse=null;
      else {
        const radius=pulse.size+(pulse.radius-pulse.size)*(1-(1-time)**1.37);
        wave(pulse.x,pulse.y,radius,Math.min(126,Math.max(68,pulse.radius*.15)),
          .84*fade*(1-smooth((time-.66)/.34)),pulse.room,pulse.room ? null : pulse.quiet);
        queue();
      }
    }
    if(selected && pull>0 && pull<.55) {
      const t=clamp((pull-.018)/.53);
      const power=.91*smooth(t*6)*(1-smooth((pull-.455)/.095));
      if(power>0) {
        const offset=(1-smooth((pull-.21)/.25))*scale;
        const cx=x-26*offset,cy=y+29*offset;
        const radius=(21+59*t)*scale;
        const width=Math.min(100,Math.max(48,scale*15));
        wave(cx,cy,radius,width,power,false);
        if(pull>.29) wave(cx,cy,radius,width,power*smooth((pull-.29)/.1),true);
      }
    }
  }

  // Runs of adjacent finished cells share a clip rectangle. Coordinates are
  // mapped back through the existing camera, including chair and tree overhang.
  function resolve(table,t) {
    const {w,h,x,y,scale,closeScale,left,top}=view;
    const step=table ? cellSize : 28;
    const ratio=table ? closeScale/scale : 1;
    const localX=table ? x-66*scale : left;
    const localY=table ? y-66*scale : top;
    const feather=table ? .16 : Math.min(.13,68/(670*scale));
    const radius=670*(t+.46*feather);
    const spanX=(table ? 122 : Math.min(710,radius))*scale;
    const spanY=(table ? 79 : Math.min(465,radius))*scale;
    const from=Math.max(0,Math.floor((x-spanX)/step));
    const to=Math.ceil(Math.min(w,x+spanX)/step);
    const low=Math.max(0,Math.floor((y-spanY)/step));
    const high=Math.ceil(Math.min(h,y+spanY)/step);
    const sampleAt=table ? tableImage : floorImage;
    let path='';
    const unit=step*ratio;
    for(let j=low;j<high;j++) {
      const py=j*step;
      const v=(py+step/2-y)/scale;
      let first=-1;
      for(let i=from;i<=to;i++) {
        const px=i*step;
        const u=(px+step/2-x)/scale;
        const random=noise(i,j);
        const distance=table ? Math.hypot(u+24,v+18)/154 : Math.sqrt(u*u+v*v)/670;
        const edge=table ? distance*.80+random*.16 : distance+random*feather*.82;
        const age=(t-edge)/feather;
        if(i<to && age>=1) {
          if(first<0) first=i;
          continue;
        }
        if(first>=0) {
          const a=((first*step-localX)*ratio).toFixed(2);
          const b=((py-localY)*ratio).toFixed(2);
          path+='M'+a+' '+b+'h'+((i-first)*unit+.2).toFixed(2)+'v'+(unit+.2).toFixed(2)+'H'+a+'Z';
          first=-1;
        }
        if(i>=to || age<=-.46) continue;
        const color=sampleAt?.(table ? u : u+500,table ? v : v+390);
        if(!color) continue;
        const ink=!table && u>189 && u<425 && v>-336 && v<-268 ? colors[2].value : color;
        const progress=smooth((age+.46)/1.2);
        tile(px,py,step,random<.19 && age<.15 ? palette[(i+j)%4] : ink,progress,1-smooth((age-.5)*2));
        if(!table && selected && random>.32) {
          const colour=smooth((age+.37)/.6)*(1-smooth((age-.22)/.78));
          tile(px,py,step,random>.56 ? colors[2].value : palette[1],colour*random*.87);
        }
        if(age<.75) tile(px,py,step,random<.65 ? '#6d776c' : palette[(i+j)%4],.24*(1-age)*progress);
      }
    }
    (table ? marble : slot).style.clipPath='path("'+(path || 'M0 0Z')+'")';
  }

  function draw(now) {
    cancelAnimationFrame(frame);
    frame=0;
    if(!view) return;
    const {p,pull,y,h,scale}=view;
    if(!layer.hidden) ctx.clearRect(0,0,layer.width,layer.height);
    if(start===undefined && y-66*scale<h && !readingHeadline) start=now;
    const opening=Math.max(p/.103,start===undefined ? 0 : (now-start)/2300);
    if(opening>=1) assembled=true;
    const forming=!assembled && (start!==undefined || readingHeadline);
    const building=pull>.36 && pull<.955;
    if(p>.19 || !assembled) trail.clear();
    const carrying=selected && pull>0 && pull<.55;
    layer.hidden=!(forming || building || trail.size);
    if(!wash.hidden) brush.clearRect(0,0,wash.width,wash.height);
    wash.hidden=!(pulse || carrying);
    if(forming) {
      resolve(true,.18+smooth(opening)*.99);
      queue();
    } else if(marble.style.clipPath) marble.style.clipPath='';
    if(building) {
      // The room is shrinking as it forms. Accelerate the radius in plan
      // units so the outer tables stay visible during the last part of the move.
      const progress=(pull-.36)/.595;
      resolve(false,.09+1.18*progress**2.65+.15*progress**12);
    }
    else if(slot.style.clipPath) slot.style.clipPath='';
    layer.classList.toggle('rubbing',trail.size>0);
    if(pulse || carrying) ripple(now);
    if(!pulse && !carrying) wash.hidden=true;
    if(trail.size) {
      for(const [key,cell] of trail) {
        const life=(now-cell.time)/640;
        if(life>=1) {trail.delete(key);continue}
        const alpha=cell.power*(1-smooth(life));
        tile(cell.x,cell.y,cellSize,cell.color,alpha);
      }
      if(trail.size) queue();
      else layer.hidden=true;
    }
  }

  stage.addEventListener('pointermove',event=>{
    if(!view || !assembled || view.p>.19 || event.pointerType==='touch') return;
    const {x,y,scale}=view;
    const top=stage.getBoundingClientRect().top;
    const i=Math.floor(event.clientX/cellSize),j=Math.floor((event.clientY-top)/cellSize);
    const time=performance.now();
    for(let b=j-2;b<=j+2;b++) for(let a=i-2;a<=i+2;a++) {
      const px=a*cellSize,py=b*cellSize;
      const u=(px+cellSize/2-x)/scale,v=(py+cellSize/2-y)/scale;
      const distance=Math.hypot(a-i,b-j);
      if(distance>2.25 || Math.hypot(u,v)>65-10/scale || occupied(u,v)) continue;
      const n=noise(a,b);
      const color=n<.34 ? palette[Math.abs(a+b)%4] : n<.6 ? '#92b29a' : '#c9dfce';
      trail.set(a+':'+b,{x:px,y:py,time,power:.78-distance*.26,color});
    }
    if(trail.size) queue();
  });
  return {update,reset, get floor(){return floorImage}, get marble(){return tableImage}};
}
