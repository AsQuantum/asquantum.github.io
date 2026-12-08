/* IV pure rules: logarithmic resources, effects, automation and shared clock advancement. */
globalThis.OGInstallBlackHole=function(){
const root=globalThis;
'use strict';
if(!root.OGProgression&&typeof require==='function')require('./progression.js');
if(!root.OGWide&&typeof require==='function')require('./wide.js');
if(!root.OGBlackHoleData&&typeof require==='function')require('./blackhole-data.js');
const data=root.OGBlackHoleData;
const MASS_GROWTH_NATURAL=0.00021, MASS_GROWTH_LOG10=MASS_GROWTH_NATURAL/Math.LN10, MASS_TICK_SECONDS=root.OGProgression?.TICK_SECONDS??0.05;
const milestones=[1,2,3,20,30,50,65,90], spinStages=[25,50,65,75,90];
 // Original UI: unlocks after reaching the first singularity.
 const singularityAutoUnlocked=s=>!!(s?.born||s?.originAutoSingularity);
 // Origin-tree inheritance unlocks the singularity switch, not other IV automation.
 const voidAutomationUnlocked=(s,gate=0)=>!!s?.born&&(!s.originAutoSingularity||(s.singularities??0)>0)&&highestMass(s)>=gate;
const defaults=()=>({mass:0,peak:0,energy:0,dm:'0',earned:'0',cores:'0',swallowed:0,feeds:0,singularities:0,levels:[0,0,0],research1:[],research2:[],trials:[],trial:-1,active:false,remaining:90,radiation:0,tau:1,k:MASS_GROWTH_LOG10,massBonus:1,extraPower:0,extraSpin:1,activeBonus:0,halfLife:120,reward:'0'});
function log(v){let s=String(v).trim(),m=s.match(/^(?:(\d+(?:\.\d*)?|\.\d+))?(?:e([+-]?\d+(?:\.\d+)?))?$/i);if(!m||(!m[1]&&!m[2]))return NaN;if(m[1]&&Number(m[1])===0)return -Infinity;return Math.log10(m[1]?Number(m[1]):1)+Number(m[2]||0)}
function fmt(x){if(x===-Infinity)return '0';if(!Number.isFinite(x))return '—';if(x<5&&x>=0)return Number((10**x).toPrecision(8)).toString();let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(4));if(m>=10){m=1;e++}return m+'e'+e}
function storeLog(x){if(x===-Infinity)return '0';if(!Number.isFinite(x))throw Error('Invalid resource logarithm');if(x<15&&x>=0)return String(Number((10**x).toPrecision(15)));let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(15));if(m>=10){m=1;e++}return m+'e'+e}
function add(a,b){if(a===-Infinity)return b;if(b===-Infinity)return a;let h=Math.max(a,b),l=Math.min(a,b);return h+Math.log10(1+10**(l-h))}
function sub(a,b){if(b===-Infinity)return a;if(b>=a-1e-12)return -Infinity;return a+Math.log10(-Math.expm1((b-a)*Math.LN10))}
function owned(s,i,j){return (i===1?s.research1:s.research2).includes(j)}
const highestMass=s=>Math.max(s.mass,s.peak);
const horizonUnlocked=s=>owned(s,1,8);
const novaMultiplier=s=>s.trial!==2&&owned(s,1,2)?5:1;
function timeFactors(s){const silent=s.trial===2;return [['timeResearch',!silent&&owned(s,1,3)?1.5:1],['timeBlackhole',s.active?derive(s).p:1],['timeTrial',s.trial===0?.1:1]]}
function derive(s){
 const silent=s.trial===2, highest=highestMass(s), stage=milestones.filter(x=>highest>=x).length;
 const spinB=(owned(s,2,0)&&!silent?2:1)*(stage>=6?2:1)*(owned(s,2,9)&&!silent?2:1)*s.extraSpin;
 const q=Math.max(0,s.swallowed)*spinB/300,spin=Number.isFinite(q)?q/(1+q):1;
 const r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const p=s.trial===4?1:Number.isFinite(s.fixedPower)?Math.max(1,s.fixedPower):Math.max(1,3+s.levels[0]+4*spin+s.extraPower+(r1(7)?2:0)+(s.trials.includes(3)?1:0));
 const active=10+3*s.levels[1]+s.activeBonus+(r1(9)?20:0),dormant=90*.85**s.levels[2];
 const costs=[Math.log10(2)+s.levels[0]*Math.log10(4),Math.log10(2)+s.levels[1]*Math.log10(3),Math.log10(3)+s.levels[2]*Math.log10(3)];
 const halfLife=s.halfLife*(r2(1)?2:1);
 // Adopted 180-second ordinary-universe fit; primordial discrepancy and exact tick boundary ordering remain open.
 const growth=s.trial===1?0:s.k*p*s.massBonus*(r2(4)?1.25:1);
 const earnedLog=log(s.earned), embrace=owned(s,1,0)&&!silent?1.5*add(0,earnedLog):0;
 const energyBonusRaw=embrace+(r2(2)?8:0)+(r2(5)?12:0)+(r2(8)?20:0)+(r2(10)?0.05*s.mass:0)+(stage>=5?10:0)+(stage>=7?15:0)+(s.trials.includes(0)?10:0)+(s.trials.includes(2)?15:0);
 const productionExponent=s.trial===3?.9:1,energyBonus=energyBonusRaw*productionExponent;
 return {stage,highest,productionExponent,spinB,spin,p,active,dormant,costs,growth,energyBonus,embrace,dmMultiplier:(stage>=4?2:1)*(s.trials.includes(1)?2:1)*(r2(3)?2:1)*(r2(6)?4:1),originMultiplier:(r1(11)?2:1)*(stage>=8?1.5:1)*(s.trials.includes(4)?1.5:1)*(r2(7)?1.5:1)*(r2(11)?2:1),novaMultiplier:novaMultiplier(s),radiationMultiplier:r2(5)?3:1,halfLife,massEffect:s.mass*(r1(10)?1.25:1)*(s.trial===1?.5:1)*productionExponent,horizon:horizonUnlocked(s),tau:s.tau*(r1(3)?1.5:1)*(s.trial===0?.1:1),spinStage:spinStages.filter(x=>100*spin>=x).length};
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
 if(s.trial!==-1||!Number.isFinite(peakEnergyLog)||peakEnergyLog<HORIZON_LOG||!Number.isSafeInteger(goldLevel)||goldLevel<0||!Number.isFinite(extraMultiplier)||extraMultiplier<=0)return null;
 const d=derive(s),x=d.horizon?peakEnergyLog/HORIZON_LOG:1;
 const residue=owned(s,1,6)?Math.min(3,1+Math.max(0,s.singularities)/10):1;
 const raw=3*x**3*(1+goldLevel)*d.dmMultiplier*residue*extraMultiplier;
 // Below safe-integer precision, floor only the final reward. Larger values use log storage.
 return Number.isSafeInteger(Math.floor(raw))?Math.floor(raw):storeLog(Math.log10(3)+3*Math.log10(x)+Math.log10(1+goldLevel)+Math.log10(d.dmMultiplier)+Math.log10(residue)+Math.log10(extraMultiplier));
}
function singularityRecommended(s,reward,roundGameSeconds){
 if(reward==null||!(log(reward)>-Infinity))return false;
 return roundGameSeconds>=2||log(reward)>=log(s.dm)+Math.log10(.3)-1e-12;
}
// IV owns its eligibility and waiting policy. The coordinator supplies only
// the III gates, gold level, switches and base clock. Predicates never mutate.
function cyclePolicy(state,{challenge,allGatesOpen,goldLevel,initialEnabled,gameEnabled,novaEnabled,timeFlow}){
 const W=root.OGWide;
 const peak=(f,s=state)=>Math.max(s?.energyPeak??0,W.log(W.max(1,f?.peak??0)));
 const atEnergy=(f,s=state)=>!!s&&!!f&&challenge()===null&&s.trial<0&&W.cmp(W.max(f.energy??0,f.prePurchaseEnergy??0),Number.MAX_VALUE)>=0;
 const reward=(f,s=state)=>atEnergy(f,s)?singularityReward(s,goldLevel(),Math.max(HORIZON_LOG,peak(f,s)),s.darkMultiplier??1):null;
 const recommended=(f,at=0,s=state)=>{const gain=reward(f,s);return gain!==null&&(!s.born?allGatesOpen():!horizonUnlocked(s)||singularityRecommended(s,gain,(s.singularityGameAge||0)+at*timeFlow))};
 const enabled=(s=state)=>!!s&&(singularityAutoUnlocked(s)?gameEnabled():initialEnabled());
 const followCycle=(s=state)=>!!s?.born&&(!!s.followNovaCycle||horizonUnlocked(s));
 const firstPending=(s=state)=>!!s?.firstAutoNovaPending;
 const firstAvailable=(f,s=state)=>!!s&&!s.born&&allGatesOpen()&&atEnergy(f,s);
 const followPending=(s=state)=>firstPending(s)||followCycle(s)&&(s.novaSinceSingularity||0)===0;
 const ready=(f,at=0,s=state)=>{if(!enabled(s)||firstPending(s)||followPending(s)&&novaEnabled())return false;const gain=reward(f,s);return gain!==null&&(!s.born?allGatesOpen():singularityRecommended(s,gain,(s.singularityGameAge||0)+at*timeFlow))};
 const waitingFirst=(f,s=state)=>!!s&&!s.born&&challenge()===null&&s.trial<0&&allGatesOpen()&&!(firstAvailable(f,s)&&enabled(s));
 const waitingHorizon=(f,s=state)=>firstAvailable(f,s)&&enabled(s)||!!s?.born&&!horizonUnlocked(s)&&challenge()===null&&s.trial<0&&!followPending(s)&&atEnergy(f,s);
 const waiting=(f,s=state)=>!!s&&challenge()===null&&s.trial<0&&!followPending(s)&&(waitingFirst(f,s)||waitingHorizon(f,s)||!!s.born&&horizonUnlocked(s));
 const climbing=(f,s=state)=>!!s?.born&&horizonUnlocked(s)&&waiting(f,s)&&!enabled(s);
 const snapshot=(f,cores,s=state)=>{if(!s)return undefined;const gain=reward(f,s);return {...s,levels:[...s.levels],research1:[...s.research1],research2:[...s.research2],trials:[...s.trials],researchChoices:{...s.researchChoices},energy:W.log(W.max(1,f.energy)),energyPeak:peak(f,s),cores:storeLog(W.log(cores)),reward:gain??'0',recommended:recommended(f,0,s)}};
 return Object.freeze({peak,atEnergy,reward,recommended,enabled,followCycle,firstPending,firstAvailable,followPending,ready,waitingFirst,waitingHorizon,waiting,climbing,snapshot});
}
const trialGoals=data.trials.map(t=>t.goal),trialMass=data.trials.map(t=>t.recommendationMass??0);
function trialAvailable(s,i,challenge=null){return !!s?.born&&Number.isInteger(i)&&i>=0&&i<trialGoals.length&&s.trial<0&&challenge===null&&(i<2||horizonUnlocked(s))&&(i!==2||s.trials.includes(0))&&(i!==3||s.trials.includes(1))&&(i!==4||s.trials.includes(2)&&s.trials.includes(3))}
function trialRecommended(s,i,challenge,peakEnergy){return trialAvailable(s,i,challenge)&&!s.trials.includes(i)&&highestMass(s)>=trialMass[i]&&peakEnergy>=data.trials[i].recommendationEnergy}
 function recommendedTrial(s,challenge,peakEnergy){return trialGoals.findIndex((g,i)=>trialRecommended(s,i,challenge,peakEnergy))}
