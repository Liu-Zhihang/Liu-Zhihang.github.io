// Geographic anchors and quantitative end points share one record per moving mark.
const flight=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{const k=clamp(x);return k*k*(3-2*k)};
  const mix=(a,b,p)=>a+(b-a)*p;
  const sprites=new Map();
  function glow(c,x,y,r,col){
    if(!sprites.has(col)){
      const img=document.createElement('canvas');img.width=img.height=48;
      const brush=img.getContext('2d'),grad=brush.createRadialGradient(24,24,0,24,24,24);
      grad.addColorStop(0,'#fff');grad.addColorStop(.14,col);grad.addColorStop(.34,col+'68');grad.addColorStop(1,col+'00');
      brush.fillStyle=grad;brush.fillRect(0,0,48,48);sprites.set(col,img);
    }
    c.drawImage(sprites.get(col),x-r,y-r,2*r,2*r);
  }
  // Coordinates are Albers kilometres, not lat/lon. LQD focuses the same camera on the Gulf–Lakes corridor.
  function world(east=false){
    const w=space.width,h=space.height,m=small();
    const yaw=(space.yaw+(east?-7:-4))*Math.PI/180;
    const tilt=Math.min(76,Math.max(15,(east?29:35)+space.pitch))*Math.PI/180;
    const co=Math.cos(yaw),si=Math.sin(yaw),ca=Math.cos(tilt),sa=Math.sin(tilt);
    const scale=(east?(m?w/2300:.403):(m?w/5020:.253))*space.zoom;
    const originX=east?926:0,originY=east?1410:1540,focal=m?910:2220;
    const midY=m?h*.535:east?468:505;
    return (x,y,height=0)=>{
      const dx=(x-originX)*scale,dy=(y-originY)*scale,depth=dx*si+dy*co;
      const factor=focal/Math.max(focal*.46,focal+depth*ca-height*sa);
      return [w*.5+(dx*co-dy*si)*factor,midY-(depth*sa+height*ca)*factor];
    };
  }
  let cached;
  function base(c,project,east,opacity){
    if(opacity<.001)return;
    const key=[space.width,space.height,east,space.yaw,space.pitch,space.zoom].join(':');
    if(key!==cached?.key){
      const img=document.createElement('canvas');img.width=c.canvas.width;img.height=c.canvas.height;
      const g=img.getContext('2d');g.setTransform(c.getTransform());
      const outlines=new Path2D();
      for(const ring of footprint.states){
        ring.forEach(([x,y],i)=>outlines[i?'lineTo':'moveTo'](...project(x,y)));outlines.closePath();
      }
      g.fillStyle='#0c1823';g.fill(outlines);g.save();g.clip(outlines);
      const fine=new Path2D();
      for(const ring of footprint.counties){
        for(let i=0;i<ring.length;i+=2)fine[i?'lineTo':'moveTo'](...project(ring[i],ring[i+1]));
      }
      g.lineWidth=.6;g.strokeStyle=east?'#254053':'#233b4c';g.stroke(fine);g.restore();
      g.lineWidth=1.04;g.strokeStyle='#446379';g.stroke(outlines);
      const fade=g.createLinearGradient(0,0,0,space.height);
      for(const [v,a] of [[0,0],[.18,0],[.34,1],[.7,1],[.88,0],[1,0]])fade.addColorStop(v,`rgba(0,0,0,${a})`);
      g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,space.width,space.height);
      cached={key,img};
    }
    c.save();c.globalAlpha=opacity;c.drawImage(cached.img,0,0,space.width,space.height);c.restore();
  }
  // A single reversible timeline. Its first and last frames are the interactive views themselves.
  function controls(){
    return `<div class="flight-control"><button type="button" class="replay">${t('Replay','重放')}</button><input type="range" aria-label="${t('Geography to statistics','地理空间至统计图')}" min="0" max="1000" step="1" value="1000"><output></output></div>`;
  }
  function play({end,auto,draw,read,labels,duration=3900}){
    const bar=$('.flight-control input'),replay=$('.flight-control .replay');
    const output=$('.flight-control output');
    let progress=auto&&!reduced.matches?0:+end;
    const setUI=()=>{
      const paper=ease((progress-.32)/.38);
      stage.style.setProperty('--reveal',ease((progress-.935)/.065));
      stage.classList.toggle('in-flight',progress<1&&end);
      stage.classList.toggle('flight-night',end&&paper<.49);
      if(!end)return;
      bar.value=Math.round(progress*1000);
      output.textContent=labels[progress===0?0:progress<.56?1:progress<.999?2:3];
    };
    const paint=()=>{
      const c=space.ctx;c.save();
      if(end&&progress<.70){
        c.fillStyle=`rgba(7,9,13,${1-ease((progress-.32)/.38)})`;c.fillRect(0,0,space.width,space.height);
      }
      draw(c,progress);c.restore();
    };
    const inspect=(datum,x,y)=>{if(progress===0||progress===1)read(datum,x,y)};
    setUI();space.mount(paint,{hover:inspect,click:inspect},auto);
    if(!end)return;
    function seek(f){progress=clamp(f);showTip();setUI();space.refresh()}
    function run(){
      cancelAnimationFrame(animation);const start=performance.now();
      const step=now=>{seek((now-start)/duration);if(progress<1)animation=requestAnimationFrame(step)};
      if(reduced.matches){seek(1);return}step(start);
    }
    bar.oninput=()=>{cancelAnimationFrame(animation);seek(+bar.value/1000)};
    replay.onclick=run;
    if(auto)run();
  }
  return {base,world,play,controls,mix,ease,glow};
})();
