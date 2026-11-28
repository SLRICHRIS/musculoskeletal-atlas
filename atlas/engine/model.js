const root=document.getElementById('skeletal-atlas');
const $=selector=>root.querySelector(selector);
const ui={};
root.querySelectorAll('*').forEach(node=>{
  for(const attr of node.attributes)if(attr.name.startsWith('data-'))ui[attr.name.slice(5)]=node;
});
const main=ui.scene, mainCtx=main.getContext('2d'), axial=ui.section, axialCtx=axial.getContext('2d');
const atlas=projectData.skeleton;
const packed=Uint8Array.from(atob(projectData.geometry),letter=>letter.charCodeAt(0));
const bytes=inflateAtlas(packed,new Uint8Array(atlas.rawLength));
let offset=0;
const bones=atlas.parts.map(([name,group,link,nv,nf,centre,region,origin,quantisation],index)=>{
  const position=new Float32Array(nv*3),faces=new Uint16Array(nf*3);
  for(let axis=0;axis<3;axis++){
    let value=origin[axis];
    for(let v=0;v<nv;v++){
      const delta=bytes[offset+v]+256*bytes[offset+nv+v];
      value+=(delta>>1)^-(delta&1);position[v*3+axis]=value/quantisation;
    }
    offset+=2*nv;
  }
  for(let axis=0;axis<3;axis++){
    let first=0;
    for(let f=0;f<nf;f++){
      const delta=bytes[offset+f]+256*bytes[offset+nf+f];
      if(axis===0){first+=delta;faces[f*3]=first;}else faces[f*3+axis]=faces[f*3]+delta;
    }
    offset+=2*nf;
  }
  const ao=bytes.subarray(offset,offset+nv);offset+=nv;
  const normal=new Float32Array(3*nv);
  for(let f=0;f<faces.length;f+=3){
    const a=faces[f]*3,b=faces[f+1]*3,c=faces[f+2]*3;
    const ex=position[b]-position[a],ey=position[b+1]-position[a+1],ez=position[b+2]-position[a+2];
    const fx=position[c]-position[a],fy=position[c+1]-position[a+1],fz=position[c+2]-position[a+2];
    const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;
    for(const i of [a,b,c]){normal[i]+=nx;normal[i+1]+=ny;normal[i+2]+=nz;}
  }
  for(let i=0;i<normal.length;i+=3){
    const length=Math.hypot(normal[i],normal[i+1],normal[i+2])||1;
    normal[i]/=length;normal[i+1]/=length;normal[i+2]/=length;
  }
  const bounds=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];
  for(let i=0;i<position.length;i+=3){
    bounds[0]=Math.min(bounds[0],position[i]);bounds[1]=Math.max(bounds[1],position[i]);
    bounds[2]=Math.min(bounds[2],position[i+1]);bounds[3]=Math.max(bounds[3],position[i+1]);
    bounds[4]=Math.min(bounds[4],position[i+2]);bounds[5]=Math.max(bounds[5],position[i+2]);
  }
  const side=name.endsWith('_LEFT')?'LEFT':name.endsWith('_RIGHT')?'RIGHT':null;
  const boxCentre=[(bounds[0]+bounds[1])/2,(bounds[2]+bounds[3])/2,(bounds[4]+bounds[5])/2];
  return {name,group,region,side,link,centre,position,normal,faces,ao,id:index+1,bounds,boxCentre,nv,screen:new Float32Array(4*nv)};
});
if(offset!==atlas.rawLength)throw new Error('Incomplete anatomical geometry');
const byName=new Map(bones.map(b=>[b.name,b]));
const vertebrae=Object.fromEntries(bones.filter(b=>b.group==='lumbar').map(b=>[b.name.split('_')[1],b]));

