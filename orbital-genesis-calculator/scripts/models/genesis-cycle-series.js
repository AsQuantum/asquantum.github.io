/* Shared cross-genesis numerical reference; full late bonuses, fixed power. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){require('./genesis-cycle-round.js');require('./origin-repeat.js')}
const R=OGGenesisCycleEffects,S=OGGenesisCycleRound,M=OGMultiverseSelection;
const zero=M.empty(),Repeat=OGOriginRepeat;
function originBase(L=12){const r=OGRelicEffects.data().filter(x=>x[0]==='origin').reduce((a,x)=>a*x[2]**L,1),set=OGRelicEffects.sets().flat().filter(x=>x[0]==='origin'&&x[2]).reduce((a,x)=>a*x[2]**1.5,1);return 2*1.5*2*1.5*2*3*r*set*OGUniverseConstants.effect(7,true,true).main*2*1.25*1.5*2*3*2*3;}

function series(P,{end=80,initial=0,q=.84,massFloor=0,policy='none',distortion=zero,from=50,originRewardBase=0,originStart=undefined,originBalance=0,repeatLevels=[0,0],autoRepeat=false,autoElements=false,initialElements={},...options}={}){
 let C=originStart??options.C??1e11, balance=originBalance,repeat=repeatLevels.slice(),elements={...initialElements};
 if(autoRepeat){const b=Repeat.buyCheapest(balance,repeat);balance=b.balance;repeat=b.levels;}
 let m=initial,elapsed=0;const rows=[];
 for(let n=0;n<=end;n++){
  const D=n>=from?distortion:zero,c=S.config({...options,C,P,pulse:autoRepeat?repeat[0]:options.pulse,massFloor,novaPolicy:policy,dynamicStages:true,autoElements,elementLevels:autoElements?elements:undefined});
  const start=m,threshold=S.threshold(n,D,c,start);
  const a=S.simulate(n,D,start,c);
  elapsed+=a.time;
  const asymptote=(1-threshold.alpha)*threshold.e/threshold.beta;
  const base=originRewardBase==='formula'?originBase(c.L):originRewardBase;
  const reward=Math.floor(base*(1+.4*n)*(a.m>=90?1.5:1)*1.2**(autoRepeat?repeat[1]:0)*M.rewardMultipliers(D).origin);
  rows.push({n,C,balance,repeat:repeat.slice(),elementStart:autoElements?{...elements}:null,originReward:reward,D:D.slice(),start,actualStart:start*M.effects(D).initialMassLogMultiplier,end:a.m,time:a.time,elapsed,energy:a.peak,req:threshold.e,
   affine:threshold.m,leading:asymptote,relativeToLeading:a.m/asymptote,cap:a.cap,record:a.record,novas:a.novas,singularities:a.singularities,elementPurchases:a.elementPurchases,elementLevels:a.elementLevels,maxPurchasesPerTick:a.maxPurchasesPerTick,purchaseTicksOver2000:a.purchaseTicksOver2000,growth:a.totalGrowth,dmEarned:a.dmEarned,dm:a.dm,core:a.core,dust:a.dust,ledger:a.ledger,events:a.events});
  m=q*a.m;C+=reward;balance+=reward;
  if(autoRepeat){const b=Repeat.buyCheapest(balance,repeat);balance=b.balance;repeat=b.levels;}
  if(autoElements)elements=Object.fromEntries(Object.entries(a.elementLevels||{}).map(([k,l])=>[k,Math.floor(l/2)]));
 }
 return rows;
}
function theoretical(P,n,options={}){
 const c=S.config({...options,P});
 const h=S.threshold(n,zero,c);
 return {m:h.m,leading:(1-h.alpha)*h.e/h.beta,g:h.g,alpha:h.alpha,beta:h.beta};
}

function compare({P=100,n=70,distortion=zero,...options}={}){
 if(!Number.isFinite(P)||P<1||!Number.isInteger(n)||n<50||n>100||!M.valid(distortion))throw new RangeError('invalid research comparison');
 const cfg={...options,end:n,initial:0,originStart:0,autoRepeat:true,autoElements:true,originRewardBase:'formula',policy:'cycle',massFloor:0};
 const normal=series(P,cfg)[n],first=series(P,{...cfg,distortion,from:n})[n],same=series(P,{...cfg,distortion,from:50})[n];
 const timeStats=row=>{const a=row.events.filter(e=>e.type==='singularity');return {total:a.length,time:a.filter(e=>e.reason==='time').length,reward:a.filter(e=>e.reason==='reward').length,lastAge:a.at(-1)?.age??null,at2:a.filter(e=>Math.abs(e.age-2)<1e-8).length};};
 return {normal,first,same,firstRatio:first.time/normal.time,sameRatio:same.time/normal.time,stats:[normal,first,same].map(timeStats),sameHistory:n>50};
}
globalThis.OGGenesisCycleSeries=Object.freeze({series,theoretical,originBase,compare});
if(typeof module!=='undefined')module.exports=OGGenesisCycleSeries;
})();
