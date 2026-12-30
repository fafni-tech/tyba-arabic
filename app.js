(()=>{'use strict';
const $=s=>document.querySelector(s),app=$('#app'),D=window.TYBA_DATA,M=window.TybaModel;
if(!D||D.letters?.length!==28){app.textContent='Учебные карточки не загрузились. Проверьте, что рядом с index.html есть файл content.js.';return}
const L=D.letters,W=D.words,P=D.phrases,ids=L.map(l=>l.id),wordIds=W.map(w=>w.id),phraseIds=P.map(p=>p.id);
const lm=Object.fromEntries(L.map(x=>[x.id,x])),wm=Object.fromEntries(W.map(x=>[x.id,x])),pm=Object.fromEntries(P.map(x=>[x.id,x]));
let store=null;try{store=localStorage}catch{} const s=M.state(store);
let view='home',section='course',x=null,single=null,bloomPlayed=false,bloomCleanup=null,petalCleanup=null,mobileFitCleanup=null,noticeTimer,tone=null,cardFlipped=false,flipId=0;
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar=(v,cls='')=>'<bdi dir="rtl" lang="ar" class="ar '+cls+'">'+e(v)+'</bdi>';
function save(){const ok=M.persist(store,s);if(!ok&&!save.warned){save.warned=true;toast('Хранилище недоступно. Результат останется только до закрытия страницы.')}} 
function toast(text){clearTimeout(noticeTimer);$('#notice').textContent=text;noticeTimer=setTimeout(()=>$('#notice').textContent='',4200)}
const iconMap={home:'M3 11.5 12 4l9 7.5 M5.5 10.3V21h5v-6h3v6h5V10.3',letters:'M12.6 3.5c-1.8 2.2 1.5 9-.3 16.5',words:'m3 8 9-4.5L21 8l-9 4.5L3 8z M3 12l9 4.5 9-4.5 M3 16l9 4.5 9-4.5',phrases:'M14 14c-1.3 1-3.5 1.5-6 1l-4 2 1-3a6 6 0 1 1 9 0z M16 10a5 5 0 0 1 3 8l.8 2-3.1-1.1a6 6 0 0 1-5-.7',progress:'M5 20v-6 M11.8 20V9 M18.5 20V4',speaker:'M4 9h4l5-4v14l-5-4H4z M16 8q4 4 0 8 M19 5q7 7 0 14',back:'m15 5-7 7 7 7',chev:'m9 5 7 7-7 7',lock:'M7 10V7a5 5 0 0 1 10 0v3 M5 10h14v11H5z',mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M6 12a6 6 0 0 0 12 0 M12 18v4 M9 22h6',check:'m4 12 5 5L20 6'};
const icon=(name)=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconMap[name]+'"/></svg>';
const btn=(label,act,cls='primary',val='',disabled=false)=>'<button type="button" class="'+cls+'" data-a="'+act+'" data-v="'+e(val)+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const play=(type,id)=>btn(icon('speaker')+'Послушать','audio','secondary outline-small',type+'/'+id);
const back=(act='exitLesson')=>btn(icon('back')+'<span class="sr">Назад</span>',act,'back');
const glyphs=(ls)=>'<span class="ar" dir="rtl" lang="ar">'+ls.map(l=>e(l.ar)).join('  ')+'</span>';
const itemKind=id=>id?.[0]==='w'?'word':id?.[0]==='p'?'phrase':'letter';
const lessonKind=()=>single?itemKind(single.id):x?.mode==='word'?'word':x?.mode==='phrase'?'phrase':'letter';
const kindRoute=kind=>kind==='word'?'words':kind==='phrase'?'phrases':'letters';
const lessonRoute=()=>x?.mode==='review'?'progress':kindRoute(lessonKind());
const quizIds=()=>x?.mode==='word'?wordIds:ids;
const itemMap=kind=>kind==='word'?wm:kind==='phrase'?pm:lm;
const navNames={home:'Главная',letters:'Буквы',words:'Слова',phrases:'Фразы',progress:'Прогресс'};
const nav=()=>{const active=view==='lesson'||view==='single'?kindRoute(lessonKind()):view;return '<nav class="nav" aria-label="Разделы">'+Object.entries(navNames).map(([n,t])=>'<button type="button" data-a="nav" data-v="'+n+'" '+(active===n?'class="active" aria-current="page"':'')+'>'+icon(n)+e(t)+'</button>').join('')+'</nav>'};
const title=(t,kicker)=>'<header class="page-title">'+(kicker?'<p class="eyebrow">'+e(kicker)+'</p>':'')+'<h1>'+e(t)+'</h1></header>';
const pct=(n,max)=>'<div class="progress" role="progressbar" aria-label="Выучено" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+n+'"><i style="width:'+Math.min(100,100*n/max)+'%"></i></div>';
const learnt=()=>ids.filter(id=>M.learned(s,id)).length;
const pool=(i)=>L.slice(i*4,i*4+4);
function home(){const n=learnt(),started=s.startedLesson||Object.keys(s.sessions).length>0;return '<main class="screen home"><div class="home-top"><img class="logo" src="assets/tyba-logo-cream.png" alt="Тыба · طيبة"><h1>Твой путь<br>к арабскому</h1></div><div class="home-bottom">'+btn(started?'Продолжить урок':'Начать первый урок','startHome')+'<p>'+n+' из 28 букв</p>'+pct(n,28)+'</div></main>'}
const desktopFlowerQuery=window.matchMedia('(min-width:800px)');
const floralConfig=desktop=>{
 const petals=window.TYBA_PETALS?.[desktop?'desktop':'mobile'];
 return {className:desktop?' desktop-florals':'',still:desktop?'assets/tyba-florals-desktop.webp':'assets/tyba-florals.webp',grow:desktop?'assets/tyba-florals-desktop-rooted.webp':'',duration:(petals?.growthMs??2833)+100,loadTimeout:desktop?6500:4500,petals};
};
function floral(){
 const desktop=desktopFlowerQuery.matches,cfg=floralConfig(desktop),opening=!bloomPlayed&&!reduced();
 bloomPlayed=true;
 if(desktop){
  const final=opening?'<img class="floral-final" src="'+cfg.still+'" alt="" decoding="async">':'';
  return '<div class="florals'+cfg.className+(opening?' opening':' still')+'"'+(opening?' data-desktop="1"':'')+' aria-hidden="true">'+final+'</div>';
 }
 const data=window.TYBA_MOBILE_V10;
 if(!data||!window.TYBA_MOBILE_LAYOUT)return '<div class="florals still" aria-hidden="true"></div>';
 const art=Object.entries(data.layers).map(([name,layer])=>'<div class="mobile-art-layer mobile-art-'+name+'" data-art="'+name+'"><img class="mobile-art-final" src="assets/'+layer.still+'" alt="" decoding="async" width="'+layer.size[0]+'" height="'+layer.size[1]+'"></div>').join('');
 return '<div class="florals mobile-production'+(opening?' opening':' still')+'" aria-hidden="true">'+art+'</div>';
}
function fitMobileFloral(){
 const el=$('.florals.mobile-production');if(!el)return;
 const data=window.TYBA_MOBILE_V10,heading=$('.home h1'),cta=$('.home-bottom [data-a="startHome"]');
 if(!data||!heading||!cta)return;
 let last='',observer=null;
 const layout=()=>{
  if(!el.isConnected)return;
  const width=el.clientWidth,height=el.clientHeight,origin=el.getBoundingClientRect(),h=heading.getBoundingClientRect(),b=cta.getBoundingClientRect();
  if(!width||!height)return;
  let textRight=h.left-origin.left;
  try{const range=document.createRange();range.selectNodeContents(heading);for(const r of range.getClientRects())textRight=Math.max(textRight,r.right-origin.left)}catch{}
  const bounds={width,height,headingTop:h.top-origin.top,headingBottom:h.bottom-origin.top,ctaTop:b.top-origin.top,textRight};
  const signature=Object.values(bounds).map(v=>v.toFixed(3)).join('/');
  if(signature===last)return;
  if(last&&petalCleanup){petalCleanup();petalCleanup=null}
  last=signature;
  const plan=window.TYBA_MOBILE_LAYOUT.plan(data,bounds);if(!plan)return;
  el._mobilePlan=plan;
  for(const [name,layer] of Object.entries(data.layers)){
   const node=el.querySelector('[data-art="'+name+'"]'),pose=plan[name];
   if(!node||!pose)continue;
   node.style.width=layer.size[0]+'px';node.style.height=layer.size[1]+'px';
   node.style.transform='matrix('+pose.matrix.map(v=>v.toFixed(6)).join(',')+')';node.style.opacity=pose.opacity;
  }
  el.classList.add('mobile-layout-ready');el.dataset.extOpacity=plan.extension.opacity.toFixed(3);
 };
 layout();
 if(typeof ResizeObserver==='function'){observer=new ResizeObserver(layout);observer.observe(el);observer.observe(heading);observer.observe(cta)}else window.addEventListener('resize',layout);
 mobileFitCleanup=()=>{observer?.disconnect();if(!observer)window.removeEventListener('resize',layout)};
}
function animateMobileFlowers(el){
 const data=window.TYBA_MOBILE_V10,controller=new AbortController(),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const layers=Object.entries(data.layers),finals=[...el.querySelectorAll('.mobile-art-final')],urls=[],grows=[];
 const prepared=window.TYBA_PETAL_MOTION?.prepare({petals:data.pets});
 let timer,petalTimer,alive=true,finalReady=false,finalFailed=false,finishing=false,petalsStarted=false,playing=false;
 const cleanup=()=>{
  if(!alive)return;alive=false;controller.abort();clearTimeout(timer);clearTimeout(petalTimer);document.removeEventListener('visibilitychange',onVisibility);
  if(motion.removeEventListener)motion.removeEventListener('change',onMotion);else motion.removeListener?.(onMotion);
  urls.forEach(url=>URL.revokeObjectURL(url));
 };
 const finishStatic=()=>{
  if(!alive||!el.isConnected||!finalReady)return;
  el.classList.remove('opening','playing','holding');el.classList.add('settled');
  grows.forEach(img=>img.style.visibility='hidden');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!alive)return;grows.forEach(img=>img.remove());cleanup();if(bloomCleanup===cleanup)bloomCleanup=null}));
 };
 const settle=()=>{
  if(!alive)return;finishing=true;clearTimeout(timer);
  if(finalReady){finishStatic();return}
  // Keep each native final frame until the separately decoded static layers
  // are ready, even on a slow device. No blank swap during the held frame.
  if(playing&&grows.every(img=>img.complete&&img.naturalWidth)){el.classList.add('holding');return}
  if(finalFailed){el.classList.remove('opening','playing','holding');el.classList.add('still');cleanup();if(bloomCleanup===cleanup)bloomCleanup=null}
 };
 const launchPetals=()=>{
  if(!alive||!el.isConnected||petalsStarted||document.hidden||motion.matches||!el._mobilePlan||!window.TYBA_PETAL_MOTION)return;
  petalsStarted=true;
  const meta=window.TYBA_MOBILE_LAYOUT.petals(data,el._mobilePlan);
  let cancel,done=false;
  cancel=window.TYBA_PETAL_MOTION.start(el,meta,prepared,()=>{done=true;if(petalCleanup===cancel)petalCleanup=null});
  if(!done)petalCleanup=cancel;
 };
 const onVisibility=()=>{if(document.hidden){clearTimeout(petalTimer);settle()}};
 const onMotion=()=>{if(motion.matches){clearTimeout(petalTimer);settle()}};
 bloomCleanup=cleanup;document.addEventListener('visibilitychange',onVisibility);
 if(motion.addEventListener)motion.addEventListener('change',onMotion);else motion.addListener?.(onMotion);
 const decode=img=>new Promise((resolve,reject)=>{
  const loaded=()=>{if(typeof img.decode==='function')img.decode().then(resolve).catch(()=>img.complete&&img.naturalWidth?requestAnimationFrame(resolve):reject(new Error('Mobile art decode failed')));else resolve()};
  if(img.complete&&img.naturalWidth)loaded();else if(img.complete)reject(new Error('Mobile art unavailable'));else{img.addEventListener('load',loaded,{once:true});img.addEventListener('error',reject,{once:true})}
 });
 Promise.all(finals.map(decode)).then(()=>{if(!alive)return;finalReady=true;if(finishing)finishStatic()}).catch(()=>{if(!alive)return;finalFailed=true;if(finishing)settle()});
 timer=setTimeout(settle,5500);
 const play=sources=>{
  if(!alive||!el.isConnected)return;
  if(document.hidden||motion.matches||finishing&&finalReady){settle();return}
  let loaded=0,failed=false;
  layers.forEach(([name,layer],i)=>{
   const img=new Image();img.alt='';img.className='floral-grow mobile-art-grow';img.width=layer.size[0];img.height=layer.size[1];
   img.addEventListener('error',()=>{failed=true;settle()},{once:true});
   img.addEventListener('load',()=>{
    if(!alive||!el.isConnected||failed||++loaded!==layers.length)return;
    if(document.hidden||motion.matches||finishing&&finalReady){settle();return}
    playing=true;el.classList.add('playing');clearTimeout(timer);
    petalTimer=setTimeout(launchPetals,data.petalStartMs);timer=setTimeout(settle,data.growthMs);
   },{once:true});el.querySelector('[data-art="'+name+'"]').append(img);grows.push(img);
  });
  // Fetch all layer bytes before giving images their src, for synchronized
  // native one-shot playback. Each includes the same 2967ms clock.
  grows.forEach((img,i)=>img.src=sources[i]);
 };
 const direct=layers.map(([,layer])=>'assets/'+layer.grow);
 if(location.protocol==='file:'){play(direct);return}
 Promise.all(direct.map(url=>fetch(url,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Mobile motion unavailable');return r.blob()}))).then(blobs=>{
  if(!alive)return;blobs.forEach(blob=>urls.push(URL.createObjectURL(blob)));play(urls);
 }).catch(()=>{if(alive)play(direct)});
}
function animateFlowers(){
 const el=$('.florals.opening');if(!el)return;
 if(el.classList.contains('mobile-production')){animateMobileFlowers(el);return}
 const finals=[...el.querySelectorAll('.floral-final')],cfg=floralConfig(el.dataset.desktop==='1'),controller=new AbortController(),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const prepared=window.TYBA_PETAL_MOTION?.prepare(cfg.petals);
 let timer,objectURL,alive=true,animated=[],finalReady=false,finalFailed=false,finishing=false,petalsStarted=false;
 const cleanup=()=>{
  alive=false;controller.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',onVisibility);
  if(motion.removeEventListener)motion.removeEventListener('change',onMotion);else motion.removeListener?.(onMotion);
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
 };
 const finishStatic=()=>{
  if(!alive||!el.isConnected||!finalReady)return;
  // All slices have decoded the identical final artwork before handover.
  el.classList.remove('opening','playing','holding');el.classList.add('settled');
  animated.forEach(img=>img.style.visibility='hidden');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!alive)return;animated.forEach(img=>img.remove());cleanup();if(bloomCleanup===cleanup)bloomCleanup=null}));
 };
 const launchPetals=()=>{
  if(petalsStarted||document.hidden||motion.matches||!cfg.petals||!window.TYBA_PETAL_MOTION)return;
  petalsStarted=true;
  if(petalCleanup)petalCleanup();
  // The mobile trajectories are in the original 410×878 coordinates. Use
  // exactly the same undistorted main branch box for their positions.
  const target=el.querySelector('.floral-main-zone')||el;
  let cancel,done=false;
  cancel=window.TYBA_PETAL_MOTION.start(target,cfg.petals,prepared,()=>{done=true;if(petalCleanup===cancel)petalCleanup=null});
  if(!done)petalCleanup=cancel;
 };
 const settle=(completedGrowth=false)=>{
  if(!alive)return;finishing=true;clearTimeout(timer);
  if(completedGrowth)launchPetals();
  if(finalReady){finishStatic();return}
  // Each visible native slice holds its own exact final frame if decoding is
  // slow, rather than leaving an empty border while static art loads.
  if(animated.length&&animated.every(img=>img.complete&&img.naturalWidth)){el.classList.add('holding');if(finalFailed)el.classList.remove('playing')}
  else if(finalFailed){el.classList.remove('opening','playing');el.classList.add('still');cleanup();if(bloomCleanup===cleanup)bloomCleanup=null}
 };
 const onVisibility=()=>{if(document.hidden)settle()};
 const onMotion=()=>{if(motion.matches)settle()};
 bloomCleanup=cleanup;document.addEventListener('visibilitychange',onVisibility);
 if(motion.addEventListener)motion.addEventListener('change',onMotion);else motion.addListener?.(onMotion);
 const decodeFinal=img=>new Promise((resolve,reject)=>{
  const loaded=()=>{if(typeof img.decode==='function')img.decode().then(resolve).catch(()=>img.complete&&img.naturalWidth?requestAnimationFrame(resolve):reject(new Error('Final ornament decode failed')));else resolve()};
  if(img.complete&&img.naturalWidth)loaded();
  else if(img.complete)reject(new Error('Final ornament unavailable'));
  else{img.addEventListener('load',loaded,{once:true});img.addEventListener('error',reject,{once:true})}
 });
 Promise.all(finals.map(decodeFinal)).then(()=>{if(!alive)return;finalReady=true;if(finishing)finishStatic()}).catch(()=>{if(!alive)return;finalFailed=true;if(finishing)settle()});
 timer=setTimeout(()=>settle(),cfg.loadTimeout);
 const play=(source)=>{
  if(!alive||!el.isConnected)return;
  if(document.hidden||motion.matches||finishing&&finalReady){settle();return}
  const targets=el.classList.contains('mobile-fit')?[...el.querySelectorAll('.floral-crop')]:[el];let loaded=0,failed=false;
  animated=targets.map(target=>{
   const img=new Image();img.alt='';img.className='floral-grow';
   img.addEventListener('error',()=>{failed=true;settle()},{once:true});
   img.addEventListener('load',()=>{
    if(!alive||!el.isConnected||failed||++loaded!==targets.length)return;
    if(document.hidden||motion.matches||finishing&&finalReady){settle();return}
    clearTimeout(timer);el.classList.add('playing');timer=setTimeout(()=>settle(true),cfg.duration)
   },{once:true});
   target.append(img);return img;
  });
  // Both native views share one downloaded animation and start together.
  animated.forEach(img=>img.src=source);
 };
 if(location.protocol==='file:'){play(cfg.grow);return}
 fetch(cfg.grow,{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error('Flower animation unavailable');return r.blob()}).then(blob=>{if(!alive)return;objectURL=URL.createObjectURL(blob);play(objectURL)}).catch(()=>{if(alive)play(cfg.grow)});
}
function letters(){
 const free=section==='free';
 let h='<main class="screen">'+title('Буквы','Алфавит · 28 букв')+'<div class="tabs">'+btn('Уроки','lettersTab','tab '+(!free?'sel':''),'course')+btn('Свободная практика','lettersTab','tab '+(free?'sel':''),'free')+'</div>';
 h+='<div class="centered"><p class="hint">'+(free?'Свободная практика · любой урок':'7 уроков по 4 буквы')+'</p></div><div class="rows">';
 h+=Array.from({length:7},(_,i)=>{const xs=s.sessions[section+':'+i],passed=s.passed.includes(i),locked=!free&&!M.unlocked(s,i),label=passed&&!free?'Пройден':xs&&xs.stage!=='result'?'Продолжить':null;return '<button type="button" class="row" data-a="lesson" data-v="'+i+'" '+(locked?'disabled':'')+'><span class="lesson-lines"><strong>Урок '+(i+1)+'</strong>'+glyphs(pool(i))+'</span><span class="right">'+(label?'<small>'+label+'</small>':'')+icon(locked?'lock':passed&&!free?'check':'chev')+'</span></button>'}).join('');
 return h+'</div><p class="hint">'+(free?'Ответы сохраняются. Свободная практика не открывает уроки учебного пути.':'Следующий урок откроется после теста. В свободной практике можно начать с любого урока.')+'</p></main>';
}
function tracker(i,total=4){return '<div class="tracker" aria-hidden="true">'+Array.from({length:total},(_,k)=>(k?'<i class="track-bar"></i>':'')+'<i class="track-dot '+(k<i?'done':k===i?'focus':'')+'"></i>').join('')+'</div>'}
function drawing(l){
 const outline=window.TYBA_GLYPHS?.[l.ar];if(!outline)return ar(l.ar,'no-svg');const g={...outline,...window.TYBA_OUTLINE_OVERRIDES?.[l.ar]};
 const [left,bottom,right,top]=g.box,pad=90,boxWidth=Math.max(890,right-left+2*pad),height=Math.max(660,top-bottom+2*pad),bx=(right+left-boxWidth)/2,by=-(top+bottom+height)/2,n='write'+(++flipId);
 const svgOpen='<svg class="drawing" role="img" aria-label="'+e(l.ar)+'" viewBox="'+[bx,by,boxWidth,height].join(' ')+'">';
 const strokes=window.TYBA_TRAJECTORIES?.[l.ar];if(strokes?.length){
  const mask=(part)=>'<mask id="'+n+part+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+(left-pad)+'" y="'+(bottom-pad)+'" width="'+(right-left+2*pad)+'" height="'+(top-bottom+2*pad)+'">'+strokes.map((o,i)=>o.part===part?'<path class="pen-stroke" data-index="'+i+'" data-fraction="'+(Number(o.fraction)||1)+'" d="'+e(o.d)+'" '+(o.clip?'clip-path="url(#'+n+'clip'+i+')"':'')+' stroke="white" stroke-width="'+Number(o.w)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>':'').join('')+'</mask>';
  const clips=strokes.map((o,i)=>o.clip?'<clipPath id="'+n+'clip'+i+'" clipPathUnits="userSpaceOnUse"><path d="'+e(o.clip)+'"/></clipPath>':'').join('');
  return svgOpen+'<defs>'+clips+mask('body')+(g.dots?mask('dots'):'')+'</defs><g transform="scale(1,-1)"><path class="pen-ink" mask="url(#'+n+'body)" d="'+g.body+'"/>'+(g.dots?'<path class="pen-ink" mask="url(#'+n+'dots)" d="'+g.dots+'"/>':'')+'</g></svg>';
 }
 const reveal=l.id==='a01'
 ?'<rect class="drawreveal" data-axis="height" data-from="0" data-to="'+(top-bottom+8)+'" x="'+bx+'" y="'+(-top-4)+'" width="'+boxWidth+'" height="'+(top-bottom+8)+'"/>'
 :'<rect class="drawreveal" data-axis="x" data-from="'+(right+6)+'" data-to="'+(left-6)+'" x="'+(left-6)+'" y="'+by+'" width="'+(boxWidth+10)+'" height="'+height+'"/>';
 return svgOpen+'<defs><clipPath id="c'+n+'">'+reveal+'</clipPath></defs><g clip-path="url(#c'+n+')"><path transform="scale(1,-1)" d="'+g.body+'"/></g><path class="drawdots" transform="scale(1,-1)" d="'+g.dots+'"/></svg>';
}
function animateDraw(){
 const svg=$('.drawing'),strokes=svg&&[...svg.querySelectorAll('.pen-stroke')].sort((a,b)=>+a.dataset.index-+b.dataset.index);
 if(strokes?.length){
  const complete=()=>svg.querySelectorAll('.pen-ink').forEach(o=>o.removeAttribute('mask'));
  if(reduced()||cardFlipped||!window.anime){complete();return}
  const fractions=strokes.map(p=>Math.max(.065,+p.dataset.fraction)),den=fractions.reduce((a,b)=>a+b,0),connected=svg.classList.contains('connected-drawing'),total=connected?Math.min(3900,1150+145*(strokes.length-1)):Math.min(1850,900+180*(strokes.length-1));
  const timeline=window.anime.timeline({autoplay:false,complete});
  strokes.forEach((p,i)=>{const len=Math.max(0.01,p.getTotalLength()),duration=Math.max(connected?70:100,total*fractions[i]/den);p.setAttribute('stroke-dasharray',len+' '+len);p.setAttribute('stroke-dashoffset',len);p.setAttribute('stroke-opacity',0);timeline.add({targets:p,strokeDashoffset:[len,0],strokeOpacity:{value:[0,1],duration:Math.min(45,duration*.3),easing:'linear'},duration,easing:'easeInOutSine'})});
  timeline.play();return
 }
 const r=$('.drawreveal'),dots=$('.drawdots');if(!r||reduced()||cardFlipped)return;const a=+r.dataset.from,b=+r.dataset.to,axis=r.dataset.axis;
 if(window.anime){r.setAttribute(axis,a);window.anime({targets:r,[axis]:[a,b],duration:850,easing:'easeInOutSine'});if(dots)window.anime({targets:dots,opacity:[0,1],delay:775,duration:260,easing:'easeOutSine'})}
}
function forms(l){return '<div class="forms">'+[['В начале',l.initial],['В середине',l.medial],['В конце',l.final]].map(([t,g])=>'<span class="formcell"><small>'+t+'</small>'+ar(g)+'</span>').join('')+'</div>'}
const studyIndex=()=>x.reviewing?x.reviewIndex:x.index;
const studyFlipped=()=>x.reviewing?x.reviewFlipped:x.flipped;
function currentItem(){return single||itemMap(lessonKind())[x.ids[studyIndex()]]}
function card(l,flipped){return '<div class="flipcard '+(flipped?'turned':'')+'"><button type="button" class="cardface front" data-a="flip" '+(flipped?'inert':'')+'>'+drawing(l)+'<span class="tap">Нажми, чтобы<br>перевернуть</span></button><div class="cardface backface" '+(!flipped?'inert':'')+'>'+ar(l.ar,'letter-large')+'<h2>'+e(l.name)+'</h2><p class="sound">'+e(l.sound)+'</p>'+play('letter',l.id)+forms(l)+(!l.joinsNext?'<p class="hint">Не соединяется со следующей буквой слева.</p>':'')+btn('На лицевую сторону','flip','textbtn')+'</div></div>'}
function connectedDrawing(item,kind){
 const g=window.TYBA_CONNECTED?.[item.id];if(!g?.parts?.length)return ar(item.ar,kind==='word'?'study-word':'study-phrase');
 const [l,b,r,t]=g.box,pad=55,n='joined'+(++flipId),width=r-l+pad*2,height=t-b+pad*2;
 let defs='',ink='',index=0;
 g.parts.forEach((part,i)=>{const id=n+'m'+i;let paths='';
  part.strokes.forEach((stroke,j)=>{const clipId=n+'c'+i+'-'+j;if(stroke.clip)defs+='<clipPath id="'+clipId+'" clipPathUnits="userSpaceOnUse"><path d="'+e(stroke.clip)+'"/></clipPath>';
   const fraction=(Number(part.weight)||1)*(Number(stroke.fraction)||1);
   paths+='<path class="pen-stroke" data-index="'+index+++'" data-fraction="'+fraction+'" d="'+e(stroke.d)+'" '+(stroke.clip?'clip-path="url(#'+clipId+')"':'')+' stroke="white" stroke-width="'+Number(stroke.w)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  });
  defs+='<mask id="'+id+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+(l-pad)+'" y="'+(b-pad)+'" width="'+width+'" height="'+height+'">'+paths+'</mask>';
  ink+='<path class="pen-ink" mask="url(#'+id+')" d="'+e(part.outline)+'"/>';
 });
 return '<svg class="drawing connected-drawing '+kind+'-drawing" role="img" lang="ar" aria-label="'+e(item.ar)+'" viewBox="'+[l-pad,-t-pad,width,height].join(' ')+'"><defs>'+defs+'</defs><g transform="scale(1,-1)">'+ink+'</g></svg>';
}
function vocabularyCard(item,kind,flipped){
 const isword=kind==='word',frontStyle=isword?'study-word':'study-phrase',backStyle=frontStyle+'-back';
 const parts=(isword?item.letters:item.words).map(id=>{const v=(isword?lm:wm)[id];return '<span class="study-part">'+ar(v.ar)+(isword?'':'<small>'+e(v.ru)+'</small>')+'</span>'}).join('');
 return '<div class="flipcard '+(flipped?'turned':'')+'"><button type="button" class="cardface front" data-a="flip" '+(flipped?'inert':'')+'>'+connectedDrawing(item,kind)+'<span class="tap">Нажми, чтобы<br>перевернуть</span></button><div class="cardface backface study-back" '+(!flipped?'inert':'')+'>'+ar(item.ar,backStyle)+'<h2>'+e(item.ru)+'</h2>'+play(kind,item.id)+'<p class="sound">'+(isword?'Из каких букв':'Из каких слов')+'</p><div class="study-parts" lang="ar" dir="rtl">'+parts+'</div>'+btn('На лицевую сторону','flip','textbtn')+'</div></div>';
}
function cardScreen(){
 const kind=lessonKind(),item=currentItem(),i=single?0:studyIndex(),total=single?1:x.ids.length;cardFlipped=single?cardFlipped:studyFlipped();
 const caption=x.reviewing?'Повторение · '+(i+1)+' из '+total:(kind==='word'?'Слова · ':kind==='phrase'?'Фразы · ':'')+'Урок '+(x.lesson+1)+' · '+(i+1)+' из '+total;
 const nextLabel=i===total-1?(x.reviewing?'К практике':'Начать практику'):'Вперёд '+icon('chev');
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>'+caption+'</span><span></span></div>'+tracker(i,total)+'<div class="card-space">'+(kind==='letter'?card(item,cardFlipped):vocabularyCard(item,kind,cardFlipped))+'</div><div class="actions study-actions"><div class="card-nav-actions">'+btn(icon('back')+' Назад','prevCard','secondary','',i===0)+btn(nextLabel,'nextCard','primary')+'</div>'+(x.reviewing?btn('Вернуться к практике','resumePractice','textbtn'):'')+'</div></main>';
}
function practiceStep(){return x.deck?((x.deckOffset||0)+x.deckIndex+1)+' из '+((x.deckOffset||0)+x.deck.length):'Повторение'}
function exerciseScreen(){return x.stage==='quiz'?quiz():x.stage==='spell'?wordBuilder():x.stage==='build'?phraseBuilder():x.stage==='speech'?speechScreen():result()}
function quiz(){
 const q=M.next(s,x,quizIds());if(!q||x.stage==='result')return exerciseScreen();save();
 const word=x.mode==='word',map=word?wm:lm,item=map[q.id],answered=q.pick!==null,ok=q.pick===q.id,label=v=>word?v.ru:v.name;
 const prompt=q.dir===0?(word?'Как переводится слово?':'Как называется буква?'):(word?'Найди слово «'+label(item)+'»':'Найди букву «'+label(item)+'»');
 
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>Практика · '+(q.bonus?'Повторение':practiceStep())+'</span><span></span></div><div class="quizbody"><p class="kicker">'+(x.mode==='review'?'Трудные буквы':q.bonus?(word?'Закрепляем сложное слово':'Закрепляем сложную букву'):'Урок '+(x.lesson+1))+'</p><h1>'+e(prompt)+'</h1>'+(q.dir===0?ar(item.ar,word?'word-question':'qglyph'):'')+'<div class="choices '+(q.dir?'glyphs':'')+(word?' word-choices':'')+'">'+q.choices.map(id=>btn(q.dir?ar(map[id].ar):e(label(map[id])),'answer','option '+(answered?(id===q.id?'ok':id===q.pick?'err':'answered'):''),id,answered)).join('')+'</div>'+(answered?'<div role="status" class="feedback '+(ok?'ok':'err')+'">'+(ok?'Верно!':e(label(item))+'. '+(word?'Слово вернётся на повторение.':'Буква вернётся на повторение.'))+'</div>':'')+'</div><div class="actions practice-actions">'+(x.mode!=='review'?btn('Повторить карточки','reviewLessonCards','textbtn'):'')+btn('Далее','nextQ','primary','',!answered)+'</div></main>';
}
function phraseBuilder(){
 const q=M.phraseNext(s,x,pm);if(!q||x.stage==='result')return exerciseScreen();save();const item=pm[q.id],correct=q.checked===true;
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>Практика · '+practiceStep()+'</span><span></span></div><div class="centerpage"><p class="kicker">Урок '+(x.lesson+1)+'</p><h1>Собери предложение</h1><p class="translation">'+e(item.ru)+'</p><p class="subtle">Выбери слова в нужном порядке, справа налево.</p><div class="spell" dir="rtl" aria-label="Собранное предложение">'+(q.picked.length?q.picked.map((i,j)=>btn(ar(wm[q.bank[i]].ar),'unpick','chip',j,correct)).join(''):'<span class="subtle" dir="ltr">Здесь появится фраза</span>')+'</div><div class="wordbank" dir="rtl">'+q.bank.map((id,i)=>btn(ar(wm[id].ar),'pick','tile',i,q.picked.includes(i)||correct)).join('')+'</div>'+(q.checked!==null?'<p role="status" class="feedback '+(correct?'ok':'err')+'">'+(correct?'Верно! '+ar(item.ar):'Пока не так. Нажми на выбранное слово, чтобы вернуть его и изменить порядок.')+'</p>':'')+play('phrase',item.id)+'</div><div class="actions practice-actions">'+btn('Повторить карточки','reviewLessonCards','textbtn')+(correct?btn('Далее','nextPhrase'):btn('Проверить','checkPhrase','primary','',q.picked.length!==item.words.length||q.checked===false))+'</div></main>';
}
function wordBuilder(){
 const q=M.wordNext(s,x,wm);if(!q)return exerciseScreen();save();
 const item=wm[q.id],correct=q.checked===true,selected=q.picked.map(i=>lm[q.bank[i]].ar).join('');
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>Практика · Сборка '+practiceStep()+'</span><span></span></div><div class="centerpage"><p class="kicker">Урок '+(x.lesson+1)+'</p><h1>Собери слово</h1>'+ar(item.ar,'word-question')+'<p class="subtle">Выбери отдельные буквы в правильном порядке, справа налево.</p><div class="spell word-spell" dir="rtl" aria-label="Собранное слово">'+(selected?ar(selected,'joined-word')+'<div class="selected-letters">'+q.picked.map((k,j)=>btn(ar(lm[q.bank[k]].ar),'unpickLetter','chip',j,correct)).join('')+'</div>':'<span class="subtle" dir="ltr">Здесь появится слово</span>')+'</div><div class="wordbank" dir="rtl">'+q.bank.map((id,k)=>btn(ar(lm[id].ar),'pickLetter','tile',k,q.picked.includes(k)||correct)).join('')+'</div>'+(q.checked!==null?'<p role="status" class="feedback '+(correct?'ok':'err')+'">'+(correct?'Верно! '+ar(item.ar):'Пока не так. Нажми на выбранную букву, чтобы вернуть её и изменить порядок.')+'</p>':'')+'</div><div class="actions practice-actions">'+btn('Повторить карточки','reviewLessonCards','textbtn')+(correct?btn('Далее','nextWordBuilt'):btn('Проверить','checkWord','primary','',q.picked.length!==item.letters.length||q.checked===false))+'</div></main>';
}
const speechAvailable=()=>window.isSecureContext&&typeof (window.SpeechRecognition||window.webkitSpeechRecognition)==='function';
const speechErrors={'insecure':'Для микрофона открой страницу по HTTPS или localhost.','unsupported':'В этом браузере нет распознавания арабской речи. Попробуй Safari на iPhone или Chrome на компьютере.','not-allowed':'Доступ к микрофону не разрешён. Разреши микрофон в настройках сайта у адресной строки.','service-not-allowed':'Служба распознавания не разрешена этим браузером.','audio-capture':'Микрофон недоступен. Проверь, какой микрофон выбран, и не занят ли он другим звонком.','language-not-supported':'Браузер не поддерживает выбранный язык распознавания.','network':'Не удалось связаться со службой распознавания браузера. Проверь интернет.','no-speech':'Речь не распознана. Проверь микрофон и попробуй ещё раз.','nomatch':'Служба услышала звук, но не распознала текст. Попробуй ещё раз.','no-result':'Речь обнаружена, но текст не получен. Попробуй ещё раз.','unconfirmed-result':'Служба получила предварительный текст, но не завершила распознавание. Попробуй ещё раз.','timeout':'Распознавание не ответило вовремя. Попробуй ещё раз.','connect-timeout':'Не удалось подключиться к распознаванию вовремя. Проверь доступ к микрофону, интернет и попробуй Safari на iPhone или Chrome на компьютере.','connect-ended':'Распознавание завершилось до начала записи. Проверь микрофон и попробуй ещё раз.','result-timeout':'Распознавание не ответило вовремя после речи. Проверь интернет и попробуй ещё раз.','aborted':'Распознавание отменено браузером. Попробуй ещё раз.','interrupted':'Распознавание остановлено. Попробуй ещё раз, не переключая окно.','unavailable':'Не удалось запустить распознавание.','matcher':'Проверка текста недоступна.'};
function speechScreen(){
 const q=M.speechNext(s,x);if(!q)return exerciseScreen();
 const kind=itemKind(q.id),item=itemMap(kind)[q.id],available=speechAvailable(),ready=q.matched||q.skipped;
 if(!available&&!q.fallback&&!ready)M.speechFailure(x,window.isSecureContext?'unsupported':'insecure');save();
 const titleText=kind==='letter'?'Назови букву':kind==='word'?'Произнеси слово':'Произнеси фразу';
 let feedback='';
 if(q.matched)feedback='<div class="feedback ok" role="status">Распознанный текст совпал: '+ar(q.transcript)+'.</div>';
 else if(q.skipped)feedback='<div class="feedback" role="status">Задание пропущено. Голосовая проверка не засчитана.</div>';
 else if(speechBusy)feedback='<div class="feedback" role="status">'+(speechPhase==='connecting'?'Подключаю микрофон… Дождись начала записи.':speechPhase==='recognizing'?'Распознаю…':'Говори по-арабски.')+'<div class="speech-interim"'+(speechInterim?'':' hidden')+'>Предварительно: '+ar(speechInterim)+'</div></div>'+(speechPhase==='listening'?btn('Закончить запись','speechFinishInput','textbtn'):'');
 else if(q.error)feedback='<div class="feedback err" role="status">'+e(speechErrors[q.error]||'Не удалось распознать речь. Попробуй ещё раз.')+(speechLastPartial?'<div class="speech-interim">Предварительно: '+ar(speechLastPartial)+'</div>':'')+'</div>';
 else if(q.attempts)feedback='<div class="feedback err" role="status">Распознано: '+ar(q.transcript)+'. '+(q.reason==='symbol-only'?'Распознался только символ. Назови букву целиком.':q.reason==='ambiguous'?'Служба не уверена в распознанном тексте. Повтори ещё раз.':'Это не совпало. Попробуй ещё раз.')+'</div>';
 const fallback=!ready?btn('Пропустить произношение','skipSpeech','textbtn speech-skip'):'';
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>Произношение · '+practiceStep()+'</span><span></span></div><div class="centerpage speech-practice"><p class="kicker">Практика вслух</p><h1>'+titleText+'</h1>'+ar(item.ar,kind==='letter'?'qglyph':'speech-target')+btn(icon(q.matched?'check':'mic')+' '+(q.matched?'Текст совпал':q.skipped?'Без проверки':speechBusy?(speechPhase==='connecting'?'Подключаю…':speechPhase==='recognizing'?'Распознаю…':'Слушаю…'):'Говорить'),'speechListen','primary speech-mic'+(q.matched?' confirmed':''),'',!available||ready||speechBusy)+feedback+fallback+'<p class="microcopy speech-privacy">Мы проверяем совпадение распознанного текста, а не точность произношения.</p><details class="microcopy speech-info"><summary>О микрофоне</summary><p>Служба распознавания браузера может обрабатывать голос.</p></details></div><div class="actions practice-actions">'+btn('Повторить карточки','reviewLessonCards','textbtn')+btn('Далее','nextSpeech','primary','',!ready)+'</div></main>';
}
function result(){
 const word=x.mode==='word',phrase=x.mode==='phrase',review=x.mode==='review';
 const stats=review?'Получилось дать три верных ответа подряд.':phrase?'Собрано предложений: '+x.hits+' из '+x.base.length+'.':'Верных ответов в основном тесте: '+x.hits+' из '+x.base.length+'.';
 const extras=(word&&x.wordBuildIds?'<p>Собрано слов: '+x.wordBuildHits+' из '+x.wordBuildIds.length+'.</p>':'')+(x.speechIds?'<p class="subtle">Совпадения распознанного текста: '+x.speechMatched+' из '+x.speechIds.length+'. Без проверки: '+x.speechSkipped+'.</p>':'');
 const note=review?'Результат сохранён.':!x.passed?'Для зачёта нужно не меньше '+Math.ceil(x.base.length*.75)+' верных ответов.':x.mode==='free'?'Результат сохранён в свободной практике.':x.mode==='course'&&x.lesson<6?'Следующий урок открыт.':word||phrase?'Результат сохранён. Можно выбрать любой другой урок.':'Результат сохранён.';
 return '<main class="screen lesson-screen"><div class="topline">'+back()+'<span>Практика</span><span></span></div><div class="centerpage"><p class="kicker">'+(review?'Повторение':'Урок '+(x.lesson+1))+'</p><h1>'+(review?'Буквы закреплены':x.passed?'Урок пройден':'Ещё немного практики')+'</h1><p>'+e(stats)+'</p>'+extras+'<p class="subtle">'+e(note)+'</p>'+btn(review?'К прогрессу':'К урокам','finish')+(!review?btn('Пройти ещё раз','retry','secondary'):'')+'</div></main>';
}
function shelf(kind){
 const word=kind==='word',items=word?W:P,group=word?3:2,lessons=items.length/group,passed=word?s.wordPassed:s.phrasePassed;
 let h='<main class="screen">'+title(word?'Слова':'Фразы',lessons+(word?' урока · '+items.length+' слов':' уроков · '+items.length+' фраз'))+'<p class="library-intro subtle">'+(word?'Выбери любой урок из трёх слов. Изучи карточки и пройди практику.':'Выбери любой урок из двух фраз. Изучи карточки и собери фразы из перемешанных слов.')+'</p><div class="rows language-lessons '+(word?'word-lessons':'phrase-lessons')+'">';
 h+=Array.from({length:lessons},(_,i)=>{const xs=s.sessions[kind+':'+i],done=passed.includes(i),label=xs&&xs.stage!=='result'?'Продолжить':done?'Пройден':'Начать';return '<button type="button" class="row language-lesson" data-a="'+(word?'wordLesson':'phraseLesson')+'" data-v="'+i+'"><span class="lesson-lines"><strong>Урок '+(i+1)+'</strong><span class="lesson-preview '+(word?'word-preview':'phrase-preview')+'" dir="rtl">'+items.slice(i*group,(i+1)*group).map(v=>ar(v.ar)).join('')+'</span></span><span class="right"><small>'+label+'</small>'+icon(done?'check':'chev')+'</span></button>'}).join('');
 return h+'</div><p class="hint">Все уроки доступны сразу. Прогресс засчитывается только после ответов в практике.</p></main>';
}
function progress(){
 const n=learnt(),nw=wordIds.filter(i=>M.learned(s,i)).length,np=phraseIds.filter(i=>M.learned(s,i)).length;
 const pending=ids.filter(i=>M.stat(s,i).pending).sort((a,b)=>M.stat(s,b).mistakes-M.stat(s,a).mistakes);
 const wPending=wordIds.filter(i=>M.stat(s,i).pending).sort((a,b)=>M.stat(s,b).mistakes-M.stat(s,a).mistakes);
 return '<main class="screen">'+title('Твой прогресс','Учебный дневник')+'<h2 class="sechead">Выучено '+n+' из 28 букв</h2>'+pct(n,28)+'<div class="statsrow"><div class="tile"><b>'+s.passed.length+' / 7</b><small>Уроки алфавита</small></div><div class="tile"><b>'+M.streak(s)+'</b><small>Дней подряд</small></div></div><h2 class="sechead">Трудные буквы</h2>'+(pending.length?'<div class="badges">'+pending.map(id=>'<span class="badge">'+ar(lm[id].ar)+' '+e(lm[id].name)+' · '+Math.min(3,M.stat(s,id).run)+'/3</span>').join('')+'</div><p class="hint">Каждая вернётся на повторение до трёх верных ответов подряд.</p>'+btn('Повторить трудные буквы','review'):'<p class="hint">Пока нет букв на повторение. Если ошибёшься в практике, буква появится здесь.</p>')+'<hr class="rule"><h2 class="sechead">Слова: '+nw+' из '+W.length+'</h2>'+pct(nw,W.length)+'<p class="hint">Уроки слов: '+s.wordPassed.length+' из '+W.length/3+'</p>'+(wPending.length?'<p class="subtle">На повторении:</p><div class="badges">'+wPending.map(id=>'<span class="badge">'+ar(wm[id].ar)+' · '+Math.min(3,M.stat(s,id).run)+'/3</span>').join('')+'</div>':'')+'<h2 class="sechead">Фразы: '+np+' из '+P.length+'</h2>'+pct(np,P.length)+'<p class="hint">Уроки фраз: '+s.phrasePassed.length+' из '+P.length/2+'</p><h2 class="sechead">Как считается результат</h2><p class="subtle">Буква или слово засчитываются после верных ответов в обе стороны; после ошибки нужны три верных ответа подряд. Фраза засчитывается, когда она собрана правильно. Просмотр карточек не меняет результат. Прогресс сохраняется в этом браузере.</p><details><summary>Источники учебных данных</summary>'+((D.sources||[]).map(v=>'<p class="smalllink"><a target="_blank" rel="noopener noreferrer" href="'+e(v.url)+'">'+e(v.title)+'</a> · '+e(v.note??'')+'</p>').join(''))+'</details><details><summary>Об озвучке</summary><p class="smalllink">Озвучка сгенерирована ИИ: tiny-voca-arabic v2.1, мужской голос am6 (oddadmix, Apache-2.0).</p><p class="smalllink"><a href="assets/audio/AUDIO-NOTICE.md" target="_blank" rel="noopener noreferrer">Сведения об озвучке</a> · <a href="assets/audio/LICENSE-model.txt" target="_blank" rel="noopener noreferrer">Лицензия модели</a></p></details><div class="reset-section">'+btn('Сбросить прогресс','resetAsk','secondary reset-trigger')+'</div><dialog id="resetDialog" class="reset-dialog"><h2>Сбросить прогресс?</h2><p>Все результаты букв, слов, фраз, уроков и дней подряд на этом устройстве будут удалены. Отменить это действие нельзя.</p><div class="actions">'+btn('Отмена','resetCancel','secondary')+btn('Сбросить прогресс','resetConfirm','primary danger')+'</div></dialog></main>';
}
function resetProgress(){stopMedia();const clean=M.fresh();for(const key of Object.keys(clean))s[key]=clean[key];delete s.wordMigrationNotice;section='course';single=null;x=null;cardFlipped=false;save();route('progress');toast('Прогресс сброшен.')}
function render(){if(mobileFitCleanup){mobileFitCleanup();mobileFitCleanup=null}if(petalCleanup){petalCleanup();petalCleanup=null}if(bloomCleanup){bloomCleanup();bloomCleanup=null}if(view==='lesson'&&x?.stage==='deck'&&!x.reviewing){M.prepareDeck(s,x);save()}const homeView=view==='home',p=view==='home'?home():view==='letters'?letters():view==='words'?shelf('word'):view==='phrases'?shelf('phrase'):view==='progress'?progress():view==='single'||x?.reviewing||x?.stage==='cards'?cardScreen():exerciseScreen();app.innerHTML='<div class="frame has-nav '+(homeView?'home-frame':'')+'">'+(homeView?floral():'')+p+nav()+'</div>';if(homeView){fitMobileFloral();animateFlowers()}if(view==='lesson'&&(x?.stage==='cards'||x?.reviewing)||view==='single')animateDraw()}
function route(v,scroll=true){stopMedia();view=v;render();if(scroll)window.scrollTo(0,0)}
function startLesson(i,mode){
 if(!Number.isInteger(i)||i<0||mode==='course'&&!M.unlocked(s,i))return;
 const group=mode==='word'?W.slice(i*3,i*3+3):mode==='phrase'?P.slice(i*2,i*2+2):pool(i);
 if(group.length!==(mode==='phrase'?2:mode==='word'?3:4))return;
 single=null;const old=s.sessions[mode+':'+i];if(old?.stage==='result')delete s.sessions[old.key];x=M.session(s,group.map(o=>o.id),i,mode);save();route('lesson')
}
// Release the media element itself, not just its playback, before requesting
// the microphone. In particular, lingering playback can compete for iOS audio.
function releaseTone(){const a=tone;if(!a)return;tone=null;try{a.pause();a.removeAttribute('src');a.load()}catch{}}
function loadAudio(v){releaseTone();
 const [kind,id]=v.split('/');const file='assets/audio/'+kind+'-'+id+'.mp3';
 if(!window.TYBA_AUDIO?.includes(file)){toast('Озвучка пока не добавлена.');return}
 const a=tone=new Audio(file);a.addEventListener('ended',()=>{if(tone===a)releaseTone()},{once:true});a.addEventListener('error',()=>{if(tone===a){releaseTone();toast('Не удалось открыть запись.')}},{once:true});a.play().catch(()=>{if(tone===a){releaseTone();toast('Не удалось воспроизвести запись.')}})}
let recog=null,speechBusy=false,speechPhase='',speechInterim='',speechLastPartial='';
function stopMedia(){speechBusy=false;speechPhase='';speechInterim='';speechLastPartial='';releaseTone();if(recog){recog.abort();recog=null}}
function speechListen(){
 if(view!=='lesson'||x?.stage!=='speech'||x.reviewing||!x.speechCurrent||x.speechCurrent.matched||x.speechCurrent.skipped||speechBusy)return;
 if(!speechAvailable()){M.speechFailure(x,window.isSecureContext?'unsupported':'insecure');save();render();return}
 stopMedia();const session=x,q=x.speechCurrent,R=window.SpeechRecognition||window.webkitSpeechRecognition;
 let r,attempt;
 try{r=new R()}catch{M.speechFailure(x,'unavailable');save();render();return}
 const live=()=>view==='lesson'&&x===session&&x.stage==='speech'&&x.speechCurrent===q&&!x.reviewing&&recog===attempt;
 const finish=()=>{if(recog===attempt)recog=null;speechBusy=false;speechPhase='';speechInterim=''};
 try{
  attempt=window.TYBA_RECOGNITION.create(r,{
   onPhase:phase=>{if(!live())return;speechBusy=true;speechPhase=phase;render()},
   onInterim:text=>{if(!live())return;speechInterim=String(text).slice(0,180);const el=$('.speech-interim');if(el){el.hidden=false;el.innerHTML='Предварительно: '+ar(speechInterim)}},
   onResult:(text,meta)=>{
    if(!live())return;finish();speechLastPartial='';
    try{const comparison=window.TYBA_SPEECH?.compareAlternatives(itemMap(itemKind(q.id))[q.id],text,meta?.alternatives);if(!comparison)M.speechFailure(x,'matcher');else if(comparison.status==='empty')M.speechFailure(x,'no-speech');else M.recordSpeech(s,x,text,comparison.matched===true,comparison.reason)}catch{M.speechFailure(x,'matcher')}
    save();render();
   },
   onError:(code,meta)=>{if(!live())return;speechLastPartial=String(meta?.partial||'').slice(0,180);finish();M.speechFailure(x,code);save();render()}
  });
  recog=attempt;q.error=null;speechBusy=true;save();attempt.start();
 }catch{recog?.abort();finish();M.speechFailure(x,'unavailable');save();render()}
}
// The explicit skip button is intended only for an active voice task.
// V10 model.js (which a browser may still have cached) requires the fallback
// flag before skipSpeech accepts; V11+ model.js permits the same action normally.
function skipPronunciation(){
 if(view!=='lesson'||x?.stage!=='speech'||x.reviewing)return;
 const q=x.speechCurrent;if(!q||q.matched||q.skipped)return;
 // Never skip a knowledge/deck task by mistake. Restore a missing task only
 // when the current persisted deck position proves this exact speech target.
 if(!x.task){const t=x.deck?.[x.deckIndex];if(t?.kind==='speech'&&t.id===q.id)x.task={...t}}
 if(x.task?.kind!=='speech'||x.task.id!==q.id){toast('Не удалось продолжить. Открой урок ещё раз.');return}
 stopMedia();M.speechFallback?.(x);
 if(!M.skipSpeech(s,x)||!M.advanceSpeech(s,x)){save();render();toast('Не удалось пропустить произношение. Обнови страницу.');return}
 save();render();window.scrollTo(0,0);
}
function flip(){const card=$('.flipcard');if(!card)return;cardFlipped=!cardFlipped;if(!single){if(x.reviewing)x.reviewFlipped=cardFlipped;else x.flipped=cardFlipped;save()}card.classList.toggle('turned',cardFlipped);card.querySelector('.front').inert=cardFlipped;card.querySelector('.backface').inert=!cardFlipped;
 setTimeout(()=>{if(!card.isConnected)return;const f=cardFlipped?card.querySelector('[data-a="audio"]'):card.querySelector('.front');f?.focus({preventScroll:true})},reduced()?0:620)}
app.addEventListener('click',ev=>{const b=ev.target.closest('button[data-a]');if(!b||b.disabled||b.closest('[inert]'))return;const k=b.dataset.a,v=b.dataset.v;
 switch(k){
 case 'nav':single=null;route(v);break;
 case 'startHome':{const latest=s.sessions[s.latest];if(latest&&latest.stage!=='result'){x=latest;single=null;route('lesson')}else if(latest?.mode==='word')route('words');else if(latest?.mode==='phrase')route('phrases');else{section='course';route('letters')}break}
 case 'lettersTab':if(v==='course'||v==='free'){section=v;route('letters')}break;
 case 'lesson':startLesson(+v,section==='free'?'free':'course');break;case 'wordLesson':startLesson(+v,'word');break;case 'phraseLesson':startLesson(+v,'phrase');break;
 case 'flip':flip();break;
 case 'exitLesson':{const target=lessonRoute();single=null;route(target);break}
 case 'prevCard':if((x?.stage==='cards'||x?.reviewing)&&studyIndex()>0){stopMedia();if(x.reviewing){x.reviewIndex--;x.reviewFlipped=false}else{x.index--;x.flipped=false}save();render();window.scrollTo(0,0)}break;
 case 'nextCard':if(x?.reviewing){stopMedia();if(x.reviewIndex<x.ids.length-1){x.reviewIndex++;x.reviewFlipped=false}else x.reviewing=false;save();render();window.scrollTo(0,0);break}if(x?.stage!=='cards')return;stopMedia();if(x.index<x.ids.length-1){x.index++;x.flipped=false}else{if(x.mode==='phrase')M.startPhraseTest(x);else M.startTest(x);M.prepareDeck(s,x)}save();render();window.scrollTo(0,0);break;
 case 'reviewLessonCards':if(['quiz','build','spell','speech'].includes(x?.stage)){stopMedia();x.reviewing=true;x.reviewIndex=0;x.reviewFlipped=false;save();render();window.scrollTo(0,0)}break;
 case 'resumePractice':if(x?.reviewing){stopMedia();x.reviewing=false;save();render();window.scrollTo(0,0)}break;
 case 'answer':M.answer(s,x,v);save();render();break;
 case 'nextQ':if(M.advance(s,x,quizIds())){save();render();window.scrollTo(0,0)}break;
 case 'finish':route(lessonRoute());break;
 case 'retry':{const {mode,lesson,key}=x;delete s.sessions[key];startLesson(lesson,mode);break}
 case 'audio':loadAudio(v);break;
 case 'resetAsk':{const dlg=$('#resetDialog');if(dlg?.showModal){dlg.showModal();dlg.querySelector('[data-a="resetCancel"]')?.focus()}else if(window.confirm('Сбросить все результаты обучения на этом устройстве? Это действие нельзя отменить.'))resetProgress();break}
 case 'resetCancel':$('#resetDialog')?.close();break;
 case 'resetConfirm':{const dlg=$('#resetDialog');if(dlg?.open){dlg.close();resetProgress()}break}
 case 'review':{const a=ids.filter(i=>M.stat(s,i).pending);if(!a.length)break;const key='review:-1';delete s.sessions[key];x=M.session(s,a,-1,'review');M.next(s,x,ids);single=null;save();route('lesson');break}
 case 'speechListen':speechListen();break;
 case 'speechFinishInput':recog?.finishInput();break;
 case 'skipSpeech':skipPronunciation();break;
 case 'nextSpeech':if(M.advanceSpeech(s,x)){stopMedia();save();render();window.scrollTo(0,0)}break;
 case 'pickLetter':if(M.wordPick(x,+v)){save();render()}break;
 case 'unpickLetter':if(M.wordUnpick(x,+v)){save();render()}break;
 case 'checkWord':if(M.checkWord(s,x,wm)!==null){save();render()}break;
 case 'nextWordBuilt':if(M.advanceWord(s,x,wm)){save();render();window.scrollTo(0,0)}break;
 case 'pick':if(M.phrasePick(x,+v)){save();render()}break;
 case 'unpick':if(M.phraseUnpick(x,+v)){save();render()}break;
 case 'checkPhrase':if(M.checkPhrase(s,x,pm)!==null){save();render()}break;
 case 'nextPhrase':if(M.advancePhrase(s,x,pm)){save();render();window.scrollTo(0,0)}break;
 }});
window.addEventListener('pagehide',stopMedia);document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='lesson'&&x?.stage==='speech'&&speechBusy){stopMedia();M.speechFailure(x,'interrupted');save();render()}});
if(desktopFlowerQuery.addEventListener)desktopFlowerQuery.addEventListener('change',()=>{if(view==='home')render()});else desktopFlowerQuery.addListener(()=>{if(view==='home')render()});
render();if(s.wordMigrationNotice){delete s.wordMigrationNotice;save();toast('Уроки слов теперь по три. Выученные слова сохранены; начатый урок откроется с первой карточки.')}else if(!store)toast('Прогресс в этом браузере не сохранится.');
})();
