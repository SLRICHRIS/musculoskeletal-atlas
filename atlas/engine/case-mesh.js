const Xaxis=[1,0,0],Yaxis=[0,1,0],Zaxis=[0,0,1];
function translate(v){return [1,0,0,v[0],0,1,0,v[1],0,0,1,v[2]];}
function rotationAt(axis,degrees,at){return anchored(rotationAround(axis,degrees*radians),at);}
function newMesh(vertices,indices,id=220,occlusion=null){
  const position=vertices instanceof Float32Array?vertices:new Float32Array(vertices.flat());
  const faces=indices instanceof Uint16Array?indices:new Uint16Array(indices.flat());
  const nv=position.length/3,normal=new Float32Array(position.length),ao=occlusion||new Uint8Array(nv).fill(248);
  const bounds=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];
  for(let i=0;i<position.length;i++) {const a=i%3*2;bounds[a]=Math.min(bounds[a],position[i]);bounds[a+1]=Math.max(bounds[a+1],position[i]);}
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
    const ux=position[b]-position[a],uy=position[b+1]-position[a+1],uz=position[b+2]-position[a+2];
    const vx=position[c]-position[a],vy=position[c+1]-position[a+1],vz=position[c+2]-position[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const j of [a,b,c]){normal[j]+=x;normal[j+1]+=y;normal[j+2]+=z;}
  }
  for(let i=0;i<normal.length;i+=3){const l=Math.hypot(normal[i],normal[i+1],normal[i+2])||1;for(let j=0;j<3;j++)normal[i+j]/=l;}
  return {position,normal,faces,nv,ao,id,bounds,screen:new Float32Array(nv*4),boxCentre:[0,1,2].map(i=>(bounds[2*i]+bounds[2*i+1])/2)};
}
function tubeMesh(points,radii,id=221,sides=14){
  const v=[],f=[];
  for(let j=0;j<points.length;j++){
    const tangent=unit(minus(points[Math.min(j+1,points.length-1)],points[Math.max(0,j-1)]));
    const a=unit(cross3(Math.abs(tangent[1])<.91?Yaxis:Xaxis,tangent)),b=cross3(tangent,a);
    for(let i=0;i<sides;i++){
      const angle=2*Math.PI*i/sides,r=typeof radii==='number'?radii:radii[j];
      v.push(plus(points[j],plus(times(a,Math.cos(angle)*r),times(b,Math.sin(angle)*r))));
      if(j){const m=(j-1)*sides+i,n=(j-1)*sides+(i+1)%sides;f.push([m,n,n+sides],[m,n+sides,m+sides]);}
    }
  }
  const lo=v.length;v.push(points[0],points[points.length-1]);
  for(let i=0;i<sides;i++){const n=(i+1)%sides,h=(points.length-1)*sides;f.push([lo,n,i],[lo+1,h+i,h+n]);}
  return newMesh(v,f,id);
}
function taperedBlob(centre,radius,id=223){
  const points=[],faces=[],sides=28,bands=13;
  for(let j=0;j<=bands;j++){
    const lat=-Math.PI/2+Math.PI*j/bands;
    for(let i=0;i<sides;i++){
      const a=2*Math.PI*i/sides;points.push([centre[0]+radius[0]*Math.cos(lat)*Math.cos(a),centre[1]+radius[1]*Math.sin(lat),centre[2]+radius[2]*Math.cos(lat)*Math.sin(a)]);
      if(j){const m=(j-1)*sides+i,n=(j-1)*sides+(i+1)%sides;faces.push([m,m+sides,n+sides],[m,n+sides,n]);}
    }
  }
  return newMesh(points,faces,id);
}
function changedMesh(b,fn){
  const p=new Float32Array(b.position.length);
  for(let i=0;i<p.length;i+=3){const v=fn([b.position[i],b.position[i+1],b.position[i+2]]);p.set(v,i);}
  return newMesh(p,b.faces,b.id,b.ao);
}
function discInfo(upper,lower){
  const u=refVertebra[upper],l=refVertebra[lower],c=mix(u.c,l.c,.5);
  const yPlane=(body,coef,x,z)=>coef[0]*(x-body.c[0])+coef[1]*(z-body.c[2])+coef[2];
  const high=yPlane(u,u.lo,c[0],c[2]),low=yPlane(l,l.hi,c[0],c[2]);c[1]=(high+low)/2;
  return {c,rx:(u.r[0]+l.r[0])*.49,rz:(u.r[1]+l.r[1])*.49,h:Math.max(.10,high-low),
    ax:(u.lo[0]+l.hi[0])*.5,az:(u.lo[1]+l.hi[1])*.5,upper,lower};
}
const lumbarDisc=discInfo('L4','L5'),cervicalDisc=discInfo('C5','C6');
const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function discAddition(id,t,angle){
  if(id==='bulge')return .32*t*(.88+.12*Math.cos(angle-Math.PI));
  if(id==='hernia'||id==='cervical'){
    const target=id==='hernia'?Math.PI-.51:Math.PI-.88,sd=id==='hernia'?.24:.27;
    return (id==='hernia'?.68:.34)*t*Math.exp(-.5*(angleDifference(angle,target)/sd)**2);
  }
  return 0;
}
function discMesh(d,id,t,upperShift=0,heightLoss=0){
  const nr=72,rings=[[-.47,.84],[-.37,.97],[0,1],[.37,.97],[.47,.84]],v=[],f=[];
  for(let j=0;j<rings.length;j++){
    const [height,sc]=rings[j],blend=height+.5;
    for(let i=0;i<nr;i++){
      const a=2*Math.PI*i/nr,ca=Math.cos(a),sa=Math.sin(a),ind=.10*Math.exp(-.5*(angleDifference(a,Math.PI)/.43)**2);
      const ext=discAddition(id,t,a)*Math.max(0,1-Math.abs(height)*1.45);
      const x=sc*(d.rx*ca*(1-ind)+ca*ext),z=sc*(d.rz*sa+sa*ext);
      v.push([d.c[0]+x+upperShift*blend,d.c[1]+d.ax*x+d.az*z+d.h*height-heightLoss*blend,d.c[2]+z]);
      if(j){const m=(j-1)*nr+i,n=(j-1)*nr+(i+1)%nr;f.push([m,m+nr,n+nr],[m,n+nr,n]);}
    }
  }
  const lo=v.length,top=(rings.length-1)*nr;
  v.push([d.c[0],d.c[1]-d.h*.47,d.c[2]],[d.c[0]+upperShift,d.c[1]+d.h*.47-heightLoss,d.c[2]]);
  for(let i=0;i<nr;i++){const n=(i+1)%nr;f.push([lo,i,n],[lo+1,top+n,top+i]);}
  return newMesh(v,f,222);
}
const fragmentCache=new Map();
function fractureParts(b,point,axis){
  const key=[b.id,...point,...axis].join('/');
  if(fragmentCache.has(key))return fragmentCache.get(key);
  const v=Array.from({length:b.nv},(_,i)=>Array.from(b.position.subarray(3*i,3*i+3)));
  const dist=v.map(p=>dot3(minus(p,point),axis)),cuts=new Map(),cutEdges=[];
  const outs=[{v:[],f:[],map:new Map()},{v:[],f:[],map:new Map()}];
  const capV=[],capF=[],capMap=new Map();
  function index(out,k,p){
    if(!out.map.has(k)){out.map.set(k,out.v.length);out.v.push(p);}
    return out.map.get(k);
  }
  function intersection(i,j){
    const key=Math.min(i,j)*b.nv+Math.max(i,j);
    if(!cuts.has(key))cuts.set(key,{key:'e'+key,point:mix(v[i],v[j],dist[i]/(dist[i]-dist[j]))});
    return cuts.get(key);
  }
  for(let f=0;f<b.faces.length;f+=3){
    const tri=[b.faces[f],b.faces[f+1],b.faces[f+2]],ends=[];
    for(let k=0;k<3;k++){const i=tri[k],j=tri[(k+1)%3];if((dist[i]>=0)!==(dist[j]>=0))ends.push(intersection(i,j));}
    if(ends.length===2)cutEdges.push(ends);
    for(let side=0;side<2;side++){
      const poly=[],out=outs[side];
      for(let k=0;k<3;k++){
        const i=tri[k],j=tri[(k+1)%3],ok=(dist[i]>=0)===!!side,next=(dist[j]>=0)===!!side;
        if(ok)poly.push(index(out,i,v[i]));
        if(ok!==next){const hit=intersection(i,j);poly.push(index(out,hit.key,hit.point));}
      }
      for(let k=1;k+1<poly.length;k++)out.f.push([poly[0],poly[k],poly[k+1]]);
    }
  }
  const conn=new Map();
  for(const edge of cutEdges){
    const ids=edge.map(hit=>{if(!capMap.has(hit.key)){capMap.set(hit.key,capV.length);capV.push(hit.point);}return capMap.get(hit.key);});
    ids.forEach((a,i)=>{if(!conn.has(a))conn.set(a,[]);conn.get(a).push(ids[1-i]);});
  }
  const visited=new Set(),ex=unit(cross3(axis,Math.abs(axis[1])>.8?Xaxis:Yaxis)),ey=cross3(axis,ex);
  const xy=capV.map(p=>[dot3(p,ex),dot3(p,ey)]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(const start of conn.keys()){
    if(visited.has(start))continue;
    const loop=[];let k=start;
    while(k!==undefined&&!visited.has(k)){loop.push(k);visited.add(k);k=conn.get(k).find(v=>!visited.has(v));}
    if(loop.length<3)continue;
    let area=0;loop.forEach((a,i)=>{const b=loop[(i+1)%loop.length];area+=xy[a][0]*xy[b][1]-xy[b][0]*xy[a][1];});
    if(area<0)loop.reverse();
    let guard=loop.length*loop.length;
    while(loop.length>2&&guard-->0){
      let removed=false;
      for(let i=0;i<loop.length;i++){
        const a=loop[(i+loop.length-1)%loop.length],b=loop[i],c=loop[(i+1)%loop.length],ar=cross(xy[a],xy[b],xy[c]);
        if(Math.abs(ar)<1.e-10){loop.splice(i,1);removed=true;break;}
        if(ar<0)continue;
        if(loop.some(j=>j!==a&&j!==b&&j!==c&&cross(xy[a],xy[b],xy[j])>1.e-9&&cross(xy[b],xy[c],xy[j])>1.e-9&&cross(xy[c],xy[a],xy[j])>1.e-9))continue;
        capF.push([a,b,c]);loop.splice(i,1);removed=true;break;
      }
      if(!removed)break;
    }
  }
  const parts={piece:outs.map(o=>newMesh(o.v,o.f,b.id)),caps:[newMesh(capV,capF,224),newMesh(capV,capF.map(f=>[f[0],f[2],f[1]]),224)]};
  fragmentCache.set(key,parts);return parts;
}
