const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');
const N=SupernovaModel,B=OGBlackHole,W=OGWide;
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,JSON.stringify({a,b,tol}));
const iv={singularity:false,upgrades:false,research:false,feed:false,burst:false,trials:false};
const automation={blackhole:iv,linked:true,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false,collapse:false,stars:false,initial:{buy:false,conjunction:false,collapse:false,stars:false}};
const o={fromStart:true,timeFlow:1,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,gameNova:true,policy:'cap',blackholeEnabled:true,automation};
const f=r=>r.points.at(-1),run=(resume,options={})=>N.simulate({...o,resume,seconds:1,...options});
const pre=f(N.simulate({...o,seconds:0}));assert.equal(pre.cap,50);assert.equal(pre.blackhole.born,false);
const atCap={...pre,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,dust:1e40,earned:1e40,cores:1e30,record:193,milestoneRecord:193,starNodes:[0,1],starPrevious:[0,1],levels:{H:5,Au:2,U:10}};
assert.equal(f(run({...atCap,energy:1e307,peak:1e307},{seconds:0,manual:{kind:'singularity'}})).blackhole.born,false);
// Peak qualification and the independent final anomaly gate control nova priority.
for(const done of [0,6,7,8])for(const atHorizon of [false,true]){
 const energy=atHorizon?Number.MAX_VALUE:1e290;
 const seed={...pre,record:240,milestoneRecord:240,cap:274,completedChallenges:Array.from({length:done},(_,i)=>i),energy,peak:energy,prePurchaseEnergy:energy,novaGameAge:300};
 const start=f(run(seed,{seconds:0,gameNova:true}));
 assert.equal(start.waitingFirstSingularity,done===8);
 assert.equal(start.novaRecommended,true);
 assert.equal(start.blackhole.recommended,done===8&&atHorizon);
 const enabled=run(seed,{seconds:.05,gameNova:true});
 assert.equal(enabled.events.some(e=>e.kind==='supernova'),done!==8);
 assert.equal(enabled.events.some(e=>e.kind==='singularity'),false);
 if(atHorizon)assert.equal(run(seed,{seconds:0,manual:{kind:'supernova'}}).events[0]?.kind,'supernova');
}
// Original UI confirms first singularity unlocks game automation, even at mass e0.
for(const initial of [false,true])for(const game of [false,true]){
 const settings={...automation,initial:{...automation.initial,singularity:initial},blackhole:{...iv,singularity:game}};
 const unavailable=run({...atCap,energy:1e307,peak:1e307},{seconds:.05,automation:settings,gameNova:false});
 assert.equal(unavailable.events.some(e=>e.kind==='singularity'),false);
 const ready=run({...atCap,completedChallenges:[0,1,2,3,4,5,6,7]},{seconds:.05,automation:settings,gameNova:false});
 assert.equal(ready.events.some(e=>e.kind==='singularity'),initial);
 if(initial){assert.equal(ready.events[0].first,true);assert.equal(ready.events[0].gain,9);assert.equal(f(ready).blackhole.born,true);assert.equal(ready.events.some(e=>e.kind==='supernova'),false);}
}
// First automatic singularity is a standalone reset, not a reserved nova payout.
for(const novaOn of [false,true])for(const initialOn of [false,true]){
 const seed={...atCap,cap:274,record:273,milestoneRecord:273,completedChallenges:[0,1,2,3,4,5,6,7]};
 const settings={...automation,initial:{...automation.initial,singularity:initialOn}};
 const r=run(seed,{seconds:.05,gameNova:novaOn,automation:settings});
 assert.deepEqual(r.events.filter(e=>['singularity','supernova'].includes(e.kind)).map(e=>e.kind),initialOn?['singularity']:[]);
 if(initialOn){assert.equal(r.events[0].first,true);near(f(r).blackhole.swallowed,30);assert.equal(f(r).cores,0);}
}
const almost={...atCap,energy:Number.MAX_VALUE*(1-1e-12),peak:Number.MAX_VALUE*(1-1e-12)};assert.equal(f(run(almost,{seconds:0})).blackhole.recommended,false);
const finalChallenges=[0,1,2,3,4,5,6,7];
const first=run({...atCap,completedChallenges:finalChallenges},{seconds:0,manual:{kind:'singularity'}});
const firstRecovery=f(first);const born={...firstRecovery,blackhole:{...firstRecovery.blackhole,followNovaCycle:false}};assert.equal(first.events[0].kind,'singularity');assert.equal(first.events[0].gain,9);assert.equal(born.blackhole.born,true);assert.equal(born.blackhole.dm,'9');assert.equal(born.cap,atCap.cap);assert.equal(born.energy,10);assert.equal(born.cores,0);near(born.dust/1e38,1);assert.equal(born.levels.H,0);assert.equal(born.starNodes.length,0);near(born.blackhole.swallowed,30);
// Controlled manual singularity without Elemental Memory: level zero is not a lock.
const elementSeed={...atCap,record:274,milestoneRecord:274,completedChallenges:[0,1,2,3,4,5,6,7],levels:Object.fromEntries(Object.keys(N.costs).map(k=>[k,1]))};
const elementReset=f(run(elementSeed,{seconds:0,manual:{kind:'singularity'},gameNova:false}));
assert.equal(elementReset.cores,0);
assert.ok(Object.values(elementReset.levels).every(l=>l===0));
assert.deepEqual(Object.keys(N.costs).filter(k=>!N.elementLock(k,elementReset.levels,elementReset.completedChallenges)).sort(),['Ag','Au','H','U']);
assert.equal(elementReset.completedChallenges.length,8);
assert.equal(N.elementLock('He',{H:1},elementReset.completedChallenges),null);
const capped={...born,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,blackhole:{...born.blackhole,mass:1,peak:1,energyPeak:B.HORIZON_LOG,singularityGameAge:1}};
// Original video 49:30 and 50:05: e306 gate unlocked; reward cap is still moving,
// both before and after horizon breakthrough. The energy hard cap is separate.
for(const broken of [false,true]){
 const seed={...born,cap:274.3,capReserve:0,record:272,milestoneRecord:272,energy:1e100,peak:1e100,blackhole:{...born.blackhole,research1:broken?[8]:[],energyPeak:100}};
 const start=f(run(seed,{seconds:0,gameNova:false}));
 assert.equal(start.cap,274.3);assert.equal(start.nextGate,306);
 const end=f(run(seed,{seconds:1,gameNova:false}));
 assert.ok(end.cap>274.3&&end.cap<275);
 const reset=f(run({...seed,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE},{seconds:0,manual:{kind:'singularity'},gameNova:false}));
 assert.equal(reset.cap,274.3);
}

