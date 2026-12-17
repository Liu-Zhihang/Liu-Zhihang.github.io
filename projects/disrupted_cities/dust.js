// Rendering samples, not residents. Positions come from the supplied triangle mesh and ring edges.
// Use a repeatable sequence so the same specks stay attached when the camera or prediction changes.
const dust=(()=>{
  const cache=new WeakMap();
  const fract=v=>v-Math.floor(v);
  function sample(features,span){
    const size=span<515?520:span<820?920:1380;
    if(cache.get(features)?.size===size)return cache.get(features);
    const points=[],starts=[];
    features.forEach(([,value,anchor,vertices,rings,indices],index)=>{
      if(!value)return;
      const [mean,routine]=value;
      let sequence=1+index*371;
      // Fixed per-tract sequence, used only for surface sampling and sparkle intensity.
      let state=Math.imul(index+1,0x9e3779b1);
      const jitter=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296};
      function emit(x,y,z,kind){
        const seed=fract(++sequence*.75487766625);
        // The planar source is the same tract, not an invented trip. mu only gates its ground illumination.
        starts.push(anchor[0]/10000,anchor[1]/10000,value[2]/100);
        points.push(x/10000,y/10000,z,mean,routine,index+1,seed,fract(sequence*.56984029099),kind);
      }
      // Uniform area sampling in each constrained triangle respects holes and disconnected polygons.
      for(let j=0;j<indices.length;j+=3){
        const [ax,ay]=vertices[indices[j]], [bx,by]=vertices[indices[j+1]], [cx,cy]=vertices[indices[j+2]];
        const area=Math.abs((bx-ax)*(cy-ay)-(by-ay)*(cx-ax))/2e8;
        const n=Math.round(area*size*size*.54+fract(sequence*.97));
        for(let k=0;k<n;k++){
          const u=Math.sqrt((k+jitter())/n),v=fract(k*.61803398875+jitter()*.59);
          emit((1-u)*ax+u*((1-v)*bx+v*cx),(1-u)*ay+u*((1-v)*by+v*cy),1,1);
        }
      }
      for(const ring of rings){
        for(let i=0;i<ring.length;i++){
          const [x,y]=vertices[ring[i]],[x2,y2]=vertices[ring[(i+1)%ring.length]];
          const dx=x2-x,dy=y2-y,length=Math.hypot(dx,dy)*size/10000;
          const rim=Math.max(1,Math.round(length*1.28));
          for(let k=0;k<rim;k++)emit(x+dx*k/rim,y+dy*k/rim,1,2);
          // Allocate enough wall samples for either method; the shader thins them near zero.
          const n=Math.round(length*size*.0052*Math.max(Math.abs(mean),Math.abs(routine)));
          for(let k=0;k<n;k++){
            const u=(k+jitter())/n;
            emit(x+dx*u,y+dy*u,jitter(),0);
          }
        }
      }
    });
    const data={size,points:new Float32Array(points),starts:new Float32Array(starts)};cache.set(features,data);return data;
  }
  // CPU fallback has the same positions and signed heights. Cache tiny radial sprites per colour.
  const dots=new Map();
  function sprite(positive){
    if(!dots.has(positive)){
      const img=document.createElement('canvas');img.width=img.height=16;
      const c=img.getContext('2d'),g=c.createRadialGradient(8,8,0,8,8,8);
      const color=positive?'#429af5':'#f65080';
      g.addColorStop(0,'#f3faff');g.addColorStop(.24,color);g.addColorStop(.55,color+'48');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,16,16);dots.set(positive,img);
    }return dots.get(positive);
  }
  let hatch;
  function cpu(c,features,project,mix,progress,width){
    if(!hatch){
      const tile=document.createElement('canvas');tile.width=tile.height=9;
      const brush=tile.getContext('2d');brush.strokeStyle='#253548';brush.beginPath();brush.moveTo(0,9);brush.lineTo(9,0);brush.stroke();
      hatch=c.createPattern(tile,'repeat');
    }
    const {points:p,size}=sample(features,width);c.save();
    for(const f of features){
      if(f[1])continue;
      c.beginPath();
      for(const ring of f[4]){ring.forEach((i,k)=>c[k?'lineTo':'moveTo'](...project(f[3][i])));c.closePath()}
      c.fillStyle=hatch;c.fill('evenodd');c.lineWidth=.68;c.strokeStyle='#29374a';c.stroke();
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<p.length;i+=18){
      const v=p[i+3]*(1-mix)+p[i+4]*mix,seed=p[i+6],kind=p[i+8];
      if(kind===0&&seed>Math.abs(v)/Math.max(.0001,Math.abs(p[i+3]),Math.abs(p[i+4])))continue;
      const f=Math.min(1,Math.max(0,progress*1.45-p[i+7]*.45)),k=(1-f)**2;
      const [x,y]=project([(p[i]+k*(seed-.5)*.53)*10000,(p[i+1]+k*(p[i+7]-.5)*.53)*10000],v*p[i+2]*(1-k));
      const r=Math.max(1.1,Math.min(width/size,1.2)*(kind===2?2:1.7)*(.8+seed*.55));
      c.globalAlpha=(kind===0?.08+p[i+2]*.12:kind===2?.44:.46)*(.4+.6*f);
      c.drawImage(sprite(v>0),x-r,y-r,r*2,r*2);
    }
    c.restore();
  }
  return {sample,cpu};
})();
