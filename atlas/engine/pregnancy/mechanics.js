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
