/* IV pure rules: logarithmic resources, effects, automation and shared clock advancement. */
globalThis.OGInstallBlackHole=function(){
const root=globalThis;
'use strict';
if(!root.OGProgression&&typeof require==='function')require('./progression.js');
if(!root.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
if(!root.OGBlackHoleData&&typeof require==='function')require('./blackhole-data.js');
const data=root.OGBlackHoleData;
const MASS_GROWTH_NATURAL=0.00021, MASS_GROWTH_LOG10=MASS_GROWTH_NATURAL/Math.LN10, MASS_TICK_SECONDS=root.OGProgression?.TICK_SECONDS??0.05;
const milestones=[1,2,3,20,30,50,65,90], spinStages=[25,50,65,75,90];
 // Original UI: unlocks after reaching the first singularity.
 const singularityAutoUnlocked=s=>!!(s?.born||s?.originAutoSingularity);
 // Accretion automation permission follows the current universe's highest mass.
 // The local singularity is a physical-phase activation boundary, not a purchase gate.
 const voidAutomationUnlocked=(s,gate=0)=>!!s?.born&&root.OGWide.cmp(highestMass(s),gate)>=0;
const defaults=()=>({mass:0,peak:0,energy:0,dm:'0',earned:'0',cores:'0',swallowed:0,feeds:0,singularities:0,levels:[0,0,0],research1:[],research2:[],trials:[],trial:-1,active:false,remaining:90,radiation:0,tau:1,k:MASS_GROWTH_LOG10,massBonus:1,extraPower:0,extraSpin:1,activeBonus:0,halfLife:120,reward:'0'});
function log(v){if(root.OGWide.layered(v))return root.OGWide.log(v);let s=String(v).trim(),m=s.match(/^(?:(\d+(?:\.\d*)?|\.\d+))?(?:e([+-]?\d+(?:\.\d+)?))?$/i);if(!m||(!m[1]&&!m[2]))return NaN;if(m[1]&&Number(m[1])===0)return -Infinity;return Math.log10(m[1]?Number(m[1]):1)+Number(m[2]||0)}
function fmt(x){if(x===-Infinity)return '0';if(!Number.isFinite(x))return '—';if(x>=1e7)return 'e'+x.toExponential(2).replace('e+','e');if(x<5&&x>=0)return Number((10**x).toPrecision(8)).toString();let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(4));if(m>=10){m=1;e++}return m+'e'+e}
function storeLog(x){if(typeof x==='string')return String(root.OGWide.fromLogValue(x));if(x===-Infinity)return '0';if(!Number.isFinite(x))throw Error('Invalid resource logarithm');if(x<15&&x>=0)return String(Number((10**x).toPrecision(15)));let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(15));if(m>=10){m=1;e++}return m+'e'+e}
function add(a,b){if(a===-Infinity)return b;if(b===-Infinity)return a;let h=Math.max(a,b),l=Math.min(a,b);return h+Math.log10(1+10**(l-h))}
function sub(a,b){if(b===-Infinity)return a;if(b>=a-1e-12)return -Infinity;return a+Math.log10(-Math.expm1((b-a)*Math.LN10))}
function owned(s,i,j){return (i===1?s.research1:s.research2).includes(j)}
const highestMass=s=>root.OGWide.max(s.mass,s.peak);
const horizonUnlocked=s=>owned(s,1,8);
// Inherited research is available immediately; physical phases start only after the local singularity.
const awaitingLocalSingularity=s=>!!s?.originAutoSingularity&&root.OGWide.cmp(s.singularities??0,0)===0;
const radiationAutoUnlocked=s=>!!s?.born&&(s.earlyRadiationAutomation?root.OGWide.cmp(s.singularities??0,0)>0:voidAutomationUnlocked(s,3));
const novaMultiplier=s=>s.trial!==2&&owned(s,1,2)?5:1;
function timeFactors(s){const silent=s.trial===2;return [['timeResearch',!silent&&owned(s,1,3)?1.5:1],['timeBlackhole',s.active&&!awaitingLocalSingularity(s)?spinPower(s).p:1],['timeTrial',s.trial===0?.1:1]]}
// Keep the same physical equations, but do not evaluate unrelated reward
// and display fields when advancing a phase or checking a trigger.
function stageOf(highest){let stage=0;for(const gate of milestones)if(root.OGWide.cmp(highest,gate)>=0)stage++;return stage}
function spinPower(s,stage=stageOf(highestMass(s)),detail=false){
 const silent=s.trial===2;
 const researchSpin=owned(s,2,0)&&!silent?2:1,stageSpin=stage>=6?2:1,extraResearchSpin=owned(s,2,9)&&!silent?2:1;
 const spinB=researchSpin*stageSpin*extraResearchSpin*s.extraSpin;
 const q=Math.max(0,Number(s.swallowed))*spinB/300,spin=typeof s.swallowed==='string'&&!Number.isFinite(q)?1:Number.isFinite(q)?q/(1+q):1;
 const W=root.OGWide,base=3,disk=s.levels[0],spinBonus=4*spin,extra=s.extraPower,research=!silent&&owned(s,1,7)?2:0,trial=s.trials.includes(3)?1:0;
 const raw=()=>typeof disk==='number'?base+disk+spinBonus+extra+research+trial:W.add(disk,base+spinBonus+extra+research+trial);
 const override=s.trial===4?'trial:4':Number.isFinite(s.fixedPower)?'fixedPower':null;
 const p=override==='trial:4'?1:override==='fixedPower'?Math.max(1,s.fixedPower):W.max(1,raw());
 if(!detail)return {spinB,spin,p};
 return {spinB,spin,p,power:{id:'blackhole.power',value:p,operation:'sum',base,minimum:1,raw:raw(),override:override?{id:override,value:p}:null,
 sources:[{id:'IV|item:disk',value:disk},{id:'blackhole.spin',value:spinBonus,coefficient:4},{id:'blackhole.extraPower',value:extra},{id:'IV|research:1:7',value:research,active:!!research},{id:'IV|item:trial:3',value:trial,active:!!trial}]},
 spinDetail:{id:'blackhole.spin',value:spin,scaledSwallowed:q,swallowed:s.swallowed,divisor:300,operation:'product',sources:[{id:'IV|research:2:0',value:researchSpin},{id:'IV|item:stage:5',value:stageSpin},{id:'IV|research:2:9',value:extraResearchSpin},{id:'blackhole.extraSpin',value:s.extraSpin}]}};
}
function powerBreakdown(s,{lateSources=null,distortionReduction=0}={}){
 const d=spinPower(s,undefined,true),W=root.OGWide;
 if(lateSources){
  const total=lateSources.reduce((a,row)=>a+row.value,0)-distortionReduction;
  // Never invent a decomposition for an arbitrary imported/configured
  // extraPower: attach sources only when their aggregate matches the input.
  if(typeof s.extraPower==='number'&&Math.abs(total-s.extraPower)<1e-10){
   const extra=d.power.sources.find(x=>x.id==='blackhole.extraPower');
   const rows=[...lateSources,{id:'VI|distortion:5',value:-distortionReduction}];
   // Group by era, not by insertion order of numerical addends.
   const eras=['A','I','II','III','IV','V','VI','VII','VIII','IX','X'];
   const grouped=new Map();
   for(const row of rows){const era=row.id.split('|')[0];if(!grouped.has(era))grouped.set(era,[]);grouped.get(era).push(row)}
   extra.sections=[...grouped].sort(([a],[b])=>(eras.includes(a)?eras.indexOf(a):eras.length)-(eras.includes(b)?eras.indexOf(b):eras.length)).map(([era,items])=>({era,items}));
   extra.sources=extra.sections.flatMap(x=>x.items);
  }
 }
 return d;
}
function dynamics(s){
 const silent=s.trial===2,highest=highestMass(s),stage=stageOf(highest),{spinB,spin,p}=spinPower(s,stage);
 const r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const active=10+3*s.levels[1]+s.activeBonus+(r1(9)?20:0),dormant=90*.85**s.levels[2];
 const halfLife=s.halfLife*(r2(1)?2:1);
 const growth=s.trial===1?0:root.OGWide.mul(s.k,p,s.massBonus,r2(4)?1.25:1);
 return {stage,highest,spinB,spin,p,active,dormant,halfLife,growth,radiationMultiplier:r2(5)?3:1};
}
function darkMatterMultiplier(s,stage=stageOf(highestMass(s))){
 const silent=s.trial===2;
 return (stage>=4?2:1)*(s.trials.includes(1)?2:1)*(!silent&&owned(s,2,3)?2:1)*(!silent&&owned(s,2,6)?4:1);
}
function upgradeCosts(s){const W=root.OGWide;return [typeof s.levels[0]==='number'?Math.log10(2)+s.levels[0]*Math.log10(4):W.add(Math.log10(2),W.mul(s.levels[0],Math.log10(4))),Math.log10(2)+s.levels[1]*Math.log10(3),Math.log10(3)+s.levels[2]*Math.log10(3)]}
function energyEffects(s,stage=stageOf(highestMass(s))){
 const W=root.OGWide,silent=s.trial===2,r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j),earnedLog=log(s.earned);
 const embrace=r1(0)?(W.layered(s.earned)?W.mul(1.5,W.logValue(W.add(1,s.earned))):1.5*add(0,earnedLog)):0;
 const fixed=[r2(2)?8:0,r2(5)?12:0,r2(8)?20:0],massResearch=r2(10)?W.mul(.05,s.mass):0,accretion=[stage>=5?10:0,stage>=7?15:0],trial=[s.trials.includes(0)?10:0,s.trials.includes(2)?15:0],productionExponent=s.trial===3?.9:1;
 const research=[...fixed,massResearch].reduce((a,b)=>W.add(a,b),embrace);
 const energyBonusRaw=[...accretion,...trial].reduce((a,b)=>W.add(a,b),research);
 const massEffect=W.mul(s.mass,r1(10)?1.25:1,s.trial===1?.5:1);
 return {embrace,research,accretion:accretion[0]+accretion[1],trial:trial[0]+trial[1],energyBonus:W.mul(energyBonusRaw,productionExponent),massEffect,actualMassEffect:W.mul(massEffect,s.massEffectMultiplier??1),productionExponent};
}
function originMultiplier(s,stage=stageOf(highestMass(s))){
 const silent=s.trial===2,r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 return (r1(11)?2:1)*(stage>=8?1.5:1)*(s.trials.includes(4)?1.5:1)*(r2(7)?1.5:1)*(r2(11)?2:1);
}
function residueMultiplier(s){
 const W=root.OGWide;
 return owned(s,1,6)?(W.cmp(s.singularities,20)>=0?3:1+Math.max(0,Number(s.singularities))/10):1;
}
function singularityEnergyFactor(s,peakEnergyLog){
 const W=root.OGWide;
 return horizonUnlocked(s)?W.div(peakEnergyLog,HORIZON_LOG):1;
}
function derive(s){
 const silent=s.trial===2,{stage,highest,spinB,spin,p,active,dormant,halfLife,growth,radiationMultiplier}=dynamics(s);
 const r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const costs=upgradeCosts(s);
 const W=root.OGWide,e=energyEffects(s,stage);
 return {stage,highest,productionExponent:e.productionExponent,spinB,spin,p,active,dormant,costs,growth,energyBonus:e.energyBonus,embrace:e.embrace,dmMultiplier:darkMatterMultiplier(s,stage),originMultiplier:originMultiplier(s,stage),novaMultiplier:novaMultiplier(s),radiationMultiplier,halfLife,massEffect:W.mul(e.massEffect,e.productionExponent),horizon:horizonUnlocked(s),tau:s.tau*(r1(3)?1.5:1)*(s.trial===0?.1:1),spinStage:spinStages.filter(x=>100*spin>=x).length};
}
// Early, capped-horizon candidate only. Returns null outside the observed regime.
function cappedSingularityReward(s,goldLevel){
 const d=derive(s);
 if(d.horizon||s.trial!==-1||s.energy<Math.log10(Number.MAX_VALUE)||owned(s,1,6)||!Number.isSafeInteger(goldLevel)||goldLevel<0)return null;
 return 3*(1+goldLevel)*d.dmMultiplier;
}
// Adopted IV policy: peak energy is separate from s.peak (peak BLACK HOLE MASS).
const HORIZON_LOG=Math.log10(Number.MAX_VALUE);
function singularityReward(s,goldLevel,peakEnergyLog=s.energy,extraMultiplier=1){
 const W=root.OGWide;
 if(typeof peakEnergyLog==='string'||typeof goldLevel==='string'||typeof extraMultiplier==='string'||typeof s.singularities==='string'||Number.isFinite(goldLevel)&&!Number.isSafeInteger(goldLevel)){
  if(s.trial!==-1||!W.finite(peakEnergyLog)||W.cmp(peakEnergyLog,HORIZON_LOG)<0||W.cmp(goldLevel,0)<0||W.cmp(extraMultiplier,0)<=0)return null;
  const x=singularityEnergyFactor(s,peakEnergyLog);
  const residue=residueMultiplier(s);
  return W.floor(W.mul(3,W.pow(x,3),W.add(1,goldLevel),darkMatterMultiplier(s),residue,extraMultiplier));
 }

 if(s.trial!==-1||!Number.isFinite(peakEnergyLog)||peakEnergyLog<HORIZON_LOG||!Number.isSafeInteger(goldLevel)||goldLevel<0||!Number.isFinite(extraMultiplier)||extraMultiplier<=0)return null;
 const dmMultiplier=darkMatterMultiplier(s),x=singularityEnergyFactor(s,peakEnergyLog);
 const residue=residueMultiplier(s);
 const raw=3*x**3*(1+goldLevel)*dmMultiplier*residue*extraMultiplier;
 // Below safe-integer precision, floor only the final reward. Larger values use log storage.
 return Number.isSafeInteger(Math.floor(raw))?Math.floor(raw):storeLog(Math.log10(3)+3*Math.log10(x)+Math.log10(1+goldLevel)+Math.log10(dmMultiplier)+Math.log10(residue)+Math.log10(extraMultiplier));
}
// Source hint timer: 45s before 50 lifetime Genesis, 2s thereafter. A saturated preset has no original life history.
const timerReached=(seconds,lifeGeneses=null)=>seconds>=(lifeGeneses===null?2:lifeGeneses>=50?2:45)-1e-9;
const SINGULARITY_AUTO_COOLDOWN=1,autoCooldownReached=seconds=>seconds>=SINGULARITY_AUTO_COOLDOWN-1e-9;
function singularityRecommended(s,reward,roundGameSeconds){
 if(reward==null||!(log(reward)>-Infinity))return false;
 const total=s.singularityLayerTotal??s.dm;
 if(s.lifeSingularities===0||!horizonUnlocked(s))return true;
 if(root.OGWide.layered(reward)||root.OGWide.layered(total))return timerReached(roundGameSeconds,s.lifeGeneses??null)||root.OGWide.cmp(reward,root.OGWide.mul(total,.3))>=0;
 return timerReached(roundGameSeconds,s.lifeGeneses??null)||log(reward)>=log(total)+Math.log10(.3)-1e-12;
}
// During an unchanged parent segment, reward is nondecreasing in peak.
 // If even the upper bound cannot meet the 30% branch, only the timer
 // can trigger. The caller must re-evaluate after each state mutation.