// First singularity can occur before the last anomaly; keep III cap and normal nova recommendation.
const earlyBorn=f(run({...atCap,cap:242,capReserve:0,completedChallenges:[0,1,2,3,4,5]},{seconds:0,manual:{kind:'singularity'}}));
assert.equal(earlyBorn.blackhole.born,true);assert.equal(earlyBorn.cap,242);
assert.equal(earlyBorn.waitingHorizon,false);assert.equal(earlyBorn.waitingSingularity,false);
assert.equal(B.singularityAutoUnlocked(earlyBorn.blackhole),true);
for(const age of [0,300]){
 const r=run({...earlyBorn,energy:1e200,peak:1e200,novaGameAge:age},{seconds:.05});
 assert.equal(r.events.some(e=>e.kind==='supernova'),age===300);
 assert.equal(f(r).waitingHorizon,false);
}
const earlyAtGate=run({...earlyBorn,energy:1e242,peak:1e242,novaGameAge:0},{seconds:.05});
assert.equal(earlyAtGate.events[0]?.kind,'supernova');
const earlyBreach=f(run({...earlyBorn,blackhole:{...earlyBorn.blackhole,research1:[8]}},{seconds:0}));
assert.equal(earlyBreach.waitingSingularity,false);assert.equal(earlyBreach.cap,242);
const finalUnlocked=f(run({...earlyBorn,completedChallenges:finalChallenges},{seconds:0}));
assert.equal(finalUnlocked.cap,earlyBorn.cap);assert.equal(finalUnlocked.waitingHorizon,false);

