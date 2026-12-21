'use strict';
const $=id=>document.getElementById(id), photo=$('photo'), ctx=photo.getContext('2d'), flat=$('flat');
const labels=['top left','top right','bottom right','bottom left'];
let frame=null, pixels=null, points=[], cursor=null, before=null, isSample=false, generation=0, value='', selected=-1, gesture=null, zoom=4, history=[];
const safeWeb=value=>{try{const u=new URL(value);return /^[\x20-\x7e]*$/u.test(value.trim())&&['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
function failure(text=''){
 $('error').hidden=!text;$('error').textContent=text;
}
function scan(image){
 if(typeof window.jsQR!=='function')throw new Error('The scanner did not load. Refresh this page and try again.');
 return window.jsQR(image.data,image.width,image.height,{inversionAttempts:'attemptBoth'})?.data ?? null;
}
function show({state,tone='',message,comparison='',decoded=null,flattened=false}){
 $('state').textContent=state;$('state').dataset.tone=tone;
 $('message').textContent=message;
 $('comparison').hidden=!comparison;$('comparison').textContent=comparison;
 flat.hidden=!flattened;
 const fileLink=$('save-png');
 fileLink.hidden=!flattened;
 if(flattened)fileLink.href=flat.toDataURL('image/png');else fileLink.removeAttribute('href');
 $('decoded').hidden=decoded===null;value=decoded??'';
 $('payload').textContent=value;$('copyfeedback').textContent='';
 const link=safeWeb(value);$('open').hidden=!link;
 if(link)$('open').href=link;else $('open').removeAttribute('href');
}
function showOriginal(){
 if(before!==null){
  show({state:'Original decoded',tone:'success',message:'The original photo was readable. You can still mark its corners to compare.',decoded:before});
 } else {
  show({state:'Mark four corners',tone:'warn',message:'The normal scan couldn’t read this photo. Tap the QR’s outer corners in order, then straighten it.',comparison:'Original photo: no code found.'});
 }
}
const selectButtons=Array.from(document.querySelectorAll('[data-corner]'));
function paint(){
 if(!frame)return;
 const w=photo.width,h=photo.height;
 const factor=Math.max(.7,w/Math.max(300,photo.clientWidth||600));
 const current=points.map(p=>[...p]);
 if(gesture&&gesture.to){if(gesture.index>=0)current[gesture.index]=gesture.to;else if(current.length<4)current.push(gesture.to);}
 ctx.drawImage(frame,0,0,w,h);
 if(current.length){
  ctx.beginPath();ctx.moveTo(...current[0]);current.slice(1).forEach(p=>ctx.lineTo(...p));if(current.length===4)ctx.closePath();
  ctx.strokeStyle='#ff805a';ctx.lineWidth=2*factor;ctx.stroke();
 }
 current.forEach(([x,y],i)=>{
  const radius=10*factor,active=selected===i||gesture?.index===i;
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=active?'#ff805a':'#f2efdc';ctx.fill();
  ctx.strokeStyle='#151915';ctx.lineWidth=1.5*factor;ctx.stroke();
  ctx.font='bold '+Math.round(11*factor)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#171a17';ctx.fillText(i+1,x,y+.5);
 });
 const target=gesture?.to||cursor||(selected>=0?points[selected]:null);
 magnify(target);
 if(cursor&&!gesture){
  const [x,y]=cursor,r=12*factor;ctx.strokeStyle='#151915';ctx.lineWidth=3*factor;
  ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();
  ctx.lineWidth=1.5*factor;ctx.strokeStyle='#ff956f';ctx.stroke();
 }
 $('hint').textContent=selected>=0?'Adjust corner '+(selected+1)+' ('+labels[selected]+'). Press and drag on the photo, then lift.':points.length===4?'Four corners marked. Refine any corner or straighten and scan.':(points.length+1)+' of 4 · '+labels[points.length]+'. Press, aim, then lift.';
 $('undo').disabled=!history.length;$('reset').disabled=!points.length;$('straighten').disabled=points.length!==4;
 selectButtons.forEach((b,i)=>{b.disabled=!points[i];b.setAttribute('aria-pressed',String(selected===i));});
}
function magnify(point){
 const wrap=$('loupe');wrap.hidden=!point;
 if(!point)return;
 const [x,y]=point;wrap.classList.toggle('left',x>photo.width*.53);
 const loupe=$('magnifier'), view=loupe.getContext('2d'), dim=loupe.width, scale=photo.clientWidth/photo.width;
 const side=Math.max(9,(wrap.clientWidth||120)/zoom/Math.max(.01,scale));
 view.fillStyle='#121612';view.fillRect(0,0,dim,dim);view.imageSmoothingEnabled=false;
 const sx=x-side/2,sy=y-side/2, l=Math.max(0,sx), t=Math.max(0,sy), rr=Math.min(photo.width,sx+side), bb=Math.min(photo.height,sy+side), ratio=dim/side;
 if(rr>l&&bb>t)view.drawImage(frame,l,t,rr-l,bb-t,(l-sx)*ratio,(t-sy)*ratio,(rr-l)*ratio,(bb-t)*ratio);
 view.strokeStyle='#171a17';view.lineWidth=6;
 const h=dim/2, gap=8,len=24;
 view.beginPath();view.moveTo(h-len,h);view.lineTo(h-gap,h);view.moveTo(h+gap,h);view.lineTo(h+len,h);view.moveTo(h,h-len);view.lineTo(h,h-gap);view.moveTo(h,h+gap);view.lineTo(h,h+len);view.stroke();
 view.strokeStyle='#ff805a';view.lineWidth=2.5;view.stroke();
 $('loupe-label').textContent=zoom+'×';
}
function normalized(x,y){return [Math.min(photo.width-1,Math.max(0,x)),Math.min(photo.height-1,Math.max(0,y))];}
function position(event){
 const r=photo.getBoundingClientRect();return normalized((event.clientX-r.left)*photo.width/r.width,(event.clientY-r.top)*photo.height/r.height);
}
function remember(){
 history.push(points.map(p=>[...p]));
 if(history.length>40)history.shift();
}
function place(point,index=-1){
 if(index<0&&points.length===4)return;
 const distance=Math.max(3,2*photo.width/Math.max(1,photo.clientWidth));
 if(points.some((p,i)=>i!==index&&Math.hypot(p[0]-point[0],p[1]-point[1])<distance)){
  failure('That corner is too close to another point.');paint();return;
 }
 if(index>=0&&Math.hypot(points[index][0]-point[0],points[index][1]-point[1])<.5){paint();return;}
 remember();failure();
 if(index>=0)points[index]=point;else points.push(point);
 cursor=null;showOriginal();paint();
}
function loadImage(url){return new Promise((resolve,reject)=>{
 const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('This image couldn’t be opened. Try a JPG, PNG, or WebP photo.'));im.src=url;
});}
async function importImage(file, sample=false){
 if(!sample && (!file || file.size>28*1024*1024)){failure('Choose an image under 28 MB.');return;}
 if(!sample && (file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name||''))){failure('Choose a photo such as JPG, PNG, or WebP.');return;}
 window.AngleStopCamera?.();
 const ticket=++generation;
 const url=sample?'sample.png':URL.createObjectURL(file);
 failure();
 try{
  const im=await loadImage(url);
  if(ticket!==generation)return;
  if(im.naturalWidth*im.naturalHeight>60000000)throw new Error('This photo is too large. Resize it or try a smaller photo.');
  const down=Math.min(1,2200/Math.max(im.naturalWidth,im.naturalHeight));
  const staging=document.createElement('canvas');
  staging.width=Math.max(1,Math.round(im.naturalWidth*down));staging.height=Math.max(1,Math.round(im.naturalHeight*down));
  const stage=staging.getContext('2d',{willReadFrequently:true});
  stage.fillStyle='#fff';stage.fillRect(0,0,staging.width,staging.height);stage.drawImage(im,0,0,staging.width,staging.height);
  const next=stage.getImageData(0,0,staging.width,staging.height);
  const baseline=scan(next);
  frame=staging;pixels=next;before=baseline;isSample=sample;points=[];cursor=null;selected=-1;gesture=null;history=[];
  photo.width=staging.width;photo.height=staging.height;
  $('drop').hidden=true;$('editor').hidden=false;$('samplepoints').hidden=!sample;
  showOriginal();paint();
 }catch(e){if(ticket===generation)failure(e.message||'Could not read this image.');}
 finally{if(!sample)URL.revokeObjectURL(url);}
}
function restore(next){
 points=next;selected=-1;gesture=null;cursor=null;failure();showOriginal();paint();
}
window.AngleLoadImage=importImage;
$('sample').addEventListener('click',()=>importImage(null,true));
$('file').addEventListener('change',e=>{const f=e.target.files[0];if(f)importImage(f);e.target.value='';});
$('drop').addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('over-drop');});
$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('over-drop'));
$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('over-drop');const f=e.dataTransfer.files[0];if(f)importImage(f);});
$('pick').addEventListener('click',()=>$('file').click());
$('change').addEventListener('click',()=>$('file').click());
photo.addEventListener('pointerdown',e=>{
 if(!frame||gesture||!e.isPrimary||e.button!==0)return;
 const to=position(e), hit=20*photo.width/Math.max(1,photo.clientWidth);
 const found=points.findIndex(p=>Math.hypot(p[0]-to[0],p[1]-to[1])<hit);
 const index=found>=0?found:selected;
 if(index<0&&points.length>=4)return;
 e.preventDefault();
 cursor=null;
 gesture={id:e.pointerId,index,to:found>=0?[...points[found]]:to,x:e.clientX,y:e.clientY,found,moved:false};
 if(index>=0)selected=index;photo.setPointerCapture(e.pointerId);paint();
});
photo.addEventListener('pointermove',e=>{
 if(!gesture||e.pointerId!==gesture.id)return;
 if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>2)gesture.moved=true;
 if(gesture.found<0||gesture.moved){gesture.to=position(e);paint();}
});
photo.addEventListener('pointerup',e=>{
 if(!gesture||e.pointerId!==gesture.id)return;
 const {index,found,moved,to}=gesture;gesture=null;
 if(found>=0&&!moved){paint();return;}
 place(moved?position(e):to,index);
});
function cancelPointer(e){if(gesture&&gesture.id===e.pointerId){gesture=null;paint();}}
photo.addEventListener('pointercancel',cancelPointer);
photo.addEventListener('lostpointercapture',cancelPointer);
photo.addEventListener('keydown',e=>{
 const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(e.key==='Escape'){cursor=null;selected=-1;paint();return;}
 if((!moves[e.key]&&e.key!=='Enter')||!frame)return;
 e.preventDefault();
 if(!cursor)cursor=selected>=0?[...points[selected]]:[photo.width/2,photo.height/2];
 if(e.key==='Enter'){place([...cursor],selected);return;}
 const [x,y]=moves[e.key],step=Math.max(1,Math.round(photo.width*(e.shiftKey ? .028 : .003)));
 cursor=normalized(cursor[0]+x*step,cursor[1]+y*step);paint();
});
selectButtons.forEach((button,i)=>button.addEventListener('click',()=>{
 if(!points[i])return;
 selected=selected===i?-1:i;cursor=null;paint();photo.focus({preventScroll:true});
}));
$('zoom').addEventListener('click',()=>{
 zoom=zoom===2?4:zoom===4?8:2;$('zoom').textContent='Zoom '+zoom+'×';
 $('zoom').setAttribute('aria-label','Magnifier zoom, '+zoom+' times');paint();
});
$('undo').addEventListener('click',()=>{if(history.length)restore(history.pop());});
$('reset').addEventListener('click',()=>{if(points.length){remember();restore([]);}});
$('samplepoints').addEventListener('click',()=>{if(isSample){remember();restore(window.SAMPLE_CORNERS.map(p=>[...p]));}});
$('rotate').addEventListener('click',()=>{
 if(!frame)return;
 const n=document.createElement('canvas');
 n.width=frame.height;n.height=frame.width;
 const nctx=n.getContext('2d',{willReadFrequently:true});
 nctx.translate(n.width,0);nctx.rotate(Math.PI/2);nctx.drawImage(frame,0,0);
 const next=nctx.getImageData(0,0,n.width,n.height);
 try{before=scan(next);}catch(error){failure(error.message);return;}
 frame=n;pixels=next;photo.width=n.width;photo.height=n.height;
 isSample=false;history=[];$('samplepoints').hidden=true;
 restore([]);
 $('hint').textContent='Photo rotated. '+$('hint').textContent;
});
$('straighten').addEventListener('click',()=>{
 failure();
 try{
  const image=AngleMath.flatten(pixels.data,pixels.width,pixels.height,points);
  flat.width=image.width;flat.height=image.height;
  flat.getContext('2d').putImageData(new ImageData(image.data,image.width,image.height),0,0);
  const decoded=scan(image);
  if(decoded!==null){
   show({state:before===null?'QR rescued':'Straightened & read',tone:'success',message:'The straightened image decoded successfully. Check the destination before opening a link.',comparison:before===null?'Original scan: unreadable → Straightened scan: decoded.':'Both the original and the straightened image were readable.',decoded,flattened:true});
  }else if(before!==null){
   show({state:'Original decoded',tone:'success',message:'The straightened attempt didn’t read, but the original scan did. That result is shown below.',decoded:before,flattened:true});
  }else{
   show({state:'Couldn’t decode',tone:'warn',message:'Try marking the corners more precisely, or take a sharper photo with the whole QR visible.',comparison:'No code found before or after straightening.',flattened:true});
  }
  if(window.matchMedia('(max-width: 665px)').matches) $('out-title').scrollIntoView({block:'start'});
 }catch(e){failure(e.message||'Could not straighten the photo.');}
});
$('copy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(value);$('copyfeedback').textContent='Copied.';}
 catch{$('copyfeedback').textContent='Copy isn’t available in this browser. Select the result text to copy it.';}
});