function timerOnlyBefore(s,goldLevel,upperPeak){
 if(!s?.born||!Number.isFinite(upperPeak)||upperPeak<HORIZON_LOG)return false;
 const gain=singularityReward(s,goldLevel,upperPeak,s.darkMultiplier??1);
 return gain!==null&&Number.isFinite(log(gain))&&log(gain)<log(s.singularityLayerTotal??s.dm)+Math.log10(.3)-1e-9;
}
// IV owns its eligibility and waiting policy. The coordinator supplies only
// the III gates, gold level, switches and base clock. Predicates never mutate.
function cyclePolicy(state,{challenge,allGatesOpen,goldLevel,initialEnabled,gameEnabled,novaEnabled,timeFlow}){
 const W=root.OGWide;
 // All energy resets restart the same lower-round peak (Dec 10 user test).
 const peak=f=>W.logValue(W.max(1,f?.peak??0));
 const atEnergy=(f,s=state)=>!!s&&!!f&&challenge()===null&&s.trial<0&&W.cmp(peak(f,s),HORIZON_LOG)>=0;
 const reward=(f,s=state)=>atEnergy(f,s)?singularityReward(s,goldLevel(),W.max(HORIZON_LOG,peak(f,s)),s.darkMultiplier??1):null;

 const enabled=(s=state)=>!!s&&(singularityAutoUnlocked(s)?gameEnabled():initialEnabled());
 const followCycle=(s=state)=>!!s?.born&&horizonUnlocked(s);
 const firstPending=()=>false; // Legacy first-recovery flag is not a forced pre-horizon reset.
 const firstAvailable=(f,s=state)=>!!s&&!s.born&&atEnergy(f,s);
 const followPending=()=>false; // Linked nova settles within the singularity transaction; never a future eligibility gate.
 const recommended=(f,at=0,s=state)=>{const gain=reward(f,s);return gain!==null&&singularityRecommended(s,gain,(s.singularityGameAge||0)+at*timeFlow)};
 const ready=(f,at=0,s=state)=>enabled(s)&&reward(f,s)!==null&&autoCooldownReached((s.singularityGameAge||0)+at*timeFlow)&&(W.cmp(s.singularities??0,0)===0||recommended(f,at,s));
 const waitingFirst=(f,s=state)=>!!s&&!s.born&&challenge()===null&&s.trial<0&&allGatesOpen()&&!(firstAvailable(f,s)&&enabled(s));
 const waitingHorizon=(f,s=state)=>firstAvailable(f,s)&&enabled(s)||!!s?.born&&!horizonUnlocked(s)&&challenge()===null&&s.trial<0&&atEnergy(f,s);
 const waiting=(f,s=state)=>!!s&&challenge()===null&&s.trial<0&&(waitingFirst(f,s)||waitingHorizon(f,s)||!!s.born&&horizonUnlocked(s));
 const climbing=(f,s=state)=>!!s?.born&&horizonUnlocked(s)&&waiting(f,s)&&!enabled(s);
 const snapshot=(f,cores,s=state)=>{if(!s)return undefined;const gain=reward(f,s);return {...s,levels:[...s.levels],research1:[...s.research1],research2:[...s.research2],trials:[...s.trials],researchChoices:{...s.researchChoices},energy:W.logValue(W.max(1,f.energy)),energyPeak:peak(f,s),cores:storeLog(W.logValue(cores)),reward:gain??'0',recommended:gain!==null&&singularityRecommended(s,gain,s.singularityGameAge||0)}};
 return Object.freeze({peak,atEnergy,reward,recommended,enabled,followCycle,firstPending,firstAvailable,followPending,ready,waitingFirst,waitingHorizon,waiting,climbing,snapshot});
}
const trialGoals=data.trials.map(t=>t.goal),trialMass=data.trials.map(t=>t.recommendationMass??0);
function trialAvailable(s,i,challenge=null){return !!s?.born&&Number.isInteger(i)&&i>=0&&i<trialGoals.length&&s.trial<0&&challenge===null&&(i<2||horizonUnlocked(s))&&(i!==2||s.trials.includes(0))&&(i!==3||s.trials.includes(1))&&(i!==4||s.trials.includes(2)&&s.trials.includes(3))}
function trialRecommended(s,i,challenge,peakEnergy){return trialAvailable(s,i,challenge)&&!s.trials.includes(i)&&root.OGWide.cmp(highestMass(s),trialMass[i])>=0&&peakEnergy>=data.trials[i].recommendationEnergy}
 function recommendedTrial(s,challenge,peakEnergy){return trialGoals.findIndex((g,i)=>trialRecommended(s,i,challenge,peakEnergy))}
