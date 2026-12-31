'use strict';
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');
require('../scripts/models/distortion-analytic.js');
require('../scripts/models/genesis-runtime.js');
const assert=require('node:assert/strict'),R=OGGenesisRuntime,M=OGMultiverseSelection,p=R.profile(),D=[1,1,0,1,0,1,0,0],Z=M.empty();
const cfg={researchChoices:{0:4,1:6},seconds:60,timeFlow:1,startPreset:'normal-full',universeMode:'normal',lateProfile:p,nextDistortions:D,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,feed:true,burst:true},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true},gameNova:true,autoElements:true};
const run=o=>SupernovaModel.simulate({...cfg,...o}),last=r=>r.points.at(-1),gen=r=>r.events.filter(e=>e.kind==='genesis');
assert.equal(last(run({seconds:0})).blackhole.mass,0);
const basePhase=OGBlackHole.derive(OGBlackHole.defaults());
assert.equal(basePhase.active,10);assert.equal(basePhase.dormant,90);
for(const L of [1,12,20]){
 const profile=R.profile(L),frame=last(run({seconds:0,lateProfile:profile})),bh=frame.blackhole,d=OGBlackHole.derive(bh);
 assert.equal(profile.activeBonus,L+3);
 assert(Number.isFinite(OGWide.log(profile.dustMultiplier)));
 assert(Number.isFinite(OGWide.log(profile.novaMultiplier)));
 assert(Math.abs(OGWide.log(profile.dustMultiplier)-(OGRelicEffects.logMultiplier('dust',L)+OGRelicEffects.setLogMultiplier('dust')+35))<1e-10);
 assert.equal(d.active,10+30+20+L+3);
 assert.equal(bh.active,false);assert.equal(bh.remaining,d.dormant);assert.equal(bh.phaseDuration,d.dormant);
 assert(Math.abs(d.dormant-90*.85**10)<1e-10);
}
console.log('PASS full profile phase lengths include Photon Cage and tidal disruption event');

const inherited=last(run({seconds:0,startPreset:'normal-inherited',priorRung:55,priorMassLog:1000}));
assert.equal(inherited.blackhole.mass,840);
assert.equal(inherited.genesis.seedEstimated,false);
const required=OGGenesisBonuses.freezeRequiredRung(p.freeze);
const estimate=R.estimatePriorMass({...cfg,lateProfile:p});
const inheritedAtRequirement=last(run({seconds:0,startPreset:'normal-inherited'})).genesis;
assert.equal(inheritedAtRequirement.priorRung,required);
assert.equal(inheritedAtRequirement.previousMass,estimate);
assert.equal(inheritedAtRequirement.seedMassLog,estimate*R.q);
assert.equal(inheritedAtRequirement.seedEstimated,true);
assert.equal(last(run({seconds:0,startPreset:'normal-inherited',priorRung:150})).genesis.previousMass,estimate);

