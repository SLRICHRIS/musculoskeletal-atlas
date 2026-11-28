const atlasMain=ui['atlas-main'],atlasDetail=ui['atlas-detail'];
const atlasOrientations={front:[-Math.PI/2,0],back:[Math.PI/2,0],right:[0,0],left:[Math.PI,0],top:[Math.PI/2,Math.PI/2],oblique:[-.88,.30]};
const regionLabels={skull:'Skull and jaw',spine:'Vertebral column',chest:'Rib cage',shoulder:'Shoulder girdle',pelvis:'Pelvis',arm:'Arm and forearm',hand:'Hand',leg:'Thigh and leg',foot:'Foot'};
const regionOrder=Object.keys(regionLabels);
const digits=['','thumb','index finger','middle finger','ring finger','little finger'];
const toes=['','great toe','second toe','third toe','fourth toe','fifth toe'];
const vocabulary={
  SKULL_CRANIAL_MAXILLA:'Cranium and upper jaw',SKULL_MANDIBLE:'Mandible',SACRUM:'Sacrum and coccyx',
  HIP:'hip bone',STERNUM:'Sternum',SCAPULA:'scapula',CLAVICLE:'clavicle',FEMUR:'femur',PATELLA:'patella',
  HUMERUS:'humerus',RADIUS:'radius',ULNA:'ulna',TIBIA:'tibia',FIBULA:'fibula'
};
const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);
function boneLabel(b){
  const core=b.name.replace(/_(LEFT|RIGHT)$/,''),side=b.side?capital(b.side.toLowerCase())+' ':'';
  let term=vocabulary[core];
  if(core.startsWith('VERTEBRA_')){
    const code=core.split('_')[1],names={C:'Cervical',T:'Thoracic',L:'Lumbar'};
    if(code==='C1')return 'C1 · Atlas';if(code==='C2')return 'C2 · Axis';
    return code+' · '+names[code[0]]+' vertebra';
  }
  if(core.startsWith('RIB_'))term='rib '+core.split('_')[1];
  if(core.startsWith('METACARPAL_'))term='metacarpal '+core.split('_')[1];
  if(core.startsWith('METATARSAL_'))term='metatarsal '+core.split('_')[1];
  if(core.startsWith('PHALANGE_')){
    const [,part,n]=core.split('_');term=(part==='HAND'?digits[n]:toes[n])+' phalanges';
  }
  if(!term)term=core.toLowerCase().replaceAll('_',' ');
  return capital(side+term);
}
const bodyNotes={
  SKULL_CRANIAL_MAXILLA:'The cranium and upper jaw share one CT label. The mandible can be selected separately.',
  SKULL_MANDIBLE:'The mandible is the lower jaw.',SACRUM:'The sacrum joins the spine to the hip bones. Its atlas label includes the coccyx.',
  SCAPULA:'The scapula is the shoulder blade.',CLAVICLE:'The clavicle is the collarbone, between the sternum and shoulder blade.',
  HUMERUS:'The humerus is the upper arm bone. The elbow end has partial CT coverage.',
  RADIUS:'The radius is the forearm bone on the thumb side. The elbow end has partial CT coverage.',
  ULNA:'The ulna is the forearm bone on the little-finger side. The elbow end has partial CT coverage.',
  FEMUR:'The femur is the thigh bone between the hip and knee.',PATELLA:'The patella is the kneecap.',
  TIBIA:'The tibia is the larger, medial bone of the leg below the knee.',FIBULA:'The fibula is the slender bone on the outer side of the leg.',
  HIP:'Each hip bone contains the socket for the head of the femur.',STERNUM:'The sternum is the breastbone, at the front of the rib cage.',
  CALCANEUS:'The calcaneus is the heel bone.',TALUS:'The talus connects the foot with the leg at the ankle.'
};
function selectedNote(b){
  const key=b.name.replace(/_(LEFT|RIGHT)$/,'');
  if(bodyNotes[key])return bodyNotes[key];
  if(key.startsWith('VERTEBRA_')){
    const code=key.split('_')[1];
    if(code==='L6')return 'This female reference has a sixth lumbar vertebra, an anatomical variation.';
    return code[0]==='C'?'A cervical vertebra in the neck.':code[0]==='T'?'A thoracic vertebra in the part of the spine that supports the rib cage.':'A lumbar vertebra in the lower back.';
  }
  if(key.startsWith('PHALANGE_'))return 'The phalanges of this '+(b.region==='hand'?'finger':'toe')+' share one atlas label.';
  if(key.startsWith('METACARPAL_'))return 'A metacarpal bone in the palm.';
  if(key.startsWith('METATARSAL_'))return 'A metatarsal bone between the tarsal bones and toes.';
  if(key.startsWith('RIB_'))return 'One of the twelve paired ribs of this reference skeleton.';
  return b.region==='hand'?'A carpal bone of the wrist.':'A tarsal bone of the foot.';
}
function belongs(b,region){
  if(region==='all')return true;
  if(region==='spine')return b.region==='spine'||b.name==='SACRUM';
  if(region==='lumbar')return b.group==='lumbar'||b.name==='SACRUM';
  const [part,side]=region.split('-');return b.region===part&&(!side||b.side===side);
}
const anatomy={region:'all',subset:bones,chosen:null,yaw:-.88,pitch:.30,detailYaw:-.92,detailPitch:.10};
const alphaSort=new Intl.Collator('en',{numeric:true});
function populateStructures(){
  const selector=ui.structure;selector.replaceChildren();
  const everything=document.createElement('option');everything.value='all';everything.textContent='All structures';selector.append(everything);
  for(const category of regionOrder){
    const group=anatomy.subset.filter(b=>b.region===category);
    if(!group.length)continue;
    group.sort((a,b)=>alphaSort.compare(boneLabel(a),boneLabel(b)));
    const options=document.createElement('optgroup');options.label=regionLabels[category];
    for(const b of group){const node=document.createElement('option');node.value=b.name;node.textContent=boneLabel(b);options.append(node);}
    selector.append(options);
  }
  selector.value=anatomy.chosen?.name||'all';
}
function selectStructure(b){
  anatomy.chosen=b||null;ui.structure.value=b?b.name:'all';
  if(b){anatomy.detailYaw=anatomy.yaw+.38;anatomy.detailPitch=clamp(anatomy.pitch+.095,-1.10,1.10);}
  invalidate(true);
}
function viewName(yaw,pitch){
  if(pitch>1.39)return 'From above';if(pitch< -1.39)return 'From below';
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  if(Math.abs(pitch)<.15){
    if(dx>.96)return 'Front view';if(dx<-.96)return 'Back view';
    if(dz>.96)return 'Left side';if(dz<-.96)return 'Right side';
  }
  return dx>0?'Anterior oblique view':'Posterior oblique view';
}
function companionView(){
  if(!visibleGuides())return [anatomy.yaw+Math.PI,-anatomy.pitch];
  if(guideState.companion)return guideState.companion;
  const pair=guidePairs[guideState.pair];return pair?pair.camera:atlasOrientations.front;
}
function atlasReadouts(){
  const b=anatomy.chosen,tag=ui.region.selectedOptions[0].textContent;
  const first=viewName(anatomy.yaw,anatomy.pitch),pair=guidePairs[guideState.pair],aligned=visibleGuides()&&!guideState.companion;
  const second=b?boneLabel(b):viewName(...companionView())+(aligned&&pair&&guideState.axes?' · axis end-on':'');
  ui['primary-title'].textContent=first;ui['detail-title'].textContent=second;
  ui.description.textContent=b?selectedNote(b):'Drag to rotate. Select a bone in either view for a close-up.';
  ui['clear-selection'].hidden=!b;
  ui['clear-selection'].textContent=visibleGuides()?'Return to reference view':'Show opposite view';
  ui.realign.hidden=!!b||!visibleGuides()||!guideState.companion;
  const guides=guideModeText(),motion=availableDemo()?' Trunk movement '+demoLabel()+'.':'';
  atlasMain.setAttribute('aria-label',tag+', '+first.toLowerCase()+(b?'. Highlighted structure: '+boneLabel(b):'')+'. '+guides+motion);
  atlasDetail.setAttribute('aria-label',(b?'Magnified '+boneLabel(b)+'. '+selectedNote(b):tag+', '+second.toLowerCase()+'.')+' '+guides);
}
function getPanel(canvas){
  const layer=makeBuffer();return {canvas,ctx:canvas.getContext('2d'),layer,dpr:1};
}
const atlasPanels=[getPanel(atlasMain),getPanel(atlasDetail)];
function setupAtlasPanel(panel){
  const box=panel.viewport||panel.canvas.getBoundingClientRect();W=box.width;H=box.height;
  if(W<2||H<2)return false;
  D=Math.min(2,Math.max(1.7,window.devicePixelRatio||1));panel.dpr=D;
  const w=Math.round(W*D),h=Math.round(H*D),l=panel.layer;
  if(panel.canvas.width!==w||panel.canvas.height!==h||l.canvas.width!==w||l.canvas.height!==h||!l.image){
    panel.canvas.width=l.canvas.width=w;panel.canvas.height=l.canvas.height=h;
    l.image=l.ctx.createImageData(w,h);l.z=new Float32Array(w*h);l.ids=new Uint8Array(w*h);
  }
  l.image.data.fill(0);l.z.fill(-Infinity);l.ids.fill(0);return true;
}
function fitAtlas(members,yaw,pitch,shapes){
  cy=Math.cos(yaw);sy=Math.sin(yaw);cp=Math.cos(pitch);sp=Math.sin(pitch);
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  const include=(x,y,z)=>{
    const h=cy*x-sy*z,v=cp*y+sp*(sy*x+cy*z);
    l=Math.min(l,h);r=Math.max(r,h);b=Math.min(b,v);t=Math.max(t,v);
  };
  const whole=members.length===bones.length;
  const pose=whole?neutralSkeleton:atlasPose;
  for(const bone of members)includeBoneBounds(bone,pose.transforms[bone.id-1],include);
  includeGuides(shapes,include);
  const padX=shapes.length?20:whole?(W<170?5:15):Math.min(18,W*.09);
  const padY=shapes.length?54:whole?29:42;
  S=Math.min((W-padX*2)/Math.max(.1,r-l),(H-padY)/Math.max(.1,t-b));
  OX=W*.50-S*(r+l)/2;OY=(H-(shapes.length?12:8))*.50+S*(t+b)/2;
}
function endCentroid(bone,upper){
  const bound=bone.bounds[upper?3:2],sum=[0,0,0];let n=0;
  for(let i=0;i<bone.position.length;i+=3){
    if(Math.abs(bone.position[i+1]-bound)>.38)continue;
    for(let k=0;k<3;k++)sum[k]+=bone.position[i+k];n++;
  }
  return times(sum,1/n);
}
const elbowGap=mix(endCentroid(byName.get('HUMERUS_RIGHT'),false),endCentroid(byName.get('ULNA_RIGHT'),true),.5);
function leader(c,label,bone,side,dy=0,anchor){
  if(!bone)return;
  const a=project(...point3(atlasPose.transforms[bone.id-1],anchor||bone.boxCentre)),pad=4;
  const y=clamp(a[1]+dy,20,H-28),x=side==='left'?pad:W-pad;
  c.font='500 '+fontSmall+'px '+fontFamily;
  const w=c.measureText(label).width,stop=side==='left'?x+w+5:x-w-5;
  polyline(c,[a,[stop+(side==='left'?6:-6),y],[stop,y]],rgb(palette.line,.84),.85);
  dot(c,a[0],a[1],1.65,rgb(palette.muted));
  text(c,label,x,y,side);
}
function atlasScale(c){
  const choices=[.1,.2,.5,1,2,5,10,20,50],target=Math.min(53,W*.22);
  const cm=choices.reduce((a,b)=>Math.abs(a*S-target)<=Math.abs(b*S-target)?a:b);
  const x=W-5,y=H-5,len=cm*S;
  polyline(c,[[x-len,y-3],[x-len,y],[x,y],[x,y-3]],rgb(palette.line),1.1);
  text(c,cm>=1?cm+' cm':Math.round(cm*10)+' mm',x-len/2,y-10,'center',palette.muted);
}
function drawAtlasPanel(panel,index){
  if(!setupAtlasPanel(panel))return;
  const {ctx:c,layer}=panel,isDetail=index===1&&!!anatomy.chosen;
  const members=isDetail?[anatomy.chosen]:anatomy.subset;
  const [yaw,pitch]=index===0?[anatomy.yaw,anatomy.pitch]:isDetail?[anatomy.detailYaw,anatomy.detailPitch]:companionView();
  const whole=members.length===bones.length;
  const shapes=visibleGuides()?guideGeometry(whole?neutralBounds:boundsFor(members,atlasPose.transforms),whole?origin3:null):[];
  fitAtlas(members,yaw,pitch,shapes);
  const projected=projectedGuides(shapes);
  for(const b of members){
    prepareBone(b,atlasPose.transforms[b.id-1]);
    const colour=b===anatomy.chosen?palette.selected:palette.ivory;
    raster(layer,b,colour);
  }
  tintBoneIntersections(layer,projected);layer.ctx.putImageData(layer.image,0,0);
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);paintGuideGround(c,projected);c.drawImage(layer.canvas,0,0,W,H);
  finishGuides(c,layer,projected,index===0&&!isDetail);
  if(index===1&&!isDetail&&shapes.length===1&&!guideState.companion)planeViewDirections(c);
  if(!shapes.length&&whole&&W>285&&Math.abs(Math.sin(yaw))>.58&&Math.abs(pitch)<1.1){
    const front=-Math.sin(yaw)>0;
    if(front){
      leader(c,'Skull',byName.get('SKULL_CRANIAL_MAXILLA'),'left',-5);
      leader(c,'Rib cage',byName.get('RIB_5_LEFT'),'right',-10);
      if(W>365&&Math.abs(Math.cos(yaw))<.35)leader(c,'Elbow scan gap',byName.get('HUMERUS_RIGHT'),'left',-3,elbowGap);
      leader(c,'Pelvis',byName.get('HIP_RIGHT'),'left',5);
      leader(c,'Femur',byName.get('FEMUR_LEFT'),'right',-4);
      leader(c,'Foot',byName.get('METATARSAL_3_RIGHT'),'left',-14);
    }else{
      leader(c,'Scapula',byName.get('SCAPULA_LEFT'),'left',-8);
      leader(c,'Spine',byName.get('VERTEBRA_T11'),'right',-5);
      leader(c,'Sacrum',byName.get('SACRUM'),'left',5);
      leader(c,'Tibia',byName.get('TIBIA_RIGHT'),'right',-3);
    }
  }
  if(!guideState.axes&&!isDetail&&Math.abs(Math.sin(yaw))>.8&&Math.abs(pitch)<1.1){
    const front=-Math.sin(yaw)>0;
    text(c,front?'R':'L',7,14,'left',palette.muted);text(c,front?'L':'R',W-7,14,'right',palette.muted);
  }
  atlasScale(c);
}
function renderAtlas(){
  atlasReadouts();
  for(let i=0;i<atlasPanels.length;i++)drawAtlasPanel(atlasPanels[i],i);
}
function hitOnPanel(panel,x,y){
  const rect=panel.canvas.getBoundingClientRect(),w=panel.layer.canvas.width,h=panel.layer.canvas.height;
  const xx=Math.floor((x-rect.left)*panel.dpr),yy=Math.floor((y-rect.top)*panel.dpr),ids=panel.layer.ids;
  if(xx<0||xx>=w||yy<0||yy>=h||!ids)return null;
  if(ids[yy*w+xx])return bones[ids[yy*w+xx]-1];
  let near=null,best=Infinity;
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    const a=xx+i,b=yy+j,dist=i*i+j*j;if(a<0||b<0||a>=w||b>=h||dist>=best)continue;
    const id=ids[b*w+a];if(id){best=dist;near=bones[id-1];}
  }
  return near;
}
function installAtlasPointer(panel,index){
  const canvas=panel.canvas;let active=null;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||active)return;
    const detail=index===1&&!!anatomy.chosen,companion=index===1&&!detail&&visibleGuides();
    const [yaw,pitch]=detail?[anatomy.detailYaw,anatomy.detailPitch]:companion?companionView():[anatomy.yaw,anatomy.pitch];
    active={id:e.pointerId,x:e.clientX,y:e.clientY,detail,companion,holding:false,yaw,pitch};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||e.pointerId!==active.id)return;
    const dx=e.clientX-active.x,dy=e.clientY-active.y;
    if(!active.holding&&Math.hypot(dx,dy)>4&&(e.pointerType!=='touch'||Math.abs(dx)>Math.abs(dy))){
      canvas.setPointerCapture(e.pointerId);active.holding=true;
    }
    if(!active.holding)return;
    const yaw=active.yaw+dx*.012,pitch=clamp(active.pitch+(index===1&&!active.detail&&!active.companion?-1:1)*dy*.008,-Math.PI/2,Math.PI/2);
    if(active.detail){anatomy.detailYaw=yaw;anatomy.detailPitch=pitch;}
    else if(active.companion){guideState.companion=[yaw,pitch];}
    else{anatomy.yaw=yaw;anatomy.pitch=pitch;ui['atlas-view'].value='free';}
    invalidate();
  });
  window.addEventListener('pointerup',e=>{
    if(!active||active.id!==e.pointerId)return;
    if(!active.holding&&!active.detail&&Math.hypot(e.clientX-active.x,e.clientY-active.y)<6){
      const b=hitOnPanel(panel,e.clientX,e.clientY);if(b)selectStructure(b);
    }
    active=null;
  });
  for(const ev of ['pointercancel','lostpointercapture'])window.addEventListener(ev,e=>{if(active&&active.id===e.pointerId)active=null;});
}
function setMode(preg){
  if(!inCases&&inPregnancy===preg)return;
  rememberGuideDisclosure();
  if(root.dataset.focus==='true')focusViewer(false);
  inCases=false;stopCasePlay();ui['case-panel'].hidden=true;ui['cases-button'].setAttribute('aria-pressed','false');
  stopPlay();demo.playing=false;inPregnancy=preg;root.dataset.mode=preg?'pregnancy':'skeleton';
  ui['guide-panel'].open=guideDisclosure[root.dataset.mode];
  ui['anatomy-button'].setAttribute('aria-pressed',String(!preg));ui['preg-button'].setAttribute('aria-pressed',String(preg));
  ui['atlas-panel'].hidden=preg;ui['preg-panel'].hidden=!preg;updateGuideText();invalidate(true);
}
function initExplorer(){
  populateStructures();
  ui['anatomy-button'].addEventListener('click',()=>setMode(false));
  ui['preg-button'].addEventListener('click',()=>setMode(true));
  ui.region.addEventListener('change',()=>{
    anatomy.region=ui.region.value;anatomy.subset=bones.filter(b=>belongs(b,anatomy.region));anatomy.chosen=null;
    resetDemo();guideState.companion=null;updateGuideText();populateStructures();invalidate(true);
  });
  ui.structure.addEventListener('change',()=>selectStructure(byName.get(ui.structure.value)));
  ui['clear-selection'].addEventListener('click',()=>selectStructure(null));
  ui['atlas-view'].addEventListener('change',()=>{
    const pose=atlasOrientations[ui['atlas-view'].value];if(!pose)return;
    [anatomy.yaw,anatomy.pitch]=pose;anatomy.detailYaw=pose[0];anatomy.detailPitch=pose[1];invalidate(true);
  });
  for(let i=0;i<atlasPanels.length;i++){
    installAtlasPointer(atlasPanels[i],i);
    new ResizeObserver(()=>invalidate()).observe(atlasPanels[i].canvas);
  }
}