assert.equal(born.darkMatter,9);assert.equal(pre.darkMatter,0);
for(const age of [0,300,1000]){
 const low={...born,energy:1e200,peak:1e200,novaGameAge:age,blackhole:{...born.blackhole,energyPeak:200}};
 const r=run(low,{seconds:.05});assert.equal(r.events.some(e=>e.kind==='supernova'),true);assert.equal(f(r).waitingHorizon,false);
 const high=run({...capped,novaGameAge:age},{seconds:0});assert.equal(f(high).novaRecommended,true);assert.equal(f(high).waitingHorizon,true);
}
const manualLow=run({...born,energy:1e200,peak:1e200},{seconds:0,manual:{kind:'supernova'}});
assert.equal(manualLow.events[0]?.kind,'supernova');

for(const [mass,peak,unlocked] of [[0,0,true],[.9999,.9999,true],[1,1,true],[.5,1,true],[2,2,true]])for(const initial of [false,true])for(const game of [false,true]){
 const seed={...capped,blackhole:{...capped.blackhole,mass,peak,active:false}};
 const settings={...automation,initial:{...automation.initial,singularity:initial},blackhole:{...iv,singularity:game}};
 assert.equal(B.singularityAutoUnlocked(seed.blackhole),unlocked);
 const ready=run(seed,{seconds:.05,automation:settings,gameNova:false});
 assert.equal(ready.events.some(e=>e.kind==='singularity'),unlocked?game:initial);
}
assert.equal(B.singularityAutoUnlocked({...born.blackhole,born:false,mass:1,peak:1}),false);
const on={...automation,blackhole:{...iv,singularity:true}};
for(const done of [0,8])for(const novaOn of [false,true])for(const singularOn of [false,true]){
 const seed={...capped,completedChallenges:Array.from({length:done},(_,i)=>i),cores:1e30,blackhole:{...capped.blackhole}};
 const r=run(seed,{seconds:.05,gameNova:novaOn,automation:{...automation,blackhole:{...iv,singularity:singularOn}}});
 assert.deepEqual(r.events.filter(e=>['singularity','supernova'].includes(e.kind)).map(e=>e.kind),singularOn?['singularity']:[]);
 if(singularOn){near(f(r).blackhole.swallowed,seed.blackhole.swallowed+30);assert.equal(f(r).cores,0);}
 else {assert.equal(f(r).waitingHorizon,true);assert.equal(f(r).novaRecommended,true);}
}
// The singularity cycle peak controls yielding, even after purchases.
for(const [energy,prePurchaseEnergy,peak,expected] of [[1e290,1e290,Number.MAX_VALUE,true],[1e290,Number.MAX_VALUE,Number.MAX_VALUE,true],[Number.MAX_VALUE,1e290,Number.MAX_VALUE,true],[1e307,1e307,1e307,false]]){
 const seed={...capped,energy,prePurchaseEnergy,peak,blackhole:{...capped.blackhole,energyPeak:W.log(peak)}};
 const start=f(run(seed,{seconds:0,automation,gameNova:true}));
 assert.equal(start.waitingHorizon,expected);
 assert.equal(start.novaRecommended,W.log(peak)>=start.cap);
}
// Independent nova after a singularity, once its new round reaches its own cap.
const nextNova=run({...born,cap:50,energy:1e50,peak:1e50,prePurchaseEnergy:1e50},{seconds:.05,automation:on});
assert.equal(nextNova.events[0]?.kind,'supernova');
assert.ok(W.cmp(f(nextNova).cores,0)>0);
const breach={...capped,energy:'1e400',peak:'1e400',blackhole:{...capped.blackhole,research1:[8],energyPeak:400,novaSinceSingularity:1,dm:'100000',earned:'100000',singularityGameAge:0}};
const wait=run(breach);assert.equal(wait.events.length,0);assert.equal(f(wait).waitingSingularity,true);assert(W.log(f(wait).energy)>B.HORIZON_LOG);assert.ok(f(wait).cap>=breach.cap&&f(wait).cap<breach.cap+.1);
const after=run({...breach,blackhole:{...breach.blackhole,singularityGameAge:2}},{automation:on});assert.equal(after.events[0].kind,'singularity');assert.equal(after.events.some(e=>e.kind==='supernova'),false);assert.equal(after.events[0].gain,6);assert.equal(f(after).cores,0);assert.equal(f(after).blackhole.dm,'100006');
const recovery=run({...breach,blackhole:{...breach.blackhole,novaSinceSingularity:0}},{automation:on,seconds:.05});assert.equal(recovery.events[0]?.kind,'supernova');assert.equal(f(recovery).blackhole.novaSinceSingularity,1);
const climb=run({...breach,blackhole:{...breach.blackhole,novaSinceSingularity:1}});assert.equal(climb.events.length,0);assert.equal(f(climb).climbingGenesis,true);
const singularOnly=run({...breach,blackhole:{...breach.blackhole,singularityGameAge:2}},{automation:on,gameNova:false});assert.equal(singularOnly.events[0].kind,'singularity');assert.equal(singularOnly.events[0].gain,6);
const trial=run({...born,blackhole:{...born.blackhole,trial:0,trialGameAge:301,trialCooldown:300}},{automation:{...automation,blackhole:{...iv,trials:true}}});assert.equal(f(trial).blackhole.trial,0);assert.ok(!trial.events.some(e=>e.kind==='horizonTrialExit'));
const choices={...born,blackhole:{...born.blackhole,mass:90,peak:90,dm:'1000000',earned:'1000000',research2:[],researchChoices:{}}};
const noChoice=run(choices,{seconds:.1,automation:{...automation,blackhole:{...iv,research:true}}});assert.ok(!f(noChoice).blackhole.research2.some(i=>i>=4&&i<=7));
const picked=run(choices,{seconds:.1,researchChoices:{0:5,1:7},automation:{...automation,blackhole:{...iv,research:true}}});assert.ok(f(picked).blackhole.research2.includes(5)&&f(picked).blackhole.research2.includes(7));assert.ok(!f(picked).blackhole.research2.includes(4)&&!f(picked).blackhole.research2.includes(6));
const redefined=f(run(f(picked),{seconds:0,manual:{kind:'bhRedefine'}}));assert.deepEqual(redefined.blackhole.researchChoices,{});assert.deepEqual(redefined.blackhole.research2,f(picked).blackhole.research2.filter(i=>i<4||i>7));
const memory={...capped,cores:1e20,starNodes:[0,1],starPrevious:[0,1],levels:{H:4,Au:3,U:2},blackhole:{...capped.blackhole,research1:[1,5]}};
const kept=f(run(memory,{seconds:0,manual:{kind:'singularity'}}));assert.deepEqual(kept.starNodes,[0,1]);assert.equal(kept.levels.H,4);assert.equal(kept.levels.U,2);
const active={...born,completedChallenges:[],cap:50,blackhole:{...born.blackhole,active:true,remaining:10,mass:2,peak:2,massTickCarry:0}};
const a=f(run(active,{seconds:1,policy:'off',gameNova:false}));const p=B.derive(active.blackhole).p;near(a.blackhole.mass,2+B.MASS_GROWTH_LOG10*p*Math.floor((a.time+1e-9)/.05)*.05);
const feed=f(run({...capped,energy:1e60,peak:1e60,prePurchaseEnergy:1e60,blackhole:{...capped.blackhole,mass:1,peak:1,energyPeak:60}},{automation:{...automation,blackhole:{...iv,feed:true}},seconds:.1}));assert(feed.blackhole.feeds>born.blackhole.feeds);assert(feed.cores>0);
const manual=f(run({...born,blackhole:{...born.blackhole,dm:'100',earned:'100'}},{seconds:0,manual:{kind:'bhResearch',tier:2,index:0}}));assert(manual.blackhole.research2.includes(0));assert.equal(manual.blackhole.dm,'40');
// Existing wallet plus the new reward is the 10% basis, not the reward alone.
{
 const seed={...capped,cores:1e30,energy:1e60,peak:1e60,prePurchaseEnergy:1e60,blackhole:{...capped.blackhole,mass:1,peak:1,energyPeak:60,swallowed:0}};
 const settings={...automation,blackhole:{...iv,feed:true}};
 const result=run(seed,{seconds:0,manual:{kind:'supernova'},automation:settings});
 const reward=result.events.find(e=>e.kind==='supernova')?.gain;
 const eaten=result.events.find(e=>e.kind==='autoFeed')?.gain;
 assert(reward!=null&&eaten!=null);
 const total=W.add(seed.cores,reward);
 near(W.log(eaten),W.log(W.floor(W.mul(total,.1))),1e-7);
 near(W.log(f(result).cores),W.log(W.sub(total,eaten)),1e-7);
 const locked=run({...seed,blackhole:{...seed.blackhole,mass:.13,peak:.13}},{seconds:0,manual:{kind:'supernova'},automation:settings});
 assert(!locked.events.some(e=>e.kind==='autoFeed'));
}
console.log('PASS IV first singularity, caps, reset priority, retention, waiting, active mass, feeding and research');

