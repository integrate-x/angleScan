'use strict';
(()=>{
 const stage=document.getElementById('cinema');
 const items=[...stage.querySelectorAll('.photo-stack,.flip,.camera-stack')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width: 690px)');
 const clamp=x=>Math.max(0,Math.min(1,x));
 let pending=0;
 function frame(){
  pending=0;
  const r=stage.getBoundingClientRect(),height=stage.firstElementChild.offsetHeight;
  const p=reduce.matches?0:clamp((-r.top-(mobile.matches?height*.12:0))/(mobile.matches?height*.73:Math.max(130,r.height-height)));
  const u=clamp((p-.14)/.85), ramp=u*u*(3-2*u);
  stage.style.setProperty('--art-opacity',(1-ramp).toFixed(3));
  stage.style.setProperty('--art-rise',(-ramp*76).toFixed(1)+'px');
  for(const item of items)item.inert=ramp>=.99&&!item.contains(document.activeElement);
 }
 function queue(){if(!pending)pending=requestAnimationFrame(frame);}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
 stage.addEventListener('focusout',queue);
 reduce.addEventListener?.('change',queue);mobile.addEventListener?.('change',queue);queue();
})();
