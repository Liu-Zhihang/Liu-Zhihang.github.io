// Responsive SVG. All x/y values are in the same coordinate frame as the 3D stage.
const ink='var(--ink)',dim='var(--dim)',muted='var(--muted)',rule='var(--rule)',blue='var(--blue)',rose='var(--pink)',paper='var(--bg)';
const textAt=(x,y,text,sz=15,anchor='start',fill=muted,cls='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-size="${sz}" class="${cls}">${text}</text>`;
const line=(a,b,x,y,col=rule,width=1,dash='')=>`<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`;
const dot=(x,y,r=5,col=ink,outline=paper)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${outline}" stroke-width="1.6"/>`;
const curve=(coords,col=ink,sw=2.6,dash='')=>`<polyline points="${coords.join(' ')}" fill="none" stroke="${col}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${sw}" stroke-dasharray="${dash||'none'}"/>`;
const band=(top,bottom,col=dim,alpha=.15)=>`<polygon points="${top.concat(bottom.slice().reverse()).join(' ')}" fill="${col}" opacity="${alpha}"/>`;
const pct=n=>Math.round(n*100);
function chart(scene,extra=''){
  return `<svg class="plot ${extra}" viewBox="0 0 ${space.width} ${space.height}" aria-label="${plotLabel}" role="img">${scene}</svg>`;
}
function axes(xs,ys,xt,yt,xname,yname,format={},area=null){
  const m=small(),w=space.width,h=space.height;
  const [left,top,right,bottom]=area||(m?[49,Math.min(235,h*.3),w-23,h-Math.min(322,h*.39)]:[w*.118,Math.min(h*.295,300),w*.722,h-Math.min(h*.265,256)]);
  const x=n=>left+(n-xs[0])*(right-left)/(xs[1]-xs[0]);const y=n=>bottom-(n-ys[0])*(bottom-top)/(ys[1]-ys[0]);
  let svg=textAt(left,top-20,yname,m?12:16)+textAt((left+right)/2,bottom+(m?44:58),xname,m?12:16,'middle');
  for(const v of yt)svg+=line(left,y(v),right,y(v),v===0?rule:'#d7dadb',v===0?1.25:.65)+textAt(left-9,y(v)+4,format.y?.(v)??v,m?11:14,'end',muted,'num');
  for(const v of xt)svg+=line(x(v),bottom,x(v),bottom+5)+textAt(x(v),bottom+(m?19:25),format.x?.(v)??v,m?11:14,'middle',muted,'num');
  svg+=line(left,top,left,bottom)+line(left,bottom,right,bottom);
  return {x,y,svg,left,right,bottom,top};
}
function stat(i,label,value,note){
  const m=small(),x=m?space.width*(i?.74:.26):space.width*.76,y=m?space.height-Math.min(247,space.height*.3):space.height*(.38+i*.18),a=m?'middle':'start';
  return textAt(x,y,label.toUpperCase(),m?10:12,a,muted,'num')+textAt(x,y+(m?27:54),value,m?22:Math.min(42,space.width*.033),a,ink,'hl')+textAt(x,y+(m?45:83),note,m?10.5:Math.min(15,space.width*.013),a);
}
function hit(x,y,title,width=25,height=32,doId=''){
  return `<rect class="hit" x="${x-width/2}" y="${y-height/2}" width="${width}" height="${height}" fill="transparent" data-tip="${title}" ${doId?`data-do="${doId}"`:''}/>`;
}
function verticalProbe(xVals,a,labels){
  const d=Math.abs(a.x(xVals[1])-a.x(xVals[0]));
  return xVals.map((v,i)=>`<g class="probe">${line(a.x(v),a.top,a.x(v),a.bottom,dim,1,'2 4')}${hit(a.x(v),(a.top+a.bottom)/2,labels(i),d,a.bottom-a.top)}</g>`).join('');
}
function splitLine(ps,x,y){
  let html='';for(let i=1;i<ps.length;i++){
    const [a,b]=ps[i-1],[c,d]=ps[i];
    if(b*d<0){let mid=a-b*(c-a)/(d-b);html+=line(x(a),y(b),x(mid),y(0),signColor(b),3)+line(x(mid),y(0),x(c),y(d),signColor(d),3)}
    else html+=line(x(a),y(b),x(c),y(d),signColor(b+d),3);
  }return html;
}
function choose(key,choices,selected,label){return `<select aria-label="${label}" data-set="${key}">${choices.map(([id,name])=>`<option value="${id}" ${id==selected?'selected':''}>${name}</option>`).join('')}</select>`}
function beat(ch,step,heading,sub,sentence,tools,extra,keys,next,label){
  const n=ch===1?5:6;
  story.innerHTML=header(ch,false)+`<div class="heading"><h2>${heading}</h2><p class="kicker">${sub}</p></div>${extra}<div class="tools">${tools}</div>`+(keys?legend(keys):'')+`<footer><div class="steps"><span>0${step} / 0${n}</span>${Array.from({length:n},(_,j)=>`<i class="${j<step?'done':''}"></i>`).join('')}</div>${action(label||t('Next','下一步'),next)}</footer><p class="caption">${sentence}</p>`;
}
const paperMode=()=>document.body.classList.add('light');
