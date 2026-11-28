function envelopeOutline(mesh){
  const edges=contour(mesh,0,ringCount-1);
  const points=[...edges.left,...edges.right.slice().reverse()];if(points.length)points.push(points[0]);
  polyline(mainCtx,points,rgb(palette.line,.52),.85);
}
function pinnedOutline(){
  prepareSurface(pinnedSkin,false);
  const edges=contour(pinnedSkin,11,51);
  const mask=Math.cos(camera.yaw);
  if(mask<.20)polyline(mainCtx,edges.left,rgb(palette.line,.95),1.25,[3,4]);
  if(mask>-.20)polyline(mainCtx,edges.right,rgb(palette.line,.95),1.25,[3,4]);
}
function gridOnBelly(mesh){
  const v=mesh.screen,n=mesh.normal;
  function outside(id){
    const i=id*3;return sp*n[i+1]+cp*(-sy*n[i]-cy*n[i+2])>.14 && mesh.tone[id]>.19;
  }
  function trace(indices,alpha){
    let coords=[];
    for(const id of indices){
      if(outside(id))coords.push([v[id*4]/D,v[id*4+1]/D]);
      else if(coords.length){polyline(mainCtx,coords,rgb(palette.accent,alpha),.68);coords=[];}
    }
    polyline(mainCtx,coords,rgb(palette.accent,alpha),.68);
  }
  for(let r=15;r<48;r+=5)trace(Array.from({length:sides+1},(_,i)=>r*sides+((i+28)%sides)),.18);
  for(let j=0;j<sides;j+=5)trace(Array.from({length:45},(_,i)=>(9+i)*sides+j),.17);
}
function activePlane(){
  const bone=vertebrae[level],position=move(liveState.linked[bone.link],...bone.centre);
  return {y:position[1]+Number(ui.offset.value)/10+.00017,x:position[0],bone};
}
function planeCorners(plane){
  // The local box matches the field sampled in the axial panel.
  const x=plane.x-2.0,z=.15;
  return [[x+5.5,plane.y,z-6.25],[x+5.5,plane.y,z+6.25],[x-5.5,plane.y,z+6.25],[x-5.5,plane.y,z-6.25]].map(p=>project(...p));
}
function drawPlane(corners,back){
  if(back){
    mainCtx.beginPath();mainCtx.moveTo(...corners[0]);for(let j=1;j<4;j++)mainCtx.lineTo(...corners[j]);
    mainCtx.closePath();mainCtx.fillStyle=rgb(palette.fg,.075);mainCtx.fill();
  }else{
    polyline(mainCtx,[...corners,corners[0]],rgb(palette.fg,.76),1.05,[3,2]);
  }
}
function weightArrow(start,magnitude,colour){
  const a=project(...start),b=project(start[0],start[1]-magnitude,start[2]||0);
  if(Math.hypot(b[0]-a[0],b[1]-a[1])<1&&magnitude>.1){
    dot(mainCtx,a[0],a[1],4.6,rgb(palette.bg,.85),rgb(colour));
    if(sp>0){polyline(mainCtx,[[a[0]-2,a[1]-2],[a[0]+2,a[1]+2]],rgb(colour),1);polyline(mainCtx,[[a[0]+2,a[1]-2],[a[0]-2,a[1]+2]],rgb(colour),1);}
    else dot(mainCtx,a[0],a[1],1.5,rgb(colour));
    return {a,b};
  }
  polyline(mainCtx,[a,b],rgb(colour),2.0);
  const d=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const head=Math.min(7,.52*Math.hypot(b[0]-a[0],b[1]-a[1]));
  mainCtx.fillStyle=rgb(colour);mainCtx.beginPath();mainCtx.moveTo(...b);
  mainCtx.lineTo(b[0]-head*Math.cos(d-.46),b[1]-head*Math.sin(d-.46));
  mainCtx.lineTo(b[0]-head*Math.cos(d+.46),b[1]-head*Math.sin(d+.46));mainCtx.closePath();mainCtx.fill();
  return {a,b};
}
function annotation(s,anchor,x,y,align,colour){
  mainCtx.font='500 '+fontSmall+'px '+fontFamily;
  const w=mainCtx.measureText(s).width;
  const end=align==='right'?x-w-4:x+w+4;
  y=clamp(y,13,H-24);
  polyline(mainCtx,[anchor,[end+(align==='right'?-5:5),y],[end,y]],rgb(palette.line,.90),.9);
  // A small background halo keeps the type legible when an orbit places bone behind it.
  mainCtx.save();mainCtx.font='500 '+fontSmall+'px '+fontFamily;mainCtx.textAlign=align;mainCtx.textBaseline='middle';
  mainCtx.lineJoin='round';mainCtx.lineWidth=3;mainCtx.strokeStyle=rgb(palette.bg,.93);mainCtx.strokeText(s,x,y);mainCtx.restore();
  text(mainCtx,s,x,y,align,colour||palette.fg);
}
function renderMarks(){
  const plane=activePlane(),joint=project(0,0);
  const sliceTag=project(plane.x-2,plane.y,0);
  annotation(level+' slice',sliceTag,6,sliceTag[1]-25,'left');
  dot(mainCtx,joint[0],joint[1],3.8,rgb(palette.bg),rgb(palette.fg));
  annotation(W<360?'Base joint':'Spine–pelvis joint',joint,6,joint[1]+(W<360?28:26),'left');
  if(ui.gravity.checked&&!camera.close){
    const c=[...liveState.com,0],m=liveState.torsoMass;
    const arr=weightArrow(c,m*.50,palette.gravity);
    if(Math.abs(cp)>.06)dot(mainCtx,...arr.a,3.1,rgb(palette.gravity),rgb(palette.bg));
    const arm=project(c[0],0,0);
    polyline(mainCtx,[arr.b,arm],rgb(palette.gravity,.65),1,[3,3]);
    polyline(mainCtx,[joint,arm],rgb(palette.gravity,.9),1.2);
    annotation(W<340?'Torso':'Torso weight',arr.a,W-6,arr.a[1]-30,'right');
  }
  if(liveState.mass>0&&!camera.close){
    const p=liveState.object,a=project(...p),rad=Math.min(9,Math.max(5,1.65*S));
    if(camera.scope==='whole')polyline(mainCtx,[project(p[0],p[1],-5.6),project(p[0],p[1],5.6)],rgb(palette.load,.84),2.2);
    const g=mainCtx.createRadialGradient(a[0]-rad*.35,a[1]-rad*.4,.5,a[0],a[1],rad);
    g.addColorStop(0,rgb(mix(palette.purple,palette.bright,.60)));g.addColorStop(1,rgb(palette.load));
    dot(mainCtx,...a,rad,g,rgb(palette.load));
    if(ui.gravity.checked){
      const arr=weightArrow([p[0],p[1]-rad/S,p[2]],liveState.mass*.50,palette.load);
      if(Math.abs(cy)>.54)polyline(mainCtx,[arr.b,project(p[0],-9.5,p[2])],rgb(palette.load,.56),1,[3,3]);
    }
    text(mainCtx,liveState.mass+' kg',a[0],a[1]-rad-9,'center');
    if(Math.abs(cy)>.54){
      const height=-9.5,start=project(0,height),end=project(p[0],height);
      polyline(mainCtx,[start,end],rgb(palette.load,.83),1);
      for(const pt of [start,end])polyline(mainCtx,[[pt[0],pt[1]-3],[pt[0],pt[1]+3]],rgb(palette.load),1);
      text(mainCtx,p[0].toFixed(1)+' cm',(start[0]+end[0])/2,(start[1]+end[1])/2+10,'center',palette.fg);
    }
  }
}
function orientationAndScale(){
  const size=12,ox=20,oy=H-21,labels=[];
  const axes=[['A',[1,0,0]],['L',[0,0,1]],['S',[0,1,0]]]
    .map(([label,axis])=>{const v=cameraPoint(...axis);return {label,v,length:Math.hypot(v[0],v[1])};})
    .sort((a,b)=>b.length-a.length);
  for(const {label,v,length} of axes){
    if(length<.42)continue;
    const x=ox+v[0]*size,y=oy-v[1]*size,lx=x+v[0]*7,ly=y-v[1]*6;
    polyline(mainCtx,[[ox,oy],[x,y]],rgb(palette.line),1);
    if(labels.some(([px,py])=>Math.abs(px-lx)<fontSmall*.77&&Math.abs(py-ly)<fontSmall))continue;
    text(mainCtx,label,lx,ly,'center',palette.muted);labels.push([lx,ly]);
  }
  const cm=camera.close?2:camera.scope==='whole'?10:5,l=cm*S,right=W-6,y=H-8;
  polyline(mainCtx,[[right-l,y-3],[right-l,y],[right,y],[right,y-3]],rgb(palette.line),1.1);
  text(mainCtx,cm+' cm',right-l/2,y-10,'center',palette.muted);
}
function renderScene(){
  fitBuffers();if(W<2||H<2)return;
  const shapes=pregGuideGeometry();frameCamera(shapes);
  const guides=projectedGuides(shapes);
  mainCtx.setTransform(D,0,0,D,0,0);mainCtx.clearRect(0,0,W,H);
  paintGuideGround(mainCtx,guides);
  const plane=activePlane(),corners=planeCorners(plane);
  drawPlane(corners,true);
  boneBuffer.image.data.fill(0);boneBuffer.z.fill(-Infinity);boneBuffer.ids.fill(0);
  for(const b of bones){
    if(camera.close && b.group!=='lumbar'&&b.group!=='sacrum')continue;
    if(camera.scope==='torso' && !['upper','lumbar','sacrum','chest','hip'].includes(b.group))continue;
    prepareBone(b,livePose.transforms[b.id-1]);
    raster(boneBuffer,b,b===plane.bone?palette.selected:(palette.bone[b.group]||palette.ivory));
  }
  tintBoneIntersections(boneBuffer,guides);composeLayer(boneBuffer);
  if(!camera.close&&ui.skin.checked){
    skinBuffer.image.data.fill(0);skinBuffer.z.fill(-Infinity);
    prepareSurface(liveSkin,true);raster(skinBuffer,liveSkin,palette.skin,true);
    const rgba=skinBuffer.image.data;
    for(let i=0;i<boneBuffer.ids.length;i++)if(boneBuffer.ids[i]&&boneBuffer.z[i]>skinBuffer.z[i]+.02)rgba[i*4+3]=0;
    composeLayer(skinBuffer);
    envelopeOutline(liveSkin);gridOnBelly(liveSkin);
  }
  const ghostVisible=!camera.close&&ui.ghost.checked&&(Math.abs(liveState.depth-pinnedState.depth)>.03||Math.abs(liveState.lean-pinnedState.lean)>.04);
  if(ghostVisible)pinnedOutline();
  ui['ref-key'].hidden=!ghostVisible;ui['front-key'].hidden=camera.close||!ui.skin.checked;
  finishGuides(mainCtx,boneBuffer,guides);drawPlane(corners,false);renderMarks();orientationAndScale();
}
