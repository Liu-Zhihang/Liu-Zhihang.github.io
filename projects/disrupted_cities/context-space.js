// One beam per published estimate. Both ends use the original cluster interval,
// not a spread inferred from the size of the point or from other cities.
const contextSpace=(()=>{
  const specs={
    income:[[-3.2,6],[-3,0,3,6],'Mean visited socioeconomic context','Change (%)',['Baseline','Post-event'],['#8199B6','#BA8A98']],
    slope:[[-.16,.08],[-.15,-.1,-.05,0,.05],'Residential–visited slope','Difference-in-differences in β',['Slope'],['#BA8A98']],
    groups:[[-13,14],[-10,0,10],'Residential income terciles','Difference-in-differences (log points)',['Low','Middle','High'],['#8DA9A5','#C4B58F','#C59F8D']],
    deviation:[[-.08,.08],[-.06,-.03,0,.03,.06],'Mean absolute deviation from the residential mean','Residential standard deviations',['Deviation'],['#BA8A98']]
  };
  const {mix,ease,glow}=flight;
  function model(view){
    const kind=Object.hasOwn(specs,view)?view:'deviation';
    const [range,ticks,title,units,series,colors]=specs[kind];
    const places=L.events.map((e,i)=>{
      const rows=kind==='groups'?e.groups.slice(0,3):kind==='income'?e.income:[e.context[kind==='slope'?1:0]];
      const digits=kind==='income'||kind==='groups'?2:4;
      const name=i===6?'Miami':e.name;
      const label=i===6?`${name} · ${e.name}`:name;
      const tip=`${label} · 95% CI\n`+rows.map(([v,l,h],j)=>`${series[j]} ${signed(v,digits)} [${signed(l,digits)}, ${signed(h,digits)}]`).join('\n');
      return {name,tip,rows};
    });
    return {kind,range,ticks,title,units,series,colors,places};
  }
  const cityColors=['#C96C45','#4F7F9A','#7B6DAA','#25877D','#B08B28','#3B5967','#86704F'];
  function label(c,x,y,value,size,align='center',dark=false,bold=false,colorCue=null){
    c.save();c.font=`${bold?'600':'500'} ${size}px "Avenir Next",sans-serif`;
    c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=4;
    c.strokeStyle=dark?'#07090db0':'#f3f3f0e0';c.strokeText(value,x,y);
    c.fillStyle=colorCue?colorCue:(dark?'#f8fafc':'#223340');c.fillText(value,x,y);c.restore();
  }
  function line3(c,a,b,color,width=1){
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function pearl(c,x,y,r,color,square){
    c.save();const g=c.createRadialGradient(x-r*.35,y-r*.42,.1,x,y,r*1.17);
    g.addColorStop(0,'#ffffff');g.addColorStop(.29,color);g.addColorStop(1,'#344054');
    c.fillStyle=g;c.lineWidth=1.15;c.strokeStyle='#ffffff';c.shadowBlur=r*1.3;c.shadowColor=color;
    c.beginPath();if(square)c.rect(x-r*.83,y-r*.83,r*1.66,r*1.66);else c.arc(x,y,r,0,2*Math.PI);c.fill();c.stroke();c.restore();
  }
  function render(data,c,p){
    const {kind,range,ticks,title,units,places,colors}=data;
    const w=space.width,h=space.height,m=small();
    const left=m?Math.min(112,w*.276):w*.214,right=m?w-24:w*.865;
    const north=m?Math.min(238,h*.32):h*.306,south=h-(m?232:212);
    const step=(south-north)/7,mid=(north+south)/2;
    const settle=ease((p-.48)/.47),emerge=ease((p-.12)/.33),mapAlpha=1-ease((p-.12)/.37);
    const geo=flight.world(true),dark=p<.633;
    const yaw=.54*Math.sin(p*Math.PI)+.095+Math.max(-.18,Math.min(.18,space.yaw*.003));
    const tilt=.67+Math.min(.21,Math.max(-.18,space.pitch*.005));
    const unit=(right-left)/(range[1]-range[0]);
    const axisX=v=>left+(v-range[0])*unit;
    const center=(left+right)/2;
    // Orthographic projection. At rest each rail uses the same linear x scale;
    // only depth shifts its origin. A zero spine and ticks are projected with it.
    function project(u,depth,z=0){
      const x=axisX(u)-center,d=depth/Math.sin(.67);
      const sy=Math.sin(yaw),cy=Math.cos(yaw);
      return [center+x*cy+d*sy,mid+Math.sin(tilt)*(d*cy-x*sy*.27)-Math.cos(tilt)*z];
    }
    const gap=places[0].rows.length,dy=Math.min(step/(gap+.85),m?12:21);
    const depthFor=(i,j)=>(i-3)*step+(j-(gap-1)*.5)*dy;
    flight.base(c,geo,true,mapAlpha);
    c.save();c.globalAlpha=emerge;
    for(let k=0;k<7;k++){
      const depth=(k-3)*step;
      const poly=[project(range[0],depth-step*.44),project(range[1],depth-step*.44),project(range[1],depth+step*.44),project(range[0],depth+step*.44)];
      c.beginPath();poly.forEach(pt=>c.lineTo(...pt));c.closePath();
      c.fillStyle=dark?'rgba(94,155,212,.09)':'rgba(255,255,255,.43)';c.fill();
      line3(c,poly[3],poly[2],dark?'#5590ac59':'#66788441');
    }
    line3(c,project(0,-3.55*step),project(0,3.72*step),dark?'#b1e5ff':'#627381',1.4);
    for(const tick of ticks){
      const end=project(tick,step*3.72);
      line3(c,project(tick,-3.53*step),end,dark?'#9aacbc39':'#64798536');
      if(p>.90)label(c,end[0],end[1]+16,String(tick).replace('-','−'),m?10:14,'center',dark);
    }
    c.restore();
    const offsets=[[-.26,.095],[.19,-.17],[-.076,.19],[.095,.13],[-.193,-.18],[.26,.006],[.26,.20]];
    places.forEach(({name,tip,rows},i)=>{
      const depth=(i-3)*step,start=geo(...footprint.sites[i]);
      const home=[w*(.5+offsets[i][0]),h*(.535+offsets[i][1])];
      const end=project(range[0],depth);
      const align=ease((p-.07-i*.032)/.52);
      const lx=mix(home[0],end[0]-(m?7:18),align),ly=mix(home[1],end[1],align);
      if(mapAlpha>.05){
        c.save();c.globalAlpha=mapAlpha;glow(c,...start,16,'#429af5');line3(c,start,home,'#b7d2e594');c.restore();
      }
      c.save();c.globalAlpha=1-ease((p-.18)/.14)+ease((p-.62)/.19);
      label(c,lx,ly,name,m?Math.min(12,w/33):Math.min(20,w*.0145),align>.45?'right':'center',dark,true,kind==='deviation'?cityColors[i]:null);c.restore();
      rows.forEach(([value,lo,hi],j)=>{
        const color=(kind==='deviation')?cityColors[i]:colors[j],depth=depthFor(i,j),offset=j-(rows.length-1)*.5;
        const t=ease((p-.07-i*.032-j*.025)/.62),wave=Math.sin(t*Math.PI);
        // Rotate each confidence interval from the vertical local axis to the measured x axis.
        function position(v){
          const [a,b]=geo(...footprint.sites[i],(m?61:118)*v/(range[1]-range[0]));
          const q=project(v,depth,Math.sin(t*Math.PI)*(m?65:122));
          return [mix(a+offset*(m?7:15),q[0],t)+wave*(i-3)*w*.028,mix(b,q[1],t)];
        }
        const l=position(lo),r=position(hi),dot=position(value);
        if(p>.09&&p<.74){
          // Light filaments follow the three summary values from each city, not individual trajectories.
          c.save();c.globalAlpha=.32*wave;
          for(const v of [lo,value,hi]){
            const [x,y]=position(v);const lag=geo(...footprint.sites[i],(m?61:118)*v/(range[1]-range[0]));
            c.beginPath();c.moveTo(...lag);c.quadraticCurveTo((lag[0]+x)/2,Math.min(lag[1],y)-wave*h*.14,x,y);
            c.strokeStyle=color;c.lineWidth=1.25;c.stroke();
          }
          c.restore();
        }
        const thick=Math.min(m?4.5:8,step/(gap+1)*.53);
        if(settle>.12){
          c.save();c.globalAlpha=settle*.34;
          line3(c,[l[0],l[1]+thick],[r[0],r[1]+thick],'#364455',thick*.65);c.restore();
        }
        const angle=Math.atan2(r[1]-l[1],r[0]-l[0]),nx=-Math.sin(angle),ny=Math.cos(angle);
        c.save();c.lineCap='round';
        const grad=c.createLinearGradient(l[0]-nx*thick/2,l[1]-ny*thick/2,l[0]+nx*thick/2,l[1]+ny*thick/2);
        grad.addColorStop(0,'#ffffff');grad.addColorStop(.28,color);grad.addColorStop(1,'#40576a');
        line3(c,l,r,grad,thick);
        for(const [x,y] of [l,r])line3(c,[x-nx*thick*.74,y-ny*thick*.74],[x+nx*thick*.74,y+ny*thick*.74],dark?'#fafcff':'#3a4c5c',m?1.1:1.55);
        if(p<.92){
          c.globalAlpha=1-ease((p-.63)/.29);c.fillStyle=dark?'#fff':color;
          for(let k=0;k<100;k++){
            const u=k/99,theta=6.283*(u*3-p*1.8+j*.2),radius=(m?8:23)*wave*Math.sin(u*Math.PI);
            const x=mix(l[0],r[0],u)+nx*Math.cos(theta)*radius,y=mix(l[1],r[1],u)+ny*Math.cos(theta)*radius;
            c.fillRect(x,y,1.4,1.4);if(k%8===0)glow(c,x,y,m?3:6,color);
          }
        }c.restore();
        pearl(c,...dot,thick*1.19,color,kind==='income'&&!j);
        if(p===1){
          for(let x=left;x<=right;x+=9){
            const u=(x-left)/(right-left);space.mark(...project(mix(range[0],range[1],u),depth),tip);
          }
          space.mark(...dot,tip);space.mark(lx-8,ly,tip);
        }
      });
    });
    if(p>.7){
      c.save();c.globalAlpha=ease((p-.7)/.25);
      label(c,w/2,south+48,m&&kind==='groups'?'Contrast (log points)':units,m?12:16);
      label(c,w/2,north-(m?30:39),m&&kind==='deviation'?'Mean absolute deviation':title,m?12:16,'center',false,true);
      c.restore();
    }
  }
  function start(view,auto){
    const data=model(view);
    story.classList.add('context-scene');story.insertAdjacentHTML('beforeend',flight.controls());
    const read=(msg,x,y)=>showTip(msg,x,y);
    flight.play({end:true,auto,duration:3950,lightStart:.48,lightEnd:.79,
      labels:['Map','Seven cities','95% intervals','95% intervals'],read,draw:(c,p)=>render(data,c,p)});
  }
  return {model,start};
})();