let comparisons=0;
for(const startPreset of ['normal-full','normal-inherited'])for(const nextDistortions of [Z,D,[0,4,0,0,4,4,0,4]]){
 const o={startPreset,nextDistortions,seconds:60},a=run({...o,lateProfile:{...p,batch:false}}),b=run({...o,lateProfile:{...p,batch:true,unboundedLateBuy:false}});
 for(const k of ['energy','dust','cores','purchases','levels','genesis'])assert.deepEqual(last(a)[k],last(b)[k],k+' '+startPreset+' '+nextDistortions);
 assert.deepEqual(gen(a),gen(b));assert.equal(last(a).blackhole.mass,last(b).blackhole.mass);comparisons++;
}
const r=run({seconds:120}),e49=gen(r).find(e=>e.rung===49),e50=gen(r).find(e=>e.rung===50);
assert.deepEqual(e49.appliedDistortions,D);assert.deepEqual(gen(r)[0].appliedDistortions,Z);assert.deepEqual(gen(r)[0].nextDistortions,D);assert.deepEqual(e49.nextDistortions,D);assert.deepEqual(e50.appliedDistortions,D);
// Use the latest nonzero-age distorted frame before the next Genesis; faster reset timing can shorten the rung below 1s.
const f=r.points.filter(f=>f.genesis.rung===49&&f.genesis.roundAge>0&&f.genesis.distortions.some(Boolean)).at(-1);assert.ok(f,'nonzero-age distorted frame');const a=last(run({seconds:0,resume:f,manual:{kind:'removeDistortion'}}));
for(const k of ['energy','dust','cores','purchases','orbits','levels'])assert.deepEqual(a[k],f[k],k);
assert.equal(a.blackhole.mass,f.blackhole.mass);assert.equal(a.genesis.roundAge,f.genesis.roundAge);assert.deepEqual(a.genesis.distortions,Z);
const unlocked=R.initial(p,cfg);assert.equal(unlocked.totalGenesis,0);assert.equal(R.shardGain(unlocked,p,240),1);
const early=R.initial(p,{...cfg,lifetimeGenesisStart:0});early.rung=0;let bank=R.shardSettlement(early,p,480);assert.equal(bank.gain,0);assert.equal(bank.carry,0);
early.totalGenesis=49;bank=R.shardSettlement(early,p,120);assert.equal(bank.gain,0);assert.equal(bank.carry,.5);
early.totalGenesis=50;early.shardCarry=bank.carry;bank=R.shardSettlement(early,p,120);assert.equal(bank.gain,1);assert.equal(bank.carry,0);
const st=R.initial(p,{...cfg,lifetimeGenesisStart:0});st.totalGenesis=48;assert.equal(R.shardGain(st,p,240),0);st.totalGenesis=49;assert.equal(R.shardGain(st,p,240),1);st.totalGenesis=50;assert.equal(R.shardGain(st,p,239.95),0);assert.equal(R.shardGain(st,p,240),1);st.totalGenesis=49;assert.equal(R.shardGain(st,{...p,shardUnlockGenesis:51},240),0);
st.totalGenesis=50;st.nature=7;bank=R.shardSettlement(st,p,240);assert.equal(bank.gain,1);assert.equal(bank.carry,.5);
st.nature=null;st.shardsPaid=15;bank=R.shardSettlement(st,p,3600);assert.equal(bank.gain,0);assert.equal(bank.carry,0);
// Trigger a real manual Genesis at a prepared threshold; verify payment only at reset.
const at={...f,genesis:{...f.genesis,rung:50,totalGenesis:50,roundAge:240,roundReadyAge:null,distortions:Z,shardCarry:0,shards:0,totalShards:0}};
at.peak=OGWide.from(R.target(at.genesis,p)+1);
at.blackhole={...at.blackhole,swallowed:123456,feeds:23,levels:[67,10,10]};
assert(OGBlackHole.derive(at.blackhole).spin>0);

const credited=run({seconds:0,resume:at,manual:{kind:'genesis'}});
assert.equal(gen(credited)[0]?.shards,1);assert.equal(last(credited).multiverse.shards,1);
assert.equal(last(credited).blackhole.swallowed,0);
assert.equal(last(credited).blackhole.feeds,0);
assert.equal(OGBlackHole.derive(last(credited).blackhole).spin,0);
assert.equal(last(credited).blackhole.levels[0],67);

const beforeFreeze={...last(credited),genesis:{...last(credited).genesis,rung:55,totalOrigin:1e10,origin:123,repeat:[8,9]}};
beforeFreeze.blackhole={...beforeFreeze.blackhole,swallowed:987654,feeds:42,levels:[68,10,10]};
assert(OGBlackHole.derive(beforeFreeze.blackhole).spin>0);
const fr=run({seconds:0,resume:beforeFreeze,manual:{kind:'freeze'}}),ff=last(fr);
assert.equal(ff.blackhole.swallowed,0);assert.equal(ff.blackhole.feeds,0);
assert.equal(OGBlackHole.derive(ff.blackhole).spin,0);
assert.equal(ff.blackhole.levels[0],68);

assert.equal(fr.events.find(e=>e.kind==='freeze').rung,55);assert.equal(ff.genesis.rung,0);assert.equal(ff.genesis.totalOrigin,1e9);assert.deepEqual(ff.genesis.distortions,Z);assert.equal(ff.blackhole.mass,OGWide.mul(beforeFreeze.blackhole.mass,R.q));assert.deepEqual(ff.genesis.repeat,[0,0]);assert.equal(ff.multiverse.shards,1);assert(ff.totalHeat>0);
console.log('PASS',JSON.stringify({comparisons,rung:r.points.at(-1).genesis.rung,freeze:fr.events,shards:ff.multiverse.shards}));

