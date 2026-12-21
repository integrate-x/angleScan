const fs=require('node:fs');
const zlib=require('node:zlib');
const assert=require('node:assert/strict');
const qr=require('qrcode/lib/core/qrcode');
const scan=require('../dist/jsQR.js');
const m=require('../dist/warp.js');
const payload='https://example.com/qr-check-in';
const modules=qr.create(payload,{errorCorrectionLevel:'M'}).modules;
const w=880,h=510;
const shapes=[
 [[144,207],[606,45],[640,468],[150,302]],
 [[150,216],[615,52],[645,460],[154,290]],
 [[146,220],[548,57],[584,460],[149,292]],
 [[145,231],[573,61],[616,462],[148,275]],
 [[144,237],[596,73],[630,444],[143,269]],
 [[160,231],[574,118],[642,467],[159,270]],
 [[135,211],[558,153],[672,461],[137,251]],
 [[289,219],[441,86],[643,420],[286,264]],
];
function render(quad){
 const project=m.project(quad,m.unit);
 const buf=new Uint8ClampedArray(w*h*4).fill(255);
 let seed=42;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [u,v]=project(x+.5,y+.5);
  seed=(1664525*seed+1013904223)>>>0;
  const noise=(seed>>>29)-3;
  let c=32+noise+Math.round(19*y/h);
  if(x>90 && x<732 && y>22 && y<486)c=60+noise+Math.round(18*x/w);
  if(u>=-.14&&u<1.14&&v>=-.14&&v<1.14){
   c=222+noise+Math.round(10*u);
   if(u>=0&&u<1&&v>=0&&v<1&&modules.get(Math.floor(v*modules.size),Math.floor(u*modules.size))) c=32+noise+Math.round(13*u);
  }
  const i=(y*w+x)*4;buf[i]=c;buf[i+1]=c;buf[i+2]=Math.min(255,c+4);
 }
 return buf;
}
function chunk(type,data){
 const name=Buffer.from(type), crc=Buffer.alloc(4), size=Buffer.alloc(4);
 const content=Buffer.concat([name,data]);
 crc.writeUInt32BE(zlib.crc32(content));size.writeUInt32BE(data.length);
 return Buffer.concat([size,content,crc]);
}
function png(data){
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=6;
 const raw=new Uint8Array(h*(w*4+1));
 for(let y=0;y<h;y++)raw.set(data.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const decode=(d,w,h)=>scan(d,w,h,{inversionAttempts:'attemptBoth'})?.data??null;
let selected;
for(const q of shapes){
 const d=render(q), raw=decode(d,w,h), f=m.flatten(d,w,h,q), flat=decode(f.data,f.width,f.height);
 let robust=0;
 for(const delta of [-2,-1,1,2]){
  const j=m.flatten(d,w,h,q.map(([x,y],i)=>[x+(i%2?delta:-delta),y+(i<2?delta:-delta)]));
  if(decode(j.data,j.width,j.height)===payload)robust++;
 }
 console.log(JSON.stringify({q,raw,flat,robust}));
 if(raw===null&&flat===payload&&(!selected||robust>selected.robust))selected={d,q,robust};
}
assert(selected,'Expected a skewed QR that only decodes after rectification');
fs.writeFileSync('dist/sample.png',png(selected.d));
fs.writeFileSync('dist/sample.js','window.SAMPLE_CORNERS = '+JSON.stringify(selected.q)+';\n');
console.log('Selected reproducible rescue ('+selected.robust+'/4 shifted-corner reads).');
