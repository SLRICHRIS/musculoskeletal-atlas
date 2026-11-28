function inversePose(m){
  const n=[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0];
  const t=point3(n,[-m[3],-m[7],-m[11]]);n[3]=t[0];n[7]=t[1];n[11]=t[2];return n;
}
const matFor=(pose,name)=>pose.transforms[byName.get(name).id-1];
const qBone=(name)=>byName.get(name);
const boundMid=(name)=>qBone(name).boxCentre;
const pairCodes=['L6','L5','L4','L3','L2','L1','T12','T11','T10','T9','T8','T7','T6','T5','T4','T3','T2','T1'];
const vertebraAt=(i)=>'VERTEBRA_'+pairCodes[Math.max(0,Math.min(17,i-1))];
const caseSites={
 spine:{at:[-1.5,24,0],bone:'SACRUM',w:43,h:69,cam:[Math.PI/2,.025],parts:b=>['spine','pelvis','chest'].includes(b.region)},
 lowercurve:{at:[-2,10,0],bone:'SACRUM',w:29,h:45,cam:[0,0],parts:b=>['spine','pelvis'].includes(b.region)},
 lumbar:{at:lumbarDisc.c,bone:'VERTEBRA_L5',w:11.2,h:12.6,cam:[-.25,.08],parts:b=>['L3','L4','L5','L6'].some(n=>b.name==='VERTEBRA_'+n)},
 fusion:{at:refVertebra.L3.c,bone:'VERTEBRA_L4',w:11.6,h:20.5,cam:[-.65,.08],parts:b=>b.group==='lumbar'||b.name==='SACRUM'},
 wedge:{at:refVertebra.T12.c,bone:'VERTEBRA_T12',w:12,h:15,cam:[0,.04],parts:b=>['T10','T11','T12','L1','L2'].some(n=>b.name==='VERTEBRA_'+n)},
 bone:{at:refVertebra.L3.c,bone:'VERTEBRA_L3',w:8.8,h:8.0,cam:[-.66,.28],parts:b=>b.name==='VERTEBRA_L3'},
  arch:{at:[-2.55,5.35,.23],bone:'VERTEBRA_L5',w:12.5,h:10.8,cam:[Math.PI/2,1.20],parts:b=>b.name==='VERTEBRA_L5'},
 neck:{at:cervicalDisc.c,bone:'VERTEBRA_C6',w:7.4,h:7.8,cam:[2.32,1.05],parts:b=>/^VERTEBRA_C[4-7]$/.test(b.name)},
 pelvis:{at:[0,-5,0],bone:'SACRUM',w:35,h:26,cam:[-1.45,.12],parts:b=>b.region==='pelvis'||b.name==='VERTEBRA_L6'},
 pubis:{at:[3,-10.6,0],bone:'SACRUM',w:19.6,h:16.8,cam:[-Math.PI/2,.13],parts:b=>b.region==='pelvis'},
 si:{at:calibration.si.LEFT,bone:'SACRUM',w:18,h:16,cam:[2.11,.1],parts:b=>b.region==='pelvis'},
 jaw:{at:[6,60,0],bone:'SKULL_MANDIBLE',w:24.5,h:23,cam:[-.27,.035],parts:b=>b.region==='skull'||/^VERTEBRA_C[1-3]$/.test(b.name)},
 shoulder:{at:calibration.shoulder.slice(0,3),bone:'HUMERUS_LEFT',w:22,h:22,cam:[-1.70,.12],parts:b=>b.side==='LEFT'&&(b.region==='shoulder'||b.name==='HUMERUS_LEFT')},
 ac:{at:calibration.ac,bone:'SCAPULA_LEFT',w:16,h:15,cam:[-1.58,.10],parts:b=>b.side==='LEFT'&&(b.region==='shoulder'||b.name==='HUMERUS_LEFT')},
 wrist:{at:calibration.wrist,bone:'RADIUS_LEFT',w:12,h:13,cam:[-1.07,.03],parts:b=>b.side==='LEFT'&&(b.region==='hand'||b.name==='RADIUS_LEFT'||b.name==='ULNA_LEFT')},
 hand:{at:calibration.mcp[2],bone:'METACARPAL_3_LEFT',w:17,h:17,cam:[.06,.23],parts:b=>b.side==='LEFT'&&b.region==='hand'},
 hip:{at:calibration.hip.slice(0,3),bone:'HIP_LEFT',w:17,h:17,cam:[-1.55,.05],parts:b=>b.name==='FEMUR_LEFT'||b.name==='HIP_LEFT'||b.name==='SACRUM'},
 knee:{at:calibration.knee,bone:'TIBIA_LEFT',w:17,h:18,cam:[-Math.PI/2,0],parts:b=>b.side==='LEFT'&&b.region==='leg'},
 ankle:{at:[-2,-81,4],bone:'TIBIA_LEFT',w:18,h:24,cam:[.09,.06],parts:b=>b.side==='LEFT'&&(['TIBIA_LEFT','FIBULA_LEFT'].includes(b.name)||b.region==='foot')},
 foot:{at:calibration.mtp,bone:'METATARSAL_1_LEFT',w:14.5,h:16,cam:[Math.PI/2,1.47],parts:b=>b.side==='LEFT'&&b.region==='foot'}
};
const cutawayCases=new Set(['hernia','bulge','canal','cervical']);
function suggestedView(id,whole=false){
  if(id==='pgp')return [caseState.sites==='back'?Math.PI/2:-Math.PI/2,.08];
  if(id==='kyphosis')return [0,.018];
  if(id==='scoliosis')return [Math.PI/2,.025];
  if(whole)return [id==='lordosis'||id==='flatback'?0:-Math.PI/2,.025];
  if(id==='pars')return [.72,.61];
  if(cutawayCases.has(id))return [2.10,1.04];
  if(id==='foramen')return [Math.PI-.20,.09];
  if(id==='drift'){
    const palm=point3(matFor(neutralSkeleton,'METACARPAL_3_LEFT'),plus(calibration.mcp[2],calibration.palm)),c=point3(matFor(neutralSkeleton,'METACARPAL_3_LEFT'),calibration.mcp[2]);
    const dir=unit(minus(palm,c));return [Math.atan2(-dir[0],-dir[2]),Math.asin(dir[1])];
  }
  if(id==='radius')return [1.12,.10];
  return caseSites[caseById.get(id).site].cam;
}
let postureKey='',casePosture=null;
function stageForCase(){
  const key=caseState.posture+'/'+(caseState.posture==='pregnancy'?Math.round(current.week):0);
  if(key===postureKey)return casePosture;
  const preg=caseState.posture==='pregnancy';
  const stage=describe({...defaults,week:preg?Math.round(current.week):9,angle:caseState.posture==='bend'?15:0,adapt:preg,mass:0});
  stage.pose=standingPose(stage);stage.skin=preg?makeSurface(stage):null;postureKey=key;casePosture=stage;return stage;
}
function stiffStage(stage,t){
  const links=[{a:1,b:0,x:0,y:0}];let angle=0;
  atlas.pivots.forEach(([x,y],i)=>{
    angle+=-stage.lean*radians*weights[i]*(i>=2&&i<=4?1-t:1);
    const a=Math.cos(angle),b=Math.sin(angle),last=links[i];
    links.push({a,b,x:(last.a-a)*x-(last.b-b)*y+last.x,y:(last.b-b)*x+(last.a-a)*y+last.y});
  });
  return {...stage,linked:links};
}
function crest(y,a,b){const t=(y-a)/(b-a);return t<=0||t>=1?0:Math.sin(Math.PI*t)**2;}
function curveDelta(id,code,t){
  const c=refVertebra[code].c,y=c[1],lumRef=pairCodes.slice(0,7).map(k=>refVertebra[k].c);
  const thStart=refVertebra.T12.c[1],thEnd=refVertebra.T1.c[1]+1;
  if(id==='scoliosis'){
    const wave=h=>t*(-3.7*crest(h,thStart,thEnd)+1.25*crest(h,0,thStart));
    const tilt=Math.atan((wave(y+.25)-wave(y-.25))/.5);
    const rot=compose(rotationAround(Xaxis,tilt),rotationAround(Yaxis,12*t*crest(y,thStart,thEnd)*radians));
    return compose(translate([0,0,wave(y)]),anchored(rot,c));
  }
  if(id==='flatback'){
    const lo=lumRef[0],hi=lumRef[lumRef.length-1],line=py=>lo[0]+(hi[0]-lo[0])*clamp((py-lo[1])/(hi[1]-lo[1]),0,1);
    let x=0,slope=0;
    if(y>=lo[1]&&y<=hi[1]){
      x=(line(y)-c[0])*t;const i=lumRef.findIndex(k=>k[1]===y),l=lumRef[Math.max(0,i-1)],h=lumRef[Math.min(lumRef.length-1,i+1)];
      slope=(line(h[1])-line(l[1])-(h[0]-l[0]))/(h[1]-l[1])*t;
    }
    const share=clamp(y/thStart,0,1),lean=rotationAt(Zaxis,-7*t*share,[lo[0],lo[1],0]);
    return compose(lean,compose(translate([x,0,0]),rotationAt(Zaxis,-Math.atan(slope)/radians,c)));
  }
  const wave=id==='lordosis'?h=>2.25*t*crest(h,0,thStart):h=>-3.5*t*crest(h,thStart,thEnd);
  const tilt=-Math.atan((wave(y+.25)-wave(y-.25))/.5);
  return compose(translate([wave(y),0,0]),anchored(rotationAround(Zaxis,tilt),c));
}
const worldMesh=(mesh,fn)=>changedMesh(mesh,fn);
function betweenEnds(d,mesh,upper,lower){
  return worldMesh(mesh,p=>{
    const h=p[1]-d.c[1]-d.ax*(p[0]-d.c[0])-d.az*(p[2]-d.c[2]);
    const u=clamp(.5+h/(d.h*.94),0,1);return mix(point3(lower,p),point3(upper,p),u);
  });
}
const curveCases=new Set(['scoliosis','flatback','kyphosis','lordosis']);
function caseScene(c,t,side,stage){
  const id=c.id,site=caseSites[c.site];
  const posed=id==='ankylosis'&&t?standingPose(stiffStage(stage,t)):stage.pose;
  const matrices=posed.transforms.slice(),replacements=new Map(),extras=[],markers=[],highlights=new Set();
  const at=(name)=>matrices[qBone(name).id-1];
  const mOriginal=name=>matFor(posed,name);
  function affected(pred,delta,anchor){
    const ref=typeof anchor==='string'?mOriginal(anchor):anchor||identity,world=compose(compose(ref,delta),inversePose(ref));
    for(const b of bones)if(pred(b))matrices[b.id-1]=compose(world,matrices[b.id-1]);
  }
  function bodyDelta(b,m){const ref=sagittal(stage.linked[b.link]);matrices[b.id-1]=compose(compose(compose(ref,m),inversePose(ref)),matrices[b.id-1]);}
  function extra(mesh,material,mat=identity){extras.push({mesh,material,mat});}
  function mark(p,label,material='feature'){markers.push({p,label,material});}
  const lumbar=id!=='cervical',target=lumbar?'L4':'C5',below=lumbar?'L5':'C6',d=lumbar?lumbarDisc:cervicalDisc;
  let readout='';
  const blendText=()=>Math.round(t*100)+'% of example';
  const dims=(n,unit)=>Number(n.toFixed(1))+' '+unit;
  const upper=b=>demoLink[b.id-1]>=3;
  const leftArm=b=>b.side==='LEFT'&&(b.region==='arm'||b.region==='hand');
  const leftLeg=b=>b.side==='LEFT'&&(b.region==='leg'||b.region==='foot');
  const wp=(name,p)=>point3(at(name),p);
  if(curveCases.has(id)){
    for(const b of bones){
      const link=demoLink[b.id-1];if(!link)continue;const code=pairCodes[link-1];
      if(t)bodyDelta(b,curveDelta(id,code,t));
      if(b.name.startsWith((id==='scoliosis'||id==='kyphosis')?'VERTEBRA_T':'VERTEBRA_L'))highlights.add(b.name);
    }
    const offset={scoliosis:37,kyphosis:35,lordosis:22.5};
    readout=id==='flatback'?blendText():dims(offset[id]*t,'mm');
  }else if(['degeneration','bulge','hernia','canal','foramen','cervical','slip','infection'].includes(id)){
    const loss=['degeneration','foramen','infection'].includes(id)?d.h*t*(id==='infection'?.43:.52):0;
    if(loss)affected(upper,translate([0,-loss,0]),'VERTEBRA_L5');
    if(id==='slip'&&t)affected(upper,translate([.82*t,0,0]),'VERTEBRA_L5');
    if(id==='infection'&&t){
      for(const [code,sign] of [['L4',1],['L5',-1]]){
        const b=qBone('VERTEBRA_'+code),body=refVertebra[code],face=sign===1?body.lo:body.hi;
        const mesh=changedMesh(b,p=>{
          const x=(p[0]-body.c[0])/body.r[0],z=(p[2]-body.c[2])/body.r[1],r=x*x+z*z;
          const y=face[2]+face[0]*(p[0]-body.c[0])+face[1]*(p[2]-body.c[2]);
          const amp=t*.38*Math.exp(-2.3*r)*Math.exp(-((p[1]-y)**2)/.21)*(.62+.27*Math.sin(6*x+3*z)+.12*Math.cos(8*z-5*x));
          return [p[0],p[1]+sign*amp,p[2]];
        });replacements.set(b.name,[{mesh,mat:at(b.name),material:'bone'}]);
      }
    }
    const hi=at('VERTEBRA_'+target),lo=at('VERTEBRA_'+below);
    extra(betweenEnds(d,discMesh(d,id,t),hi,lo),'disc');
    if(['bulge','hernia','canal','cervical','foramen'].includes(id)){
      const ref=mOriginal('VERTEBRA_'+below),rear=d.c[0]-d.rx,neck=id==='cervical';
      if(id==='foramen'&&t>0){
        const spur=[d.c[0]-d.rx*.83,d.c[1]-.30,d.c[2]+d.rz*.79];
        extra(taperedBlob(spur,[.38*t,.25*t,.48*t]),'bridge',ref);
      }
      for(const s of [-1,1]){
        const imp=s===1&&(id==='hernia'||id==='cervical'||id==='foramen')?t:0;
        const path=[
          [rear-(neck?.59:.78),d.c[1]+(neck?.18:.34),d.c[2]+s*d.rz*.26],
          [rear-(neck?.45:.6)-imp*.23,d.c[1]+.07,d.c[2]+s*d.rz*(.53+.035*imp)],
          [rear-(neck?.2:.34)-imp*.13,d.c[1]-(neck?.05:.24),d.c[2]+s*d.rz*.91],
          [rear+(neck?.1:.17),d.c[1]-(neck?.11:.42),d.c[2]+s*d.rz*1.22]];
        extra(tubeMesh(path,neck?.107:.145),'nerve',ref);
        if(id==='canal'){
          const centre=[rear-1.08+.31*t,d.c[1],d.c[2]+s*(.9-.19*t)];
          extra(taperedBlob(centre,[.19+.22*t,.31,.34+.14*t]),'ligament',ref);
        }
      }
    }
    if(id==='degeneration')readout=Math.round(52*t)+'% of reference height';
    else if(id==='slip')readout=dims(8.2*t,'mm');
    else if(id==='hernia'||id==='cervical')readout=dims(t*(id==='hernia'?6.8:3.4),'mm added');
    else if(id==='bulge')readout=dims(3.2*t,'mm peak');
    else readout=blendText();
  }else if(id==='ankylosis'){
    for(const [u,l] of [['L2','L3'],['L3','L4'],['L4','L5']]){
      const d=discInfo(u,l),hi=at('VERTEBRA_'+u),lo=at('VERTEBRA_'+l);
      extra(betweenEnds(d,discMesh(d,'',0),hi,lo),'disc');
      if(t>0.01)for(const s of [-1,1]){
        const x=d.c[0]+d.rx*.72,z=d.c[2]+d.rz*.68*s,midY=d.c[1]+d.ax*(x-d.c[0])+d.az*(z-d.c[2]);
        const a=point3(lo,[x,midY-d.h*.65,z]),b=point3(hi,[x,midY+d.h*.65,z]);
        const mid=plus(mix(a,b,.5),[.13,.0,.08*s]);
        for(const end of [a,b])extra(tubeMesh([end,mix(end,mid,.50*t),mix(end,mid,t)],[.13+.06*t,.12+.05*t,.07+.08*t]),'bridge');
      }
    }
    readout=blendText();
  }else if(id==='wedge'){
    const b=qBone('VERTEBRA_T12'),body=refVertebra.T12;
    if(t){
      const m=changedMesh(b,p=>{
        const frac=clamp((p[0]-body.c[0]+body.r[0])/(2*body.r[0]),0,1);
        const base=body.lo[2]+body.lo[0]*(p[0]-body.c[0])+body.lo[1]*(p[2]-body.c[2]);
        return [p[0],p[1]-t*.35*frac*Math.max(0,p[1]-base),p[2]];
      });replacements.set(b.name,[{mesh:m,mat:at(b.name),material:'focus'}]);
      const hinge=[body.c[0]-body.r[0],body.hi[2]-body.hi[0]*body.r[0],body.c[2]];
      affected(b=>demoLink[b.id-1]>7,rotationAt(Zaxis,-Math.atan(.35*t*(body.hi[2]-body.lo[2])/(2*body.r[0]))/radians,hinge),b.name);
    }
    highlights.add(b.name);readout=Math.round(t*35)+'% at front';
  }else if(id==='occulta'||id==='pars'){
    const name='VERTEBRA_L5',b=qBone(name),fixed=at(name),cleft=id==='occulta';
    highlights.add(name);
    if(t>0){
      const normal=cleft?Zaxis:unit([1,.24,0]),point=cleft?[-6.37,4.61,.14]:[-3.43,5.55,.23];
      const pieces=fractureParts(b,point,normal),surfaces=[];
      for(let s=0;s<2;s++){
        const displace=p=>{
          const u=clamp((-p[0]-3.3)/2.05,0,1);
          return [p[0],p[1],p[2]+(s?1:-1)*.53*t*u*u*(3-2*u)];
        };
        const transform=!cleft&&s===0?compose(fixed,translate(times(normal,-.42*t))):fixed;
        for(const [mesh,material] of [[pieces.piece[s],'focus'],[pieces.caps[s],cleft?'bone':'cut']])
          surfaces.push({mesh:cleft?changedMesh(mesh,displace):mesh,mat:transform,material});
      }
      replacements.set(name,surfaces);
    }
    readout=dims((cleft?10.6:4.2)*t,'mm');
  }else if(internalOnly.has(id)){
    const where=wp(site.bone,site.at);mark(where,{'sacro':'SI joint','carpal':'Carpal tunnel','osteoporosis':'Trabecular sample','lytic':'Lesion site'}[id],'sample');readout=blendText();
  }else if(id==='pgp'){
    if((caseState.sites==='both'&&side===0)||(caseState.sites==='front'&&side===1))mark(calibration.pubis,'Pubic joint','map');
    if(side===1&&caseState.sites!=='front')for(const sign of ['LEFT','RIGHT'])mark(calibration.si[sign],'SI joint','map');
  }else if(id==='diastasis'){
    const points=[];
    for(const [side,sign] of [['LEFT',1],['RIGHT',-1]]){
      const si=calibration.si[side],rotation=rotationAt(Yaxis,-sign*t*5.45,si);
      affected(b=>b.side===side&&(b.name==='HIP_'+side||b.region==='leg'||b.region==='foot'),rotation);
      points.push(point3(rotation,calibration.pubis));highlights.add('HIP_'+side);
    }
    readout=dims(10*Math.abs(points[0][2]-points[1][2]),'mm added');
    if(t>.01){mark(points[0],'','measure');mark(points[1],'','measure');}
  }else if(id==='jaw'){
    const move=compose(translate([1.85*t,-.32*t,0]),rotationAt(Zaxis,-20*t,calibration.jawAxis));
    affected(b=>b.name==='SKULL_MANDIBLE',move,'SKULL_MANDIBLE');highlights.add('SKULL_MANDIBLE');readout=dims(18.5*t,'mm forward');
  }else if(id==='shoulder'||id==='ac'){
    const joint=id==='ac'?'SCAPULA_LEFT':'HUMERUS_LEFT';
    const v=id==='ac'?[0,-1.65*t,.35*t]:[3.4*t,-1.65*t,.2*t];
    affected(b=>leftArm(b)||(id==='ac'&&b.name==='SCAPULA_LEFT'),translate(v),sagittal(stage.linked[7]));
    highlights.add(joint);readout=id==='ac'?dims(16.5*t,'mm lower'):dims(34*t,'mm forward');
  }else if(id==='radius'||id==='hipFx'){
    const wrist=id==='radius',name=wrist?'RADIUS_LEFT':'FEMUR_LEFT',b=qBone(name);
    const dir=wrist?unit(minus(calibration.wrist,jointLandmarks.LEFT.elbow)):calibration.neckAxis;
    const point=wrist?minus(calibration.wrist,times(dir,1.9)):minus(calibration.hip.slice(0,3),times(dir,calibration.hip[3]*.88));
    const dorsal=times(calibration.palm,-1),tiltSign=Math.sign(dot3(cross3(calibration.ulnar,dir),dorsal))||1;
    const local=wrist?compose(translate(times(dorsal,t*.46)),rotationAt(calibration.ulnar,tiltSign*19*t,point)):
      compose(translate([-.52*t,.72*t,1.05*t]),rotationAt(Yaxis,-13*t,point));
    const fixed=at(name),delta=compose(compose(fixed,local),inversePose(fixed)),mobile=compose(delta,fixed),moved=wrist?1:0;
    if(t>.0001){
      const split=fractureParts(b,point,dir),fragments=[];
      for(let s=0;s<2;s++){const mat=s===moved?mobile:fixed;fragments.push({mesh:split.piece[s],mat,material:s===moved?'focus':'bone'},{mesh:split.caps[s],mat,material:'cut'});}
      replacements.set(name,fragments);
      for(const other of bones)if((wrist?other.side==='LEFT'&&other.region==='hand':leftLeg(other)&&other.name!==name))matrices[other.id-1]=compose(delta,matrices[other.id-1]);
    }
    highlights.add(name);readout=wrist?dims(19*t,'°').replace(' °','°'):dims(10.5*t,'mm lateral');
  }else if(id==='drift'){
    for(let i=1;i<5;i++){
      const name='PHALANGE_HAND_'+(i+1)+'_LEFT',b=qBone(name),joint=calibration.mcp[i],p=b.position;
      let proximal=[0,0,0],n=0;for(let j=0;j<p.length;j+=3){const v=[p[j],p[j+1],p[j+2]],d=Math.hypot(...minus(v,joint));if(d>1.2&&d<1.65){proximal=plus(proximal,v);n++;}}
      const shaft=unit(minus(n?times(proximal,1/n):b.boxCentre,joint)),axis=unit(cross3(shaft,calibration.ulnar));
      affected(x=>x.name===name,rotationAt(axis,(23-i)*t,joint),name);highlights.add(name);
    }
    readout=dims(22*t,'° at index').replace(' °','°');
  }else if(id==='hipOA'){
    const delta=times(calibration.hipDir,calibration.hipGap*.65*t);
    affected(leftLeg,translate(delta));highlights.add('FEMUR_LEFT');readout=dims(10*calibration.hipGap*.65*t,'mm shift');
  }else if(id==='kneeOA'){
    const med=calibration.kMed,lat=calibration.kLat,pivot=lat.slice(1);
    const a=Math.asin(clamp(med[0]*.72*t/(lat[3]-med[3]),0,.9))/radians;
    affected(b=>leftLeg(b)&&!['FEMUR_LEFT','PATELLA_LEFT'].includes(b.name),rotationAt(Xaxis,a,pivot));
    highlights.add('TIBIA_LEFT');readout=dims(10*(wp('TIBIA_LEFT',med.slice(1))[1]-med[2]),'mm of approach');
  }else if(id==='patella'){
    affected(b=>b.name==='PATELLA_LEFT',compose(translate([.47*t,.09*t,3.5*t]),rotationAt(Yaxis,12*t,boundMid('PATELLA_LEFT'))));
    highlights.add('PATELLA_LEFT');readout=dims(35*t,'mm lateral');
  }else if(id==='achilles'){
    const heel=wp('CALCANEUS_LEFT',calibration.heel),ank=jointLandmarks.LEFT.ankle;
    const above=[ank[0]-3.3,ank[1]+10.5,ank[2]],control=[ank[0]-4.1,ank[1]+.55,ank[2]+.18];
    const pathAt=u=>plus(plus(times(heel,(1-u)**2),times(control,2*u*(1-u))),times(above,u*u));
    const cut=.35,rad=u=>.36+.31*(2*u-1)**2;
    const path=(a,b)=>Array.from({length:15},(_,j)=>a+(b-a)*j/14);
    const windows=t>0?[[0,cut-.065*t],[cut+.065*t,1]]:[[0,1]];
    for(const [a,b] of windows){const us=path(a,b);extra(tubeMesh(us.map(pathAt),us.map(rad)),'tendon');}
    readout=dims(10*Math.hypot(...minus(pathAt(cut+.065*t),pathAt(cut-.065*t))),'mm gap');
  }else if(id==='bunion'){
    const long=unit(minus(calibration.mtp,calibration.metBase)),towards=minus(calibration.toe2,calibration.mtp),axis=unit(cross3(long,towards));
    const met=rotationAt(axis,-7*t,calibration.metBase),toe=compose(met,rotationAt(axis,25*t,calibration.mtp));
    matrices[qBone('METATARSAL_1_LEFT').id-1]=compose(at('METATARSAL_1_LEFT'),met);
    matrices[qBone('PHALANGE_FOOT_1_LEFT').id-1]=compose(at('PHALANGE_FOOT_1_LEFT'),toe);
    highlights.add('METATARSAL_1_LEFT');highlights.add('PHALANGE_FOOT_1_LEFT');readout=dims(25*t,'° added at joint').replace(' °','°');
  }
  return {c,t,matrices,extras,replacements,markers,highlights,readout};
}