// Immediate Genesis uses the simulation clock, not wall-clock callbacks.
for(const timeFlow of [1,2.53,10,60]){
 const a=run({seconds:1/timeFlow,timeFlow,nextDistortions:Z});
 assert.equal(gen(a).length,20);
 gen(a).forEach((e,i)=>assert(Math.abs(e.time*timeFlow-(i+1)*.05)<1e-9));
}
// The same decision applies with automation off or on. A synthetic threshold
// frame isolates the boundary from unrelated production changes.
const candidate={...at,genesis:{...at.genesis,rung:54,cycleAge:56,roundAge:100,freezeOpportunity:false}};
candidate.peak=OGWide.from(R.target(candidate.genesis,p)+1);
const manualGenesis={kind:'genesis'},autoOff=run({seconds:0,resume:candidate,manual:manualGenesis});
assert.equal(last(autoOff).freeze.stage,2);
assert.equal(last(autoOff).genesis.roundAge,0);
assert.equal(last(autoOff).genesis.rung,55);
assert.equal(autoOff.events.filter(e=>e.kind==='freeze').length,0);
const autoOn=run({seconds:0,resume:candidate,manual:manualGenesis,automation:{...cfg.automation,genesis:{genesis:true,repeat:true,freeze:true}}});
assert.equal(last(autoOn).genesis.rung,0);
assert.equal(last(autoOn).freeze.stage,0);
assert.equal(autoOn.events.find(e=>e.kind==='freeze').time,autoOn.events.find(e=>e.kind==='genesis').time);
const passed={...last(autoOff),peak:OGWide.from(R.target(last(autoOff).genesis,p)+1)};
const waiting=run({seconds:0,resume:passed,manual:manualGenesis});
assert.equal(last(waiting).genesis.rung,56);
assert.equal(last(waiting).freeze.stage,2);
assert.equal(last(waiting).freeze.passed,true);
assert.equal(last(autoOff).freeze.passed,false);
assert.equal(last(autoOff).freeze.nextReward,31);
const late={...candidate,genesis:{...candidate.genesis,cycleAge:1000,freezeOpportunitySeen:false,freezeOpportunity:false}};
const delayed=last(run({seconds:0,resume:late,manual:manualGenesis}));
assert.equal(delayed.genesis.rung,55);
assert.equal(delayed.freeze.stage,1);
assert.equal(delayed.freeze.passed,false);
assert.equal(delayed.freeze.currentHourly,54);
assert.equal(R.freezeStatus({rung:54},p),0);
// Readiness is latched independently of manual reset and forecast sampling.
const waitCfg={...cfg.automation,genesis:{genesis:false,repeat:false,freeze:false}};
const reached=last(run({seconds:1,automation:waitCfg,compact:true,nextDistortions:Z}));
assert.equal(reached.genesis.roundReadyAge,.05);assert.equal(reached.genesis.roundAge,1);
assert.equal(reached.genesis.shardCarry,0);
const delayedReady=last(run({seconds:2,resume:reached,automation:waitCfg,compact:true,nextDistortions:Z}));
assert.equal(delayedReady.genesis.roundReadyAge,.05);assert.equal(delayedReady.genesis.roundAge,3);assert.equal(delayedReady.genesis.shardCarry,reached.genesis.shardCarry);
const resetReady=run({seconds:0,resume:delayedReady,manual:manualGenesis,automation:waitCfg,nextDistortions:Z});
assert.equal(gen(resetReady)[0].roundReadyAge,.05);assert(Math.abs(last(resetReady).genesis.shardCarry-.05/240)<1e-12);
// Freeze prices latched readiness time at settlement; unfinished rounds also settle eligible elapsed time.
const unfinished={...at,peak:0,prePurchaseEnergy:0,genesis:{...at.genesis,rung:55,peakGenesis:0,roundAge:240,roundReadyAge:null,shardCarry:.25}};
const noCredit=run({seconds:0,resume:unfinished,manual:{kind:'freeze'},automation:waitCfg,nextDistortions:Z});
assert.equal(noCredit.events.find(e=>e.kind==='freeze').shards,1);assert.equal(last(noCredit).genesis.shardCarry,.25);
// Trickle pays once per completed hour, without applying distortion rewards.
const longRound={...unfinished,genesis:{...unfinished.genesis,totalGenesis:50,distortions:D,roundAge:3600,roundReadyAge:null,shardCarry:0,shards:0,totalShards:0,shardsPaid:0}};
const hourly=last(run({seconds:0,resume:longRound,automation:waitCfg}));
assert.equal(hourly.genesis.shardsPaid,15);assert.equal(hourly.multiverse.shards,15);
const hourlyAgain=last(run({seconds:0,resume:hourly,automation:waitCfg}));
assert.equal(hourlyAgain.multiverse.shards,15);
const hourlyFreeze=run({seconds:0,resume:hourlyAgain,manual:{kind:'freeze'},automation:waitCfg,nextDistortions:Z});
assert.equal(last(hourlyFreeze).multiverse.shards,Math.floor(M.shardReward(3600,D)+1e-9));
const readyFreeze={...unfinished,peak:OGWide.from(R.target(unfinished.genesis,p)+1)};
const yesCredit=run({seconds:0,resume:readyFreeze,manual:{kind:'freeze'},automation:waitCfg,nextDistortions:Z});
assert.equal(yesCredit.events.find(e=>e.kind==='freeze').shards,1);assert.equal(last(yesCredit).genesis.shardCarry,.25);
// Removing distortion after readiness must reduce this round’s credited shards.
const distortedReady={...readyFreeze,genesis:{...readyFreeze.genesis,distortions:D,roundReadyAge:240,shardCarry:.25}};
const removed=last(run({seconds:0,resume:distortedReady,manual:{kind:"removeDistortion"},automation:waitCfg,nextDistortions:Z}));
assert.equal(removed.genesis.roundReadyAge,240);assert.equal(removed.genesis.shardCarry,.25);
const paidRemoved=run({seconds:0,resume:removed,manual:{kind:"freeze"},automation:waitCfg,nextDistortions:Z});
assert.equal(paidRemoved.events.find(e=>e.kind==="freeze").shards,1);assert.equal(last(paidRemoved).genesis.shardCarry,.25);
// Two short eligible Genesis rounds straddling a manual Big Freeze.
const carry1={...at,genesis:{...at.genesis,roundAge:120,shardCarry:0}};
const earned1=last(run({seconds:0,resume:carry1,manual:manualGenesis}));
assert.equal(earned1.multiverse.shards,0);
assert(Math.abs(earned1.genesis.shardCarry-.5)<1e-10);
const carryFreeze={...earned1,genesis:{...earned1.genesis,rung:55,roundAge:0,distortions:Z}};
const frozen=last(run({seconds:0,resume:carryFreeze,manual:{kind:'freeze'}}));
assert.equal(frozen.genesis.rung,0);
assert(Math.abs(frozen.genesis.shardCarry-.5)<1e-10);
const carry2={...at,genesis:{...at.genesis,roundAge:120,shardCarry:frozen.genesis.shardCarry}};
const earned2=last(run({seconds:0,resume:carry2,manual:manualGenesis}));
assert.equal(earned2.multiverse.shards,1);
assert(Math.abs(earned2.genesis.shardCarry)<1e-10);
assert.equal(earned2.totalShards,1);

