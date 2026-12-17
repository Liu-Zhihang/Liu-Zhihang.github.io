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
    const tilt=Math.min(76,Math.max(13,Math.min(47,(east?46:54)*h/w)+space.pitch))*Math.PI/180;
    const co=Math.cos(yaw),si=Math.sin(yaw),ca=Math.cos(tilt),sa=Math.sin(tilt);
    const scale=(east?(m?w/2250:w/3450):(m?w/4930:w/5400))*space.zoom;
    const originX=east?926:0,originY=east?1410:1540,focal=m?w*2.3:w*1.65;
    const midY=h*(m?.535:east?.522:.563);
    return (x,y,height=0)=>{
      const dx=(x-originX)*scale,dy=(y-originY)*scale,depth=dx*si+dy*co;
      const factor=focal/Math.max(focal*.46,focal+depth*ca-height*sa);
      return [w*.5+(dx*co-dy*si)*factor,midY-(depth*sa+height*ca)*factor];
    };
  }
  let cached;
  function base(c,project,east,opacity){
    if(opacity<.001)return;
    const key=[space.width,space.height,c.canvas.width,east,space.yaw,space.pitch,space.zoom].join(':');
    if(key!==cached?.key){
      const img=document.createElement('canvas');img.width=c.canvas.width;img.height=c.canvas.height;
      const g=img.getContext('2d');g.setTransform(c.getTransform());
      const outlines=new Path2D();
      for(const ring of footprint.states){
        ring.forEach(([x,y],i)=>outlines[i?'lineTo':'moveTo'](...project(x,y)));outlines.closePath();
      }
      // Re-use the real state rings as a shallow, luminous continental shelf.
      // No decorative points are plotted as sample locations.
      const scale=Math.min(1.55,space.width/1290);
      g.save();g.lineJoin='round';g.lineCap='round';
      // Draw the union on a separate mask. Its outer glow follows the coast, not every state seam.
      const silhouette=document.createElement('canvas');silhouette.width=img.width;silhouette.height=img.height;
      const shore=silhouette.getContext('2d');shore.setTransform(c.getTransform());
      shore.fillStyle='#4886a8';shore.fill(outlines);
      g.shadowColor='#258ebe';g.shadowBlur=17*c.getTransform().a;
      g.globalAlpha=.65;g.drawImage(silhouette,0,0,space.width,space.height);g.shadowBlur=0;g.globalAlpha=1;
      for(let level=7;level>0;level--){
        g.save();g.translate(0,level*scale);g.fillStyle='#08141f';g.fill(outlines);
        g.strokeStyle=level===7?'#438abd96':'#36608460';g.lineWidth=.83;g.stroke(outlines);g.restore();
      }
      const ocean=g.createLinearGradient(0,space.height*.2,0,space.height*.84);
      ocean.addColorStop(0,'#0b1b30');ocean.addColorStop(.62,'#122e41');ocean.addColorStop(1,'#0a2032');
      g.fillStyle=ocean;g.fill(outlines);g.save();g.clip(outlines);
      // A fine projected grid with crosshairs at major intersections; sample dots are separate.
      const fineGrid=new Path2D(),majorGrid=new Path2D(),survey=new Path2D();
      const step=east?20:40;
      for(let x=-2800;x<=2800;x+=step){
        const path=x%(step*5)===0?majorGrid:fineGrid;
        path.moveTo(...project(x,0));path.lineTo(...project(x,3400));
        if(path===majorGrid)for(let y=0;y<3400;y+=step*5){
          survey.moveTo(...project(x-step*.26,y));survey.lineTo(...project(x+step*.26,y));
          survey.moveTo(...project(x,y-step*.26));survey.lineTo(...project(x,y+step*.26));
        }
      }
      for(let y=0;y<=3400;y+=step){
        const path=y%(step*5)===0?majorGrid:fineGrid;
        path.moveTo(...project(-2800,y));path.lineTo(...project(2800,y));
      }
      g.strokeStyle='#478bba32';g.lineWidth=.55;g.stroke(fineGrid);
      g.strokeStyle='#73b6e14a';g.lineWidth=.78;g.setLineDash([3,4]);g.stroke(majorGrid);g.setLineDash([]);
      g.strokeStyle='#9fdcff7a';g.lineWidth=.8;g.stroke(survey);
      const fine=new Path2D();
      for(const ring of footprint.counties){
        for(let i=0;i<ring.length;i+=2)fine[i?'lineTo':'moveTo'](...project(ring[i],ring[i+1]));
      }
      g.lineWidth=.80;g.strokeStyle=east?'#5384a2c4':'#55829eab';g.stroke(fine);
      const centres=east?footprint.sites:fieldData.units.map(row=>[row[2],row[3]]);
      const zones=new Path2D();
      for(const [x,y] of centres){
        const [px,py]=project(x,y);const r=scale*(east?122:46);
        zones.moveTo(px+r,py);zones.ellipse(px,py,r,r*.61,0,0,Math.PI*2);
        g.globalAlpha=east?.21:.073;glow(g,px,py,r,'#3899dc');g.globalAlpha=1;
      }
      g.clip(zones);g.strokeStyle='#88caf2a8';g.stroke(fine);g.strokeStyle='#73b6e156';g.stroke(fineGrid);
      g.restore();g.lineWidth=1.2;g.strokeStyle='#86cbe6ce';g.stroke(outlines);
      g.restore();silhouette.width=0;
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
  function trace(c,pts,progress,color,width=2,dashes=[]){
    if(progress<=0||!pts.length)return;
    const n=clamp(progress)*(pts.length-1),last=Math.floor(n);
    c.save();c.setLineDash(dashes);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';
    c.beginPath();for(let i=0;i<=last;i++)c.lineTo(...pts[i]);
    if(last<pts.length-1){
      const a=pts[last],b=pts[last+1],u=n-last;
      const tip=[mix(a[0],b[0],u),mix(a[1],b[1],u)];
      c.lineTo(...tip);c.stroke();glow(c,...tip,width*4,color);
    }else c.stroke();
    c.restore();
  }
  function play({end,auto,draw,read,labels,duration=3900,lightStart=.32,lightEnd=.70}){
    const bar=$('.flight-control input'),replay=$('.flight-control .replay');
    const output=$('.flight-control output');
    let progress=auto&&!reduced.matches?0:+end;
    const setUI=()=>{
      const paper=ease((progress-lightStart)/(lightEnd-lightStart));
      stage.style.setProperty('--reveal',ease((progress-.935)/.065));
      stage.style.setProperty('--dusk',end?1-paper:0);
      stage.classList.toggle('in-flight',progress<1&&end);
      stage.classList.toggle('flight-night',end&&paper<.49);
      if(!end)return;
      bar.value=Math.round(progress*1000);
      if(story.classList.contains('paper-pattern')){
        const caption=story.querySelector('.heading .kicker');
        caption.dataset.initial ||= caption.textContent;
        const days=query().get('window')==='14'?14:28;
        caption.textContent=progress<.39?`7 events × ${days} days × 19 cutpoints　/　Share change (pp)`:progress<.52?`${days}-day mean　/　Each event separately`:progress<.76?'Equal RMS　/　Orient by pattern score':progress<1?'First singular vector　/　Uncentred SVD':caption.dataset.initial;
      }
      output.textContent=typeof labels==='function'?labels(progress):labels[progress===0?0:progress<.56?1:progress<.999?2:3];
    };
    const paint=()=>{
      const c=space.ctx;c.save();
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
  return {base,world,play,controls,mix,ease,glow,trace};
})();
