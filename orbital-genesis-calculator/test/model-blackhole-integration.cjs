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
// No fixed e247/80% threshold; the final anomaly unlocks first-singularity priority.
for(const [done,cap,energy,expected] of [[6,242,1e247,false],[7,274,1e280,false],[8,274,1e274,true],[8,284.8,1e285,true],[8,306,1e307,true]]){
 const seed={...pre,record:240,milestoneRecord:240,cap,completedChallenges:Array.from({length:done},(_,i)=>i),energy,peak:energy,novaGameAge:300};
 const enabled=run(seed,{seconds:.05,gameNova:true});
 assert.equal(enabled.events.some(e=>e.kind==='supernova'),!expected,JSON.stringify({done,cap,events:enabled.events.slice(0,2)}));
 assert.equal(f(enabled).waitingSingularity,expected);
 assert.equal(f(enabled).waitingFirstSingularity,expected);
 assert.equal(f(enabled).climbingGenesis,false);
 const disabled=run(seed,{seconds:.05,gameNova:false});
 assert.equal(disabled.events.some(e=>e.kind==='supernova'||e.kind==='singularity'),false);
 if(expected){assert.equal(f(enabled).novaRecommended,false);assert.equal(run(seed,{seconds:0,manual:{kind:'supernova'}}).events[0]?.kind,'supernova');}
}
// Initial singularity follows the exact same recommendation and hands off at birth.
for(const initial of [false,true])for(const game of [false,true]){
 const settings={...automation,initial:{...automation.initial,singularity:initial},blackhole:{...iv,singularity:game}};
 const unavailable=run({...atCap,energy:1e307,peak:1e307},{seconds:.05,automation:settings,gameNova:false});
 assert.equal(unavailable.events.some(e=>e.kind==='singularity'),false);
 const ready=run(atCap,{seconds:.05,automation:settings,gameNova:false});
 assert.equal(ready.events.some(e=>e.kind==='singularity'),initial);
 if(initial){assert.equal(ready.events[0].first,true);assert.equal(ready.events[0].gain,9);assert.equal(f(ready).blackhole.born,true);assert.equal(ready.events.some(e=>e.kind==='supernova'),false);}
}
// First automatic singularity also pairs with enabled nova, but a manual first
// singularity is still a standalone reset. Use the pre-reset reward ceiling.
for(const novaOn of [false,true])for(const initialOn of [false,true]){
 const seed={...atCap,cap:274,record:273,milestoneRecord:273,completedChallenges:[0,1,2,3,4,5,6,7]};
 const settings={...automation,initial:{...automation.initial,singularity:initialOn}};
 const r=run(seed,{seconds:.05,gameNova:novaOn,automation:settings});
 assert.deepEqual(r.events.filter(e=>['singularity','supernova'].includes(e.kind)).map(e=>e.kind),initialOn?(novaOn?['singularity','supernova']:['singularity']):[]);
 if(initialOn){assert.equal(r.events[0].first,true);near(f(r).blackhole.swallowed,30);assert.equal(W.cmp(f(r).cores,0)>0,novaOn);assert.ok(f(r).record<=274.1);}
}
const first=run(atCap,{seconds:0,manual:{kind:'singularity'}});
const born=f(first);assert.equal(first.events[0].kind,'singularity');assert.equal(first.events[0].gain,9);assert.equal(born.blackhole.born,true);assert.equal(born.blackhole.dm,'9');assert.equal(born.cap,B.HORIZON_LOG);assert.equal(born.energy,10);assert.equal(born.cores,0);near(born.dust/1e38,1);assert.equal(born.levels.H,0);assert.equal(born.starNodes.length,0);near(born.blackhole.swallowed,30);
// Controlled manual singularity without Elemental Memory: level zero is not a lock.
const elementSeed={...atCap,record:274,milestoneRecord:274,completedChallenges:[0,1,2,3,4,5,6,7],levels:Object.fromEntries(Object.keys(N.costs).map(k=>[k,1]))};
const elementReset=f(run(elementSeed,{seconds:0,manual:{kind:'singularity'},gameNova:false}));
assert.equal(elementReset.cores,0);
assert.ok(Object.values(elementReset.levels).every(l=>l===0));
assert.deepEqual(Object.keys(N.costs).filter(k=>!N.elementLock(k,elementReset.levels,elementReset.completedChallenges)).sort(),['Ag','Au','H','U']);
assert.equal(elementReset.completedChallenges.length,8);
assert.equal(N.elementLock('He',{H:1},elementReset.completedChallenges),null);
const capped={...born,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,blackhole:{...born.blackhole,energyPeak:B.HORIZON_LOG}};
assert.equal(born.darkMatter,9);assert.equal(pre.darkMatter,0);
for(const age of [0,300,1000]){
 const low={...born,energy:1e200,peak:1e200,novaGameAge:age,blackhole:{...born.blackhole,energyPeak:200}};
 const r=run(low,{seconds:.05});assert.equal(r.events.some(e=>e.kind==='supernova'),false);assert.equal(f(r).novaRecommended,false);
 const high=run({...capped,novaGameAge:age},{seconds:0});assert.equal(f(high).novaRecommended,true);
}
const manualLow=run({...born,energy:1e200,peak:1e200},{seconds:0,manual:{kind:'supernova'}});
assert.equal(manualLow.events[0]?.kind,'supernova');

