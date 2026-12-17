// Light moves symmetrically on the two ends of a measured, undirected grid pair.
// Static strokes and their hit geometry only need rebuilding when the camera moves.
const flow = (() => {
  const canvas = document.querySelector('#flow');
  const pen = canvas.getContext('2d');
  const toggle = document.querySelector('#motion');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = document.querySelector('#sheet');
  let playing = !quiet.matches, tick = 0, elapsed = 0, last = 0;
  let layers = [];
  const sprites = ['#429af5','#f65080'].map(color => {
    const img = document.createElement('canvas');
    img.width = img.height = 48;
    const c = img.getContext('2d'), g = c.createRadialGradient(24,24,0,24,24,24);
    for (const [t,ink] of [[0,'white'],[.13,'white'],[.24,color],[.5,color+'72'],[1,color+'00']])g.addColorStop(t,ink);
    c.fillStyle = g;
    c.fillRect(0,0,48,48);
    return img;
  });
  function resize(w,h,ratio){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    pen.setTransform(ratio,0,0,ratio,0,0);
  }
  function stop(){
    cancelAnimationFrame(tick);tick=0;last=0;
  }
  function clear(){
    stop();elapsed=0;layers=[];
    canvas.hidden=toggle.hidden=true;
    pen.clearRect(0,0,canvas.width,canvas.height);
  }
  function resetLayers(){
    layers=[];
  }
  function label(){
    const zh=document.documentElement.lang==='zh-CN';
    toggle.textContent=playing?(zh?'暂停流光':'Pause flow'):(zh?'播放流光':'Play flow');
    toggle.setAttribute('aria-label',toggle.textContent);
    toggle.dataset.playing=String(playing);
    if(layers[0]?.terrain){toggle.title=zh?'粒子表示普查区汇总值，并非个人路线。':'Particles show tract estimates, not individual routes.';return}
    if(layers[0]?.drawImpact){toggle.title=zh?'光点沿活动分层的几率高度移动，并非人的行踪。':'Lights trace each group’s odds, not individual movements.';return}
    toggle.title=zh?'双向光点仅表示无向连接，不表示实测速度或流向。':'Paired pulses trace undirected connections, not measured speed or direction.';
  }
  // Topological timing, not a reconstructed storm track. Seed each connected component at
  // its largest absolute change. Only shared real endpoints carry the pulse to another pair.
  const hops=new Map();
  function depth(city,index){
    if(!hops.has(city)){
      const edges=networks[city].arcs;
      const nodes=new Map(),keys=edges.map(([x,y,u,v])=>[`${x},${y}`,`${u},${v}`]);
      keys.forEach((pair,i)=>pair.forEach(id=>{if(!nodes.has(id))nodes.set(id,[]);nodes.get(id).push(i)}));
      const result=new Int16Array(edges.length).fill(-1);
      for(let seed=0;seed<edges.length;seed++){
        if(result[seed]!==-1)continue;
        const queue=[seed];result[seed]=0;
        for(const edge of queue)for(const id of keys[edge]){
          for(const other of nodes.get(id))if(result[other]===-1){result[other]=result[edge]+1;queue.push(other)}
        }
      }
      hops.set(city,result);
    }
    return hops.get(city)[index];
  }
  function location(track,t){
    const {xy}=track,parts=xy.length/2-1,q=t*parts,i=Math.min(Math.floor(q),parts-1),k=i*2,z=q-i;
    track.x=xy[k]+z*(xy[k+2]-xy[k]);track.y=xy[k+1]+z*(xy[k+3]-xy[k+1]);
  }
  // These are symmetric graphical shock fronts on observed, reciprocal grid pairs.
  // No external storm track, new OD record or measured direction is introduced.
  function stormFront(c,track,cycle){
    const {xy,tint,rank,hop}=track,n=xy.length-2;
    const dx=xy[n]-xy[0],dy=xy[n+1]-xy[1],len=Math.hypot(dx,dy);
    const m=space.width<950,scale=m?.55:Math.min(1.45,space.width/1440);
    const phase=(cycle*.91+3+rank*.167-.065*hop)%1;
    const col=tint?'#ff628f':'#50b8ff';
    c.save();c.globalCompositeOperation='source-over';
    if(rank<11&&phase<.74){
      const age=phase/.74,radius=(1-(1-age)**2)*scale*(55+125*track.weight);
      const a=Math.sin(age*Math.PI)*.72;
      for(const j of [0,n]){
        const x=xy[j],y=xy[j+1];c.strokeStyle=col;c.fillStyle=col;
        for(const k of [1,.76]){
          c.globalAlpha=a*(k===1?.89:.42);c.lineWidth=k*1.3;
          c.beginPath();c.ellipse(x,y,radius*k,radius*k*.345,0,0,Math.PI*2);c.stroke();
        }
        c.globalAlpha=a*.79;
        for(let k=0;k<44;k++){
          const t=Math.PI*2*(k/44+age*.03),r=radius*(1.04+.065*Math.cos(k*7+age));
          c.fillRect(x+Math.cos(t)*r,y+Math.sin(t)*r*.345,1.8,1.8);
        }
      }
    }
    if(track.band){
      const alpha=.35+.61*Math.pow(Math.sin(Math.PI*phase),2);
      const cols=Math.max(4,Math.floor(len/(scale*42)));
      c.lineCap='round';c.lineJoin='round';c.strokeStyle=tint?'#ff95af':'#93e0ff';
      // Both ends emit. The five lanes bend around the measured arc and converge at its centre.
      for(let lane=-2;lane<=2;lane++){
        c.globalAlpha=alpha*(1-Math.abs(lane)*.14);c.lineWidth=1.5*scale;
        c.beginPath();
        for(let j=0;j<cols;j++){
          const u=(j+(cycle*4+track.offset+Math.abs(lane)*.14)%1)/cols;
          if(u<.04||u>.96)continue;
          const f=.5*u,offset=lane*scale*9.4*Math.sin(f*Math.PI);
          for(const s of [-1,1]){
            const t=s>0?f:1-f,k=Math.floor(t*n/2)*2;
            const vx=xy[k+2]-xy[k],vy=xy[k+3]-xy[k+1],length=Math.hypot(vx,vy)||1;
            const tx=s*vx/length*scale,ty=s*vy/length*scale;
            location(track,t);
            const x=track.x-offset*vy/length,y=track.y+offset*vx/length;
            c.moveTo(x-tx*10,y-ty*10);c.lineTo(x,y);
            c.moveTo(x-4*tx-3*ty,y-4*ty+3*tx);c.lineTo(x,y);c.lineTo(x-4*tx+3*ty,y-4*ty-3*tx);
          }
        }c.stroke();
      }
    }c.restore();
  }
  function globalStormBands(c,elapsed){
    const w=space.width,h=space.height,m=w<950,lerp=(a,b,p)=>a+(b-a)*p;
    const cycle=elapsed/4200;
    c.save();c.globalCompositeOperation='lighter';
    // 1. Disaster Shockwave Expansion Pools (Detroit Urban Flooding Centers)
    const centers=[[w*.48,h*.46],[w*.54,h*.58],[w*.42,h*.62]];
    centers.forEach(([cx,cy],idx)=>{
      const phase=(cycle*1.15+idx*.31)%1;
      const radius=(phase*(m?140:260)+20)*(idx===0?1.2:0.9);
      const alpha=Math.sin(phase*Math.PI)*(idx===0?.48:.32);
      const col=idx%2?'#ff628f':'#50b8ff';
      c.strokeStyle=col;c.lineWidth=m?1.2:1.8;c.globalAlpha=alpha;
      c.beginPath();c.ellipse(cx,cy,radius,radius*.38,-.28,0,Math.PI*2);c.stroke();
      c.globalAlpha=alpha*.45;c.lineWidth=m?2.4:3.6;
      c.beginPath();c.ellipse(cx,cy,radius*1.08,radius*1.08*.38,-.28,0,Math.PI*2);c.stroke();
      // Speckles on shockwave ring
      for(let k=0;k<28;k++){
        const angle=Math.PI*2*(k/28+phase*.08);
        const rx=cx+Math.cos(angle)*radius, ry=cy+Math.sin(angle)*radius*.38;
        c.fillStyle=col;c.fillRect(rx-1,ry-1,2.5,2.5);
      }
    });
    // 2. Multi-lane Storm Vector Field (Flowing dashed arrows across the urban map)
    const lanes=[-2,-1,0,1,2];
    c.strokeStyle='#79d2ff';c.lineWidth=m?1.1:1.6;c.lineCap='round';
    lanes.forEach((lane)=>{
      const yOffset=lane*(m?48:75);
      const phase=(cycle*1.35+lane*.18)%1;
      const cols=m?6:10;
      for(let k=0;k<cols;k++){
        const u=(k/cols+phase)%1;
        const x=lerp(w*.1,w*.9,u);
        const y=lerp(h*.3,h*.75,u)+yOffset+Math.sin(u*Math.PI*2)*25;
        const alpha=Math.sin(u*Math.PI)*(1-Math.abs(lane)*.18)*.65;
        if(alpha<.05)continue;
        c.globalAlpha=alpha;
        const dx=m?18:28,dy=m?6:10;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);
        c.moveTo(x+dx-7,y+dy-4);c.lineTo(x+dx,y+dy);c.lineTo(x+dx-4,y+dy-7);
        c.stroke();
      }
    });
    c.restore();
  }
  function draw(){
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.globalCompositeOperation='lighter';
    for(const {box,tracks,drawImpact} of layers){
      pen.save();pen.beginPath();pen.rect(...box);pen.clip();
      if(drawImpact){
        drawImpact(pen,elapsed);
        pen.restore();continue;
      }
      if(tracks?.[0]?.dense)globalStormBands(pen,elapsed);
      for(const track of tracks){
        const {tint,radius,offset,bright,hop,weight}=track;
        const cycle=elapsed/5600;
        const front=(cycle+1-.082*hop+.1*offset+10)%1;
        const pulse=Math.pow(Math.sin(Math.PI*front),6);
        const count=track.dense?(bright?60:20):(bright?20:6);
        if(track.dense&&(track.rank<11||track.band))stormFront(pen,track,cycle);
        pen.fillStyle=tint?'#ff628f':'#4eb9ff';
        const size=bright?1.14+weight:.86;
        pen.globalAlpha=(bright?.52:.34)*(.6+.75*pulse);
        // Every moving sample lies on this pair. Cosine easing slows dots at the same two real nodes.
        for(let j=0;j<count;j++){
          const layer=j%4,speed=layer===0?.53:layer===1?.84:layer===2?1.31:1.73;
          const u=.5-.5*Math.cos((j/count+offset+cycle*speed)*Math.PI*2);
          location(track,u);
          if(track.dense&&layer!==3){
            const q=track.xy,last=q.length-2;
            const x0=q[0]+(q[last]-q[0])*u,y0=q[1]+(q[last+1]-q[1])*u;
            const ratio=layer===0?0:layer===1?.33:.67;
            pen.fillRect(x0+(track.x-x0)*ratio,y0+(track.y-y0)*ratio,size,size);
          }else pen.fillRect(track.x,track.y,size,size);
        }
        const phase=(cycle*1.4+offset)%1;
        if(!bright&&pulse<.42)continue;
        for(let j=0;j<(bright?9:2);j++){
          const t=(phase-j*.010+1)%1;
          const u=.5-.5*Math.cos(Math.PI*t);
          const r=radius*(j===0?1:.52-j*.022)*(.83+.38*pulse);
          pen.globalAlpha=(bright?.78:.47)*(.5+.5*pulse)*(j===0?1:.47*(1-j/10));
          location(track,u);pen.drawImage(sprites[tint],track.x-r,track.y-r,2*r,2*r);
          location(track,1-u);pen.drawImage(sprites[tint],track.x-r,track.y-r,2*r,2*r);
        }
        if(pulse>.57){
          // The two light fronts converge halfway and split along the measured arc, without assigning direction.
          const t=front,r=radius*.69;pen.globalAlpha=(pulse-.57)*.95;
          for(const f of [t,1-t]){location(track,f);pen.drawImage(sprites[tint],track.x-r,track.y-r,2*r,2*r)}
        }
      }
      pen.restore();
    }
  }
  function update(now){
    if(!playing||!layers.length||document.hidden||dialog.open){stop();return}
    if(layers[0]?.terrain&&last&&now-last<22){tick=requestAnimationFrame(update);return}
    if(last)elapsed+=Math.min(100,now-last);
    last=now;draw();tick=requestAnimationFrame(update);
  }
  function sync(){
    if(!playing||document.hidden||dialog.open)return stop();
    if(!tick&&layers.length)tick=requestAnimationFrame(update);
  }
  function add(box,tracks,mask,drawImpact=null,terrain=false){
    if(tracks?.[0]?.dense){
      const chosen=[];
      const limit=space.width<950?2:5;
      for(const track of tracks.slice(-180).reverse()){
        const {xy}=track,n=xy.length-2,m=n/2,x=xy[m],y=xy[m+1];
        if(Math.hypot(xy[n]-xy[0],xy[n+1]-xy[1])<space.width*.135||x<.06*space.width||x>.94*space.width)continue;
        if(chosen.some(([a,b])=>Math.hypot(a-x,b-y)<space.width*.105))continue;
        track.band=true;chosen.push([x,y]);if(chosen.length===limit)break;
      }
    }
    layers.push({box,tracks,drawImpact,terrain});canvas.hidden=toggle.hidden=false;
    canvas.style.maskImage=mask;
    label();if(playing||terrain)draw();sync();
  }
  toggle.addEventListener('click',()=>{playing=!playing;label();sync()});
  quiet.addEventListener('change',()=>{playing=!quiet.matches;label();sync();if(!playing)pen.clearRect(0,0,canvas.width,canvas.height)});
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  return {resize,clear,resetLayers,add,depth,get time(){return elapsed},get running(){return playing}};
})();