function settleSingularity(s,gain,cores,followedWait){
 const W=root.OGWide,wasBorn=s.born,age=s.singularityGameAge||0;
 s.cores=storeLog(W.log(cores));feed(s);
 s.dm=storeLog(add(log(s.dm),log(gain)));s.earned=storeLog(add(log(s.earned),log(gain)));s.singularities++;s.born=true;
 s.bestSingularityGameTime=wasBorn?(s.bestSingularityGameTime==null?age:Math.min(age,s.bestSingularityGameTime)):null;
 s.singularityGameAge=0;s.followNovaCycle=followedWait||!!s.followNovaCycle||horizonUnlocked(s);s.novaSinceSingularity=0;s.energyPeak=0;s.energy=1;
}
function redefine(s){if(!s?.born||log(s.dm)<3||!s.research2.some(j=>j>=4&&j<=7))return false;s.dm=storeLog(sub(log(s.dm),3));s.research2=s.research2.filter(j=>j<4||j>7);s.researchChoices={};return true}
// Lower-layer reset flags only; the shared parent scheduler owns the actual reset.
function singularityRetention(s){return {stars:owned(s,1,1),elements:owned(s,1,5),dustFraction:.01,feedRemainingCores:true}}
// UI-confirmed auto-feed cadence, ratio and spin stop. Basis = new reward candidate.
const AUTO_FEED_FRACTION=0.1,AUTO_FEED_STOP_SPIN=0.999;
function autoFeedAmount(s,novaReward){
 if(derive(s).spin>=AUTO_FEED_STOP_SPIN)return '0';
 const gain=log(novaReward);
 // Sub-one and rounding behavior are unknown; leave the amount unrounded.
 return Number.isFinite(gain)?storeLog(gain+Math.log10(AUTO_FEED_FRACTION)):'0';
}
function feed(s){let n=log(s.cores);if(!Number.isFinite(n)||n<0)return false;s.swallowed+=Math.max(0,n);s.feeds++;s.cores='0';return true}
// The dial uses the full duration of the current phase, including any extensions.
function phaseTotal(s,d=derive(s)){return Math.max(1e-12,s.remaining,s.phaseDuration??(s.active?d.active:d.dormant))}
function phaseProgress(s,d=derive(s)){const remaining=Math.max(0,Math.min(100,100*s.remaining/phaseTotal(s,d)));return s.active?remaining:100-remaining}
function beginPhase(s,active,d=derive(s)){s.active=active;s.remaining=active?d.active:d.dormant;s.phaseDuration=s.remaining}
function adjustPhase(s,delta,d=derive(s)){const total=phaseTotal(s,d);s.remaining=Math.max(0,s.remaining+delta);s.phaseDuration=Math.max(s.remaining,1e-12,total+delta)}
function burst(s){if(!(s.radiation>=1))return false;let d=derive(s),extension=s.radiation/4;if(!s.active)beginPhase(s,true,d);adjustPhase(s,extension,d);s.radiation=0;return true}
function massLogDelta(rate,elapsedProductionSeconds){return rate*elapsedProductionSeconds}
function massTickDelta(s){const d=derive(s);return s.active?massLogDelta(d.growth,d.tau*MASS_TICK_SECONDS):0}
// Event-based calculator integrates the same rate continuously; the 50 ms mass-only helper is available for the future shared tick scheduler.
function advance(s,seconds){let time=Math.max(0,seconds)*derive(s).tau;let count=0;while(time>1e-8&&count++<20000){let d=derive(s),dt=Math.min(time,Math.max(0,s.remaining));s.phaseDuration=phaseTotal(s,d);const gate=milestones[d.stage];if(s.active&&d.growth>0&&gate!==undefined&&gate>s.mass){const toGate=(gate-s.mass)/d.growth;if(toGate>1e-10)dt=Math.min(dt,toGate)}let decay=Math.exp(-Math.LN2*dt/d.halfLife);s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));if(s.active)s.mass+=massLogDelta(d.growth,dt);s.peak=Math.max(s.peak,s.mass);s.remaining-=dt;time-=dt;if(s.remaining<=1e-8){beginPhase(s,!s.active)}}return time}
const researchCosts=data.costs, researchGates=data.gates;
 const normalizeResearchChoices=value=>Object.fromEntries([0,1].filter(k=>Number.isInteger(value?.[k])&&value[k]>=4+2*k&&value[k]<=5+2*k).map(k=>[k,value[k]]));
