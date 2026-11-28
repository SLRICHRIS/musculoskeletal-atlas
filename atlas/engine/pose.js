const jointLandmarks=projectData.joints;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0];
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const times=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>times(v,1/(Math.hypot(...v)||1));
const sagittal=t=>[t.a,-t.b,0,t.x,t.b,t.a,0,t.y,0,0,1,0];
function point3(m,p){
  const [x,y,z]=p;
  return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
}
function compose(a,b){
  const out=new Array(12);
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){
    out[4*r+c]=a[4*r]*b[c]+a[4*r+1]*b[4+c]+a[4*r+2]*b[8+c]+(c===3?a[4*r+3]:0);
  }
  return out;
}
function anchored(rotation,from,to=from){
  const m=rotation.slice(),shift=minus(to,point3(m,from));
  m[3]+=shift[0];m[7]+=shift[1];m[11]+=shift[2];return m;
}
function rotationAround(axis,a){
  const [x,y,z]=unit(axis),c=Math.cos(a),s=Math.sin(a),v=1-c;
  return [c+x*x*v,x*y*v-z*s,x*z*v+y*s,0,y*x*v+z*s,c+y*y*v,y*z*v-x*s,0,z*x*v-y*s,z*y*v+x*s,c+z*z*v,0];
}
function alignVectors(from,to){
  const a=unit(from),b=unit(to),axis=cross3(a,b),len=Math.hypot(...axis),d=clamp(dot3(a,b),-1,1);
  if(len>1e-8)return rotationAround(axis,Math.atan2(len,d));
  if(d>0)return identity;
  return rotationAround(cross3(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),Math.PI);
}
function poseArm(side,trunk,stage){
  const j=jointLandmarks[side],sign=side==='LEFT'?1:-1;
  const shoulder=point3(trunk,j.shoulder),elbow=point3(trunk,j.elbow),palm=point3(trunk,j.palm);
  if(!stage.mass){
    const clear=anchored(rotationAround([1,0,0],-sign*11*radians),j.shoulder);
    const relaxed=compose(trunk,clear);return {upper:relaxed,lower:relaxed,outside:false};
  }
  const target=plus(stage.object,[0,0,sign*5.3]),toward=minus(target,shoulder),e=unit(toward);
  const upperLength=Math.hypot(...minus(elbow,shoulder)),lowerLength=Math.hypot(...minus(palm,elbow));
  const distance=Math.hypot(...toward),d=clamp(distance,Math.abs(upperLength-lowerLength)+.01,upperLength+lowerLength-.002);
  const along=(upperLength*upperLength-lowerLength*lowerLength+d*d)/(2*d);
  const pole=[-7,-17,sign*16],perp=unit(minus(pole,times(e,dot3(pole,e))));
  const newElbow=plus(plus(shoulder,times(e,along)),times(perp,Math.sqrt(Math.max(0,upperLength*upperLength-along*along))));
  const newPalm=plus(shoulder,times(e,d));
  const up=anchored(alignVectors(minus(elbow,shoulder),minus(newElbow,shoulder)),shoulder);
  const fore=anchored(alignVectors(minus(palm,elbow),minus(newPalm,newElbow)),elbow,newElbow);
  return {upper:compose(up,trunk),lower:compose(fore,trunk),outside:distance>upperLength+lowerLength+.05};
}
function standingPose(stage){
  const links=stage.linked.map(sagittal),arms={},feet={};
  for(const side of ['LEFT','RIGHT']){
    arms[side]=poseArm(side,links[7],stage);
    const j=jointLandmarks[side];feet[side]=anchored(rotationAround([0,0,1],j.footAngle*radians),j.ankle);
  }
  const transforms=bones.map(b=>{
    if(b.region==='foot')return feet[b.side];
    if(b.region==='arm'||b.region==='hand')return b.name.startsWith('HUMERUS')?arms[b.side].upper:arms[b.side].lower;
    return links[b.link];
  });
  return {transforms,outside:arms.LEFT.outside||arms.RIGHT.outside};
}
const neutralSkeleton=standingPose(describe(defaults));
let atlasPose=neutralSkeleton;
