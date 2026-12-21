const {test}=require('node:test');
const assert=require('node:assert/strict');
const create=require('../dist/camera.js');
const fake=()=>{let stops=0;return [{getTracks:()=>[{stop:()=>stops++}]},()=>stops];};
test('start requests video, prefers rear camera, and stops every acquired track',async()=>{
 const [stream,count]=fake();const c=create(async request=>{assert.equal(request.audio,false);assert.equal(request.video.facingMode.ideal,'environment');return stream;});
 assert.equal(await c.start(),stream);
 c.stop();c.stop();assert.equal(count(),1);
});
test('closing before permission resolves still releases the late stream',async()=>{
 let finish;const [stream,count]=fake();const c=create(()=>new Promise(r=>{finish=r;}));
 const result=c.start();c.stop();finish(stream);
 assert.equal(await result,null);assert.equal(count(),1);
});
test('denied device access is surfaced without an acquired stream',async()=>{
 const c=create(async()=>{throw new DOMException('Denied','NotAllowedError');});
 await assert.rejects(c.start(),{name:'NotAllowedError'});c.stop();
});
