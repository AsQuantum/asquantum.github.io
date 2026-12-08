const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/supernova.js');
require('../scripts/models/best-route.js');
for(const options of [{fromStart:true,startPreset:'start'},{startPreset:'full-map'},{},{fromStart:true,route:OG_BEST_ROUTE.rounds}]){
 const f=SupernovaModel.simulate({...options,seconds:0}).points[0];
 assert.equal(f.energy,10);assert.equal(f.peak,10);
}
const result=SupernovaModel.simulate({startPreset:'full-map',seconds:180,policy:'cap',gameNova:true,autoStars:false,autoChallenges:false});
const collapse=result.points.filter(p=>p.event==='collapse'&&p.energy===10),nova=result.points.filter(p=>p.event==='supernova');
assert.ok(collapse.length);assert.ok(nova.length);assert.ok(nova.every(p=>p.energy===10));
const replay=SupernovaModel.simulate({fromStart:true,timeFlow:2.53,seconds:3600,route:OG_BEST_ROUTE.rounds,policy:'off',gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false});
assert.equal(replay.halt,'complete');assert.equal(replay.points.at(-1).nodes.length,37);assert.equal(replay.elapsed,OG_BEST_ROUTE.seconds);
assert.ok(replay.points.filter(p=>p.event==='collapseBuy').every(p=>p.energy===10));
console.log('PASS fixed reset energy',collapse.length,nova.length,replay.elapsed);

for(const timeFlow of [1,2.53,20]){
 const r=SupernovaModel.simulate({fromStart:true,timeFlow,seconds:3600*2.53/timeFlow,route:OG_BEST_ROUTE.rounds,policy:'off',gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false});
 assert.equal(r.halt,'complete');assert.ok(Math.abs(r.elapsed*timeFlow-OG_BEST_ROUTE.replayBaseSeconds)<1e-8);
 let previous=0;for(const [i,e] of r.events.filter(e=>e.kind==='collapseBuy').entries()){assert.ok(Math.abs((e.time-previous)*timeFlow-OG_BEST_ROUTE.replayRoundBaseSeconds[i])<1e-8);previous=e.time}
}
console.log('PASS current route replay time and 1x/2.53x/20x invariance');

// Even callers supplying a full catalogue or V+ profile cannot contaminate
// primordial/full-map/replay simulations. All six factors are neutral.
const OP=OGOrbitProduction,neutral=OP.normalizeAchievement();
const injected={achievementEffects:{count:284,multiplier:952.1823241038212,alignment:1.1,click:2,dust:1.1,novaCore:1.2,revolution:1.05},achievements:284,achievementMultiplier:952.1823241038212,higherEffects:{energyFactors:[['test',1e20]],timeFactors:[['test',10]],speedFactors:[['test',2]],novaRewardMultiplier:1e4,dustMultiplier:10},lateProfile:{invalidForEarly:true}};
for(const mode of [{startPreset:'primordial',fromStart:true},{universeMode:'primordial',fromStart:true},{startPreset:'full-map'},{startPreset:'start',fromStart:true}]){
 const base={...mode,seconds:1,timeFlow:1,gameNova:false,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false};
 const plain=SupernovaModel.simulate(base),isolated=SupernovaModel.simulate({...base,...injected});
 assert.deepEqual(isolated,plain,JSON.stringify(mode));
 assert.deepEqual(isolated.points.at(-1).orbitProductionContext.achievementEffects,neutral);
 for(const kind of OP.achievementKinds)assert.equal(OP.achievementFactor(isolated.points.at(-1).orbitProductionContext.achievementEffects,kind),1);
}
const contaminatedReplay=SupernovaModel.simulate({fromStart:true,timeFlow:2.53,seconds:3600,route:OG_BEST_ROUTE.rounds,policy:'off',gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false,...injected});
assert.equal(contaminatedReplay.halt,'complete');
assert.equal(contaminatedReplay.elapsed,replay.elapsed);
assert.deepEqual(contaminatedReplay.events,replay.events);
assert(contaminatedReplay.points.every(f=>f.orbitProductionContext.achievementEffects.count===0&&OP.achievementKinds.every(k=>OP.achievementFactor(f.orbitProductionContext.achievementEffects,k)===1)));
console.log('PASS primordial, early full-map and historical route reject all six achievement factors, count and V+ effects');
