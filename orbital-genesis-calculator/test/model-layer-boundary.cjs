const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const N=SupernovaModel,P=OGProgression;
const options={fromStart:true,timeFlow:1,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,gameNova:false,policy:'off'};
const base=N.simulate({...options,seconds:0}).points[0];
const stop=N.simulate({...options,seconds:100,stopCondition:f=>f.roundGameTime>=2-1e-9});
assert.equal(stop.halt,'external');assert.ok(Math.abs(stop.elapsed-2)<1e-9);
const resumed=N.simulate({...options,resume:stop.points.at(-1),seconds:3});
const all=N.simulate({...options,seconds:5});
assert.equal(resumed.points.at(-1).energy,all.points.at(-1).energy);
assert.deepEqual(resumed.points.at(-1).purchases,all.points.at(-1).purchases);
const gate={...base,energy:1e50,peak:1e50};
const priority=N.simulate({...options,gameNova:true,policy:'cap',resume:gate,seconds:1,stopCondition:f=>OGWide.cmp(f.energy,1e50)>=0});
assert.equal(priority.halt,'external');assert.equal(priority.elapsed,0);assert.equal(priority.events.length,0);
const driver=P.childDriver(N.simulate,()=>options);
// Synthetic parent reset policy for testing only, not actual IV game rules.
const prev={...base,cores:100,levels:{...base.levels,H:3,Cu:5},overdriveCharge:.08,autoTouchPhase:.5};
const reset=driver.reset(prev,{initialState:{cores:7,levels:{...N.initial({fromStart:true}).levels,H:1,Cu:5}}});
assert.equal(reset.cores,7);assert.equal(reset.levels.H,1);assert.equal(reset.levels.Cu,5);assert.equal(reset.energy,10);assert.equal(reset.overdriveCharge,.08);assert.equal(reset.autoTouchPhase,.5);
assert.equal(driver.advance(reset,3,f=>f.roundGameTime>=1-1e-9).halt,'external');
assert.equal(P.forecast('nova',{...options,seconds:0}).points[0].energy,10);
assert.throws(()=>P.forecast('blackhole',{}),/Unknown forecast layer/);
let balance=5,lv=0;const buy=cost=>P.purchase({balance,cost,compare:(a,b)=>a-b,subtract:(a,b)=>a-b,commit:v=>{balance=v;lv++}});
assert.equal(buy(6),false);assert.equal(balance,5);assert.equal(lv,0);assert.equal(buy(3),true);assert.equal(balance,2);assert.equal(lv,1);
console.log('PASS parent boundary, resume, explicit reset policy, atomic purchase and forecast registry');

// Synthetic higher-layer factors demonstrate the integration contract only.
const higherEffects={energyFactors:[['testResearch',2]],speedFactors:[['testGravity',3]],timeFactors:[['testClock',2]],novaRewardMultiplier:5,dustMultiplier:7};
const mod=N.simulate({...options,seconds:2,higherEffects}).points.at(-1);
assert.equal(mod.flow,2);
assert.ok(Math.abs(mod.roundGameTime-2)<1e-9);
assert.ok(Math.abs(mod.roundProductionTime-4)<1e-9);
assert.ok(mod.sourceFactors.some(([k,v])=>k==='testResearch'&&v===2));
assert.ok(mod.speedFactors.some(([k,v])=>k==='testGravity'&&v===3));
assert.ok(mod.timeFactors.some(([k,v])=>k==='testClock'&&v===2));
const actual=N.simulate({...options,resume:{...base,energy:1e40,peak:1e40},seconds:0,higherEffects,manual:{kind:'supernova'}}).points.at(-1);
assert.equal(actual.cores,5);
assert.equal(N.rewardAt(1e41,50,0,{},[],5),Math.floor(5*10**.15));
console.log('PASS higher-layer named production/time/speed factors and pre-rounding nova reward multiplier');
