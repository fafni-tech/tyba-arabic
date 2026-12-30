// Browser Web Speech lifecycle. Timers are phase-specific, never interpreted as
// proof of pronunciation. The final transcript is still checked by TYBA_SPEECH.
(function(root){
 'use strict';
 const EVENTS=['onstart','onaudiostart','onspeechstart','onspeechend','onaudioend','onresult','onnomatch','onerror','onend'];
 function create(r,callbacks={},scheduler={}){
  const later=scheduler.setTimeout||setTimeout,cancel=scheduler.clearTimeout||clearTimeout;
  let phase='idle',timer=null,done=false,detected=false;
  const clear=()=>{cancel(timer);timer=null};
  const detach=()=>EVENTS.forEach(k=>r[k]=null);
  const terminate=()=>{if(done)return false;done=true;clear();detach();return true};
  const arm=(delay,fn)=>{clear();timer=later(()=>{if(!done)fn()},delay)};
  const announce=value=>{phase=value;callbacks.onPhase?.(value)};
  const error=(code,abort=false)=>{if(!terminate())return;if(abort)try{r.abort()}catch{};callbacks.onError?.(code)};
  const result=text=>{if(!terminate())return;callbacks.onResult?.(text);try{r.stop()}catch{}};
  function recognizing(){
   if(done||phase==='recognizing')return;
   arm(15000,()=>error(detected?'result-timeout':'no-speech',true));
   announce('recognizing');
  }
  function finishInput(){
   if(done||phase!=='listening')return false;
   recognizing();
   try{r.stop()}catch{error('unavailable',true)}
   return true;
  }
  function listening(){
   if(done||phase!=='connecting')return;
   // The microphone or engine has actually started, not just accepted start().
   arm(20000,finishInput);
   announce('listening');
  }
  r.lang='ar-SA';r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
  r.onstart=listening;r.onaudiostart=listening;
  r.onspeechstart=()=>{detected=true;listening()};
  r.onspeechend=()=>{detected=true;recognizing()};
  r.onaudioend=recognizing;
  r.onresult=ev=>{
   if(done)return;
   const text=Array.from(ev.results||[]).filter(v=>v.isFinal!==false).map(v=>v[0]?.transcript||'').join(' ').trim();
   if(text)result(text);
  };
  r.onnomatch=()=>error('nomatch',true);
  r.onerror=ev=>error(ev.error||'unavailable');
  r.onend=()=>error(phase==='connecting'?'connect-ended':detected?'no-result':'no-speech');
  const start=()=>{
   if(phase!=='idle'||done)return false;
   arm(20000,()=>error('connect-timeout',true));
   announce('connecting');
   if(!done)try{r.start()}catch{error('unavailable',true)}
   return !done;
  };
  const abort=()=>{if(terminate())try{r.abort()}catch{}};
  return Object.freeze({start,finishInput,abort,get phase(){return phase}});
 }
 const api={create};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TYBA_RECOGNITION=api;
})(typeof window!=='undefined'?window:globalThis);