// Source HeatSweetNowFn: compare next integer gain / (min-60s cycle+ETA) against current.
const decision=(rung,seconds,lastGenesisTime=1,roundAge=0,seen=false)=>R.freezeDecision({rung,minimum:55,heat:Math.floor((rung-54)*15.88),seconds,perRung:15.88,lastGenesisTime,roundAge,seen});
for(const [rung,seconds] of [[55,245],[56,250],[57,255],[58,265],[69,1378],[70,1500]]){
 const d=decision(rung,seconds),current=Math.floor((rung-54)*15.88),next=Math.floor((rung-53)*15.88);
 assert.equal(d.opportunity,next/(Math.max(60,seconds)+72)<=current/Math.max(60,seconds));
}
assert.equal(decision(58,265).hourly,855);
assert(!decision(59,280,1,0,true).opportunity);
assert(decision(55,60).opportunity);assert(!decision(55,72).opportunity);
assert.equal(decision(55,60,100,20).eta,100);
assert(R.freezeDecision({rung:55,minimum:55,heat:1,seconds:60,perRung:1}).opportunity);
assert.equal(R.freezeHourly(254,1455),628);

assert(!decision(70,1455).opportunity);
// The recorded 1455s outcome depends on last Genesis time, which was absent from the old fixture.
assert(decision(70,1455,72).opportunity);
assert(!decision(70,1455,null,true).opportunity);
assert.equal(decision(70,1455).hourly,628);
const partial={...candidate,genesis:{...candidate.genesis,peakGenesis:0},peak:OGWide.from(R.target(candidate.genesis,p)*.4),prePurchaseEnergy:1,energy:1};
const progress=last(run({seconds:0,resume:partial})).genesis.progress;
assert(Math.abs(progress-.4)<1e-9);
console.log('PASS immediate Genesis clock, delayed candidate threshold, latch and peak progress');

