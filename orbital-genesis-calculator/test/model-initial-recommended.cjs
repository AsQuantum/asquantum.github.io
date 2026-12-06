const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');require('../scripts/simulation/automation-preferences.js');
const N=SupernovaModel;assert.equal(OGProgression.TICK_SECONDS,.05);assert.equal(OrbitalModel.dt,.05);assert.equal(OGBlackHole.MASS_TICK_SECONDS,.05);
const prefs=OGAutomationPreferences.load({getItem:()=>null,setItem(){}}).snapshot();
const opts={...prefs,fromStart:true,seconds:3600,timeFlow:2.53,policy:'cap',gameNova:true,autoChallenges:true,autoElements:true,factoryElements:true};
const r=N.simulate(opts),firstNova=r.events.find(e=>e.kind==='supernova');
assert.ok(firstNova&&firstNova.time>0);
const pre=r.points.findLast(f=>f.time<=firstNova.time&&f.novaCount===0);
assert.ok(OGWide.cmp(pre.peak,1e40)>=0);
const firstSettlement=r.points.find(f=>f.event==='supernova');
assert.ok(OGWide.cmp(pre.prePurchaseEnergy,1e40)>=0);
assert.equal(firstNova.settlementEnergy,pre.prePurchaseEnergy);
assert.equal(firstSettlement.milestoneRecord,N.milestoneProgress(pre.prePurchaseEnergy,pre.cap));
assert.ok(OrbitalModel.automationUnlocked('collapse',firstSettlement.milestoneRecord,firstSettlement.starNodes));
assert.equal(firstNova.retainedStars,false); // the newly unlocked milestone cannot protect the old map
assert.equal(firstNova.initialDust,Math.floor(firstNova.dustBeforeReset*.01));
assert.ok(firstSettlement.starNodes.length>0&&firstSettlement.starNodes.length<=37);
assert.ok(r.points.at(-1).record>=45);
assert.equal(firstSettlement.dust,firstNova.initialDust-firstSettlement.starNodes.reduce((a,i)=>a+OG_STAR_DATA.cost[i],0));

for(const e of r.events.filter(e=>e.kind==='challengeStart')){const f=r.points.findLast(f=>f.time<=e.time&&f.challenge===null);assert.ok(f.cap>=N.gates[e.challenge]-1e-8)}
const o={...opts,seconds:0,autoChallenges:false,autoElements:false,factoryElements:false,autoStars:false};
const initial=N.simulate(o).points[0],seed=(record,energy,age)=>({...initial,record,milestoneRecord:record,energy,peak:energy,totalPeak:energy,novaGameAge:age,cap:50,waiting:false});
const run=(record,ini,game,energy,age,extra={})=>N.simulate({...o,seconds:.1,resume:seed(record,energy,age),policy:ini?'cap':'none',gameNova:game,...extra});
for(const rec of [0,44,45])for(const ini of [false,true])for(const game of [false,true]){
 const enabled=rec<45?ini:game;
 for(const [energy,age,expected] of [[1e39,300,false],[1e41,20,false],[1e41,300,enabled],[1e50,0,enabled]]){
  const a=run(rec,ini,game,energy,age);
  assert.equal(a.events.some(e=>e.kind==='supernova'),expected,JSON.stringify({rec,ini,game,energy,age}));
  if(expected)assert.ok(!a.events.some(e=>e.kind==='collapse'&&!e.beforeSupernova));
 }
}
for(const rec of [0,44])for(const ini of [false,true])for(const eligible of [false,true]){
 const a=run(rec,ini,false,eligible?1e41:1e39,20);
 assert.equal(a.points.at(-1).waiting,ini&&eligible);
 assert.equal(a.events.some(e=>e.kind==='collapse'&&!e.beforeSupernova),!(ini&&eligible));
 assert.ok(!a.events.some(e=>e.kind==='supernova'));
}
for(const ini of [false,true])for(const game of [false,true]){
 const a=run(45,ini,game,1e39,20);
 assert.ok(a.points.at(-1).waiting);
 assert.ok(!a.events.some(e=>e.kind==='collapse'&&!e.beforeSupernova));
}

const waiting=run(45,false,true,1e41,20);assert.ok(waiting.points.at(-1).waiting);assert.ok(!waiting.events.some(e=>e.kind==='collapse'&&!e.beforeSupernova));
const off=run(45,true,false,1e41,300,{resume:{...seed(45,1e41,300),waiting:true}});assert.ok(off.points.at(-1).waiting);assert.ok(!off.events.some(e=>e.kind==='supernova'));
console.log('PASS shared initial/game recommendation, e45 switch handoff, collapse priority, fresh start and 50ms');
console.log('fresh run',JSON.stringify({firstNova:firstNova.time,gain:firstNova.gain,completed:r.points.at(-1).completedChallenges,record:r.points.at(-1).record}));
