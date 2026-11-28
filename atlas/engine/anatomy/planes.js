// Model coordinates are anterior (+x), superior (+y) and patient left (+z).
const guidePairs={
  sagittal:{name:'Sagittal',axis:'Mediolateral',direction:'left–right',halves:'left and right',motion:'Flexion and extension',
    n:2,u:0,v:1,letters:['R','L'],camera:[0,0],view:'Right side',sign:-1,positive:'flexion',negative:'extension'},
  frontal:{name:'Frontal (coronal)',axis:'Anteroposterior',direction:'front–back',halves:'front and back',motion:'Lateral flexion (side bending)',
    n:0,u:2,v:1,letters:['P','A'],camera:[-Math.PI/2,0],view:'Front view',sign:1,positive:'left bend',negative:'right bend'},
  transverse:{name:'Transverse (axial)',axis:'Longitudinal',direction:'head–feet',halves:'upper and lower',motion:'Axial rotation (twisting)',
    n:1,u:2,v:0,letters:['I','S'],camera:[Math.PI/2,Math.PI/2],view:'From above',sign:-1,positive:'left rotation',negative:'right rotation'}
};
const guideState={pair:'all',planes:true,axes:true,companion:null};
const demo={angle:0,playing:false,phase:0,started:0,last:0,poseKey:''};
const visibleGuides=()=>guideState.planes||guideState.axes;
const availableDemo=()=>!inPregnancy&&guideState.pair!=='all'&&anatomy.region==='all';
function guideModeText(){
  if(!visibleGuides())return '';
  const what=guideState.planes&&guideState.axes?'planes and rotation axes':guideState.planes?'planes':'rotation axes';
  if(guideState.pair==='all')return 'All three anatomical '+what+' are shown.';
  const p=guidePairs[guideState.pair];
  return (guideState.planes?p.name+' plane. ':'')+(guideState.axes?p.axis+' axis, '+p.direction+'.':'');
}
function demoLabel(){
  if(Math.abs(demo.angle)<.25||guideState.pair==='all')return 'Neutral · 0°';
  const d=guidePairs[guideState.pair];
  return Number(Math.abs(demo.angle).toFixed(1))+'° '+(demo.angle>0?d.positive:d.negative);
}
const guideDisclosure = {skeleton: true, pregnancy: false};
function rememberGuideDisclosure() {
  const mode = root.dataset.mode;
  if (Object.hasOwn(guideDisclosure, mode)) guideDisclosure[mode] = ui['guide-panel'].open;
}
function updateGuideText(){
  const pair=guidePairs[guideState.pair],shown=visibleGuides();
  root.dataset.guidesActive=String(shown);
  root.dataset.axesOnly=String(shown&&!guideState.planes);
  const orientation = pair ? pair.name.split(' (')[0] : 'All three';
  const layers = guideState.planes && guideState.axes ? 'planes and axes' : guideState.planes ? 'planes' : 'axes';
  ui['guide-context'].textContent = shown ? orientation + ' · ' + layers : 'Guides off';
  const line=ui['guide-description'];
  line.hidden=shown&&!pair;
  if(!shown)line.textContent='Turn on Planes or Rotation axes to show the guides.';
  else if(pair)line.textContent='The '+pair.name.split(' (')[0].toLowerCase()+' plane divides the body into '+pair.halves+' portions. '+pair.motion+(guideState.pair==='sagittal'?' occur':' occurs')+' around the '+pair.axis.toLowerCase()+' ('+pair.direction+') axis.';
  ui['demo-row'].hidden=!availableDemo();
  ui['demo-angle'].value=demo.angle;ui['demo-angle'].setAttribute('aria-valuetext',demoLabel());
  ui['demo-angle-label'].textContent=demoLabel();ui['demo-play'].textContent=demo.playing?'Pause movement':'Play movement';
}
function resetDemo(){
  demo.angle=0;demo.playing=false;demo.phase=0;demo.poseKey='';atlasPose=neutralSkeleton;
}
function installGuides(){
  drawPlaneGlyphs();
  const change=()=>{
    const choice=ui['plane-choices'].querySelector('input:checked').value;
    if(guideState.pair!==choice){resetDemo();guideState.companion=null;}
    guideState.pair=choice;guideState.planes=ui['show-planes'].checked;guideState.axes=ui['show-axes'].checked;
    if(!visibleGuides())guideState.companion=null;
    updateGuideText();invalidate(true);
  };
  for(const field of ['plane-choices','show-planes','show-axes'])ui[field].addEventListener('change',change);
  ui['demo-angle'].addEventListener('input',()=>{
    demo.playing=false;demo.angle=Number(ui['demo-angle'].value);demo.phase=0;updateGuideText();invalidate();
  });
  ui['demo-angle'].addEventListener('change',()=>invalidate(true));
  ui['demo-play'].addEventListener('click',()=>{
    if(!availableDemo())return;
    if(demo.playing){demo.playing=false;}
    else{
      if(demo.phase===0&&Math.abs(demo.angle)>.01){
        const t=Math.asin(clamp(demo.angle/15,-1,1));demo.phase=(t>=0?t:Math.PI-t)/(2*Math.PI);
      }
      demo.started=performance.now()-demo.phase*4400;demo.playing=true;demo.last=0;
    }
    updateGuideText();invalidate(true);
  });
  ui.realign.addEventListener('click',()=>{guideState.companion=null;invalidate(true);});
}
function advanceDemo(now){
  if(!demo.playing)return true;
  if(now-demo.last<(reduced.matches?180:48))return false;
  demo.last=now;demo.phase=clamp((now-demo.started)/4400,0,1);
  if(demo.phase>=1){demo.angle=0;demo.phase=0;demo.playing=false;speak=true;}
  else{const value=15*Math.sin(demo.phase*2*Math.PI);demo.angle=Math.round(value*(reduced.matches?1:2))/(reduced.matches?1:2);}
  return true;
}
// The twelve thoracic vertebral bodies supply the upper-joint positions for the teaching motion.
function thoracicBodyCentre(b){
  const out=[0,0,0];let n=0;
  const threshold=b.bounds[0]+.74*(b.bounds[1]-b.bounds[0]);
  for(let i=0;i<b.position.length;i+=3){
    if(b.position[i]<threshold)continue;
    out[0]+=b.position[i];out[1]+=b.position[i+1];n++;
  }
  return [out[0]/n,out[1]/n,0];
}
const demoJoints=atlas.pivots.map(p=>[p[0],p[1],0]);
const thoracic=Array.from({length:12},(_,i)=>thoracicBodyCentre(byName.get('VERTEBRA_T'+(12-i))));
for(let i=1;i<thoracic.length;i++)demoJoints.push(mix(thoracic[i-1],thoracic[i],.5));
const demoLink=bones.map(b=>{
  const vertebra=b.name.match(/^VERTEBRA_T(\d+)$/),rib=b.name.match(/^RIB_(\d+)_/);
  if(vertebra||rib)return 19-Number((vertebra||rib)[1]);
  if(b.name==='STERNUM')return 14;
  if(b.region==='shoulder'||b.region==='arm'||b.region==='hand')return 18;
  return b.link===7?18:b.link;
});
function updateDemoPose(){
  if(!availableDemo()||!demo.angle){atlasPose=neutralSkeleton;demo.poseKey='';return;}
  const k=guideState.pair+'/'+demo.angle;
  if(k===demo.poseKey)return;
  const pair=guidePairs[guideState.pair],unitAxis=[0,0,0];unitAxis[pair.n]=1;
  const local=rotationAround(unitAxis,pair.sign*demo.angle*radians/demoJoints.length);
  const chain=[identity];
  for(const joint of demoJoints)chain.push(compose(chain[chain.length-1],anchored(local,joint)));
  atlasPose={transforms:bones.map((b,i)=>demoLink[i]?compose(chain[demoLink[i]],neutralSkeleton.transforms[i]):neutralSkeleton.transforms[i])};
  demo.poseKey=k;
}
function boundsFor(members,transforms){
  const bounds=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]];
  const collect=(x,y,z)=>{
    const v=[x,y,z];for(let i=0;i<3;i++){bounds[i][0]=Math.min(bounds[i][0],v[i]);bounds[i][1]=Math.max(bounds[i][1],v[i]);}
  };
  for(const b of members)includeBoneBounds(b,transforms[b.id-1],collect);
  return bounds;
}
const neutralBounds=boundsFor(bones,neutralSkeleton.transforms),origin3=[0,0,0];
function guideGeometry(bounds,origin,settings=guideState){
  if(!settings.planes&&!settings.axes)return [];
  const centre=origin||bounds.map(([low,high])=>(low+high)/2);
  const span=Math.max(...bounds.map(b=>b[1]-b[0]));
  const limits=bounds.map(([low,high],i)=>{
    const pad=Math.max((high-low)*.032,span*.012);
    return [Math.min(low-pad,centre[i]-span*.083),Math.max(high+pad,centre[i]+span*.083)];
  });
  const keys=settings.pair==='all'?Object.keys(guidePairs):[settings.pair];
  return keys.map(key=>{
    const d=guidePairs[key];
    const corner=(a,b)=>{const p=centre.slice();p[d.u]=limits[d.u][a];p[d.v]=limits[d.v][b];return p;};
    const extra=(limits[d.n][1]-limits[d.n][0])*.055;
    const ends=limits[d.n].map((v,i)=>{const p=centre.slice();p[d.n]=v+(i?extra:-extra);return p;});
    return {key,d,centre,vertices:[corner(0,0),corner(1,0),corner(1,1),corner(0,1)],ends};
  });
}
function includeGuides(shapes,include,settings=guideState){
  for(const g of shapes){
    if(settings.planes)for(const p of g.vertices)include(...p);
    if(settings.axes)for(const p of g.ends)include(...p);
  }
}
function guidePoint(p){
  const [x,y,z]=cameraPoint(...p);return [OX+S*x,OY-S*y,z];
}
function projectedGuides(shapes){
  return shapes.map(g=>({...g,points:g.vertices.map(guidePoint),ends2:g.ends.map(guidePoint),mid:guidePoint(g.centre),colour:palette.guides[g.key]}))
    .sort((a,b)=>a.points.reduce((s,p)=>s+p[2],0)-b.points.reduce((s,p)=>s+p[2],0));
}
function paintGuideGround(c,shapes,settings=guideState){
  if(!settings.planes)return;
  for(const {points:p,colour} of shapes){
    c.beginPath();c.moveTo(p[0][0],p[0][1]);
    for(let i=1;i<4;i++)c.lineTo(p[i][0],p[i][1]);c.closePath();
    c.fillStyle=rgb(colour,settings.pair==='all'?.105:.155);c.fill();
  }
}
// Composite only the part of a translucent plane that lies in front of a bone surface.
function tintBoneIntersections(layer,shapes,settings=guideState){
  if(!settings.planes)return;
  const w=layer.canvas.width,h=layer.canvas.height,data=layer.image.data,ids=layer.ids;
  for(const {points,colour} of shapes){
    const [a,b,,d]=points, x0=a[0]*D,y0=a[1]*D,ux=(b[0]-a[0])*D,uy=(b[1]-a[1])*D,
      vx=(d[0]-a[0])*D,vy=(d[1]-a[1])*D,det=ux*vy-uy*vx;
    if(Math.abs(det)<1.5)continue;
    const xmin=Math.max(0,Math.floor(D*Math.min(...points.map(p=>p[0])))),xmax=Math.min(w-1,Math.ceil(D*Math.max(...points.map(p=>p[0]))));
    const ymin=Math.max(0,Math.floor(D*Math.min(...points.map(p=>p[1])))),ymax=Math.min(h-1,Math.ceil(D*Math.max(...points.map(p=>p[1]))));
    const du=vy/det,dv=-uy/det,zu=b[2]-a[2],zv=d[2]-a[2],alpha=settings.pair==='all'?.14:.20;
    for(let y=ymin;y<=ymax;y++){
      const dy=y+.5-y0,dx=xmin+.5-x0;let u=(dx*vy-dy*vx)/det,v=(dy*ux-dx*uy)/det;
      for(let x=xmin,cell=y*w+xmin;x<=xmax;x++,cell++,u+=du,v+=dv){
        if(!ids[cell]||u<0||u>1||v<0||v>1||a[2]+u*zu+v*zv<layer.z[cell]-.012)continue;
        const n=cell*4;for(let k=0;k<3;k++)data[n+k]+=alpha*(colour[k]-data[n+k]);
      }
    }
  }
}
function depthLine(c,layer,a,b,colour,width,axis=false){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.8)return;
  const samples=Math.ceil(len/2),w=layer.canvas.width,h=layer.canvas.height;
  let run=[],last;
  function stroke(){
    if(run.length>1)polyline(c,run,rgb(colour,last?(axis?.95:.7):(axis?.43:.19)),width,!last&&axis?[2,3]:[]);
  }
  for(let i=0;i<=samples;i++){
    const f=i/samples,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;
    const ix=Math.floor(x*D),iy=Math.floor(y*D),visible=ix<0||ix>=w||iy<0||iy>=h||z>=layer.z[iy*w+ix]-.035;
    const pt=[x,y];if(i&&visible!==last){run.push(pt);stroke();run=[pt];}else run.push(pt);
    last=visible;
  }
  stroke();
}
function axisLabel(c,label,x,y,boxes){
  c.font='500 '+fontSmall+'px '+fontFamily;const width=c.measureText(label).width;
  const candidates=[[0,0],[0,-12],[0,12],[-11,0],[11,0]];
  for(const [dx,dy] of candidates){
    const tx=clamp(x+dx,width/2+3,W-width/2-3),ty=clamp(y+dy,8,H-10),box=[tx-width/2-2,ty-fontSmall/2-2,tx+width/2+2,ty+fontSmall/2+2];
    if(boxes.some(q=>box[0]<q[2]&&box[2]>q[0]&&box[1]<q[3]&&box[3]>q[1]))continue;
    c.save();c.textAlign='center';c.textBaseline='middle';c.strokeStyle=rgb(palette.bg,.94);c.lineWidth=3;c.lineJoin='round';c.strokeText(label,tx,ty);c.restore();
    text(c,label,tx,ty,'center');boxes.push(box);break;
  }
}
function drawGuideAxes(c,layer,g,boxes){
  const [a,b]=g.ends2,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ink=mix(g.colour,palette.fg,palette.light?.26:.13);
  if(len<Math.max(7,.067*Math.abs(g.ends[1][g.d.n]-g.ends[0][g.d.n])*S)){
    const tip=a[2]>b[2]?0:1,p=g.mid;
    dot(c,p[0],p[1],5.0,rgb(palette.bg,.89),rgb(ink));dot(c,p[0],p[1],1.65,rgb(ink));
    axisLabel(c,g.d.letters[tip],p[0]+12,p[1]-8,boxes);return;
  }
  depthLine(c,layer,a,b,ink,1.6,true);
  const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len,head=Math.min(7,len*.17);
  for(const [i,p] of [a,b].entries()){
    const sign=i?1:-1,ux=sign*dx,uy=sign*dy;
    const left=[p[0]-ux*head+uy*head*.42,p[1]-uy*head-ux*head*.42],right=[p[0]-ux*head-uy*head*.42,p[1]-uy*head+ux*head*.42];
    c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(...left);c.lineTo(...right);c.closePath();c.fillStyle=rgb(ink);c.fill();
    axisLabel(c,g.d.letters[i],p[0]+ux*10,p[1]+uy*10,boxes);
  }
}
function planeViewDirections(c){
  const dirs=[['P','A',[1,0,0]],['I','S',[0,1,0]],['R','L',[0,0,1]]];
  for(const [negative,positive,unitAxis] of dirs){
    const [u,v]=cameraPoint(...unitAxis);
    if(Math.abs(u)>.998){
      text(c,u>0?negative:positive,8,H*.5,'left',palette.muted);
      text(c,u>0?positive:negative,W-8,H*.5,'right',palette.muted);
    }
    if(Math.abs(v)>.998){
      text(c,v>0?positive:negative,W*.5,9,'center',palette.muted);
      text(c,v>0?negative:positive,W*.5,H-12,'center',palette.muted);
    }
  }
}
function guideLeader(c,g){
  const f=g.key==='sagittal'?.70:g.key==='frontal'?.86:.32;
  const leftEdge=mix(g.points[0],g.points[3],f),rightEdge=mix(g.points[1],g.points[2],f);
  const left=g.key==='sagittal',end=[leftEdge,rightEdge].sort((a,b)=>left?a[0]-b[0]:b[0]-a[0])[0];
  const name=g.d.name.split(' (')[0],x=left?5:W-5,align=left?'left':'right';
  c.font='500 '+fontSmall+'px '+fontFamily;
  const endX=left?x+c.measureText(name).width+4:x-c.measureText(name).width-4;
  if((left?end[0]-endX:endX-end[0])<13)return;
  const ty=clamp(end[1]+(g.key==='transverse'?13:-9),24,H-31);
  polyline(c,[[end[0],end[1]],[endX+(left?6:-6),ty],[endX,ty]],rgb(g.colour,.86),.9);
  dot(c,end[0],end[1],1.6,rgb(g.colour));text(c,name,x,ty,align);
}
function finishGuides(c,layer,shapes,names=false,settings=guideState){
  if(settings.planes){
    for(const g of shapes){
      for(let i=0;i<4;i++)depthLine(c,layer,g.points[i],g.points[(i+1)%4],g.colour,1);
    }
  }
  if(settings.axes){
    const boxes=[];for(const g of shapes)drawGuideAxes(c,layer,g,boxes);
  }
  if(settings.planes&&names&&W>=270)for(const g of shapes)guideLeader(c,g);
}
function pregGuideGeometry(){
  if(!visibleGuides())return [];
  if(camera.scope==='whole')return guideGeometry(neutralBounds,origin3);
  if(camera.close){
    const p=activePlane(),members=bones.filter(b=>b.group==='lumbar'||b.group==='sacrum');
    return guideGeometry(boundsFor(members,livePose.transforms),[p.x,p.y,0]);
  }
  const bounds=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]];
  for(let i=0;i<liveSkin.position.length;i+=12){
    for(let k=0;k<3;k++){const v=liveSkin.position[i+k];bounds[k][0]=Math.min(bounds[k][0],v);bounds[k][1]=Math.max(bounds[k][1],v);}
  }
  return guideGeometry(bounds,origin3);
}
