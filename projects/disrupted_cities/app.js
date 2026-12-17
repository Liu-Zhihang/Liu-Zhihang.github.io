const $=sel=>document.querySelector(sel), stage=$('#stage'), story=$('#story'),tip=$('#tip'),sheet=$('#sheet');
const title='How Disasters Reshape Urban Mobility', names=['','Where trips shift','Everyday routines'];
const small=()=>space.width<950;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const signed=(x,d=2)=>(x<0?'−':x>0?'+':'')+Math.abs(x).toFixed(d);
const signColor=x=>x<0?'var(--pink)':'var(--blue)';
const routeLabel=()=>location.hash.slice(2).split('?')[0];
const query=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const isZH=()=>localStorageSafe('language')==='zh';
function localStorageSafe(k,v){try{if(v)localStorage.setItem(k,v);return localStorage.getItem(k)}catch{return null}}
const t=(en,zh)=>zh&&isZH()?zh:en;
const action=(label,path)=>`<a class="action" href="#/${path}">${label}</a>`;
const btn=(label,id,cls='')=>`<button class="${cls}" data-do="${id}">${label}</button>`;
const symbol=(str,color,type='dot')=>`<span><i class="${type}" style="--color:${color}"></i>${str}</span>`;
const keyPair=(a,b)=>symbol(a,'var(--blue)')+symbol(b,'var(--pink)');
const legend=s=>`<div class="legend">${s}</div>`;
function header(ch=0,opening=false,mode=''){
  // The mark is a miniature depth stack of the two measured Fig. 3 curves.
  const paths=L.week.map((city,i)=>{
    const path=city.points.map(([u,v])=>[u*41,20-2.64*v]);
    const ribs=path.map(([x,y])=>`M${x},20V${y}`).join('');
    return `<g class="profile-${i}" stroke="${i?'var(--pink)':'var(--blue)'}"><path d="${ribs}" opacity=".36"/><path d="M${path.join(' L')}"/></g>`;
  }).join('');
  return `<header><div class="row"><a class="brand" href="#/"><svg viewBox="0 0 41 34" aria-hidden="true">${paths}</svg>${t(title,'灾害如何重塑城市出行')}</a>${ch?`<span class="chapter"><b>0${ch}</b>${names[ch]}</span>`:''}</div><nav class="nav">${opening?btn(t('Video','视频'),'video','watch')+btn(t('Chapters','章节'),'menu','down')+btn(t('Info','资料'),'info'):`<span class="count">${mode}</span>`+btn(t('Menu','菜单'),'menu','hamb')}</nav></header>`;
}
function mapKey(high=false){return `<div class="mapkey ${high?'high':''}"><div class="keys">${keyPair(t('Higher share','份额上升'),t('Lower share','份额下降'))}</div><p class="sub">${t('900 pairs · Brighter arcs: top 180 changes','900 对 · 高亮份额变化最大的 180 对')}</p></div>`}
function heatKey(left=false){return `<div class="mapkey heat ${left?'left':''}">${t('Predicted decline vs county mean','预测降幅相对县均值')}<p class="sub">${t('Percentage points','百分点')}</p><div class="ramp"></div><div class="spread" style="width:224px"><small>−5.5</small><small>0</small><small>+5.5</small></div><p class="sub">${t('Outlines: insufficient support','仅轮廓：样本支持不足')}</p></div>`}
function stamp(name,sub,high=false){return `<div class="stamp ${high?'high':''}"><div class="${high?'kicker':'name'}">${name}</div><p class="sub">${sub}</p></div>`}
function showTip(msg,x=0,y=0){
  tip.hidden=!msg;if(!msg)return;
  tip.textContent=msg;
  tip.style.left=Math.max(8,Math.min(x+14,space.width-tip.offsetWidth-10))+'px';
  tip.style.top=Math.max(10,Math.min(y-tip.offsetHeight-15,space.height-tip.offsetHeight-10))+'px';
}
function edgeInfo(hit,x,y){showTip(hit?`${hit.city==='detroit'?'Detroit':'Pensacola'} · ${t('Grid pair','网格对')}\n${t('Share change','份额变化')}   ${signed(hit.pp,Math.abs(hit.pp)<.0001?7:5)} pp\n${t('Days 0–27 vs baseline','第 0–27 日相对基线')}`:'',x,y)}
const arcHandlers={click:edgeInfo,hover:edgeInfo};
function tractInfo(f,x,y){showTip(f?.[1]?`${t('Census tract','普查区')}   ${f[0]}\n${t('Daily average','日均值')}   ${f[1][2].toFixed(1)}%\n${t('Mean prediction','均值预测')}   ${signed(f[1][0])} pp\n${t('Routine prediction','逐人预测')}   ${signed(f[1][1])} pp`:'',x,y)}
function openScene(ch,prev){
  if(!ch){
    story.innerHTML=header(0,true)+`<div class="intro"><h1>${t(title,'灾害如何重塑城市出行')}</h1><p>${t('What do averages hide when disaster disrupts a city?','一座城市遭遇灾害时，均值掩盖了什么？')}</p></div>`+stamp('Detroit　 /　 June 2021 flood',t('Grid pairs · Days 0–27 vs baseline','网格对 · 第 0–27 日相对基线'),true)+mapKey(true)+`<footer><div class="tour"><a href="#/distances/open"><b>01</b>${t('Trip distances','出行距离')}</a><i></i><a href="#/routines/open"><b>02</b>${t('Everyday routines','日常习惯')}</a></div>${action(t('Explore trip distances','探索出行距离'),'distances/open')}</footer>`;
    space.mount(()=>space.network('detroit','home'),arcHandlers);
  }else if(ch===1){
    story.innerHTML=header(1,true)+`<div class="hero"><div class="kicker">01　/　Urban disaster recovery</div><h1>${t('Where trips<br>shift','出行距离的重分布')}</h1><p>${t('Can activity look normal while trips shift to different distances?','活动量看似正常，出行距离是否已经改变？')}</p>${action(t('Explore trip distances','探索出行距离'),'distances/cities')}</div>`+stamp('Detroit · June 2021 flood',t('Days 0–27 vs baseline　/　Grid pairs, not routes','第 0–27 日相对基线 · 网格对，并非路线'))+mapKey();
    let progress=prev===''&&!small()?0:1;space.mount(()=>space.network('detroit','open',0,progress),arcHandlers);
    if(!progress)tween(850,n=>{progress=n;space.refresh()});
  }else{
    story.innerHTML=header(2,true)+`<div class="hero ffr"><div class="kicker">02　/　Disaster mobility</div><h1>${t('Everyday<br>routines','日常出行习惯')}</h1><p>${t('Why can neighbourhoods with similar daily averages respond differently to the same disruption?','为什么日均值相近的社区面对同一场灾害，反应却不同？')}</p>${action(t('Compare predictions','比较预测'),'routines/map')}</div>`+stamp('Harris County, Texas',t('February 2021 winter storm　/　467 census tracts','2021 年 2 月冬季风暴 · 467 个普查区'))+heatKey();
    space.mount(()=>space.relief('harris','open'),{click:tractInfo});
  }
}
function sizeStage(){
  // The canvas, projection, pointer coordinates and SVG use actual viewport CSS pixels.
  const w=stage.clientWidth,h=stage.clientHeight;
  stage.style.setProperty('--vh',`${h}px`);
  space.resize(w,h);
}