const rapid={...born,energy:10,peak:10,blackhole:{...born.blackhole,mass:0,peak:0,active:false,remaining:90,radiation:.95}};
const rapidDelay=B.fastBurstDelay(rapid.blackhole,1);
const rapidRun=run(rapid,{seconds:1,gameNova:false,automation:{...automation,initial:{...automation.initial,fastBurst:true},blackhole:{...iv}}});
const burstEvent=rapidRun.events.find(e=>e.kind==='bhAutomation');
assert.ok(burstEvent&&burstEvent.time>=rapidDelay-1e-8&&burstEvent.time<=rapidDelay+.1,JSON.stringify({rapidDelay,burstEvent}));
assert.equal(f(rapidRun).blackhole.active,true);
assert.equal(f(rapidRun).blackhole.radiation,0);
console.log('PASS rapid burst scheduler crosses radiation 1 within a child settlement step');

// Old shared cooldown metadata must not block eligible resets; IV uses its own age.
for(const [seed,kind] of [[{...born,cap:50,energy:1e60,peak:1e60,prePurchaseEnergy:1e60},'supernova'],[capped,'singularity']]){
 const r=run({...seed,autoResetCooldownRemaining:1},{seconds:.05,automation:on,gameNova:true});
 assert.equal(r.events.find(e=>['supernova','singularity'].includes(e.kind))?.kind,kind);
}
console.log('PASS removal of provisional shared automatic cooldown');

