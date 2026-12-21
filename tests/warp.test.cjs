const test=require('node:test');
const assert=require('node:assert/strict');
const {valid,project,flatten,unit}=require('../dist/warp.js');
test('homography maps all four corners accurately',()=>{
 const quad=[[15,35],[172,7],[167,174],[3,94]];
 const map=project(unit,quad);
 unit.forEach((p,i)=>{const [x,y]=map(...p);assert(Math.abs(x-quad[i][0])<1e-7);assert(Math.abs(y-quad[i][1])<1e-7);});
});
test('crossed, reversed, and duplicate corner sequences are rejected',()=>{
 const q=[[10,10],[75,2],[85,80],[2,65]];
 assert.equal(valid(q),true);
 assert.equal(valid([q[0],q[2],q[1],q[3]]),false);
 assert.equal(valid([...q].reverse()),false);
 assert.equal(valid([q[0],q[1],q[1],q[3]]),false);
});
test('rectification preserves opaque output and adds a white border',()=>{
 const image=new Uint8ClampedArray(32*32*4);
 const out=flatten(image,32,32,[[1,1],[30,2],[30,30],[1,29]],16,4);
 assert.equal(out.width,24);
 assert.deepEqual(Array.from(out.data.slice(0,4)),[255,255,255,255]);
 assert.deepEqual(Array.from(out.data.slice(4*(4*24+4),4*(4*24+5))),[0,0,0,255]);
});
