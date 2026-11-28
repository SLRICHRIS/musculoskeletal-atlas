function caseColours(){
  const soft=(c,n)=>mix(c,palette.bright,n),line=mix(palette.fg,palette.bg,.27);
  return {bone:palette.ivory,focus:mix(palette.ivory,palette.amber,.29),edge:line,softEdge:mix(palette.fg,palette.bg,.52),
    disc:mix(palette.teal,palette.bright,.25),core:soft(palette.blue,.57),nerve:soft(themeColour('--yellow'),.19),
    ligament:soft(palette.purple,.20),tendon:soft(palette.teal,.32),cartilage:soft(palette.teal,.30),
    feature:soft(palette.amber,.06),cut:soft(palette.amber,.22),bridge:soft(palette.amber,.37),map:palette.purple,
    sample:palette.blue,measure:line,canal:soft(palette.blue,.70),marrow:soft(palette.ivory,.48),bg:palette.bg,fg:palette.fg};
}
let caseInk=null;
function diagramFrame(panel){
  const c=panel.ctx,rect=panel.viewport||panel.canvas.getBoundingClientRect();W=rect.width;H=rect.height;
  D=Math.min(2,Math.max(1.65,window.devicePixelRatio||1));panel.dpr=D;
  const w=Math.round(W*D),h=Math.round(H*D);if(!w||!h)return null;
  if(panel.canvas.width!==w||panel.canvas.height!==h){panel.canvas.width=w;panel.canvas.height=h;}
  c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  const scale=panel.lens?Math.min((W-2)/224,(H-3)/223):Math.min((W-15)/322,(H-29)/235),ox=(W-scale*322)/2,oy=(H-scale*235)/2-(panel.lens?0:2);
  c.setTransform(D*scale,0,0,D*scale,ox*D,oy*D);
  const labels=[],ink=caseInk;
  function shape(d,fill,stroke=ink.edge,lw=1.3){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){c.fillStyle=rgb(fill);c.fill(p);}
    if(stroke){c.strokeStyle=rgb(stroke);c.lineWidth=lw;c.stroke(p);}return p;
  }
  function oval(x,y,rx,ry,fill,stroke=ink.edge,lw=1,angle=0){
    const p=new Path2D();p.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),angle,0,2*Math.PI);shape(p,fill,stroke,lw);return p;
  }
  function stroke(d,c0,width=1.6,dash=[]){c.setLineDash(dash);shape(d,null,c0,width);c.setLineDash([]);}
  function label(s,p,where){labels.push([s,p,where]);}
  function finish(orient=[]){
    if(panel.lens)return;
    c.setTransform(D,0,0,D,0,0);
    const screen=p=>[ox+p[0]*scale,oy+p[1]*scale];
    for(const [s,p,where] of labels){
      const [ax,ay]=screen(p),right=where[0]==='r',x=right?W-5:5;
      c.font='500 '+fontSmall+'px '+fontFamily;
      const len=c.measureText(s).width,stop=right?x-len-5:x+len+5,y=clamp(oy+where[1]*scale,18,H-19);
      polyline(c,[[ax,ay],[stop+(right?-6:6),y],[stop,y]],rgb(ink.softEdge,.88),.9);
      dot(c,ax,ay,1.9,rgb(ink.edge));
      c.save();c.textAlign=right?'right':'left';c.textBaseline='middle';c.strokeStyle=rgb(palette.bg,.96);c.lineWidth=3.2;c.strokeText(s,x,y);c.restore();
      text(c,s,x,y,right?'right':'left');
    }
    for(const [s,x,y,align] of orient)text(c,s,x*W,Math.max(7,Math.min(H-7,y*H)),align||'center',palette.muted);
  }
  return {c,shape,oval,stroke,label,finish,ink,scale};
}
function axialDiagram(o,cc,t){
  const {c,shape,oval,stroke,label,finish,ink}=o,neck=cc.id==='cervical',d=neck?cervicalDisc:lumbarDisc,k=neck?55:37;
  const cx=161,cy=neck?95:86,baseY=cy+d.rx*k*.90;
  function radial(theta,m,scale=1){
    const co=Math.cos(theta),si=Math.sin(theta),dent=.10*Math.exp(-.5*(angleDifference(theta,Math.PI)/.43)**2),ex=discAddition(cc.id,m,theta);
    return [cx+scale*k*(d.rz+ex)*si,cy-scale*k*(d.rx*(1-dent)+ex)*co];
  }
  function ring(m,scale=1){
    const p=new Path2D();for(let i=0;i<=110;i++){const v=radial(i*2*Math.PI/110,m,scale);if(i)p.lineTo(...v);else p.moveTo(...v);}p.closePath();return p;
  }
  const y=baseY;
  for(const s of [-1,1]){
    c.save();c.translate(cx,0);c.scale(s,1);
    shape('M 51 '+(y-14)+' C 67 '+(y-11)+' 81 '+(y+2)+' 82 '+(y+17)+' Q 75 '+(y+29)+' 59 '+(y+22)+' L 39 '+(y+14)+' Q 32 '+(y+3)+' 42 '+(y-4)+' Z',ink.bone);
    shape('M 53 '+(y+21)+' Q 67 '+(y+14)+' 76 '+(y+21)+' Q 82 '+(y+34)+' 65 '+(y+37)+' Q 43 '+(y+35)+' 30 '+(y+49)+' L 12 '+(y+58)+' L 4 '+(y+53)+' Q 32 '+(y+29)+' 53 '+(y+21)+' Z',ink.bone);
    c.restore();
  }
  shape('M 149 '+(y+48)+' Q 161 '+(y+53)+' 173 '+(y+48)+' L 167 '+(y+66)+' Q 161 '+(y+72)+' 155 '+(y+66)+' Z',ink.bone);
  const enc=cc.id==='canal'?t:0,sy=y+22-4*enc;
  oval(cx,sy,neck?31:33-6*enc,neck?18:18-7*enc,ink.canal,ink.softEdge,1.1);
  if(neck){
    oval(cx,sy,24,12.4,ink.nerve,ink.edge,.9);
    shape('M 147 '+(sy-5)+' Q 156 '+(sy+1)+' 161 '+(sy-1)+' Q 167 '+(sy+1)+' 175 '+(sy-5)+' Q 172 '+(sy+1)+' 174 '+(sy+5)+' Q 163 '+(sy+1)+' 161 '+(sy+3)+' Q 155 '+(sy+1)+' 148 '+(sy+5)+' Q 151 '+sy+' 147 '+(sy-5)+' Z',mix(ink.nerve,ink.edge,.37),null);
  }else{
    for(const [u,v] of [[-13,-4],[-4,-8],[6,-6],[16,-2],[-17,4],[-6,3],[5,1],[11,7],[-1,8]]){
      oval(cx+u*(1-enc*.18),sy+v*(1-enc*.48),2.3,1.7,ink.nerve,ink.softEdge,.55);
    }
  }
  for(const s of [-1,1]){
    c.save();c.translate(cx,0);c.scale(s,1);
    const h=enc*11;
    shape('M 2 '+(y+47)+' Q 18 '+(y+41)+' 39 '+(y+22)+' L 48 '+(y+23)+' Q 30 '+(y+42-h)+' 8 '+(y+49-h)+' Z',ink.ligament,ink.softEdge,1.0);
    const imp=s===1&&(cc.id==='hernia'||cc.id==='cervical')?t:0;
    if(neck){
      const path='M 24 '+(sy+1)+' Q 42 '+(y+14+imp*3)+' 66 '+(y+3+imp*5)+' Q 78 '+(y+1+imp*4)+' 91 '+(y-6);
      stroke(path,ink.edge,6);stroke(path,ink.nerve,4.6);
    }else{
      oval(37+imp*4,y+7+imp*9,5.4-1.4*imp,4.5,ink.nerve,ink.edge,1.1,-s*.32);
    }
    c.restore();
  }
  const disc=ring(t);shape(disc,ink.disc);
  for(const a of [.78,.9])stroke(ring(t,a),mix(ink.disc,ink.edge,.27),.7);
  oval(cx,cy+5,d.rz*k*.44,d.rx*k*.40,ink.core,mix(ink.core,ink.edge,.35),1);
  if(t>.005&&['bulge','hernia','cervical'].includes(cc.id)){
    const extra=new Path2D(disc);extra.addPath(ring(0));c.fillStyle=rgb(ink.feature,.83);c.fill(extra,'evenodd');
    stroke(ring(0),mix(ink.feature,ink.edge,.46),.9,[3,3]);stroke(disc,ink.edge,1.3);
  }
  label('Disc',[cx-39,cy-12],['l',44]);
  if(cc.id==='canal')label('Ligament',[183,y+34-enc*8],['r',207]);
  else if(cc.id==='hernia'||neck){
    const u=neck?Math.PI-.88:Math.PI-.51;
    if(t>.01)label('Protrusion',radial(u,t),['r',104]);
    label(neck?'Exiting root':'Traversing root',[neck?227:198+(t*4),neck?y+5+t*4:y+7+t*9],['r',190]);
  }else label(t>.01?'Broad bulge':'Disc margin',radial(.90,t),['r',58]);
  if(cc.id==='canal')label('Nerve roots',[156,sy+1],['l',191]);
  finish([['A',.5,.026],['P',.5,.975],['R',.04,.5],['L',.96,.5]]);
}
function foramenDiagram(o,t){
  const {c,shape,oval,stroke,label,finish,ink}=o,drop=13*t;
  c.save();c.translate(0,drop);
  shape('M 66 40 Q 92 34 135 38 L 158 39 Q 164 49 161 63 L 170 70 Q 205 65 219 78 Q 226 84 218 97 L 197 94 Q 182 88 164 97 L 159 108 Q 112 112 67 107 Q 61 75 66 40 Z',ink.bone);
  c.restore();
  shape('M 68 147 Q 116 142 159 148 L 167 155 Q 182 153 196 139 L 209 125 Q 220 118 229 129 Q 227 144 215 151 Q 203 165 168 171 L 161 197 Q 118 205 68 197 Q 61 176 68 147 Z',ink.bone);
  shape('M 68 '+(109+drop)+' Q 109 '+(112+drop)+' 158 '+(109+drop)+' Q '+(166+7*t)+' 129 159 145 Q 112 140 68 146 Q 63 '+(131+drop/3)+' 68 '+(109+drop)+' Z',ink.disc);
  shape('M 230 92 Q 243 87 245 101 Q 238 127 226 135 L '+(212-10*t)+' '+(134-5*t)+' Q '+(211-8*t)+' 117 222 104 Z',ink.bone);
  const rootY=119+drop*.33;oval(197-t*4,rootY,11.5,7.6-2.3*t,ink.nerve);
  label('Disc',[143,130+drop*.2],['l',129]);label('Exiting root',[197-t*4,rootY],['r',69]);
  label('Foramen',[204,137-t*4],['r',170]);finish([['A',.04,.5],['P',.96,.5]]);
}
function endplateDiagram(o,t){
  const {shape,label,finish,ink}=o,drop=10*t,x0=78,x1=239;
  const waves=(x,side)=>t*Math.sin(Math.PI*(x-x0)/(x1-x0))**2*(4.5+3*Math.sin(x*.135+side)+1.4*Math.cos(x*.27));
  const top=[],base=[];
  for(let x=x0;x<=x1;x+=2.3){top.push([x,104+drop-waves(x,0)]);base.push([x,136+waves(x,2)]);}
  const face=(arr)=>arr.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' L ');
  shape('M 78 '+(36+drop)+' Q 148 '+(29+drop)+' 239 '+(37+drop)+' Q 243 73 239 '+(104+drop)+' L '+face(top.slice().reverse())+' Q 73 75 78 '+(36+drop)+' Z',ink.bone);
  shape('M '+face(base)+' L 238 201 Q 160 207 78 200 Q 73 170 78 136 Z',ink.bone);
  shape('M '+face(top)+' Q 244 121 239 136 L '+face(base.slice().reverse())+' Q 73 121 78 '+(104+drop)+' Z',ink.disc);
  if(t){o.stroke('M '+face(top),mix(ink.edge,ink.feature,t),1+1.7*t);o.stroke('M '+face(base),mix(ink.edge,ink.feature,t),1+1.7*t);}
  label('Endplate',top[40],['r',61]);label('Disc',[112,121+drop/3],['l',128]);finish([['Superior',.5,.03],['Inferior',.5,.97]]);
}
const trabNodes=[],trabEdges=[];
const noise=(i,j)=>{const n=Math.sin(i*57.37+j*231.67+17.13)*19347.293;return n-Math.floor(n);};
for(let y=0;y<12;y++)for(let x=0;x<14;x++)trabNodes.push([29+x*20+8*(y%2)+(noise(x,y)-.5)*11,12+y*18+(noise(y+6,x)-.5)*10]);
for(let y=0;y<11;y++)for(let x=0;x<13;x++){
  const i=y*14+x;for(const j of [i+1,i+14,...(noise(x+8,y+8)>.52?[i+14+(y%2?1:-1)]:[])]){
    if(j>=0&&j<trabNodes.length&&Math.abs(trabNodes[i][0]-trabNodes[j][0])<38)trabEdges.push([i,j,noise(i,j)]);
  }
}
function boneInterior(o,id,t){
  const {c,shape,label,finish,ink}=o;
  const shell='M 62 49 Q 113 34 164 41 Q 209 46 252 37 Q 265 55 258 88 Q 253 116 259 144 Q 265 173 255 193 Q 203 189 163 195 Q 101 202 61 190 Q 53 171 60 142 Q 66 115 59 87 Q 53 64 62 49 Z';
  const path=shape(shell,ink.marrow);c.save();c.clip(path);
  const line=mix(ink.bone,ink.edge,palette.light?.38:.26);
  for(const [i,j,p] of trabEdges){
    const weak=id==='osteoporosis'?clamp(1-t*(p<.32?1.85:.53),0,1):1;if(weak<.025)continue;
    const a=trabNodes[i],b=trabNodes[j];polyline(c,[a,b],rgb(line,.77),(.9+2.5*p)*weak);
  }
  if(id==='lytic'&&t>.002){
    const p=new Path2D();for(let i=0;i<=76;i++){const a=2*Math.PI*i/76,r=t*(1+.12*Math.sin(5*a)+.07*Math.cos(3*a));const x=190+35*r*Math.cos(a),y=110+29*r*Math.sin(a);if(i)p.lineTo(x,y);else p.moveTo(x,y);}
    p.closePath();shape(p,mix(ink.marrow,ink.bg,.55),mix(ink.feature,ink.edge,.35),1.25);
  }
  c.restore();o.stroke(shell,mix(ink.bone,ink.edge,.23),id==='osteoporosis'?5-2*t:5);
  if(id==='lytic'&&t>.01)label('Focal defect',[187,110],['r',71]);else label('Trabeculae',[160,110],['r',72]);
  label('Cortex',[68,184],['l',204]);finish();
}
function siDiagram(o,t){
  const {c,shape,label,finish,ink}=o;
  shape('M 110 43 Q 160 24 210 42 L 209 74 Q 196 84 202 103 Q 190 123 191 142 L 174 190 Q 159 204 147 189 L 126 142 Q 129 121 117 104 Q 124 82 111 76 Z',ink.bone);
  for(const s of [-1,1]){
    c.save();c.translate(160,0);c.scale(s,1);
    shape('M 56 40 Q 82 26 121 33 Q 139 49 119 84 Q 111 98 110 132 Q 104 144 91 153 L 65 165 L 38 166 Q 40 146 45 132 Q 46 114 53 104 Q 47 84 56 75 Z',ink.bone);
    c.restore();
  }
  if(t>.005){
    c.save();c.globalAlpha=.7*t;
    shape('M 208 66 Q 199 70 202 91 Q 209 105 196 122 L 193 144 Q 179 140 185 122 Q 192 108 187 97 Q 181 79 196 71 Z',ink.feature,null);
    shape('M 220 72 Q 229 69 226 87 Q 220 101 222 110 Q 225 125 207 137 Q 213 114 212 102 Q 207 89 215 79 Z',ink.feature,null);
    c.restore();
  }
  label('Sacrum',[154,87],['l',50]);label(t>.01?'Marrow edema':'SI joint',t>.01?[216,109]:[209,110],['r',169]);finish([['R',.04,.5],['L',.96,.5]]);
}
function tunnelDiagram(o,t){
  const {shape,oval,label,finish,ink}=o;
  for(const s of ['M 59 109 Q 52 89 68 86 Q 86 83 95 107 L 112 139 Q 101 159 79 146 Z','M 98 144 Q 111 127 137 137 L 163 153 Q 154 176 125 174 Q 105 172 98 144 Z','M 158 151 Q 177 130 202 137 L 224 148 Q 222 171 199 177 Q 168 182 158 151 Z','M 213 138 Q 224 104 231 88 Q 248 77 258 96 L 255 132 Q 246 155 220 151 Z'])shape(s,ink.bone);
  shape('M 65 90 Q 152 44 245 87 L 242 97 Q 153 60 69 100 Z',ink.ligament);
  const locations=[[94,108],[122,103],[150,101],[179,101],[207,107],[113,130],[139,130],[165,131],[191,130]];
  for(const [x,y] of locations)oval(x,y-(t*1.9),11.1+(t*2.6),8.9+(t*2),ink.tendon,ink.softEdge,1.15,.2);
  oval(118,80-t*.9,15.0+3.4*t,7.0-3.7*t,ink.nerve,ink.edge,1.3,-.13);
  label('Median nerve',[118,79-t],['l',49]);label('Ligament',[183,68],['r',44]);label('Flexor tendons',[168,129],['r',191]);
  finish([['Palm',.5,.055],['Back of hand',.5,.95]]);
}
function hipDiagram(o,t){
  const {c,shape,stroke,label,finish,ink}=o;
  shape('M 57 56 Q 79 18 151 23 Q 206 24 233 61 L 222 77 Q 196 54 168 53 Q 130 49 110 74 Q 89 99 94 127 L 84 149 Q 54 139 55 106 Z',ink.bone);
  stroke('M 89 129 C 76 82 111 44 153 46 Q 202 43 226 77',ink.cartilage,5.2-2.4*t);
  c.save();c.translate(t*2.4,-t*6);
  shape('M 186 75 Q 205 97 193 121 Q 188 130 193 136 L 228 152 Q 248 153 251 172 L 245 208 L 215 208 L 214 184 L 169 159 Q 162 154 148 154 Q 111 154 99 128 Q 84 90 116 68 Q 153 42 186 75 Z',ink.bone);
  stroke('M 100 112 Q 100 85 123 70 Q 155 49 182 73',ink.cartilage,4.4-2.8*t);
  c.restore();label('Socket',[114,49],['l',46]);label('Joint space',[152,52-t*2.3],['r',42]);label('Femoral head',[142,111-t*6],['l',165]);finish();
}
function kneeDiagram(o,t){
  const {c,shape,stroke,label,finish,ink}=o;
  shape('M 119 17 L 198 17 Q 195 62 209 77 Q 239 103 230 124 Q 220 144 196 137 Q 181 136 172 123 Q 163 107 153 123 Q 140 142 113 137 Q 88 136 82 120 Q 76 105 91 86 Q 111 65 119 17 Z',ink.bone);
  stroke('M 86 121 Q 102 145 134 132',ink.cartilage,5.4-3.8*t);stroke('M 177 127 Q 201 145 227 127',ink.cartilage,5.3);
  c.save();c.translate(212,150);c.rotate(t*.067);c.translate(-212,-150);
  shape('M 82 151 Q 113 154 144 149 L 157 140 L 168 149 Q 202 156 233 143 L 229 162 Q 214 169 205 192 L 203 213 L 118 213 Q 120 182 100 172 L 82 164 Z',ink.bone);
  stroke('M 85 148 Q 112 152 143 146',ink.cartilage,5.3-3.8*t);stroke('M 170 148 Q 200 154 230 143',ink.cartilage,5.2);
  c.restore();label('Medial space',[112,144-3*t],['l',174]);label('Lateral space',[210,142],['r',161]);
  finish([['Left knee · front view',.5,.97]]);
}
function renderCaseDiagram(panel,c,t){
  const o=diagramFrame(panel);if(!o)return;
  if(c.mode==='axial')axialDiagram(o,c,t);
  else if(c.mode==='foramen')foramenDiagram(o,t);
  else if(c.mode==='endplate')endplateDiagram(o,t);
  else if(c.mode==='trabecular')boneInterior(o,c.id,t);
  else if(c.mode==='si')siDiagram(o,t);
  else if(c.mode==='carpal')tunnelDiagram(o,t);
  else if(c.mode==='hip')hipDiagram(o,t);
  else if(c.mode==='knee')kneeDiagram(o,t);
}
