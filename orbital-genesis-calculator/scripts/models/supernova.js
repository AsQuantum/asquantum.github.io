/* III: research model; cap gates and independently resumable lower production. */
globalThis.OGInstallSupernova=function(){
'use strict';
const W=OGWide;
if(!globalThis.OGSupernovaProgression&&typeof require==='function')require('./supernova-progression.js');
const {milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,progressTimeFlow,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,challengeRecommended,rewardAt,startingDust,coreBoost,costs,effects,maxLevel,elementLock,synthesize,initial,lowerOptions}=OGSupernovaProgression;
const isEarlyUniverse=({universeMode,startPreset,route}={})=>!!route||universeMode==='primordial'||['primordial','full-map','start'].includes(startPreset);
// Explicit timeFlow is an external clock for controlled replay tests; only the default is scoped.
// The primordial universe ends at the first Genesis. This is a read-only
// threshold, not the V+ runtime or a source of production bonuses.
function primordialGenesis(frame){
 const requirementLog=1000,peak=W.max(W.max(frame?.peak??0,frame?.prePurchaseEnergy??0),frame?.totalPeak??0);
 const progress=Math.max(0,Math.min(1,Number(W.div(W.logValue(W.max(1,peak)),requirementLog))));
 return {requirementLog,progress,ready:progress>=1&&frame?.challenge==null&&!(frame?.blackhole?.trial>=0)};
}
const defaultBaseFlow=({universeMode,startPreset,route,lateProfile}={})=>universeMode==='normal'||['normal-full','normal-inherited','normal-nature'].includes(startPreset)||lateProfile?1:2.53;
function simulate({seconds=300,timeFlow,capStart=50,growth=1.02,achievements=0,achievementMultiplier=1,achievementEffects=null,policy='cap',autoElements=true,factoryElements=false,autoChallenges=true,gameNova=true,automation=null,autoCollapse=true,autoStars=true,fromStart=false,startPreset=null,universeMode=null,resume=null,resetFrom=null,initialState=null,higherEffects=null,stopCondition=null,stopEnergyLog=null,fastTiming=true,acceleratedCycles=false,onCycleAnchor=null,finishSegment=false,compact=false,routeSampleSeconds=0,manual=null,manualPurchases=[],manualResets=[],onPurchaseBoundary=null,route=null,blackholeEnabled=!!automation?.blackhole,blackholeInitial=null,researchChoices=null}={}){
 timeFlow??=defaultBaseFlow({universeMode,startPreset,route});
 if(isEarlyUniverse({universeMode,startPreset,route})){higherEffects=null;achievements=0;achievementMultiplier=1;achievementEffects=OGOrbitProduction.normalizeAchievement();}
 else achievementEffects=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});
 const points=[],events=[],prev=resume||{...initial({capStart,fromStart,startPreset}),...initialState},state={...prev,totalEarnedDust:W.max(0,prev.totalEarnedDust??prev.earned??0),totalPeak:W.max(prev.totalPeak??0,prev.peak??0),totalCollapses:prev.totalCollapses??prev.rounds??0,lifeBestCollapseLog:prev.lifeBestCollapseLog??(fromStart?0:null),collapseLayerTotal:prev.collapseLayerTotal??0,levels:{...prev.levels},completedChallenges:[...prev.completedChallenges],starNodes:[...(prev.starNodes??prev.nodes??nodes)],starPrevious:[...(prev.starPrevious??prev.previous??nodes)]};
 state.totalSingularities=prev.totalSingularities??prev.blackhole?.singularities??blackholeInitial?.singularities??0;
 state.lifeSingularities=prev.lifeSingularities??prev.blackhole?.lifeSingularities??blackholeInitial?.lifeSingularities??state.totalSingularities;
 // Primordial is a universe preset, not a fresh lifetime save. Its career prerequisite is already satisfied.
 if(isEarlyUniverse({universeMode,startPreset,route}))state.lifeSingularities=W.max(1,state.lifeSingularities);
 const BH=globalThis.OGBlackHole,ivEnabled=!route&&!!BH&&(blackholeEnabled||!!prev.blackhole?.born);
 const bh=ivEnabled?{...BH.defaults(),born:false,energyPeak:0,singularityGameAge:0,bestSingularityGameTime:null,novaSinceSingularity:0,trialGameAge:0,...blackholeInitial,...prev.blackhole}:null;
 if(bh){if(fromStart&&state.lifeBestCollapseLog!==null){bh.lifeGeneses??=0;bh.lifeSingularities??=state.lifeSingularities;bh.singularityLayerTotal??='0';}if(isEarlyUniverse({universeMode,startPreset,route}))bh.lifeSingularities=state.lifeSingularities;bh.levels=[...bh.levels];bh.research1=[...bh.research1];bh.research2=[...bh.research2];bh.trials=[...bh.trials];bh.researchChoices=BH.normalizeResearchChoices(researchChoices??bh.researchChoices);bh.baseMassBonus=bh.baseMassBonus??bh.massBonus??1;}
 const ivAuto={...automation?.blackhole,fastBurst:!!automation?.initial?.fastBurst,initialBuy:!!automation?.initial?.blackholeBuy};
 const bhEffects=()=>bh?bh.born?BH.effects(bh):BH.horizonUnlocked(bh)?null:{energyHardCap:Number.MAX_VALUE}:null;
 const combinedEffects=()=>{const b=bhEffects(),a=higherEffects;if(!b)return a;if(!a)return b;return {...a,...b,energyFactors:[...(a.energyFactors||[]),...(b.energyFactors||[])],timeFactors:[...(a.timeFactors||[]),...(b.timeFactors||[])],speedFactors:[...(a.speedFactors||[]),...(b.speedFactors||[])],novaRewardMultiplier:W.mul(a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:a.energyHardCap==null?(b.energyHardCap??null):b.energyHardCap==null?a.energyHardCap:W.cmp(a.energyHardCap,b.energyHardCap)<=0?a.energyHardCap:b.energyHardCap}};
 const updateMassBonus=()=>{if(bh)bh.massBonus=W.mul(bh.baseMassBonus,OGSupernovaProgression.effectOf(state.levels,'U'))};
 updateMassBonus();
 let novaStart=-(prev.novaAge||0),novaGameAgeBase=prev.novaGameAge??(prev.novaAge||0)*timeFlow,novaGameAnchor=0;state.bestNovaGameTime=prev.bestNovaGameTime??(prev.bestNovaTime==null?null:prev.bestNovaTime*timeFlow);
 // The cycle timer uses base game time, independent of production/cap bonuses. Real age remains for resume.
 const novaGameAgeAt=t=>Math.max(0,novaGameAgeBase+baseSpan(t-novaGameAnchor));
 // Only a completed supernova writes a permanent milestone record.
 state.milestoneRecord=state.record;
 let lower=resume?{...resume}:null,time=0,limit=false,halt='',acceleratedPeak=0,acceleratedCount=0;
 const baseStep=OrbitalModel.dt/timeFlow,requestedTicks=Math.floor(Math.max(0,seconds)/baseStep+1e-10);let elapsedTicks=0;const baseSpan=seconds=>Math.round(seconds/baseStep)*OrbitalModel.dt;let capBase=OGSupernovaProgression.capRawOf(state),capTime=0,waiting=resume?.waiting||false;
 const clockFactors=()=>[...(higherEffects?.timeFactors||[]),...(bh?.born?BH.timeFactors(bh):[])];
 const productionFlow=factors=>W.mul(1,state.challenge!==7&&state.starNodes.includes(28)?1.25:1,OGSupernovaProgression.effectOf(state.levels,'Ar'),state.completedChallenges.includes(5)?1.2:1,factors.reduce((v,[,x])=>W.mul(v,x),1));
 const flow=factors=>W.mul(timeFlow,productionFlow(factors));
 // Integrate the independent nova progress clock at each segment.
 const initialFactors=clockFactors();
 let capFlow=progressTimeFlow(productionFlow(initialFactors),initialFactors);
 // Challenge persistence clock follows base game time, not production multipliers.
 let challengeAgeBase=prev.challengeGameAge??0,challengeAnchor=0;
 const challengeAgeAt=t=>state.challenge===null?0:Math.max(0,challengeAgeBase+baseSpan(t-challengeAnchor));
 const goalAt=t=>challengeGoalExponent(state.challenge,challengeAgeAt(t));
 const resetChallengeClock=()=>{challengeAgeBase=0;challengeAnchor=time};
 const rawCap=t=>{const base=Math.max(40,capBase),top=nextGate(state.completedChallenges)+16;return base>=top?base:capAt(baseSpan(t-capTime),capFlow,base,growth,top)};
 const cap=t=>Math.max(50,Math.min(nextGate(state.completedChallenges),rawCap(t)));
 const reserve=t=>Math.max(0,rawCap(t)-cap(t));
 const advanceCap=()=>{capBase=rawCap(time);capTime=time;state.cap=cap(time);state.capRaw=rawCap(time);state.capReserve=reserve(time)};

 const lowerOpts=()=>({...lowerOptions(state,{automation,timeFlow,achievements,achievementMultiplier,achievementEffects,higherEffects:combinedEffects()}),dustCeiling:offset=>cap(time+offset),collapseHistory:state.lifeBestCollapseLog===null?null:{lifeCollapses:Number(state.totalCollapses),lifeBestCollapseLog:state.lifeBestCollapseLog,completed:state.completedChallenges.length,novaUnlocked:unlocked('nova')},collapseLayerTotal:state.collapseLayerTotal});
 const child=OGProgression.childDriver(OrbitalModel.simulate,lowerOpts);
 // All new/reset production rounds start with the same base energy.
 const syncPeak=f=>{if(bh){
  const peak=W.logValue(W.max(1,f?.peak??0)),age=f?.roundGameTime??0;
  if(W.cmp(peak,BH.HORIZON_LOG)<0)bh.horizonAt=null;
  else if(bh.horizonAt==null||age<bh.horizonAt)bh.horizonAt=age;
  bh.energyPeak=peak;bh.energy=W.logValue(W.max(1,f?.energy??0));
 }return f};
 const reset=()=>syncPeak(child.reset(lower??resetFrom));
 // Full late profile: directly observed across nova and singularity, not Genesis/Freeze.
 const higherResetUpgrades=()=>higherEffects?.retainOrbitUpgradesOnHigherReset?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
 const novaReward=(peak,ceiling,record=state.milestoneRecord)=>ceiling<40||W.cmp(peak,1e40)<0?0:rewardAt(peak,ceiling,record,state.levels,state.starNodes,OGOrbitProduction.novaMultiplier(achievementEffects,higherEffects?.novaRewardMultiplier??1,bh?.born?BH.novaMultiplier(bh):1));
 const iv=BH?.cyclePolicy(bh,{challenge:()=>state.challenge,allGatesOpen:()=>gates.every((_,i)=>state.completedChallenges.includes(i)),goldLevel:()=>state.levels.Au||0,initialEnabled:()=>!!automation?.initial?.singularity,gameEnabled:()=>!!ivAuto.singularity,novaEnabled:()=>autoNova(),timeFlow});
 const ivPeak=iv?.peak??(f=>W.log(W.max(1,f?.peak??0)));
 const ivReward=iv?.reward??(()=>null),ivReady=iv?.ready??(()=>false);
 const firstNovaPending=iv?.firstPending??(()=>false);
 // Recommendation and reward use the effective peak; a wait condition uses the current energy separately.
 const novaPeak=f=>f?.peak??0;
 const novaCycleOpen=b=>!!b?.born&&BH.horizonUnlocked(b)&&W.cmp(b.singularities??0,0)>0&&W.cmp(b.novaSinceSingularity??0,1)<0;
 const novaWaitContext=(f,b)=>{
  if(!b||!f||state.challenge!==null||b.trial>=0)return null;
  const peak=ivPeak(f,b),currentEnergyLog=W.logValue(W.max(1,f.energy??0)),roundGameAge=f.roundGameTime??0,breached=BH.horizonUnlocked(b),localSingularities=Number(b.singularities??0),novaSinceSingularity=Number(b.novaSinceSingularity??0),canSingularity=W.cmp(peak,BH.HORIZON_LOG)>=0;
  return {breached,localSingularities,novaSinceSingularity,singularityAutoOff:BH.singularityAutoUnlocked(b)&&!iv.enabled(b),novaFirst:false,canSingularity,nearHorizon:!breached&&!canSingularity&&W.cmp(peak,BH.HORIZON_LOG-3)>=0,roundHorizon:canSingularity,roundGameAge,horizonAt:b.horizonAt,currentEnergyLog,singularityRecommended:breached&&localSingularities>0&&novaSinceSingularity<1&&canSingularity&&W.cmp(currentEnergyLog,BH.HORIZON_LOG)<0&&iv.recommended(f,0,b)};
 };
 const waitCode=(ctx,automatic)=>ctx?OGSupernovaProgression.novaWaitCode(automatic?ctx:{...ctx,singularityAutoOff:false}):0;
 const waitForSingularity=(f,b=bh)=>waitCode(novaWaitContext(f,b),true)!==0;
 const novaDecision=(f,at,b,automatic,gain,hold)=>{
  if(!f||state.challenge!==null||b?.trial>=0||W.cmp(gain,1)<0)return false;
  if(b?.born&&BH.horizonUnlocked(b)&&W.cmp(b.singularities??0,0)>0)
   return OGSupernovaProgression.novaOptimalAfterBreach({peak:novaPeak(f),cap:cap(at),gameAge:novaGameAgeAt(at),gain,localSingularities:Number(b.singularities),novaSinceSingularity:Number(b.novaSinceSingularity??0),waitCode:hold,singularityGameAge:b.singularityGameAge??0,currentEnergyLog:W.logValue(W.max(1,f.energy??0)),automatic});
  return hold===0&&OGSupernovaProgression.novaOptimalBeforeBreach({peak:novaPeak(f),cap:cap(at),gameAge:novaGameAgeAt(at),roundGameAge:f.roundGameTime??0,record:state.record,lifeCount:state.record>=40?W.max(1,state.novaCount):state.novaCount,gain,cumulative:state.earnedCores??0,automatic});
 };
 const novaAtRecommendation=(f,at=time,b=bh)=>{
  if(!f||state.challenge!==null||b?.trial>=0)return false;
  const gain=novaReward(novaPeak(f),cap(at));return W.cmp(gain,1)>=0&&novaDecision(f,at,b,true,gain,waitCode(novaWaitContext(f,b),true));
 };
 const enrich=(f,offset,b=bh)=>{const at=offset+f.time,c=cap(at),mr=state.milestoneRecord,gain=novaReward(f.peak,c,mr),ctx=W.cmp(gain,1)>=0?novaWaitContext(f,b):null,hold=waitCode(ctx,true),manualHold=ctx?.singularityAutoOff?waitCode(ctx,false):hold;return {...f,time:at,starNodes:[...state.starNodes],starPrevious:[...state.starPrevious],cores:state.cores,earnedCores:state.earnedCores??0,record:state.record,milestoneRecord:mr,cap:c,capRaw:rawCap(at),capFloor:state.capFloor??0,capReserve:reserve(offset+f.time),nextGate:nextGate(state.completedChallenges),novaReward:gain,capReward:novaReward(10**c,c,mr),novaCount:state.novaCount,lifeSingularities:state.lifeSingularities,totalCollapses:state.totalCollapses,lifeBestCollapseLog:state.lifeBestCollapseLog,novaAge:Math.max(0,offset+f.time-novaStart),bestNovaTime:state.bestNovaTime??null,novaGameAge:novaGameAgeAt(offset+f.time),bestNovaGameTime:state.bestNovaGameTime??null,atCap:atMovingGate(novaPeak(f),c),novaRecommended:novaDecision(f,at,b,false,gain,manualHold),autoNovaRecommended:novaDecision(f,at,b,true,gain,hold),autoNovaHoldCode:autoNova()?(state.challenge!==null?1:b?.trial>=0?2:hold):0,manualNovaHoldCode:manualHold,...(b||state.totalSingularities?{totalSingularities:state.totalSingularities}:{}),...(b?{initialSingularityAvailable:iv.firstAvailable(f,b),firstAutoNovaPending:iv.firstPending(b),waitingSingularity:hold!==0,waitingFirstSingularity:hold===4,waitingHorizon:[4,5,6,10].includes(hold),followNovaPending:novaCycleOpen(b),climbingGenesis:hold===8,darkMatter:Number(b.dm)<1e300?Number(b.dm):b.dm,blackhole:iv.snapshot(f,state.cores,b)}:{}),waiting,challenge:state.challenge,challengeGameAge:challengeAgeAt(at),challengeGoalExponent:goalAt(at),completedChallenges:[...state.completedChallenges],levels:{...state.levels},coreBoost:coreBoost(state.cores,state.levels,state.record)}};
 const event=(kind,extra={})=>events.push({time,kind,...extra});
 const useInitialFallback=automation?.initialFallback;const unlocked=kind=>OrbitalModel.automationUnlocked(kind,state.milestoneRecord,state.starNodes,0,state.novaCount);const autoNova=()=>!route&&(unlocked('nova')?gameNova:policy==='cap');const collapseEnabled=()=>useInitialFallback?(unlocked('collapse')?automation.collapse:autoCollapse):autoCollapse;const starsEnabled=()=>route?false:useInitialFallback?(unlocked('stars')?automation.stars:autoStars):autoStars;const elementsEnabled=()=>route?false:useInitialFallback?(unlocked('elements')?autoElements:factoryElements):factoryElements||(autoElements&&unlocked('elements'));
 // Source PrestigeCondition: suppress auto-collapse as soon as Nova is actually available, regardless of the Auto-Nova switch.
 const waitForNova=(f=lower)=>!!f&&!route&&state.challenge===null&&!(bh?.trial>=0)&&W.cmp(novaReward(novaPeak(f),cap(time)),1)>=0;
 const autoNovaReady=(f,at=time)=>autoNova()&&novaAtRecommendation(f,at);
 if(!collapseEnabled()||!waitForNova())waiting=false;
 // A case supplies only collapse thresholds and ordered manual purchases. Production stays in this loop.
 const routeStage=()=>route?.[state.rounds];
 const routeReady=f=>{const r=routeStage();return !!r&&W.cmp(f.reward,r.minimumReward??1)>=0&&W.cmp(W.add(f.dust,f.reward),r.bought.reduce((sum,i)=>sum+OG_STAR_DATA.cost[i],0))>=0;};
 const buyStars=()=>{if(!starsEnabled()||state.challenge===7)return false;let changed=false,pick;while((pick=OrbitalModel.nextStar({nodes:state.starNodes}))&&W.cmp(state.dust,pick.cost)>=0){state.dust=W.sub(state.dust,pick.cost);state.starNodes.push(pick.i);changed=true}if(changed&&lower)lower={...lower,nodes:[...state.starNodes],dust:state.dust};return changed;};
 // Reset transactions are shared by manual, automatic, case and challenge paths.
 const creditCollapse=()=>{
  const gain=lower.reward;
  state.bestCollapseGameTime=OrbitalModel.bestCollapseTime(lower);
  state.dust=W.add(lower.dust,gain);state.earned=W.add(lower.earned,gain);state.totalEarnedDust=W.add(lower.totalEarnedDust,gain);
  state.collapseLayerTotal=W.add(lower.collapseLayerTotal??state.collapseLayerTotal,gain);state.rounds=W.intAdd(lower.rounds,1);state.totalCollapses=W.intAdd(state.totalCollapses,1);if(state.lifeBestCollapseLog!==null)state.lifeBestCollapseLog=Math.max(state.lifeBestCollapseLog,OGSourcePrestige.effectiveLog(W.log(lower.peak)));return gain;
 };
 const collapse=()=>{
  const gain=creditCollapse();buyStars();state.starPrevious=[...state.starNodes];
  const kept=(milestoneEffects(state.milestoneRecord).retainUpgrades||state.starNodes.includes(13))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  lower=syncPeak(child.reset(lower,{retained:kept}));waiting=false;event('collapse',{gain});return gain;
 };
 const purchaseRouteStars=stage=>{const purchased=[];for(const i of stage.bought){const q=OrbitalModel.manualAction(lower,'star',i);if(!q)throw Error('Invalid scripted star purchase: '+i);lower=q;state.starNodes=[...q.nodes];state.dust=q.dust;purchased.push(i);event('star',{node:i})}lower=child.resume(lower);return purchased};
 // Cost and level limit evaluated once per eligible candidate. Stable first-min selection.
 const autoBuy=()=>{if(elementsEnabled())OGSupernovaProgression.buyElements(state)};
 const nova=()=>{if(!lower||state.challenge!==null||bh?.trial>=0)return false;const gain=novaReward(lower.peak,cap(time));if(W.cmp(gain,1)<0)return false;const settlementEnergy=lower.peak,oldMilestones=milestoneEffects(state.milestoneRecord);advanceCap();buyStars();/* Inheritance is decided using the record BEFORE this settlement. */if(!oldMilestones.retainStars&&!(bh?.born&&bh.research1.includes(1))){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];state.record=Math.max(state.record,milestoneProgress(settlementEnergy,cap(time)));state.milestoneRecord=state.record;state.cores=W.add(state.cores,gain);state.earnedCores=W.floor(W.add(state.earnedCores??0,gain));if(bh?.born){bh.novaSinceSingularity=W.intAdd(bh.novaSinceSingularity,1);if(ivAuto.feed&&BH.voidAutomationUnlocked(bh,1)){const amount=W.fromLogValue(W.logValue(BH.autoFeedAmount(bh,state.cores))),fed=W.cmp(state.cores,amount)<0?state.cores:amount;if(BH.captureCores(bh,fed)){state.cores=W.sub(state.cores,fed);event('autoFeed',{gain:fed})}}}state.novaCount=W.intAdd(state.novaCount,1);const age=Math.max(0,time-novaStart);state.bestNovaTime=state.bestNovaTime==null?age:Math.min(state.bestNovaTime,age);const gameAge=novaGameAgeAt(time);state.bestNovaGameTime=state.bestNovaGameTime==null?gameAge:Math.min(state.bestNovaGameTime,gameAge);novaGameAgeBase=0;novaGameAnchor=time;novaStart=time;waiting=false;updateMassBonus();const dustBeforeReset=state.dust;state.dust=startingDust(dustBeforeReset,state.levels,higherEffects?.initialDust??0);/* OGEngine.function_68 assigns the wallet; neither retained nor starting dust is earned income. */const inheritedDust=startingDust(dustBeforeReset,{Si:0}),siliconTopUp=W.sub(state.dust,inheritedDust);state.earned=state.dust;const initialDust=state.dust;state.rounds=0;state.collapseLayerTotal=0;state.bestCollapseGameTime=null;lower=syncPeak(child.reset({...lower,overdriveCharge:0},{retained:higherResetUpgrades()}));buyStars();event('supernova',{gain,retainedStars:oldMilestones.retainStars,settlementEnergy,dustBeforeReset,initialDust,inheritedDust,siliconTopUp});return true};
 const singularity=(reservedGain=null)=>{
  if(!bh||!lower||state.challenge!==null||bh.trial>=0)return false;
  const gain=reservedGain??ivReward(lower);if(gain===null)return false;
  const followedWait=waitForSingularity(lower),wasBorn=bh.born,keep=BH.singularityRetention(bh);
  advanceCap();BH.settleSingularity(bh,gain,state.cores,followedWait);state.totalSingularities=W.intAdd(state.totalSingularities,1);state.lifeSingularities=W.intAdd(state.lifeSingularities,1);
  state.cores=0;if(!keep.stars){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];
  if(!keep.elements)state.levels=Object.fromEntries(Object.keys(state.levels).map(k=>[k,0]));
  state.dust=startingDust(lower.dust,state.levels,higherEffects?.initialDust??0);state.earned=state.dust;state.rounds=0;state.collapseLayerTotal=0;state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
  waiting=false;
  novaStart=time;novaGameAgeBase=0;novaGameAnchor=time;updateMassBonus();lower=syncPeak(child.reset(lower,{retained:higherResetUpgrades()}));event('singularity',{gain,first:!wasBorn});
   if(!wasBorn&&BH.automate(bh,{...ivAuto,burst:false,fastBurst:false})){updateMassBonus();lower=child.resume(lower);event('bhAutomation');}
   return true
 };
 // Manual and automatic singularities reset independently; the next tick can recover a Nova.
 const autoSingularity=()=>{if(!ivReady(lower))return false;return singularity(ivReward(lower))};
 const autoSettleNova=()=>nova();
 const trialGoals=BH?.trialGoals??[];
 const trialAvailable=i=>BH?.trialAvailable(bh,i,state.challenge)??false;
 const enterTrial=i=>{if(!trialAvailable(i))return false;advanceCap();bh.trial=i;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event('horizonTrialStart',{trial:i});return true};
 const leaveTrial=complete=>{if(!bh||bh.trial<0)return false;const i=bh.trial;if(complete&&W.log(lower.peak)<trialGoals[i])return false;if(complete&&!bh.trials.includes(i))bh.trials.push(i);advanceCap();bh.trial=-1;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event(complete?'horizonTrial':'horizonTrialExit',{trial:i});return true};
 const autoTrial=()=>{if(!BH?.voidAutomationUnlocked(bh,0)||firstNovaPending()||!ivAuto.trials)return false;const i=BH.recommendedTrial(bh,state.challenge,ivPeak(lower));return i>=0&&enterTrial(i)};
 const canChallenge=(i,at=time,retry=false)=>Number.isInteger(i)&&i>=0&&i<gates.length&&goals[i]!==null&&(retry||!state.completedChallenges.includes(i))&&state.challenge===null&&!(bh?.trial>=0)&&cap(at)>=unlocks[i]&&(retry||state.milestoneRecord>=40);
 // Initial challenge automation follows the displayed recommendation, not mere unlock.
 // Initial challenge takeover is simulator-only. Do not enter an anomaly with a freshly reset core/element economy before the next enabled Nova.
 const autoChallengeReady=(i,at=time)=>!(bh?.born&&autoNova()&&W.cmp(bh.novaSinceSingularity??0,1)<0&&!BH.singularityRetention(bh).elements)&&canChallenge(i,at)&&challengeRecommended(i,cap(at),state.completedChallenges,state.challenge);
 const enter=(i,retry=false)=>{
  if(!canChallenge(i,time,retry))return false;
  advanceCap();waiting=false;state.challenge=i;resetChallengeClock();
  state.dust=lower?.dust??state.dust;state.earned=lower?.earned??state.earned;
  lower=reset();event('challengeStart',{challenge:i});return true;
 };
 const exitChallenge=()=>{
  if(state.challenge===null)return false;
  state.challenge=null;resetChallengeClock();lower=reset();event('challengeExit');return true;
 };
 const completeChallenge=()=>{
  if(state.challenge===null)return false;
  advanceCap();const done=state.challenge;
  if(!state.completedChallenges.includes(done))state.completedChallenges.push(done);
  state.challenge=null;resetChallengeClock();const gain=collapse();event('challenge',{challenge:done,gain});
  return true;
 };
 if(!lower)lower=reset();else syncPeak(lower);

 if(!resume||manual)autoBuy();updateMassBonus();
 const pendingPurchases=OGProgression.uniquePurchases(manualPurchases);
 const pendingResets=OGProgression.selectManualResets(manualResets).filter(q=>q.kind!=="freeze"&&(q.kind!=="genesis"||isEarlyUniverse({universeMode,startPreset,route})));
 const resetAttempts=[];
  const commands={
  element:({symbol})=>{if(synthesize(state,symbol))event('element',{symbol})},
  lower:({action:k,index})=>{
   if(k==='collapse'&&state.challenge===null&&W.cmp(lower.reward,0)>0){collapse();return}
   if(k==='collapse'||k==='star'&&state.challenge===7||(k==='well'||k==='wellMax')&&state.challenge===0||k==='conjunction'&&state.challenge===3)return;
   const q=OrbitalModel.manualAction(lower,k,index);if(!q)return;
   const hardCap=combinedEffects()?.energyHardCap;if(hardCap!=null){if(W.cmp(q.energy,hardCap)>0)q.energy=hardCap;if(W.cmp(q.peak,hardCap)>0)q.peak=hardCap;q.totalPeak=W.max(lower.totalPeak??0,q.peak)}
   q.prePurchaseEnergy=q.energy;lower=q;if(k==='star')state.starNodes=[...q.nodes];
   state.dust=q.dust;state.earned=q.earned;state.totalEarnedDust=q.totalEarnedDust??q.earned;state.totalPeak=W.max(state.totalPeak,q.totalPeak??q.peak);event('lower',{action:k,...(k==='touch'?{gain:q.autoTouchEnergy}: {})});
  },
  supernova:()=>nova(),
  singularity:()=>singularity(),
  bhUpgrade:({index})=>{if(bh?.born&&BH.buyUpgrade(bh,index))event('bhUpgrade',{index})},
  bhResearch:({tier,index})=>{if(bh?.born&&BH.buyResearch(bh,tier,index))event('bhResearch',{tier,index})},
  bhFeed:()=>{if(bh?.born){bh.cores=BH.storeLog(W.logValue(state.cores));if(BH.feed(bh)){state.cores=0;event('bhFeed')}}},
  bhBurst:()=>{if(bh?.born&&BH.burst(bh))event('bhBurst')},
  bhTrial:({index})=>enterTrial(index),bhTrialExit:()=>leaveTrial(false),bhTrialFinish:()=>leaveTrial(true),
  bhRedefine:()=>{if(BH?.redefine(bh))event('bhRedefine')},

  challenge:({index})=>enter(index,true),
  exit:exitChallenge
 };
 if(manual){advanceCap();OGProgression.dispatch(commands,manual);updateMassBonus();if(bh?.born)lower=child.resume(lower)}

 points.push({...enrich({...lower,time:0},0),event:events.at(-1)?.kind});
 const energyStop=f=>stopEnergyLog!==null&&state.challenge===null&&(!bh||bh.trial<0)&&W.cmp(W.logValue(W.max(1,f.peak)),stopEnergyLog)>=0;
 const stoppedByParent=frame=>energyStop(frame)||!!stopCondition?.(frame);
 if(stoppedByParent(points.at(-1)))return {points,events,elapsed:time,limit,halt:'external',resetAttempts};
 while(elapsedTicks<requestedTicks){
   if(route&&state.starNodes.length===nodes.length){halt='complete';break}
   // Optional stable-cycle map; detached state, fallback on unsupported branches.
   if(OGProgression.LEGACY_CYCLE_ENABLED&&acceleratedCycles&&compact&&globalThis.OGAcceleratedCycle&&timeFlow===1&&Number.isFinite(stopEnergyLog)&&!stopCondition&&!manual&&!pendingResets.length&&!route&&higherEffects&&bh?.born&&bh.singularityGameAge===0&&requestedTicks-elapsedTicks>=40&&autoNova()&&ivAuto.singularity&&ivAuto.feed&&elementsEnabled()&&!collapseEnabled()&&state.challenge===null&&bh.trial<0&&state.rounds===0&&state.starNodes.length===37&&state.completedChallenges.length===8&&bh.levels[1]===10&&bh.levels[2]===10&&bh.remaining>2&&Object.values(state.levels).every(Number.isSafeInteger)&&lower.purchases.every(Number.isSafeInteger)&&Number.isSafeInteger(lower.gravity)&&Number.isFinite(bh.mass)&&Number.isFinite(bh.swallowed)){
    let fast=null;
    try{
     const anchor=enrich({...lower,time:0},time);
     if(onCycleAnchor)try{onCycleAnchor(anchor,time)}catch{}
     fast=OGAcceleratedCycle.solve(anchor,{automation,achievements,achievementMultiplier,achievementEffects},{goal:stopEnergyLog,higherEffectsResolved:higherEffects,ceilingGrowth:growth})
    }catch{}
    if(fast?.ok&&W.cmp(W.logValue(W.max(1,fast.peak)),stopEnergyLog)<0){
     const x=fast.next,start=time;
     if(W.cmp(fast.feed,0)>0)events.push({time:start+.05,kind:'autoFeed',gain:fast.feed});
     events.push({time:start+.05,kind:'supernova',...fast.novaDetails},{time:start+2,kind:'singularity',gain:fast.gain,first:false});
     // The cycle ends with a singularity; lower-layer fastest times are cleared.
     state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
     for(const k of ['dust','earned','totalEarnedDust','totalPeak','rounds','cores','earnedCores','novaCount','totalSingularities','levels','starPrevious'])state[k]=x[k];
     Object.assign(bh,x.blackhole);lower=x;
     time=start+2;elapsedTicks+=40;capBase=x.capRaw;capTime=time;advanceCap();novaStart=time;novaGameAnchor=time;novaGameAgeBase=0;waiting=false;
     acceleratedPeak=W.max(acceleratedPeak,fast.peak);acceleratedCount++;
     points.push({...enrich({...lower,time:0},time),event:'singularity'});continue;
    }
   }
   // Calculate from a single committed tick-start state.
   const goal=goalAt(time),i=gates.findIndex((_,i)=>!state.completedChallenges.includes(i));
   advanceCap();const factors=clockFactors(),segmentFlow=flow(factors);capFlow=progressTimeFlow(productionFlow(factors),factors);
   const remainingSeconds=Math.max(0,requestedTicks-elapsedTicks)*baseStep;
   const segmentSeconds=Math.min(baseStep,remainingSeconds);if(segmentSeconds<=0)break;
   const requests=pendingPurchases.splice(0),resets=pendingResets.splice(0),lowerRequests=requests.filter(x=>x.kind==='lower'&&['orbit','allOrbits','upgrade','well','wellMax'].includes(x.action));
   // All production is settled before the first purchase. IV consumes the
   // same tick-start coefficients, even when its phase crosses a boundary.
   const beforePurchases=bh?span=>{
    if(bh.born)BH.advanceShared(bh,span,timeFlow,segmentFlow);
    bh.singularityGameAge+=span*timeFlow;if(bh.trial>=0)bh.trialGameAge+=span*timeFlow;
   }:null;
   const r=child.advance(lower,segmentSeconds,null,{sampleEveryTick:true,purchaseRequests:lowerRequests,beforePurchases});
   if(r.elapsed<=0){halt=r.stopped?'numeric':'no-progress';limit=!!r.stopped;break}
   lower=r.points.at(-1);syncPeak(lower);
   elapsedTicks+=Math.round(r.elapsed/baseStep);time=elapsedTicks*baseStep;advanceCap();challengeAgeBase=challengeAgeAt(time);challengeAnchor=time;
   state.dust=lower.dust;state.earned=lower.earned;state.totalEarnedDust=lower.totalEarnedDust;state.totalPeak=lower.totalPeak;state.rounds=lower.rounds;state.collapseLayerTotal=lower.collapseLayerTotal??state.collapseLayerTotal;
   // Purchase boundary: lower manual FIFO, lower automatic, then II/III/IV.
   for(const q of r.purchaseResults??[])event('lower',{action:q.action,index:q.index,requestId:q.requestId});
   const prePurchase=lower.prePurchaseEnergy;
    const dispatchPurchases=filter=>{
     for(const q of requests.filter(filter)){
      const before=events.length;OGProgression.dispatch(commands,q);
      for(let j=before;j<events.length;j++){events[j].requestId=q.requestId;if(q.index!=null)events[j].index=q.index;}
     }
    };
    dispatchPurchases(q=>q.kind==='lower'&&q.action==='star');
    const starsBought=buyStars();if(starsBought)event('star');
    dispatchPurchases(q=>q.kind==='element');
    if(elementsEnabled())autoBuy();updateMassBonus();
    dispatchPurchases(q=>q.kind==='bhUpgrade'||q.kind==='bhResearch');
    const blackholeBought=bh?.born&&BH.automate(bh,{...ivAuto,burst:false,fastBurst:false});
    if(blackholeBought)event('bhAutomation');
    for(const e of onPurchaseBoundary?.(requests,time)??[])event(e.kind,e);
   lower={...lower,prePurchaseEnergy:prePurchase};
   const settled=enrich({...lower,time:0},time);
   if(points.length&&Math.abs(points.at(-1).time-time)<1e-8)points[points.length-1]=settled;else if(!route||!routeSampleSeconds||settled.recommended!==points.at(-1).recommended||time-points.at(-1).time>=routeSampleSeconds-1e-8||elapsedTicks===requestedTicks)points.push(settled);
   // Record the parent boundary from the produced state before a manual
   // reset clears the lower peak. A forecast stop is not a failed command.
   const parentReached=stoppedByParent(settled);
    const deferParent=parentReached&&energyStop(settled)&&!stopCondition;
    const finishParent=()=>{if(deferParent){halt="external";return true}return false};
  // Manual requests are consumed exactly once per completed tick, even on failure.
  const manualExecuted=new Set();
  for(const q of resets){
   const before=events.length;
   if(q.kind==='genesis'){
    if(primordialGenesis(settled).ready)event('primordialGenesis');
   }else if(q.kind!=='bhBurst'||bh?.born&&!BH.awaitingLocalSingularity(bh))OGProgression.dispatch(commands,q);
   const success=events.length>before;
   resetAttempts.push({kind:q.kind,action:q.action,requestId:q.requestId,time,success});
   if(success){
    manualExecuted.add(q.kind==='lower'?q.action:q.kind);
    for(let j=before;j<events.length;j++){
      if(q.kind==='singularity'&&events[j].kind!=='singularity')continue;
      events[j].requestId=q.requestId;
     }
     if(events.slice(before).some(e=>e.kind==='supernova'))manualExecuted.add('supernova');
    if(q.kind!=='genesis'){updateMassBonus();if(bh?.born)lower=child.resume(lower);}
    points.push({...enrich({...lower,time:0},time),event:events.at(-1)?.kind});
    if(q.kind==='genesis')break;
   }
  }
  if(manualExecuted.has('genesis')){limit=true;halt='primordialGenesis';break}
  // Genesis energy boundaries defer until lower automation settles. The parent
  // observes both the produced and post-manual snapshots at this tick.
  if(parentReached&&!deferParent){halt='external';break}
  if(!manualExecuted.has('singularity')&&autoSingularity()){points.push({...enrich({...lower,time:0},time),event:'singularity'});if(finishParent())break;continue}
  if(bh?.born&&bh.trial>=0&&W.log(lower.peak)>=trialGoals[bh.trial]){leaveTrial(true);points.push({...enrich({...lower,time:0},time),event:'horizonTrial'});if(finishParent())break;continue}
  if(bh?.born&&BH.automate(bh,{...ivAuto,upgrades:false,research:false,initialBuy:false,...(manualExecuted.has("bhBurst")?{burst:false,fastBurst:false}:{})})){event('bhAutomation');points.push({...enrich({...lower,time:0},time),event:'bhAutomation'})}
   if(r.stopped||!W.finite(r.peak)){limit=true;halt='numeric';break}
  if(goal!==null&&W.log(lower.peak)>=goalAt(time)){completeChallenge();points.push({...enrich({...lower,time:0},time),event:'challenge'});if(finishParent())break;continue}
  if(!manualExecuted.has("supernova")&&autoNovaReady(lower)){if(autoSettleNova()){points.push({...enrich({...lower,time:0},time),event:'supernova'});if(finishParent())break;continue}}
  if(autoTrial()){points.push({...enrich({...lower,time:0},time),event:'horizonTrialStart'});if(finishParent())break;continue}
   if(starsBought){points.push({...enrich({...lower,time:0},time),event:'star'})}
   if(!route&&!firstNovaPending()&&autoChallenges&&autoChallengeReady(i)){enter(i);points.push({...enrich({...lower,time:0},time),event:'challengeStart'});if(finishParent())break;continue;}
  if(route&&routeReady(lower)){const stage=routeStage(),peak=lower.peak,gain=collapse();const purchased=purchaseRouteStars(stage);event('collapseBuy',{gain,purchased,collapseRound:state.rounds,peak});points.push({...enrich({...lower,time:0},time),event:'collapseBuy',gain,purchased,collapseRound:state.rounds});if(state.starNodes.length===nodes.length){halt='complete';break}if(finishParent())break;continue;}
   if(!manualExecuted.has("collapse")&&!route&&collapseEnabled()&&state.challenge===null&&!(bh?.trial>=0)&&!waiting&&W.cmp(lower.reward,0)>0&&(lower.recommended||(state.lifeBestCollapseLog!==null&&unlocked('nova')&&W.log(lower.peak)>=40&&waitForNova(lower)))){
   if(waitForNova(lower)){waiting=true;event('wait');points.push({...enrich({...lower,time:0},time),event:'wait'});if(finishParent())break;continue}
   collapse();points.push({...enrich({...lower,time:0},time),event:'collapse'});continue;
  }
  if(finishParent())break;
   if(r.elapsed<=0||time>=seconds-1e-8)break;

  // Every era uses the same base tick; no parent-factor segment hold.
  if(r.elapsed>0)continue;
  break;
 }
 return {points,events,elapsed:time,limit,halt,acceleratedPeak,acceleratedCount,resetAttempts};
}
const simulateUniverse=(options={})=>{const config={...options,timeFlow:options.timeFlow??defaultBaseFlow(options)};return config.lateProfile&&!isEarlyUniverse(config)?OGGenesisRuntime.simulate(config,simulate):simulate(config)};
 globalThis.SupernovaModel={milestones,milestoneEffects,gates,unlocks,goals,challengeGoalExponent,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,nextGate,capAt,coreFactor,milestoneProgress,milestoneReached,atMovingGate,novaRecommended,challengeRecommended,rewardAt,coreBoost,startingDust,costs,effects,simulate:simulateUniverse,simulateLower:simulate,isEarlyUniverse,primordialGenesis,initial,maxLevel,elementLock};
 OGProgression.registerForecast('nova',simulateUniverse);
};
globalThis.OGInstallSupernova();
