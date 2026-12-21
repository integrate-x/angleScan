'use strict';
(()=>{
 const stage=document.getElementById('cinema'),film=document.getElementById('film'),slider=document.getElementById('timeline'),play=document.getElementById('filmplay'),step=document.getElementById('filmstep');
 const toggle=document.getElementById('preview-toggle');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,lastScroll=scrollY,manual=false,playing=false;
 const clamp=n=>Math.max(0,Math.min(1,n));
 function paint(p){
  slider.value=Math.round(p*1000);
  toggle.setAttribute("aria-pressed",String(p>=.69));
  step.textContent=p<.28?'01 / ANGLED INPUT':p<.69?'02 / PERSPECTIVE CORRECTION':'03 / STRAIGHTENED QR';
  slider.setAttribute('aria-valuetext',step.textContent.slice(5)+' '+Math.round(p*100)+'%');
 }
 function seek(p){
  if(!Number.isFinite(film.duration))return;
  p=clamp(p);paint(p);
  const t=Math.min(film.duration-.04,p*film.duration);
  if(Math.abs(film.currentTime-t)>.014)film.currentTime=t;
 }
 function update(){
  frame=0;
  if(reduce.matches||manual||playing)return;
  const r=stage.getBoundingClientRect(),h=stage.firstElementChild.offsetHeight;
  const span=Math.max(140,r.height-h);
  seek(clamp(-r.top/span));
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update);}
 addEventListener('scroll',()=>{
  if(Math.abs(lastScroll-scrollY)>3){manual=false;lastScroll=scrollY;}
  queue();
 },{passive:true});
 addEventListener('resize',queue,{passive:true});
 reduce.addEventListener?.('change',queue);
 film.addEventListener('loadedmetadata',()=>{play.disabled=false;toggle.disabled=false;queue();});
 film.addEventListener('timeupdate',()=>{if(playing)paint(film.currentTime/film.duration);});
 film.addEventListener('ended',()=>{playing=false;manual=true;play.textContent='Replay';paint(1);});
 slider.addEventListener('input',()=>{
  manual=true;playing=false;film.pause();play.textContent='Play';seek(Number(slider.value)/1000);
 });
 toggle.addEventListener('click',()=>{
  const next=toggle.getAttribute('aria-pressed')==='true'?0:1;
  playing=false;manual=true;film.pause();play.textContent='Play';seek(next);
 });
 play.addEventListener('click',async()=>{
  if(playing){playing=false;manual=true;film.pause();play.textContent='Play';return;}
  if(film.currentTime>film.duration-.12)film.currentTime=0;
  manual=true;playing=true;
  try{await film.play();if(playing)play.textContent='Pause';}
  catch{playing=false;play.textContent='Play';}
 });
 if(film.readyState>=1){play.disabled=false;toggle.disabled=false;queue();}
})();
