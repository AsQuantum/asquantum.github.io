/* V–VII coordinator; all production uses the existing I–IV engine. */
globalThis.OGInstallGenesisRuntime=function(){
'use strict';
const W=OGWide,OP=OGOrbitProduction,B=OGBlackHole,G=OGGenesisBonuses,M=OGMultiverseSelection,R=OGOriginRepeat,q=G.massRetention(),range=n=>Array.from({length:n},(_,i)=>i);
// Profiles are ordinary serialized configuration; calculation never
// calls the reduced research engine or a formula presentation module.
if(!globalThis.OGLateProfile&&typeof require==='function')require('./late-profile.js');
if(!globalThis.OGAcceleratedCycle&&typeof require==='function')require('./accelerated-cycle.js');
const profile=L=>OGLateProfile.profile(L);
const natureMode=o=>o.natureEnabled===true||o.startPreset==='normal-nature';
const inheritedMode=o=>['normal-inherited','normal-nature'].includes(o.startPreset);
const natureStep=s=>s.nature===8?2:1;
const nextRung=s=>W.intAdd(s.rung,natureStep(s));
const NATURE_RARE_CHANCE=.14; // fitted to public population statistics, not a published game constant
const NATURE_WEIGHTS=Object.freeze([...Array(7).fill((1-NATURE_RARE_CHANCE)/7),...Array(3).fill(NATURE_RARE_CHANCE/3)]);
function drawNature(s){
 if(!s.natureEnabled){s.nature=null;return}
 const random=()=>{s.natureRng=(Math.imul(s.natureRng,1664525)+1013904223)>>>0;return s.natureRng/4294967296};
 const gold=(s.natureOrdinaryStreak??0)>=9||random()<s.natureRareChance;
 s.nature=gold?7+Math.floor(random()*3):Math.floor(random()*7);
 s.natureOrdinaryStreak=gold?0:(s.natureOrdinaryStreak??0)+1;
 s.natureHistory=[...(s.natureHistory??[]),{nature:s.nature,rung:s.rung,genesis:s.totalGenesis,freeze:s.totalFreezes}].slice(-10);
}
function requirementConfig(s,p){return {...p.requirement,distortionLevel:s.distortions[7],natureMultiplier:s.nature===7?.95:1}}
function target(s,p){return G.requirementLog(s.rung,requirementConfig(s,p))}
function initial(p,o={}){
 const minimum=G.freezeRequiredRung(p.freeze),inherited=inheritedMode(o),n=minimum,explicit=Number.isFinite(o.priorMassLog)&&o.priorMassLog>=0,before=explicit?o.priorMassLog:0;
 const state={natureEnabled:natureMode(o),natureRng:(o.natureSeed??1)>>>0,natureRareChance:Math.max(0,Math.min(1,o.natureRareChance??NATURE_RARE_CHANCE)),nature:null,natureOrdinaryStreak:0,natureHistory:[],rung:0,totalOrigin:0,origin:0,repeat:[0,0],distortions:M.empty(),totalGenesis:0,totalFreezes:0,freezeHistory:[],deepestFreeze:0,fastestFreeze:null,largestFreeze:0,lastFreezeHourly:0,simulationAge:0,shards:0,totalShards:0,shardCarry:0,shardAccountingVersion:3,heat:0,totalHeat:0,cycleAge:0,roundAge:0,roundReadyAge:null,peakGenesis:0,freezeOpportunity:false,freezeOpportunitySeen:false,lastEligibleHourly:null,lastGenesisTime:null,manualGenesisRemaining:0,seedMassLog:inherited?q*before:0,seedEstimated:inherited&&(!explicit||o.priorMassEstimated===true),priorRung:inherited?n:null,previousMass:inherited?before:null};
 drawNature(state);return state;
}
function effects(s,p,external){
 const d=M.effects(s.distortions);
 // Display decomposition only. The engine uses the same aggregate factors.
 const a=p.displaySources,rows=(source,keys)=>keys.map(([key,label])=>[label,W.from(source[key])]);
 const displayFactorGroups={...external?.displayFactorGroups};
 if(a){
  displayFactorGroups.lateEnergy=rows(a.energy,[['tree','originTree'],['relic','relic'],['set','relicSet'],['h','constant'],['objects','celestial']]);
  displayFactorGroups.lateOrbitSpeed=rows(a.speed,[['tree','originTree'],['relic','relic'],['set','relicSet'],['c','constant'],['catalog','catalog'],['objects','celestial']]);
  displayFactorGroups.lateAllOrbit=[...rows(a.all,[['tree','originTree'],['relic','relic'],['set','relicSet'],['probe','probe'],['G','constant'],['catalog','catalog'],['objects','celestial'],['law','law']]),['origin',G.productionFromOrigin(s.totalOrigin)],['originRepeat',G.originRepeatProduction(s.repeat[0])]];
  displayFactorGroups.lateTime=[['relic',1.05**p.L],['constantCombo',1.1],['law',1.25],['celestial',1.1]];
 }
 return {...external,displayFactorGroups,retainOrbitUpgradesOnHigherReset:true,lateBatch:p.batch!==false,unboundedLateBuy:p.batch!==false&&p.unboundedLateBuy!==false,energyFactors:[...(external?.energyFactors||[]),['lateEnergy',W.from(p.energyLog)]],timeFactors:[...(external?.timeFactors||[]),['genesisTime',G.timeFlowFromOrigin(s.totalOrigin)],['lateTime',p.flow],['distortionTime',d.timeMultiplier],['universeNature',s.nature===3?1.2:1]],speedFactors:[...(external?.speedFactors||[]),['lateOrbitSpeed',p.speed]],allOrbitMultiplier:OP.late({permanentLog:p.allLog,totalOrigin:s.totalOrigin,repeatLevel:s.repeat[0]}),orbitFactors:p.orbitFactors,orbitSpeeds:p.orbitSpeeds,priceExponent:d.priceGrowthMultiplier,productionExponent:(external?.productionExponent??1)*d.energyExponent,dustMultiplier:W.mul(external?.dustMultiplier??1,p.dustMultiplier),novaRewardMultiplier:W.mul(external?.novaRewardMultiplier??1,p.novaMultiplier),initialEnergy:p.initialEnergy,initialDust:p.initialDust,conjunctionMultiplier:p.syzygyMultiplier,conjunctionChargeMultiplier:p.syzygyCharge,conjunctionDurationBonus:p.syzygyDuration,autoTouchRate:p.autoTouch,clickMultiplier:p.clickMultiplier,overdriveBonus:p.overdrive,passiveFractionBonus:p.passive};
}
function bhSeed(s,p,old=null,preferences=null){
 const d=M.effects(s.distortions),mass=old?.mass??s.seedMassLog,choices=B.normalizeResearchChoices(preferences??old?.researchChoices),research2=[...(old?.research2??[0,1,2,3,8,9,10,11]).filter(i=>i<4||i>7),...Object.values(choices)].sort((a,b)=>a-b);
 const seed={...B.defaults(),...old,born:true,mass,peak:mass,dm:String(W.floor(W.mul(old?.dm??0,.25))),earned:String(W.floor(W.mul(old?.dm??0,.25))),cores:'0',energyPeak:0,singularities:0,swallowed:0,feeds:0,levels:old?.levels?.slice()??[p.initialDisk??0,10,10],research1:old?.research1?.slice()??range(12),research2,researchChoices:choices,trials:old?.trials?.slice()??range(5),trial:-1,active:false,remaining:0,phaseDuration:0,radiation:0,baseMassBonus:p.massBonus*d.massGrowthMultiplier*(s.nature===2?1.25:1),massBonus:p.massBonus*d.massGrowthMultiplier*(s.nature===2?1.25:1),extraPower:p.power-d.powerReduction,activeBonus:p.activeBonus,massEffectMultiplier:d.massEffectExponent,burstThreshold:p.freeze?.Nh?1:30,earlyRadiationAutomation:!!p.freeze?.Nh,originAutoSingularity:true,fixedPower:p.fixedPower??null,darkMultiplier:p.darkMultiplier*(s.nature===6?10:1),followNovaCycle:true,novaSinceSingularity:1,firstAutoNovaPending:false,massTickCarry:0,singularityGameAge:0,bestSingularityGameTime:null};
 seed.remaining=seed.phaseDuration=B.dynamics(seed).dormant;
 return seed;
}
function lowerSeed(s,p,old=null,preferences=null){
 const half=old?Object.fromEntries(Object.entries(old.levels||{}).map(([k,v])=>[k,W.floor(W.mul(v,.5))])):{};
 // Decay raw progress above e40; the e50 floor applies only to display.
 const inheritedRaw=old?40+(OGSupernovaProgression.capRawOf(old)-40)*.5:50;
 const inheritedCap=Math.max(50,inheritedRaw);
 return {...SupernovaModel.initial({capStart:50}),record:100,milestoneRecord:100,cap:inheritedCap,capRaw:inheritedRaw,capFloor:50,capReserve:0,starNodes:range(37),starPrevious:range(37),completedChallenges:range(8),levels:half,dust:p.initialDust,earned:p.initialDust,totalEarnedDust:old?.totalEarnedDust??p.initialDust,totalPeak:old?.totalPeak??0,earnedCores:old?.earnedCores??0,totalCollapses:old?.totalCollapses??0,totalSingularities:old?.totalSingularities??0,novaCount:old?.novaCount??0,blackhole:bhSeed(s,p,old?.blackhole?{...old.blackhole,mass:W.mul(old.blackhole.mass,q,M.effects(s.distortions).initialMassLogMultiplier)}:null,preferences)};
}
// Genesis owns its own wide-number peak; lower resets do not clear it.
const peakGenesis=(f,s)=>W.max(W.max(s.peakGenesis??0,f?.peak??0),f?.prePurchaseEnergy??0);
const ready=(f,s,p)=>f?.challenge===null&&!(f?.blackhole?.trial>=0)&&W.cmp(W.logValue(W.max(1,peakGenesis(f,s))),target(s,p))>=0;
function reward(f,s,p){return G.originReward({base:p.originBase*(s.nature===1?2:1),rung:s.rung,blackHoleMultiplier:B.originMultiplier(f.blackhole),repeatMultiplier:R.bonus(1,s.repeat[1]),distortionMultiplier:M.rewardMultipliers(s.distortions).origin})}
// Game-like candidate: 50 base hourly or 15 additional rungs; not source-confirmed.
function freezeHourly(heat,seconds){return typeof heat==='number'?Math.floor(3600*heat/Math.max(60,seconds)):W.floor(W.div(W.mul(3600,heat),Math.max(60,seconds)))}
function freezeDecision({rung,minimum,heat,seconds,perRung,seen=false,previous=null}){
 const hourly=freezeHourly(heat,seconds),baseHourly=typeof rung==='number'?3600*Math.max(0,rung-minimum+1)/Math.max(60,seconds):W.div(W.mul(3600,W.sub(W.add(rung,1),minimum)),Math.max(60,seconds)),threshold=50;
 const opportunity=W.cmp(rung,minimum)>=0&&!seen&&(W.cmp(baseHourly,threshold)>=0||W.cmp(rung,minimum+15)>=0);
 return {opportunity,seen:seen||opportunity,hourly,baseHourly,threshold,previous:W.cmp(rung,minimum)>=0?baseHourly:null};
}
// The transient opportunity label and persistent automation eligibility
// have different lifetimes. A missed opportunity remains due until Freeze.
function freezeDue(s,p){
 const minimum=G.freezeRequiredRung(p.freeze);
 return W.cmp(s.rung,minimum)>=0&&(!!s.freezeOpportunity||!!s.freezeOpportunitySeen||W.cmp(s.rung,minimum+15)>=0);
}
function heatReward(s,p){return G.freezeReward(s.rung,G.freezeRequiredRung(p.freeze),G.heatMultiplier(p.freeze))}
// Dec09 21-37-30: pre-ready time from every rung accrues; payout only
// when the destination rung reaches 50. The fractional, weighted bank remains.
const shardEligible=(s,p,destination=nextRung(s))=>W.cmp(destination,(p.shardUnlockGenesis??49)+1)>=0;
const shardRoundAge=s=>s.roundReadyAge??0;
function shardSettlement(s,p,age=shardRoundAge(s),destination=nextRung(s)){
 const carry=s.shardCarry??M.shardAccrual(s.shardTimeBank??0),x=M.settleShards(carry,age,s.distortions);
 return shardEligible(s,p,destination)?x:{pending:x.pending,gain:0,carry:x.pending};
}
function shardGain(s,p,age=shardRoundAge(s)){return shardSettlement(s,p,age).gain}
function freezeStatus(s,p){
 const minimum=G.freezeRequiredRung(p.freeze);
 return W.cmp(s.rung,minimum)<0?0:freezeDue(s,p)?2:1;
}
function view(f,s,p,cycleAge,roundAge){
 const need=target(s,p),gain=reward(f,s,p),heat=heatReward(s,p),minimum=G.freezeRequiredRung(p.freeze),freezeStage=freezeStatus(s,p),shard=shardSettlement(s,p);
 return {...f,genesis:{...s,repeat:s.repeat.slice(),distortions:s.distortions.slice(),cycleAge,roundAge,simulationAge:(s.simulationAge??0)+cycleAge-s.cycleAge,requirementConfig:requirementConfig(s,p),requirementLog:need,peakGenesis:peakGenesis(f,s),progress:W.cmp(W.logValue(W.max(1,peakGenesis(f,s))),need)>=0?1:Math.max(0,Number(W.div(W.logValue(W.max(1,peakGenesis(f,s))),need))),ready:ready(f,s,p),reward:gain,production:G.productionFromOrigin(s.totalOrigin),timeFlow:G.timeFlowFromOrigin(s.totalOrigin),nextProduction:G.productionFromOrigin(W.add(s.totalOrigin,gain)),nextTimeFlow:G.timeFlowFromOrigin(W.add(s.totalOrigin,gain))},freeze:{config:p.freeze,heat:s.heat,requiredRung:G.freezeRequiredRung(p.freeze),heatPerRung:G.heatMultiplier(p.freeze),reward:heat,nextReward:G.freezeReward(nextRung(s),minimum,G.heatMultiplier(p.freeze)),ready:W.cmp(heat,0)>0,stage:freezeStage,opportunity:freezeStage===2&&!!s.freezeOpportunity,passed:freezeStage===2&&!s.freezeOpportunity,due:freezeDue(s,p),previousHourly:s.lastFreezeHourly??0,currentHourly:freezeHourly(heat,cycleAge),history:s.freezeHistory??[],deepest:s.deepestFreeze??0,fastest:s.fastestFreeze??null,largest:s.largestFreeze??0,resetRequirementLog:G.requirementLog(0,p.requirement)},multiverse:{shards:s.shards??0,distortions:s.distortions.slice(),reward:shard.gain,carry:s.shardCarry??M.shardAccrual(s.shardTimeBank??0),pendingShards:shard.pending,eligible:shardEligible(s,p)},totalShards:s.totalShards??0,totalOrigin:s.totalOrigin,totalGenesis:s.totalGenesis,totalHeat:s.totalHeat,totalFreezes:s.totalFreezes};
}
function simulate(options,child){
 const p=options.lateProfile,prev=options.resume;
 if(!prev&&inheritedMode(options)&&!(Number.isFinite(options.priorMassLog)&&options.priorMassLog>=0))options={...options,priorMassLog:estimatePriorMass(options),priorMassEstimated:true};
 const s=prev?.genesis?{...prev.genesis,repeat:prev.genesis.repeat.slice(),distortions:M.normalize(prev.genesis.distortions)}:initial(p,options);
 // Version 2 credited at readiness; preserve its original credited amount when recorded, otherwise approximate with saved distortion levels.
 if(s.shardAccountingVersion!==3){if(s.shardAccountingVersion===2&&s.roundReadyAge!=null)s.shardCarry=W.max(0,W.sub(s.shardCarry??0,s.shardReadyCredit??M.shardReward(s.roundReadyAge,s.distortions)));s.shardAccountingVersion=3;}
 const auto=options.automation?.genesis??{},draft=M.normalize(options.nextDistortions),base=OGProgression.TICK_SECONDS/(options.timeFlow??1),ticks=Math.floor(Math.max(0,options.seconds??300)/base+1e-10);
 const points=[],events=[],pendingPurchases=[...(options.manualPurchases??[])],pendingResets=OGProgression.selectManualResets(options.manualResets),resetAttempts=[];let acceleratedCount=0,preferences=B.normalizeResearchChoices(options.researchChoices??prev?.blackhole?.researchChoices),used=0,frame=prev??null,seed=frame?null:lowerSeed(s,p,null,preferences),limit=false,halt='';
 const latchReady=(f,age)=>{if(s.roundReadyAge==null&&ready(f,s,p))s.roundReadyAge=age};
 const put=(f,event)=>{s.peakGenesis=peakGenesis(f,s);latchReady(f,s.roundAge);const next={...view(f,s,p,s.cycleAge,s.roundAge),time:used*base,...(event?{event}:{})};if(options.compact)points.splice(0,points.length,next);else points.push(next)};
 const record=(kind,extra)=>events.push({time:used*base,kind,...extra});
 const buy=(index)=>{const b=index==null?R.buyCheapest(s.origin,s.repeat):R.buyOne(s.origin,s.repeat,index);s.origin=b.balance;s.repeat=b.levels;return b.purchases.length};
 function freeze(){
  const gain=heatReward(s,p);if(W.cmp(gain,0)<=0)return false;
  const before=s.rung,previousNature=s.nature,previousMass=frame?.blackhole?.mass??seed?.blackhole?.mass??0;
  const duration=s.cycleAge,hourly=freezeHourly(gain,duration),entry={number:W.intAdd(s.totalFreezes,1),rung:before,gain,duration,hourly,at:s.simulationAge??0};
  // Immutable bounded record list shared by snapshots; totals cover every completed cycle.
  s.freezeHistory=[...(s.freezeHistory??[]),entry].slice(-8);
  s.deepestFreeze=W.max(s.deepestFreeze??0,before);
  s.fastestFreeze=s.fastestFreeze==null?duration:Math.min(s.fastestFreeze,duration);
  s.largestFreeze=W.max(s.largestFreeze??0,gain);
  s.lastFreezeHourly=hourly;
  // Freeze settles the latched time at the current distortion multiplier; unfinished rounds add zero.
  const shard=shardSettlement(s,p,shardRoundAge(s),s.rung),shards=shard.gain;s.shardCarry=shard.carry;
  s.shards=W.add(s.shards??0,shards);s.totalShards=W.add(s.totalShards??0,shards);
  s.heat=W.add(s.heat,gain);s.totalHeat=W.add(s.totalHeat,gain);s.totalFreezes=W.intAdd(s.totalFreezes,1);s.rung=0;drawNature(s);s.totalOrigin=G.retainOrigin(s.totalOrigin,true);s.origin=0;s.repeat=[0,0];s.distortions=M.empty();s.cycleAge=0;s.roundAge=0;s.roundReadyAge=null;s.peakGenesis=0;s.freezeOpportunity=false;s.freezeOpportunitySeen=false;s.lastEligibleHourly=null;s.lastGenesisTime=null;s.manualGenesisRemaining=0;
  // Both resets inherit half the elements and q of the mass logarithm.
  // A Genesis and its immediate automatic Freeze share one lower reset.
  if(frame)seed=lowerSeed(s,p,frame,preferences);
  else seed.blackhole=bhSeed(s,p,seed.blackhole,preferences);
  frame=null;
  record('freeze',{gain,shards,shardCarry:s.shardCarry,nature:previousNature,nextNature:s.nature,rung:before,mass:previousMass,initialMass:seed.blackhole.mass,duration,hourly});return true;
 }
 function genesis(){
  if(!frame||!ready(frame,s,p))return false;
  const previousRung=s.rung,previousNature=s.nature,requirementLog=target(s,p),gain=reward(frame,s,p),mass=frame.blackhole.mass,roundAge=s.roundAge,roundReadyAge=shardRoundAge(s),shard=shardSettlement(s,p),shards=shard.gain,applied=s.distortions.slice();
  s.shardCarry=shard.carry;
  s.shards=W.add(s.shards??0,shards);s.totalShards=W.add(s.totalShards??0,shards);
  s.totalOrigin=G.creditOrigin(s.totalOrigin,gain);s.origin=W.add(s.origin,gain);s.rung=nextRung(s);s.totalGenesis=W.intAdd(s.totalGenesis,1);s.manualGenesisRemaining=Math.max(0,(s.manualGenesisRemaining??0)-1);s.lastGenesisTime=roundAge;s.roundAge=0;s.roundReadyAge=null;s.peakGenesis=0;
  if(auto.repeat)buy();
  // Evaluate only on Genesis boundaries, with a one-shot per-cycle latch.
  const decision=freezeDecision({rung:s.rung,minimum:G.freezeRequiredRung(p.freeze),heat:heatReward(s,p),seconds:s.cycleAge,perRung:G.heatMultiplier(p.freeze),seen:s.freezeOpportunitySeen,previous:s.lastEligibleHourly??null});
  s.freezeOpportunity=decision.opportunity;s.freezeOpportunitySeen=decision.seen;s.lastEligibleHourly=decision.previous;
  const freezing=auto.freeze&&freezeDue(s,p);
  // Every Genesis draws a trait, including when immediately followed by Freeze.
   // The two transactions still share the existing lower-reset/retention rule.
  s.distortions=freezing?M.empty():draft.slice();
   drawNature(s);
  seed=lowerSeed(s,p,frame,preferences);frame=null;
  record('genesis',{gain,shards,shardCarry:s.shardCarry,appliedDistortions:applied,previousRung,nature:previousNature,nextNature:s.nature,requirementLog,rung:s.rung,mass,initialMass:seed.blackhole.mass,nextDistortions:s.distortions.slice(),roundAge,roundReadyAge});
  if(freezing)freeze();
  return true;
 }
 function run(count,manual=null){
  const requests=count>0?pendingPurchases.slice():[],resets=count>0?pendingResets.slice():[];
  let consumed=false;
  const onPurchaseBoundary=(items,t)=>{
   if(consumed)return [];
   consumed=true;pendingPurchases.splice(0,requests.length);
   const result=[];
   for(const q of items)if(q.kind==='originRepeat'&&buy(q.index))result.push({kind:'originRepeat',index:q.index??null,requestId:q.requestId});
   return result;
  };
  const r=child({...options,lateProfile:null,seconds:count*base,resume:frame,initialState:seed,blackholeEnabled:true,blackholeInitial:seed?.blackhole??options.blackholeInitial,fromStart:false,researchChoices:preferences,higherEffects:effects(s,p,options.higherEffects),stopEnergyLog:s.roundReadyAge==null?target(s,p):null,onCycleAnchor:options.onCycleAnchor?(f,t)=>options.onCycleAnchor({...f,genesis:{...s,requirementLog:target(s,p)}},used*base+t):null,manual,manualPurchases:requests,manualResets:resets.filter(q=>!["genesis","freeze"].includes(q.kind)),onPurchaseBoundary:requests.length?onPurchaseBoundary:null});
  const offset=used*base,age=s.cycleAge,round=s.roundAge;
  acceleratedCount+=r.acceleratedCount??0;s.peakGenesis=W.max(s.peakGenesis,r.acceleratedPeak??0);
  for(const [i,f] of r.points.entries()){s.peakGenesis=peakGenesis(f,s);latchReady(f,round+f.time*(options.timeFlow??1));if(options.compact&&i!==r.points.length-1)continue;if(points.length&&f.time===0&&count>0)continue;const next={...view(f,s,p,age+f.time*(options.timeFlow??1),round+f.time*(options.timeFlow??1)),time:offset+f.time};if(options.compact)points.splice(0,points.length,next);else points.push(next)}
  for(const e of r.events)events.push({...e,time:offset+e.time});
  for(const a of r.resetAttempts??[])resetAttempts.push({...a,time:offset+a.time});
  const n=Math.round(r.elapsed/base);used+=n;s.cycleAge+=n*OGProgression.TICK_SECONDS;s.simulationAge=(s.simulationAge??0)+n*OGProgression.TICK_SECONDS;s.roundAge+=n*OGProgression.TICK_SECONDS;frame=r.points.at(-1);preferences=B.normalizeResearchChoices(frame?.blackhole?.researchChoices??preferences);seed=null;limit=r.limit;halt=r.halt;return n;
 }
 const manual=options.manual,high=manual&&['genesis','freeze','originRepeat','removeDistortion'].includes(manual.kind);
 if(!frame||manual&&!high)run(0,high?null:manual);else put(frame);
 if(manual?.kind==='genesis'&&frame&&ready(frame,s,p)){s.manualGenesisRemaining=10;if(genesis()){run(0);points.at(-1).event=events.at(-1)?.kind}}
 if(manual?.kind==='freeze'&&freeze()){run(0);points.at(-1).event='freeze'}
 if(manual?.kind==='removeDistortion'&&frame&&s.distortions.some(Boolean)){
  const old=M.effects(s.distortions),before=s.distortions.slice();
  if(Number.isInteger(manual.index)&&manual.index>=0&&manual.index<8)s.distortions[manual.index]=0;
  else s.distortions=M.empty();
  if(before.some((v,i)=>v!==s.distortions[i])){
   const next=M.effects(s.distortions),bh={...frame.blackhole};
   bh.extraPower+=(old.powerReduction-next.powerReduction);
   bh.baseMassBonus=(bh.baseMassBonus??p.massBonus*old.massGrowthMultiplier)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massBonus=(bh.massBonus??bh.baseMassBonus)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massEffectMultiplier=next.massEffectExponent;
   frame={...frame,blackhole:bh};
   record('removeDistortion',{before,after:s.distortions.slice()});run(0);points.at(-1).event='removeDistortion';
  }
 }
 if(manual?.kind==='originRepeat'&&buy(manual.index)){record('originRepeat',{index:manual.index??null});run(0);points.at(-1).event='originRepeat'}
 // Enabling Auto Freeze on a resumed overdue frame must settle even
 // with zero requested ticks, and before a competing automatic Genesis.
 if(auto.freeze&&freezeDue(s,p)&&freeze()){run(0);points.at(-1).event='freeze'}
 // Repeat automation settles on Genesis only, not on forecast slice or a manual purchase.
 const reachedLimit=()=>Number.isInteger(options.stopRung)&&W.cmp(s.rung,options.stopRung)>=0;
 const manualActive=()=>s.manualGenesisRemaining>0&&s.roundAge<=1+1e-9;
 while(used<ticks&&!limit&&!reachedLimit()){
  if(auto.freeze&&freezeDue(s,p)&&freeze()){run(0);points.at(-1).event='freeze';halt='';continue}
  if((auto.genesis||manualActive())&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>=1-1e-9){s.manualGenesisRemaining=0;put(frame);}
  const count=pendingPurchases.length||pendingResets.length?1:manualActive()&&!auto.genesis?Math.min(ticks-used,Math.max(1,Math.round((1-s.roundAge)/OGProgression.TICK_SECONDS))):ticks-used;
  const n=run(count);
  if(n>0&&pendingResets.length){
   const requests=pendingResets.splice(0);
   for(const q of requests.filter(q=>['genesis','freeze'].includes(q.kind))){
    const before=events.length;
    if(q.kind==='genesis'&&frame&&ready(frame,s,p)){s.manualGenesisRemaining=10;genesis();}
    else if(q.kind==='freeze')freeze();
    const success=events.length>before;
    resetAttempts.push({kind:q.kind,requestId:q.requestId,time:used*base,success});
    if(success){for(let j=before;j<events.length;j++)events[j].requestId=q.requestId;run(0);points.at(-1).event=events.at(-1)?.kind;halt='';}
   }
  }
  if((auto.genesis||manualActive())&&ready(frame,s,p)&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>=1-1e-9){s.manualGenesisRemaining=0;put(frame)}
  if(n<=0&&!(halt==='external'&&s.roundReadyAge!=null)||halt&&halt!=='external')break;
 }
 return {points,events,elapsed:used*base,limit,acceleratedCount,halt:halt==='external'?'':halt,resetAttempts};
}
// Inherited power is an initial condition, not a fixed-power override.
// Derive the physical baseline from the actual full-unlock seed. Never
// introduce a fictitious negative/positive extraPower to match the input.
function inheritedPower(profile,power){
 if(!Number.isFinite(power)||power<1)throw new RangeError('Invalid starting power');
 // Invert the observed late-game power at full spin, but inherit only
 // the disk. The production calculation starts with natural zero spin.
 const plain={...profile,initialDisk:0,initialSwallowed:0,fixedPower:null};
 const seed=bhSeed(initial(plain),plain),base=B.derive(seed).p,naturalPowerCeiling=Math.round((base+4)*1e8)/1e8;
 const initialDisk=Math.max(0,Math.round(power-naturalPowerCeiling));
 const startingPower=B.derive({...seed,levels:[initialDisk,...seed.levels.slice(1)]}).p;
 return {...plain,initialDisk,startingPower,naturalPowerCeiling};
}
const massEstimates=new Map();
function estimatePriorMass(options){
 const p=options.lateProfile,goal=G.freezeRequiredRung(p.freeze),ach=OP.fromOptions(options);
 const calibrationProfile={...p,batch:true,unboundedLateBuy:true};
 const key=JSON.stringify([calibrationProfile,ach,B.normalizeResearchChoices(options.researchChoices)]);
 if(massEstimates.has(key))return massEstimates.get(key);
 const cfg={...options,lateProfile:calibrationProfile,achievementEffects:ach,startPreset:'normal-full',natureEnabled:false,universeMode:'normal',timeFlow:1,resume:null,manual:null,manualPurchases:[],stopCondition:null,stopEnergyLog:null,onCycleAnchor:null,onPurchaseBoundary:null,nextDistortions:M.empty(),acceleratedCycles:false,compact:true,gameNova:true,autoElements:true,autoStars:true,autoChallenges:false,autoCollapse:false,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,burst:true,feed:true,trials:false},initial:{fastBurst:false},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true}};
 let frame=null;
 for(let i=0;i<12;i++){
  const r=SupernovaModel.simulate({...cfg,resume:frame,seconds:60,stopRung:goal});frame=r.points.at(-1);
  const e=r.events.find(x=>x.kind==='genesis'&&W.cmp(x.rung,goal)>=0);
  if(e){massEstimates.set(key,e.mass);if(massEstimates.size>24)massEstimates.delete(massEstimates.keys().next().value);return e.mass}
  if(r.limit||r.elapsed<=0)break;
 }
 throw new Error('Unable to estimate inherited mass at minimum Freeze rung; supply priorMassLog');
}
function calculationConfig(options){
 return {...options,achievementEffects:OP.fromOptions(options),acceleratedCycles:false,lateProfile:inheritedPower(options.lateProfile,options.power),universeMode:'normal',startPreset:options.startPreset==='normal-nature'?'normal-nature':options.startPreset==='normal-inherited'?'normal-inherited':'normal-full',timeFlow:1,seconds:0,resume:null,manual:null,nextDistortions:M.empty(),gameNova:true,autoElements:true,autoCollapse:false,autoStars:true,autoChallenges:false,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,burst:true,feed:true,trials:false},initial:{fastBurst:false},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true}};
}
function cycleDiagnostic(enabled,cfg,elapsed){
 let cyclePreview=enabled&&!OGProgression.LEGACY_CYCLE_ENABLED?{ok:false,why:'global-50ms-revalidation',horizon:150,attempts:0}:null,attempts=0;
 const onCycleAnchor=enabled&&OGProgression.LEGACY_CYCLE_ENABLED?(anchor,t)=>{
  if(cyclePreview?.ok||attempts>=3)return;
  attempts++;
  const start=performance.now(),n=150;
  // Diagnostic only: estimates contain intervals, not resumable frames.
  const r=globalThis.OGAcceleratedCycle.estimate(structuredClone(anchor),cfg,n);
  cyclePreview={...r,horizon:n,rung:anchor.genesis.rung,at:elapsed+t,ms:performance.now()-start,attempts};
 }:null;
 return {observe:onCycleAnchor,result:()=>enabled?{cyclePreview}:{}};
}
// Independent resumable calculation, returns only the last snapshot and completed
// rung rows, not the full time series. The caller owns cancellation and scheduling.
function highRungSlice(options){
 const goal=Number(options.maxRung);
 if(!Number.isInteger(goal)||goal<1||goal>1000)throw new RangeError('Invalid target rung');
 const cfg=calculationConfig(options),p=cfg.lateProfile;
 const resume=options.resume??null,elapsed=options.elapsed??0,seconds=Math.min(300,Math.max(.05,options.sliceSeconds??5));
 const preview=cycleDiagnostic(options.cyclePreview===true,cfg,elapsed);
 const result=SupernovaModel.simulate({...cfg,resume,seconds,stopRung:goal,fastTiming:options.fastTiming!==false,compact:options.compact!==false,onCycleAnchor:preview.observe});
 const frame=result.points.at(-1);
 if(!frame)throw Error('No simulation snapshot');
 const rows=result.events.filter(e=>e.kind==='genesis').map(e=>({rung:e.rung,requirementLog:e.requirementLog??G.requirementLog(e.rung-1,p.requirement),duration:e.roundAge,elapsed:elapsed+e.time,massLog:e.mass}));
 const derived=B.derive(frame.blackhole);
 return {frame,rows,elapsed:elapsed+result.elapsed,rung:frame.genesis.rung,roundAge:frame.genesis.roundAge,complete:frame.genesis.rung>=goal,limit:result.limit||(!result.elapsed&&frame.genesis.rung<goal),reason:result.halt,acceleratedCount:result.acceleratedCount??0,...preview.result(),power:derived.p,disk:frame.blackhole.levels[0],initialDisk:p.initialDisk};
}
// Same two-cycle experiment as optimizeFreeze, but with bounded resumable
// chunks. Every candidate is emitted once, and warmup is never counted.
function freezeOptimalSlice(options){
 const cfg=calculationConfig(options),p=cfg.lateProfile,minimum=G.freezeRequiredRung(p.freeze),goal=Number(options.maxRung);
 if(!Number.isInteger(goal)||goal<minimum||goal>100)throw new RangeError('Invalid optimal target');
 const seconds=Math.min(300,Math.max(.05,options.sliceSeconds??2));
 let frame=options.resume??null,phase=options.phase??'warmup',elapsed=options.elapsed??0,simulated=options.simulated??0,rows=[];
 const previousPhase=phase,preview=cycleDiagnostic(options.cyclePreview===true,cfg,simulated);
 const result=SupernovaModel.simulate({...cfg,startPreset:phase==='warmup'?'normal-full':cfg.startPreset,natureEnabled:natureMode(cfg),resume:frame,seconds,stopRung:phase==='warmup'?minimum:goal,fastTiming:options.fastTiming!==false,compact:options.compact!==false,onCycleAnchor:preview.observe});
 frame=result.points.at(-1);simulated+=result.elapsed;
 if(phase==='warmup'&&frame.genesis.rung>=minimum){
  frame=SupernovaModel.simulate({...cfg,resume:frame,manual:{kind:'freeze'},seconds:0,compact:true}).points.at(-1);
  phase='measure';elapsed=0;
 }else if(phase==='measure'){
  for(const e of result.events)if(e.kind==='genesis'&&e.rung>=minimum){
   const time=elapsed+e.time,heat=G.freezeReward(e.rung,minimum,G.heatMultiplier(p.freeze));
   rows.push({rung:e.rung,time,heat,hourly:freezeHourly(heat,time)});
  }
  elapsed+=result.elapsed;
 }
 const complete=phase==='measure'&&frame.genesis.rung>=goal;
 return {frame,phase,elapsed,simulated,rows,rung:frame.genesis.rung,minimum,complete,acceleratedCount:result.acceleratedCount??0,limit:!complete&&(result.limit||result.elapsed<=0&&phase===previousPhase),reason:result.halt,...preview.result()};
}
// Evaluate every reached rung, not only the first local maximum.
function optimizeFreeze(options){
 const cfg=calculationConfig(options),p=cfg.lateProfile,minimum=G.freezeRequiredRung(p.freeze),max=Math.max(minimum,Math.min(100,Math.floor(options.maxRung)||70)),per=G.heatMultiplier(p.freeze);

 let f=null,simulated=0,rows=[],reason=null;
 // Maximum bounded work: report partial range if a long-tail candidate stalls.
 const maxSeconds=21600;
 function cycle(goal,collect){
  let elapsed=0;
  while((f?.genesis?.rung??0)<goal&&simulated<maxSeconds){
   const r=SupernovaModel.simulate({...cfg,startPreset:'normal-full',natureEnabled:natureMode(cfg),resume:f,seconds:Math.min(120,maxSeconds-simulated),stopRung:goal});
   if(collect)for(const e of r.events)if(e.kind==='genesis'&&e.rung>=minimum){
    const time=elapsed+e.time,heat=G.freezeReward(e.rung,minimum,per);
    rows.push({rung:e.rung,time,heat,hourly:freezeHourly(heat,time)});
   }
   f=r.points.at(-1);elapsed+=r.elapsed;simulated+=r.elapsed;
   if(r.limit||r.elapsed<=0){reason=r.halt||'numeric';break}
  }
  return (f?.genesis?.rung??0)>=goal;
 }
 if(!cycle(minimum,false))return {rows,best:null,max,minimum,complete:false,reason:reason||'budget',simulated};
 const freeze=SupernovaModel.simulate({...cfg,resume:f,manual:{kind:'freeze'},seconds:0});
 f=freeze.points.at(-1);const inheritedMass=f.blackhole.mass,inheritedOrigin=f.genesis.totalOrigin;
 const complete=cycle(max,true),best=rows.reduce((a,b)=>!a||b.hourly>a.hourly?b:a,null);
 return {rows,best,max,minimum,complete,reason:complete?null:reason||'budget',simulated,inheritedMass,inheritedOrigin,power:options.power};
}
OGProgression.registerForecast('freeze-optimal',optimizeFreeze);
OGProgression.registerForecast('freeze-optimal-slice',freezeOptimalSlice);
OGProgression.registerForecast('high-rung',highRungSlice);
globalThis.OGGenesisRuntime=Object.freeze({profile,initial,estimatePriorMass,natureStep,drawNature,NATURE_RARE_CHANCE,NATURE_WEIGHTS,effects,lowerSeed,target,simulate,ready,reward,heatReward,shardGain,shardEligible,shardSettlement,freezeStatus,freezeDecision,freezeDue,freezeHourly,optimizeFreeze,freezeOptimalSlice,inheritedPower,calculationConfig,highRungSlice,q});
};
globalThis.OGInstallGenesisRuntime();
