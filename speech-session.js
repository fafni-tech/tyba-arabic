// One browser speech attempt. Keep service/capture/endpoint/final phases separate.
// Interim alternatives are diagnostics only; the app compares the final top text.
(function(root){
 'use strict';
 const EVENTS=['onstart','onaudiostart','onspeechstart','onspeechend','onaudioend','onresult','onnomatch','onerror','onend'];
 const LIMITS=Object.freeze({connect:20000,input:15000,result:15000,endpoint:450,endGrace:250});
 function create(r,callbacks={},scheduler={}){
  const later=scheduler.setTimeout||setTimeout,cancel=scheduler.clearTimeout||clearTimeout;
  let phase='idle',timer=null,endpointTimer=null,done=false,detected=false,stopped=false,audioEnded=false,serviceEnded=false,partial='';
  const clear=()=>{cancel(timer);timer=null};
  const clearEndpoint=()=>{cancel(endpointTimer);endpointTimer=null};
  const detach=()=>EVENTS.forEach(k=>r[k]=null);
  const terminate=()=>{if(done)return false;done=true;clear();clearEndpoint();detach();return true};
  const arm=(delay,fn)=>{clear();timer=later(()=>{if(!done)fn()},delay)};
  const announce=value=>{if(phase===value)return;phase=value;callbacks.onPhase?.(value)};
  const error=(code,abort=false)=>{if(!terminate())return;if(abort&&!serviceEnded)try{r.abort()}catch{};callbacks.onError?.(code,{partial})};
  // A native stop may race its own endpoint. Never turn a legitimate pending
  // final transcript into an error simply because stop() is already obsolete.
  function requestStop(){
   clearEndpoint();if(stopped||audioEnded||serviceEnded)return false;stopped=true;
   try{r.stop()}catch{}return true;
  }
  const result=(text,alternatives)=>{if(!terminate())return;requestStop();callbacks.onResult?.(text,{alternatives})};
  function recognizing(){
   if(done||phase==='recognizing')return;
   arm(LIMITS.result,()=>error(partial?'unconfirmed-result':detected?'result-timeout':'no-speech',true));
   announce('recognizing');
  }
  function finishInput(){
   if(done||phase!=='listening')return false;
   recognizing();requestStop();return true;
  }
  function listening(){
   if(done||phase!=='connecting')return;
   arm(LIMITS.input,finishInput);announce('listening');
  }
  r.lang='ar-SA';r.continuous=false;r.interimResults=true;
  // Request a small N-best list. No lower-ranked alternative is awarded credit.
  try{r.maxAlternatives=3}catch{r.maxAlternatives=1}
  r.onstart=listening;r.onaudiostart=listening;
  r.onspeechstart=()=>{detected=true;listening()};
  r.onspeechend=()=>{
   if(done)return;detected=true;recognizing();
   // Safari/Chrome normally finalize themselves. Give them a short chance to
   // deliver a result or audioend; otherwise explicitly finish input so a
   // stalled native endpoint doesn't keep recording for the full timeout.
   if(!stopped&&!audioEnded&&!serviceEnded&&endpointTimer===null)endpointTimer=later(()=>{endpointTimer=null;if(!done)requestStop()},LIMITS.endpoint);
  };
  r.onaudioend=()=>{audioEnded=true;clearEndpoint();recognizing()};
  r.onresult=ev=>{
   if(done)return;
   const results=Array.from(ev.results||[]),top=results.map(v=>String(v?.[0]?.transcript||'').trim()),text=top.filter(Boolean).join(' ').trim();
   if(!text)return;detected=true;listening();
   if(results.some(v=>v.isFinal===false)){
    if(partial!==text){partial=text;callbacks.onInterim?.(text)}
    return; // Never grade interim text or a prematurely finalized prefix.
   }
   // Non-continuous one-shot recognition usually has one final segment. If a
   // browser returns multiple final segments, compare the entire top sequence.
   const alternatives=results.length===1?Array.from(results[0]).slice(0,3).map(a=>({text:String(a?.transcript||'').trim(),confidence:Number.isFinite(a?.confidence)?a.confidence:null})).filter(a=>a.text):[{text,confidence:null}];
   result(text,alternatives);
  };
  r.onnomatch=()=>error(partial?'unconfirmed-result':'nomatch',true);
  r.onerror=ev=>{const code=ev.error||'unavailable';error(partial&&['no-speech','aborted'].includes(code)&&stopped?'unconfirmed-result':code)};
  r.onend=()=>{
   if(done)return;serviceEnded=true;clearEndpoint();
   const code=phase==='connecting'?'connect-ended':partial?'unconfirmed-result':detected?'no-result':'no-speech';
   if(phase!=='connecting')recognizing();
   // A tiny grace handles late native final delivery, not a second attempt.
   arm(LIMITS.endGrace,()=>error(code));
  };
  const start=()=>{
   if(phase!=='idle'||done)return false;
   arm(LIMITS.connect,()=>error('connect-timeout',true));announce('connecting');
   if(!done)try{r.start()}catch{error('unavailable',true)}
   return !done;
  };
  const abort=()=>{if(terminate()&&!serviceEnded)try{r.abort()}catch{}};
  return Object.freeze({start,finishInput,abort,get phase(){return phase}});
 }
 const api={create,LIMITS};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TYBA_RECOGNITION=api;
})(typeof window!=='undefined'?window:globalThis);
