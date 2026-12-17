// LQD: one observation = an event × a baseline cutpoint. Never substitute an OD edge.
const redistribution=(()=>{
  const colors=['#C96C45','#4F7F9A','#7B6DAA','#25877D','#B08B28','#4A6572','#86704F'];
  const dashes=['','','','','9 5','12 5 2 5','8 5'];
  const labels=['Laura / Lake Charles','Detroit flood','Ida / New Orleans','Sally / Pensacola','Chicago flood','Ian / Charleston','South Florida flood / Miami'];
  const abbreviations=['Lake Charles','Detroit','New Orleans','Pensacola','Chicago','Charleston','South Florida'];
  const diagramInk='#20262d';
  const {mix,ease}=flight;
  const key=(names,cols,lines)=>names.map((name,j)=>`<span><svg width="31" height="10">${line(0,5,31,5,cols[j],cols[j]===diagramInk?3.6:2.5,lines[j])}</svg>${name}</span>`).join('');
  function axis(days,residual){
    const m=small(),w=space.width,h=space.height;
    const limit=residual?Math.ceil(Math.max(...L.windows[days].events.flatMap(e=>e.points.map(row=>Math.abs(row[0]-row[2]))))):days===14?2.52:2.06;
    const l=m?44:w*.115,r=m?w-18:w*.885,top=m?294:Math.min(h*.365,340),b=h-(m?241:253);
    const x=u=>l+(r-l)*(u-.045)/.91,y=v=>(b+top)/2-v*(b-top)/(2*limit);
    let svg=line(l,top,l,b,'#77818A')+line(l,b,r,b,'#77818A')+line(l,y(0),r,y(0),'#A7B1B7');
    for(const v of [.2,.4,.6,.8])svg+=line(x(v),b,x(v),b+5)+textAt(x(v),b+21,v,m?11:15,'middle');
    const step=residual?Math.max(1,Math.floor(limit/2)):1;
    for(let v=-2*step;v<=2*step;v+=step)if(Math.abs(v)<=limit)svg+=line(l-5,y(v),l,y(v))+textAt(l-11,y(v)+4,v,m?11:15,'end');
    const units=residual?'Rank-one residuals (pp)':'Sign-oriented, unit-RMS redistribution curves';
    svg+=textAt((l+r)/2,b+(m?44:55),'Baseline distance percentile, u',m?13:19,'middle',diagramInk,'hl');
    if(m)svg+=textAt(l,top-12,units,11);else svg+=`<g transform="translate(${l-66} ${(top+b)/2}) rotate(-90)">${textAt(0,-9,residual?'Rank-one residuals':'Sign-oriented, unit-RMS',18,'middle',diagramInk,'hl')}${textAt(0,14,residual?'(pp)':'redistribution curves',18,'middle',diagramInk,'hl')}</g>`;
    return {x,y,svg,top,bottom:b};
  }
  function chartLayer(days,residual,omitted){
    const win=L.windows[days],a=axis(days,residual),u=win.phi.map((_,i)=>(i+1)/20);
    const vec=win.events.map(d=>d.points.map(([raw,,fit])=>residual?raw-fit:Math.sign(d.A)*raw/d.rms));
    const main=omitted<0?win.phi:win.events[omitted].points.map(p=>p[1]);
    let svg=a.svg;
    vec.forEach((v,i)=>{svg+=curve(v.map((z,k)=>[a.x(u[k]),a.y(z)]),colors[i],omitted===i?4:2.45,dashes[i])});
    if(!residual)svg+=curve(main.map((z,k)=>[a.x(u[k]),a.y(z)]),diagramInk,4.4);
    svg+=verticalProbe(u,a,k=>`P${Math.round(u[k]*100)} · ${days} days&#10;${vec.map((z,i)=>abbreviations[i]+'  '+signed(z[k])).join('&#10;')}`);
    const summary=omitted<0?`${(win.share*100).toFixed(1)}% explained share　 /　 ${win.mean.toFixed(3)} mean LOEO similarity`:`${abbreviations[omitted]}　 /　 ${win.events[omitted].sim.toFixed(3)} held-out similarity　 /　 ${signed(win.events[omitted].A)} pp`;
    const heading=key(small()?abbreviations:labels,colors,dashes)+(residual?'':key([omitted<0?(small()?'Dominant pattern':'Dominant redistribution pattern'):'Leave-one-out pattern'],[diagramInk],['']));
    return chart(svg)+`<div class="event-keys">${heading}</div><div class="pattern-meta">${summary}</div>`;
  }
  function points(c,p,days){
    if(p===1)return;
    const m=small(),W=space.width,H=space.height,win=L.windows[days],a=axis(days,false),geo=flight.world(true);
    const open=ease(p/.47),align=ease((p-.5)/.30),fade=1-ease(p/.38);
    const stack=ease(p/.24)*(1-ease((p-.30)/.21));
    const detail=1-ease((p-.34)/.16),dailyLight=ease(p/.095)*detail;
    const mScale=m?H*.061:H*.115;
    const depth=m?W*.087:W*.063;
    const bright=['#FF8457','#6FC9FA','#B89AFF','#36E2BD','#FFCE57','#8CBFDD','#DDB98C'];
    const slots=[[-431,78], [292,-153],[-103,178],[119,137],[-289,-162],[384,9],[455,157]];
    const scale=(m?61:H*.143)/Math.max(...win.events.flatMap(e=>e.points.map(v=>Math.abs(v[0]))));
    flight.base(c,geo,true,fade,p<.59);
    if(p<.59)flight.regions(c,geo,fade*(1-ease((p-.34)/.2)),flow.time/1000,!p&&flow.running);
    [0,2,1,4,6,5,3].forEach((id,row)=>{
      const e=win.events[id],col=p<.59?bright[id]:colors[id],origin=geo(...footprint.sites[id]);
      const startAngle=(id-3)*.053;
      const position=(j,pp)=>{
        const u=(j+1)/20,d=(j-9)*(m?2.9:7.3);
        const sx=origin[0]+d,sy=origin[1]+d*startAngle-pp*scale;
        // The miniature local percentile axes stay tied to the same city origin.
        const x=m?W*.33+j*W*.53/18-row*W*.014:W*(.372+j*.477/18-.0257*row);
        const y=(m?H*.438:H*.443)+(m?H*.046:H*.0467)*row-(m?28:H*.089)*j/18-pp*scale;
        const amount=ease((p-.49-.011*row)/.237);
        return [mix(mix(sx,x,open),a.x(u),amount),mix(mix(sy,y,open),a.y(Math.sign(e.A)*pp/e.rms),amount)];
      };
      c.save();c.globalAlpha=1-ease((p-.935)/.065);
      if(fade&&p<.185){
        const slot=m?[[.2,.618],[.8,.305],[.38,.74],[.76,.654],[.18,.31],[.85,.47],[.77,.755]][id]:null;
        const lx=m?slot[0]*W:W*(.5+slots[id][0]/1440),ly=m?slot[1]*H:H*(.56+slots[id][1]/900);
        c.save();c.globalAlpha=fade*(1-ease(p/.185));flight.glow(c,...origin,m?13:22,col);
        c.strokeStyle='#a0b6cd';c.lineWidth=.85;c.beginPath();c.moveTo(...origin);c.lineTo(lx,ly-4);c.stroke();
        c.font=m?'bold 11px Arial':'600 17px Avenir Next, Arial';c.textAlign=lx>W/2?'left':'right';c.fillStyle='white';c.shadowColor='#050a11';c.shadowBlur=6;
        if(m)c.textAlign='center';c.fillText(abbreviations[id],lx+(m?0:lx>W/2?7:-7),ly);c.restore();
      }
      const linePoints=e.points.map(([v],j)=>position(j,v));
      if(!p&&flow.running){
        const elapsed=flow.time;
        const breath=0.5+0.5*Math.sin(elapsed*0.002+id*1.1);
        flight.glow(c,...origin,(m?16:26)+5*breath,col);
        const pos=((elapsed*0.00045+id*0.143)%1)*18;
        const k=Math.floor(pos),frac=pos-k;
        const pX=mix(linePoints[k][0],linePoints[k+1][0],frac);
        const pY=mix(linePoints[k][1],linePoints[k+1][1],frac);
        flight.glow(c,pX,pY,m?7:12,col);
        for(let dropIdx=0;dropIdx<19;dropIdx++){
          const dPhase=(elapsed*0.00055+id*0.23+dropIdx*0.071)%1;
          const bPt=position(dropIdx,0),tPt=linePoints[dropIdx];
          c.save();c.globalAlpha*=Math.sin(Math.PI*dPhase);
          flight.glow(c,mix(bPt[0],tPt[0],dPhase),mix(bPt[1],tPt[1],dPhase),m?3.2:5.4,col);c.restore();
        }
      }
      if(dailyLight>0){
        // Each ribbon is one observed event-day, never a copy of the window mean.
        // Day controls depth; coordinates interpolate to that event's own mean.
        for(let day=days-1;day>=0;day--){
          const z=day/(days-1)-.5;
          const daily=dailyProfiles[id][day],coords=[];
          const alpha=ease((p-.01-.077*day/days)/.12);
          for(let k=0;k<19;k++){
            const [x,y]=linePoints[k];
            const dayX=W*(m?.265:.231)+k*W*(m?.61:.62)/18+z*depth-row*W*.009;
            const dayY=H*(.399+row*.057)-k*H*.006-z*H*.085-daily[k]*mScale/35;
            coords.push([mix(x,dayX,stack),mix(y,dayY,stack)]);
          }
          c.save();c.globalAlpha=dailyLight*alpha*(m?.32:.53);
          flight.trace(c,coords,alpha,col,m?.65:1.05);
          // The tiny samples are at the 19 observed thresholds, not spatial fixes.
          // Sweep the sampled cutpoints in order. The stagger follows the day order within each event.
          const head=ease((p-.085-.087*day/days-.008*row)/.177)*18;
          if(head>0&&head<18){
            const pos=Math.floor(head),f=head-pos;
            c.globalAlpha=dailyLight*.77;
            flight.glow(c,mix(coords[pos][0],coords[pos+1][0],f),mix(coords[pos][1],coords[pos+1][1],f),m?4:9,col);
          }
          c.fillStyle=col;c.globalAlpha=dailyLight*alpha*.82;
          const size=m?1.2:1.9;
          for(let j=0;j<19*alpha;j++)c.fillRect(coords[j][0]-.5,coords[j][1]-.5,size,size);
          c.restore();
        }
      }
      if(stack>.72){
        c.save();c.globalAlpha=ease((stack-.72)/.28);c.fillStyle=col;
        c.textAlign='right';c.font=m?'10px Arial':'600 16px Avenir Next, Arial';
        c.fillText(abbreviations[id],W*((m?.208:.18)-row*.009)-8,H*(.399+row*.057)+3);c.restore();
      }
      const meanVisible=1-ease(p/.17)+ease((p-.34)/.16);
      c.save();c.globalAlpha*=meanVisible;
      c.save();c.globalAlpha*=1-align;
      linePoints.forEach((pt,j)=>{
        c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(...position(j,0));c.lineTo(...pt);c.stroke();
      });c.restore();
      flight.trace(c,linePoints,1,col,m?1.45:2.45,align>.7&&dashes[id]?dashes[id].split(' ').map(Number):[]);
      linePoints.forEach(([x,y],j)=>{
        if(p<.60)flight.glow(c,x,y,m?6:10,col);
        if(p<.8){c.fillStyle=p<.56?'white':col;c.beginPath();c.arc(x,y,m?1.5:2.5,0,Math.PI*2);c.fill()}
        if(!p)space.mark(x,y,`${abbreviations[id]} · P${5*(j+1)}\n${signed(e.points[j][0])} pp`);
      });c.restore();
      if(open>.5&&align<1&&p>.32){
        c.save();c.globalAlpha=(1-align)*(2*open-1)*ease((p-.32)/.11);c.textAlign='right';c.font=m?'11px Arial':'16px Arial';c.fillStyle=p<.51?'#e3f0f7':'#263746';c.fillText(abbreviations[id],linePoints[0][0]-10,linePoints[0][1]+4);c.restore();
      }c.restore();
    });
    if(!p&&!stage.classList.contains('in-flight')){
      flow.add([0,0,W,H],null,'none',(pen,elapsed)=>{if(flow.running)space.refresh()});
    }
    if(p>.76){
      // The final line is the uncentred first singular vector, not the pointwise mean.
      const amount=ease((p-.76)/.216),mode=win.phi.map((v,j)=>[a.x((j+1)/20),a.y(v)]);
      c.save();c.globalAlpha=1-ease((p-.935)/.065);
      for(let j=0;j<19;j++){
        const phase=ease((amount*22-j)/3);
        if(!phase||phase===1)continue;
        for(let i=0;i<7;i++){
          const ev=win.events[i];const value=ev.points[j][0]*Math.sign(ev.A)/ev.rms;
          const cy=mix(a.y(value),mode[j][1],phase);
          flight.glow(c,mode[j][0],cy,6,colors[i]);
        }
      }
      flight.trace(c,mode,amount,diagramInk,4.4);c.restore();
    }
  }
  function show(end,auto,days,mode){
    const omit=query().get('omit'),i=omit!==null&&/^[0-6]$/.test(omit)?+omit:-1;
    const residual=mode==='residual';
    const win=L.windows[days],read=(txt,x,y)=>showTip(txt,x,y);
    if(!end){
      beat(1,3,t('Seven disasters, seven profiles','七场灾害，七条剖面'),`Days 0–${days-1} · Height: change above threshold (pp)`,t('Each city carries its own distance profile, measured at the same 19 baseline percentiles.','每个城市的剖面，均来自相同的 19 个基线距离分位切点。'),'', '',t('One point per cutpoint　 /　 Locations mark metropolitan areas','每个点代表一个分位切点 · 位置标示都会区'),'distances/pattern?window='+days,t('Align shapes','对齐形状'));
    }else{
      paperMode();story.classList.add('paper-pattern');
      const controls=choose('window',[[28,'28 days'],[14,'14 days']],days,'Window')+choose('omit',[['all','All events'],...abbreviations.map((n,k)=>[k,'Omit '+n])],i,'Leave one out')+btn(residual?'Aligned':'Residuals','resid');
      const extra=chartLayer(days,residual,i)+(!residual&&i<0?flight.controls():'');
      beat(1,3,t('A shared shape','共同的形状'),`Days 0–${days-1}　/　${residual?'Rank-one residuals':'Equal magnitude and common orientation'}`,t(`After accounting for size and direction, one pattern captured ${(win.share*100).toFixed(1)}% of the squared signal across seven disasters.`,`对齐方向和大小后，主导形状捕捉到七场灾害缩放曲线平方和的 ${(win.share*100).toFixed(1)}%。`),controls,extra,'','distances/models');
      if(i>=0||residual)return;
    }
    flight.play({end,auto,draw:(c,p)=>points(c,p,days),read,labels:p=>p<.08?'Map':p<.38?`${days*7} daily curves`:p<.53?'7 event means':p<.76?'Aligning':p<1?'First mode':'Aligned',duration:6400,lightStart:.48,lightEnd:.7});
  }
  return {show,key};
})();
