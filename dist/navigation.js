'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 function demo(){
  $('workbench').scrollIntoView({block:'start'});
  $('sample').click();
 }
 $('nav-demo').addEventListener('click',demo);
 $('hero-demo').addEventListener('click',demo);
 $('dock-demo').addEventListener('click',demo);
 $('dock-photo').addEventListener('click',()=>$('file').click());
 new MutationObserver(()=>document.body.classList.toggle('modal-camera-open',!$('camera').hidden)).observe($('camera'),{attributes:true,attributeFilter:['hidden']});
 $('hero-photo').addEventListener('click',()=>$('file').click());
 $('file').addEventListener('change',()=>{
  $('workbench').scrollIntoView({block:'start'});
 },true);
})();
