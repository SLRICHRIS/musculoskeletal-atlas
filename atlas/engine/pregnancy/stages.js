const anthropometry=[
    [8,20.23,28.45],[20.9,24.55,29.75],[28.3,28.23,31.08],[32.3,29.87,31.68],[37.2,32.56,32.40]
  ];
  const torsoData=[
    [9.1,18.99,2.57,21.27],[20.9,21.62,1.56,20.61],[28.3,24.24,2.77,20.23],[32.3,25.23,2.93,20.16],[37.2,26.87,3.89,20.19]
  ];
  const ageAtLabel=[[9,9.1],[21,20.9],[28,28.3],[32,32.3],[37,37.2]];
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function interpolate(table,t){
    if(t<=table[0][0])return table[0].slice(1);
    let i=1;while(i<table.length-1&&t>table[i][0])i++;
    const left=table[i-1],right=table[i],k=clamp((t-left[0])/(right[0]-left[0]),0,1);
    return left.slice(1).map((n,j)=>n+(right[j+1]-n)*k);
  }
  // The illustrative torso envelope uses horizontal elliptical sections.
  // Columns: height, rear, front, half-breadth, fraction of expansion at navel.
  const profile=[
    [-18,-6.5,7.2,11.6,0],[-15,-10.3,9.6,15.1,0],[-10,-13,11.7,17.0,.07],
    [-5,-13.1,12.0,17.6,.37],[0,-12.1,11.5,17.0,.72],[4,-10.8,11.15,15.5,.93],
    [9,-9.5,10.73,14.225,1],[14,-9.8,10.8,14.9,.98],[19,-10.1,10.2,15.35,.86],
    [24,-10.15,9.6,15.8,.61],[29,-10,11.7,16.05,.31],[34,-10.1,13.2,16.4,.09],
    [39,-10.2,10.75,17.3,0],[43,-10.2,9.7,19,0],[46.5,-10.1,8.1,20,0],
    [49,-8.7,7.8,19.5,0],[50.8,-8.2,7.4,18.3,0],[51.6,-7.6,6.9,16.5,0],[52.2,-6.6,6.1,12.2,0],[53,-5.05,5.1,7.9,0],[54,-4.5,4.7,5.9,0]
  ];
  function smoothProfile(height){
    let i=0;while(i<profile.length-2&&height>profile[i+1][0])i++;
    const a=profile[i],b=profile[i+1],pr=profile[Math.max(i-1,0)],nx=profile[Math.min(i+2,profile.length-1)];
    const span=b[0]-a[0],t=clamp((height-a[0])/span,0,1),u=t*t,v=u*t;
    return a.slice(1).map((n,j)=>{
      const k=j+1;
      const m0=i===0?(b[k]-n)/span:((n-pr[k])*(b[k]-n)<=0?0:(b[k]-pr[k])/(b[0]-pr[0]));
      const m1=i+2===profile.length?(b[k]-n)/span:((nx[k]-b[k])*(b[k]-n)<=0?0:(nx[k]-n)/(nx[0]-a[0]));
      return (2*v-3*u+1)*n+(v-2*u+t)*span*m0+(-2*v+3*u)*b[k]+(v-u)*span*m1;
    });
  }
  const weights=[.11,.155,.175,.185,.165,.14,.07];
  function transformations(total){
    const list=[{a:1,b:0,x:0,y:0}];
    let cumulative=0;
    atlas.pivots.forEach(([px,py],i)=>{
      cumulative+=total*weights[i];
      const last=list[i],a=Math.cos(cumulative),b=Math.sin(cumulative);
      list.push({a,b,x:(last.a-a)*px-(last.b-b)*py+last.x,y:(last.b-b)*px+(last.a-a)*py+last.y});
    });
    return list;
  }
  function move(p,x,y){return [p.a*x-p.b*y+p.x,p.b*x+p.a*y+p.y];}
