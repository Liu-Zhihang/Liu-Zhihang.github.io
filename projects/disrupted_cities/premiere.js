// Round 3: the same projection functions that place the SVG marks supply every landing point.
const premiere=(()=>{
  const {mix,ease,glow,trace}=flight;
  const tau=Math.PI*2;
  function start(draw,auto,labels,duration){
    story.classList.add('forming','unfold');
    story.insertAdjacentHTML('beforeend',flight.controls());
    flight.play({end:true,auto,duration,labels,lightStart:.51,lightEnd:.78,read:()=>{},draw(c,p){
      if(p===1)return;
      c.save();c.globalAlpha=1-ease((p-.935)/.065);draw(c,p);c.restore();
    }});
  }
  function ink(c,x,y,label,size,align='center'){
    c.save();c.font=`600 ${size}px "Avenir Next", Arial`;c.textAlign=align;c.fillStyle='#eef6ff';c.shadowColor='#020914';c.shadowBlur=6;c.fillText(label,x,y);c.restore();
  }
  function spark(c,x,y,r,color){
    glow(c,x,y,r,color);c.fillStyle=color;c.beginPath();c.arc(x,y,r*.22,0,tau);c.fill();
  }
  function flightPoint(a,b,t,lift){
    const bow=Math.sin(t*Math.PI);
    return [mix(a[0],b[0],t),mix(a[1],b[1],t)-lift*bow];
  }
  function week(lanes,auto){
    // Grid-pair shares are map context. The two curves use full-sample cutpoints,
    // not a reaggregation of the 900 displayed edges.
    start((c,p)=>{
      const m=small(),w=space.width,h=space.height,geo=flight.world(true);
      const mapFade=1-ease((p-.22)/.31),open=ease((p-.13)/.41),flat=ease((p-.46)/.44);
      if(mapFade>0)flight.base(c,geo,true,mapFade);
      lanes.forEach(({city,vals,activity,both,x,y},i)=>{
        const [mx,my]=footprint.sites[i?3:1],anchor=geo(mx,my),color=i?'#ff7fa8':'#65c7ff';
        const cx=m?w*.5:w*(i?.725:.275),cy=h*(m?(i?.65:.37):(i?.568:.485));
        const extent=m?Math.min(w*.75,h*.33):Math.min(w*.42,h*.78);
        const base=[mix(anchor[0],cx,ease(p/.27)),mix(anchor[1],cy,ease(p/.27))];
        if(mapFade>.001){
          const coast=networks[city];
          c.save();c.globalAlpha=mapFade;ink(c,base[0],base[1]+extent*.24+16,i?'Pensacola':'Detroit',m?12:18);
          const project=(u,v,z)=>{
            const size=extent*(.52+.48*ease(p/.165));
            const theta=(i?.15:-.17)+p*.32,dx=Math.cos(theta)*u-Math.sin(theta)*v,dy=Math.sin(theta)*u+Math.cos(theta)*v;
            const k=1/(1+.48*dy);
            return [base[0]+dx*k*size,base[1]-(dy*.36+z)*size*k];
          };
          const stride=m?3:1,peak=Math.abs(coast.arcs[0][4]);
          for(let j=0;j<coast.arcs.length;j+=stride){
            const [u,v,xx,yy,change]=coast.arcs[j],lift=.37*Math.pow(Math.abs(change)/peak,.64)*(1-open);
            const pt=t=>project(mix(u,xx,t),mix(v,yy,t),4*t*(1-t)*lift);
            c.strokeStyle=change>0?'#56baff':'#fb689a';c.globalAlpha=mapFade*(j<180?.65:.19);c.lineWidth=j<180?1.1:.7;
            c.beginPath();for(let k=0;k<=10;k++)c.lineTo(...pt(k/10));c.stroke();
            const f=(p*3+j*.618034)%1;
            if(j<180){c.globalAlpha=mapFade*.85;for(const dir of [f,1-f])spark(c,...pt(dir),m?3:5,c.strokeStyle)}
          }
          c.restore();
        }
        const tracks=both?[4,1]:[1];
        for(const col of tracks){
          const path=vals.map((row,j)=>{
            const f=j/(vals.length-1),v=row[col],depth=(i-.5)*.18+(col===4?-.062:0);
            const spread=m?.70:.62;
            const source=[base[0]+(f-.5)*extent*.66,base[1]-(activity?v*.002:v*.011)*extent];
            const deck=[w*(.5+spread*(f-.5)+depth*.45),h*(.55+depth-.105*(f-.5)-v*(activity?.004:.015))];
            const a=flightPoint(source,deck,open,h*.07),to=[x(row[0]),y(v)];
            const local=ease((p-.43-.065*f-.035*i)/.382);
            return flightPoint(a,to,local,h*.05);
          });
          c.save();c.globalAlpha*=ease((p-.13)/.16);
          const inkColor=p<.655?color:col===4?'#768998':'#243142';
          if(flat<.97){
            path.forEach((point,j)=>{
              c.save();c.globalAlpha*=.26*(1-flat);c.strokeStyle=inkColor;c.beginPath();c.moveTo(...point);c.lineTo(point[0],point[1]+vals[j][col]*h*(activity?.004:.015));c.stroke();c.restore();
            });
          }
          trace(c,path,ease((p-.12)/.28),inkColor,col===1?3.1:2,col===4?[5,5]:[]);
          c.globalAlpha*=1-ease((p-.74)/.18);for(const dot of path)spark(c,...dot,m?5:9,inkColor);
          c.restore();
        }
      });
    },auto,['Two cities','Profiles','Turning','Paper view'],4100);
  }
  function models(series,auto){
    start((c,p)=>{
      const w=space.width,h=space.height,m=small(),geo=flight.world(true);
      const fade=1-ease((p-.17)/.38),spread=ease(p/.38),rotate=ease((p-.3)/.55);
      if(fade>0)flight.base(c,geo,true,fade*.76);
      const angle=.55*(1-rotate),ca=Math.cos(angle),sa=Math.sin(angle);
      for(let i=4;i>=0;i--){
        const {points,color,style,alpha,name}=series[i];
        const move=ease((p-.35-.03*i)/.43),z=(i-2)*h*.092*(.72+.28*spread);
        const col=p<.65?['#f1f8ff','#ffbb58','#63afff','#6cd8bc','#c1d1e1'][i]:color;
        const project=(u,value)=>{
          const dx=(u-.5)*w*(m?.74:.68),dz=value*h*.103*spread;
          const depth=dx*sa+z*ca;
          const k=1/(1-depth/(w*1.8));
          return [w*.5+(dx*ca-z*sa)*k,h*.57+(-dx*sa*.31+z*ca*.92-dz)*k];
        };
        const highlighted=points.map(([u,v,tx,ty])=>flightPoint(project(u,v),[tx,ty],move,h*.076));
        c.save();c.globalAlpha*=alpha;
        if(move<1){
          c.save();c.globalAlpha*=.38*(1-move);c.strokeStyle=col;
          for(let j=0;j<points.length;j++){
            const pt=highlighted[j];c.beginPath();c.moveTo(...pt);c.lineTo(...project(points[j][0],0));c.stroke();
          }c.restore();
        }
        trace(c,highlighted,ease((p-i*.028)/.24),col,i===0?4.3:i===1?3.6:3,style?style.split(' ').map(Number):[]);
        c.globalAlpha*=1-ease((p-.69)/.20);
        for(const pt of highlighted)spark(c,...pt,m?4.4:8,col);
        if(!m&&p<.48){c.globalAlpha*=1-ease((p-.31)/.17);ink(c,highlighted[0][0]-15,highlighted[0][1]+4,name,Math.min(15,w*.012),'right')}
        c.restore();
      }
    },auto,['Model planes','Five profiles','Aligning','Paper view'],3900);
  }
  function gradients(a,points,auto){
    start((c,p)=>{
      const w=space.width,h=space.height,m=small(),tilt=ease((p-.30)/.55),lift=ease((p+.045)/.34);
      const spin=(1-tilt)*.64,ca=Math.cos(spin),sa=Math.sin(spin);
      // The six depth positions are traits, not estimated physical locations.
      function project(obs,pred,slot){
        const x=obs*w*(m?1.36:1.12),z=(slot-2.5)*h*.086;
        const y=z*ca+x*sa,k=1/(1+y/(h*2.5));
        return [w*.5+(x*ca-z*sa)*k,h*.533-(y*.61+pred*h*.94*lift)*k];
      }
      // A depth rack for the six measured correlations, with the two signed outcomes on each rail.
      if(tilt<1){
        c.save();c.globalAlpha=(1-tilt)*.83;
        for(let n=5;n>=0;n--){
          const ps=[project(-.22,0,n-.49),project(.212,0,n-.49),project(.212,0,n+.49),project(-.22,0,n+.49)];
          c.fillStyle=n%2?'#14273a':'#102132';c.beginPath();ps.forEach(pt=>c.lineTo(...pt));c.closePath();c.fill();
          c.strokeStyle='#416581';c.lineWidth=.75;
          for(let j=-10;j<=10;j++){
            c.globalAlpha=(1-tilt)*(j%5===0?.65:.24);
            c.beginPath();c.moveTo(...project(j*.02,0,n-.49));c.lineTo(...project(j*.02,0,n+.49));c.stroke();
          }
          c.globalAlpha=.86*(1-tilt);
        }
        c.restore();
      }
      points.forEach(([o,r,u],i)=>{
        const f=ease((p-.32-i*.026)/.423);
        const pos=(x,v)=>flightPoint(project(x,v,i),[a.x(x),a.y(v)],f,.066*h);
        const base=pos(o,0),one=pos(o,r),two=pos(o,u);
        const colors=p<.63?['#6cceff','#ff7199']:['#337bac','#d5697f'];
        c.save();c.strokeStyle=p<.63?'#7a9aba':'#83919a';c.lineWidth=1;
        c.globalAlpha*=1-ease((p-.5)/.3);c.beginPath();c.moveTo(...pos(-.217,0));c.lineTo(...pos(.205,0));c.stroke();
        if(!m&&p<.42){const edge=pos(-.217,0);c.globalAlpha*=1-ease((p-.28)/.14);ink(c,edge[0]-10,edge[1]+3,['Income','Work from home','Aged 65+','Density','Service & trades','No vehicle'][i],15,'right')}
        c.restore();
        c.save();c.strokeStyle='#879ba9';c.setLineDash([4,4]);c.beginPath();c.moveTo(...one);c.lineTo(...two);c.stroke();c.restore();
        [one,two].forEach(([x,y],j)=>{
          const col=colors[j];c.save();
          c.globalAlpha*=1-ease((p-.65)/.26);
          for(let k=0;k<48;k++){
            const s=(k/48+p*1.3)%1,d=Math.sin(s*Math.PI)*(m?5:12);
            glow(c,mix(base[0],x,s)+d*Math.cos(k),mix(base[1],y,s),m?2.1:3.8,col);
          }
          glow(c,...base,20,col);glow(c,x,y,24,col);c.restore();c.fillStyle=col;c.strokeStyle='white';c.lineWidth=1.5;
          c.beginPath();if(j)c.rect(x-5,y-5,10,10);else c.arc(x,y,6.8,0,tau);c.fill();c.stroke();
        });
      });
    },auto,['Six traits','Two estimates','Projecting','Paper view'],3700);
  }
  return {week,models,gradients};
})();