// Research I is four vertical chains, each of three research nodes.
const researchPrerequisite=(i,j)=>i===1&&Number.isInteger(j)&&j>=4&&j<12?j-4:null;
function canResearch(s,i,j,balance=log(s.dm)){const list=i===1?s.research1:s.research2, cost=researchCosts[i-1]?.[j],gate=researchGates[i-1]?.[j];return cost!=null&&!list.includes(j)&&highestMass(s)>=gate&&(researchPrerequisite(i,j)===null||list.includes(researchPrerequisite(i,j)))&&(i!==2||j<4||j>7||!list.includes(j%2===0?j+1:j-1))&&balance>=Math.log10(cost)-1e-12}
function buyResearch(s,i,j){if(!canResearch(s,i,j))return false;const before=derive(s),cost=researchCosts[i-1][j];s.dm=storeLog(sub(log(s.dm),Math.log10(cost)));(i===1?s.research1:s.research2).push(j);if(i===2&&j>=4&&j<=7){s.researchChoices??={};s.researchChoices[j<6?0:1]=j}const after=derive(s);if(s.active&&after.active!==before.active)adjustPhase(s,after.active-before.active,before);return true}
// Initial simulator buying yields independently to the original e1/e2 automation.
function purchaseAutomation(s,a){
 const h=highestMass(s),initial=!!a?.initialBuy;
 return {upgrades:voidAutomationUnlocked(s,0)&&(h>=1?!!a?.upgrades:initial),research:voidAutomationUnlocked(s,0)&&(h>=2?!!a?.research:initial)};
}
function automate(s,a){if(!s.born||!a)return false;let changed=false;const buy=purchaseAutomation(s,a);
 if(buy.upgrades)for(let n=0;n<1000;n++){const d=derive(s),i=[0,1,2].filter(i=>i===0||s.levels[i]<10).sort((i,j)=>d.costs[i]-d.costs[j])[0];if(!buyUpgrade(s,i))break;changed=true}
 if(buy.research)for(let n=0;n<24;n++){const picks=[],balance=log(s.dm);for(let i=1;i<=2;i++)for(let j=0;j<12;j++)if((i===1||j<4||j>7||s.researchChoices?.[j<6?0:1]===j)&&canResearch(s,i,j,balance))picks.push([i,j,researchCosts[i-1][j]]);picks.sort((a,b)=>a[2]-b[2]);if(!picks.length||!buyResearch(s,...picks[0].slice(0,2)))break;changed=true}
 if(voidAutomationUnlocked(s,0)&&(a.fastBurst?s.radiation>=1:s.radiation>=Math.max(1,a.burstThreshold??s.burstThreshold??30)&&a.burst&&voidAutomationUnlocked(s,3))){if(burst(s))changed=true}return changed}
