// Lightweight, one-shot decorative petal motion. Native Web Animations perform
// the exact approved sampled movements without a JS animation loop.
(function(root){
 'use strict';
 function keyframes(petal,width,height,baseWidth,baseHeight,spriteWidth,spriteHeight){
  const sx=width/baseWidth,sy=height/baseHeight,size=petal.size*Math.min(sx,sy);
  const divisor=Math.max(spriteWidth,spriteHeight);
  const w=size*spriteWidth/divisor,h=size*spriteHeight/divisor;
  return {w,h,frames:petal.frames.map(f=>({
   offset:f.t,
   transform:'translate3d('+(f.x*sx-w/2).toFixed(3)+'px,'+(f.y*sy-h/2).toFixed(3)+'px,0) rotate('+f.angle.toFixed(3)+'deg) scale('+((f.scaleX??f.scale??1).toFixed(4))+','+((f.scaleY??f.scale??1).toFixed(4))+')',
   opacity:f.opacity
  }))};
 }
 function prepare(meta){
  if(!meta||!meta.petals?.length||typeof Image!=='function')return Promise.resolve(new Map());
  const files=[...new Set(meta.petals.map(p=>p.sprite))];
  return Promise.all(files.map(name=>new Promise(resolve=>{
   const image=new Image();image.decoding='async';
   image.onload=()=>resolve([name,image]);image.onerror=()=>resolve([name,null]);image.src='assets/'+name;
  }))).then(entries=>new Map(entries.filter(([,img])=>img&&img.naturalWidth)));
 }
 function start(wrapper,meta,prepared,onDone=()=>{}){
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=true,layer=null,timer=null,loadTimer=null,animations=[];
  const removeMotionListener=()=>motion.removeEventListener?motion.removeEventListener('change',onMotion):motion.removeListener?.(onMotion);
  const cleanup=()=>{
   if(!active)return;active=false;clearTimeout(timer);clearTimeout(loadTimer);
   document.removeEventListener('visibilitychange',onVisibility);removeMotionListener();
   animations.forEach(a=>{try{a.cancel()}catch{}});animations=[];layer?.remove();layer=null;onDone();
  };
  const onVisibility=()=>{if(document.hidden)cleanup()};
  const onMotion=()=>{if(motion.matches)cleanup()};
  document.addEventListener('visibilitychange',onVisibility);
  if(motion.addEventListener)motion.addEventListener('change',onMotion);else motion.addListener?.(onMotion);
  if(motion.matches||document.hidden||!meta||!wrapper.isConnected){cleanup();return cleanup}
  // Sprites are small and preloaded during growth; a missing/slow sprite must
  // not delay the already-visible ornament or cause a later unexpected replay.
  loadTimer=setTimeout(cleanup,1000);
  Promise.resolve(prepared).then(images=>{
   if(!active)return;clearTimeout(loadTimer);
   if(document.hidden||motion.matches||!wrapper.isConnected||!(images instanceof Map)){cleanup();return}
   const width=wrapper.clientWidth,height=wrapper.clientHeight;
   if(!width||!height||!meta.width||!meta.height){cleanup();return}
   layer=document.createElement('div');layer.className='petal-layer';layer.setAttribute('aria-hidden','true');
   wrapper.append(layer);
   let end=0,count=0,finished=0;
   const delay=meta.petalStartDelay??180;
   for(const petal of meta.petals){
    const source=images.get(petal.sprite);if(!source)continue;
    const img=source.cloneNode();img.className='floral-petal';img.alt='';img.draggable=false;
    if(typeof img.animate!=='function')continue;
    const {w,h,frames}=keyframes(petal,width,height,meta.width,meta.height,source.naturalWidth,source.naturalHeight);
    img.style.width=w+'px';img.style.height=h+'px';layer.append(img);
    const startDelay=delay+petal.delay;
    try{
     const anim=img.animate(frames,{duration:petal.duration,delay:startDelay,iterations:1,fill:'both',easing:'linear'});
     animations.push(anim);count++;end=Math.max(end,startDelay+petal.duration);
     anim.onfinish=()=>{img.remove();if(++finished===count)cleanup()};
     // Cancellation may reject .finished; no unhandled rejection on tab switch.
     anim.finished?.catch(()=>{});
    }catch{img.remove()}
   }
   if(!count){cleanup();return}
   timer=setTimeout(cleanup,end+120);
  }).catch(cleanup);
  return cleanup;
 }
 const api={keyframes,prepare,start};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TYBA_PETAL_MOTION=api;
})(typeof window!=='undefined'?window:globalThis);
