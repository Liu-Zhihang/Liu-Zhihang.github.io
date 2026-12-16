// FFR Fig. 2a. Dimensions, layer order, thresholds and alpha follow framework.py:466–600.
const oddsScene=(()=>{
  const palette=['#A7C4A3','#E7C96B','#D5697F'];
  const accessible=['#006CA8','#AE7600','#BF235B'];
  const names=['Mild (<5 pp)','Mod. (5–20)','Severe (≥20)'];
  const density=[.42,.48,.36],navy='#4C6C9A',ocean='#337BAC',axis='#273c47';
  const low=Math.log10(.04),span=Math.log10(240)-low;
  const pos=v=>(v-low)/span;
  function frame(){
    const m=small(),h=space.height,w=space.width;
    const side=m?Math.min(w-77,h-356):Math.min(w*.565,(h-277)/1.125);
    const x=(w-side)/2+(m?19:12),y=m?Math.max(185,(h-side)/2-8):157+Math.max(0,(h-277-1.125*side)/2);
    return {x,y,side,px:v=>x+pos(v)*side,py:v=>y+(1-pos(v))*side};
  }
  function disc(c,x,y,r,shape=0){
    c.beginPath();
    if(shape===1)c.rect(x-r,y-r,r*2,r*2);
    else if(shape===2){c.moveTo(x,y-r*1.3);c.lineTo(x+r*1.3,y+r);c.lineTo(x-r*1.3,y+r);c.closePath()}
    else c.arc(x,y,r,0,Math.PI*2);
    c.fill();
  }
  function withLabel(c,x,y,s,align='center',font=17,weight=400){
    c.font=`${weight} ${font}px Arial, sans-serif`;c.fillStyle=axis;c.textAlign=align;c.fillText(s,x,y);
  }
  function logTicks(c,x,y,w,h,inset){
    c.save();const fonts=inset?15:19;
    c.lineWidth=inset?2:1.9;c.strokeStyle=inset?'#c5d0d7':'#97a5ae';
    c.beginPath();c.moveTo(x,y);c.lineTo(x,y+h);c.lineTo(x+w,y+h);c.stroke();
    if(inset)c.strokeRect(x,y,w,h);
    for(let e=-2;e<3;e++)for(let j=1;j<=9;j++){
      const u=pos(e+Math.log10(j));if(u<0||u>1)continue;
      const major=j===1;if(inset&&(!major||![-1,1].includes(e)))continue;
      const x1=x+u*w,y1=y+(1-u)*h,len=inset?4:major?7:3;
      c.strokeStyle=major?axis:'#b2bec6';c.lineWidth=major?1.7:1.25;
      c.beginPath();c.moveTo(x1,y+h);c.lineTo(x1,y+h+len);c.moveTo(x,y1);c.lineTo(x-len,y1);c.stroke();
      if(major){const label=['10⁻¹','10⁰','10¹','10²'][e+1];withLabel(c,x1,y+h+(inset?24:34),label,'center',fonts);withLabel(c,x-(inset?8:13),y1+6,label,'right',fonts)}
    }c.restore();
  }
  function identity(c,x,y,w,h,weight){
    c.save();c.strokeStyle=navy;c.lineWidth=weight;c.setLineDash([weight*3.7,weight*1.6]);c.beginPath();c.moveTo(x,y+h);c.lineTo(x+w,y);c.stroke();c.restore();
  }
  function annotations(c,box,groups,colors,contrast){
    const {x,y,side}=box;c.save();c.translate(x,y);c.scale(side/554,side/554);
    logTicks(c,0,0,554,554,false);identity(c,0,0,554,554,4);
    const stats=F.summary.rescaled;
    for(const [medianX,medianY,q1,q3] of fieldData.bins){
      const a=pos(Math.log10(medianX))*554,b=v=>(1-pos(Math.log10(v)))*554;
      c.strokeStyle=ocean;c.lineWidth=3.8;c.beginPath();c.moveTo(a,b(q1));c.lineTo(a,b(q3));c.stroke();
      c.fillStyle=ocean;disc(c,a,b(medianY),8);c.strokeStyle='#fff';c.lineWidth=2.6;c.stroke();
      space.mark(x+a*side/554,y+b(medianY)*side/554,`Decile median · ${medianX.toFixed(3)}, ${medianY.toFixed(3)}\nIQR ${q1.toFixed(3)}–${q3.toFixed(3)}`);
    }
    // The inset repeats the same strata at their pre-rescaling positions, not a second sample.
    const ix=554*(.134-.096)/.308,iy=554*(.944-.940)/.360,iw=554*.116/.308,ih=554*.132/.360;
    c.fillStyle='#FAFBFD';c.fillRect(ix,iy,iw,ih);
    c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip();
    groups.forEach((points,tier)=>{
      c.fillStyle=colors[tier];c.globalAlpha=Math.min(.55,density[tier]+.12);
      for(const p of points)disc(c,ix+pos(p.u)*iw,iy+(1-pos(p.raw))*ih,2.56,contrast?tier:0);
    });c.restore();logTicks(c,ix,iy,iw,ih,true);identity(c,ix,iy,iw,ih,2.55);
    withLabel(c,ix+12,iy+23,'Before rescaling','left',16,700);
    withLabel(c,ix+12,iy+43,'R² = '+signed(F.summary.unrescaled.r2_identity),'left',16,700);
    const lx=409;
    [...names,'Decile median','y = x (Eq. 1)'].forEach((label,j)=>{
      let yy=363+20*j;
      if(j<=2){c.fillStyle=colors[j];disc(c,lx,yy,7.5,contrast?j:0)}
      else{
        c.save();c.strokeStyle=j===3?ocean:navy;c.lineWidth=3.2;if(j===4)c.setLineDash([10,6]);
        c.beginPath();c.moveTo(lx-16,yy);c.lineTo(lx+16,yy);c.stroke();c.restore();
        if(j===3){c.fillStyle=ocean;disc(c,lx,yy,5.8);c.lineWidth=1.6;c.strokeStyle='#fff';c.stroke()}
      }
      withLabel(c,lx+21,yy+5,label,'left',17);
    });
    withLabel(c,538,506,`R² = ${stats.r2_identity.toFixed(2)} · r = ${stats.r.toFixed(2)} (n = 2,347)`,'right',17.6,700);
    withLabel(c,538,529,`Slope = ${stats.slope.toFixed(2)} [${stats.slope_ci.map(v=>v.toFixed(2)).join(', ')}]`,'right',17.6,700);
    withLabel(c,277,624,'Ordinary-time activity odds, r/(1 − r)','center',20.5);
    c.restore();
  }
  // Used only by #/routines/raw. The impact clock groups counties by physical
  // event; its phase and ring footprint are visual cues, not a weather simulation.
  function impactLayer(stems,geo,mobile){
    const byEvent=new Map(),protectedDots=new Path2D();
    const footprintScale=mobile?Math.min(1,space.width/680):Math.min(1.45,space.width/1320);
    for(const stem of stems){
      const {id,tier,x,y}=stem.point,unit=fieldData.link[id][0],event=F.points[id][3];
      if(!byEvent.has(event))byEvent.set(event,new Map());
      const anchors=byEvent.get(event);
      // A county may have two different severity classes across the training halves.
      const key=unit*3+tier;
      if(!anchors.has(key)){
        const [u,v]=geo(x+1,y),[r,s]=geo(x,y+1);
        const ux=u-stem.x,uy=v-stem.y,vx=r-stem.x,vy=s-stem.y;
        const scale=Math.hypot(ux,uy)||1;
        anchors.set(key,{x:stem.x,y:stem.y,color:stem.color,tier,lines:[],
          basis:[ux/scale,uy/scale,vx/scale,vy/scale]});
      }
      anchors.get(key).lines.push(stem);
      const radius=mobile?1.35:2.26;
      protectedDots.moveTo(stem.tx+radius,stem.ty);
      protectedDots.arc(stem.tx,stem.ty,radius,0,Math.PI*2);
    }
    // Cut holes in the light overlay so the underlying raw odds marks never bleach.
    const mask=document.createElement('canvas');
    mask.width=space.ctx.canvas.width;mask.height=space.ctx.canvas.height;
    const cut=mask.getContext('2d');cut.setTransform(space.ctx.getTransform());cut.fill(protectedDots);
    return function paintImpact(c,elapsed){
      // The canvas is already screen-blended. Avoid additive white-out in dense coastal units.
      c.globalCompositeOperation='source-over';
      for(const [event,anchors] of byEvent){
        const phase=(elapsed/8400+(event*5%F.events.length)/F.events.length+.16)%1;
        const t=phase/.37,active=t<1;
        const strength=active?Math.sin(Math.PI*t)**.76:0;
        const crowd=Math.min(1,Math.sqrt(7/anchors.size));
        for(const {x,y,color,tier,lines,basis} of anchors.values()){
          if(active){
            // Project a fine, broken wavefront onto the local map plane, including on drag.
            const size=footprintScale*(32+10*tier)*(.65+.35*crowd);
            c.save();c.translate(x,y);c.transform(...basis,0,0);
            c.strokeStyle=color;c.fillStyle=color;
            for(const lag of [0,.17]){
              const age=t-lag;if(age<0)continue;
              const radius=size*(.08+.92*(1-(1-age)**2));
              const gain=Math.sin(Math.PI*age)**.65*crowd*(lag ? .37 : .87);
              c.beginPath();c.arc(0,0,radius,0,2*Math.PI);
              c.globalAlpha=gain*.34;c.lineWidth=3.6;c.stroke();
              c.globalAlpha=gain;c.lineWidth=1.15;c.stroke();
              if(lag)continue;
              for(let j=0;j<32;j++){
                const a=(j/32+age*.057)*Math.PI*2;
                const rad=radius*(1.04+.08*Math.sin(j*11.3+age*7));
                const dx=Math.cos(a)*rad,dy=Math.sin(a)*rad;
                if(j%8===0)flight.glow(c,dx,dy,4.7,color);
                else c.fillRect(dx-.65,dy-.65,1.3,1.3);
              }
            }
            c.globalAlpha=strength*crowd*.56;flight.glow(c,0,0,size*.72,color);c.restore();
          }
          for(const {tx,ty,delay} of lines){
            // Keep the original drift; a brighter packet rises, stopping at this stratum's own tip.
            const f=(elapsed/3200+delay)%1;
            c.globalAlpha=.68*Math.sin(f*Math.PI);c.fillStyle=color;
            c.fillRect(x+(tx-x)*f,y+(ty-y)*f,1.5,1.5);
            if(!active)continue;
            const u=(t-.22*delay)/.68;if(u<0||u>1)continue;
            const front=flight.ease(u),tail=flight.ease(u-.19);
            const px=x+(tx-x)*front,py=y+(ty-y)*front;
            c.globalAlpha=Math.sin(Math.PI*u)*(.15+.18*crowd);c.lineWidth=mobile?.7:1.1;c.strokeStyle=color;
            c.beginPath();c.moveTo(x+(tx-x)*tail,y+(ty-y)*tail);c.lineTo(px,py);c.stroke();
            flight.glow(c,px,py,mobile?3.2:5.1,color);
          }
        }
      }
      c.globalCompositeOperation='destination-out';c.globalAlpha=1;
      c.drawImage(mask,0,0,space.width,space.height);
    };
  }
  function enter(end,auto){
    const box=frame(),colors=palette.slice(),groups=[[],[],[]];let hc=false;
    fieldData.link.forEach(([unit,tier,drop,u,raw,res],id)=>{
      const [,county,x,y]=fieldData.units[unit];
      groups[tier].push({id,tier,county,x,y,u,raw,res,drop,delay:flight.ease((x+2200)/4300)*.16});
    });
    const label=end?'Linear odds collapse across 18 disasters':t('Everyday routines across 18 disasters','十八场灾害中的日常活动');
    if(end)paperMode();
    const legendHTML=names.map((n,i)=>symbol(n,colors[i])).join('');
    const yLabel=`<div class="odds-y" style="left:${box.x-box.side*.132}px;top:${box.y+box.side/2}px;font-size:${box.side*.036}px">Rescaled crisis odds, <i>e</i><sup>Δ̂c</sup> <i>q</i>/(1 − <i>q</i>)</div>`;
    const extra=end?`${yLabel}<div class="paper-actions">${flight.controls()}<button id="more-contrast">${t('High contrast','高对比度')}</button><button data-do="figure:1:2">Fig. 2 ↗</button></div><span class="sr-only score">R² = 0.89 · r = 0.96 · Slope 0.88 [0.77, 1.02] · Before rescaling R² = −0.02</span>`:'';
    beat(2,3,label,end?'':t('118 county units　 /　 Height: raw crisis odds (log scale)','118 个县事件单元 · 高度：原始危机几率（对数）'),end?t('Adjusting for disruption intensity in each county brings activity odds across disasters close to one common line.','校正各县冲击强度后，危机活动几率靠近同一条线。'):t('Each of these 2,347 points is a held-out activity group, anchored to its county.','2,347 个点各自代表一个留出活动组，定位到所属县。'),'',extra,end?'':legendHTML,end?'routines/response':'routines/scaling',end?t('Next','下一步'):t('Rescale odds','重标度'));
    story.classList.add(end?'paper-odds':'county-origins');
    if(end)$('#more-contrast').onclick=e=>{hc=!hc;colors.splice(0,3,...(hc?accessible:palette));e.currentTarget.textContent=hc?t('Paper colours','原图颜色'):t('High contrast','高对比度');space.refresh()};
    function draw(c,p){
      const H=space.height,m=small(),fade=1-flight.ease(p/.56),geo=flight.world(false);
      flight.base(c,geo,false,fade);
      const stats=flight.ease((p-.60)/.36),arrival=flight.ease((p-.73)/.27);
      const stems=[];
      const metrics=fieldData.units.map(([,name,x,y])=>geo(x,y));
      if(fade){
        c.save();c.globalAlpha=fade*.68;
        metrics.forEach(([x,y])=>{flight.glow(c,x,y,m?6:12,'#59b2ff')});
        c.restore();
      }
      for(const [tier,points] of groups.entries()){
        const color=colors[tier];
        for(const pt of points){
          const {id,u,raw,res,x,y,delay}=pt;
          const [bx,by]=metrics[fieldData.link[id][0]];
          const [ux,uy]=geo(x,y,(m?Math.min(117,H*.15):H*.236)*pos(raw));
          // A short lateral offset encodes ordinary odds, not a fabricated home location.
          const ax=ux+(pos(u)-.42)*(m?18:43),ay=uy;
          if(!end)stems.push({x:bx,y:by,tx:ax,ty:ay,color,delay:(id*.61803398875)%1,point:pt});
          const stop=box.px(u),step=flight.ease((p-delay)/.43);
          const dest=box.py(flight.mix(raw,res,stats));
          const bow=Math.sin(Math.PI*step);
          const px=flight.mix(ax,stop,step)+bow*(pos(raw)-.5)*(m?57:space.width*.135);
          const py=flight.mix(ay,dest,step)-bow*(m?38:H*.107)*(.45+pos(u));
          if(fade>.005){
            c.strokeStyle=color;c.globalAlpha=fade*.073;c.lineWidth=m?.55:.85;
            c.beginPath();c.moveTo(bx,by);c.lineTo(ax,ay);c.stroke();
          }
          if(bow>.025){
            const back=Math.max(0,step-.074*bow);
            c.strokeStyle=color;c.lineWidth=1.05;c.globalAlpha=.44*bow;
            c.beginPath();c.moveTo(flight.mix(ax,stop,back)+Math.sin(Math.PI*back)*(pos(raw)-.5)*(m?57:space.width*.135),flight.mix(ay,dest,back)-Math.sin(Math.PI*back)*(m?38:H*.107)*(.45+pos(u)));c.lineTo(px,py);c.stroke();
          }
          if(fade>0){c.globalAlpha=(.21+.57*bow)*fade;flight.glow(c,px,py,m?4.4:8.2,color)}
          c.globalAlpha=flight.mix(.88,density[tier],flight.ease((p-.4)/.33));c.fillStyle=color;
          disc(c,px,py,flight.mix(m?1.28:2.18,box.side*.00755,step),hc?tier:0);
          if(p===1||p===0)space.mark(px,py,pt);
        }
      }
      c.globalAlpha=1;
      if(!end)flow.add([0,0,space.width,space.height],null,'none',impactLayer(stems,geo,m));
      if(arrival>0){c.save();c.globalAlpha=arrival;annotations(c,box,groups,colors,hc);c.restore()}
    }
    function read(pt,x,y){
      if(!pt||typeof pt==='string')return showTip(pt,x,y);
      const r=F.points[pt.id];showTip(`${pt.county} · ${F.events[r[3]].replaceAll('_',' ')}\n${names[pt.tier]} · ${pt.drop.toFixed(2)} pp\nBin ${r[5]} · Training half ${r[6]}\nOrdinary ${Math.pow(10,pt.u).toFixed(3)} · Raw ${Math.pow(10,pt.raw).toFixed(3)}\nRescaled ${Math.pow(10,pt.res).toFixed(3)}`,x,y);
    }
    flight.play({end,auto,draw,read,labels:['County map','Raw odds','Rescaling','Rescaled'],duration:4200});
  }
  return enter;
})();
