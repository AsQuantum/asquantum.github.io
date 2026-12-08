'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/late-profile.js');
const B=OGBlackHole,W=OGWide,L=OGLateProfile;
let checks=0;
for(const disk of [0,17,'1e10000'])for(const trial of [-1,2,4])for(const fixedPower of [null,2.5])for(const mass of [0,100]){
 const s={...B.defaults(),mass,peak:mass,levels:[disk,10,10],swallowed:1234,extraPower:L.extraPower(12)-4,research1:[7],research2:[0,9],trials:[3],trial,fixedPower};
 const d=B.powerBreakdown(s,{lateSources:L.powerSources(12),distortionReduction:4});
 assert.deepEqual(d.p,B.spinPower(s).p);
 assert.deepEqual(d.power.value,B.derive(s).p);
 assert.equal(d.power.sources.find(x=>x.id==='IV|item:disk').value,disk);
 assert.equal(d.power.sources.find(x=>x.id==='IV|research:1:7').value,trial===2?0:2);
 assert.equal(d.power.sources.find(x=>x.id==='blackhole.extraPower').sources.length,6);
 const extra=d.power.sources.find(x=>x.id==='blackhole.extraPower');
 assert.deepEqual(extra.sections.map(x=>x.era),['V','VI']);
 assert.deepEqual(extra.sections.map(x=>x.items.length),[4,2]);
 assert.deepEqual(extra.sources.map(x=>x.id.split('|')[0]),['V','V','V','V','VI','VI']);
 const shuffled=B.powerBreakdown(s,{lateSources:[...L.powerSources(12)].reverse(),distortionReduction:4});
 assert.deepEqual(shuffled.power.sources.find(x=>x.id==='blackhole.extraPower').sections.map(x=>x.era),['V','VI']);

 if(trial===4)assert.equal(d.power.value,1);
 if(trial!==4&&fixedPower===2.5)assert.equal(d.power.value,2.5);
 if(!d.power.override)assert.equal(W.cmp(d.power.value,W.max(1,d.power.raw)),0);
 checks++;
}
const unknown=B.powerBreakdown({...B.defaults(),extraPower:7},{lateSources:L.powerSources(12)});
assert.equal(unknown.power.sources.find(x=>x.id==='blackhole.extraPower').sources,undefined);
console.log('PASS '+checks+' power breakdown cases; actual value, overrides, source grouping and unknown aggregate');
