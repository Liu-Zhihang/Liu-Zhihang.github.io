// Separate county frames share a camera and a pp scale, not a continuous physical plane.
const regions=(()=>{
  const groups=[[0,1,3],[2,4,5],[6,7,8],[9,2,6]];
  const names=['Houston','Dallas','Fort Worth','San Antonio','New Orleans Metro','Corpus Christi','Mobile','Long Island','Detroit Metro','Salt Lake City'];
  function selection(){return groups[Number(query().get('regions'))]||groups[0]}
  function draw(){
    const picks=selection(),m=small();
    const options=groups.map((g,j)=>[j,g.map(i=>names[i]).join(' · ')]);
    const links=picks.map((i,j)=>{
      const info=atlas[i];
      const location=info.name.match(/\((.+)\)/)[1];
      return `<a href="#/routines/explore?county=${info.key}" class="county-link" style="--col:${j}"><b>${names[i]} ↗</b><span>${location} · ${info.n} ${t('tracts','区')}</span><small>${info.event}</small></a>`;
    }).join('');
    story.classList.add('region-bridge');
    story.innerHTML=header(0,false,'01　/　02')+`<div class="bridge"><p class="kicker">From trip distances to everyday routines</p><h2>${t('If a citywide total can hide where people go, what can a neighbourhood average hide?','如果城市总量会掩盖居民的去向，那么社区均值又会掩盖什么？')}</h2></div>${links}<div class="region-select">${choose('regions',options,groups.indexOf(picks),'Compare county cases')}</div><div class="region-scale">${t('Predicted decline vs county mean · pp','相对县均值的预测降幅 · 百分点')}<div class="keys">${keyPair(t('Larger','更大'),t('Smaller','更小'))}</div></div><footer><span></span>${action(t('Continue to everyday routines','进入日常出行习惯'),'routines/open')}</footer>`;
    let rise=reduced.matches?1:0;
    space.mount(()=>{
      picks.forEach((i,j)=>{
        const x=m?space.width*.34:space.width*(j+.5)/3;
        const y=m?space.height*(.345+.192*j):space.height*.518;
        const width=m?Math.min(space.width*.56,space.height*.267):Math.min(space.width*.27,space.height*.51);
        const gain=(m?width/28:Math.min(space.width*.013,space.height*.022));
        space.relief(atlas[i].key,'compare',1,[],[x,y,width,m?23:Math.min(42,48*space.height/space.width),-11,gain,j,rise]);
      });
    });
    if(!reduced.matches)tween(2060,p=>{rise=1-Math.cbrt(Math.max(0,1-p));space.refresh()});
  }
  return {selection,draw};
})();
