// Geographic context only. Chart axes are never transformed by the perspective camera.
const geography = (() => {
  const layer=document.querySelector('#geography'), image=layer.querySelector('img');
  const canvas=layer.querySelector('canvas'), pen=canvas.getContext('2d');
  let cache='', active='';

  function harris(w,h){
    const size=`${w}:${h}`;
    if(size===cache)return;
    cache=size;
    const resolution=Math.min(2,Math.sqrt(7700000/(w*h)));canvas.width=w*resolution;canvas.height=h*resolution;pen.setTransform(resolution,0,0,resolution,0,0);
    const span=Math.max(1.52*w,1.96*h), focal=span*.95;
    const yaw=-.23, elevation=.64;
    const co=Math.cos(yaw),si=Math.sin(yaw),ca=Math.cos(elevation),sa=Math.sin(elevation);
    function project([x,y],z){
      const u=(co*x-si*y)*span/10000,v=(si*x+co*y)*span/10000;
      const scale=focal/(focal+ca*v-sa*z);
      return [w*.51+scale*u,h*.36-scale*(v*sa+z*ca)];
    }
    // Same real 2019 tract rings and signed height field as in the FFR opening.
    // Draw the distant polygons first; unsupported areas remain simple ground outlines.
    const depth=f=>si*f[2][0]+co*f[2][1];
    if(window.countyFrame){
      pen.strokeStyle='#8294a1';pen.lineWidth=1.4;
      for(const ring of countyFrame.harris){
        pen.beginPath();for(let i=0;i<ring.length;i+=2)pen.lineTo(...project([ring[i],ring[i+1]],0));pen.stroke();
      }
    }
    pen.lineWidth=1.08;
    const features=maps.harris.features.slice().sort((a,b)=>depth(b)-depth(a));
    pen.lineJoin='round';pen.lineWidth=.95;
    for(const [,v,,vertices,rings] of features){
      const z=v?v[1]*span*.0045:0;
      const outline=new Path2D(),walls=new Path2D();
      for(const ring of rings){
        ring.forEach((idx,i)=>{
          const top=project(vertices[idx],z);
          if(!i)outline.moveTo(...top);else outline.lineTo(...top);
          if(Math.abs(z)>1.2){
            const base=project(vertices[idx],0), next=vertices[ring[(i+1)%ring.length]];
            walls.moveTo(...base);walls.lineTo(...top);walls.lineTo(...project(next,z));walls.lineTo(...project(next,0));walls.closePath();
          }
        });outline.closePath();
      }
      pen.fillStyle='rgba(89,110,124,.42)';pen.fill(walls);
      pen.fillStyle='rgba(249,249,247,.94)';pen.fill(outline,'evenodd');
      pen.strokeStyle=v?'#485961':'#87939a';pen.stroke(outline);
    }
  }
  function show(route){
    active=route;layer.hidden=!route;
    if(!route)return;
    const county=route.startsWith('routines/');
    const city=county?'Harris County':route==='distances/models'?'Pensacola':'Detroit';
    layer.dataset.kind=county?'tracts':'streets';
    canvas.hidden=!county;image.hidden=county;
    if(county)harris(space.width,space.height);
    else{
      const src=`data/${city.toLowerCase()}-day.webp`;
      if(image.getAttribute('src')!==src)image.src=src;
      const side=Math.max(space.width*2.04,space.height*3.39);
      const camera=route==='distances/contexts'?14:city==='Pensacola'?9:-10;
      image.style.cssText=`width:${side}px;height:${side}px;left:${space.width*(city==='Pensacola'?.41:.50)-side/2}px;top:${space.height*.43-side/2}px;transform:perspective(${side*.56}px) rotateX(56deg) rotateZ(${camera}deg)`;
    }
    const guide=document.createElement('div');guide.className='map-note';
    guide.textContent=t(`Backdrop · ${city} ${county?'tracts':'streets'}`,`地理底图 · ${city} ${county?'普查区':'街道'}`);
    guide.title=t('Geographic reference only. Plot coordinates are not locations.','仅作地理参照，图表坐标不代表地理位置。');
    document.querySelector('#story').append(guide);
    layer.style.transform='';
  }
  // Slight camera parallax stays behind the protected, high-contrast analysis area.
  document.querySelector('#stage').addEventListener('pointermove',e=>{
    if(!active||reduced.matches||e.pointerType!=='mouse'||space.width<950)return;
    layer.style.transform=`translate3d(${(e.clientX/innerWidth-.5)*18}px,${(e.clientY/innerHeight-.5)*9}px,0)`;
  });
  return {show};
})();
