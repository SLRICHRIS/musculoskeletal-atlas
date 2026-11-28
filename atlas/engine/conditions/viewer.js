const casePanels=[getPanel(ui['case-baseline']),getPanel(ui['case-example'])];
const caseSceneCache=[null,null];
const hasCaseDetail=c=>!curveCases.has(c.id)&&c.id!=='pgp';
const diagramNames={axial:'Axial disc section',foramen:'Side section of the foramen',endplate:'Sagittal endplate section',trabecular:'Trabecular cutaway',si:'Oblique SI joint section',carpal:'Carpal tunnel section',hip:'Coronal hip section',knee:'Coronal knee section'};
const opt=(v,s)=>{const node=document.createElement('option');node.value=v;node.textContent=s;return node;};
function filterCaseIndex(){
  const region=ui['case-region'].value, query=ui['case-search'].value.trim().toLocaleLowerCase();
  const words=query.split(/\s+/).filter(Boolean);
  let matches=0;
  for(const section of ui['case-index'].children){
    let visible=0;
    for(const button of section.querySelectorAll('button')){
      const c=caseById.get(button.value);
      const text=(c.name+' '+c.group+' '+c.description).toLocaleLowerCase();
      const match=(region==='all'||region===c.group)&&words.every(word=>text.includes(word));
      button.hidden=!match;
      if(match)visible++;
    }
    section.hidden=visible===0;matches+=visible;
  }
  const filtered=region!=='all'||!!query;
  ui['case-count'].textContent=filtered?matches+' of '+conditionCases.length+' conditions':conditionCases.length+' conditions · '+Object.keys(caseDefinitions).length+' regions';
  ui['case-empty'].hidden=matches>0;
  ui['case-clear'].hidden=!filtered;
}
function caseSelect(id){
  stopCasePlay();const c=caseById.get(id);if(!c)return;
  caseState.id=id;caseState.amount=100;caseState.paused=false;caseState.sites='both';
  if(!caseState.userPosture)caseState.posture=['pgp','carpal'].includes(id)?'pregnancy':id==='ankylosis'?'bend':'standing';
  [caseState.yaw,caseState.pitch]=suggestedView(id);
  const view=ui['case-view'];view.replaceChildren();
  if(c.mode!=='3d')view.append(opt('diagram',diagramNames[c.mode]));
  view.append(opt('local',internalOnly.has(id)?'3D anatomical location':cutawayCases.has(id)?'3D disc cutaway':'3D close-up'),opt('whole','Whole skeleton'));
  caseState.view=c.mode==='3d'?'local':'diagram';
  ui['case-camera'].value='suggested';ui['case-title'].textContent=c.name;ui['case-view'].value=caseState.view;ui['case-sites'].value='both';
  ui['case-group'].textContent=c.group;
  for(const button of ui['case-index'].querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.value===id));
  ui['case-context'].value=caseState.posture;ui['case-description'].textContent=c.description;
  ui['case-explanation'].textContent=c.notes;const [title,url]=evidence[id];ui['case-source'].textContent=title;ui['case-source'].href=url;
  invalidate(true);
}
function stopCasePlay(){caseState.playing=false;}
function focusViewer(on){
  root.dataset.focus=String(on);
  ui['focus-mode'].setAttribute('aria-pressed',String(on));
  ui['focus-label'].textContent=on?'Exit focus':'Focus view';
  ui['focus-mode'].querySelector('use').setAttribute('href',on?'#i-minimize-2':'#i-maximize-2');
  invalidate();
}
function enterCases(){
  rememberGuideDisclosure();
  stopPlay();demo.playing=false;inCases=true;inPregnancy=false;root.dataset.mode='conditions';
  ui['cases-button'].setAttribute('aria-pressed','true');ui['anatomy-button'].setAttribute('aria-pressed','false');ui['preg-button'].setAttribute('aria-pressed','false');
  ui['atlas-panel'].hidden=true;ui['preg-panel'].hidden=true;ui['case-panel'].hidden=false;invalidate(true);
}
function casePaletteLegend(c,diagram,whole,stage){
  if(diagram){
    if(c.mode==='axial'||c.mode==='foramen')return [['bone','Bone'],['disc','Disc'],['nerve','Neural tissue'],...(c.id==='canal'?[['ligament','Ligamentum flavum']]:[])];
    if(c.mode==='endplate')return [['bone','Vertebral body'],['disc','Disc'],['feature','Endplate change']];
    if(c.mode==='carpal')return [['bone','Carpal bones'],['nerve','Median nerve'],['tendon','Flexor tendons'],['ligament','Transverse carpal ligament']];
    if(c.mode==='si')return [['bone','Bone'],['feature','Subchondral edema pattern']];
    if(c.mode==='trabecular')return c.id==='lytic'?[['bone','Trabecular bone'],['feature','Defect margin']]:[['bone','Cancellous bone cutaway']];
    return [['bone','Bone'],['cartilage','Articular cartilage']];
  }
  let rows=[];
  if(curveCases.has(c.id))rows=[['sample','Vertebral centerline'],['reference','Reference centerline']];
  else if(internalOnly.has(c.id))rows=[['sample','Site of illustrated section']];
  else if(c.id==='pgp')rows=[['map','Possible symptom location']];
  else if(c.id==='diastasis')rows=[['measure','Pubic landmarks']];
  else if(['radius','hipFx','pars'].includes(c.id))rows=[['cut','Fracture surface']];
  else if(c.id==='achilles')rows=[['tendon','Achilles tendon']];
  else if(c.id==='ankylosis')rows=[['disc','Disc'],['bridge','Bony bridge']];
  else if(['lumbar','neck'].includes(c.site))rows=[['disc','Modeled disc'],...(cutawayCases.has(c.id)||c.id==='foramen'?[['nerve','Nerve root']]:[]),...(c.id==='foramen'?[['bridge','Bony spur']]:[]),...(c.id==='canal'?[['ligament','Ligamentum flavum']]:[])];
  else rows=[['focus','Selected structure']];
  if(whole&&stage.skin)rows.push(['disc','Maternal reference surface']);
  if(caseState.guide!=='off'){
    const pairs=caseState.guide==='all'?Object.keys(guidePairs):[caseState.guide];
    for(const key of pairs)rows.push([key,guidePairs[key].name+' · '+guidePairs[key].axis.toLowerCase()+' axis']);
  }
  return rows;
}
let legendKey='';
function updateCaseControls(c,stage,reference,example){
  updateComparisonLayout(c);
  const diagram=caseState.view==='diagram',whole=caseState.view==='whole',map=c.id==='pgp',location=internalOnly.has(c.id)&&caseState.view==='local',preg=caseState.posture==='pregnancy';
  ui['case-panel'].dataset.image=diagram?'diagram':'3d';
  for(const name of ['camera','context','guide'])ui['case-'+name+'-field'].hidden=diagram;
  ui['case-week-row'].hidden=!preg||diagram;ui['case-week'].value=Math.round(current.week);
  ui['case-week-value'].textContent=Math.round(current.week);ui['case-week'].setAttribute('aria-valuetext','Week '+Math.round(current.week));
  if(preg&&!diagram)ui['case-gestation-note'].textContent='Modeled navel depth '+stage.depth.toFixed(1)+' cm · trunk '+angleLabel(stage.lean);
  ui['case-map'].hidden=!map;ui['case-morph'].hidden=map||location;
  ui['case-control'].textContent=c.control;ui['case-value'].textContent=example.readout;
  ui['case-amount'].value=Math.round(caseState.amount);ui['case-amount'].setAttribute('aria-valuetext',c.control+', '+example.readout);
  ui['case-play'].textContent=caseState.playing?'Pause':caseState.paused?'Resume comparison':'Play comparison';
  const both=map&&caseState.sites==='both';
  ui['case-reference-title'].textContent=both?'Pubic joint':'Reference';
  ui['case-caption'].textContent=both?'Sacroiliac joints':map?'Symptom map':location?'Section location':c.name;
  let note;
  if(diagram)note='Illustrated tissue section. The control blends between the reference and one example.';
  else if(map)note=both?'Anterior and posterior pelvic landmarks. The marks locate possible symptoms.':'The marks locate possible symptoms. Drag either view to rotate the pelvis.';
  else if(location)note='Both views locate the same tissue sample. Choose the illustrated section to explore its internal change.';
  else if(whole&&hasCaseDetail(c))note='The ring locates the affected region. Each inset enlarges '+(c.mode==='3d'?'the local 3D anatomy.':'the illustrated tissue section.');
  else if(!whole&&cutawayCases.has(c.id))note='Upper vertebra removed in both cutaways to reveal the modeled disc and adjacent tissues.';
  else note='Matched 3D views. Drag either model to rotate both. The control sets the illustrated change.';
  if(ui['comparison-stage'].dataset.layout==='wipe')note='Drag the divider to reveal the reference on the left and the example on the right. '+(diagram?'This is an illustrative tissue section.':cutawayCases.has(c.id)&&!whole?'The upper vertebra is removed in both cutaways.':'Drag the anatomy away from the divider to rotate both views.');
  ui['case-note'].textContent=note;
  const caption=(diagram?diagramNames[c.mode]+', illustrative section':whole?'Whole skeleton in 3D':'Local 3D anatomy')+'. '+c.description;
  ui['case-baseline'].setAttribute('aria-label',(both?'Anterior symptom map for the pubic joint. ':'Reference anatomy. ')+caption);
  ui['case-example'].setAttribute('aria-label',(map?'Possible symptom locations. ':c.name+'. '+c.control+' '+example.readout+'. ')+caption);
  const rows=casePaletteLegend(c,diagram,whole,stage),key=JSON.stringify(rows)+JSON.stringify(caseInk.bone);
  if(key!==legendKey){
    legendKey=key;ui['case-legend'].replaceChildren();
    for(const [material,name] of rows){
      const entry=document.createElement('span'),sw=document.createElement('i');sw.setAttribute('aria-hidden','true');
      sw.style.setProperty('--swatch',rgb(caseInk[material]||palette.guides[material]||caseInk.softEdge));
      if(['sample','reference','measure'].includes(material)){sw.style.height='0';sw.style.borderTop=(material==='reference'?'1px dashed ':'2px solid ')+rgb(caseInk[material]||caseInk.softEdge);}
      entry.append(sw,document.createTextNode(name));ui['case-legend'].append(entry);
    }
  }
}
function cachedCaseScene(c,t,index,stage){
  const key=[c.id,t.toFixed(4),caseState.sites,postureKey].join('/');
  if(!caseSceneCache[index]||caseSceneCache[index].key!==key)caseSceneCache[index]={key,data:caseScene(c,t,index,stage)};
  return caseSceneCache[index].data;
}
function caseCamera(panel,c,stage,whole,side){
  const site=caseSites[c.site];let yaw=caseState.yaw,pitch=caseState.pitch;
  if(panel.lens)[yaw,pitch]=suggestedView(c.id);
  if(c.id==='pgp'&&caseState.sites==='both'&&side===1){yaw+=Math.PI;pitch=-pitch;}
  cy=Math.cos(yaw);sy=Math.sin(yaw);cp=Math.cos(pitch);sp=Math.sin(pitch);
  const origin=whole?origin3:point3(matFor(stage.pose,site.bone),site.at);
  const on=!panel.lens&&caseState.guide!=='off',opts={planes:on,axes:on,pair:caseState.guide};
  const half=site.w*.39,h=site.h*.41;
  const bounds=whole?neutralBounds:origin.map((n,i)=>[n-(i===1?h:half),n+(i===1?h:half)]);
  const guides=guideGeometry(bounds,origin,opts);
  if(whole){
    const b=[Infinity,-Infinity,Infinity,-Infinity];
    const add=(x,y,z)=>{const [a,v]=cameraPoint(x,y,z);b[0]=Math.min(b[0],a);b[1]=Math.max(b[1],a);b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v);};
    for(const bone of bones)includeBoneBounds(bone,stage.pose.transforms[bone.id-1],add);
    includeGuides(guides,add,opts);
    S=Math.min((W-26)/Math.max(1,b[1]-b[0]),(H-43)/Math.max(1,b[3]-b[2]));
    OX=W*.50-S*(b[0]+b[1])/2;OY=(H-9)*.5+S*(b[2]+b[3])/2;
  }else{
    S=Math.min((W-(panel.lens?3:12))/site.w,(H-(panel.lens?4:28))/site.h);const q=cameraPoint(...origin);
    OX=W*.50-S*q[0];OY=(H-(panel.lens?0:8))*.50+S*q[1];
  }
  return {projected:projectedGuides(guides),opts,yaw,pitch};
}
function drawCaseSkin(panel,stage){
  if(!panel.skin)panel.skin=makeBuffer();
  const l=panel.skin,w=panel.layer.canvas.width,h=panel.layer.canvas.height;
  if(!l.image||l.canvas.width!==w||l.canvas.height!==h){l.canvas.width=w;l.canvas.height=h;l.image=l.ctx.createImageData(w,h);l.z=new Float32Array(w*h);}
  l.image.data.fill(0);l.z.fill(-Infinity);prepareSurface(stage.skin,true);raster(l,stage.skin,palette.skin,true);
  const data=l.image.data,bonesL=panel.layer;
  for(let i=0;i<bonesL.ids.length;i++)if(bonesL.ids[i]&&bonesL.z[i]>l.z[i]+.02)data[i*4+3]=0;
  l.ctx.putImageData(l.image,0,0);panel.ctx.drawImage(l.canvas,0,0,W,H);
}
function curvePath(scene,c){
  const codes=['lordosis','flatback'].includes(c.id)?pairCodes.slice(0,10):pairCodes;
  return codes.map(code=>{
    const bone=qBone('VERTEBRA_'+code);return project(...point3(scene.matrices[bone.id-1],refVertebra[code].c));
  });
}
function caseMarkers(ctx,scene,ref,whole,side){
  if(curveCases.has(scene.c.id)){
    if(side&&scene.t>0)polyline(ctx,curvePath(ref,scene.c),rgb(caseInk.edge,.74),1.25,[3,3]);
    const path=curvePath(scene,scene.c);
    polyline(ctx,path,rgb(caseInk.sample,.96),whole?1.35:1.8);
    for(let i=0;i<path.length;i+=3)dot(ctx,...path[i],whole?1.8:2.1,rgb(caseInk.sample),rgb(palette.bg));
  }
  if(scene.c.id==='diastasis'&&scene.markers.length===2){
    const a=project(...scene.markers[0].p),b=project(...scene.markers[1].p);polyline(ctx,[a,b],rgb(caseInk.edge),2.4);
  }
  for(const m of scene.markers){
    if(whole&&m.material==='sample')continue;
    const [x,y]=project(...m.p);if(x<0||x>W||y<0||y>H)continue;
    if(m.material==='measure'){dot(ctx,x,y,3,rgb(caseInk.edge),rgb(palette.bg));continue;}
    const colour=caseInk[m.material];
    dot(ctx,x,y,whole?5.5:8,rgb(colour,.22),rgb(colour));dot(ctx,x,y,2,rgb(colour));
    if(!whole&&W>220&&m.label&&!(m.label==='SI joint'&&x<W/2)){
      const right=x>W/2,xx=right?W-5:5,labelY=clamp(y-21,17,H-25);
      ctx.font='500 '+fontSmall+'px '+fontFamily;const stop=right?xx-ctx.measureText(m.label).width-4:xx+ctx.measureText(m.label).width+4;
      polyline(ctx,[[x,y],[stop,labelY]],rgb(caseInk.softEdge,.85),.9);text(ctx,m.label,xx,labelY,right?'right':'left');
    }
  }
}
function drawCaseInset(panel,c,scene,reference,stage,side){
  const site=caseSites[c.site],at=c.id==='diastasis'?calibration.pubis:c.id==='occulta'?[-5.95,4.7,.14]:c.id==='pars'?[-3.43,5.55,2.05]:site.at;
  const p=project(...point3(matFor(stage.pose,site.bone),at));
  const view=[W,H,D,S,OX,OY,cy,sy,cp,sp],w=Math.round(Math.min(166,W*.34)),h=Math.round(w*.90),x=W-w-4,y=16;
  if(!panel.detail){panel.detail=getPanel(document.createElement('canvas'));panel.detail.lens=true;}
  const lens=panel.detail;lens.viewport={width:w,height:h};
  if(c.mode==='3d')renderCase3D(lens,c,scene,reference,stage,side);
  else renderCaseDiagram(lens,c,scene.t);
  [W,H,D,S,OX,OY,cy,sy,cp,sp]=view;
  const ctx=panel.ctx,r=W<220?5:7.5,ink=caseInk.softEdge;
  const a=[x,clamp(p[1],y+4,y+h-4)],dx=a[0]-p[0],dy=a[1]-p[1],len=Math.hypot(dx,dy)||1;
  polyline(ctx,[[p[0]+r*dx/len,p[1]+r*dy/len],a],rgb(ink,.78),.85);
  ctx.beginPath();ctx.arc(p[0],p[1],r,0,2*Math.PI);ctx.strokeStyle=rgb(caseInk.edge);ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle=rgb(palette.bg,.97);ctx.fillRect(x,y,w,h);ctx.drawImage(lens.canvas,x,y,w,h);
  ctx.strokeStyle=rgb(ink,.62);ctx.lineWidth=.85;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
}
function renderCase3D(panel,c,scene,reference,stage,side){
  if(!setupAtlasPanel(panel))return;
  const whole=!panel.lens&&caseState.view==='whole',site=caseSites[c.site],v=caseCamera(panel,c,stage,whole,side),layer=panel.layer,ctx=panel.ctx;
  ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);paintGuideGround(ctx,v.projected,v.opts);
  const draw=(mesh,mat,material)=>{prepareBone(mesh,mat);raster(layer,mesh,caseInk[material]||caseInk.bone);};
  for(const b of bones){
    if(!whole&&!site.parts(b))continue;
    if(!whole&&cutawayCases.has(c.id)&&b.region==='spine'&&!['VERTEBRA_L5','VERTEBRA_C6'].includes(b.name))continue;
    const sub=scene.replacements.get(b.name);
    if(sub){for(const s of sub)draw(s.mesh,s.mat,s.material);continue;}
    const focus=scene.highlights.has(b.name);draw(b,scene.matrices[b.id-1],focus?'focus':'bone');
  }
  for(const s of scene.extras)draw(s.mesh,s.mat,s.material);
  tintBoneIntersections(layer,v.projected,v.opts);layer.ctx.putImageData(layer.image,0,0);ctx.drawImage(layer.canvas,0,0,W,H);
  if(whole&&stage.skin)drawCaseSkin(panel,stage);
  if(panel.lens)return;
  finishGuides(ctx,layer,v.projected,false,v.opts);caseMarkers(ctx,scene,reference,whole,side);
  if(!v.projected.length&&Math.abs(Math.sin(v.yaw))>.90&&Math.abs(v.pitch)<.60){
    const anterior=-Math.sin(v.yaw)>0;text(ctx,anterior?'R':'L',6,12,'left',palette.muted);text(ctx,anterior?'L':'R',W-6,12,'right',palette.muted);
  }
  atlasScale(ctx);
  if(whole&&hasCaseDetail(c))drawCaseInset(panel,c,scene,reference,stage,side);
}
function drawCases(now){
  if(caseState.playing){
    if(now-caseState.last<(reduced.matches?165:45)){invalidate();return;}
    caseState.last=now;caseState.amount=clamp((now-caseState.start)/32,0,100);
    if(reduced.matches)caseState.amount=Math.floor(caseState.amount/5)*5;
    if(caseState.amount>=100){stopCasePlay();caseState.paused=false;speak=true;}
  }
  const c=activeCase(),stage=stageForCase(),ref=cachedCaseScene(c,0,0,stage),alt=cachedCaseScene(c,caseState.amount/100,1,stage);
  updateCaseControls(c,stage,ref,alt);
  if(caseState.view==='diagram'){renderCaseDiagram(casePanels[0],c,0);renderCaseDiagram(casePanels[1],c,caseState.amount/100);}
  else{renderCase3D(casePanels[0],c,ref,ref,stage,0);renderCase3D(casePanels[1],c,alt,ref,stage,1);}
  if(speak){ui.live.textContent=c.name+'. '+c.description+' '+ui['case-value'].textContent;speak=false;}
  if(caseState.playing)invalidate();
}
function caseOrbit(panel){
  const canvas=panel.canvas;let gesture=null;
  canvas.addEventListener('pointerdown',e=>{if(e.button===0&&caseState.view!=='diagram')gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:caseState.yaw,pitch:caseState.pitch,drag:false};});
  canvas.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.drag&&Math.hypot(dx,dy)>4&&(e.pointerType!=='touch'||Math.abs(dx)>Math.abs(dy))){canvas.setPointerCapture(e.pointerId);gesture.drag=true;}
    if(!gesture.drag)return;
    caseState.yaw=gesture.yaw+dx*.011;const opposite=panel===casePanels[1]&&caseState.id==='pgp'&&caseState.sites==='both';
    caseState.pitch=clamp(gesture.pitch+dy*.008*(opposite?-1:1),-Math.PI/2,Math.PI/2);
    ui['case-camera'].value='free';invalidate();
  });
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(evt,e=>{if(gesture&&gesture.id===e.pointerId)gesture=null;});
}
function initCases(){
  installComparisonLayout();
  const picker=ui['case-region'],directory=ui['case-directory'];
  picker.append(opt('all','All regions'));
  for(const [name,rows] of Object.entries(caseDefinitions))picker.append(opt(name,name+' ('+rows.length+')'));
  function showAll(){picker.value='all';ui['case-search'].value='';filterCaseIndex();}
  showAll();
  picker.addEventListener('change',filterCaseIndex);
  ui['case-search'].addEventListener('input',filterCaseIndex);
  ui['case-clear'].addEventListener('click',()=>{showAll();ui['case-search'].focus();});
  const small=window.matchMedia('(max-width: 760px)');
  directory.open=!small.matches;
  small.addEventListener('change',()=>{directory.open=!small.matches;});
  ui['focus-mode'].addEventListener('click',()=>focusViewer(root.dataset.focus!=='true'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.dataset.focus==='true')focusViewer(false);});
  ui['open-sources'].addEventListener('click',()=>{
    const notes=ui['origin-notes'];notes.open=true;requestAnimationFrame(()=>{notes.querySelector('summary').focus();notes.scrollIntoView({block:'start'});});
  });
  ui['case-index'].addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||!caseById.has(button.value))return;
    caseSelect(button.value);
    if(small.matches){directory.open=false;ui['case-summary'].focus({preventScroll:true});}
  });
  ui['cases-button'].addEventListener('click',enterCases);
  ui['case-view'].addEventListener('change',()=>{stopCasePlay();caseState.view=ui['case-view'].value;if(ui['case-camera'].value==='suggested')[caseState.yaw,caseState.pitch]=suggestedView(caseState.id,caseState.view==='whole');invalidate(true);});
  ui['case-context'].addEventListener('change',()=>{stopCasePlay();caseState.userPosture=true;caseState.posture=ui['case-context'].value;invalidate(true);});
  ui['case-week'].addEventListener('input',()=>{stopCasePlay();current.week=Number(ui['case-week'].value);playFromHere=true;invalidate();});
  ui['case-week'].addEventListener('change',()=>invalidate(true));
  ui['case-camera'].addEventListener('change',()=>{const a=ui['case-camera'].value==='suggested'?suggestedView(caseState.id,caseState.view==='whole'):atlasOrientations[ui['case-camera'].value];if(a){[caseState.yaw,caseState.pitch]=a;invalidate(true);}});
  ui['case-guide'].addEventListener('change',()=>{caseState.guide=ui['case-guide'].value;invalidate(true);});
  ui['case-amount'].addEventListener('input',()=>{stopCasePlay();caseState.amount=Number(ui['case-amount'].value);caseState.paused=false;invalidate();});
  ui['case-amount'].addEventListener('change',()=>invalidate(true));
  ui['case-sites'].addEventListener('change',()=>{caseState.sites=ui['case-sites'].value;caseState.yaw=caseState.sites==='back'?Math.PI/2:-Math.PI/2;caseState.pitch=.06;ui['case-camera'].value='suggested';invalidate(true);});
  ui['case-play'].addEventListener('click',()=>{
    if(caseState.playing){stopCasePlay();caseState.paused=true;}
    else{if(!caseState.paused&&caseState.amount>=100)caseState.amount=0;caseState.start=performance.now()-caseState.amount*32;caseState.last=0;caseState.playing=true;caseState.paused=false;}
    invalidate(true);
  });
  for(const p of casePanels){caseOrbit(p);new ResizeObserver(()=>invalidate()).observe(p.canvas);}
  caseSelect(caseState.id);
}
