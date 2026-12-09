/* III: research model; cap gates and independently resumable lower production. */
globalThis.OGInstallSupernova=function(){
'use strict';
const W=OGWide;
if(!globalThis.OGSupernovaProgression&&typeof require==='function')require('./supernova-progression.js');
const {milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,challengeRecommended,rewardAt,startingDust,coreBoost,costs,effects,maxLevel,elementLock,synthesize,initial,lowerOptions}=OGSupernovaProgression;
const isEarlyUniverse=({universeMode,startPreset,route}={})=>!!route||universeMode==='primordial'||['primordial','full-map','start'].includes(startPreset);
// Explicit timeFlow is an external clock for controlled replay tests; only the default is scoped.
// The primordial universe ends at the first Genesis. This is a read-only
// threshold, not the V+ runtime or a source of production bonuses.
function primordialGenesis(frame){
 const requirementLog=1000,peak=W.max(W.max(frame?.peak??0,frame?.prePurchaseEnergy??0),frame?.totalPeak??0);
 const progress=Math.max(0,Math.min(1,Number(W.div(W.logValue(W.max(1,peak)),requirementLog))));
 return {requirementLog,progress,ready:progress>=1&&frame?.challenge==null&&!(frame?.blackhole?.trial>=0)};
}
const defaultBaseFlow=({universeMode,startPreset,route,lateProfile}={})=>universeMode==='normal'||['normal-full','normal-inherited'].includes(startPreset)||lateProfile?1:2.53;
function simulate({seconds=300,timeFlow,capStart=50,growth=1.02,achievements=0,achievementMultiplier=1,achievementEffects=null,policy='cap',autoElements=true,factoryElements=false,autoChallenges=true,gameNova=true,automation=null,autoCollapse=true,autoStars=true,fromStart=false,startPreset=null,universeMode=null,resume=null,resetFrom=null,initialState=null,higherEffects=null,stopCondition=null,stopEnergyLog=null,fastTiming=true,acceleratedCycles=false,onCycleAnchor=null,finishSegment=false,compact=false,manual=null,route=null,blackholeEnabled=!!automation?.blackhole,blackholeInitial=null,researchChoices=null}={}){
 timeFlow??=defaultBaseFlow({universeMode,startPreset,route});
 if(isEarlyUniverse({universeMode,startPreset,route})){higherEffects=null;achievements=0;achievementMultiplier=1;achievementEffects=OGOrbitProduction.normalizeAchievement();}
 else achievementEffects=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});
 const points=[],events=[],prev=resume||{...initial({capStart,fromStart,startPreset}),...initialState},state={...prev,totalEarnedDust:W.max(prev.totalEarnedDust??0,prev.earned??0),totalPeak:W.max(prev.totalPeak??0,prev.peak??0),totalCollapses:prev.totalCollapses??prev.rounds??0,levels:{...prev.levels},completedChallenges:[...prev.completedChallenges],starNodes:[...(prev.starNodes??prev.nodes??nodes)],starPrevious:[...(prev.starPrevious??prev.previous??nodes)]};
 state.totalSingularities=prev.totalSingularities??prev.blackhole?.singularities??blackholeInitial?.singularities??0;
 const BH=globalThis.OGBlackHole,ivEnabled=!route&&!!BH&&(blackholeEnabled||!!prev.blackhole?.born);
 const bh=ivEnabled?{...BH.defaults(),born:false,energyPeak:0,singularityGameAge:0,bestSingularityGameTime:null,novaSinceSingularity:0,trialGameAge:0,...blackholeInitial,...prev.blackhole}:null;
 if(bh){bh.levels=[...bh.levels];bh.research1=[...bh.research1];bh.research2=[...bh.research2];bh.trials=[...bh.trials];bh.researchChoices=BH.normalizeResearchChoices(researchChoices??bh.researchChoices);bh.baseMassBonus=bh.baseMassBonus??bh.massBonus??1;}
 const ivAuto={...automation?.blackhole,fastBurst:!!automation?.initial?.fastBurst,initialBuy:!!automation?.initial?.blackholeBuy};
 const bhEffects=()=>bh?bh.born?BH.effects(bh):BH.horizonUnlocked(bh)?null:{energyHardCap:Number.MAX_VALUE}:null;
 const combinedEffects=()=>{const b=bhEffects(),a=higherEffects;if(!b)return a;if(!a)return b;return {...a,...b,energyFactors:[...(a.energyFactors||[]),...(b.energyFactors||[])],timeFactors:[...(a.timeFactors||[]),...(b.timeFactors||[])],speedFactors:[...(a.speedFactors||[]),...(b.speedFactors||[])],novaRewardMultiplier:W.mul(a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:a.energyHardCap==null?(b.energyHardCap??null):b.energyHardCap==null?a.energyHardCap:W.cmp(a.energyHardCap,b.energyHardCap)<=0?a.energyHardCap:b.energyHardCap}};
 const updateMassBonus=()=>{if(bh)bh.massBonus=W.mul(bh.baseMassBonus,OGSupernovaProgression.effectOf(state.levels,'U'))};
 updateMassBonus();
 let novaStart=-(prev.novaAge||0),novaGameAgeBase=prev.novaGameAge??(prev.novaAge||0)*timeFlow,novaGameAnchor=0;state.bestNovaGameTime=prev.bestNovaGameTime??(prev.bestNovaTime==null?null:prev.bestNovaTime*timeFlow);
 // The cycle timer uses base game time, independent of production/cap bonuses. Real age remains for resume.
 const novaGameAgeAt=t=>Math.max(0,novaGameAgeBase+(t-novaGameAnchor)*timeFlow);
 // Only a completed supernova writes a permanent milestone record.
 state.milestoneRecord=state.record;
 let lower=resume?{...resume}:null,time=0,limit=false,halt='',acceleratedPeak=0,acceleratedCount=0;
 const baseStep=OrbitalModel.dt/timeFlow,requestedTicks=Math.floor(Math.max(0,seconds)/baseStep+1e-10);let elapsedTicks=0;let capBase=OGSupernovaProgression.capRawOf(state),capTime=0,waiting=resume?.waiting||false;
 const parentTime=()=>[...(higherEffects?.timeFactors||[]),...(bh?.born?BH.timeFactors(bh):[])].reduce((v,[,x])=>W.mul(v,x),1);
 const flow=()=>W.mul(timeFlow,state.challenge!==7&&state.starNodes.includes(28)?1.25:1,OGSupernovaProgression.effectOf(state.levels,'Ar'),state.completedChallenges.includes(5)?1.2:1,parentTime());
 // Integrate each segment at the factors that actually applied to it.
 let capFlow=flow();
 // Challenge persistence clock follows base game time, not production multipliers.
 let challengeAgeBase=prev.challengeGameAge??0,challengeAnchor=0;
 const challengeAgeAt=t=>state.challenge===null?0:Math.max(0,challengeAgeBase+(t-challengeAnchor)*timeFlow);
 const goalAt=t=>challengeGoalExponent(state.challenge,challengeAgeAt(t));
 const resetChallengeClock=()=>{challengeAgeBase=0;challengeAnchor=time};
 const rawCap=t=>Math.min(322,nextGate(state.completedChallenges)+16,capAt(t-capTime,capFlow,capBase,growth,322));
 const cap=t=>Math.max(state.capFloor??0,Math.min(nextGate(state.completedChallenges),rawCap(t)));
 const reserve=t=>Math.max(0,rawCap(t)-cap(t));
 const advanceCap=()=>{capBase=rawCap(time);capTime=time;state.cap=cap(time);state.capRaw=rawCap(time);state.capReserve=reserve(time)};

 const lowerOpts=()=>({...lowerOptions(state,{automation,timeFlow,achievements,achievementMultiplier,achievementEffects,higherEffects:combinedEffects()}),dustCeiling:offset=>cap(time+offset)});
 const child=OGProgression.childDriver(OrbitalModel.simulate,lowerOpts);
 // All new/reset production rounds start with the same base energy.
 const reset=()=>child.reset(lower??resetFrom);
 // Full late profile: directly observed across nova and singularity, not Genesis/Freeze.
 const higherResetUpgrades=()=>higherEffects?.retainOrbitUpgradesOnHigherReset?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
 const novaReward=(peak,ceiling,record=state.milestoneRecord)=>rewardAt(peak,ceiling,record,state.levels,state.starNodes,OGOrbitProduction.novaMultiplier(achievementEffects,higherEffects?.novaRewardMultiplier??1,bh?.born?BH.novaMultiplier(bh):1));
 const iv=BH?.cyclePolicy(bh,{challenge:()=>state.challenge,allGatesOpen:()=>gates.every((_,i)=>state.completedChallenges.includes(i)),goldLevel:()=>state.levels.Au||0,initialEnabled:()=>!!automation?.initial?.singularity,gameEnabled:()=>!!ivAuto.singularity,novaEnabled:()=>autoNova(),timeFlow});
 const ivPeak=iv?.peak??(f=>W.log(W.max(1,f?.peak??0)));
 const ivReward=iv?.reward??(()=>null),ivReady=iv?.ready??(()=>false);
 const firstNovaPending=iv?.firstPending??(()=>false);
 const waitForSingularity=iv?.waiting??(()=>false);
 // Recommendation and reward share the same round peak; record settlement remains separate.
 const novaPeak=f=>f?.peak??0;
 const novaAtRecommendation=(f,at=time,b=bh)=>!!f&&state.challenge===null&&!(b?.trial>=0)&&novaRecommended(novaPeak(f),cap(at),novaGameAgeAt(at),state.challenge);
 const novaAllowed=(f,b=bh)=>!!f&&state.challenge===null&&(!b||b.trial<0)&&!waitForSingularity(f,b)&&!ivReady(f,0,b);
 const enrich=(f,offset,b=bh)=>{const at=offset+f.time,c=cap(at),mr=state.milestoneRecord;return {...f,time:at,starNodes:[...state.starNodes],starPrevious:[...state.starPrevious],cores:state.cores,earnedCores:state.earnedCores??0,record:state.record,milestoneRecord:mr,cap:c,capRaw:rawCap(at),capFloor:state.capFloor??0,capReserve:reserve(offset+f.time),nextGate:nextGate(state.completedChallenges),novaReward:novaReward(f.peak,c,mr),capReward:novaReward(10**c,c,mr),novaCount:state.novaCount,totalCollapses:state.totalCollapses,novaAge:Math.max(0,offset+f.time-novaStart),bestNovaTime:state.bestNovaTime??null,novaGameAge:novaGameAgeAt(offset+f.time),bestNovaGameTime:state.bestNovaGameTime??null,atCap:atMovingGate(novaPeak(f),c),novaRecommended:novaAtRecommendation(f,at,b),...(b||state.totalSingularities?{totalSingularities:state.totalSingularities}:{}),...(b?{initialSingularityAvailable:iv.firstAvailable(f,b),firstAutoNovaPending:iv.firstPending(b),waitingSingularity:iv.waiting(f,b),waitingFirstSingularity:iv.waitingFirst(f,b),waitingHorizon:iv.waitingHorizon(f,b),followNovaPending:iv.followPending(b),climbingGenesis:iv.climbing(f,b),darkMatter:Number(b.dm)<1e300?Number(b.dm):b.dm,blackhole:iv.snapshot(f,state.cores,b)}:{}),waiting,challenge:state.challenge,challengeGameAge:challengeAgeAt(at),challengeGoalExponent:goalAt(at),completedChallenges:[...state.completedChallenges],levels:{...state.levels},coreBoost:coreBoost(state.cores,state.levels,state.record)}};
 const event=(kind,extra={})=>events.push({time,kind,...extra});
 const useInitialFallback=automation?.initialFallback;const unlocked=kind=>OrbitalModel.automationUnlocked(kind,state.milestoneRecord,state.starNodes);const autoNova=()=>!route&&(unlocked('nova')?gameNova:policy==='cap');const collapseEnabled=()=>useInitialFallback?(unlocked('collapse')?automation.collapse:autoCollapse):autoCollapse;const starsEnabled=()=>route?false:useInitialFallback?(unlocked('stars')?automation.stars:autoStars):autoStars;const elementsEnabled=()=>route?false:useInitialFallback?(unlocked('elements')?autoElements:factoryElements):factoryElements||(autoElements&&unlocked('elements'));
 // Before e45, the initial preference temporarily unlocks nova only in an eligible round.
 // At e45, native nova progression suppresses automatic collapse even if its switch is off.
 const waitForNova=(f=lower)=>!!f&&!route&&state.challenge===null&&!(bh?.trial>=0)&&(unlocked('nova')||autoNova()&&novaAllowed(f)&&W.cmp(novaPeak(f),1e40)>=0);
 const autoNovaReady=(f,at=time)=>autoNova()&&novaAllowed(f)&&novaAtRecommendation(f,at);
 if(!collapseEnabled()||!(waitForNova()||lower&&waitForSingularity(lower)))waiting=false;
 // A case supplies only collapse thresholds and ordered manual purchases. Production stays in this loop.
 const routeStage=()=>route?.[state.rounds];
 const routeReady=f=>{const r=routeStage();return !!r&&W.cmp(f.reward,r.minimumReward??1)>=0&&W.cmp(W.add(f.dust,f.reward),r.bought.reduce((sum,i)=>sum+OG_STAR_DATA.cost[i],0))>=0;};
 const buyStars=()=>{if(!starsEnabled()||state.challenge===7)return false;let changed=false,pick;while((pick=OrbitalModel.nextStar({nodes:state.starNodes}))&&W.cmp(state.dust,pick.cost)>=0){state.dust=W.sub(state.dust,pick.cost);state.starNodes.push(pick.i);changed=true}if(changed&&lower)lower={...lower,nodes:[...state.starNodes],dust:state.dust};return changed;};
 // Reset transactions are shared by manual, automatic, case and challenge paths.
 const creditCollapse=()=>{
  const gain=lower.reward;
  state.bestCollapseGameTime=OrbitalModel.bestCollapseTime(lower);
  state.dust=W.add(lower.dust,gain);state.earned=W.add(lower.earned,gain);state.totalEarnedDust=W.add(lower.totalEarnedDust,gain);
  state.rounds=W.intAdd(lower.rounds,1);state.totalCollapses=W.intAdd(state.totalCollapses,1);return gain;
 };
 const collapse=()=>{
  const gain=creditCollapse();buyStars();state.starPrevious=[...state.starNodes];
  const kept=(milestoneEffects(state.milestoneRecord).retainUpgrades||state.starNodes.includes(13))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  lower=child.reset(lower,{retained:kept});waiting=false;event('collapse',{gain});return gain;
 };
 const purchaseRouteStars=stage=>{const purchased=[];for(const i of stage.bought){const q=OrbitalModel.manualAction(lower,'star',i);if(!q)throw Error('Invalid scripted star purchase: '+i);lower=q;state.starNodes=[...q.nodes];state.dust=q.dust;purchased.push(i);event('star',{node:i})}lower=child.resume(lower);return purchased};
 // Cost and level limit evaluated once per eligible candidate. Stable first-min selection.
 const autoBuy=()=>{if(elementsEnabled())OGSupernovaProgression.buyElements(state)};
 const nova=(settleCollapse=false,reserved=null,firstRecovery=false)=>{if(!lower||state.challenge!==null||bh?.trial>=0)return false;const gain=reserved?.gain??novaReward(lower.peak,cap(time));if(!gain&&!firstRecovery)return false;const settlementEnergy=reserved?.settlementEnergy??(settleCollapse?(lower.prePurchaseEnergy??lower.energy):lower.energy),oldMilestones=milestoneEffects(state.milestoneRecord);advanceCap();if(collapseEnabled()&&settleCollapse&&lower.recommended&&W.cmp(lower.reward,0)>0){const collapseGain=creditCollapse();event('collapse',{gain:collapseGain,beforeSupernova:true});points.push({...enrich({...lower,time:0,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime},time),event:'collapse'});}buyStars();/* Inheritance is decided using the record BEFORE this settlement. */if(!oldMilestones.retainStars&&!(bh?.born&&bh.research1.includes(1))){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];state.record=Math.max(state.record,milestoneProgress(settlementEnergy,reserved?.ceiling??cap(time)));state.milestoneRecord=state.record;state.cores=W.floor(W.add(state.cores,gain));state.earnedCores=W.floor(W.add(state.earnedCores??0,gain));if(bh?.born){bh.novaSinceSingularity=W.intAdd(bh.novaSinceSingularity,1);if(firstRecovery)bh.firstAutoNovaPending=false;if(ivAuto.feed&&BH.voidAutomationUnlocked(bh,1)){const amount=W.fromLogValue(W.logValue(BH.autoFeedAmount(bh,state.cores))),fed=W.floor(W.cmp(state.cores,amount)<0?state.cores:amount);if(W.cmp(fed,1)>=0){bh.swallowed=W.add(bh.swallowed,W.max(0,W.logValue(fed)));bh.feeds=W.intAdd(bh.feeds,1);state.cores=W.sub(state.cores,fed);event('autoFeed',{gain:fed})}}}state.novaCount=W.intAdd(state.novaCount,1);const age=reserved?.age??Math.max(0,time-novaStart);state.bestNovaTime=state.bestNovaTime==null?age:Math.min(state.bestNovaTime,age);const gameAge=reserved?.gameAge??novaGameAgeAt(time);state.bestNovaGameTime=state.bestNovaGameTime==null?gameAge:Math.min(state.bestNovaGameTime,gameAge);novaGameAgeBase=0;novaGameAnchor=time;novaStart=time;waiting=false;autoBuy();updateMassBonus();const dustBeforeReset=state.dust;state.dust=startingDust(dustBeforeReset,state.levels);/* Inherited dust is not new lifetime income; only the Silicon top-up is newly credited. */const inheritedDust=startingDust(dustBeforeReset,{Si:0}),siliconTopUp=W.sub(state.dust,inheritedDust);state.earned=state.dust;state.totalEarnedDust=W.add(state.totalEarnedDust,siliconTopUp);const initialDust=state.dust;state.rounds=0;state.bestCollapseGameTime=null;lower=child.reset({...lower,overdriveCharge:0},{retained:higherResetUpgrades()});buyStars();event('supernova',{gain,...(firstRecovery?{firstRecovery:true}:{}),retainedStars:oldMilestones.retainStars,settlementEnergy,dustBeforeReset,initialDust,inheritedDust,siliconTopUp});return true};
 const singularity=(reservedGain=null)=>{
  if(!bh||!lower||state.challenge!==null||bh.trial>=0)return false;
  const gain=reservedGain??ivReward(lower);if(gain===null)return false;
  const followedWait=waitForSingularity(lower),wasBorn=bh.born,keep=BH.singularityRetention(bh);
  advanceCap();BH.settleSingularity(bh,gain,state.cores,followedWait);state.totalSingularities=W.intAdd(state.totalSingularities,1);
  state.cores=0;state.earnedCores=0;if(!keep.stars){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];
  if(!keep.elements)state.levels=Object.fromEntries(Object.keys(state.levels).map(k=>[k,0]));
  state.dust=W.floor(W.mul(lower.dust,keep.dustFraction));state.earned=state.dust;state.rounds=0;state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
  waiting=false;
  novaStart=time;novaGameAgeBase=0;novaGameAnchor=time;updateMassBonus();lower=child.reset(lower,{retained:higherResetUpgrades()});event('singularity',{gain,first:!wasBorn});return true
 };
 // Each reset is independent; the next production round must earn its own nova.
 const autoSingularity=()=>{if(!ivReady(lower))return false;return singularity(ivReward(lower))};
 const autoSettleNova=()=>nova(true);
 const trialGoals=BH?.trialGoals??[];
 const trialAvailable=i=>BH?.trialAvailable(bh,i,state.challenge)??false;
 const enterTrial=i=>{if(!trialAvailable(i))return false;advanceCap();bh.trial=i;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event('horizonTrialStart',{trial:i});return true};
 const leaveTrial=complete=>{if(!bh||bh.trial<0)return false;const i=bh.trial;if(complete&&W.log(lower.peak)<trialGoals[i])return false;if(complete&&!bh.trials.includes(i))bh.trials.push(i);advanceCap();bh.trial=-1;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event(complete?'horizonTrial':'horizonTrialExit',{trial:i});return true};
 const autoTrial=()=>{if(!BH?.voidAutomationUnlocked(bh,0)||firstNovaPending()||!ivAuto.trials)return false;const i=BH.recommendedTrial(bh,state.challenge,ivPeak(lower));return i>=0&&enterTrial(i)};
 const canChallenge=(i,at=time,retry=false)=>Number.isInteger(i)&&i>=0&&i<gates.length&&goals[i]!==null&&(retry||!state.completedChallenges.includes(i))&&state.challenge===null&&!(bh?.trial>=0)&&cap(at)>=unlocks[i]&&(retry||state.milestoneRecord>=40);
 // Initial challenge automation follows the displayed recommendation, not mere unlock.
 const autoChallengeReady=(i,at=time)=>canChallenge(i,at)&&challengeRecommended(i,cap(at),state.completedChallenges,state.challenge);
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
 if(!lower)lower=reset();

 if(elementsEnabled())autoBuy();updateMassBonus();
 const commands={
  element:({symbol})=>{if(synthesize(state,symbol))event('element',{symbol})},
  lower:({action:k,index})=>{
   if(k==='collapse'&&state.challenge===null&&W.cmp(lower.reward,0)>0){collapse();return}
   if(k==='collapse'||k==='star'&&state.challenge===7||k==='well'&&state.challenge===0||k==='conjunction'&&state.challenge===3)return;
   const q=OrbitalModel.manualAction(lower,k,index);if(!q)return;
   const hardCap=combinedEffects()?.energyHardCap;if(hardCap!=null){if(W.cmp(q.energy,hardCap)>0)q.energy=hardCap;if(W.cmp(q.peak,hardCap)>0)q.peak=hardCap;q.totalPeak=W.max(lower.totalPeak??0,q.peak)}
   q.prePurchaseEnergy=q.energy;lower=q;if(k==='star')state.starNodes=[...q.nodes];
   state.dust=q.dust;state.earned=q.earned;state.totalEarnedDust=q.totalEarnedDust??q.earned;state.totalPeak=W.max(state.totalPeak,q.totalPeak??q.peak);event('lower',{action:k});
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
 if(stoppedByParent(points.at(-1)))return {points,events,elapsed:time,limit,halt:'external'};
 while(time<seconds-1e-8){
  if((stopCondition||stopEnergyLog!==null)&&time>0&&stoppedByParent(points.at(-1))){halt='external';break}
   if(route&&state.starNodes.length===nodes.length){halt='complete';break}
   if(!bh?.born&&autoSingularity()){points.push({...enrich({...lower,time:0},time),event:'singularity'});continue}
  if(bh?.born){
   if(bh.trial>=0&&W.log(lower.peak)>=trialGoals[bh.trial]){leaveTrial(true);points.push({...enrich({...lower,time:0},time),event:'horizonTrial'});continue}
   // Automatic failure detection and retry delay are not yet modeled.
   if(autoSingularity()){points.push({...enrich({...lower,time:0},time),event:'singularity'});continue}
   if(BH.automate(bh,ivAuto)){event('bhAutomation');points.push({...enrich({...lower,time:0},time),event:'bhAutomation'})}
   if(autoTrial()){points.push({...enrich({...lower,time:0},time),event:'horizonTrialStart'});continue}
  }
  if(autoNovaReady(lower)){if(autoSettleNova()){points.push({...enrich({...lower,time:0},time),event:'supernova'});continue}}
  const i=gates.findIndex((_,i)=>!state.completedChallenges.includes(i));
  if(!route&&!firstNovaPending()&&autoChallenges&&autoChallengeReady(i)){enter(i);points.push({...enrich({...lower,time:0},time),event:'challengeStart'})}
  // Optional stable-cycle map; detached state, fallback on unsupported branches.
   if(acceleratedCycles&&compact&&globalThis.OGAcceleratedCycle&&timeFlow===1&&Number.isFinite(stopEnergyLog)&&!stopCondition&&!manual&&!route&&higherEffects&&bh?.born&&bh.singularityGameAge===0&&requestedTicks-elapsedTicks>=40&&autoNova()&&ivAuto.singularity&&ivAuto.feed&&elementsEnabled()&&!collapseEnabled()&&state.challenge===null&&bh.trial<0&&state.rounds===0&&state.starNodes.length===37&&state.completedChallenges.length===8&&bh.levels[1]===10&&bh.levels[2]===10&&bh.remaining>2&&Object.values(state.levels).every(Number.isSafeInteger)&&lower.purchases.every(Number.isSafeInteger)&&Number.isSafeInteger(lower.gravity)&&Number.isFinite(bh.mass)&&Number.isFinite(bh.swallowed)){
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
   const goal=goalAt(time),offset=time;
  let parentStopped=false;
  advanceCap();const segmentFlow=flow(),phaseFlow=timeFlow;capFlow=segmentFlow;
  // Reuse I/III production in bounded segments only after IV starts. Sample
  // IV at the same child timestamps; preserve the remaining 50ms mass grid.
  const remainingSeconds=Math.max(0,requestedTicks-elapsedTicks)*baseStep;
   const segmentSeconds=bh?.born?Math.min(finishSegment?Infinity:remainingSeconds,Math.max(OrbitalModel.dt/timeFlow,Math.min(.5/timeFlow,bh.remaining/phaseFlow,(BH.voidAutomationUnlocked(bh,0)&&(ivAuto.fastBurst||ivAuto.burst&&BH.voidAutomationUnlocked(bh,3)&&bh.burstThreshold===1))?BH.fastBurstDelay(bh,phaseFlow):Infinity))):remainingSeconds;
  const nextPurchase=starsEnabled()&&state.challenge!==7?OrbitalModel.nextStar({nodes:state.starNodes}):null;
  // Parent predicates must see IV at the candidate tick, not at the
  // beginning of the child segment. The optional projection never affects
  // the ordinary hot path and is committed only for returned frames.
  const projected=stopCondition&&bh?.born?{...bh}:null,projectedFrames=projected?new Map():null;
  let projectedTime=0;
  const advanceIV=(b,f,span)=>{if(b.born){BH.advanceShared(b,span,phaseFlow,segmentFlow);b.singularityGameAge+=span*timeFlow;if(b.trial>=0)b.trialGameAge+=span*timeFlow}b.energyPeak=ivPeak(f,b)};
  // The certificate applies only until this segment ends. No purchases,
  // resets or new element levels take effect inside the callback.
  const timerOnly=fastTiming&&!stopCondition&&stopEnergyLog!==null&&bh?.born&&state.challenge===null&&BH.timerOnlyBefore(bh,state.levels.Au||0,stopEnergyLog);
  const r=child.advance(lower,segmentSeconds,f=>{
   if(projected){advanceIV(projected,f,Math.max(0,f.time-projectedTime));projectedTime=f.time;projectedFrames.set(f.time,{...projected})}
   if(energyStop(f)||stopCondition&&stoppedByParent(enrich(f,offset,projected??bh))){parentStopped=true;return true}

   if((!timerOnly||BH.timerReached((bh.singularityGameAge||0)+f.time*timeFlow))&&ivReady(f,f.time)||bh?.born&&bh.trial>=0&&W.log(f.peak)>=trialGoals[bh.trial])return true;
   if(nextPurchase&&W.cmp(f.dust,nextPurchase.cost)>=0)return true;if(goal!==null)return W.log(f.peak)>=goalAt(offset+f.time);
   if(!route&&!firstNovaPending()&&autoChallenges&&autoChallengeReady(i,offset+f.time))return true;
   if(route)return routeReady(f);
    return (autoNovaReady(f,offset+f.time))||(collapseEnabled()&&!waiting&&W.cmp(f.reward,0)>0&&f.recommended&&!(bh?.trial>=0))
  },{stopConditionFrame:!!stopCondition,sampleEveryTick:false});
  let ivTime=0;
  for(let i=1;i<r.points.length;i++){
   const f=r.points[i];
   if(bh){const projection=projectedFrames?.get(f.time);if(projection)Object.assign(bh,projection);else advanceIV(bh,f,Math.max(0,f.time-ivTime));ivTime=f.time}
   // Every intermediate IV update is still applied. Within one child
   // segment its peak never decreases; the final frame contains it.
   // A compact forecast does not need to serialize intermediate UI fields.
   if(!compact||stopCondition||i===r.points.length-1)points.push(enrich(f,offset))
  }
  time+=r.elapsed;elapsedTicks+=Math.round(r.elapsed/baseStep);advanceCap();challengeAgeBase=challengeAgeAt(time);challengeAnchor=time;lower=r.points.at(-1);
  state.dust=lower.dust;state.earned=lower.earned;state.totalEarnedDust=lower.totalEarnedDust;state.totalPeak=lower.totalPeak;state.rounds=lower.rounds;

  if(parentStopped){halt='external';break}
  if(autoSingularity()){points.push({...enrich({...lower,time:0},time),event:'singularity'});continue}
  if(bh?.born&&bh.trial>=0&&W.log(lower.peak)>=trialGoals[bh.trial]){leaveTrial(true);points.push({...enrich({...lower,time:0},time),event:'horizonTrial'});continue}
  if(r.stopped||!W.finite(r.peak)){limit=true;halt='numeric';break}
  if(goal!==null&&W.log(lower.peak)>=goalAt(time)){completeChallenge();points.push({...enrich({...lower,time:0},time),event:'challenge'});continue}
  if(autoNovaReady(lower)){if(autoSettleNova()){points.push({...enrich({...lower,time:0},time),event:'supernova'});continue}}
  if(buyStars()){advanceCap();points.push({...enrich({...lower,time:0},time),event:'star'});continue}if(!route&&!firstNovaPending()&&autoChallenges&&autoChallengeReady(i))continue;
  if(route&&routeReady(lower)){const stage=routeStage(),peak=lower.peak,gain=collapse();const purchased=purchaseRouteStars(stage);event('collapseBuy',{gain,purchased,collapseRound:state.rounds,peak});points.push({...enrich({...lower,time:0},time),event:'collapseBuy',gain,purchased,collapseRound:state.rounds});if(state.starNodes.length===nodes.length){halt='complete';break}continue;}
   if(!route&&collapseEnabled()&&state.challenge===null&&!(bh?.trial>=0)&&!waiting&&W.cmp(lower.reward,0)>0&&lower.recommended){
   if(waitForNova(lower)||waitForSingularity(lower)){waiting=true;event('wait');points.push({...enrich({...lower,time:0},time),event:'wait'});continue}
   collapse();points.push({...enrich({...lower,time:0},time),event:'collapse'});continue;
  }
  if(r.elapsed<=0||time>=seconds-1e-8)break;

  // IV segments may end at a phase boundary or factor refresh, not a halt.
  if(bh?.born&&r.elapsed>0)continue;
  break;
 }
 return {points,events,elapsed:time,limit,halt,acceleratedPeak,acceleratedCount};
}
const simulateUniverse=(options={})=>{const config={...options,timeFlow:options.timeFlow??defaultBaseFlow(options)};return config.lateProfile&&!isEarlyUniverse(config)?OGGenesisRuntime.simulate(config,simulate):simulate(config)};
 globalThis.SupernovaModel={milestones,milestoneEffects,gates,unlocks,goals,challengeGoalExponent,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,nextGate,capAt,coreFactor,milestoneProgress,milestoneReached,atMovingGate,novaRecommended,challengeRecommended,rewardAt,coreBoost,startingDust,costs,effects,simulate:simulateUniverse,simulateLower:simulate,isEarlyUniverse,primordialGenesis,initial,maxLevel,elementLock};
 OGProgression.registerForecast('nova',simulateUniverse);
};
globalThis.OGInstallSupernova();