// Four-stage policy: after waiting, singularity and a single separately earned nova.
// The pending recovery overrides singularity priority even if one tick jumps over Max.
for(const broken of [false,true]){
 const before={...born,cap:306,capReserve:0,energy:broken?'1e10000':Number.MAX_VALUE,prePurchaseEnergy:broken?'1e10000':Number.MAX_VALUE,peak:broken?'1e10000':Number.MAX_VALUE,blackhole:{...born.blackhole,followNovaCycle:true,novaSinceSingularity:1,research1:broken?[8]:[],dm:'1e100',singularityGameAge:1}};
 const blocked=run(before,{seconds:0,automation:on});
 assert.equal(f(blocked).blackhole.recommended,false);
 assert.equal(f(blocked).waitingSingularity,true);
 assert.equal(f(blocked).novaRecommended,true);
 assert.ok(!run(before,{seconds:.05,automation:on}).events.some(e=>e.kind==='singularity'||e.kind==='supernova'));
 const s=run({...before,blackhole:{...before.blackhole,singularityGameAge:2}},{seconds:.05,automation:on});
 assert.equal(s.events[0]?.kind,'singularity');assert.equal(f(s).cores,0);assert.equal(f(s).followNovaPending,broken);
 const energy=broken?'1e10000':Number.MAX_VALUE;
 const seed={...f(s),cap:306,energy,prePurchaseEnergy:energy,peak:energy,novaGameAge:.05};
 const expected=N.rewardAt(energy,306,seed.record,seed.levels,seed.starNodes,B.effects(seed.blackhole).novaRewardMultiplier??1);
 const n=run(seed,{seconds:.05,automation:on});
 if(!broken){assert.ok(!n.events.some(e=>e.kind==='supernova'));continue;}
  assert.equal(n.events[0]?.kind,'supernova');assert.equal(n.events[0]?.settlementEnergy,energy);
 near(W.log(n.events[0].gain),W.log(expected));assert.equal(f(n).blackhole.novaSinceSingularity,1);
 const again={...f(n),energy:1e306,peak:1e306,prePurchaseEnergy:1e306,novaGameAge:300};
 assert.equal(f(run(again,{seconds:0,automation:on})).waitingSingularity,broken);
 assert.equal(run(again,{seconds:.05,automation:on}).events.some(e=>e.kind==='supernova'),!broken);
}
const ratio=W.log(N.rewardAt('1e10000',306))-W.log(N.rewardAt(1e306,306));
near(10**ratio,1+.1*(Math.log10(Number.MAX_VALUE)-306),1e-7);
console.log('PASS recovery nova once, pre/post-horizon recommendation split and full high-energy settlement');

