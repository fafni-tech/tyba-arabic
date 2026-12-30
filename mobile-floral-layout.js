// Geometry and six petal trajectories from the accepted mobile video mockup.
// All art is transformed with a uniform scale (never stretched). Layout is
// framed by the actual heading and CTA, so short embedded views stay readable.
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const interp=(x,stops)=>{
  if(x<=stops[0][0])return stops[0][1];
  for(let i=1;i<stops.length;i++)if(x<=stops[i][0]){const [a,v]=stops[i-1],[b,w]=stops[i];return v+(w-v)*(x-a)/(b-a)}
  return stops.at(-1)[1];
 };
 function plan(data,b){
  if(!data||!b||b.width<=0||b.height<=0)return null;
  const W=b.width,H=b.height,u=W/390,effectiveH=H/u,L=data.layout,angle=interp(effectiveH,L.angleStops);
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180),ry=L.root[1];
  const xp=L.alphaHull.map(([x,y])=>x*c-(y-ry)*s),yp=L.alphaHull.map(([x,y])=>x*s+(y-ry)*c);
  const mnx=Math.min(0,...xp)-1,mxx=Math.max(...xp)+2,mny=Math.min(...yp)-2,mxy=Math.max(0,...yp)+1;
  const baseline=b.ctaTop-16*u,start=b.headingBottom+10*u,spanW=mxx-mnx,spanH=mxy-mny;
  const q=Math.max(.01,Math.min(W/spanW,Math.max(1,baseline-start)/spanH));
  const mainW=Math.max(1,Math.round(spanW*q)),mainH=Math.max(1,Math.round(spanH*q)),mainTop=Math.round(baseline-mainH);
  const map=(x,y)=>[q*(x*c-(y-ry)*s-mnx),mainTop+q*(x*s+(y-ry)*c-mny)];
  const [mx,my]=map(...L.mainOffset);
  const main={matrix:[q*c,q*s,-q*s,q*c,mx,my],opacity:1};
  const z=Math.min(W/410,Math.max(.36*u,Math.min(mainTop-12*u,b.headingTop+10*u)/192),.95*u);
  const top={matrix:[z,0,0,z,W-410*z+L.topOffset[0]*z,L.topOffset[1]*z],opacity:1};
  const right=Math.max(...L.alphaHull.map(([x,y])=>map(x,y)[0])),gap=W-right;
  const [ax,ay]=map(...L.extAnchorSource),[rx,ey]=L.extAnchorRef;
  // Extension is present only when the approved compact branch has a genuine
  // right-side gap. Smoothly shrink/fade it as the normal art reaches its
  // natural width. Do not scale any of the original leaves to fill the gap.
  let f=Math.max(0,Math.min(u,(W-2*u-ax)/108,(ay-199*z-8*u)/121));
  if(ax<(b.textRight??b.width*.65)+5*u)f=Math.min(f,Math.max(0,(ay-b.headingBottom-5*u)/121));
  const opacity=smooth((gap-L.extGapMin*u)/((L.extGapFullOpacity-L.extGapMin)*u))*(f>0?1:0);
  const extension={matrix:[f,0,0,f,ax+(L.extOffset[0]-rx)*f,ay+(L.extOffset[1]-ey)*f],opacity};
  return {width:W,height:H,u,effectiveH,angle,q,c,s,map,baseline,start,mainTop,mainW,mainH,gap,main,top,extension,anchor:[ax,ay],extensionScale:f};
 }
 function petals(data,p){
  if(!p)return null;
  const {width:W,height:H,u,effectiveH,baseline}=p;
  const sizeFactor=interp(effectiveH,[[561,.88],[649,1],[844,1.05]]);
  const driftX=interp(effectiveH,[[561,.9],[649,1],[844,1]]);
  const driftY=interp(effectiveH,[[561,1],[649,1],[844,1.12]]);
  const ps=data.pets.map((spec,i)=>{
   const [x,y]=p.map(spec.x,spec.y),size=spec.size*u*sizeFactor;
   let dx=spec.side*(43+7*(i%3))*u*driftX;
   dx=clamp(x+dx,12*u+size,W-12*u-size)-x;
   const safe=baseline-12*u-y-size;
   const dy=Math.max(0,Math.min(baseline-y-size-1,Math.max(16*u,Math.min((70+10*(i%3))*u*driftY,safe))));
   const frames=Array.from({length:25},(_,j)=>{
    const t=j/24,phase=spec.phase,scale=.89+.11*Math.sin(Math.PI*t);
    return {t,x:x+dx*(.78*t+.22*t*t)+5.5*u*Math.sin(2.7*Math.PI*t+phase)*Math.sin(Math.PI*t),
     y:y+dy*(.27*t+.73*t**1.52),angle:-(35*Math.sin(2*Math.PI*t+phase)+95*t),scale,
     scaleX:scale*(.72+.28*Math.abs(Math.cos(2.1*Math.PI*t+phase))),scaleY:scale,
     opacity:.94*smooth(t/.115)*smooth((1-t)/.28)};
   });
   return {sprite:spec.sprite,size,delay:spec.delay,duration:spec.duration,frames};
  });
  return {width:W,height:H,growthMs:data.growthMs,petalStartDelay:0,petals:ps};
 }
 const api={plan,petals};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TYBA_MOBILE_LAYOUT=api;
})(typeof window!=='undefined'?window:globalThis);