function settleSingularity(s,gain,cores,followedWait){
 const W=root.OGWide,wasBorn=s.born,age=s.singularityGameAge||0;
 s.cores=storeLog(W.logValue(cores));feed(s);
 s.dm=W.layered(s.dm)||W.layered(gain)?String(W.add(s.dm,gain)):storeLog(add(log(s.dm),log(gain)));s.earned=W.layered(s.earned)||W.layered(gain)?String(W.add(s.earned,gain)):storeLog(add(log(s.earned),log(gain)));s.singularities=W.intAdd(s.singularities,1);if(s.singularityLayerTotal!=null)s.singularityLayerTotal=String(W.add(s.singularityLayerTotal,gain));if(s.lifeSingularities!=null)s.lifeSingularities=W.intAdd(s.lifeSingularities,1);s.born=true;
 s.bestSingularityGameTime=wasBorn?(s.bestSingularityGameTime==null?age:Math.min(age,s.bestSingularityGameTime)):null;
 s.singularityGameAge=0;s.followNovaCycle=horizonUnlocked(s);s.firstAutoNovaPending=false;s.novaSinceSingularity=0;s.energyPeak=0;s.energy=1;
}
function redefine(s){if(!s?.born||log(s.dm)<3||!s.research2.some(j=>j>=4&&j<=7))return false;s.dm=storeLog(sub(log(s.dm),3));s.research2=s.research2.filter(j=>j<4||j>7);s.researchChoices={};return true}
// Lower-layer reset flags only; the shared parent scheduler owns the actual reset.
function singularityRetention(s){return {stars:owned(s,1,1),elements:owned(s,1,5),dustFraction:.01,feedRemainingCores:true}}
// Source OGEngine function_390: fraction of the post-Supernova wallet; no rounding.
const AUTO_FEED_FRACTION=0.1,AUTO_FEED_STOP_SPIN=0.999;
function autoFeedAmount(s,coreBalance){
 if(spinPower(s).spin>=AUTO_FEED_STOP_SPIN)return '0';
 if(root.OGWide.layered(coreBalance))return String(root.OGWide.mul(coreBalance,AUTO_FEED_FRACTION));
 const gain=log(coreBalance);
 // Fractional cores are valid; the source subtracts the exact share.
 return Number.isFinite(gain)?storeLog(gain+Math.log10(AUTO_FEED_FRACTION)):'0';
}
// Manual, automatic and singularity feeding use log10(1 + amount) per event.
function feedCredit(amount){const W=root.OGWide;return W.logValue(W.add(1,amount))}
function captureCores(s,amount){
 const W=root.OGWide;if(!W.finite(amount)||W.cmp(amount,0)<=0)return false;
 const n=feedCredit(amount);s.swallowed=typeof n==='string'||typeof s.swallowed==='string'?W.add(s.swallowed,n):s.swallowed+n;s.feeds=W.intAdd(s.feeds,1);return true;
}
function feed(s){if(!captureCores(s,s.cores))return false;s.cores='0';return true}
// The dial uses the full duration of the current phase, including any extensions.
function phaseTotal(s,d=derive(s)){return Math.max(1e-12,s.remaining,s.phaseDuration??(s.active?d.active:d.dormant))}
function phaseProgress(s,d=derive(s)){const remaining=Math.max(0,Math.min(100,100*s.remaining/phaseTotal(s,d)));return s.active?remaining:100-remaining}
function beginPhase(s,active,d=dynamics(s)){s.active=active;s.remaining=active?d.active:d.dormant;s.phaseDuration=s.remaining}
function adjustPhase(s,delta,d=derive(s)){const total=phaseTotal(s,d);s.remaining=Math.max(0,s.remaining+delta);s.phaseDuration=Math.max(s.remaining,1e-12,total+delta)}
function burst(s){if(!(s.radiation>=1))return false;let d=derive(s),extension=s.radiation/4;if(!s.active)beginPhase(s,true,d);adjustPhase(s,extension,d);s.radiation=0;return true}
function massLogDelta(rate,elapsedProductionSeconds){return root.OGWide.mul(rate,elapsedProductionSeconds)}
function massTickDelta(s){const d=derive(s);return s.active&&!awaitingLocalSingularity(s)?massLogDelta(d.growth,d.tau*MASS_TICK_SECONDS):0}
// Event-based calculator integrates the same rate continuously; the 50 ms mass-only helper is available for the future shared tick scheduler.
function advance(s,seconds){if(awaitingLocalSingularity(s))return 0;let time=Math.max(0,seconds)*derive(s).tau;let count=0;while(time>1e-8&&count++<20000){let d=derive(s),dt=Math.min(time,Math.max(0,s.remaining));s.phaseDuration=phaseTotal(s,d);const gate=milestones[d.stage];if(s.active&&root.OGWide.cmp(d.growth,0)>0&&gate!==undefined&&root.OGWide.cmp(gate,s.mass)>0){const toGate=Number(root.OGWide.div(root.OGWide.sub(gate,s.mass),d.growth));if(toGate>1e-10)dt=Math.min(dt,toGate)}let decay=Math.exp(-Math.LN2*dt/d.halfLife);s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));if(s.active)s.mass=root.OGWide.add(s.mass,massLogDelta(d.growth,dt));s.peak=root.OGWide.max(s.peak,s.mass);s.remaining-=dt;time-=dt;if(s.remaining<=1e-8){beginPhase(s,!s.active)}}return time}
const researchCosts=data.costs, researchGates=data.gates;
 const normalizeResearchChoices=value=>Object.fromEntries([0,1].filter(k=>Number.isInteger(value?.[k])&&value[k]>=4+2*k&&value[k]<=5+2*k).map(k=>[k,value[k]]));