for(const initial of [false,true])for(const game of [false,true]){
 const settings={...automation,initial:{...automation.initial,singularity:initial},blackhole:{...iv,singularity:game}};
 const ready=run(capped,{seconds:.05,automation:settings,gameNova:false});
 assert.equal(ready.events.some(e=>e.kind==='singularity'),game);
}
const before=run(capped);assert.equal(before.events[0].kind,'supernova');assert.equal(f(before).cap,B.HORIZON_LOG);assert.equal(f(before).blackhole.reward,'0');
const on={...automation,blackhole:{...iv,singularity:true}};
const cappedSing=run(capped,{automation:on});
assert.deepEqual(cappedSing.events.slice(0,2).map(e=>e.kind),['singularity','supernova']);
assert.equal(cappedSing.events[0].time,cappedSing.events[1].time);
assert.ok(W.cmp(f(cappedSing).cores,0)>0);
for(const novaOn of [false,true])for(const singularOn of [false,true]){
 const seed={...capped,cores:1e30,blackhole:{...capped.blackhole}};
 const r=run(seed,{seconds:.05,gameNova:novaOn,automation:{...automation,blackhole:{...iv,singularity:singularOn}}});
 assert.deepEqual(r.events.filter(e=>['singularity','supernova'].includes(e.kind)).map(e=>e.kind),singularOn?(novaOn?['singularity','supernova']:['singularity']):(novaOn?['supernova']:[]));
 if(singularOn){near(f(r).blackhole.swallowed,seed.blackhole.swallowed+30);assert.equal(W.cmp(f(r).cores,0)>0,novaOn);}
}

const breach={...capped,energy:'1e400',peak:'1e400',blackhole:{...capped.blackhole,research1:[8],energyPeak:400,novaSinceSingularity:1,dm:'100000',earned:'100000',singularityGameAge:0}};
const wait=run(breach);assert.equal(wait.events.length,0);assert.equal(f(wait).waitingSingularity,true);assert(W.log(f(wait).energy)>B.HORIZON_LOG);assert.equal(f(wait).cap,B.HORIZON_LOG);
const after=run({...breach,blackhole:{...breach.blackhole,singularityGameAge:2}},{automation:on});assert.deepEqual(after.events.slice(0,2).map(e=>e.kind),['singularity','supernova']);assert.equal(after.events[0].gain,6);assert.ok(W.cmp(f(after).cores,0)>0);assert.equal(f(after).blackhole.dm,'100006');assert.equal(after.events[0].time,after.events[1].time);
const recovery=run({...breach,blackhole:{...breach.blackhole,novaSinceSingularity:0}},{automation:on});assert.equal(recovery.events.length,0);assert.equal(f(recovery).waitingSingularity,true);assert.equal(f(recovery).climbingGenesis,false);
const climb=run({...breach,blackhole:{...breach.blackhole,novaSinceSingularity:0}});assert.equal(climb.events.length,0);assert.equal(f(climb).climbingGenesis,true);
const singularOnly=run({...breach,blackhole:{...breach.blackhole,singularityGameAge:2}},{automation:on,gameNova:false});assert.equal(singularOnly.events[0].kind,'singularity');assert.equal(singularOnly.events[0].gain,6);
const trial=run({...born,blackhole:{...born.blackhole,trial:0,trialGameAge:301,trialCooldown:300}},{automation:{...automation,blackhole:{...iv,trials:true}}});assert.equal(f(trial).blackhole.trial,0);assert.ok(!trial.events.some(e=>e.kind==='horizonTrialExit'));
const choices={...born,blackhole:{...born.blackhole,mass:90,peak:90,dm:'1000000',earned:'1000000',research2:[],researchChoices:{}}};
const noChoice=run(choices,{seconds:.1,automation:{...automation,blackhole:{...iv,research:true}}});assert.ok(!f(noChoice).blackhole.research2.some(i=>i>=4&&i<=7));
const picked=run(choices,{seconds:.1,researchChoices:{0:5,1:7},automation:{...automation,blackhole:{...iv,research:true}}});assert.ok(f(picked).blackhole.research2.includes(5)&&f(picked).blackhole.research2.includes(7));assert.ok(!f(picked).blackhole.research2.includes(4)&&!f(picked).blackhole.research2.includes(6));
const redefined=f(run(f(picked),{seconds:0,manual:{kind:'bhRedefine'}}));assert.deepEqual(redefined.blackhole.researchChoices,{});assert.deepEqual(redefined.blackhole.research2,f(picked).blackhole.research2.filter(i=>i<4||i>7));
const memory={...capped,cores:1e20,starNodes:[0,1],starPrevious:[0,1],levels:{H:4,Au:3,U:2},blackhole:{...capped.blackhole,research1:[1,5]}};
const kept=f(run(memory,{seconds:0,manual:{kind:'singularity'}}));assert.deepEqual(kept.starNodes,[0,1]);assert.equal(kept.levels.H,4);assert.equal(kept.levels.U,2);
const active={...born,blackhole:{...born.blackhole,active:true,remaining:10,mass:2,peak:2,massTickCarry:0}};
const a=f(run(active,{seconds:1,policy:'off',gameNova:false}));const p=B.derive(active.blackhole).p;near(a.blackhole.mass,2+B.MASS_GROWTH_LOG10*p*Math.floor((a.time+1e-9)/.05)*.05);
const feed=f(run({...capped,blackhole:{...capped.blackhole,mass:1,peak:1}},{automation:{...automation,blackhole:{...iv,feed:true}},seconds:.1}));assert(feed.blackhole.feeds>born.blackhole.feeds);assert(feed.cores>0);
const manual=f(run({...born,blackhole:{...born.blackhole,dm:'100',earned:'100'}},{seconds:0,manual:{kind:'bhResearch',tier:2,index:0}}));assert(manual.blackhole.research2.includes(0));assert.equal(manual.blackhole.dm,'40');
console.log('PASS IV first singularity, caps, reset priority, retention, waiting, active mass, feeding and research');