// Recovery nova is a new round, not a reserved payout at the horizon or at cap.
// In a post-breakthrough round, a single production tick may overshoot e306.
for(const h of [306,1000,4662,10000]){
 const energy=W.pow(10,h), seed={...breach,cap:306,capReserve:0,record:306,milestoneRecord:306,energy,peak:energy,prePurchaseEnergy:energy,blackhole:{...breach.blackhole,energyPeak:h,novaSinceSingularity:0,singularityGameAge:2}};
 const view=f(run(seed,{seconds:0,automation:on,gameNova:true}));
 const r=run(seed,{seconds:.05,automation:on,gameNova:true});
 const e=r.events.find(e=>['supernova','singularity'].includes(e.kind));
 assert.equal(e?.kind,'supernova');near(W.log(e.gain),W.log(view.novaReward));near(W.log(e.settlementEnergy),h);
 near(W.log(e.gain)-W.log(view.capReward),Math.log10(1+.1*(Math.min(h,Math.log10(Number.MAX_VALUE))-306)));
 const resetAgain=r.events.some(e=>e.kind==='singularity');assert.equal(f(r).blackhole.novaSinceSingularity,resetAgain?0:1);assert.equal(f(r).waitingSingularity,!resetAgain);
 if(resetAgain){assert.equal(r.events.filter(e=>e.kind==='singularity').length,1);assert.ok(f(r).blackhole.energyPeak<B.HORIZON_LOG);}
 const again=run({...f(r),energy,peak:energy,prePurchaseEnergy:energy},{seconds:.05,automation,gameNova:true});
 if(!resetAgain)assert.ok(!again.events.some(e=>e.kind==='supernova'));
}
console.log('PASS recovery nova uses actual high-exponent energy and overcap reward once per cycle');

// Final table: recommendations and automatic singularity are independent pre-breach.
// After breakthrough, both use exactly the same OR predicate, not AND or ratio-only.
for(const broken of [false,true])for(const age of [1,2])for(const rich of [false,true])for(const onSwitch of [false,true]){
 const energy=broken?'1e400':Number.MAX_VALUE;
 const seed={...born,cap:306,energy,peak:energy,prePurchaseEnergy:energy,blackhole:{...born.blackhole,followNovaCycle:true,novaSinceSingularity:1,research1:broken?[8]:[],dm:rich?'1e100':'1',singularityGameAge:age}};
 const settings={...automation,blackhole:{...iv,singularity:onSwitch}};
 const view=f(run(seed,{seconds:0,automation:settings}));
 assert.equal(view.blackhole.recommended,!rich||age>=2);
 assert.equal(view.climbingGenesis,broken&&!onSwitch);
 assert.equal(view.waitingHorizon,!broken);
 assert.equal(view.waitingSingularity,true);
 const r=run(seed,{seconds:.05,automation:settings});
 assert.equal(r.events.some(e=>e.kind==='singularity'),onSwitch&&(!rich||age>=2));
 assert.ok(!r.events.some(e=>e.kind==='supernova'));
}
// First singularity is independent before horizon breakthrough; no forced III.
const firstWaitSeed={...atCap,completedChallenges:finalChallenges,cap:306,capReserve:0,prePurchaseEnergy:Number.MAX_VALUE};
const firstWaitRun=run(firstWaitSeed,{seconds:.05,automation:{...on,initial:{...automation.initial,singularity:true}}});
assert.equal(firstWaitRun.events[0]?.kind,'singularity');
assert.equal(f(firstWaitRun).followNovaPending,false);
assert.equal(f(firstWaitRun).firstAutoNovaPending,false);
assert.equal(f(firstWaitRun).blackhole.born,true);
for(const flow of [1,2.53]){
 const settings={...on,initial:{...automation.initial,singularity:true}};
 const r=run(firstWaitSeed,{seconds:1.1/flow,timeFlow:flow,automation:settings,gameNova:false});
 assert.equal(r.events[0]?.kind,'singularity');
 assert.ok(!r.events.some(e=>e.kind==='supernova'));
}
for(const energy of [1e307,Number.MAX_VALUE,1e307]){
 const view=f(run({...firstWaitSeed,energy,peak:energy,prePurchaseEnergy:energy},{seconds:0,automation:on}));
 assert.equal(view.initialSingularityAvailable,energy===Number.MAX_VALUE);
}
console.log('PASS final four-stage rule, both 30%/2s branches, switch states and first recovery');