// Research I is four vertical chains, each of three research nodes.
const researchPrerequisite=(i,j)=>i===1&&Number.isInteger(j)&&j>=4&&j<12?j-4:null;
function canResearch(s,i,j,balance=log(s.dm)){const list=i===1?s.research1:s.research2, cost=researchCosts[i-1]?.[j],gate=researchGates[i-1]?.[j];return cost!=null&&!list.includes(j)&&root.OGWide.cmp(highestMass(s),gate)>=0&&(researchPrerequisite(i,j)===null||list.includes(researchPrerequisite(i,j)))&&(i!==2||j<4||j>7||!list.includes(j%2===0?j+1:j-1))&&balance>=Math.log10(cost)-1e-12}
function buyResearch(s,i,j){if(!canResearch(s,i,j))return false;const before=derive(s),cost=researchCosts[i-1][j];s.dm=root.OGWide.layered(s.dm)?String(root.OGWide.sub(s.dm,cost)):storeLog(sub(log(s.dm),Math.log10(cost)));(i===1?s.research1:s.research2).push(j);if(i===2&&j>=4&&j<=7){s.researchChoices??={};s.researchChoices[j<6?0:1]=j}const after=derive(s);if(s.active&&after.active!==before.active)adjustPhase(s,after.active-before.active,before);return true}
// Initial simulator buying yields independently to the original e1/e2 automation.
function purchaseAutomation(s,a){
 const h=highestMass(s),W=root.OGWide,initial=!!a?.initialBuy;
 return {upgrades:voidAutomationUnlocked(s,0)&&(W.cmp(h,1)>=0?!!a?.upgrades:initial),research:voidAutomationUnlocked(s,0)&&(W.cmp(h,2)>=0?!!a?.research:initial)};
}
function automate(s,a){if(!s.born||!a)return false;let changed=false;const buy=purchaseAutomation(s,a);
 if(buy.upgrades){
  const W=root.OGWide;
  for(let n=0;n<1000;n++){
   const costs=upgradeCosts(s),eligible=[0,1,2].filter(i=>i===0||s.levels[i]<10),firsts=s.levels.some(OGPurchaseMath.first)?eligible.filter(i=>OGPurchaseMath.first(s.levels[i])&&W.cmp(log(s.dm),costs[i])>=0):[],i=(firsts.length?firsts:eligible).sort((i,j)=>W.cmp(costs[i],costs[j]))[0];
   if(i===0&&s.levels[1]>=10&&s.levels[2]>=10&&(W.layered(s.dm)||typeof costs[0]==='string'||log(s.dm)-costs[0]>500)){
    const b=OGPurchaseMath.precise(s.dm,[{value:W.mul(2,W.integerPow(4,s.levels[0])),node:{factor:4},paid:true}]);
    if(b&&W.cmp(b.counts[0],0)>0){s.levels[0]=W.intAdd(s.levels[0],b.counts[0]);s.dm=String(b.energy);changed=true}
    break;
   }
   if(!buyUpgrade(s,i))break;changed=true;
  }
 }
 if(buy.research)for(let n=0;n<24;n++){const picks=[],balance=log(s.dm);for(let i=1;i<=2;i++)for(let j=0;j<12;j++)if((i===1||j<4||j>7||s.researchChoices?.[j<6?0:1]===j)&&canResearch(s,i,j,balance))picks.push([i,j,researchCosts[i-1][j]]);picks.sort((a,b)=>a[2]-b[2]);if(!picks.length||!buyResearch(s,...picks[0].slice(0,2)))break;changed=true}
 if(!awaitingLocalSingularity(s)&&voidAutomationUnlocked(s,0)&&((s.earlyRadiationAutomation&&radiationAutoUnlocked(s)?a.burst&&s.radiation>=1:a.fastBurst?s.radiation>=1:a.burst&&radiationAutoUnlocked(s)&&s.radiation>=Math.max(1,a.burstThreshold??s.burstThreshold??30)))){if(burst(s))changed=true}return changed}
