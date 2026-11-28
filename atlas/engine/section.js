// Intersect the posed surface at the same world-space height as the 3D section plane.
// The shared source edge identifies a cut vertex exactly, even at sub-pixel resolution.
function cutBone(bone,pose,height){
  const p=bone.position,idx=bone.faces,nv=bone.nv;
  const [xmin,xmax,ymin,ymax]=bone.bounds;
  const a=pose.b*xmin,b=pose.b*xmax,lo=Math.min(a,b)+pose.a*ymin+pose.y,hi=Math.max(a,b)+pose.a*ymax+pose.y;
  if(height<lo||height>hi)return [];
  const dy=new Float32Array(nv);
  for(let i=0,j=0;i<nv;i++,j+=3)dy[i]=pose.b*p[j]+pose.a*p[j+1]+pose.y-height;
  const points=new Map(),segments=[];
  function crossing(i,j){
    const low=Math.min(i,j),high=Math.max(i,j),key=low*nv+high;
    if(!points.has(key)){
      const t=dy[i]/(dy[i]-dy[j]),u=i*3,v=j*3;
      const x=p[u]+t*(p[v]-p[u]),y=p[u+1]+t*(p[v+1]-p[u+1]);
      points.set(key,{xz:[pose.a*x-pose.b*y+pose.x,p[u+2]+t*(p[v+2]-p[u+2])],edges:[]});
    }
    return key;
  }
  for(let f=0;f<idx.length;f+=3){
    const i=idx[f],j=idx[f+1],k=idx[f+2],si=dy[i]>=0,sj=dy[j]>=0,sk=dy[k]>=0;
    if(si===sj&&sj===sk)continue;
    const c=[];
    if(si!==sj)c.push(crossing(i,j));if(sj!==sk)c.push(crossing(j,k));if(sk!==si)c.push(crossing(k,i));
    if(c.length!==2||c[0]===c[1])continue;
    const id=segments.length;segments.push(c);points.get(c[0]).edges.push(id);points.get(c[1]).edges.push(id);
  }
  const used=new Uint8Array(segments.length),loops=[];
  for(let i=0;i<segments.length;i++){
    if(used[i])continue;
    const start=segments[i][0],coords=[points.get(start).xz];let node=start,edge=i;
    while(edge!==undefined&&!used[edge]){
      used[edge]=1;const ends=segments[edge];node=ends[0]===node?ends[1]:ends[0];
      coords.push(points.get(node).xz);
      if(node===start)break;
      edge=points.get(node).edges.find(id=>!used[id]);
    }
    if(coords.length>2)loops.push({coords,closed:node===start});
  }
  return loops;
}
function enclosed(points,p){
  let yes=false;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
function measureContour(loop){
  let twice=0,x=0,z=0;
  for(let i=1;i<loop.coords.length;i++){
    const a=loop.coords[i-1],b=loop.coords[i],w=a[0]*b[1]-b[0]*a[1];
    twice+=w;x+=(a[0]+b[0])*w;z+=(a[1]+b[1])*w;
  }
  return {area:Math.abs(twice)/2,centre:[x/(3*twice),z/(3*twice)],coords:loop.coords};
}
let sliceKey='',sectionData=[],bodyTarget=null,canalTarget=null;
function sectionPaths(plane){
  const key=[level,ui.offset.value,liveState.lean.toFixed(4)].join('/');
  if(key===sliceKey)return;
  sectionData=[];
  for(const bone of bones){
    if(!['lumbar','sacrum','hip','upper'].includes(bone.group))continue;
    const loops=cutBone(bone,liveState.linked[bone.link],plane.y);
    if(loops.length)sectionData.push({bone,loops});
  }
  const selected=sectionData.find(entry=>entry.bone===plane.bone);
  const contours=selected?selected.loops.filter(l=>l.closed).map(measureContour).filter(l=>l.area>.05).sort((a,b)=>b.area-a.area):[];
  bodyTarget=null;canalTarget=null;
  if(contours.length){
    const outer=contours[0];
    canalTarget=contours.slice(1).find(l=>l.area>.7 && l.area<12 && Math.abs(l.centre[1])<2.1 &&
      l.centre[0]<plane.x-.5 && enclosed(outer.coords,l.coords[0]) && enclosed(l.coords,l.centre))||null;
    for(const dx of [0,.4,-.4,.8,-.8]){
      const aim=[plane.x+dx,.14];
      if(enclosed(outer.coords,aim)&&!contours.slice(1).some(l=>enclosed(l.coords,aim))){bodyTarget=aim;break;}
    }
  }
  ui.foramen.textContent=canalTarget?canalTarget.area.toFixed(2)+' cm²':'Open at this cut';
  sliceKey=key;
}
function renderSection(){
  const box=axial.getBoundingClientRect(),w=box.width,h=box.height;if(w<2||h<2)return;
  const dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
  const dw=Math.round(w*dpr),dh=Math.round(h*dpr);
  if(axial.width!==dw||axial.height!==dh){axial.width=dw;axial.height=dh;}
  const c=axialCtx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const plane=activePlane(),centre=plane.x-2.0,zCentre=.15,scale=Math.min((w-48)/12.5,(h-31)/11);
  const cx=w/2,cy=h/2+.5,ww=12.5*scale,hh=11*scale,left=cx-ww/2,top=cy-hh/2;
  const point=([x,z])=>[cx+(z-zCentre)*scale,cy-(x-centre)*scale];
  c.fillStyle=rgb(palette.fg,palette.light?.025:.035);c.fillRect(left,top,ww,hh);
  c.strokeStyle=rgb(palette.line,.40);c.lineWidth=.8;c.strokeRect(left,top,ww,hh);
  const tick=5;
  for(const [from,to] of [[[left,cy],[left+tick,cy]],[[left+ww-tick,cy],[left+ww,cy]],[[cx,top],[cx,top+tick]],[[cx,top+hh-tick],[cx,top+hh]]]){
    polyline(c,[from,to],rgb(palette.line),1);
  }
  sectionPaths(plane);
  c.save();c.beginPath();c.rect(left,top,ww,hh);c.clip();
  for(const {bone,loops} of sectionData){
    const closedPath=new Path2D(),openPath=new Path2D();
    for(const loop of loops){
      const path=loop.closed?closedPath:openPath;
      loop.coords.forEach((p,i)=>{const xy=point(p);if(i)path.lineTo(...xy);else path.moveTo(...xy);});
      if(loop.closed)path.closePath();
    }
    const selected=bone===plane.bone,base=selected?palette.selected:palette.bone[bone.group];
    const fill=c.createLinearGradient(0,top,0,top+hh);
    fill.addColorStop(0,rgb(mix(base,palette.bright,.33)));fill.addColorStop(1,rgb(mix(base,palette.fg,.15)));
    c.fillStyle=fill;c.fill(closedPath,'evenodd');
    c.strokeStyle=rgb(mix(base,palette.fg,selected?.53:.42));c.lineWidth=selected?1.25:.90;
    c.stroke(closedPath);c.stroke(openPath);
  }
  const pair=guideState.pair,show=guideState.planes,lines=[];
  const gx=point([0,0])[0],gy=point([camera.close?plane.x:0,0])[1];
  if(show&&(pair==='all'||pair==='sagittal')&&gx>=left&&gx<=left+ww){
    polyline(c,[[gx,top],[gx,top+hh]],rgb(palette.guides.sagittal,.82),1.15,[5,3]);lines.push('sagittal');
  }
  if(show&&(pair==='all'||pair==='frontal')&&gy>=top&&gy<=top+hh){
    polyline(c,[[left,gy],[left+ww,gy]],rgb(palette.guides.frontal,.85),1.15,[2,3]);lines.push('frontal');
  }
  c.restore();
  let note='Viewed from the feet · bone contours';
  if(lines.length)note='Viewed from the feet · '+lines.join(' and ')+' '+(lines.length>1?'traces':'trace');
  else if(show&&pair==='transverse')note='Viewed from the feet · '+(camera.close?'in the transverse guide':'parallel to the transverse guide');
  ui['slice-note'].textContent=note;
  text(c,'A',cx,Math.max(7,top-7),'center',palette.muted);
  text(c,'P',cx,Math.min(h-6,top+hh+8),'center',palette.muted);
  text(c,'R',left-10,cy,'center',palette.muted);text(c,'L',left+ww+10,cy,'center',palette.muted);
  const y=top+hh-7,x=left+6;
  polyline(c,[[x,y-2],[x,y],[x+scale,y],[x+scale,y-2]],rgb(palette.fg),1.2);
  text(c,'1 cm',x,y-10,'left',palette.fg);
  if(w>=230){
    function identify(label,target,side,yy){
      if(!target)return;
      const anchor=point(target),right=side==='right',end=right?Math.min(w-4,left+ww+43):Math.max(4,left-42);
      c.font='500 '+fontSmall+'px '+fontFamily;
      const stop=right?end-c.measureText(label).width-3:end+c.measureText(label).width+3;
      polyline(c,[anchor,[stop,yy]],rgb(palette.line,.89),.8);
      dot(c,anchor[0],anchor[1],1.7,rgb(palette.fg));text(c,label,end,yy,right?'right':'left');
    }
    identify('Body',bodyTarget,'right',top+hh*.23);
    identify('Canal',canalTarget&&canalTarget.centre,'left',top+hh*.66);
  }
  axial.setAttribute('aria-label','Axial bone contours through '+level+', '+offsetLabel(Number(ui.offset.value))+'. Anterior is at the top, patient right is on the left. '+note+'.');
}