const G=9.80665, radians=Math.PI/180;
const defaults={week:9,angle:0,mass:0,reach:10,scenario:'standing',adapt:false};
let current={...defaults,week:32}, pinned={...defaults}, level='L3';
let inPregnancy=false,inCases=true;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const baselineDepth=interpolate(anthropometry,9.1)[0];
const observedDepths=[[8,15.7,27.2],[20.9,19.2,32],[28.3,23.3,33.5],[32.3,25.8,34.5],[37.2,27.6,37.8]];
function softTransform(h,links){
  for(let i=0;i<atlas.pivots.length;i++){
    const d=h-atlas.pivots[i][1];
    if(d<-1.05)return links[i];
    if(d<=1.05){
      const p=(d+1.05)/2.1,t=p*p*(3-2*p),left=links[i],right=links[i+1];
      return {a:left.a+(right.a-left.a)*t,b:left.b+(right.b-left.b)*t,
              x:left.x+(right.x-left.x)*t,y:left.y+(right.y-left.y)*t};
    }
  }
  return links[7];
}
function describe(config){
  const age=interpolate(ageAtLabel,config.week)[0];
  const [depth,width]=interpolate(anthropometry,age);
  const [torsoMass,localX,localY]=interpolate(torsoData,age);
  const lean=config.adapt?-6*(depth-baselineDepth)/(32.56-baselineDepth):config.angle;
  const linked=transformations(-lean*radians),com=move(linked[7],localX,localY);
  const navel=move(softTransform(9,linked),10.73+(depth-20.23),9);
  const object=[navel[0]+config.reach,navel[1],0];
  const torsoMoment=torsoMass*G*com[0]/100,objectMoment=config.mass*G*object[0]/100;
  return {age,linked,depth,width,com,navel,object,torsoMass,torsoMoment,objectMoment,lean,
          total:torsoMoment+objectMoment,week:config.week,mass:config.mass,reach:config.reach};
}
function applyScenario(key){
  const values={standing:[0,0,10],extension:[0,0,10],bend:[15,0,10],carry:[0,2,10]}[key];
  if(!values)return;
  Object.assign(current,{scenario:key,adapt:key==='extension',angle:values[0],mass:values[1],reach:values[2]});
}
function copyAsReference(){
  stopPlay();current.week=Math.round(current.week);pinned={...current};
  pinnedState=describe(pinned);pinnedSkin=makeSurface(pinnedState);
  invalidate(true);
}
const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const rgb=(c,a=1)=>'rgba('+c.map(Math.round).join(',')+','+a+')';
const cProbe=document.createElement('canvas');cProbe.width=cProbe.height=1;
const cProbeCtx=cProbe.getContext('2d',{willReadFrequently:true});
function themeColour(name){
  ui.probe.style.color='var('+name+')';cProbeCtx.clearRect(0,0,1,1);
  cProbeCtx.fillStyle=getComputedStyle(ui.probe).color;cProbeCtx.fillRect(0,0,1,1);
  return Array.from(cProbeCtx.getImageData(0,0,1,1).data.slice(0,3));
}
let palette,fontSize,fontSmall,fontFamily;
function readTheme(){
  const bg=themeColour('--background'),fg=themeColour('--foreground'),blue=themeColour('--viz-series-1');
  const teal=themeColour('--viz-series-6'),amber=themeColour('--viz-series-2'),purple=themeColour('--viz-series-5');
  const light=bg.reduce((a,b)=>a+b)>fg.reduce((a,b)=>a+b),bright=light?bg:fg;
  const ivory=mix(mix(bright,amber,.14),light?fg:bg,.15);
  const lumbar=mix(ivory,amber,.32),selected=mix(amber,bright,.15);
  palette={bg,fg,blue,teal,amber,purple,light,bright,ivory,lumbar,selected,
    guides:{sagittal:blue,frontal:purple,transverse:themeColour('--viz-series-3')},
    muted:themeColour('--muted-foreground'),line:mix(bg,fg,.43),grid:mix(bg,fg,.13),
    plane:mix(blue,teal,.24),gravity:mix(blue,fg,light?.26:.06),load:mix(purple,fg,light?.26:.07),
    accent:mix(teal,fg,light?.35:.04),skin:mix(teal,bright,.20),
    bone:{upper:ivory,chest:mix(ivory,bg,.16),hip:mix(ivory,purple,.16),sacrum:mix(ivory,purple,.34),lumbar}};
  const css=getComputedStyle(root);
  fontSize=parseFloat(css.fontSize);fontFamily=css.fontFamily;
  fontSmall=Math.max(11,parseFloat(getComputedStyle($('.ms-section-note')).fontSize));
}
