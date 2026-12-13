'use strict';
const assert=require('node:assert/strict');
for(const name of ['star-data','orbital','blackhole','supernova','genesis-bonuses','origin-repeat','multiverse-selection','genesis-runtime'])require('../scripts/models/'+name+'.js');
const N=SupernovaModel,R=OGGenesisRuntime,W=OGWide;
const cfg=R.calculationConfig({lateProfile:R.profile(12),power:100,startPreset:'normal-full'});
cfg.automation.genesis.genesis=false;cfg.automation.blackhole.singularity=false;
const run=(resume,seconds,manualResets=[],extra={})=>N.simulate({...cfg,resume,seconds,manualResets,...extra});
const last=r=>r.points.at(-1);
const initial=last(run(null,0));
const bad={kind:'singularity',requestId:1};
let r=run(initial,0,[bad]);assert.equal(r.resetAttempts.length,0);assert.equal(r.events.length,0);
r=run(initial,.15,[bad,{...bad,requestId:2}],{lateProfile:null});
assert.equal(r.resetAttempts.length,1);assert.equal(r.resetAttempts[0].time,.05);assert.equal(r.resetAttempts[0].requestId,1);
assert.equal(r.resetAttempts[0].success,false);
assert.equal(r.events.filter(e=>e.requestId===1&&e.kind==='singularity').length,0);
const eligible={...initial,peak:W.pow(10,310),energy:W.pow(10,310),prePurchaseEnergy:W.pow(10,310)};
r=run(eligible,.05,[{kind:'singularity',requestId:10},{kind:'singularity',requestId:11}]);
assert.equal(r.resetAttempts.length,1);assert(r.resetAttempts[0].success);
assert.equal(r.events.filter(e=>e.kind==='singularity'&&e.requestId===10).length,1);
assert(!r.events.some(e=>e.requestId===11));
const at=last(run(initial,.05));
const frozen={...at,genesis:{...at.genesis,rung:55}};
r=run(frozen,.05,[{kind:'freeze',requestId:3},{kind:'freeze',requestId:4}]);
assert.equal(r.resetAttempts.length,1);
assert.equal(r.resetAttempts[0].time,.05);
assert(r.resetAttempts[0].success);
assert.equal(r.events.filter(e=>e.kind==='freeze').length,1);
assert.equal(last(r).genesis.rung,0);
r=run(initial,.15,[{kind:'freeze',requestId:5},{kind:'freeze',requestId:6}]);
assert.equal(r.resetAttempts.length,1);assert.equal(r.resetAttempts[0].time,.05);assert.equal(r.resetAttempts[0].success,false);assert(!r.events.some(e=>e.requestId===5));
console.log('PASS manual reset queue, once on actual 50ms boundary, duplicate and failed consumption');

// Parent energy boundary is a forecast stop, not a manual eligibility gate.
assert.equal(r.resetAttempts.length,1);
const late=run(eligible,.05,[{kind:'singularity',requestId:20},{kind:'singularity',index:123,requestId:21}],{automation:{...cfg.automation,genesis:{...cfg.automation.genesis,genesis:true}}});
assert.equal(late.resetAttempts.length,1);
assert(late.resetAttempts[0].success);
assert.deepEqual(late.events.filter(e=>['singularity','genesis'].includes(e.kind)).map(e=>e.kind),['singularity','genesis']);
assert(late.events.filter(e=>['singularity','genesis'].includes(e.kind)).every(e=>e.time===.05));
assert.equal(last(late).genesis.totalGenesis,1);
// A failure is consumed; a distinct new request is needed after eligibility changes.
const missed=run(initial,.05,[{kind:'singularity',requestId:30}],{lateProfile:null});
assert.equal(missed.resetAttempts[0].success,false);
const readyLater={...last(missed),peak:W.pow(10,310),energy:W.pow(10,310),prePurchaseEnergy:W.pow(10,310)};
const noRetry=run(readyLater,.05,[]);
assert.equal(noRetry.resetAttempts.length,0);
assert(!noRetry.events.some(e=>e.requestId===30));
const retry=run(readyLater,.05,[{kind:'singularity',requestId:31}]);
assert.equal(retry.resetAttempts[0].success,true);
console.log('PASS parent-ready boundary, same-kind normalization, no failed retry');

// Different big-reset kinds compete for ONE shared slot, including across
// lower and upper owners. Failure of first command does not free the slot.
for(const [requests,expected] of [
 [[{kind:'singularity',requestId:40},{kind:'freeze',requestId:41}],'singularity'],
 [[{kind:'freeze',requestId:42},{kind:'singularity',requestId:43}],'freeze'],
 [[{kind:'supernova',requestId:44},{kind:'lower',action:'collapse',requestId:45},{kind:'genesis',requestId:46}],'supernova'],
 [[{kind:'genesis',requestId:47},{kind:'singularity',requestId:48}],'genesis']
]){
 const result=run(eligible,.15,requests);
 assert.equal(result.resetAttempts.length,1);
 assert.equal(result.resetAttempts[0].kind,expected);
 assert.equal(result.resetAttempts[0].time,.05);
 assert(!result.events.some(e=>requests.slice(1).some(q=>e.requestId===q.requestId)));
}
const failedFirst=run(eligible,.05,[{kind:'freeze',requestId:50},{kind:'singularity',requestId:51}]);
assert.equal(failedFirst.resetAttempts.length,1);
assert.equal(failedFirst.resetAttempts[0].success,false);
assert(!failedFirst.events.some(e=>e.requestId===51));
const crossLower=run(eligible,.1,[{kind:'lower',action:'collapse',requestId:52},{kind:'singularity',requestId:53}],{lateProfile:null});
assert.equal(crossLower.resetAttempts.length,1);
assert.equal(crossLower.resetAttempts[0].action,'collapse');
assert(!crossLower.events.some(e=>e.requestId===53));
const burstSlot=OGProgression.selectManualResets([{kind:'singularity'},{kind:'bhBurst'},{kind:'bhBurst'},{kind:'freeze'}]);
assert.deepEqual(burstSlot.map(q=>q.kind),['singularity','bhBurst']);
console.log('PASS one manual big reset slot across layers and kinds; failed first consumes slot; burst separate');

// The primordial terminal Genesis is also a manual reset slot, not an
// immediate UI-only mutation. It preserves the settled frame.
const primordial={lateProfile:null,universeMode:'primordial',startPreset:'primordial',timeFlow:1,gameNova:false,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,blackholeEnabled:true,automation:{linked:true,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false,collapse:false,stars:false,initial:{},blackhole:{}}};
const primordialSeed=N.simulate({...primordial,seconds:0}).points.at(-1);
const primordialReady={...primordialSeed,totalPeak:W.fromLogValue(1000),challenge:null};
const terminal=run(primordialReady,.15,[{kind:'genesis',requestId:61},{kind:'singularity',requestId:62}],primordial);
assert.equal(terminal.elapsed,.05);assert.equal(terminal.halt,'primordialGenesis');assert.equal(terminal.resetAttempts.length,1);
assert.equal(terminal.events.filter(e=>e.kind==='primordialGenesis'&&e.requestId===61).length,1);
assert(!terminal.events.some(e=>e.requestId===62));
console.log('PASS primordial terminal reset slot at next game tick');