// Literal four-stage table: recommended flags are independent of switches,
// and a finished pre-breach recovery never latches a low-energy waiting state.
for(const stage of [1,2,3,4])for(const high of [false,true])for(const age of [1,2,300])for(const rich of [false,true])for(const novaOn of [false,true])for(const singularOn of [false,true]){
 const energy=high?(stage===4?'1e400':Number.MAX_VALUE):1e100;
 const seed={...atCap,cap:306,capReserve:0,record:274,milestoneRecord:274,energy,peak:energy,prePurchaseEnergy:energy,novaGameAge:age,completedChallenges:stage===1?finalChallenges.slice(0,7):finalChallenges,blackhole:{...born.blackhole,born:stage>=3,followNovaCycle:stage>=3,novaSinceSingularity:1,research1:stage===4?[8]:[],dm:rich?'1e100':'1',singularityGameAge:age,energyPeak:W.log(energy)}};
 const settings={...automation,initial:{...automation.initial,singularity:false},blackhole:{...iv,singularity:singularOn}};
 const view=f(run(seed,{seconds:0,automation:settings,gameNova:novaOn}));
 const wait=stage===2||stage===3&&high||stage===4, recommendNova=high||age>=300, recommendSingular=stage>1&&high&&(stage===2||!rich||age>=2);
 const tag=JSON.stringify({stage,high,age,rich,novaOn,singularOn});
 assert.equal(view.novaRecommended,recommendNova,tag);
 assert.equal(view.blackhole.recommended,recommendSingular,tag);
 assert.equal(view.waitingFirstSingularity,stage===2,tag);
 assert.equal(view.waitingHorizon,stage===3&&high,tag);
 assert.equal(view.waitingSingularity,wait,tag);
 assert.equal(view.climbingGenesis,stage===4&&!singularOn,tag);
 assert.equal(B.singularityAutoUnlocked(view.blackhole),stage>=3,tag);
 const r=run(seed,{seconds:.00001,automation:settings,gameNova:novaOn});
 const resets=r.events.filter(e=>['singularity','supernova'].includes(e.kind));
 const expect=stage>=3&&high&&singularOn&&(!rich||age>=2)?'singularity':!wait&&novaOn&&recommendNova?'supernova':undefined;
 assert.equal(resets[0]?.kind,expect,tag);
}
console.log('PASS 192 four-stage combinations: recommendations, resets, waiting, unlock and switches');

// Exact OR thresholds and independent moving-cap/300s recommendation.
for(const broken of [false,true])for(const age of [1.95,2])for(const dm of ['10','11']){
 const seed={...born,cap:306,energy:Number.MAX_VALUE,prePurchaseEnergy:Number.MAX_VALUE,peak:Number.MAX_VALUE,levels:{},blackhole:{...born.blackhole,followNovaCycle:false,novaSinceSingularity:1,research1:broken?[8]:[],dm,singularityGameAge:age,energyPeak:B.HORIZON_LOG}};
 const view=f(run(seed,{seconds:0,automation:on}));
 assert.equal(Number(view.blackhole.reward),3);
 assert.equal(view.blackhole.recommended,dm==='10'||age===2);
 const r=run(seed,{seconds:.00001,automation:on});
 assert.equal(r.events.some(e=>e.kind==='singularity'),dm==='10'||age===2);
}
for(const stage of [1,2,3,4])for(const age of [299.95,300])for(const atRewardCap of [false,true]){
 const energy=atRewardCap?1e200:1e199;
 const seed={...atCap,cap:200,capReserve:0,record:193,milestoneRecord:193,energy,peak:energy,prePurchaseEnergy:energy,novaGameAge:age,completedChallenges:stage===1?finalChallenges.slice(0,7):finalChallenges,blackhole:{...born.blackhole,born:stage>=3,followNovaCycle:false,novaSinceSingularity:1,research1:stage===4?[8]:[],energyPeak:W.log(energy)}};
 const view=f(run(seed,{seconds:0,automation:on}));
 assert.equal(view.novaRecommended,atRewardCap||age===300);
}
console.log('PASS exact 30%, 2s, 5min and moving reward-cap boundaries');