function fastBurstDelay(s,phaseFlow){if(!s.born||awaitingLocalSingularity(s)||s.active||s.radiation>=1)return Infinity;const d=dynamics(s),k=Math.LN2/d.halfLife,eq=d.radiationMultiplier/k;if(eq<=1||phaseFlow<=0)return Infinity;return Math.log1p((1-s.radiation)/(eq-1))/k/phaseFlow}
function advanceShared(s,seconds,phaseFlow,productionFlow){
 if(!s.born||awaitingLocalSingularity(s)||seconds<=0)return;const W=root.OGWide;let left=seconds,guard=0;const baseProductionFlow=W.div(productionFlow,s.active?spinPower(s).p:1);
 while(left>1e-10&&guard++<10000){const d=dynamics(s);s.phaseDuration=phaseTotal(s,d);const span=Math.min(left,Math.max(0,s.remaining)/phaseFlow),dt=span*phaseFlow,decay=Math.exp(-Math.LN2*dt/d.halfLife);
  s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));
  // Shared 50 ms base-universe grid; remainder stored in base seconds.
  const sum=(s.massTickCarry||0)+dt, ticks=Math.floor((sum+1e-9)/MASS_TICK_SECONDS);s.massTickCarry=Math.max(0,sum-ticks*MASS_TICK_SECONDS);
  if(s.active)s.mass=W.add(s.mass,massLogDelta(W.mul(W.div(d.growth,W.max(1,d.p)),W.div(baseProductionFlow,phaseFlow),d.p),ticks*MASS_TICK_SECONDS));
  s.peak=root.OGWide.max(s.peak,s.mass);s.remaining-=dt;left-=span;
  if(s.remaining<=1e-8){beginPhase(s,!s.active);continue}
 }
 // Parent scheduler limits segments to phase transitions; tick-alignment overshoot is integrated under the new phase.
}
function effects(s){
 const d=dynamics(s),W=root.OGWide,e=energyEffects(s,d.stage),silent=s.trial===2,r1=j=>!silent&&owned(s,1,j);
 return {energyFactors:[['research',W.fromLogValue(e.research)],['accretion',W.from(e.accretion)],['trial',W.from(e.trial)],['mass',W.fromLogValue(e.actualMassEffect)]],timeFactors:timeFactors(s),speedFactors:[['research',r1(4)?W.add(1,W.logValue(W.add(1,s.singularities))):1]],novaRewardMultiplier:novaMultiplier(s),productionExponent:e.productionExponent,energyHardCap:horizonUnlocked(s)?null:Number.MAX_VALUE};
}
function buyUpgrade(s,i){const W=root.OGWide,d=dynamics(s),costs=upgradeCosts(s),balance=log(s.dm);if(W.layered(s.dm)||typeof costs[i]==='string'){if(i!==0&&s.levels[i]>=10)return false;const price=W.fromLogValue(costs[i]);if(W.cmp(s.dm,price)<0||W.layered(price)&&W.cmp(s.dm,price)===0)return false;s.dm=String(W.sub(s.dm,price));s.levels[i]=W.intAdd(s.levels[i],1);const next=dynamics(s);if(i===1&&s.active)adjustPhase(s,next.active-d.active,d);if(i===2&&!s.active)adjustPhase(s,next.dormant-d.dormant,d);return true}return root.OGProgression.purchase({allowed:i===0||s.levels[i]<10,balance,cost:costs[i],compare:(a,b)=>a>=b-1e-10?1:-1,subtract:(a,b)=>storeLog(sub(a,b)),commit:v=>{s.dm=v;s.levels[i]++;const next=dynamics(s);if(i===1&&s.active)adjustPhase(s,next.active-d.active,d);if(i===2&&!s.active)adjustPhase(s,next.dormant-d.dormant,d)}})}
const api={powerBreakdown,energyEffects,originMultiplier,residueMultiplier,singularityEnergyFactor,spinPower,dynamics,upgradeCosts,darkMatterMultiplier,cyclePolicy,trialGoals,trialMass,trialAvailable,trialRecommended,normalizeResearchChoices,recommendedTrial,settleSingularity,redefine,highestMass,horizonUnlocked,awaitingLocalSingularity,radiationAutoUnlocked,novaMultiplier,timeFactors,singularityAutoUnlocked,voidAutomationUnlocked,MASS_GROWTH_NATURAL,MASS_GROWTH_LOG10,MASS_TICK_SECONDS,massTickDelta,massLogDelta,milestones,spinStages,defaults,log,fmt,storeLog,add,sub,derive,cappedSingularityReward,HORIZON_LOG,singularityReward,singularityRecommended,timerReached,autoCooldownReached,SINGULARITY_AUTO_COOLDOWN,timerOnlyBefore,singularityRetention,AUTO_FEED_FRACTION,AUTO_FEED_STOP_SPIN,autoFeedAmount,feedCredit,captureCores,feed,burst,phaseTotal,phaseProgress,fastBurstDelay,advance,advanceShared,effects,purchaseAutomation,automate,buyResearch,canResearch,researchPrerequisite,researchCosts,researchGates,buyUpgrade};
root.OGBlackHole=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
};
globalThis.OGInstallBlackHole();
