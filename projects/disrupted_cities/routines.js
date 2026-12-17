const twins=['48201412600','48201533600'];
const traitNames=['Median household income','Working from home','Residents aged 65+','Population density','Service, trades and production','Households without a vehicle'];
function connector(pt,x,y){
  if(!pt)return;const c=space.ctx;c.save();c.strokeStyle='#e2e9f5';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(pt[0],y);c.lineTo(...pt);c.stroke();c.beginPath();c.arc(...pt,5,0,7);c.fillStyle='#07090d';c.fill();c.stroke();c.restore();
}
function pairScene(){
  const actual=query().get('view')==='observed';
  let labels=twins.map((id,i)=>{
    const v=maps.harris.features.find(f=>f[0]===id)[1];
    return `<div class="pair ${i?'pair-b':'pair-a'}"><div class="mono"><b>${'AB'[i]}</b>${id}</div><p>${t('Daily average','日均值')}　${v[2].toFixed(1)}%</p><p class="sub">${actual?t('Observed decline','实测绝对降幅')+'　'+v[4].toFixed(2)+' pp':t('Resident spread','居民方差')+'　'+v[3].toFixed(3)}</p></div>`;
  }).join('');
  beat(2,2,t('Similar averages','相似的均值'),t('Predictions from residents’ routines　 /　 s.d. 1.33 pp','居民习惯预测 · 标准差 1.33 个百分点'),actual?t('Observed declines here were close, even though the two predictions differed.','这两区的预测不同，实测降幅却接近。'):t('These neighbourhoods have similar daily averages, but residents’ routines vary more in one than in the other.','两个社区的日均值相近，但居民日常活动频率的离散程度不同。'),choose('view',[['spread',t('Resident spread','居民方差')],['observed',t('Observed decline','实测降幅')]],actual?'observed':'spread','Readout'),labels,keyPair(t('Larger predicted decline','预测降幅较大'),t('Smaller predicted decline','预测降幅较小')),'routines/raw');
  space.mount(()=>{
    const [a,b]=space.relief('harris','pair',1,twins);
    if(small()){connector(a,space.width*.75,space.height-247);connector(b,space.width*.25,space.height-247)}
    else{connector(a,space.width*.96-220,space.height*.49+11);connector(b,space.width*.04+212,space.height*.35+11)}
  },{click:tractInfo});
}
function response(kind,auto){
  const fe=['conditional','marginal'].includes(kind),m=small(),obs='#337BAC',alternative=fe?'#8F7BB8':'#D5697F';
  const rows=fe?F.fixed.marginal.rows:F.deciles;
  const a=axes([8,108],fe?[-4,22.8]:[0,27.5],[20,40,60,80,100],fe?[0,5,10,15,20]:[0,5,10,15,20,25],t('Usual local activity rate (r)','平日本地活动频率 (r)'),fe?t('Decline vs. lowest decile (pp)','相对最低组的差值 (pp)'):t('Local activity decline (pp)','本地活动降幅 (pp)'),{x:v=>v+'%'});
  const {x,y}=a,xy=j=>rows.map(p=>[x(p[0]),y(p[j])]);
  const secondary=fe?F.fixed.conditional.rows.map(([u,v])=>[x(u),y(v)]):xy(4);
  let svg=`<g class="formed-axes">${a.svg}</g>`;
  if(!fe){
    svg+=`<defs><clipPath id="response-extent"><rect x="${a.left}" y="${a.top}" width="${a.right-a.left}" height="${a.bottom-a.top}"/></clipPath></defs><g clip-path="url(#response-extent)" opacity=".52">`;
    for(const profile of fieldData.profiles)svg+=curve(profile.map(([u,v])=>[x(u),y(v)]),'#A9C0D435',1);
    svg+='</g>';
    ['Uniform','Proportional'].forEach((name,j)=>{
      const pts=rows.map(([u],i)=>[x(u),y(fieldData.reference[i][j])]);
      svg+=curve(pts,'#98A6B0',2,j?'2 4':'10 4 2 4');
      if(!m)svg+=textAt(pts[9][0]+10,pts[9][1]+3,name,14,'start',muted);
    });
  }else{
    const bounds=j=>rows.map(([u],i)=>[x(u),y(fieldData.iqr[i][j])]);
    svg+=band(bounds(0),bounds(1),'#DEE7EB',.67)+line(x(8),y(0),x(108),y(0),'#87999F',1.4,'4 4');
    const ya=y(rows[5][1]),yb=y(rows[9][1]),xp=x(101);
    svg+=line(x(rows[5][0]),ya,xp,ya,muted,1,'4 4')+line(x(rows[9][0]),yb,xp,yb,muted,1,'4 4')+line(xp,ya+3,xp,yb-3,obs,2);
    for(const sign of [-1,1]){const yy=sign===1?ya+3:yb-3;svg+=curve([[xp-4,yy+sign*7],[xp,yy],[xp+4,yy+sign*7]],obs,2)}
  }
  svg+=band(xy(2),xy(3),'#90B4CF',.38);
  const blueSeries=curve(xy(1),obs,4)+xy(1).map(p=>dot(...p,m?4:6.6,obs,'white')).join('');
  const altSeries=curve(secondary,alternative,fe?2.2:3.5,'9 6')+secondary.map(([a,b])=>`<rect x="${a-4}" y="${b-4}" width="8" height="8" fill="white" stroke="${alternative}" stroke-width="2"/>`).join('');
  svg+=fe?blueSeries+altSeries:altSeries+blueSeries;
  rows.forEach(([u,v,lo,hi],j)=>{
    if((j===0&&!fe)||j===5||j===9)svg+=textAt(x(u)+(j===9?-10:0),y(v)+(j===5?-24:26),v.toFixed(1),m?11:17,'middle',obs,'hl');
    svg+=hit(x(u),y(v),`${u.toFixed(1)}% · ${v.toFixed(2)} pp&#10;95% [${lo.toFixed(2)}, ${hi.toFixed(2)}]&#10;${fe?'Excl. outside travel':'Common odds'} ${(fe?F.fixed.conditional.rows[j][1]:rows[j][4]).toFixed(2)} pp`,24,48);
  });
  const gap=F.fixed.marginal.gap;
  svg+=fe?stat(0,'Within tracts',gap[0].toFixed(2)+' pp','95% CI '+gap.slice(1).map(x=>x.toFixed(2)).join('–'))+stat(1,'Excl. outside travel',F.fixed.conditional.gap[0].toFixed(2)+' pp','Conditional downturn'):stat(0,'Peak to highest','6.72 pp','Observed downturn')+stat(1,'Within tracts',gap[0].toFixed(2)+' pp','Adjusted downturn');
  const keys=symbol(fe?'All days (10 deciles)':'Observed (10 deciles)',obs)+symbol(fe?'Excl. outside travel':'Common odds (Eq. 1)',alternative,'dot square')+symbol(fe?'95% CI (all days)':'95% shape CI','#BCD0DD','swatch band')+(fe?symbol('County IQR (n = 118)','#d8e2e6','swatch band'):'');
  beat(2,4,fe?t('Declines within the same tract','同一普查区内的活动降幅'):t('Declines across everyday routines','不同日常习惯的活动降幅'),t('Ten activity groups　 /　 County units weighted equally','十个活动组 · 县单元等权'),t('Even within the same neighbourhood, people with intermediate routines reduced local activity more than those going out almost daily.','即使在同一社区，日常活动频率中等的人也比几乎每天外出的人减少了更多本地活动。'),choose('view',[['all','Fig. 3a · All groups'],['marginal','Fig. 3b · Within tracts']],fe?'marginal':'all','Population'),chart(svg),keys,'routines/ranking');
  if(!fe)formation.animate(a,'response',auto);
}
function gainChart(){
  const colors={winter:'#8F7BB8',tropical:'#D5697F',wind_fire:'#C89F4F',urban_flood:'#6BA7B7'};
  const a=axes([-4.5,53.5],[-.75,5.55],[0,10,20,30,40,50],[0,1,2,3,4,5],t('Overall local activity decline (pp)','本地活动总体降幅 (pp)'),t('Tract RMSE reduction (pp)','普查区 RMSE 降幅 (pp)'));
  const {x,y}=a,pts=j=>fieldData.trend.map(p=>[x(p[0]),y(Math.max(-.75,p[j]))]);
  let svg=`<g class="formed-axes">${a.svg}</g>`+line(a.left,y(0),a.right,y(0),'#6D7D86',1.5,'5 4')+band(pts(2),pts(3),'#90B4CF',.34);
  const bubbles=fieldData.gain.map((p,i)=>({p,u:fieldData.units[i]})).sort((a,b)=>b.p[2]-a.p[2]);
  for(const bd of [false,true]){
    for(const {p:[decline,error,n,edge],u} of bubbles){
      if((edge>0)!==bd)continue;
      svg+=dot(x(decline),y(error),Math.sqrt(7+.12*n)*(small()?.96:1.6),colors[u[4]]+(bd?'e6':'d1'),bd?'#273C47':'white');
    }
    if(!bd)svg+=curve(pts(1),'#337BAC',4);
  }
  svg+=stat(0,'Lower error','112 / 118','r = 0.80 [0.22, 0.91]')+stat(1,'All units','10.04 → 8.67','≥15 pp: 12.96 → 10.64 pp');
  for(const {p:[u,v,n],u:unit} of bubbles)svg+=hit(x(u),y(v),`${unit[1]} · ${n} tracts&#10;Decline ${u.toFixed(2)} pp&#10;RMSE reduction ${signed(v)} pp`,16,16);
  const keys=['Tropical cyclone','Winter storm / ice','Severe wind / fire','Urban flooding'].map((n,i)=>symbol(n,colors[['tropical','winter','wind_fire','urban_flood'][i]])).join('');
  return [chart(svg),keys+symbol('Spline & 95% CI','#337bac','swatch')+symbol('Odds boundary','#273c47','dot ring'),a];
}
function ranking(auto){
  const mode=query().get('view');
  const options=choose('view',[['both','Fig. 2c · Compare ranks'],['mu','Daily average'],['chi','Everyday routines'],['gain','Fig. 4d · Error reduction']],mode,'Ranking and validation');
  if(mode==='gain'){
    const [graph,keys,a]=gainChart();
    beat(2,5,t('Tract error reduction across 118 units','118 个县单元的普查区预测误差降幅'),t('Aggregate minus routines　/　Size: scored tracts','均值模型减逐人模型 · 圆面积随普查区数变化'),t('Using residents’ routines lowered prediction error in 112 of the 118 county units.','118 个县单元中，有 112 个的逐人预测误差更低。'),options,graph,keys,'routines/gradients');
    formation.animate(a,'gain',auto);return;
  }
  const series=['mu','chi'].filter(k=>!['mu','chi'].includes(mode)||mode===k);
  const a=axes([5,95],[-3,1.25],[5,25,50,75,95],[-3,-2,-1,0,1],t('Within-county percentile','县内分位数'),t('Decline vs county mean (pp)','降幅相对县均值 (pp)')),{x,y}=a;
  let svg=a.svg;
  for(const k of series){const v=F.rank[k].line;svg+=band(v.map(p=>[x(p[0]),y(p[2])]),v.map(p=>[x(p[0]),y(p[3])]),k==='mu'?dim:ink,.08)}
  for(const k of series){const v=F.rank[k],mu=k==='mu';svg+=curve(v.line.map(p=>[x(p[0]),y(p[1])]),mu?'#8C7EA8':'#337BAC',mu?2:3,mu?'6 4':'');svg+=v.points.map(([u,z])=>dot(x(u),y(z),5,mu?'white':'#337BAC',mu?'#8C7EA8':'white')).join('')}
  svg+=verticalProbe(F.rank.chi.line.map(p=>p[0]),a,j=>series.map(k=>`${k==='chi'?'χ':'μ'} · P${F.rank[k].line[j][0]}   ${signed(F.rank[k].line[j][1])} pp`).join('&#10;'));
  for(const [j,k] of ['chi','mu'].entries()){
    const gap=F.rank[k].gap;svg+=stat(j,j?t('Daily average','日均值'):t('Everyday routines','居民习惯'),signed(gap[0])+' pp',`95% CI ${signed(gap[1])} to ${signed(gap[2])}`);
  }
  beat(2,5,t('Before a disaster','灾害发生前'),t('10,728 census tracts　 /　 95th minus 5th percentile','10,728 个普查区 · 第 95 分位减第 5 分位'),t('Ranking neighbourhoods by everyday routines revealed a gradient in later declines that daily averages missed.','按居民日常习惯对社区排序，能看到日均值排序未能显示的灾中降幅梯度。'),options,chart(svg),series.map(k=>k==='chi'?symbol('Everyday routines · χ','#337BAC','swatch'):symbol('Daily average · μ','#8C7EA8','swatch dashed')).join('')+symbol('95% intervals',rule,'swatch band'),'routines/ranking?view=gain',t('Test the forecasts','检验预测'));
}
function gradients(auto){
  const k=query().get('view'),tier=['weak','middle'].includes(k)?k:'strong',v=F.grad[tier],m=small();
  const obs='#337BAC',agg='#D5697F';
  const a=axes([-.232,.215],[-.145,.14],[-.2,-.1,0,.1,.2],[-.1,0,.1],m?'Observed correlation (r)':`Observed ${tier==='strong'?'severe-disruption ':''}correlation (r)`,m?'Predicted correlation (r)':'Calibrated Eq. 1 predicted correlation (r)',{},m?null:[space.width*.205,space.height*.29,space.width*.710,space.height-235]);
  const {x,y}=a;let svg=a.svg;
  for(const i of [0,1])for(const j of [0,1]){
    const l=i?x(0):a.left,t=j?a.top:y(0);
    svg+=`<rect x="${l}" y="${t}" width="${(i?a.right:x(0))-l}" height="${(j?y(0):a.bottom)-t}" fill="${i===j?'#deeff9':'#f6dee6'}" opacity=".45"/>`;
  }
  svg+=line(x(0),a.top,x(0),a.bottom,dim,1.4,'5 5')+line(a.left,y(0),a.right,y(0),dim,1.4,'5 5');
  if(!m)svg+=textAt(x(.205),y(.124),'Same sign',14,'end',obs)+textAt(x(.205),y(-.135),'Reversed sign',14,'end',agg);
  if(tier==='strong'){
    for(const j of [1,2]){
      const avg=k=>v.points.reduce((total,p)=>total+p[k]/6,0),xx=avg(0),yy=avg(j);
      const slope=v.points.reduce((sum,p)=>sum+(p[0]-xx)*(p[j]-yy),0)/v.points.reduce((sum,p)=>sum+(p[0]-xx)**2,0);
      const fitted=u=>y(yy+slope*(u-xx));
      svg+=line(x(-.205),fitted(-.205),x(.185),fitted(.185),j===1?obs:agg,2.4,j===1?'':'7 5');
    }
  }
  const labels=[[.145,.106,'middle','Income'],[.106,-.092,'start','Work from home'],[.072,.036,'end','Aged 65+'],[-.112,.044,'start','Density'],[-.156,.044,'end','Service & trades'],[-.172,-.128,'start','No vehicle']];
  v.points.forEach(([o,r,u],i)=>{
    const xp=x(o),yr=y(r),yu=y(u),offset=(i===1?-1:i===2?1:0)*(m?16:35);
    svg+=`<path d="M${xp} ${yr} Q${xp+offset} ${(yr+yu)/2} ${xp} ${yu}" stroke="#7e8d96" fill="none" stroke-width="1.3" stroke-dasharray="4 4"/>`+dot(xp,yr,6.8,obs,'white')+`<rect x="${xp-5}" y="${yu-5}" width="10" height="10" stroke="${agg}" stroke-width="2" fill="white"/>`;
    if(!m&&tier==='strong'){const [tx,ty,align,label]=labels[i];svg+=textAt(x(tx),y(ty),label,14,align,ink)}
    for(const yp of [yr,yu])svg+=hit(xp,yp,`${traitNames[i]}&#10;Observed ${signed(o,3)}&#10;Routines ${signed(r,3)}&#10;Daily average ${signed(u,3)}`,21,20);
  });
  for(let j=1;j<=2;j++)svg+=stat(j-1,j===1?'Residents’ routines':'Daily average',v.points.filter(d=>d[j]*d[0]>0).length+' of 6',t('Directions matched','方向一致'));
  beat(2,6,t('When the sign flips','当预测方向反转'),t('Six socioeconomic characteristics　/　Calibrated predictions','六项社会经济特征 · 校准预测'),tier==='strong'?t('Under severe disruption, predictions based on daily averages reversed five of six socioeconomic gradients.','在严重扰动下，基于日均值的预测反转了六项社会经济梯度中的五项。'):t('The observed socioeconomic profile aligns more closely with everyday routines as disruptions intensify.','扰动增强时，实测社会经济差异与日常习惯的关联方向更一致。'),choose('view',[['weak','Mild disruption'],['middle','Moderate disruption'],['strong','Severe disruption']],tier,'Severity'),chart(svg),symbol(tier==='strong'?'Routines (r = 0.985)':'Residents’ routines',obs)+symbol(tier==='strong'?'Aggregate (r = −0.388)':'Daily average',agg,'dot square'),'routines/explore',t('Explore the maps','地图探索'));
  premiere.gradients(a,v.points,auto);
}
function routineScene(r,prev,resizing){
  const mode=query().get('view');
  if(r==='map'){
    const high=mode==='routines';
    beat(2,1,'','',t('The same county looks almost flat when predictions use daily averages instead of residents’ routines.','同一个县，改用日均值来预测，地图看起来几乎是平的。'),'',`<div class="hero ffr mean"><div class="kicker">01　/　Harris County, TX</div><h2>${t('One county,<br>two predictions','同一个县，<br>两种预测')}</h2><h3>${high?t('Residents’ routines','居民习惯'):t('Daily average','日均值')}</h3><p class="sd">Spatial s.d.　${high?'1.33':'0.40'} pp</p>${btn(high?t('Use daily average','使用日均值'):t('Use residents’ routines','使用居民习惯'),'mean','action')}</div>`+heatKey(true),'','routines/pair');
    const initial=prev==='routines/open'||prev===current?1-Number(high):Number(high);let mix=initial;
    space.mount(()=>space.relief('harris','open',mix),{click:tractInfo},prev===current);
    if(initial!==+high){$('.sd').style.visibility='hidden';tween(850,f=>{mix=initial+(+high-initial)*f;space.refresh();if(f===1)$('.sd').style.visibility=''})}return;
  }
  if(r==='pair')return pairScene();
  if(r==='raw'||r==='scaling')return oddsScene(r==='scaling',r==='scaling'&&prev==='routines/raw');
  paperMode();if(r==='response')response(mode,!resizing);if(r==='ranking')ranking(!resizing);if(r==='gradients')gradients(!resizing&&prev!==current);
}