// Real scheduler: initial purchase starts in the very first born segment.
for(const initialBuy of [false,true]){
 const settings={...automation,initial:{...automation.initial,singularity:true,blackholeBuy:initialBuy},blackhole:{...iv}};
 const r=run({...firstWaitSeed,levels:{...firstWaitSeed.levels,Au:55}},{seconds:.05,automation:settings});
 const end=f(r),first=r.events.find(e=>e.kind==='singularity'),purchase=r.events.find(e=>e.kind==='bhAutomation');
 assert.ok(first);assert.equal(!!purchase,initialBuy);
 assert.equal(end.blackhole.levels.some(x=>x>0),initialBuy);
 assert.equal(end.blackhole.research1.length>0,initialBuy);
 if(purchase)near(purchase.time,first.time);
}
console.log('PASS first singularity -> initial black hole purchase scheduling');

// Lifetime counter survives a future higher reset even if IV local state restarts.
{
 const seed={...atCap,totalSingularities:42,blackhole:{...B.defaults(),born:true,singularities:7,trial:-1},completedChallenges:[0,1,2,3,4,5,6,7]};
 const r=run(seed,{seconds:0,manual:{kind:'singularity'}});
 assert.equal(f(r).blackhole.singularities,8);assert.equal(f(r).totalSingularities,43);
 const fresh=N.simulate({...o,seconds:0,initialState:{totalSingularities:43}}).points[0];
 assert.equal(fresh.blackhole.singularities,0);assert.equal(fresh.totalSingularities,43);
 const resume=run(fresh,{seconds:.05,gameNova:false});
 assert.equal(f(resume).totalSingularities,43);
}
console.log('PASS lifetime singularity count independent of local IV count');

// Explicit depletion boundary: current energy below cap, historical peak above.
{const seed={...pre,energy:1e48,prePurchaseEnergy:1e48,peak:1e51,cap:50,novaGameAge:0};const view=f(run(seed,{seconds:0,gameNova:false}));assert.equal(view.novaRecommended,true);assert.equal(view.atCap,true);assert.ok(run(seed,{seconds:.05,gameNova:true}).events.some(e=>e.kind==="supernova"));}
// Legacy snapshots may contain a stale independent IV peak. It is no
// longer authoritative, including at zero elapsed time and manual action.
{const seed={...capped,energy:1e290,prePurchaseEnergy:1e290,peak:1e290,blackhole:{...capped.blackhole,energyPeak:B.HORIZON_LOG,singularityGameAge:2,novaSinceSingularity:1}};const view=f(run(seed,{seconds:0}));assert.equal(view.blackhole.recommended,false);assert.equal(view.blackhole.energyPeak,290);assert.equal(run(seed,{seconds:0,manual:{kind:'singularity'}}).events.length,0);}
console.log("PASS depletion peak criteria and reset isolation");

// Recommendation stays visible during independent 1s IV cooldown. At 1s it executes, and no shared cooldown suppresses III.
for(const broken of [false,true])for(const age of [0,.9,.95,1,1.05]){const seed={...capped,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,blackhole:{...capped.blackhole,research1:broken?[8]:[],novaSinceSingularity:1,dm:"1",singularityGameAge:age}};const view=f(run(seed,{seconds:0,automation:on,gameNova:false}));assert.equal(view.blackhole.recommended,true);const r=run(seed,{seconds:.00001,automation:on,gameNova:false});assert.equal(r.events.some(e=>e.kind==="singularity"),age>=1);}
console.log("PASS IV cooldown independent of recommendation and III");
