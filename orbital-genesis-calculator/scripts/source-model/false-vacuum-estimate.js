/* X clear-time estimate; no charged purchases, no boost, fixed maximum harvest.
   Policies affect pairing only. Default advances using analytical per-wall expectations;
   discrete purchase gates make this a mean-state estimate, not exact whole-route expectation. */
(function(root){
'use strict';
if(typeof require==='function'&&!root.OGFalseVacuumData)require('../features/false-vacuum-data.js');
const D=root.OGFalseVacuumData;
const policies=Object.freeze(['none','earlyPartial','earlyAll','lateAll']);
const intervals=[180,150,120,90],maxCrystals=D.crystalRewardAtLog10(330),maxAsh=D.ashReward(30);
function simulate({policy='none',seed=null}={}){
 if(!policies.includes(policy))throw new RangeError('Unknown X pairing policy');
 let valley=0,vacuum=0,spentVacuum=0,earnedVacuum=0,spentHeat=0,bubbles=0,elapsed=0,charges=D.base.initialCharges,progress=0,wallLevel=0,ripeningLevel=0,crystals=0,ash=0;
 const research=new Set(),pairs=new Set();
 const interval=()=>intervals[ripeningLevel],capacity=()=>D.base.slots+Number(research.has('reserve'));
 function advance(dt){
  elapsed+=dt;progress+=dt;
  while(progress>=interval()&&charges<capacity()){charges++;progress-=interval();}
  if(charges>=capacity())progress=0;
 }
 function buyAvailable(){
  let changed=true;
  while(changed){
   changed=false;
   const dig=D.digCosts[valley];
   if(dig&&bubbles>=dig.count&&vacuum>=dig.energy){vacuum-=dig.energy;spentVacuum+=dig.energy;spentHeat+=dig.heat;valley++;changed=true;}
   for(const r of D.research){
    if(research.has(r.id)||r.minimumValley>valley+1||vacuum<r.energy)continue;
    const oldInterval=interval();research.add(r.id);vacuum-=r.energy;spentVacuum+=r.energy;spentHeat+=r.heat;
    if(r.id.startsWith('wall'))wallLevel=Math.max(wallLevel,Number(r.id.at(-1)));
    if(r.id.startsWith('nucleation'))ripeningLevel=Math.max(ripeningLevel,Number(r.id.at(-1)));
    progress*=interval()/oldInterval;changed=true;
   }
  }
 }
 function missingPairs(){
  const missing=[];
  for(let i=0;i<=valley;i++)for(let j=0;j<i;j++)if(!pairs.has(i+','+j))missing.push([i,j]);
  return missing.sort((a,b)=>(3**b[0]+3**b[1])-(3**a[0]+3**a[1]));
 }
 function random(){seed=seed*16807%2147483647;return seed/2147483647;}
 function settle(types,stable=false){
  while(charges<types.length)advance(interval()-progress);
  charges-=types.length;
  // Before Wall Voice, IV is the safe automation. A true single reaches VIII.
  const spread=research.has('stability')?6:5;
  const distribution=stable?[[8,1]]:!research.has('voice')?[[4,1]]:seed===null?
   [[4,1/spread],[5,1/spread],[6,1/spread],[7,1/spread],[8,(spread-4)/spread]]:[[D.optimalStopLayer(random(),research.has('stability')),1]];
  const layer=distribution.reduce((sum,[depth,p])=>sum+depth*p,0);
  // E[1.2^L], not 1.2^E[L].
  const payoutFactor=distribution.reduce((sum,[depth,p])=>sum+1.2**(depth-8)*p,0);
  advance(layer*D.base.layerSeconds);
  bubbles+=types.length;crystals+=maxCrystals*types.length;ash+=maxAsh*types.length;
  const singleBase=D.fullDecayNewest({valley:0,wallLevel,rungGap:25,pairs:pairs.size})*payoutFactor;
  const payout=singleBase*types.reduce((sum,type)=>sum+3**type,0)*(types.length===2?1.25:1);vacuum+=payout;earnedVacuum+=payout;
  if(types.length===2)pairs.add(types.join(','));
  buyAvailable();
 }
 const fullCollection=policy==='earlyAll'||policy==='lateAll';
 while(valley<5||research.size<D.research.length||fullCollection&&missingPairs().length){
  const pairNow=research.has('collision')&&(policy==='earlyAll'||policy==='earlyPartial'&&valley<5||policy==='lateAll'&&valley===5);
  const options=pairNow?missingPairs():[];
  settle(options[0]||[valley]);
  if(bubbles>10000)throw new Error('X estimate failed to terminate');
 }
 settle([5],true);
 return {seconds:elapsed,vacuum,crystals,ash,pairs:pairs.size,spentVacuum,earnedVacuum,spentHeat,bubbles,research:research.size,valley,charges,ripeningProgress:progress};
}
function estimate(){
 return {method:'expected-value',rows:policies.map(policy=>({policy,...simulate({policy})}))};
}
// Independent stochastic cross-check; never used for the website starting balance.
function sampleCheck(samples=1024){
 if(!Number.isInteger(samples)||samples<1||samples>100000)throw new RangeError('Invalid sample count');
 return policies.map(policy=>{
  const runs=Array.from({length:samples},(_,i)=>simulate({policy,seed:((i+1)*982451653)%2147483646+1}));
  const mean=k=>runs.reduce((sum,r)=>sum+r[k],0)/samples;
  return {policy,seconds:mean('seconds'),vacuum:mean('vacuum')};
 });
}
root.OGFalseVacuumEstimate=Object.freeze({simulate,estimate,sampleCheck,policies});
if(typeof module!=='undefined'&&module.exports)module.exports=root.OGFalseVacuumEstimate;
})(globalThis);
