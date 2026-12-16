// The browser projects the observed grid endpoints and the actual tract meshes on every camera change.
const space = (() => {
  const surface=document.querySelector('#terrain'), overlay=document.querySelector('#draw');
  const surround=document.querySelector('#surround'), backdrop=surround.getContext('2d');
  let gl=null,attempted=false; // The opening never waits on GPU setup.
  const ctx=overlay.getContext('2d');
  const ground=[...document.querySelectorAll('#ground img')];
  const blue='#429af5', rose='#f65080', rad=Math.PI/180;
  const peak=Math.max(...Object.values(networks).flatMap(d=>d.arcs.map(a=>Math.abs(a[4]))));
  let w,h,ratio,angle=0,pitch=0,zoom=1,drag=null,marks=[],camera,custom,frame,ticket;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mobile=()=>w<950;
  function resize(width,height){
    w=width; h=height; ratio=Math.min(2,Math.max(1,devicePixelRatio),Math.sqrt(7500000/(w*h)));
    overlay.width=Math.round(w*ratio);overlay.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);backdrop.setTransform(ratio,0,0,ratio,0,0);flow.resize(w,h,ratio);
  }
  function clean(){
    flow.clear();ctx.clearRect(0,0,w,h);marks=[];camera=null;
    surround.hidden=true;surface.hidden=true;ground.forEach(el=>el.hidden=true);
  }
  function network(city,view,i=0,progress=1){
    const small=mobile(),dual=view==='dual',open=view==='open',home=view==='home';
    const plane=ground[i],map=networks[city];
    const aspect=w/h, tall=aspect<1.32;
    const cityGain=city==='detroit'?1:.36;
    const look={
      home:[w*.495,h*.599,Math.max(w*1.12,h*1.70),clamp(36/aspect,12,36),12,h*1.28],
      open:[w*(tall?.71:.678),h*.546,Math.max(w*.99,h*1.37),clamp(43/aspect,14,40),-18,h*1.48],
      dual:[w*(i?.75:.25),h*.507,Math.min(w*(i?.396:.478),h*(i?.84:.94)),clamp(58/aspect,20,46),10,h*.297],
      atlas:[w*(tall?.71:.66),h*.515,Math.max(w*.72,h*.94),clamp(48/aspect,16,40),12,h*1.04*cityGain]
    };
    const compact=[w*.5,h*(home?.525:open?.56:view==='atlas'?.45:.51),Math.max(w*1.3,h*.72),clamp(32/Math.max(.65,aspect),22,45),12,Math.min(h*.46,w*.97)*(city==='detroit'?1:.42)];
    let [cx,cy,width,elev,yaw,gain]=small?compact:look[view];
    if(progress<1&&!small){
      const start=open?look.home:i?[w*1.34,h*.52,w*.42,39,10,h*.29]:look.open;
      [cx,cy,width,elev,yaw,gain]=[cx,cy,width,elev,yaw,gain].map((v,j)=>start[j]+(v-start[j])*progress);
    }
    const a=rad*clamp(elev+pitch,10,84),b=rad*(yaw+angle),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const focal=Math.max(width*1.82,h*1.4);
    width*=zoom;gain*=zoom;
    // Image north is -Y in CSS. Perspective and origin match the arc projector below.
    plane.hidden=false;
    if(plane.dataset.city!==city){plane.src=`data/${city}-night.webp`;plane.dataset.city=city}
    const span=width*1.75;
    Object.assign(plane.style,{width:span+'px',height:span/1.2+'px',left:(cx-span/2)+'px',top:(cy-span/2.4)+'px',transform:`perspective(${focal}px) rotateX(${90-a/rad}deg) rotateZ(${-b/rad}deg)`});
    // Fade at the type zones, without a rectangular crop around the data.
    overlay.style.maskImage=small?(view==='atlas'?'linear-gradient(transparent 19%,black 28% 53%,transparent 63%)':'linear-gradient(transparent 22%,black 37% 65%,transparent 79%)'):dual?'linear-gradient(transparent 17%,black 29% 67%,transparent 79%)':'linear-gradient(transparent 3%,black 23% 81%,transparent 100%)';
    const protect=!small&&(view==='atlas'||open);
    if(protect)overlay.style.maskImage+=`,linear-gradient(to right,transparent ${tall?30:20}%,black ${tall?48:37}%)`;
    const lo=dual&&i?w/2:0,hi=dual&&!i?w*(1-progress/2):w;
    const top=0,btm=h;
    ctx.save();ctx.beginPath();ctx.rect(lo,top,hi-lo,btm-top);ctx.clip();
    const paths=[new Path2D(),new Path2D()], tracks=[];
    // Secondary ground projection of the exact same endpoints. Never create an extra OD pair.
    const dense=home||open, chords=[new Path2D(),new Path2D()];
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
      if(dense){
        const end=xy.length-2;
        chords[sign].moveTo(xy[0],xy[1]);chords[sign].lineTo(xy[end],xy[end+1]);
      }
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
      tracks.push({xy,tint:sign,bright,dense,radius:glowScale*Math.sqrt(bloom)*(bright?8.6+weight*6:5.5),offset:(j*.61803398875)%1,hop:flow.depth(city,j),weight});
    }
    ctx.globalCompositeOperation='lighter';
    if(dense)chords.forEach((path,sign)=>{
      ctx.strokeStyle=sign?rose:blue;ctx.lineWidth=small?.67:.92;ctx.globalAlpha=small?.27:.34;ctx.stroke(path);
    });
    paths.forEach((path,n)=>{
      ctx.strokeStyle=n?rose:blue;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8*ratio;ctx.globalAlpha=.36*bloom;ctx.lineWidth=2.4*glowScale;ctx.stroke(path);
      ctx.shadowBlur=0;ctx.globalAlpha=.58*bloom;ctx.lineWidth=.66*glowScale;ctx.strokeStyle=n?'#ff7f99':'#599eff';ctx.stroke(path);
    });ctx.restore();
    flow.add([lo,top,hi-lo,btm-top],tracks,overlay.style.maskImage);
  }
  // One VBO per active county. Heights interpolate on GPU, with no change of camera or colour scale.
  let program,buffer,count,loaded,params,transform;
  let buffers=new WeakMap(),particles=new WeakMap(),progress=1;
  surface.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;refresh()});
  surface.addEventListener('webglcontextrestored',()=>{
    buffers=new WeakMap();particles=new WeakMap();loaded=null;attempted=false;refresh();
  });
  function initTerrain(){
    if(attempted)return;
    attempted=true;
    try{
      gl=surface.getContext('webgl2',{alpha:true,antialias:false});
      if(!gl)return;
      setupShader();
    }catch(err){
      console.warn('Using projected particle fallback:',err.message);gl=null;
    }
  }
  function setupShader(){
    program=gl.createProgram();
    function attach(type,src){const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
    attach(gl.VERTEX_SHADER,`precision highp float;
      layout(location=0) in vec3 point; layout(location=1) in vec3 values; layout(location=2) in vec3 normal;
      uniform vec4 camera, lens; uniform vec3 origin;
      uniform float points,assembly,density;
      out float intensity;
      out float value,level; flat out float id,face;
      void main(){
        vec2 p=point.xy*lens.x;
        float u=dot(p,vec2(camera.x,-camera.y)),v=dot(p,camera.yx);
        value=mix(values.x,values.y,lens.w); level=point.z; id=values.z; face=normal.z;
        float z=value*level*lens.y;
        intensity=1.;gl_PointSize=1.;
        if(points>0.){
          // Seeded offsets disappear at the end. There is no spatial jitter in the final shape.
          float f=smoothstep(0.,1.,assembly*1.45-normal.y*.45);
          float spread=(1.-f)*(1.-f);
          float a=normal.x*6.283185+spread*1.7;
          u+=cos(a)*spread*lens.x*.35*(.1+normal.y);
          v+=sin(a)*spread*lens.x*.26*(.1+normal.y);
          z=mix((normal.y-.5)*lens.x*.46,z,f);
          float peak=max(.0001,max(abs(values.x),abs(values.y)));
          float sparse=face<.5?smoothstep(normal.x-.06,normal.x+.01,abs(value)/peak):1.;
          intensity=sparse*(.44+.56*f)*(.56+.61*normal.y);
          gl_PointSize=max(2.,density*((face>1.5?4.9:4.1)+1.8*normal.x));
        }
        vec2 pos=origin.xy+vec2(u,-v*camera.z-z*camera.w);
        gl_Position=vec4(pos.x/lens.z*2.-1.,1.-pos.y/origin.z*2.,(v*camera.w-z*camera.z)/3000.-((face>1.&&face<1.5)||face>4.5?.00015:0.),1.);
        if(points>0.)gl_Position.z-=.0025;
      }`);
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      in float value,level;flat in float id,face;uniform float picking,focus,points,glowGain;in float intensity;
      out vec4 frag;
      void main(){
        if(picking>0.){frag=vec4(mod(id,256.)/255.,floor(id/256.)/255.,0.,1.);return;}
        bool focused=(abs(focus-id)<.25 && id>0.);
        vec3 tint=value>0.?vec3(.259,.604,.96):vec3(.965,.314,.502);
        float k=pow(min(abs(value)/3.4,1.),.67);
        if(points>0.){
          vec2 d=gl_PointCoord*2.-1.;float rr=dot(d,d);
          if(rr>=1.||intensity<.01)discard;
          float core=exp(-rr*20.);float halo=.16*exp(-rr*3.7);
          float strength=face<.5?(.28+.47*level):face>1.5?.78:.95;
          float br=(core+halo)*strength*intensity*(.60+.59*k)*glowGain;
          vec3 colour=mix(tint,vec3(.94,.98,1.),focused?.75:core*(face>1.5?.52:.23));
          frag=vec4(colour*br,br);return;
        }
        // Opaque triangles for supported tracts are used only for GPU picking.
        if(face<3.5)discard;
        vec3 col=face>4.5?vec3(.19,.24,.30):mix(vec3(.029,.038,.054),vec3(.12,.15,.20),step(12.,mod(gl_FragCoord.x-gl_FragCoord.y,14.)));
        frag=vec4(col,1.);
      }`);
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    params=Object.fromEntries(['camera','lens','origin','picking','focus','points','assembly','density','glowGain'].map(n=>[n,gl.getUniformLocation(program,n)]));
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
    gl.uniform1f(params.points,0);gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES,0,count[0]);gl.drawArrays(gl.LINES,count[0],count[1]);
    if(pick)return;
    // A depth-only pass occludes rear roofs in the settled view. No solid estimate colour is written.
    if(progress>=.69){
      gl.colorMask(false,false,false,false);gl.uniform1f(params.picking,1);
      gl.drawArrays(gl.TRIANGLES,0,count[0]);
      gl.colorMask(true,true,true,true);gl.uniform1f(params.picking,0);
    }
    // Only missing data use the hatched base. Draw luminous surfaces as real point primitives.
    const samples=dust.sample(loaded,width);
    if(!particles.has(samples)){
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.bufferData(gl.ARRAY_BUFFER,samples.points,gl.STATIC_DRAW);
      for(let j=0;j<3;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,36,12*j)}
      particles.set(samples,vao);
    }
    gl.bindVertexArray(particles.get(samples));gl.uniform1f(params.points,1);
    gl.uniform1f(params.assembly,progress);gl.uniform1f(params.density,ratio*clamp(width/samples.size,.63,1.56));
    if(progress<.69)gl.disable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);gl.depthMask(false);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.uniform1f(params.glowGain,1);gl.drawArrays(gl.POINTS,0,samples.points.length/9);
    // Translucent rear particles preserve the negative part of the surface behind the zero plane.
    if(progress>=.69){
      gl.depthFunc(gl.GREATER);gl.uniform1f(params.glowGain,1-.79*clamp((progress-.69)/.3,0,1));
      gl.drawArrays(gl.POINTS,0,samples.points.length/9);
    }
    gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.bindVertexArray(buffers.get(loaded).vao);

  }
  function relief(id,view,mix=1,focus=[],lens=null){
    if(surface.width!==overlay.width||surface.height!==overlay.height){
      for(const c of [surface,surround]){c.width=overlay.width;c.height=overlay.height}
      backdrop.setTransform(ratio,0,0,ratio,0,0);
    }
    initTerrain();progress=lens?.[7]??1;
    const features=maps[id].features;
    const tall=w/h<1.25;
    const size=Math.min(w*(tall?.71:.75),h*1.36);
    let [cx,cy,width,elev,yaw,gain]=mobile()?
      [w*.49,h*(view==='pair'?.456:view==='atlas'?.457:view==='open'?.542:.565),Math.min(w*.95,h*.69),34,-10,Math.min(w*.041,h*.024)]:
      view==='pair'?[w*.51,h*.526,Math.min(w*.49,h*.74),52,36,Math.min(w*.012,h*.019)]:
      view==='atlas'?[w*.641,h*.492,size,clamp(56*h/w,22,47),19,Math.min(w*.029,h*.045)]:
      [w*(tall?.655:.625),h*.508,size,clamp(45*h/w,14,41),-13,Math.min(w*.039,h*.058)];
    if(lens)[cx,cy,width,elev,yaw,gain]=lens;
    if(view==='atlas'){width*=.95;gain*=.76}
    const a=rad*clamp(elev+pitch,10,89),b=rad*(yaw+angle),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    width*=zoom;gain*=zoom/Math.cos(elev*rad);
    const project=([x,y],z=0)=>[cx+(x*cb-y*sb)*width/10000,cy-(y*cb+x*sb)*width/10000*sa-z*gain*ca];
    const height=f=>f[1]?f[1][0]*(1-mix)+f[1][1]*mix:0;
    transform={cb,sb,sa,ca,cx,cy,width,gain,mix,selected:features.findIndex(f=>f[0]===focus[0])+1};
    if(!lens && window.countyFrame?.[id]){
      surround.hidden=false;backdrop.clearRect(0,0,w,h);
      backdrop.strokeStyle='#30495c';backdrop.lineWidth=.88;
      for(const ring of countyFrame[id]){
        backdrop.beginPath();for(let i=0;i<ring.length;i+=2)backdrop.lineTo(...project([ring[i],ring[i+1]]));backdrop.stroke();
      }
      // Connect each estimated roof to its location on the zero plane. Unestimated tracts remain unlit.
      for(const f of features){
        if(!f[1])continue;
        const value=height(f),point=project(f[2]);
        backdrop.strokeStyle=value>0?'#429af548':'#f6508048';backdrop.beginPath();backdrop.moveTo(...point);backdrop.lineTo(...project(f[2],value));backdrop.stroke();
        flight.glow(backdrop,...point,2+Math.min(8,Math.abs(value)*2),value>0?blue:rose);
      }
    }
    camera={project,height,features};
    if(gl){surface.hidden=false;upload(features);paint(false,!!lens?.[6])}
    else{
      dust.cpu(ctx,features,project,mix,progress,width);
      for(const f of features)if(f[1])marks.push([...project(f[2],height(f)),f]);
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
