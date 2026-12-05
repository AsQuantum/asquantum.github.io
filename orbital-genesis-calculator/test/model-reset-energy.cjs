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