// Inherited mass independently unlocks the accretion automation; local singularity starts the physical phase.
const B=OGBlackHole,bh=R.lowerSeed(R.initial(p,cfg),p,null,cfg.researchChoices).blackhole;
assert(bh.originAutoSingularity);assert.equal(bh.burstThreshold,1);assert.equal(bh.singularities,0);
assert(B.singularityAutoUnlocked(bh));
assert.deepEqual(B.purchaseAutomation(bh,{upgrades:true,research:true,initialBuy:true}),{upgrades:true,research:true});
bh.mass=bh.peak=100;bh.radiation=1;
assert(!B.automate(bh,{burst:true,fastBurst:true}));assert.equal(bh.radiation,1);
const iv=B.cyclePolicy(bh,{challenge:()=>null,allGatesOpen:()=>true,goldLevel:()=>0,initialEnabled:()=>false,gameEnabled:()=>true,novaEnabled:()=>true,timeFlow:1});
const horizonFrame={energy:Number.MAX_VALUE,peak:Number.MAX_VALUE};assert(iv.recommended(horizonFrame));assert(!iv.ready(horizonFrame));bh.singularityGameAge=1;assert(iv.ready(horizonFrame));
assert(B.voidAutomationUnlocked(bh,3));
B.settleSingularity(bh,'3',0,false);
assert.equal(bh.singularities,1);assert(B.voidAutomationUnlocked(bh,3));
assert.deepEqual(B.purchaseAutomation(bh,{upgrades:true,research:true}),{upgrades:true,research:true});
assert(B.automate(bh,{burst:true}));assert.equal(bh.radiation,0);
const d=B.derive(bh);
assert(Math.abs(d.growth/(bh.k*d.p)-p.massBonus*1.25)<1e-10);
console.log('PASS inherited auto singularity and original IV automation gates');

// Single manual click arms at most ten settlements, including the first.
// Forecast chunks preserve pending manual chain state.
const seed0=last(run({seconds:.05,automation:{...cfg.automation,genesis:{genesis:false,repeat:true,freeze:false}}}));
const manualCfg={...cfg,automation:{...cfg.automation,genesis:{genesis:false,repeat:true,freeze:false}}};
const seed={...seed0,peak:OGWide.from(R.target(seed0.genesis,p)+1)};
assert(R.ready(seed,seed.genesis,p));
const click=SupernovaModel.simulate({...manualCfg,seconds:0,resume:seed,manual:{kind:'genesis'}});
assert.equal(gen(click).length,1);
assert.equal(last(click).genesis.manualGenesisRemaining,9);
const chain=SupernovaModel.simulate({...manualCfg,seconds:2,resume:last(click)});
assert.equal(gen(chain).length,9);
assert.equal(last(chain).genesis.rung,10);
assert.equal(last(chain).genesis.manualGenesisRemaining,0);
// Use a low-production seed at a high rung: clearing energy alone leaves huge orbit stocks.
const slow=SupernovaModel.simulate({...manualCfg,seconds:2.05,resume:{...seed0,genesis:{...seed0.genesis,rung:45,roundAge:0,roundReadyAge:null,manualGenesisRemaining:1,peakGenesis:0},energy:1,peak:1,prePurchaseEnergy:1}});
assert.equal(last(slow).genesis.manualGenesisRemaining,0);
// This historical one-second timeout fixture reaches the requirement in the second second.
assert.equal(gen(slow).length,1);assert(gen(slow)[0].roundReadyAge<=2+1e-9,JSON.stringify(gen(slow)[0]));
const tooSlow=SupernovaModel.simulate({...manualCfg,seconds:2.05,resume:{...seed0,genesis:{...seed0.genesis,rung:95,roundAge:0,roundReadyAge:null,manualGenesisRemaining:1,peakGenesis:0},energy:1,peak:1,prePurchaseEnergy:1}});
assert.equal(last(tooSlow).genesis.manualGenesisRemaining,0);assert.equal(gen(tooSlow).length,0);
const best=R.optimizeFreeze({lateProfile:p,power:100,maxRung:65});
assert(best.complete);assert.equal(best.rows.length,11);assert(best.inheritedMass>0);
assert.equal(best.best.hourly,Math.max(...best.rows.map(x=>x.hourly)));assert(best.rows.every(x=>Number.isInteger(x.heat)&&x.hourly===Math.floor(3600*x.heat/Math.max(60,x.time))));
assert.equal(best.rows.at(-1).rung,65);
console.log('PASS manual ten-Genesis chain, two-second source stop and global finite-range freeze optimum',JSON.stringify(best.best));

