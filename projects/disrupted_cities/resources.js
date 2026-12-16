const papers=[
  {title:'A dominant pattern of trip-distance redistribution during urban disaster recovery',name:'Trip distances and visited neighbourhoods',prefix:'L',figures:['Study framework','Analytical workflow','Activity level and distance redistribution in Detroit and Pensacola','Dominant redistribution pattern and cross-event similarity','Observed and modelled redistribution patterns','Job earnings by distance','Changes in visited socioeconomic contexts']},
  {title:'Scaling of disaster mobility reveals neighbourhood divides shaped by everyday routines',name:'Everyday routines and local activity',prefix:'F',figures:['Distributions of everyday routines','Rescaled activity odds and neighbourhood predictions','Local activity declines within census tracts','Ordinary-time divides and forecast errors','Socioeconomic gradients and severe disruptions']}
];
function explore(ch,preserve){
  const q=query();
  if(ch==='distances'){
    const n=distanceNames.indexOf(q.get('city')),i=n<0?3:n,v=L.events[i],obs=L.windows[28].events[i],xy=obs.points.map((p,k)=>[(k+1)*5,p[0]]);
    const arc=i===1||i===3;
    const x=u=>30+u*3,y=z=>99-76*z/Math.max(...xy.map(p=>Math.abs(p[1])));
    const mini=`<svg class="mini" viewBox="0 0 350 220" role="img" aria-label="Trip share above threshold"><text x="12" y="16" fill="currentColor" font-size="15">Trip share above threshold · pp</text>${line(30,99,330,99)+textAt(9,104,'0')+splitLine(xy,x,y)+[5,50,95].map(j=>textAt(x(j),196,j,12,'middle')).join('')+textAt(175,217,'Baseline distance percentile',13,'middle')}</svg>`;
    story.innerHTML=header(1,false,t('Explore','探索'))+`<div class="explore"><div class="kicker">Explore　/　Disaster events</div>${choose('city',distanceNames.map(c=>[c,c]),v.name,'Event')}<p class="sub">${v.event} · Days 0–27</p>${mini}<div class="spread mapscore">${t('Pattern score','模式分数')}<span class="mono">${signed(obs.A)} pp</span></div></div>`+(arc?mapKey():`<div class="profile-label">${t('No local grid pairs for this event. Showing seven measured profiles.','该事件无本地网格对，展示七场灾害实测剖面。')}</div>`)+`<footer><div></div>${action(t('Back to the story','回到叙事'),'distances/cities')}</footer>`;
    const reader=(v,x,y)=>showTip(v,x,y);
    space.mount(()=>{if(arc)space.network(i===3?'pensacola':'detroit','atlas');else{
      const c=space.ctx;c.save();if(small()){c.translate(0,-48);c.scale(1,.88)}else{c.translate(space.width*.28,space.height*.09);c.scale(space.width/1930,space.height/1208)}profiles(28,i);c.restore();
    }},arc?arcHandlers:{hover:reader,click:reader},preserve&&arc);return;
  }
  const entry=atlas.find(d=>d.key===q.get('county')||d.code===q.get('county'))||atlas[0];
  const list=maps[entry.key].features.filter(f=>f[1]);
  const first=list.find(f=>f[0]===(q.get('tract')||twins[0]))||list[0];
  const mean=q.get('view')==='mean';
  story.innerHTML=header(2,false,t('Explore','探索'))+`<div class="explore"><div class="kicker">Explore　/　County maps</div>${choose('county',atlas.map(d=>[d.key,d.key==='harris'?'Harris County':d.name]),entry.key,'County and event')}<p class="sub">${entry.event} · ${entry.n} tracts</p>${btn(mean?t('Use residents’ routines','居民习惯预测'):t('Use daily average','日均值预测'),'exploreSwitch','toggle')}<div class="detail"></div></div>`+heatKey(true).replace('−5.5','−7.5').replace('+5.5','+7.5')+`<footer><div class="sub">${mean?t('Daily average','日均值'):t('Residents’ routines','居民习惯')}　/　${entry.n} ${t('mapped estimates','个有估计值的普查区')}</div>${btn(t('View both papers','两篇论文'),'info','action')}</footer>`;
  function select(f){
    if(!f?.[1])return;
    const [m,d,mu,V]=f[1];
    $('.detail').innerHTML=`<p class="kicker">${t('Selected census tract','已选普查区')}</p><div class="mono">${choose('tract',list.map(x=>[x[0],x[0]]),f[0],'Census tract')}</div>`+[[t('Daily average','日均值'),mu.toFixed(1)+'%'],[t('Resident spread','居民方差'),V.toFixed(3)],[t('Predicted vs county','相对县均值'),signed(mean?m:d)+' pp']].map(([k,v])=>`<div class="spread">${k}<small>${v}</small></div>`).join('');
    space.mount(()=>{
      const [pt]=space.relief(entry.key,'atlas',mean?0:1,[f[0]]);
      if(!small())connector(pt,Math.min(space.width*.28,315),$('.detail .mono').getBoundingClientRect().top+22);
    },{click:f=>{if(f?.[1])change('tract',f[0])}},preserve);
  }select(first);
}
function table(head,rows){return `<div class="scrolltable"><table><thead><tr>${head.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${typeof v==='number'?Number(v.toFixed(5)):v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function section(label,content){return `<details><summary>${label}</summary>${content}</details>`}
function groupTables(){
  let data='';
  const scores=L.events.map((v,i)=>[v.name,...[14,28].flatMap(d=>{let r=L.windows[d].events[i];return [r.A,r.sim]})]);
  const check=[14,28].flatMap(d=>L.windows[d].checks.map(([metric,...rest])=>[d,metric==='rank1_energy'?'Explained share':'Mean LOEO cos²',...rest]));
  data+=section('01 · Duration & held-out checks',`<p>A score is a signed projection in percentage points. Pattern similarity is an absolute cosine, not its square. The matched placebo analysis uses a different baseline.</p>${table(['City','14d score','14d similarity','28d score','28d similarity'],scores)}${table(['Days','Matched baseline','Observed','Placebo median','Combinations'],check)}`);
  data+=section('01 · Seven distance profiles',`<p>Share change above each baseline percentile in pp, before rescaling.</p>`+[14,28].map(d=>`<h3>${d} days</h3>`+table(['Percentile',...distanceNames],L.models.map((r,j)=>[pct(r[0]),...L.windows[d].events.map(v=>v.points[j][0])]))).join(''));
  data+=section('01 · Same-week comparison',L.week.map((e,i)=>`<h3>${i?'Pensacola':'Detroit'}</h3>`+table(['End day','Activity (%)','Min','Max'],e.activity)+table(['Quantile','Cutpoint (km)','Days 21–27 (pp)','Min','Max','Days 0–27'],e.points.map(([u,...v],k)=>[u,e.km[k],...v]))).join(''));
  data+=section('01 · Job earnings & model fits',`<p>Shares of home–work flows in the longest baseline distance quartile (%). Job earnings are not the incomes of visitors or visited neighbourhoods.</p>`+table(['Location','Low','Middle','High'],L.events.map(v=>[v.name,...v.earnings]))+table(['Model','Squared similarity','CDF RMSE (pp)'],Object.entries(L.fit).map(([k,v])=>[k,v.alignment,v.mean_city_rmse_pp])));
  data+=section('01 · Fixed residential panels',`<p>Post minus late baseline, less late minus early baseline. Home-area cluster bootstrap intervals. The three group estimates and the high-minus-low contrast use log points.</p>`+table(['Location','Measure','Estimate','95% low','95% high'],L.events.flatMap(e=>e.context.concat(e.groups).map((v,j)=>[e.name,['Deviation','Slope','Dispersion ratio','Low','Middle','High','High − low'][j],...v]))));
  data+=section('02 · Harris County',table(['Tract','Mean prediction*','Routine prediction*','Daily average (%)','Variance','Observed decline (pp)','χ (pp)'],maps.harris.features.filter(f=>f[1]).map(f=>[f[0],...f[1]]))+'<p>* pp relative to the county mean, separately centred by prediction method.</p>');
  data+=section('02 · Scaling by activity group',`<p>The two halves are disjoint. Each point represents one held-out stratum; the county adjustment comes from the other half.</p>`+table(['Disaster','County','Training half','Bin','Ordinary odds','Raw odds','Rescaled odds','Decline (pp)','Fig. 2a bin'],F.points.map(([u,v,z,j,c,b,h],i)=>[F.events[j],c,h,b,10**u,10**v,10**z,fieldData.link[i][2],['Mild','Moderate','Severe'][fieldData.link[i][1]]]))+table(['Median ordinary odds','Median rescaled odds','Q25','Q75'],fieldData.bins));
  data+=section('02 · Response shape & ranking',table(['Frequency %','Decline pp','Low','High','Odds model pp'],F.deciles)+['marginal','conditional'].map(k=>table(['Frequency %',k+' contrast','Low','High'],F.fixed[k].rows)).join('')+table(['Rank','Percentile','Excess pp','Low','High'],['mu','chi'].flatMap(k=>F.rank[k].line.map(p=>[k,...p]))));
  data+=section('02 · Directions and leave-one-disaster-out checks',table(['Tier','Characteristic','Observed r','Routines r','Mean r'],Object.entries(F.grad).flatMap(([tier,d])=>d.points.map((p,i)=>[tier,traitNames[i],...p])))+'<p>Households without a vehicle: continuous trend after omitting each event. Equal weight per disaster. Simultaneous 95% intervals.</p>'+table(['Omitted event','Trend','Low','High'],checks));
  data+=section('02 · Fig. 4d · County error reduction',table(['County','Overall decline (pp)','RMSE gain (pp)','Tracts','Boundary passes'],fieldData.gain.map((v,i)=>[fieldData.units[i][1],...v])));
  return data;
}
function releaseFilm(){
  const player=sheet.querySelector('video');
  if(player){player.pause();player.removeAttribute('src');player.load()}
  sheet.classList.remove('cinema');
}
function film(){
  const label=t('Play video','播放视频');
  modal(title,`<div class="cinema-screen"><video controls playsinline preload="metadata" poster="media/video_cover.webp" src="media/film.mp4" aria-label="${title}"></video><button class="play-film" aria-label="${label}"><span aria-hidden="true"></span></button></div><a class="film-direct" href="media/film.mp4" target="_blank" rel="noopener">${t('Open video directly','直接打开视频')} ↗</a>`);
  sheet.classList.add('cinema');
  const video=sheet.querySelector('video'),play=sheet.querySelector('.play-film');
  video.addEventListener('play',()=>play.hidden=true);
  video.addEventListener('ended',()=>play.hidden=false);
  play.onclick=async()=>{try{await video.play()}catch{play.hidden=true;video.focus()}};
  play.focus();
}
function modal(title,body){
  releaseFilm();
  if(!sheet.dataset.cleanup){sheet.addEventListener('close',()=>{if(!sheet.open)releaseFilm()});sheet.dataset.cleanup='1'}
  sheet.innerHTML=`<div class="sheetTop"><span>${t('How Disasters Reshape Urban Mobility','灾害如何重塑城市出行')}</span>${btn(t('Close  ×','关闭  ×'),'close')}</div><div class="sheetBody"><h2 id="sheet-title">${title}</h2>${body}</div>`;
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0;sheet.querySelector('button').focus();
}
function menu(){
  const link=(path,s)=>`<a href="#/${path}" ${path===current?'aria-current="page"':''}>${s}</a>`;
  const items=[['Two cities','A normal week?','Seven event profiles','A shared shape','Models','Visited contexts','Continue to 02'],['Two predictions','Similar averages','18-disaster map','Odds collapse','Who cuts back?','Rankings','Gradients']];
  const chapters=['distances','routines'].map((k,i)=>`<div class="toc"><h3>${link(k+'/open','0'+(i+1)+'　'+names[i+1])}</h3>${items[i].map((v,j)=>link(sequence[(i?10:2)+j],v)).join('')}${link(k+'/explore',t('Explore →','探索 →'))}</div>`).join('');
  modal(t('Chapters','章节'),`<div class="menuGrid">${chapters}</div><div class="menuActions">${link('',t('Home','主页'))}${btn(t('Video','视频'),'video','watch')}${btn(t('Papers & data','论文与数据'),'info')}${btn(t('Data tables','数据表'),'tables')}${btn(t('Reset view','重置视角'),'reset')}${btn(t('Previous','上一步'),'back')}${current?btn(t('Resume other chapter','切换到另一章'),'resume'):''}${btn(t('中文导读','English'),'lang')}</div><p>${t('Drag a map to rotate. Click a grid arc or tract to inspect it. Use ← / → to turn pages, M for the menu and R to reset. With the 3D canvas focused, arrows rotate the view.','拖动地图旋转，点击线或普查区查看数据。用左右键翻页，M 打开菜单，R 重置。聚焦三维画布时方向键旋转视角。')}</p>`);
}
function info(){
  modal(t('Papers & data','论文与数据'),`<p>${t('What do averages hide when disaster disrupts a city?','一座城市遭遇灾害时，均值掩盖了什么？')}</p>`+papers.map((p,i)=>`<article><div class="kicker">0${i+1}　 /　 ${p.name}</div><h3>${p.title}</h3><div>${btn(t('View figures →','查看论文图 →'),`figure:${i}:1`)}${btn(t('Copy title','复制标题'),'copy:'+i)}</div></article>`).join('')+`<div class="menuGrid"><div><div class="kicker">Data access</div><p>${t('Individual mobility records are restricted by data licences. These local review materials are not a public data release.','个人移动记录受到数据许可限制。本地审阅材料不属于公开数据发布。')}</p>${btn(t('Aggregates & checks →','汇总表与检验 →'),'tables')}</div><div><div class="kicker">Study design</div><p>${t('The studies use different samples and time windows. Their event and resident counts are not additive.','两篇论文样本与窗口不同，不能合并计算事件或人数。')}</p>${btn(t('Read methods →','方法说明 →'),'methods')}</div></div><div class="menuActions">${btn(t('Chapters','章节'),'menu')}</div>`);
}
function gallery(i,n){
  const p=papers[i];if(!p.figures[n-1])return;
  const src=`figures/${p.prefix}${n}.png`;
  modal(`0${i+1} · Figure ${n}`,`<p>${p.figures[n-1]}</p><div class="menuActions">${n>1?btn('← Previous figure',`figure:${i}:${n-1}`):''}${btn('Papers & data','info')}${n<p.figures.length?btn('Next figure →',`figure:${i}:${n+1}`):''}<a href="${src}" target="_blank" rel="noopener">Original size ↗</a></div><img src="${src}" alt="${p.figures[n-1]}" class="figure">`);
}
async function resourceAction(id){
  const [key,a,b]=id.split(':');
  if(key==='close')sheet.close();
  if(key==='video')film();
  if(key==='menu')menu();if(key==='info')info();
  if(key==='exploreSwitch')change('view',query().get('view')==='mean'?null:'mean');
  if(key==='lang'){sheet.close();localStorageSafe('language',isZH()?'en':'zh');render()}
  if(key==='reset'){sheet.close();space.reset()}
  if(key==='figure')gallery(+a,+b);
  if(key==='copy'){
    const el=sheet.querySelector(`[data-do="${id}"]`);
    try{await navigator.clipboard.writeText(papers[a].title);el.textContent=t('Copied','已复制')}
    catch{const range=document.createRange();range.selectNodeContents(el.closest('article').querySelector('h3'));getSelection().removeAllRanges();getSelection().addRange(range);el.textContent=t('Use ⌘C / Ctrl+C','按 ⌘C / Ctrl+C')}
  }
  if(key==='tables'){
    modal(t('Data tables','数据表'),'<p>Loading…</p>');const view=sheet.firstChild;
    try{await Promise.all(['harris','routines','checks','fieldData'].map(load));if(sheet.open&&view===sheet.firstChild)modal(t('Data tables','数据表'),`<p>Local aggregates · pp = percentage points</p>${groupTables()}<div class="menuActions">${btn('Papers & data','info')}</div>`)}catch(e){console.error(e);modal('Data unavailable',btn('Retry','tables'))}
  }
  if(key==='methods')modal(t('Study design','研究设计'),`<h3>01　Trip distances</h3><p>${t('Trips link consecutive non-home destinations. Each metropolitan area has its own baseline distance cutpoints. T is the change in the share above each cutpoint. Maps show 900 pairs per city on a 2 km grid. The 180 largest absolute share changes are highlighted, as in Figure 3. Arc width and height increase with absolute share change. Pulses spread through pairs that share a grid cell, starting at the largest absolute share change in each connected component. The timing is illustrative, not measured direction, speed, traveller counts or a storm track.','出行连接连续的非居家目的地。各都会域有独立基线分位切点，T 是超过阈值的份额变化。每城展示 900 对两公里网格，突出图 3 中份额变化最大的 180 对。弧高和线宽随份额差的绝对值增加，各连通子网的流光从份额差绝对值最大的连接出发，沿共享网格扩散。其时间是视觉编码，不是实测流向、速度、人数或台风轨迹。')}</p><p>After dividing each curve by its RMS, the leading uncentred singular vector gives the dominant shape. The panel comparison uses three windows, subtracting earlier baseline change from post-event change.</p><h3>02　Everyday routines</h3><p>${t('Local activity is separated from staying home and travelling outside the region. Among days in the region, crisis odds equal ordinary odds multiplied by exp(−Δc). Applying this rule to each routine and averaging is different from applying it to the average routine.','区分区域内活动、居家与区域外出行。留在区域内的日子里，灾中几率为日常几率乘以 exp(−Δc)。逐人求响应再平均，不同于先求日均值再算响应。')}</p><p>Harris heights show predictions relative to the mean of supported tracts, never observed building heights. The distribution-based screening score χ uses a unit barrier. The severe comparison uses calibrated predictions on identical tracts.</p>${btn('← Papers & data','info')}`);
}
