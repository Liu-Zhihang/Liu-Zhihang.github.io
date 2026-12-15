// County–event is the key in both scenes. The reference lines and uncertainty
// are read from the manuscript tables, never re-fitted to animation frames.
const formation=(()=>{
  const {mix,ease,trace,glow}=flight;
  const hues={winter:'#8F7BB8',tropical:'#D5697F',wind_fire:'#C89F4F',urban_flood:'#6BA7B7'};
  const luminous={winter:'#b7a5ff',tropical:'#ff759c',wind_fire:'#f7c45c',urban_flood:'#64deeb'};
  const hazards=Object.keys(hues);
  function stem(c,base,end,color,radius,alpha){
    c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=1.25;
    c.beginPath();c.moveTo(...base);c.lineTo(...end);c.stroke();
    glow(c,...base,6,color);glow(c,...end,radius,color);c.restore();
  }
  function ribbon(c,points,opacity){
    c.save();c.globalAlpha=opacity;c.beginPath();points.forEach(pt=>c.lineTo(...pt));
    c.fillStyle='#90B4CF';c.closePath();c.fill();c.restore();
  }
  function bounds(c,a){
    c.beginPath();c.rect(a.left,a.top,a.right-a.left,a.bottom-a.top);c.clip();
  }
  function errors(c,p,a){
    const geo=flight.world(),m=small(),w=space.width,h=space.height;
    const fade=1-ease((p-.09)/.47),arrival=ease((p-.28)/.39),curve=ease((p-.65)/.32);
    flight.base(c,geo,false,fade);
    const pts=fieldData.gain.map(([drop,gain,n,boundary],i)=>{
      const [,,x,y,hazard]=fieldData.units[i],base=geo(x,y);
      const z=(m?98:h*.167)*gain/5.5;
      const top=geo(x,y,z),local=ease((p-.025-hazards.indexOf(hazard)*.052)/.50);
      const arc=Math.sin(Math.PI*local);
      const sx=mix(top[0],a.x(drop),local)+arc*(base[0]-w/2)*.14;
      const sy=mix(top[1],a.y(gain),local)-arc*(h*.055+hazards.indexOf(hazard)*h*.023);
      const radius=Math.sqrt(7+.12*n)*(m?.96:1.6);
      const color=arrival<.6?luminous[hazard]:hues[hazard];
      if(fade){
        stem(c,base,top,color,4+radius,fade*.9);
        if(arc>.01){
          c.save();c.globalAlpha=fade*.33;c.strokeStyle=color;c.beginPath();c.moveTo(...base);
          c.quadraticCurveTo(top[0],top[1]-arc*32,sx,sy);c.stroke();c.restore();
        }
      }
      return {sx,sy,radius,color,boundary};
    });
    c.save();
    if(p>.69)bounds(c,a);
    if(curve>0){
      const extent=curve*(fieldData.trend.length-1),visible=fieldData.trend.slice(0,Math.ceil(extent)+1);
      const bandPts=j=>visible.map(row=>[a.x(row[0]),a.y(row[j])]);
      ribbon(c,bandPts(2).concat(bandPts(3).reverse()),.34);
    }
    pts.sort((u,v)=>v.radius-u.radius).forEach(({sx,sy,radius,color,boundary})=>{
      if(arrival<1)glow(c,sx,sy,7+radius,color);
      c.globalAlpha=.83;c.fillStyle=color;c.beginPath();c.arc(sx,sy,mix(Math.max(1.5,radius*.38),radius,arrival),0,Math.PI*2);c.fill();
      c.globalAlpha=arrival;c.lineWidth=boundary?1.8:1.25;c.strokeStyle=boundary?'#273C47':'white';c.stroke();c.globalAlpha=1;
    });
    if(curve>0)trace(c,fieldData.trend.map(r=>[a.x(r[0]),a.y(r[1])]),curve,'#337BAC',4);
    c.restore();
  }
  function profiles(c,p,a){
    const geo=flight.world(),w=space.width,h=space.height,m=small();
    const lift=ease((p-.06)/.31),settle=ease((p-.35)/.30),fade=1-ease((p-.08)/.34);
    const end=ease((p-.64)/.31);
    flight.base(c,geo,false,fade);
    c.save();if(settle===1)bounds(c,a);
    fieldData.profiles.forEach((profile,i)=>{
      const [,,x,y,hazard]=fieldData.units[i];
      const start=geo(x,y),light=luminous[hazard];
      const back=(x+2200)/4500,depth=(y-1500)/2500;
      const extent=ease((p+.035-back*.1)/.18);
      const pts=profile.map(([r,v])=>{
        const local=geo(x,y,(m?56:110)*v/32);
        const rackX=w*(.15+r*.0068+.16*depth);
        const rackY=h*(.60-.01*v+.33*depth-.065*r/100);
        return [mix(mix(local[0]+(r-50)*.27,rackX,lift),a.x(r),settle),
                mix(mix(local[1],rackY,lift),a.y(v),settle)];
      });
      if(fade)stem(c,start,pts[0],light,9,fade*.48);
      c.save();c.globalAlpha=.18+.21*lift-.27*settle;
      trace(c,pts,extent,settle>.5?'#547d9b':light,1.1);c.restore();
      if(settle<1){
        c.save();c.globalAlpha=.63*(1-settle);c.fillStyle=light;
        pts.forEach(([px,py],j)=>{if(j/pts.length<=extent)c.fillRect(px-1,py-1,m?1.3:2,m?1.3:2)});c.restore();
      }
    });
    if(end>0){
      const xy=j=>F.deciles.map(r=>[a.x(r[0]),a.y(r[j])]);
      ribbon(c,xy(2).concat(xy(3).reverse()),end*.38);
      for(let i=0;i<2;i++)trace(c,F.deciles.map(([r],k)=>[a.x(r),a.y(fieldData.reference[k][i])]),end,'#98A6B0',2,i?[2,4]:[10,4,2,4]);
      trace(c,xy(4),end,'#D5697F',3.5,[9,6]);trace(c,xy(1),end,'#337BAC',4);
      xy(1).forEach(([x,y],j)=>{if(j/9<=end){c.fillStyle='#337BAC';c.beginPath();c.arc(x,y,m?4:6.6,0,Math.PI*2);c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke()}});
    }
    c.restore();
  }
  function animate(a,kind,auto){
    const gain=kind==='gain';
    story.classList.add('forming');story.insertAdjacentHTML('beforeend',flight.controls());
    flight.play({end:true,auto,read:()=>{},duration:gain?4650:5050,lightStart:.44,lightEnd:.62,
      labels:p=>p<.16?'118 county units':p<.56?(gain?'RMSE change':'County curves'):p<.95?(gain?'Spline + 95% CI':'Decile means'):'Paper view',
      draw:(c,p)=>{
        stage.style.setProperty('--axes-lit',ease((p-.60)/.09));
        if(p===1)return;
        c.save();c.globalAlpha=1-ease((p-.935)/.065);
        if(gain)errors(c,p,a);else profiles(c,p,a);c.restore();
      }});
  }
  return {animate};
})();
