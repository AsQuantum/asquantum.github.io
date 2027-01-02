/* III economy, unlocks, rewards and lower-layer effect adapter. Pure game rules. */
globalThis.OGInstallSupernovaProgression=function(){
'use strict';
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
const W=OGWide;
const milestones=[40,45,58,78,110,174,206,270,290],gates=[50,82,114,146,178,210,242,274],unlocks=[50,66,98,130,162,194,226,258],goals=[42,61,84,162,127,257,181,210];
// Milestones are permanent settlement records, not current energy or reserve.
const milestoneEffects=(record=0)=>({
 basicAutomation:record>=40,retainStars:record>=40,novaAutomation:record>=45,
 starAutomation:record>=45,retainUpgrades:record>=58,elementAutomation:record>=78,
 passiveDustFraction:(record>=110?.01:0)+(record>=206?.1:0),
 novaRewardMultiplier:(record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1)
});
const nodes=Array.from({length:37},(_,i)=>i),retained=Array.from({length:10},(_,i)=>i);
const challengeReliefStart=180,challengeReliefPerMinute=1,challengeReliefMax=20;
// Gravity vacuum verified; other anomalies provisionally share the same relief rule.
const challengeGoalExponent=(i,gameAge=0)=>goals[i]==null?null:goals[i]-Math.min(challengeReliefMax,Math.max(0,gameAge-challengeReliefStart)*challengeReliefPerMinute/60);
// OGEngine NovaGate: completed anomalies count, not the next record milestone.
const nextGate=completed=>50+32*Math.min(8,completed.length);
const capAt=(t,flow,start,growth,max=306)=>typeof flow==='number'?Math.min(max,start+t*flow*growth/60):t<=0?Math.min(max,start):Number(W.max(0,W.cmp(W.mul(t,flow,growth,1/60),max-start)>=0?max:W.add(start,W.mul(t,flow,growth,1/60))));
// Raw progress is independent of the displayed e50 floor and e306 cap.
// The nova progress clock excludes only the effective active black-hole
// multiplier. All other time sources (including research and trials) remain.
const progressTimeFlow=(flow,factors=[])=>{
 const active=factors.find(([key])=>key==='timeBlackhole')?.[1]??1;
 return active===1?flow:W.div(flow,active);
};
const capRawOf=s=>s.capRaw!=null&&s.capRaw<50&&s.cap===50?s.capRaw:Math.min(322,(s.cap??50)+(s.capReserve??0));
const novaEnergyLog=peak=>Math.min(W.log(peak),Math.log10(Number.MAX_VALUE));
const coreFactor=(record,levels={},stars=nodes)=>W.mul((stars.includes(35)?2:1)*(nodes.slice(29,37).every(i=>stars.includes(i))?2:1)*milestoneEffects(record).novaRewardMultiplier,effectOf(levels,'Fe'));
// Supernova settlement record uses energy at trigger time and actual (not reserve) ceiling.
const milestoneReached=(peak,cap,exp)=>cap>=exp&&W.cmp(peak??0,10**exp)>=0;
const milestoneProgress=(peak,cap)=>{
 const progress=Math.max(0,Math.min(W.log(W.max(1,peak??0)),cap));
 // log10 can round a value immediately below a milestone up to the integer.
 const edge=milestones.find(exp=>Math.abs(progress-exp)<1e-10);
 return edge===undefined?progress:milestoneReached(peak,cap,edge)?Math.max(progress,edge):Math.min(progress,edge-1e-10);
};
const atMovingGate=(peak,cap)=>W.cmp(peak,1e40)>=0&&W.log(peak)>=cap-1e-10;
const novaRecommended=(peak,cap,gameAge,challenge=null)=>challenge===null&&cap>=40&&W.cmp(peak,1e40)>=0&&(atMovingGate(peak,cap)||gameAge>=300-1e-7);
// Source RecommendSupernovaFn + RecordHoldFn + PrestigeCondition (before breach).
// The simulation-only initial takeover uses the same predicate.
function novaOptimalBeforeBreach({peak,cap,gameAge,roundGameAge,record,lifeCount,gain,cumulative,automatic=true}){
 if(automatic&&gameAge<1||W.cmp(gain,1)<0)return false;
 if(W.cmp(lifeCount,0)===0)return true;
 const effective=novaEnergyLog(peak),next=milestones.find(x=>x>record),horizon=Math.log10(Number.MAX_VALUE);
 const recordHold=roundGameAge<300&&((next!==undefined&&effective<next&&next-effective<=3)||(effective<horizon&&horizon-effective<=3));
 if(recordHold)return false;
 return effective>=cap||(gameAge>20&&(W.cmp(gain,W.mul(cumulative,.3))>=0||gameAge>=300));
}

// Source SupernovaWaitFn; mode codes remain internal, matching the game.
function novaWaitCode({breached,localSingularities,novaSinceSingularity,singularityAutoOff,novaFirst,canSingularity,nearHorizon,roundHorizon,roundGameAge,horizonAt,currentEnergyLog,singularityRecommended}){
 const horizon=Math.log10(Number.MAX_VALUE);
 if(localSingularities===0&&!singularityAutoOff)return canSingularity||nearHorizon?4:0;
 if(breached){
  if(novaFirst)return novaSinceSingularity>=1&&!roundHorizon&&W.cmp(currentEnergyLog,horizon)<0?10:0;
  if(singularityAutoOff)return novaSinceSingularity>=1||W.cmp(currentEnergyLog,horizon)>=0?8:0;
  if(novaSinceSingularity>=1)return 7;
  if(W.cmp(currentEnergyLog,horizon)>=0)return 8;
  return singularityRecommended?9:0;
 }
 if(singularityAutoOff)return 0;
 const declined=roundHorizon&&roundGameAge-(horizonAt??roundGameAge)>=30;
 return canSingularity&&!declined?5:nearHorizon?6:0;
}
// Source PrestigeCondition handles this recovery window before the regular age gate.
function novaOptimalAfterBreach({peak,cap,gain,gameAge,localSingularities,novaSinceSingularity,waitCode,singularityGameAge,currentEnergyLog,novaFirst=false,automatic=true}){
 if(W.cmp(gain,1)<0)return false;
 const effective=novaEnergyLog(peak),horizon=Math.log10(Number.MAX_VALUE);
 if(automatic&&localSingularities>0&&novaSinceSingularity<1&&effective>=Math.min(cap,horizon-3))
  return waitCode===0||waitCode===8&&singularityGameAge<=5;
 if(automatic&&gameAge<1||waitCode!==0||localSingularities<=0)return false;
 return (novaFirst||novaSinceSingularity<1&&W.cmp(currentEnergyLog,horizon)<0)&&effective>=cap;
}
const challengeRecommended=(i,cap,completed=[],active=null)=>active===null&&!completed.includes(i)&&cap>=gates[i];
const rewardAt=(peak,cap,record=0,levels={},stars=nodes,rewardMultiplier=1)=>{
 if(W.cmp(peak,1e40)<0||cap<40)return 0;
 // Live gate-e146 samples support a linear 10% of cap reward per excess log decade.
 const h=novaEnergyLog(peak),overCap=1+.1*Math.max(0,h-cap);
 const raw=W.mul(W.mul(coreFactor(record,levels,stars),W.pow(10,.15*(Math.min(h,cap)-40))),overCap);
 return W.floor(rewardMultiplier===1?raw:W.mul(raw,rewardMultiplier));
};
// Retain 1% of the current balance; Silicon sets a minimum, not a replacement or additive bonus.
// OGEngine.function_68: LogMax(cStartStardust, pre-reset Stardust × 0.01), without integer rounding.
const startingDust=(balance,levels={},startBonus=0)=>W.max(W.max(W.mul(balance??0,.01),(levels.Si||0)>0?10**effectOf(levels,'Si'):0),startBonus);
const coreBoost=(cores,levels={},record=40)=>W.mul(W.pow(W.add(1,cores),.3+effectOf(levels,'Ag')),effectOf(levels,'H'),Math.max(1,record-39)**effectOf(levels,'Ni'));
// Element catalogue: price, cap and effect, in canonical purchase order.
// Effects are pure and have the same unit as the corresponding game rule.
const specs=Object.freeze({
 Al:[5e8,4,5,l=>1-.01*l],Ca:[8e34,4,5,l=>.02*l],Cu:[3e38,5,5,l=>Math.min(5,Math.max(0,l))],
 Au:[1e5,6,Infinity,l=>W.add(1,l)],Na:[30,3,5,l=>.02*l],Mg:[40,3,5,l=>2*l],Si:[80,4,5,l=>2*l],S:[120,3,5,l=>1-.08*l],
 Cl:[4e16,3,10,l=>(1+l)**2],Fe:[20,8,Infinity,l=>W.pow(1.5,l)],
 He:[2,2.5,10,l=>1+.5*l,true],H:[1,5,Infinity,l=>W.pow(2,l)],C:[3,5,Infinity,l=>W.pow(2,l)],
 O:[10,2.5,10,l=>1+.1*l,true],Ar:[250,4,10,l=>1+.05*l],K:[3e22,3,5,l=>.04*l],
 Ni:[1e29,4,4,l=>.5*l],Li:[5,3,5,l=>.04*l],N:[8,3,5,l=>.01*l],
 Ne:[25,3,5,l=>1+.02*l],Ag:[1e4,5,5,l=>.1*l],U:[1e6,5,10,l=>1+.1*l]
});
const elementEffect=(k,level=0)=>specs[k][3](level);
const effectOf=(levels,k)=>elementEffect(k,levels[k]||0);
const elementRatio=k=>specs[k]?.[1];
const costs=Object.freeze(Object.fromEntries(Object.entries(specs).map(([k,[base,growth,max,effect,floor]])=>[k,l=>{
 const v=W.pow(growth,l),cost=base===1?v:W.mul(base,v);
 return floor?W.floor(cost):cost;
}])));
const maxLevel=k=>specs[k]?.[2]??Infinity;
function elementEnergy(cores,levels={},record=40,achievementCount=0,challenge=null){
 const stock=W.add(1,cores),silver=effectOf(levels,'Ag'),hydrogen=effectOf(levels,'H'),nickel=Math.max(1,record-39)**effectOf(levels,'Ni'),neon=W.pow(effectOf(levels,'Ne'),Math.max(0,Math.floor(achievementCount))),chlorine=challenge!==null?effectOf(levels,'Cl'):1;
 const core=W.pow(stock,.3),boost=coreBoost(cores,levels,record);
 return {coreBoost:boost,energyMultiplier:W.mul(boost,neon,chlorine),energyFactors:[['core',core],['elementEnergy',W.mul(W.pow(stock,silver),hydrogen,nickel,neon,chlorine)]]};
}
const effects=levels=>({priceExponent:effectOf(levels,'Al'),dustExponentBonus:effectOf(levels,'Ca'),dustMultiplier:effectOf(levels,'C'),orbitSpeedMultiplier:effectOf(levels,'O'),conjunctionMultiplier:effectOf(levels,'He'),wellBonus:effectOf(levels,'N'),conjunctionChargeMultiplier:effectOf(levels,'S'),conjunctionDurationBonus:effectOf(levels,'Mg'),tierBonus:effectOf(levels,'Na'),overdriveBonus:.04*((levels.Li||0)+(levels.K||0)),overdriveDecay:.85**(levels.Li||0),autoTouchRate:effectOf(levels,'Cu')});
// Recorded progression: Li requires He Lv1; S requires Si Lv1. Other links provisional. Row gates count completed anomalies.
const elementOrder=Object.freeze(["H","He","Li","C","N","O","Ne","Na","Mg","Al","Si","S","Cl","Ar","K","Ca","Fe","Ni","Cu","Ag","Au","U"]);
const elementPrerequisites={He:'H',Li:'He',C:'He',N:'C',O:'C',Ne:'O',Na:'O',Mg:'O',Al:'Mg',Si:'Mg',S:'Si',Cl:'S',Ar:'S',K:'Ar',Ca:'Ar',Fe:'Si',Ni:'Fe',Cu:'Fe'};
const elementChallenge={Na:2,Mg:2,Al:2,Si:2,S:2,Cl:2,Ar:2,K:4,Ca:4,Fe:4,Ni:4,Cu:4};
function elementRequirements(k){return {anomalies:elementChallenge[k]??0,prerequisite:elementPrerequisites[k]??null,requiresSingularity:["Ag","Au","U"].includes(k),known:!!costs[k]};}
function elementLock(k,levels={},completed=[],lifeSingularities=0){
 const requirements=elementRequirements(k),challenge=requirements.anomalies;if(challenge!==undefined&&new Set(completed).size<challenge)return {kind:'challenge',required:challenge,remaining:challenge-new Set(completed).size,certain:true};
 if(requirements.requiresSingularity&&W.cmp(lifeSingularities,1)<0)return {kind:"singularity",required:1,certain:true};
 const prior=requirements.prerequisite;if(prior&&W.cmp(levels[prior]||0,1)<0)return {kind:'element',symbol:prior,certain:true};
 if(!requirements.known)return {kind:'unknown',certain:false};
 return null;
}
function synthesize(state,k){
 const l=state.levels[k]||0,c=costs[k]?.(l);
 return OGProgression.purchase({allowed:!elementLock(k,state.levels,state.completedChallenges,state.lifeSingularities??0)&&(maxLevel(k)===Infinity||W.cmp(l,maxLevel(k))<0),balance:state.cores,cost:c,compare:W.cmp,subtract:(a,b)=>W.sub(a,W.floor(b)),commit:balance=>{state.cores=balance;state.levels[k]=W.intAdd(l,1)}});
}
// Cache unchanged candidate prices within a pass; preserve the original
// order and integral purchase prices; preserve the fractional wallet. Recheck locked prerequisites after each purchase.
function buyElements(state,limit=200){
 // OGEngine function_401 scans all 22 eligible elements by price, then
 // synthesizes one at a time, at most 200 in a single automatic update.
 const keys=elementOrder,entries=keys.map(k=>({k,l:-1,c:null,locked:true}));
 let bought=0;
 const refresh=e=>{const l=state.levels[e.k]||0;e.l=l;e.locked=(maxLevel(e.k)!==Infinity&&W.cmp(l,maxLevel(e.k))>=0)||!!elementLock(e.k,state.levels,state.completedChallenges,state.lifeSingularities??0);e.c=e.locked?null:costs[e.k](l)};
 for(const e of entries)refresh(e);
 while(bought<Math.min(200,limit)){
  let pick=null;
  for(const e of entries)if(!e.locked&&W.cmp(e.c,state.cores)<=0&&(!pick||W.log(e.c)<W.log(pick.c)-1e-12))pick=e;
  if(!pick)break;
  state.cores=W.sub(state.cores,W.floor(pick.c));state.levels[pick.k]=W.intAdd(pick.l,1);bought++;
  refresh(pick);for(const e of entries)if(e.locked&&e!==pick)refresh(e);
 }
 return bought;
}
function initial({capStart=50,fromStart=false,startPreset=null}={}){return {cores:0,earnedCores:0,record:0,milestoneRecord:0,starNodes:fromStart?[]:[...nodes],starPrevious:fromStart?[]:[...nodes],cap:Math.min(capStart,gates[0]),capReserve:Math.min(16,Math.max(0,capStart-gates[0])),novaCount:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,levels:{H:0,C:0,O:0,He:0,N:0,Ag:0,Ar:0},completedChallenges:[],challenge:null,challengeGameAge:0,dust:0,earned:0,totalEarnedDust:0,totalPeak:0,rounds:0,totalCollapses:0,lifeBestCollapseLog:fromStart?0:null,collapseLayerTotal:0,bestCollapseGameTime:null,lower:null}}
 const lowerOptions=(state,{automation,timeFlow,achievements,achievementMultiplier=1,achievementEffects=null,higherEffects=null})=>{const a=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});achievements=a.count;const energy=elementEnergy(state.cores,state.levels,state.record,achievements,state.challenge);const options={automation,achievementMultiplier:a.multiplier,achievementEffects:a,nodes:state.starNodes,previous:state.starPrevious,retained:[],supernovaRecord:state.record,milestoneRecord:state.milestoneRecord,passiveFraction:.01,milestonePassiveFraction:milestoneEffects(state.milestoneRecord).passiveDustFraction,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,totalPeak:state.totalPeak,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime??null,baseTimeFlow:timeFlow,elementTimeFactor:effectOf(state.levels,'Ar'),timeFlow:timeFlow*effectOf(state.levels,'Ar'),challenge:state.challenge,challengeRewards:state.completedChallenges,energyMultiplier:energy.energyMultiplier,energyFactors:energy.energyFactors,...effects(state.levels),peakLimit:Infinity};
 // Higher layers send named factors, never overwrite lower-layer state or costs.
 if(higherEffects){
  const energy=higherEffects.energyFactors||[];
  options.energyFactors.push(...energy);
  options.energyMultiplier=W.mul(options.energyMultiplier,...energy.map(([,v])=>v));
  options.extraTimeFactors=higherEffects.timeFactors||[];
  options.extraSpeedFactors=higherEffects.speedFactors||[];
  options.dustMultiplier=W.mul(options.dustMultiplier,higherEffects.dustMultiplier??1);
  options.energyHardCap=higherEffects.energyHardCap??null;options.productionExponent=higherEffects.productionExponent??1;
   for(const k of ['allOrbitMultiplier','orbitFactors','orbitSpeeds','displayFactorGroups','initialEnergy','clickMultiplier','lateBatch','unboundedLateBuy'])if(higherEffects[k]!==undefined)options[k]=higherEffects[k];
   options.priceExponent+=(higherEffects.priceExponent??1)-1;
   options.conjunctionMultiplier*=higherEffects.conjunctionMultiplier??1;
   options.conjunctionChargeMultiplier*=higherEffects.conjunctionChargeMultiplier??1;
   options.conjunctionDurationBonus+=higherEffects.conjunctionDurationBonus??0;
   options.autoTouchRate+=higherEffects.autoTouchRate??0;
   options.overdriveBonus+=higherEffects.overdriveBonus??0;
   options.milestonePassiveFraction+=higherEffects.passiveFractionBonus??0;

 }
 return options;
 };
 globalThis.OGSupernovaProgression=Object.freeze({milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,progressTimeFlow,capRawOf,novaEnergyLog,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,novaOptimalBeforeBreach,novaWaitCode,novaOptimalAfterBreach,challengeRecommended,rewardAt,startingDust,coreBoost,elementEnergy,elementEffect,effectOf,elementRatio,costs,effects,maxLevel,elementOrder,elementRequirements,elementLock,synthesize,buyElements,initial,lowerOptions});
};
globalThis.OGInstallSupernovaProgression();
