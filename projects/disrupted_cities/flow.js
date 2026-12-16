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
    stop();layers=[];
    canvas.hidden=toggle.hidden=true;
    pen.clearRect(0,0,canvas.width,canvas.height);
  }
  function label(){
    const zh=document.documentElement.lang==='zh-CN';
    toggle.textContent=playing?(zh?'暂停流光':'Pause flow'):(zh?'播放流光':'Play flow');
    toggle.setAttribute('aria-label',toggle.textContent);
    toggle.dataset.playing=String(playing);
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
  function draw(){
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.globalCompositeOperation='lighter';
    for(const {box,tracks,drawImpact} of layers){
      pen.save();pen.beginPath();pen.rect(...box);pen.clip();
      if(drawImpact){
        drawImpact(pen,elapsed);
        pen.restore();continue;
      }
      for(const track of tracks){
        const {tint,radius,offset,bright,hop,weight}=track;
        const cycle=elapsed/5600;
        const front=(cycle+1-.082*hop+.1*offset+10)%1;
        const pulse=Math.pow(Math.sin(Math.PI*front),6);
        const count=track.dense?(bright?36:12):(bright?16:5);
        pen.fillStyle=tint?'#ff628f':'#4eb9ff';
        const size=bright?1.14+weight:.86;
        pen.globalAlpha=(bright?.52:.34)*(.6+.75*pulse);
        // Every moving sample lies on this pair. Cosine easing slows dots at the same two real nodes.
        for(let j=0;j<count;j++){
          const u=.5-.5*Math.cos((j/count+offset+cycle)*Math.PI*2);
          location(track,u);
          if(track.dense&&j%3===0){
            const q=track.xy,last=q.length-2;
            const x0=q[0]+(q[last]-q[0])*u,y0=q[1]+(q[last+1]-q[1])*u;
            pen.fillRect(x0,y0,size,size);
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
    if(last)elapsed+=Math.min(80,now-last);
    last=now;draw();tick=requestAnimationFrame(update);
  }
  function sync(){
    if(!playing||document.hidden||dialog.open)return stop();
    if(!tick&&layers.length)tick=requestAnimationFrame(update);
  }
  function add(box,tracks,mask,drawImpact=null){
    layers.push({box,tracks,drawImpact});canvas.hidden=toggle.hidden=false;
    canvas.style.maskImage=mask;
    label();if(playing)draw();sync();
  }
  toggle.addEventListener('click',()=>{playing=!playing;label();sync()});
  quiet.addEventListener('change',()=>{playing=!quiet.matches;label();sync();if(!playing)pen.clearRect(0,0,canvas.width,canvas.height)});
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  return {resize,clear,add,depth};
})();
