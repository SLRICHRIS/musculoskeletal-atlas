function angleLabel(a){
  if(Math.abs(a)<.05)return '0°';
  return Number(Math.abs(a).toFixed(1))+'° '+(a>0?'forward':'back');
}
function offsetLabel(v){return v===0?'0 mm':Math.abs(v)+' mm '+(v>0?'higher':'lower');}
function signed(v){return (v>.049?'+':'')+(Math.abs(v)<.05?'0.0':v.toFixed(1));}
function updateValues(){
  const w=Math.round(current.week),s=liveState,ref=pinnedState,off=Number(ui.offset.value);
  ui.week.value=w;ui['week-value'].textContent=w;ui.week.setAttribute('aria-valuetext','Week '+w);
  ui.scenario.value=current.scenario;ui.angle.value=s.lean;ui['angle-value'].textContent=angleLabel(s.lean);
  ui.angle.setAttribute('aria-valuetext',angleLabel(s.lean));
  ui.mass.value=current.mass;ui['mass-value'].textContent=current.mass+' kg';ui.mass.setAttribute('aria-valuetext',current.mass+' kilograms');
  ui.reach.value=current.reach;ui.reach.disabled=current.mass===0;
  ui['reach-value'].textContent=current.mass===0?'Add a weight':current.reach+' cm';
  ui.reach.setAttribute('aria-valuetext',current.reach+' centimetres ahead of the navel');
  ui['offset-value'].textContent=offsetLabel(off);ui.offset.setAttribute('aria-valuetext',offsetLabel(off));
  ui.total.textContent=Math.abs(s.total).toFixed(1);ui.direction.textContent=Math.abs(s.total)<.05?'balanced':s.total>=0?'forward':'backward';
  for(const [key,value] of [['body-now',s.torsoMoment],['load-now',s.objectMoment],['total-now',s.total],['body-pin',ref.torsoMoment],['load-pin',ref.objectMoment],['total-pin',ref.total]]){
    ui[key].textContent=value.toFixed(1);
  }
  const reference='Week '+Math.round(pinned.week)+' · '+(Math.abs(ref.lean)<.05?'upright':angleLabel(ref.lean))+
    (pinned.mass>0?' · '+pinned.mass+' kg at '+pinned.reach+' cm':' · unloaded');
  ui['pin-note'].textContent=reference;
  ui['pin-note'].setAttribute('aria-label','Pinned reference. '+reference);
  ui.depth.textContent=s.depth.toFixed(1)+' cm';ui.arm.textContent=s.com[0].toFixed(1)+' cm';
  ui['load-arm'].textContent=s.mass>0?s.object[0].toFixed(1)+' cm':'—';ui.delta.textContent=signed(s.total-ref.total)+' N·m';
  const [visit,low,high]=observedDepths.reduce((a,b)=>Math.abs(a[0]-s.age)<=Math.abs(b[0]-s.age)?a:b);
  ui.observed.textContent=low.toFixed(1)+'–'+high.toFixed(1)+' cm at '+visit+' weeks';
  ui.restore.disabled=pinned.week===9&&Math.abs(ref.lean)<.001&&pinned.mass===0;
  ui.level.value=level;
  ui.framing.value=camera.scope;ui['preg-panel'].dataset.frame=camera.scope;
  ui['reach-note'].hidden=!(camera.scope==='whole'&&s.mass>0&&livePose.outside);
  ui.play.textContent=playing?'Pause':current.week>=37?'Replay weeks':'Play weeks';
  main.setAttribute('aria-label','Week '+w+'. The '+level+' section plane crosses the highlighted vertebra. Stance '+angleLabel(s.lean)+
    '. Torso and held mass produce '+Math.abs(s.total).toFixed(1)+' newton-metres '+ui.direction.textContent+' about the mediolateral axis at the spine–pelvis joint. '+guideModeText());
}
let playing=false,startTime=0,startWeek=9,playFromHere=false,frameId=0,lastFrame=0,speak=false;
const weekDuration=480;
function invalidate(announce=false){
  if(announce)speak=true;
  if(!frameId)frameId=requestAnimationFrame(draw);
}
function stopPlay(){
  if(playing){playing=false;current.week=Math.round(current.week);playFromHere=true;}
}
function draw(now){
  frameId=0;
  if(inCases){drawCases(now);return;}
  if(!inPregnancy){
    if(!advanceDemo(now)){invalidate();return;}
    updateDemoPose();updateGuideText();renderAtlas();
    if(speak){ui.live.textContent=ui['atlas-main'].getAttribute('aria-label')+' '+ui.description.textContent;speak=false;}
    if(demo.playing)invalidate();
    return;
  }
  if(playing){
    const next=Math.min(37,startWeek+(now-startTime)/weekDuration);
    current.week=reduced.matches?Math.floor(next):next;
    if(next>=37){playing=false;speak=true;}
    else if(now-lastFrame<(reduced.matches?190:45)){invalidate();return;}
  }
  lastFrame=now;
  refreshState();updateValues();renderScene();renderSection();renderMomentTrend();
  if(speak){ui.live.textContent=main.getAttribute('aria-label')+' Pinned at week '+Math.round(pinned.week)+'.';speak=false;}
  if(playing)invalidate();
}
ui.play.addEventListener('click',()=>{
  if(playing){stopPlay();invalidate(true);return;}
  if(!playFromHere||current.week>=37)current.week=9;
  startWeek=current.week;startTime=performance.now();playing=true;playFromHere=true;invalidate();
});
ui.week.addEventListener('input',()=>{stopPlay();current.week=Number(ui.week.value);playFromHere=true;invalidate();});
ui.week.addEventListener('change',()=>invalidate(true));
ui.scenario.addEventListener('change',()=>{stopPlay();applyScenario(ui.scenario.value);invalidate(true);});
for(const key of ['angle','mass','reach']){
  ui[key].addEventListener('input',()=>{
    stopPlay();current.scenario='custom';
    if(key==='angle')current.adapt=false;
    current[key]=Number(ui[key].value);invalidate();
  });
  ui[key].addEventListener('change',()=>invalidate(true));
}
ui.pin.addEventListener('click',copyAsReference);
ui.restore.addEventListener('click',()=>{
  pinned={...defaults};pinnedState=describe(pinned);pinnedSkin=makeSurface(pinnedState);invalidate(true);
});
ui.level.addEventListener('change',()=>{level=ui.level.value;invalidate(true);});
ui.offset.addEventListener('input',()=>invalidate());
ui.offset.addEventListener('change',()=>{
  ui.live.textContent=level+' axial bone section, '+offsetLabel(Number(ui.offset.value))+'.';
});
ui.view.addEventListener('change',()=>{
  const view=cameras[ui.view.value];if(!view)return;
  [camera.yaw,camera.pitch]=view;
  if(ui.view.value==='lumbar'){camera.scope='lumbar';camera.close=true;ui.view.value='oblique';}
  invalidate();
});
ui.framing.addEventListener('change',()=>{
  camera.scope=ui.framing.value;camera.close=camera.scope==='lumbar';invalidate(true);
});
for(const toggle of [ui.skin,ui.gravity,ui.ghost])toggle.addEventListener('change',()=>invalidate());
let pointer=null;
main.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:camera.yaw,pitch:camera.pitch,drag:false};
});
main.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(!pointer.drag && Math.hypot(dx,dy)>5 && (e.pointerType!=='touch'||Math.abs(dx)>Math.abs(dy))){
    main.setPointerCapture(e.pointerId);pointer.drag=true;
  }
  if(!pointer.drag)return;
  camera.yaw=pointer.yaw+dx*.011;camera.pitch=clamp(pointer.pitch+dy*.008,-Math.PI/2,Math.PI/2);
  ui.view.value='free';invalidate();
});
window.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  if(!pointer.drag&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<6&&boneBuffer.ids){
    const rect=main.getBoundingClientRect();
    const x=Math.floor((e.clientX-rect.left)*D),y=Math.floor((e.clientY-rect.top)*D);
    if(x>=0&&x<boneBuffer.canvas.width&&y>=0&&y<boneBuffer.canvas.height){
      const id=boneBuffer.ids[y*boneBuffer.canvas.width+x],bone=bones[id-1];
      if(bone&&bone.group==='lumbar'){level=bone.name.split('_')[1];invalidate(true);}
    }
  }
  pointer=null;
});
for(const ev of ['pointercancel','lostpointercapture'])window.addEventListener(ev,e=>{if(pointer&&pointer.id===e.pointerId)pointer=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||demo.playing||caseState.playing)){stopPlay();demo.playing=false;stopCasePlay();invalidate();}});
function themeChanged(){readTheme();caseInk=caseColours();legendKey='';invalidate();}
new ResizeObserver(()=>invalidate()).observe(main);
new ResizeObserver(()=>invalidate()).observe(axial);
new ResizeObserver(()=>invalidate()).observe(ui['moment-chart']);
new MutationObserver(themeChanged).observe(document.documentElement,{attributes:true,attributeFilter:['style','class','data-theme']});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',themeChanged);
initExplorer();initCases();
installGuides();updateGuideText();
themeChanged();
