// The browser projects the observed grid endpoints and the actual tract meshes on every camera change.
const space = (() => {
  const surface=document.querySelector('#terrain'), overlay=document.querySelector('#draw');
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true});
  const ctx=overlay.getContext('2d');
  const ground=[...document.querySelectorAll('#ground img')];
  const blue='#429af5', rose='#f65080', rad=Math.PI/180;
  const peak=Math.max(...Object.values(networks).flatMap(d=>d.arcs.map(a=>Math.abs(a[4]))));
  let w,h,ratio,angle=0,pitch=0,zoom=1,drag=null,marks=[],camera,custom,frame,ticket;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mobile=()=>w<760;
  function resize(width,height){
    w=width; h=height; ratio=Math.min(2,Math.max(1,devicePixelRatio));
    for(const c of [surface,overlay]){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
    ctx.setTransform(ratio,0,0,ratio,0,0);flow.resize(w,h,ratio);
  }
  function clean(){
    flow.clear();ctx.clearRect(0,0,w,h);marks=[];camera=null;
    surface.hidden=true;ground.forEach(el=>el.hidden=true);
  }
  function network(city,view,i=0,progress=1){
    const small=mobile(),dual=view==='dual',open=view==='open',home=view==='home';
    const plane=ground[i],map=networks[city];
    let [cx,cy,width,elev,yaw,gain]=small?[w*.5,h*(home?.54:open?.59:view==='atlas'?.448:.51),w*1.06,38,12,city==='detroit'?387:163]:
      home?[710,527,1280,25,12,1060]:open?[960,496,1280,34,-18,1340]:dual?[i?1080:354,456,i?548:650,39,10,265]:[930,480,998,32,12,city==='detroit'?940:325];
    if(progress<1&&!small){
      const start=open?[710,527,1280,25,12,1060]:i?[1910,466,605,39,10,265]:[960,496,1280,34,-18,1340];
      [cx,cy,width,elev,yaw,gain]=[cx,cy,width,elev,yaw,gain].map((v,j)=>start[j]+(v-start[j])*progress);
    }
    const a=rad*clamp(elev+pitch,12,84),b=rad*(yaw+angle),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const focal=small?w*2.6:2350;
    width*=zoom;gain*=zoom;
    // Image north is -Y in CSS. Perspective and origin match the arc projector below.
    plane.hidden=false;
    if(plane.dataset.city!==city){plane.src=`data/${city}.webp`;plane.dataset.city=city}
    Object.assign(plane.style,{width:width+'px',height:width/1.2+'px',left:(cx-width/2)+'px',top:(cy-width/2.4)+'px',transform:`perspective(${focal}px) rotateX(${90-a/rad}deg) rotateZ(${-b/rad}deg)`});
    overlay.style.maskImage=view==='atlas'&&small?'linear-gradient(transparent 20%,black 27%,black 54%,transparent 62%)':small?'linear-gradient(transparent 25%, black 39%,black 67%,transparent 76%)':dual?'linear-gradient(transparent 22%,black 29%,black 67%,transparent 75%)':'linear-gradient(transparent 8%,black 25%,black 78%,transparent 89%)';
    const protect=!small&&(view==='atlas'||open);
    if(protect) overlay.style.maskImage+=',linear-gradient(to right,transparent 26%,black 36%)';
    const lo=dual?(i?720:0):protect?376:0,hi=dual&&!i?1440-720*progress:w;
    const top=small?h*(home?.295:view==='atlas'?.217:.293):home?223:dual?202:85,btm=small?h*(view==='atlas'?.61:.755):dual?668:796;
    ctx.save();ctx.beginPath();ctx.rect(lo,top,hi-lo,btm-top);ctx.clip();
    const paths=[new Path2D(),new Path2D()], tracks=[];
    const glowScale=small||dual?.73:1;
    // Many Pensacola links converge near the waterfront. Keep the common area/height
    // mapping, but soften the additive bloom there so crossings retain their colour.
    const bloom=city==='pensacola'?.58:1;
    for(let j=map.arcs.length-1;j>=0;j--){
      const [x0,y0,x1,y1,pp]=map.arcs[j],r=Math.abs(pp)/peak,sign=pp>0?0:1;
      const bright=j<180, samples=drag?16:bright?56:28;
      const path=new Path2D(), xy=new Float32Array((samples+1)*2);
      // Preserve the common zero and ordering while giving smaller measured changes legible relief.
      const lift=gain*Math.pow(r,.72)*(dual||city==='pensacola'?1:.69);
      const color=sign?rose:blue,datum={city,pp,edge:j};
      for(let k=0;k<=samples;k++){
        const t=k/samples,X=x0+(x1-x0)*t,Y=y0+(y1-y0)*t;
        const v=(Y*cb+X*sb)*width,z=4*t*(1-t)*lift,s=focal/(focal+v*ca-z*sa);
        const x=cx+s*(X*cb-Y*sb)*width,y=cy-s*(v*sa+z*ca);
        xy[k*2]=x;xy[k*2+1]=y;
        if(!k)path.moveTo(x,y);else path.lineTo(x,y);
        if(k%3===0&&x>=lo&&x<=hi&&y>=top&&y<=btm)marks.push([x,y,datum]);
      }
      const weight=Math.sqrt(r);
      ctx.strokeStyle=color;
      ctx.globalAlpha=bright?.95:Math.min(.60,.29+weight*1.58);
      ctx.lineWidth=(bright?1.18+2*weight:.74+weight*1.6)*glowScale;
      ctx.stroke(path);
      if(bright)paths[sign].addPath(path);
      // Dotted traces are additional samples of these curves, not extra OD records.
      if(!drag&&!dual){
        ctx.globalAlpha=bright?.76:.54;ctx.fillStyle=sign?'#ff99bc':'#79c8ff';
        for(let k=2;k<samples;k+=bright?3:4){
          const size=glowScale*(bright?1.55:1.15);
          ctx.fillRect(xy[2*k]-size/2,xy[2*k+1]-size/2,size,size);
        }
      }
      ctx.fillStyle=color;
      for(const idx of [0,2*samples]){
        ctx.beginPath();ctx.arc(xy[idx],xy[idx+1],glowScale*(bright?1.48+weight:.78),0,Math.PI*2);ctx.fill();
      }
      tracks.push({xy,tint:sign,bright,radius:glowScale*Math.sqrt(bloom)*(bright?8.6+weight*6:5.5),offset:(j*.61803398875)%1});
    }
    ctx.globalCompositeOperation='lighter';
    paths.forEach((path,n)=>{
      ctx.strokeStyle=n?rose:blue;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8*ratio;ctx.globalAlpha=.36*bloom;ctx.lineWidth=2.4*glowScale;ctx.stroke(path);
      ctx.shadowBlur=0;ctx.globalAlpha=.58*bloom;ctx.lineWidth=.66*glowScale;ctx.strokeStyle=n?'#ff7f99':'#599eff';ctx.stroke(path);
    });ctx.restore();
    flow.add([lo,top,hi-lo,btm-top],tracks,overlay.style.maskImage);
  }
  // One VBO per active county. Heights interpolate on GPU, with no change of camera or colour scale.
  let program,buffer,count,loaded,params,transform;
  const buffers=new WeakMap();
  if(gl){
    program=gl.createProgram();
    function attach(type,src){const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
    attach(gl.VERTEX_SHADER,`precision highp float;
      layout(location=0) in vec3 point; layout(location=1) in vec3 values; layout(location=2) in vec3 normal;
      uniform vec4 camera, lens; uniform vec3 origin;
      out float value,level,shade; flat out float id,face;
      void main(){
        vec2 p=point.xy*lens.x;
        float u=dot(p,vec2(camera.x,-camera.y)),v=dot(p,camera.yx);
        value=mix(values.x,values.y,lens.w); level=point.z; id=values.z; face=normal.z;
        float z=value*level*lens.y;
        vec2 pos=origin.xy+vec2(u,-v*camera.z-z*camera.w);
        gl_Position=vec4(pos.x/lens.z*2.-1.,1.-pos.y/origin.z*2.,(v*camera.w-z*camera.z)/3000.-((face>1.&&face<1.5)||face>4.5?.00015:0.),1.);
        shade=dot(normal.xy,vec2(-.75*camera.x-.42*camera.y,.75*camera.y-.42*camera.x));
      }`);
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      in float value,level,shade;flat in float id,face;uniform float picking,focus;
      out vec4 frag;
      void main(){
        if(picking>0.){frag=vec4(mod(id,256.)/255.,floor(id/256.)/255.,0.,1.);return;}
        bool focused=(abs(focus-id)<.25 && id>0.);
        vec3 tint=value>0.?vec3(.259,.604,.96):vec3(.965,.314,.502);
        float k=pow(min(abs(value)/3.4,1.),.67);
        vec3 base=mix(vec3(.345,.396,.47),tint,.12+.88*k);
        vec3 col=base*(.55+.44*k)+vec3(.02,.03,.04);
        if(face<.5)col=base*(.32+.68*k)*(.37+.74*pow(clamp(level,0.,1.),1.5))*(.6+.21*shade);
        if(face>1.5)col=base*.87+.15;
        if(face>3.5)col=face>4.5?vec3(.19,.24,.30):mix(vec3(.029,.038,.054),vec3(.12,.15,.20),step(12.,mod(gl_FragCoord.x-gl_FragCoord.y,14.)));
        if(focused)col=face>1.5?vec3(1.):mix(col,vec3(1.),.21);
        frag=vec4(col,1.);
      }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    params=Object.fromEntries(['camera','lens','origin','picking','focus'].map(n=>[n,gl.getUniformLocation(program,n)]));
  }
  function upload(features){
    if(loaded===features)return;
    if(buffers.has(features)){
      const cached=buffers.get(features);count=cached.count;loaded=features;
      gl.bindVertexArray(cached.vao);return;
    }
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(let j=0;j<3;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,36,12*j)}
    const fill=[],edge=[];
    features.forEach((f,index)=>{
      const [,v,,vertices,rings,tri]=f;
      const add=(list,ix,height,face,nx=0,ny=0)=>list.push(vertices[ix][0]/10000,vertices[ix][1]/10000,height,v?.[0]||0,v?.[1]||0,v?index+1:0,nx,ny,v?face:face+3);
      for(const ix of tri)add(fill,ix,1,1);
      for(const ring of rings)ring.forEach((ix,j)=>{
        const next=ring[(j+1)%ring.length];add(edge,ix,1,2);add(edge,next,1,2);
        if(!v)return;
        const dx=vertices[next][0]-vertices[ix][0],dy=vertices[next][1]-vertices[ix][1],size=Math.hypot(dx,dy)||1;
        for(const n of [0,1,2,2,1,3])add(fill,n%2?next:ix,n>>1,0,dy/size,-dx/size);
      });
    });
    count=[fill.length/9,edge.length/9];loaded=features;
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(fill.concat(edge)),gl.STATIC_DRAW);
    buffers.set(features,{vao,count});
  }
  function paint(pick=false,append=false){
    const {cb,sb,sa,ca,cx,cy,width,gain,mix,selected}=transform;
    gl.viewport(0,0,surface.width,surface.height);gl.enable(gl.DEPTH_TEST);if(!append)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(params.camera,cb,sb,sa,ca);gl.uniform4f(params.lens,width,gain,w,mix);
    gl.uniform3f(params.origin,cx,cy,h);gl.uniform1f(params.picking,+pick);gl.uniform1f(params.focus,selected);
    gl.drawArrays(gl.TRIANGLES,0,count[0]);gl.drawArrays(gl.LINES,count[0],count[1]);
  }
  function relief(id,view,mix=1,focus=[],lens=null){
    const features=maps[id].features;
    let [cx,cy,width,elev,yaw,gain]=mobile()?[w*.49,h*(view==='pair'?.456:view==='atlas'?.457:view==='open'?.542:.565),w*.9,34,-10,w*.04]:
      view==='bridge'?[722,584,1129,20,-4,34]:view==='pair'?[735,475,627,57,36,17]:view==='atlas'?[916,466,896,44,19,40]:[897,448,998,31,-13,52];
    if(lens)[cx,cy,width,elev,yaw,gain]=lens;
    if(view==='atlas'){width*=.95;gain*=.76}
    const a=rad*clamp(elev+pitch,10,89),b=rad*(yaw+angle),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    width*=zoom;gain*=zoom/Math.cos(elev*rad);
    const project=([x,y],z=0)=>[cx+(x*cb-y*sb)*width/10000,cy-(y*cb+x*sb)*width/10000*sa-z*gain*ca];
    const height=f=>f[1]?f[1][0]*(1-mix)+f[1][1]*mix:0;
    transform={cb,sb,sa,ca,cx,cy,width,gain,mix,selected:features.findIndex(f=>f[0]===focus[0])+1};
    camera={project,height,features};
    if(gl){surface.hidden=false;upload(features);paint(false,!!lens?.[6])}
    else{
      // CPU projection for browsers with WebGL disabled. Sort faces from far to near.
      const order=features.slice().sort((f,g)=>(g[2][0]-f[2][0])*sb+(g[2][1]-f[2][1])*cb);
      for(const f of order){
        const z=height(f),v=f[3],col=z>0?blue:rose;
        for(const ring of f[4]){
          const top=ring.map(i=>project(v[i],z)),base=ring.map(i=>project(v[i]));
          ctx.fillStyle=col;ctx.globalAlpha=.26;
          if(f[1])for(let j=0;j<ring.length;j++){let n=(j+1)%ring.length;ctx.beginPath();for(const p of [base[j],base[n],top[n],top[j]])ctx.lineTo(...p);ctx.fill()}
          ctx.globalAlpha=1;ctx.beginPath();top.forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.strokeStyle=f[1]?col:'#354456';ctx.stroke();
          if(f[1]){ctx.globalAlpha=.5;ctx.fill();ctx.globalAlpha=1;marks.push([...project(f[2],z),f])}
        }
      }
    }
    if(lens){camera=null;return []}
    return focus.map(k=>{
      const f=features.find(r=>r[0]===k);if(!f)return null;
      const pos=project(f[2],height(f));
      ctx.strokeStyle='white';ctx.lineWidth=1.5;
      f[4].forEach(r=>{ctx.beginPath();r.forEach(i=>ctx.lineTo(...project(f[3][i],height(f))));ctx.closePath();ctx.stroke()});
      return pos;
    });
  }
  function closest(x,y){
    if(camera&&gl){
      paint(true);const pixel=new Uint8Array(4);gl.readPixels(Math.floor(x*ratio),surface.height-1-Math.floor(y*ratio),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);paint();
      return camera.features[pixel[0]+256*pixel[1]-1];
    }
    let dist=camera?640:150,hit;
    for(const [px,py,d] of marks){const e=(px-x)**2+(py-y)**2;if(e<dist){hit=d;dist=e}}
    return hit;
  }
  function refresh(){cancelAnimationFrame(ticket);ticket=requestAnimationFrame(()=>{clean();frame?.()})}
  function turn(dx,dy){angle+=dx;pitch=clamp(pitch+dy,-35,58);refresh()}
  function reset(){angle=pitch=0;zoom=1;refresh()}
  function locate(e){const r=overlay.getBoundingClientRect();return [(e.clientX-r.x)*w/r.width,(e.clientY-r.y)*h/r.height]}
  overlay.onpointerdown=e=>{if(!frame||e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:e.clientX,top:e.clientY};overlay.setPointerCapture(e.pointerId);overlay.classList.add('dragging')};
  overlay.onpointermove=e=>{
    if(!drag){if(frame&&!camera&&e.pointerType==='mouse')custom?.hover?.(closest(...locate(e)),...locate(e));return}
    if(Math.hypot(e.clientX-drag.start,e.clientY-drag.top)>4)drag.moved=true;
    if(drag.moved){turn((e.clientX-drag.x)*.31,(drag.y-e.clientY)*.22);drag.x=e.clientX;drag.y=e.clientY}
  };
  function end(e){const d=drag;drag=null;overlay.classList.remove('dragging');if(!d)return;if(d.moved)refresh();else if(e.type==='pointerup')custom?.click?.(closest(...locate(e)),...locate(e))}
  overlay.onpointerup=overlay.onpointercancel=end;overlay.onpointerleave=()=>custom?.hover?.();overlay.ondblclick=reset;
  overlay.onkeydown=e=>{if(!frame)return;const delta={ArrowRight:[10,0],ArrowLeft:[-10,0],ArrowUp:[0,6],ArrowDown:[0,-6]}[e.key];if(delta){e.preventDefault();e.stopPropagation();turn(...delta)}else if(e.key==='Home')reset();else if(['+','-','='].includes(e.key)){zoom=clamp(zoom*(e.key==='-'?.9:1.1),.72,1.38);refresh()}};
  function mount(fn,handlers={},preserve=false){
    cancelAnimationFrame(ticket);drag=null;custom=handlers;frame=fn;
    if(!preserve){angle=pitch=0;zoom=1}
    overlay.setAttribute('aria-label', 'Interactive projection. Drag to turn, use arrows to orbit, Home to reset. Open Menu for data tables.');
    overlay.style.maskImage='none';overlay.hidden=!fn;clean();fn?.();
  }
  return {network,relief,mount,resize,reset,refresh,ctx,closest,mark:(...m)=>marks.push(m),get yaw(){return angle},get pitch(){return pitch},get zoom(){return zoom},get width(){return w},get height(){return h},get gpu(){return !!gl}};
})();