function fastBurstDelay(s,phaseFlow){if(!s.born||s.active||s.radiation>=1)return Infinity;const d=derive(s),k=Math.LN2/d.halfLife,eq=d.radiationMultiplier/k;if(eq<=1||phaseFlow<=0)return Infinity;return Math.log1p((1-s.radiation)/(eq-1))/k/phaseFlow}
function advanceShared(s,seconds,phaseFlow,productionFlow){
 if(!s.born||seconds<=0)return;let left=seconds,guard=0;const baseProductionFlow=productionFlow/(s.active?derive(s).p:1);
 while(left>1e-10&&guard++<10000){const d=derive(s);s.phaseDuration=phaseTotal(s,d);const span=Math.min(left,Math.max(0,s.remaining)/phaseFlow),dt=span*phaseFlow,decay=Math.exp(-Math.LN2*dt/d.halfLife);
  s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));
  // Shared 50 ms base-universe grid; remainder stored in base seconds.
  const sum=(s.massTickCarry||0)+dt, ticks=Math.floor((sum+1e-9)/MASS_TICK_SECONDS);s.massTickCarry=Math.max(0,sum-ticks*MASS_TICK_SECONDS);
  if(s.active)s.mass+=massLogDelta(d.growth/Math.max(1,d.p)*(baseProductionFlow/phaseFlow)*d.p,ticks*MASS_TICK_SECONDS);
  s.peak=Math.max(s.peak,s.mass);s.remaining-=dt;left-=span;
  if(s.remaining<=1e-8){beginPhase(s,!s.active);continue}
 }
 // Parent scheduler limits segments to phase transitions; tick-alignment overshoot is integrated under the new phase.
}
function effects(s){const d=derive(s),W=root.OGWide,silent=s.trial===2,r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const research=d.embrace+(r2(2)?8:0)+(r2(5)?12:0)+(r2(8)?20:0)+(r2(10)?0.05*s.mass:0);
 return {energyFactors:[['research',W.from(research)],['accretion',W.from((d.stage>=5?10:0)+(d.stage>=7?15:0))],['trial',W.from((s.trials.includes(0)?10:0)+(s.trials.includes(2)?15:0))],['mass',W.from(s.mass*(r1(10)?1.25:1)*(s.trial===1?.5:1)*(s.massEffectMultiplier??1))]],timeFactors:[['timeResearch',r1(3)?1.5:1],['timeBlackhole',s.active?d.p:1],['timeTrial',s.trial===0?.1:1]],speedFactors:[['research',r1(4)?1+Math.log10(1+s.singularities):1]],novaRewardMultiplier:d.novaMultiplier,productionExponent:d.productionExponent,energyHardCap:d.horizon?null:Number.MAX_VALUE};
}
function buyUpgrade(s,i){const d=derive(s),balance=log(s.dm);return root.OGProgression.purchase({allowed:i===0||s.levels[i]<10,balance,cost:d.costs[i],compare:(a,b)=>a>=b-1e-10?1:-1,subtract:(a,b)=>storeLog(sub(a,b)),commit:v=>{s.dm=v;s.levels[i]++;const next=derive(s);if(i===1&&s.active)adjustPhase(s,next.active-d.active,d);if(i===2&&!s.active)adjustPhase(s,next.dormant-d.dormant,d)}})}
const api={cyclePolicy,trialGoals,trialMass,trialAvailable,trialRecommended,normalizeResearchChoices,recommendedTrial,settleSingularity,redefine,highestMass,horizonUnlocked,novaMultiplier,timeFactors,singularityAutoUnlocked,voidAutomationUnlocked,MASS_GROWTH_NATURAL,MASS_GROWTH_LOG10,MASS_TICK_SECONDS,massTickDelta,massLogDelta,milestones,spinStages,defaults,log,fmt,storeLog,add,sub,derive,cappedSingularityReward,HORIZON_LOG,singularityReward,singularityRecommended,singularityRetention,AUTO_FEED_FRACTION,AUTO_FEED_STOP_SPIN,autoFeedAmount,feed,burst,phaseTotal,phaseProgress,fastBurstDelay,advance,advanceShared,effects,purchaseAutomation,automate,buyResearch,canResearch,researchPrerequisite,researchCosts,researchGates,buyUpgrade};
root.OGBlackHole=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
};
globalThis.OGInstallBlackHole();