// Freeze history is attached to the replay frame, never a global mutable list.
const histInput={...last(autoOff),genesis:{...last(autoOff).genesis,rung:63,cycleAge:229,simulationAge:229}};
const hist1=last(run({seconds:0,resume:histInput,manual:{kind:'freeze'}}));
assert.equal(hist1.freeze.history.length,1);
assert.equal(hist1.freeze.history[0].rung,63);
assert.equal(hist1.freeze.history[0].duration,229);
assert.equal(hist1.freeze.history[0].at,229);
assert.equal(hist1.freeze.previousHourly,Math.floor(hist1.freeze.history[0].gain*3600/229));
const hist2=last(run({seconds:0,resume:{...hist1,genesis:{...hist1.genesis,rung:55,cycleAge:56,simulationAge:285}},manual:{kind:'freeze'}}));
assert.equal(hist2.freeze.history.length,2);
assert.equal(hist1.freeze.history.length,1);
assert.equal(hist2.freeze.previousHourly,900);
assert.equal(hist2.freeze.fastest,56);
assert.equal(hist2.freeze.deepest,63);
assert.equal(hist2.totalFreezes,2);
assert.equal(hist2.freeze.history[1].at,285);
console.log('PASS freeze records, previous cycle rate, immutable replay history');

// Actual lower reset boundaries and independent Genesis peak across forecast chunks.
const hold={...cfg,nextDistortions:Z,automation:{...cfg.automation,genesis:{genesis:false,repeat:true,freeze:false}}};
let saved=null,prevPeak=0,lowerDrops=0;
for(let i=0;i<4;i++){
 const res=SupernovaModel.simulate({...hold,seconds:1,resume:saved});
 for(const f of res.points){
  assert(OGWide.cmp(f.genesis.peakGenesis,prevPeak)>=0,'Genesis peak regressed without Genesis');
  if(f.event==='singularity'||f.event==='supernova'){lowerDrops++;assert(OGWide.cmp(f.genesis.peakGenesis,f.peak)>=0)}
  prevPeak=f.genesis.peakGenesis;
 }
 saved=last(res);
}
assert(lowerDrops>0);
assert(R.ready(saved,saved.genesis,p));
const beforePeak=saved.genesis.peakGenesis;
const reset=last(SupernovaModel.simulate({...hold,resume:saved,manual:{kind:'genesis'},seconds:0}));
assert.equal(reset.genesis.rung,1);
assert(OGWide.cmp(reset.genesis.peakGenesis,beforePeak)<0,'Genesis must reset its peak');
console.log('PASS independent Genesis peak across '+lowerDrops+' lower resets and forecast chunks');

const pathCases=[{}, {0:4}, {1:6}, {0:5,1:7}, {0:4,1:6}];
for(const startPreset of ['normal-full','normal-inherited'])for(const choices of pathCases){
 const opt={...manualCfg,researchChoices:choices,startPreset,seconds:0};
 const first=last(SupernovaModel.simulate(opt)),expected=Object.values(choices).sort((a,b)=>a-b);
 const check=f=>{assert.deepEqual(f.blackhole.researchChoices,choices);assert.deepEqual(f.blackhole.research2.filter(i=>i>=4&&i<=7),expected)};
 check(first);
 const ready={...first,peak:OGWide.from(R.target(first.genesis,p)+1)};
 const g=SupernovaModel.simulate({...opt,resume:ready,manual:{kind:'genesis'}});assert.equal(gen(g).length,1);check(last(g));
 const before={...last(g),genesis:{...last(g).genesis,rung:55}};
 const fr=SupernovaModel.simulate({...opt,resume:before,manual:{kind:'freeze'}});assert.ok(fr.events.some(e=>e.kind==='freeze'));check(last(fr));
}
console.log('PASS persisted research choices in both normal presets, Genesis, Freeze; empty/partial/full preferences');
