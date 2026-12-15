const distanceNames=['Lake Charles','Detroit','New Orleans','Pensacola','Chicago','Charleston','South Florida'];
function pairedWeek(mode){
  const m=small(),activity=mode==='activity',both=!activity&&mode!=='week';let svg='';
  const a=m?46:space.width*.284,b=m?space.width-26:space.width*.877;
  const yStart=m?219:Math.min(space.height*.3,282),hh=(space.height-yStart-(m?245:209))/2;
  svg+=textAt(m?18:a,yStart-20,activity?t('Rolling seven-day activity change (%)','七日滚动活动量变化 (%)'):t('Change in share above threshold (pp)','超过距离阈值的份额变化（百分点）'),m?13:16);
  L.week.forEach(({city,points,activity:roll,km},i)=>{
    const label=i?'Pensacola':'Detroit',y0=yStart+i*hh;
    const r=signed(roll.at(-1)[1])+'%';
    if(m)svg+=textAt(a,y0+6,label,15,'start',ink,'hl')+textAt(b,y0+6,t('Week 4: ','第四周：')+r,12,'end');
    else svg+=textAt(space.width*.064,y0+42,label,29,'start',ink,'hl')+textAt(space.width*.064,y0+84,t('Activity level','活动量'))+textAt(space.width*.064,y0+118,r,23,'start',ink,'num')+textAt(space.width*.064,y0+148,t('Within normal range','在正常范围内'),14);
    const vals=activity?roll:points, ticks=activity?[7,14,21,27]:[0,.5,1];
    const x=u=>a+(b-a)*(activity?(u-6)/21:u);
    const y=v=>y0+(m?hh*.18:0)+(m?hh*.7:hh*.89)*(activity?(10-v)/35:(7-v)/12);
    svg+=band(vals.map(p=>[x(p[0]),y(p[2])]),vals.map(p=>[x(p[0]),y(p[3])]),dim,.18);
    for(const k of (activity?[-20,-10,0,10]:[-4,0,4]))svg+=line(a,y(k),b,y(k),k?'#d7dadb':rule)+textAt(a-12,y(k)+4,k,m?10:13,'end');
    if(both)svg+=curve(vals.map(p=>[x(p[0]),y(p[4])]),dim,2,'5 5');
    svg+=curve(vals.map(p=>[x(p[0]),y(p[1])]),'#243142',3.1);
    const [u,z]=activity?vals.at(-1):vals.reduce((v,j)=>Math.abs(j[1])>Math.abs(v[1])?j:v);
    svg+=dot(x(u),y(z),6,'#243142');
    if(!activity)svg+=textAt(x(u)+(m?-6:13),y(z)+(i?(m?-12:34):-13),signed(z)+' pp',m?12:16,m?'end':'start',ink,'num');
    if(i)for(const k of ticks)svg+=textAt(x(k),y0+hh+12,k,m?11:14,'middle');
    svg+=verticalProbe(vals.map(p=>p[0]),{x,top:y0,bottom:y0+hh},j=>{
      const [u,v,lo,hi,full]=vals[j];return `${label} · ${activity?'D + '+u:'P'+pct(u)+' · '+km[j].toFixed(2)+' km'}&#10;${signed(v)} ${activity?'%':'pp'} · ${t('Normal','正常')} [${signed(lo)}, ${signed(hi)}]${both?'&#10;Days 0–27: '+signed(full)+' pp':''}`;
    });
  });
  svg+=textAt((a+b)/2,yStart+2*hh+43,activity?t('Rolling window end day','滚动窗口末日'):t('Baseline distance percentile, u','基线距离分位数 u'),m?13:16,'middle');
  return chart(svg);
}
function profiles(days,focus=-1,phase=0){
  const win=L.windows[days],m=small(),W=space.width,H=space.height,ctx=space.ctx;
  const order=[0,2,1,4,6,5,3],max=Math.max(...win.events.flatMap(e=>e.points.map(p=>Math.abs(p[0]))));
  const b=Math.max(-.85,Math.min(.85,space.yaw/100)),s=Math.min(1.35,Math.max(.55,1+space.pitch/80));
  ctx.save();ctx.font=m?'11px Helvetica Neue':'500 17px Avenir Next, sans-serif';
  order.forEach((id,i)=>{
    ctx.globalAlpha=focus===-1||focus===id?1:.32;
    const v=win.events[id],p=v.points;
    const x=k=>((m?W*.34:536)+(k/18)*(m?W*.53:687)-(m?W*.012:37)*(1+b)*i+(m?0:110)*b)*(1-phase)+phase*((m?49:200)+(m?W-72:820)*k/18);
    const y=k=>(m?H*.435:417)+i*(m?H*.047:41)*s-(m?25:85)*(k/18)*(1-b);
    const py=(k,f)=>{
      const aligned=Math.sign(v.A)*f/v.rms;
      return (y(k)-(m?100:166)*f/max)*(1-phase)+phase*((m?235:264)+(m?H-557:391)*(1-aligned/(days===14?2.5:2))/2);
    };
    ctx.textAlign='right';ctx.fillStyle='#c1c9d4';ctx.fillText(distanceNames[id],x(0)-11,y(0)+5);ctx.restore();
    ctx.save();ctx.globalAlpha*=1-phase;ctx.strokeStyle='#566274';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x(0),y(0));ctx.lineTo(x(18),y(18));ctx.stroke();
    p.forEach(([value],j)=>{
      if(j){const last=p[j-1][0],c=last+value>0?'#429af5':'#f65080';
        ctx.beginPath();ctx.moveTo(x(j-1),py(j-1,last));ctx.lineTo(x(j),py(j,value));ctx.lineWidth=2;ctx.strokeStyle=c;ctx.stroke();
        if(phase<.3){ctx.lineTo(x(j),y(j));ctx.lineTo(x(j-1),y(j-1));ctx.save();ctx.globalAlpha*=1-phase/.3;ctx.fillStyle=c+'35';ctx.fill();ctx.restore()}
      }
      ctx.beginPath();ctx.arc(x(j),py(j,value),m?2:3,0,7);ctx.fillStyle=value>0?'#429af5':'#f65080';ctx.fill();
      space.mark((x(j)*ctx.getTransform().a+ctx.getTransform().e)*W/ctx.canvas.width,(py(j,value)*ctx.getTransform().d+ctx.getTransform().f)*H/ctx.canvas.height,`${distanceNames[id]} · P${5*(j+1)}\n${signed(value)} pp`);
    });
    if(i===6&&phase===0){ctx.textAlign='center';ctx.fillStyle='#c1c9d4';ctx.font=m?'11px Menlo':'13px Menlo';for(const j of [0,4,9,14,18])ctx.fillText((j+1)*5,x(j),y(j)+(m?37:65))}
  });ctx.restore();
}
function compareModels(mode){
  const v=L.models,m=small();
  const {x,y,svg}=axes([.04,.96],[-.15,1.91],[.2,.4,.6,.8],[0,.25,.5,.75,1,1.25,1.5,1.75],t('Baseline distance percentile, u','基线距离分位数 u'),t('Unit-RMS dominant pattern','单位均方根主导形状'),{y:z=>z.toFixed(2)},m?null:[space.width*.15,space.height*.28,space.width*.85,space.height-224]);
  const ids=['observed','opportunity','gravity','radiation','distance'];
  const cols=[1,3,4,5,2],colors=['#20262D','#C78322','#426B9D','#53897D','#92989C'];
  const styles=['','','12 6','17 5 3 5','3 6'];
  const names=['Observed dominant pattern','Opportunity–distance','Gravity','Extended radiation','Distance-only'];
  const paths=cols.map((j,k)=>`<g opacity="${k<2||!ids.includes(mode)||ids[k]===mode?1:.16}">${curve(v.map(row=>[x(row[0]),y(row[j])]),colors[k],k===0?4.3:k===1?3.6:3,styles[k])}</g>`).join('');
  const probes=verticalProbe(v.map(p=>p[0]),{x,top:y(1.9),bottom:y(-.15)},k=>`P${pct(v[k][0])}&#10;${cols.map((j,n)=>names[n]+' '+v[k][j].toFixed(3)).join('&#10;')}`);
  return [chart(svg+paths+probes),redistribution.key(names,colors,styles)];
}
function contexts(kind){
  const m=small(),measure=['groups','slope','income'].includes(kind)?kind:'deviation';
  const specs={
    income:[[-3.2,6],[-3,0,3,6],'Mean visited socioeconomic context','Change (%)',['Baseline','Post-event'],['#8199B6','#BA8A98']],
    slope:[[-.16,.08],[-.15,-.1,-.05,0,.05],'Residential–visited slope','Difference-in-differences in β',['Slope'],['#BA8A98']],
    groups:[[-13,14],[-10,0,10],'Residential income terciles',m?'Contrast (log points)':'Difference-in-differences (log points)',['Low','Middle','High'],['#8DA9A5','#C4B58F','#C59F8D']],
    deviation:[[-.08,.08],[-.06,-.03,0,.03,.06],m?'Mean absolute deviation':'Mean absolute deviation from the residential mean',m?'Residential s.d.':'Residential standard deviations',['Deviation'],['#BA8A98']]
  };
  const [range,ticks,title,units,series,colors]=specs[measure],top=m?216:space.height*.29,bottom=space.height-(m?233:229);
  const a=axes(range,[0,1],ticks,[],units,title,{},[m?106:space.width*.235,top,m?space.width-30:space.width*.86,bottom]);
  let svg=a.svg+line(a.x(0),top,a.x(0),bottom,'#aab3ba',1.5);
  L.events.forEach((e,i)=>{
    const rows=measure==='groups'?e.groups.slice(0,3):measure==='income'?e.income:[e.context[measure==='slope'?1:0]];
    const y0=top+(i+.5)*(bottom-top)/7;
    svg+=textAt(a.left-13,y0+5,i===6?'Miami':e.name,m?11:18,'end',ink);
    rows.forEach(([v,lo,hi],j)=>{
      const y=y0+(j-(rows.length-1)/2)*(m?8:13),x=a.x(v),h=m?5:9,bar=measure==='groups';
      if(bar)svg+=`<rect x="${Math.min(a.x(0),x)}" y="${y-h/2}" width="${Math.abs(x-a.x(0))}" height="${h}" fill="${colors[j]}"/>`;
      svg+=line(a.x(lo),y,a.x(hi),y,bar?'#677079':colors[j],bar?1.3:2);
      if(bar)svg+=line(a.x(lo),y-3,a.x(lo),y+3,muted)+line(a.x(hi),y-3,a.x(hi),y+3,muted);
      else if(measure==='income'&&!j)svg+=`<rect x="${x-4}" y="${y-4}" width="8" height="8" stroke="${colors[j]}" stroke-width="2" fill="white"/>`;
      else svg+=dot(x,y,m?4:6,colors[j]);
    });
    const digits=measure==='income'||measure==='groups'?2:4;
    svg+=hit((a.left+a.right)/2,y0,`${e.name} · 95% CI&#10;${rows.map(([v,lo,hi],j)=>series[j]+' '+signed(v,digits)+' ['+signed(lo,digits)+', '+signed(hi,digits)+']').join('&#10;')}`,a.right-a.left,(bottom-top)/7);
  });
  return [chart(svg),series.map((name,j)=>symbol(name,colors[j],measure==='groups'?'swatch band':measure==='income'&&!j?'dot square':'dot')).join('')+'<span>95% cluster intervals</span>'];
}
function distanceScene(route,prev){
  const q=query(),mode=q.get('view'),days=q.get('window')==='14'?14:28;
  const go=path=>'distances/'+path;
  if(route==='cities'){
    const single=small(),p=q.get('city')==='pensacola';
    const labels=['Detroit','Pensacola'].map((n,i)=>`<div class="cityname" style="left:${single?50:i?75:25}%"><div class="name">${n}</div><p class="sub">${L.events[i?3:1].event}</p></div>`);
    beat(1,1,t('Two cities after disaster','灾后的两座城市'),t('Change in trip share　 /　 Days 0–27 vs baseline','出行份额变化 · 第 0–27 日相对基线'),t('After the flood, longer connections gained share in Detroit, while many lost share in Pensacola after Hurricane Sally.','底特律洪灾后，较长连接的份额上升；彭萨科拉在飓风后有许多较长连接的份额下降。'),single?choose('city',[['detroit','Detroit'],['pensacola','Pensacola']],p?'pensacola':'detroit','City'):'<a href="#/distances/explore?city=Pensacola">Trace Hurricane Sally ↗</a>',single?labels[+p]:labels.join(''),keyPair(t('Higher share','份额上升'),t('Lower share','份额下降'))+t('Grid pairs, not routes','网格对，非路线'),go('week'));
    let progress=prev==='distances/open'&&!single?0:1;
    space.mount(()=>{if(single)space.network(p?'pensacola':'detroit','single');else{space.network('detroit','dual',0,progress);space.network('pensacola','dual',1,progress)}},arcHandlers);
    if(!progress)tween(900,f=>{progress=f;space.refresh()});return;
  }
  if(route==='profiles'||route==='pattern')return redistribution.show(route==='pattern',route==='pattern'&&prev==='distances/profiles',days,mode);
  if(route==='bridge')return regions.draw();
  paperMode();
  if(route==='week')beat(1,2,t('A normal week?','这是正常的一周吗？'),t('Days 21–27　 /　 Compared with ordinary seven-day windows','第 21–27 日与平常七日窗口对比'),t('Activity was within its usual range in both cities, yet trips shifted towards longer distances in Detroit and shorter ones in Pensacola.','活动量都在正常范围，但底特律的出行偏向长途，彭萨科拉则偏向短途。'),choose('view',[['both','Both windows'],['week','Days 21–27'],['activity','Activity timeline']],mode,'Window'),pairedWeek(mode),symbol(mode==='activity'?'Rolling response':'Days 21–27','#243142','swatch')+(!mode||mode==='both'?symbol('Days 0–27','#8B9AAA','swatch dashed'):'')+symbol(t('Normal range','正常范围'),'#d7dadc','swatch band'),go('profiles'));
  if(route==='models'){
    const [graph,keys]=compareModels(mode);
    beat(1,4,t('Why the peak shifts','峰值为何偏移'),t('Days 0–27　 /　 Observed and modelled patterns','第 0–27 日 · 观测与模型形状'),t('Combining workplace geography with a distance shift matched the observed pattern more closely than a distance shift alone.','将职住地理与距离变化结合，比只考虑距离变化更贴近观测形状。'),choose('view',[['all','All models'],['distance','Distance only'],['gravity','Gravity'],['radiation','Extended radiation']],mode,'Compare models'),graph,keys,go('contexts'));
  }
  if(route==='contexts'){
    const [panel,keys]=contexts(mode);
    const sentence=mode==='income'?t('Visited neighbourhood incomes fell in both Detroit and Pensacola, despite opposite shifts in trip distances.','底特律与彭萨科拉出行距离变化相反，到访社区的收入环境却都下降。'):mode==='groups'?t('Income groups in New Orleans shifted in different directions, even as the panel mean changed little.','新奥尔良面板均值变化很小，不同居住收入组却向不同方向移动。'):mode==='slope'?t('The relationship between residential and visited incomes flattened in Detroit and New Orleans.','底特律和新奥尔良的居住收入与到访收入的关系都变得平缓。'):t('Visited neighbourhood incomes moved closer to the panel’s residential mean in New Orleans but farther away in Detroit.','到访社区的收入环境在新奥尔良更接近面板居民的居住均值，在底特律则更远。');
    beat(1,5,t('Which neighbourhoods changed?','到访的社区如何变化？'),mode==='income'?'Fixed resident panels　 /　 Two successive changes':t('Fixed resident panels　 /　 Change beyond the prior baseline trend','固定居民面板 · 扣除之前的基线变化'),sentence,choose('view',[['deviation','Deviation'],['income','Fig. 7A · Mean'],['slope','Fig. 7B · Slope'],['groups','Fig. 7C · Terciles']],mode,'Panel measure'),panel,keys,go('bridge'),t('Continue','继续'));
  }
}
