(function(root, factory){
 const api=factory();
 if(typeof module==='object'&&module.exports) module.exports=api;
 else root.AngleMath=api;
})(globalThis, function(){
 'use strict';
 const unit=[[0,0],[1,0],[1,1],[0,1]];
 function valid(quad){
  if(quad.length!==4||quad.some(p=>!p.every(Number.isFinite)))return false;
  for(let i=0;i<4;i++){
   const [a,b,c]=[quad[i],quad[(i+1)%4],quad[(i+2)%4]];
   if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<=9)return false;
  }
  return true;
 }
 function project(from,to){
  const a=[];
  for(let i=0;i<4;i++){
    const [u,v]=from[i], [x,y]=to[i];
    a.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y]);
  }
  for(let j=0;j<8;j++){
   let pivot=j;
   for(let i=j+1;i<8;i++)if(Math.abs(a[i][j])>Math.abs(a[pivot][j]))pivot=i;
   if(Math.abs(a[pivot][j])<1e-10)throw new Error('The four corners are too close together.');
   [a[j],a[pivot]]=[a[pivot],a[j]];
   const d=a[j][j];
   for(let k=j;k<=8;k++)a[j][k]/=d;
   for(let i=0;i<8;i++)if(i!==j){
    const f=a[i][j];
    for(let k=j;k<=8;k++)a[i][k]-=f*a[j][k];
   }
  }
  const [m,n,o,p,q,r,s,t]=a.map(row=>row[8]);
  return (u,v)=>{const z=s*u+t*v+1;return [(m*u+n*v+o)/z,(p*u+q*v+r)/z];};
 }
 function flatten(data,width,height,quad,edge=448,pad=Math.round(edge*.19)){
   if(!valid(quad))throw new Error('Mark the corners in clockwise order, starting at the top left.');
   const mapping=project(unit,quad), size=edge+2*pad;
   const out=new Uint8ClampedArray(4*size*size).fill(255);
   for(let y=0;y<edge;y++)for(let x=0;x<edge;x++){
    let [sx,sy]=mapping((x+.5)/edge,(y+.5)/edge);
    if(!Number.isFinite(sx)||!Number.isFinite(sy))continue;
    sx=Math.min(Math.max(sx,0),width-1);
    sy=Math.min(Math.max(sy,0),height-1);
    const x0=Math.floor(sx),y0=Math.floor(sy);
    const x1=Math.min(x0+1,width-1),y1=Math.min(y0+1,height-1);
    const dx=sx-x0,dy=sy-y0;
    const i=((y+pad)*size+x+pad)*4;
    const a=(y0*width+x0)*4,b=(y0*width+x1)*4,c=(y1*width+x0)*4,d=(y1*width+x1)*4;
    for(let k=0;k<3;k++)out[i+k]=(1-dy)*((1-dx)*data[a+k]+dx*data[b+k])+dy*((1-dx)*data[c+k]+dx*data[d+k]);
   }
   return {data:out,width:size,height:size};
 }
 return {valid,project,flatten,unit};
});
