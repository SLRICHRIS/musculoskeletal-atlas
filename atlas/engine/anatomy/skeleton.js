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
