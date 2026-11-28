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
