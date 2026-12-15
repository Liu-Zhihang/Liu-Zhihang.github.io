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
    toggle.title=zh?'双向光点仅表示无向连接，不表示实测速度或流向。':'Paired pulses trace undirected connections, not measured speed or direction.';
  }
  function draw(){
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.globalCompositeOperation='lighter';
    for(const {box,tracks} of layers){
      pen.save();pen.beginPath();pen.rect(...box);pen.clip();
      for(const track of tracks){
        const {xy,tint,radius,offset,bright}=track;
        const phase=(elapsed/4200+offset)%1;
        // Only a fraction of the secondary network glints at once.
        const length=bright?.92:.47;
        if(phase>=length)continue;
        const power=Math.min(1,phase*15,(length-phase)*15)*(bright?.90:.59);
        const parts=xy.length/2-1;
        for(const side of [-1,1]){
          for(let j=0;j<(bright?10:2);j++){
            const f=phase-(j<5?.009*j:.045+.017*(j-5));
            if(f<0)break;
            const u=(side<0?f:1-f)*parts;
            const i=Math.min(Math.floor(u),parts-1),k=2*i,s=u-i;
            const x=xy[k]+s*(xy[k+2]-xy[k]),y=xy[k+1]+s*(xy[k+3]-xy[k+1]);
            const r=radius*(j===0?1:j<5?.53:.34);
            pen.globalAlpha=power*(j===0?1:j<5?.41*(1-j/7):.55*(1-j/12));
            pen.drawImage(sprites[tint],x-r,y-r,2*r,2*r);
          }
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
  function add(box,tracks,mask){
    layers.push({box,tracks});canvas.hidden=toggle.hidden=false;
    canvas.style.maskImage=mask;
    label();if(playing)draw();sync();
  }
  toggle.addEventListener('click',()=>{playing=!playing;label();sync()});
  quiet.addEventListener('change',()=>{playing=!quiet.matches;label();sync();if(!playing)pen.clearRect(0,0,canvas.width,canvas.height)});
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  return {resize,clear,add};
})();
