const ringCount=73, sides=56, ringAngles=Array.from({length:sides},(_,i)=>i*2*Math.PI/sides);
const ringShapes=Array.from({length:ringCount},(_,i)=>({h:i-18,section:smoothProfile(i-18)}));
const surfaceFaces=[];
for(let r=0;r<ringCount-1;r++)for(let j=0;j<sides;j++){
  const a=r*sides+j,b=r*sides+(j+1)%sides,c=a+sides,d=b+sides;
  surfaceFaces.push(a,c,b,b,c,d);
}
const shellIndices=new Uint16Array(surfaceFaces);
function makeSurface(stage){
  const nv=ringCount*sides,position=new Float32Array(nv*3),normal=new Float32Array(nv*3),tone=new Float32Array(nv);
  ringShapes.forEach(({h,section},r)=>{
    const [rear,earlyFront,halfWidth,expansion]=section;
    const front=earlyFront+(stage.depth-20.23)*expansion,half=halfWidth+(stage.width-28.45)*.5*expansion;
    const centre=(front+rear)/2,radius=(front-rear)/2,pose=softTransform(h,stage.linked);
    ringAngles.forEach((theta,j)=>{
      const u=Math.cos(theta),id=r*sides+j,p=id*3,localX=centre+radius*u;
      position[p]=pose.a*localX-pose.b*h+pose.x;
      position[p+1]=pose.b*localX+pose.a*h+pose.y;
      position[p+2]=half*Math.sin(theta);
      tone[id]=Math.max(0,expansion)*Math.pow(Math.max(0,(u+.15)/1.15),.8);
    });
  });
  for(let r=0;r<ringCount;r++)for(let j=0;j<sides;j++){
    const i=(r*sides+j)*3,a=(Math.max(r-1,0)*sides+j)*3,b=(Math.min(r+1,ringCount-1)*sides+j)*3;
    const c=(r*sides+(j+sides-1)%sides)*3,d=(r*sides+(j+1)%sides)*3;
    const ax=position[b]-position[a],ay=position[b+1]-position[a+1],az=position[b+2]-position[a+2];
    const bx=position[d]-position[c],by=position[d+1]-position[c+1],bz=position[d+2]-position[c+2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,length=Math.hypot(x,y,z)||1;
    normal[i]=x/length;normal[i+1]=y/length;normal[i+2]=z/length;
  }
  return {position,normal,tone,faces:shellIndices,nv,screen:new Float32Array(nv*4),opacity:new Float32Array(nv)};
}
let pinnedState=describe(pinned), pinnedSkin=makeSurface(pinnedState);
let liveState=describe(current), liveSkin=makeSurface(liveState);
let livePose=standingPose(liveState);
let stateKey='';
function refreshState(){
  const key=[current.week,current.adapt,current.angle,current.mass,current.reach].join('/');
  if(key===stateKey)return;
  const next=describe(current);
  if(!stateKey||next.week!==liveState.week||next.lean!==liveState.lean)liveSkin=makeSurface(next);
  liveState=next;livePose=standingPose(next);stateKey=key;
}
const camera={yaw:-.88,pitch:.30,close:false,scope:'whole'};
const cameras={oblique:[-.88,.30],side:[0,0],front:[-Math.PI/2,0],back:[Math.PI/2,0],top:[Math.PI/2,Math.PI/2],lumbar:[-.62,.18]};
let W=1,H=1,D=1,S=1,OX=0,OY=0,cy=1,sy=0,cp=1,sp=0;
function cameraPoint(x,y,z=0){
  // Positive world z is the subject's left. In an anterior view it appears on screen right.
  const horizontal=cy*x-sy*z,away=-sy*x-cy*z;
  return [horizontal,cp*y-sp*away,sp*y+cp*away];
}
function includeBoneBounds(b,m,include){
  const bb=b.bounds;
  for(let i=0;i<2;i++)for(let j=2;j<4;j++)for(let k=4;k<6;k++){
    const x=bb[i],y=bb[j],z=bb[k];
    include(m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]);
  }
}
function project(x,y,z=0){
  const q=cameraPoint(x,y,z);
  return [OX+S*q[0],OY-S*q[1]];
}
function frameCamera(shapes){
  cy=Math.cos(camera.yaw);sy=Math.sin(camera.yaw);cp=Math.cos(camera.pitch);sp=Math.sin(camera.pitch);
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  function include(x,y,z=0){
    const [a,b]=cameraPoint(x,y,z);left=Math.min(left,a);right=Math.max(right,a);bottom=Math.min(bottom,b);top=Math.max(top,b);
  }
  if(camera.scope==='whole'){
    for(const b of bones)includeBoneBounds(b,livePose.transforms[b.id-1],include);
    if(liveState.mass>0){
      const [x,y]=liveState.object;include(x+2.5,y,6.8);include(x+2.5,y,-6.8);
    }
  }else if(camera.close){
    for(const b of bones.filter(b=>b.group==='lumbar'||b.group==='sacrum')){
      const p=b.position,t=liveState.linked[b.link];
      for(let i=0;i<p.length;i+=18)include(t.a*p[i]-t.b*p[i+1]+t.x,t.b*p[i]+t.a*p[i+1]+t.y,p[i+2]);
    }
  }else{
    const surfaces=ui.ghost.checked?[liveSkin,pinnedSkin]:[liveSkin];
    for(const skin of surfaces){
      for(let i=0;i<skin.position.length;i+=12)include(skin.position[i],skin.position[i+1],skin.position[i+2]);
    }
    if(liveState.mass>0){
      const [x,y]=liveState.object;include(x+3.3,y,0);include(x-3.3,y,0);include(x,y,3.3);include(x,y,-3.3);
    }
  }
  includeGuides(shapes,include);
  const padX=Math.min(W*.14,53),padY=24;
  S=Math.min((W-2*padX)/Math.max(1,right-left),(H-2*padY-10)/Math.max(1,top-bottom));
  OX=W*.5-S*(left+right)/2;OY=(H-5)*.5+S*(top+bottom)/2;
}
function makeBuffer(){
  const canvas=document.createElement('canvas');
  return {canvas,ctx:canvas.getContext('2d'),image:null,z:null,ids:null};
}
const boneBuffer=makeBuffer(),skinBuffer=makeBuffer();
function fitBuffers(){
  const rect=main.getBoundingClientRect();W=rect.width;H=rect.height;
  D=Math.min(1.8,Math.max(1.5,window.devicePixelRatio||1));
  const w=Math.max(1,Math.round(W*D)),h=Math.max(1,Math.round(H*D));
  if(w!==main.width||h!==main.height||!boneBuffer.image){
    main.width=w;main.height=h;
    for(const layer of [boneBuffer,skinBuffer]){
      layer.canvas.width=w;layer.canvas.height=h;layer.image=layer.ctx.createImageData(w,h);layer.z=new Float32Array(w*h);
    }
    boneBuffer.ids=new Uint8Array(w*h);
  }
}
function prepareBone(b,t){
  const p=b.position,n=b.normal,v=b.screen,scale=D*S,ox=OX*D,oy=OY*D;
  const m=compose([cy,0,-sy,0,sp*sy,cp,sp*cy,0,-cp*sy,sp,-cp*cy,0],t);
  for(let i=0,j=0,k=0;i<p.length;i+=3,j+=4,k++){
    const x=p[i],y=p[i+1],z=p[i+2],vx=n[i],vy=n[i+1],vz=n[i+2];
    v[j]=ox+scale*(m[0]*x+m[1]*y+m[2]*z+m[3]);
    v[j+1]=oy-scale*(m[4]*x+m[5]*y+m[6]*z+m[7]);
    v[j+2]=m[8]*x+m[9]*y+m[10]*z+m[11];
    const nx=m[0]*vx+m[1]*vy+m[2]*vz,ny=m[4]*vx+m[5]*vy+m[6]*vz,nz=m[8]*vx+m[9]*vy+m[10]*vz;
    const diffuse=Math.max(0,-.43*nx+.64*ny+.64*nz),fill=Math.max(0,.72*nx+.34*ny+.36*nz);
    const spec=Math.pow(Math.max(0,-.26*nx+.37*ny+.89*nz),15);
    v[j+3]=(.58+.43*diffuse+.105*fill+.12*spec)*(.66+.34*b.ao[k]/255);
  }
}
function prepareSurface(mesh,shade){
  const p=mesh.position,n=mesh.normal,v=mesh.screen,scale=D*S;
  for(let i=0,j=0,k=0;i<p.length;i+=3,j+=4,k++){
    const az=-sy*p[i]-cy*p[i+2];
    v[j]=OX*D+scale*(cy*p[i]-sy*p[i+2]);v[j+1]=OY*D-scale*(cp*p[i+1]-sp*az);v[j+2]=sp*p[i+1]+cp*az;
    if(!shade)continue;
    const nx=cy*n[i]-sy*n[i+2],z0=-sy*n[i]-cy*n[i+2],ny=cp*n[i+1]-sp*z0,nz=sp*n[i+1]+cp*z0;
    const rim=(1-Math.min(1,Math.abs(nz)))**2,tone=mesh.tone[k];
    v[j+3]=Math.max(0,Math.min(1,.72+.19*Math.max(0,-.52*nx+.55*ny+.65*nz)+.11*rim));
    mesh.opacity[k]=(.045+.17*tone+.24*rim+.10*rim*tone)*255;
  }
}
function raster(layer,mesh,colour,isSkin=false){
  const width=layer.canvas.width,height=layer.canvas.height,v=mesh.screen,faces=mesh.faces;
  const buffer=layer.image.data,zbuf=layer.z,ids=layer.ids,id=mesh.id;
  const neutral=isSkin?mix(palette.fg,palette.teal,.19):colour;
  const change=isSkin?palette.skin.map((c,i)=>c-neutral[i]):null;
  for(let j=0;j<faces.length;j+=3){
    const ia=faces[j],ib=faces[j+1],ic=faces[j+2],a=ia*4,b=ib*4,c=ic*4;
    const x0=v[a],y0=v[a+1],x1=v[b]-x0,y1=v[b+1]-y0,x2=v[c]-x0,y2=v[c+1]-y0;
    const det=x1*y2-y1*x2;if(Math.abs(det)<.02)continue;
    const xmin=Math.max(0,Math.ceil(x0+Math.min(0,x1,x2)-.5)),xmax=Math.min(width-1,Math.floor(x0+Math.max(0,x1,x2)-.5));
    const ymin=Math.max(0,Math.ceil(y0+Math.min(0,y1,y2)-.5)),ymax=Math.min(height-1,Math.floor(y0+Math.max(0,y1,y2)-.5));
    if(xmin>xmax||ymin>ymax)continue;
    const ux=y2/det,uy=-x2/det,vx=-y1/det,vy=x1/det;
    const u0=(xmin+.5-x0)*ux+(ymin+.5-y0)*uy,v0=(xmin+.5-x0)*vx+(ymin+.5-y0)*vy;
    const z=v[a+2],zu=v[b+2]-z,zv=v[c+2]-z,l=v[a+3],lu=v[b+3]-l,lv=v[c+3]-l;
    let tint=0,tu=0,tv=0,alpha=255,au=0,av=0;
    if(isSkin){
      tint=mesh.tone[ia];tu=mesh.tone[ib]-tint;tv=mesh.tone[ic]-tint;
      alpha=mesh.opacity[ia];au=mesh.opacity[ib]-alpha;av=mesh.opacity[ic]-alpha;
    }
    for(let y=ymin,rowU=u0,rowV=v0;y<=ymax;y++,rowU+=uy,rowV+=vy){
      for(let x=xmin,u=rowU,w=rowV,cell=y*width+xmin;x<=xmax;x++,u+=ux,w+=vx,cell++){
        if(u<-.0001||w<-.0001||u+w>1.0001)continue;
        const d=z+zu*u+zv*w;if(d<=zbuf[cell])continue;zbuf[cell]=d;
        const shade=l+lu*u+lv*w,index=cell*4;
        if(isSkin){
          const t=tint+tu*u+tv*w;
          buffer[index]=(neutral[0]+change[0]*t)*shade;
          buffer[index+1]=(neutral[1]+change[1]*t)*shade;
          buffer[index+2]=(neutral[2]+change[2]*t)*shade;
          buffer[index+3]=alpha+au*u+av*w;
        }else{
          buffer[index]=colour[0]*shade;buffer[index+1]=colour[1]*shade;
          buffer[index+2]=colour[2]*shade;buffer[index+3]=255;ids[cell]=id;
        }
      }
    }
  }
}
function composeLayer(layer){
  layer.ctx.putImageData(layer.image,0,0);
  mainCtx.drawImage(layer.canvas,0,0,W,H);
}
function contour(mesh,r0,r1){
  const top=new Float32Array(Math.ceil(H/2)+3);top.fill(Infinity);
  const far=new Float32Array(top.length);far.fill(-Infinity);
  const v=mesh.screen;
  function add(a,b){
    const ax=v[a]/D,ay=v[a+1]/D,bx=v[b]/D,by=v[b+1]/D;
    if(Math.abs(by-ay)<.05)return;
    const lower=Math.max(0,Math.ceil(Math.min(ay,by)/2)),upper=Math.min(top.length-1,Math.floor(Math.max(ay,by)/2));
    for(let i=lower;i<=upper;i++){
      const x=ax+(bx-ax)*(i*2-ay)/(by-ay);
      if(x<top[i])top[i]=x;if(x>far[i])far[i]=x;
    }
  }
  for(let r=r0;r<=r1;r++)for(let j=0;j<sides;j++){
    const a=(r*sides+j)*4;
    if(r<r1)add(a,a+sides*4);
    add(a,(r*sides+(j+1)%sides)*4);
  }
  const left=[],right=[];
  for(let i=0;i<top.length;i++)if(Number.isFinite(top[i])){left.push([top[i],i*2]);right.push([far[i],i*2]);}
  return {left,right};
}
function polyline(c,points,colour,width=1,dash=[]){
  if(!points.length)return;
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.setLineDash(dash);c.strokeStyle=colour;c.lineWidth=width;c.stroke();c.setLineDash([]);
}
function dot(c,x,y,r,fill,border=null){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=1.35;c.stroke();}
}
function text(c,s,x,y,align='left',colour=palette.fg,size=fontSmall){
  c.font='500 '+size+'px '+fontFamily;c.textBaseline='middle';c.textAlign=align;c.fillStyle=rgb(colour);c.fillText(s,x,y);
}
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