const sequence=['','distances/open','distances/cities','distances/week','distances/profiles','distances/pattern','distances/models','distances/contexts','distances/bridge','routines/open','routines/map','routines/pair','routines/raw','routines/scaling','routines/response','routines/ranking','routines/gradients','routines/explore'];
let current='',plotLabel='',version=0,animation,pending=false,lastChapter=['','distances/open','routines/open'];
const imports={};
function load(file){
  if(!/^[a-zA-Z0-9_]+$/.test(file))throw Error('Unknown data file');
  return imports[file] ||= new Promise((resolve,reject)=>{
    const s=document.createElement('script');s.src=`data/${file}.js`;s.onload=resolve;
    s.onerror=()=>{delete imports[file];reject(Error(`Could not read ${file}`))};document.head.append(s);
  });
}
function tween(ms,update){
  cancelAnimationFrame(animation);const start=performance.now();
  function step(now){const p=reduced.matches?1:Math.min(1,(now-start)/ms);update(1-(1-p)**3);if(p<1)animation=requestAnimationFrame(step)}
  step(start);
}
function change(key,value){
  const q=query();if(value==null||value==='all')q.delete(key);else q.set(key,value);
  if(key==='county')q.delete('tract');if(key==='view'&&value==='residual')q.delete('omit');if(key==='omit')q.delete('view');
  location.hash='/'+current+(q.size?'?'+q:'');
}
function go(path){if(sheet.open)sheet.close();location.hash='/'+path}
async function render(resizing=false){
  const turns=++version;
  cancelAnimationFrame(animation);pending=true;showTip();if(sheet.open&&!resizing)sheet.close();
  const requested=routeLabel();let path=sequence.includes(requested)||requested==='distances/explore'?requested:'';
  const [ch,r]=path.split('/');const prev=current;current=path;plotLabel=path;
  if(ch)lastChapter[ch==='distances'?1:2]=path+location.hash.slice(2+path.length);
  document.documentElement.lang=isZH()?'zh-CN':'en';
  document.title=ch?`${names[ch==='distances'?1:2]} · ${title}`:title;
  try{
    if(ch==='routines'||r==='bridge')await Promise.all([load('harris'),load('countyFrame')]);
    if(ch==='distances'&&['profiles','pattern'].includes(r))await load('dailyProfiles');
    if(r==='bridge'){
      await load('atlas');await Promise.all(regions.selection().map(i=>load(atlas[i].key)));
    }
    if(['week','models','profiles','pattern','contexts','raw','scaling','response','ranking'].includes(r))await load('footprint');
    if(ch==='routines'&&['raw','scaling','response','ranking'].includes(r))await load('fieldData');
    if(ch==='routines'&&!['open','map','pair'].includes(r))await load('routines');
    if(r==='explore'&&ch==='routines'){
      await load('atlas');const id=query().get('county');const entry=atlas.find(d=>d.key===id||d.code===id);if(entry)await load(entry.key);
    }
    if(turns!==version)return;
    stage.classList.remove('in-flight','flight-night');stage.style.removeProperty('--reveal');stage.style.removeProperty('--dusk');stage.dataset.page=r||'home';
    story.className='';
    const continuing=prev===path||(r==='scaling'&&prev==='routines/raw')||(r==='pattern'&&prev==='distances/profiles');
    space.mount(null,{},continuing);$('#draw').style.opacity='';story.classList.remove('enter');document.body.classList.remove('light');
    if(!ch||r==='open')openScene(ch==='distances'?1:ch?2:0,prev);
    else if(r==='explore')explore(ch,prev===path);
    else if(ch==='distances')distanceScene(r,prev,resizing);
    else routineScene(r,prev,resizing);
    geography.show(document.body.classList.contains('light')?path:'');
    revealOpening(turns);
    if(!resizing&&prev!==current){void story.offsetWidth;story.classList.add('enter');if(small())scrollTo(0,0)}
    if(resizing&&sheet.open&&!sheet.classList.contains('cinema'))sheet.close();
  }catch(e){
    document.querySelector('#first-frame')?.remove();console.error(e);story.innerHTML=`<div class="loading"><h2>${t('This scene could not load','场景未能加载')}</h2><p>${t('Keep the data folder beside index.html.','请保留与 index.html 同级的 data 目录。')}</p>${btn('Retry','retry')} · <a href="#/">Home</a></div>`;
  }finally{if(turns===version)pending=false}
}
function move(n){
  if(sheet.open||pending)return;
  if(n>0){const link=$('footer .action, .hero .action');if(link?.hash){location.hash=link.hash;return}}
  if(n<0&&current==='routines/ranking'&&query().get('view')==='gain')return go(current);
  const i=sequence.indexOf(current);if(i<0){go('distances/open');return}
  const next=sequence[i+n];if(next!==undefined)go(next+(next==='distances/profiles'&&query().get('window')==='14'?'?window=14':''));
}
function tooltip(e){const k=e.target.closest('[data-tip]');if(k){const r=stage.getBoundingClientRect();showTip(k.dataset.tip,(e.clientX-r.left)*space.width/r.width,(e.clientY-r.top)*space.height/r.height)}}
story.addEventListener('pointermove',tooltip);story.addEventListener('pointerout',e=>{if(e.target.closest('[data-tip]'))showTip()});
document.addEventListener('click',e=>{
  tooltip(e);const id=e.target.closest('[data-do]')?.dataset.do;
  if(e.target.closest('a[href^="#/"]')&&sheet.open)sheet.close();
  if(!id)return;
  if(id==='resid')change('view',query().get('view')==='residual'?null:'residual');
  else if(id==='retry')render();else if(id==='mean')change('view',query().get('view')==='routines'?null:'routines');
  else if(id==='resume'){go(lastChapter[current.startsWith('routines/')?1:2])}
  else if(id==='back'){sheet.close();move(-1)}else resourceAction(id);
});
document.addEventListener('change',e=>{const key=e.target.dataset.set;if(key)change(key,e.target.value)});
window.addEventListener('keydown',e=>{
  if(sheet.open||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('select,input,button,summary'))return;
  if(['ArrowRight','ArrowDown','PageDown','ArrowLeft','ArrowUp','PageUp'].includes(e.key)){
    e.preventDefault();move(['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:-1);
  }else if(e.key==='Escape')showTip();else if(e.key.toLowerCase()==='m')resourceAction('menu');else if(e.key.toLowerCase()==='r')space.reset();
});
let cooldown=0,wheel=0,last=0;
window.addEventListener('wheel',e=>{
  if(sheet.open||e.ctrlKey||small()||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.target.closest('select'))return;
  const now=performance.now();if(now-last>160)wheel=0;last=now;if(now<cooldown)return;
  wheel+=e.deltaY*(e.deltaMode===1?20:1);if(Math.abs(wheel)>55){move(Math.sign(wheel));wheel=0;cooldown=now+870}
},{passive:true});
let touch;
stage.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
stage.addEventListener('touchend',e=>{
  if(!touch||sheet.open||document.body.scrollHeight>innerHeight+2)return;
  const dy=touch.clientY-e.changedTouches[0].clientY;
  if(Math.abs(dy)>75&&Math.abs(dy)>1.5*Math.abs(touch.clientX-e.changedTouches[0].clientX))move(Math.sign(dy));touch=null;
},{passive:true});
window.addEventListener('hashchange',()=>render());
// Draw the actual first view even before the GPU is available. Keep the lightweight
// pre-rendered frame until a non-zero live stage has painted and the basemap can replace it.
function revealOpening(turns){
  const cover=document.querySelector('#first-frame');if(!cover)return;
  const posterFull=document.querySelector('#first-frame .poster-full');
  if(posterFull){
    const fullImg=new Image();fullImg.src='media/opening.webp';
    const setPosterLoaded=()=>posterFull.classList.add('loaded');
    if(fullImg.decode)fullImg.decode().then(setPosterLoaded).catch(setPosterLoaded);
    else fullImg.onload=setPosterLoaded;
  }
  const map=document.querySelector('#ground .ground-preview')||document.querySelector('#ground img:not([hidden])');
  const transition=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(turns!==version||!stage.clientWidth||!stage.clientHeight)return;
    cover.classList.add('ready');setTimeout(()=>cover.remove(),360);
  }));
  if(map?.decode){
    // The arc layer is self-contained. A stalled map must not trap the reader behind the poster.
    Promise.race([map.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,750))]).then(transition);
  }else transition();
}
function prefetchPensacola(){
  ['media/pensacola-hd-preview.webp','media/pensacola-hd.webp'].forEach(src=>{
    const link=document.createElement('link');link.rel='prefetch';link.as='image';link.href=src;document.head.appendChild(link);
  });
  if(space.preloadCity)space.preloadCity('pensacola');
}
if('requestIdleCallback' in window){
  window.addEventListener('load',()=>requestIdleCallback(prefetchPensacola,{timeout:2000}));
}else{
  window.addEventListener('load',()=>setTimeout(prefetchPensacola,1000));
}
let resizing,started=false;
function fit(){
  if(!stage.clientWidth||!stage.clientHeight)return;
  if(started&&space.width===stage.clientWidth&&space.height===stage.clientHeight)return;
  sizeStage();render(started);started=true;
}
function scheduleFit(){cancelAnimationFrame(resizing);resizing=requestAnimationFrame(fit)}
if(typeof ResizeObserver==='function')new ResizeObserver(scheduleFit).observe(stage);
window.addEventListener('resize',scheduleFit);
window.addEventListener('pageshow',()=>{scheduleFit();if(started)space.refresh()});
window.addEventListener('load',scheduleFit);
fit();
