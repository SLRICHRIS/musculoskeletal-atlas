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
