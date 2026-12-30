/* Local, device-only learning. The mixed deck and exact active task persist on this device. */
(function(root){
'use strict';
const KEY='tyba.learning.v1', schema=1;
const fresh=()=>({version:schema,letters:{},words:{},phrases:{},speech:{},spelled:{},passed:[],wordPassed:[],phrasePassed:[],wordGroupSize:3,wordHistory:[],startedLesson:false,sessions:{},days:[],latest:null});
function state(store){try{
 const d=JSON.parse(store.getItem(KEY)||'null');if(d?.version!==schema||!d.letters||!Array.isArray(d.passed)||!d.sessions||!Array.isArray(d.days))return fresh();
 const out={...fresh(),...d,words:d.words||{},phrases:d.phrases||{},speech:d.speech||{},spelled:d.spelled||{},wordPassed:Array.isArray(d.wordPassed)?d.wordPassed:[],phrasePassed:Array.isArray(d.phrasePassed)?d.phrasePassed:[],wordHistory:Array.isArray(d.wordHistory)?d.wordHistory:[]};
 out.startedLesson=Boolean(d.startedLesson||Object.keys(d.sessions).length||Object.keys(out.letters).length||Object.keys(out.words).length||Object.keys(out.phrases).length||out.wordHistory.length);
 if(d.wordGroupSize!==3){
  out.sessions={...out.sessions};out.wordHistory=[...out.wordHistory];let reset=false;
  const groups=Array.from({length:4},(_,i)=>Array.from({length:3},(_,j)=>'w'+String(i*3+j+1).padStart(2,'0')));
  for(const [key,item] of Object.entries(out.sessions)){if(item.mode!=='word')continue;
   const expected=groups[item.lesson];if(expected&&expected.length===item.ids.length&&expected.every((id,j)=>id===item.ids[j]))continue;
   if(item.stage==='result')out.wordHistory.push(item);else reset=true;delete out.sessions[key];
  }
  out.wordPassed=groups.flatMap((group,i)=>group.every(id=>learned(out,id))?[i]:[]);
  if(out.latest&&!out.sessions[out.latest])out.latest=null;
  out.wordGroupSize=3;if(reset)out.wordMigrationNotice=true;
 }
 // Existing completed lessons are untouched. Existing V4 questions keep their selected answer
 // or assembled tiles; only the still-unattempted tail becomes part of the new mixed deck.
 for(const item of Object.values(out.sessions))migrateDeck(item);
 return out;
}catch{return fresh()}}
function persist(store,s){try{store.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
function dateKey(t=new Date()){return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')}
function noteDay(s,t){const key=dateKey(t);if(!s.days.includes(key))s.days.push(key)}
function streak(s,t=new Date()){const dates=new Set(s.days),p=new Date(t.getFullYear(),t.getMonth(),t.getDate(),12);if(!dates.has(dateKey(p)))p.setDate(p.getDate()-1);let n=0;while(dates.has(dateKey(p))){n++;p.setDate(p.getDate()-1)}return n}
const stats=(s,id)=>id[0]==='w'?s.words:id[0]==='p'?s.phrases:s.letters;
function stat(s,id){return stats(s,id)[id]||{correct:0,mistakes:0,run:0,pending:false,dirs:[]}}
function record(s,id,ok,dir){const v=stat(s,id);stats(s,id)[id]=v;if(ok){v.correct++;v.run++;if(!v.dirs.includes(dir))v.dirs.push(dir);if(v.run>=3)v.pending=false}else{v.mistakes++;v.run=0;v.pending=true}noteDay(s)}
function learned(s,id){const x=stat(s,id);return id[0]==='p'?x.correct>0:!x.pending&&(x.dirs.length===2||x.mistakes>0&&x.run>=3)}
function unlocked(s,i){return i===0||s.passed.includes(i-1)}
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function mixed(a){const b=shuffle(a);if(b.length>1&&b.some(x=>x!==b[0])&&a.every((x,i)=>x===b[i])){const j=b.findIndex(x=>x!==b[0]);[b[0],b[j]]=[b[j],b[0]]}return b}
function session(s,ids,lesson,mode){
 const key=mode+':'+lesson;s.latest=key;s.startedLesson=true;return s.sessions[key]||=({key,ids:[...ids],lesson,mode,index:0,flipped:false,stage:mode==='review'?'quiz':'cards',base:[],seen:0,hits:0,extra:0,lastTarget:null,sinceExtra:0,current:null});
}
const taskKind=t=>t.kind;
function deckScore(deck,previous){let last=previous,run=last?1:0,score=0;for(const t of deck){
 if(last?.id===t.id)score+=35;
 if(last?.kind===t.kind){run++;score+=1+(run>2?15*(run-2):0);if(t.kind==='quiz'&&last.dir===t.dir)score+=2}else run=1;
 last=t;
}return score}
function balance(tasks,previous=null){
 if(!tasks.length)return [];let best=null,bestScore=Infinity;
 for(let round=0;round<32;round++){
  const pool=shuffle(tasks),order=[],totals={},used={};for(const t of tasks)totals[t.kind]=(totals[t.kind]||0)+1;
  let last=previous,run=last?1:0;
  while(pool.length){
   let candidates=pool.filter(t=>t.id!==last?.id);if(!candidates.length)candidates=pool;
   if(run>=2&&candidates.some(t=>t.kind!==last?.kind))candidates=candidates.filter(t=>t.kind!==last.kind);
   const pos=order.length+1;
   candidates=shuffle(candidates).sort((a,b)=>{
    const priority=t=>pos*totals[t.kind]/tasks.length-(used[t.kind]||0)-((t.kind===last?.kind&&t.kind!=='quiz')?.05:0)-((t.kind==='quiz'&&last?.kind==='quiz'&&t.dir===last.dir)?.10:0);
    return priority(b)-priority(a)
   });
   const chosen=candidates[0];order.push(chosen);pool.splice(pool.indexOf(chosen),1);used[chosen.kind]=(used[chosen.kind]||0)+1;
   run=chosen.kind===last?.kind?run+1:1;last=chosen;
  }
  const score=deckScore(order,previous);if(score<bestScore){best=order;bestScore=score;if(score===0)break}
 }
 return best;
}
function extrasFor(x){return [...(x.mode==='word'?x.ids.map(id=>({kind:'spell',id})):[]),...x.ids.map(id=>({kind:'speech',id}))]}
function initDeck(x,tasks){
 x.deck=balance(tasks);x.deckIndex=0;x.deckOffset=0;x.task=null;x.current=null;x.stage='deck';
 x.speechIds=[...x.ids];x.speechIndex=0;x.speechMatched=0;x.speechSkipped=0;x.speechCurrent=null;
 if(x.mode==='word'){x.wordBuildIds=[...x.ids];x.wordBuildSeen=0;x.wordBuildHits=0}
}
function startTest(x){x.base=[...x.ids.map(id=>({id,dir:0})),...x.ids.map(id=>({id,dir:1}))];initDeck(x,[...x.base.map(t=>({...t,kind:'quiz'})),...extrasFor(x)])}
function startPhraseTest(x){x.base=[...x.ids];initDeck(x,[...x.ids.map(id=>({kind:'build',id})),...extrasFor(x)])}
function migrateDeck(x){
 if(!x||x.deck||x.stage==='cards'||x.stage==='result'||x.mode==='review'||!['quiz','build'].includes(x.stage))return;
 const current=x.current,kind=x.stage==='build'?'build':'quiz';let pending=(x.base||[]).slice(x.seen||0).map(t=>kind==='quiz'?{...t,kind}:{id:t,kind});
 let active=null;if(current){active={kind,id:current.id,...(kind==='quiz'?{dir:current.dir,bonus:Boolean(current.bonus)}:{})};if(!active.bonus){const idx=pending.findIndex(t=>t.id===active.id&&(kind!=='quiz'||t.dir===active.dir));if(idx>=0)pending.splice(idx,1)}}
 const tail=balance([...pending,...extrasFor(x)],active);
 x.deck=active&&!active.bonus?[active,...tail]:tail;x.deckIndex=0;x.deckOffset=x.seen||0;x.task=active;x.stage=active?kind:'deck';
 x.speechIds=[...x.ids];x.speechIndex=0;x.speechMatched=0;x.speechSkipped=0;x.speechCurrent=null;
 if(x.mode==='word'){x.wordBuildIds=[...x.ids];x.wordBuildSeen=0;x.wordBuildHits=0}
}
function finalizeLesson(s,x){
 x.stage='result';x.passed=x.mode==='review'||(x.mode==='phrase'?x.hits>=x.ids.length:x.hits>=Math.ceil(x.base.length*.75));
 if(x.passed&&x.mode==='course'&&unlocked(s,x.lesson)&&!s.passed.includes(x.lesson))s.passed.push(x.lesson);
 if(x.passed&&x.mode==='word'&&!s.wordPassed.includes(x.lesson))s.wordPassed.push(x.lesson);
 if(x.passed&&x.mode==='phrase'&&!s.phrasePassed.includes(x.lesson))s.phrasePassed.push(x.lesson);
}
function pickBonus(s,x,pending){const distinct=pending.length>1?pending.filter(id=>id!==x.lastTarget):pending;return {kind:'quiz',id:shuffle(distinct).sort((a,b)=>stat(s,b).mistakes-stat(s,a).mistakes)[0],dir:x.extra%2,bonus:true}}
function prepareDeck(s,x){
 if(!x.deck||x.task)return x.task||null;
 const pending=x.mode==='phrase'?[]:x.ids.filter(id=>stat(s,id).pending);let task;
 if(pending.length&&(x.sinceExtra>=2||x.deckIndex>=x.deck.length))task=pickBonus(s,x,pending);
 else if(x.deckIndex<x.deck.length)task=x.deck[x.deckIndex];
 if(!task){finalizeLesson(s,x);return null}
 x.task={...task};x.stage=task.kind;return x.task;
}
function advanceDeck(s,x){
 const task=x.task;if(!task)return false;x.lastTarget=task.id;
 if(task.bonus){x.extra++;x.sinceExtra=0}else x.deckIndex++;
 x.task=null;x.current=null;x.speechCurrent=null;prepareDeck(s,x);return true;
}
function quizChoices(x,target,allIds){const others=shuffle(allIds.filter(i=>i!==target.id)),local=shuffle(x.ids.filter(i=>i!==target.id));const choices=shuffle([target.id,...[...new Set([...local,...others])].slice(0,3)]);return {...target,bonus:Boolean(target.bonus),choices,pick:null}}
function next(s,x,allIds){
 if(x.current)return x.current;
 if(x.deck){const t=prepareDeck(s,x);if(t?.kind!=='quiz')return null;return x.current=quizChoices(x,t,allIds)}
 // A dedicated difficult-letters review is remedial, not a new scored lesson.
 const pending=x.ids.filter(id=>stat(s,id).pending);if(!pending.length){finalizeLesson(s,x);return null}
 return x.current=quizChoices(x,pickBonus(s,x,pending),allIds);
}
function answer(s,x,id){const q=x.current;if(x.stage!=='quiz'||!q||q.pick!==null||!q.choices.includes(id))return null;q.pick=id;let ok=id===q.id;record(s,q.id,ok,q.dir);if(!q.bonus&&ok)x.hits++;return ok}
function advance(s,x,ids){if(x.stage!=='quiz'||!x.current||x.current.pick===null)return false;
 const q=x.current;if(!q.bonus){x.seen++;x.sinceExtra++}
 if(x.deck)return advanceDeck(s,x);
 x.lastTarget=q.id;x.extra++;x.sinceExtra=0;x.current=null;next(s,x,ids);return true;
}
function builderNext(s,x,items,kind,targetKey){
 if(x.current)return x.current;const task=prepareDeck(s,x);if(task?.kind!==kind)return null;
 return x.current={id:task.id,bank:mixed(items[task.id][targetKey]),picked:[],checked:null};
}
const phraseNext=(s,x,phrases)=>builderNext(s,x,phrases,'build','words');
const wordNext=(s,x,words)=>builderNext(s,x,words,'spell','letters');
function selectTile(x,index,kind){const q=x.current;if(x.stage!==kind||!q||q.checked===true||!Number.isInteger(index)||index<0||index>=q.bank.length||q.picked.includes(index))return false;q.picked.push(index);q.checked=null;return true}
function removeTile(x,index,kind){const q=x.current;if(x.stage!==kind||!q||q.checked===true||!Number.isInteger(index)||index<0||index>=q.picked.length)return false;q.picked.splice(index,1);q.checked=null;return true}
const phrasePick=(x,index)=>selectTile(x,index,'build'),phraseUnpick=(x,index)=>removeTile(x,index,'build'),wordPick=(x,index)=>selectTile(x,index,'spell'),wordUnpick=(x,index)=>removeTile(x,index,'spell');
function checkAssembly(s,x,items,kind,targetKey){const q=x.current;if(x.stage!==kind||!q||q.checked!==null)return null;const target=items[q.id][targetKey];if(q.picked.length!==target.length)return null;
 const ok=q.picked.every((i,j)=>q.bank[i]===target[j]);q.checked=ok;
 if(kind==='build'){const v=stat(s,q.id);stats(s,q.id)[q.id]=v;if(ok){v.correct++;x.hits++}else v.mistakes++}
 else{const v=s.spelled[q.id]||={correct:0,mistakes:0};if(ok){v.correct++;x.wordBuildHits++}else v.mistakes++}
 noteDay(s);return ok;
}
const checkPhrase=(s,x,phrases)=>checkAssembly(s,x,phrases,'build','words'),checkWord=(s,x,words)=>checkAssembly(s,x,words,'spell','letters');
function advancePhrase(s,x){if(x.stage!=='build'||x.current?.checked!==true)return false;x.seen++;return advanceDeck(s,x)}
function advanceWord(s,x){if(x.stage!=='spell'||x.current?.checked!==true)return false;x.wordBuildSeen++;return advanceDeck(s,x)}
function speechNext(s,x){if(x.speechCurrent)return x.speechCurrent;const t=prepareDeck(s,x);if(t?.kind!=='speech')return null;return x.speechCurrent={id:t.id,attempts:0,transcript:'',matched:false,skipped:false,fallback:false,error:null}}
function recordSpeech(s,x,text,ok,reason){const q=x.speechCurrent;if(x.stage!=='speech'||!q||q.matched||q.skipped||typeof text!=='string'||!text.trim())return false;
 q.attempts++;q.transcript=String(text).slice(0,180);q.matched=ok===true;q.reason=String(reason||'').slice(0,40);q.error=null;const v=s.speech[q.id]||={attempts:0,matches:0,skipped:0};v.attempts++;if(ok===true)v.matches++;noteDay(s);return true;
}
function speechFailure(x,error){const q=x.speechCurrent;if(x.stage!=='speech'||!q||q.matched||q.skipped)return false;q.error=String(error).slice(0,80);q.fallback=true;return true}
function speechFallback(x){const q=x.speechCurrent;if(x.stage!=='speech'||!q||q.matched||q.skipped)return false;q.fallback=true;return true}
function skipSpeech(s,x){const q=x.speechCurrent;if(x.stage!=='speech'||!q||q.matched||q.skipped||!q.fallback)return false;q.skipped=true;const v=s.speech[q.id]||={attempts:0,matches:0,skipped:0};v.skipped++;return true}
function advanceSpeech(s,x){const q=x.speechCurrent;if(x.stage!=='speech'||!q||!(q.matched||q.skipped))return false;if(q.matched)x.speechMatched++;else x.speechSkipped++;x.speechIndex++;return advanceDeck(s,x)}
const api={KEY,fresh,state,persist,dateKey,noteDay,streak,stat,record,learned,unlocked,shuffle,mixed,balance,session,startTest,startPhraseTest,prepareDeck,next,answer,advance,phraseNext,phrasePick,phraseUnpick,checkPhrase,advancePhrase,wordNext,wordPick,wordUnpick,checkWord,advanceWord,speechNext,recordSpeech,speechFailure,speechFallback,skipSpeech,advanceSpeech};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TybaModel=api
})(typeof window!=='undefined'?window:globalThis);
