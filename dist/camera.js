(function(root,factory){
 const controller=factory;
 if(typeof module==='object'&&module.exports){module.exports=controller;return;}
 const $=id=>document.getElementById(id),video=$('camera-video'),panel=$('camera'),status=$('camera-status'),view=$('viewfinder'),capture=$('capture'),fallback=$('native-start');
 const lifecycle=controller(options=>navigator.mediaDevices.getUserMedia(options));
 let origin=null, request=0;
 function end(show=false,focus=false){
  ++request;lifecycle.stop();video.pause();video.srcObject=null;
  capture.disabled=true;view.hidden=true;fallback.hidden=true;panel.hidden=!show;
  if(focus&&origin&&!origin.closest('[hidden]'))origin.focus();
 }
 root.AngleStopCamera=end;
 function fail(message){
  end(true);status.textContent=message;fallback.hidden=false;capture.hidden=true;
 }
 async function open(event){
  end(true);origin=event.currentTarget;
  const ticket=++request;capture.hidden=false;fallback.hidden=false;status.textContent='Allow camera access to see a live preview.';
  panel.scrollIntoView({block:'nearest'});
  if(!navigator.mediaDevices?.getUserMedia){
   fail('Live preview isn’t available here. Try the device camera or choose an existing photo.');return;
  }
  try{
   const stream=await lifecycle.start();
   if(!stream||ticket!==request)return;
   video.srcObject=stream;fallback.hidden=true;view.hidden=false;status.textContent='Keep the full QR visible, including the outer corners.';
   const track=stream.getVideoTracks()[0];
   track?.addEventListener('ended',()=>{if(ticket===request)fail('The camera disconnected. Reopen it or choose a photo.');},{once:true});
   await video.play();
   if(ticket===request&&video.readyState>=2)capture.disabled=false;
  }catch(error){
   if(ticket!==request)return;
   const reason=error?.name;
   fail(reason==='NotAllowedError'||reason==='SecurityError'?'Camera access was blocked. Allow it in your browser settings, try the device camera, or choose a photo.':reason==='NotFoundError'?'No camera was found. Try the device camera or choose a photo.':'Couldn’t start the camera. Close any other app using it, or choose a photo.');
  }
 }
 video.addEventListener('canplay',()=>{if(video.srcObject&&!panel.hidden)capture.disabled=false;});
 $('camera-start').addEventListener('click',open);$('camera-again').addEventListener('click',open);
 document.querySelectorAll('[data-open-camera]').forEach(button=>button.addEventListener('click',open));
 $('camera-close').addEventListener('click',()=>end(false,true));
 fallback.addEventListener('click',()=>$('native-camera').click());
 $('native-camera').addEventListener('change',event=>{
  const file=event.target.files?.[0];event.target.value='';if(file){end();root.AngleLoadImage(file);}
 });
 capture.addEventListener('click',()=>{
  if(!video.srcObject||video.readyState<2||!video.videoWidth)return;
  capture.disabled=true;
  const ticket=request,canvas=document.createElement('canvas'),scale=Math.min(1,2200/Math.max(video.videoWidth,video.videoHeight));
  canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
  canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
  canvas.toBlob(blob=>{
   if(ticket!==request)return;
   if(!blob){status.textContent='Couldn’t capture this frame. Try again.';capture.disabled=false;return;}
   end();root.AngleLoadImage(blob);
  },'image/jpeg',.96);
 });
 addEventListener('pagehide',()=>end());
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!panel.hidden)end();});
})(globalThis,function createCamera(requestMedia){
 let generation=0,stream=null;
 const release=s=>s?.getTracks().forEach(track=>track.stop());
 function stop(){generation++;release(stream);stream=null;}
 async function start(){
  stop();const ticket=generation;
  const acquired=await requestMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
  if(ticket!==generation){release(acquired);return null;}
  stream=acquired;return stream;
 }
 return {start,stop};
});
