const assert=require('node:assert/strict');
require('../scripts/features/false-vacuum-data.js');
const D=globalThis.OGFalseVacuumData;
for(const [x,y] of [[-Infinity,1],[0,1],[1,2],[99.999,2],[100,3],[250,4],[329.999,4],[330,5],[10000,5]]) assert.equal(D.crystalRewardAtLog10(x),y);
for(const [n,y] of [[0,1],[1,2],[3,2],[4,3],[9,3],[10,4],[29,4],[30,5],[100,5]])assert.equal(D.ashReward(n),y);
assert.equal(D.rewrites.find(x=>x.id==='time-flow').factors[1],1.25);
assert.deepEqual(D.rewrites.find(x=>x.id==='heat').factors,[.8,1.25]);
assert.equal((15.972*.9*1.1*1.25).toFixed(2),'19.77');
console.log('PASS crystal threshold, ash candidate, rewrite data');

assert.deepEqual(D.researchLayout.map(x=>x.filter(Boolean)),D.valleys.slice(0,5));
assert.equal(D.researchLayout.flat().filter(Boolean).length,12);

assert.equal(D.research.find(x=>x.id==='wall1').heat,38);
assert.equal(D.research.find(x=>x.id==='wall3').minimumValley,5);
assert.equal(D.research.reduce((a,r)=>a+r.heat,0),1141);

assert.equal(D.collapseSeconds(0,false),40);
assert.equal(D.collapseSeconds(.5,true),70);
assert.equal(D.collapseSeconds(.5,true,true),Infinity);
assert.equal(D.collapseProbability(80,false),.8);
assert(Math.abs(D.collapseProbability(80,true)-2/3)<1e-12);
assert.equal(D.collapseProbability(100,false,true),0);
for(const [u,stable,k] of [[.01,false,4],[.3,false,5],[.5,false,6],[.7,false,7],[.9,false,8],[.8,true,8]])assert.equal(D.optimalStopLayer(u,stable),k);
assert.equal(D.optimalStopLayer(.01,false,true),8);
console.log('PASS collapse timing and optimal stop');

const price=D.fullDecayNewest({valley:4,wallLevel:3,rungGap:25,pairs:10});
assert.equal(Math.ceil(D.holdPrice(price,0)),30000);
assert.equal(Math.ceil(D.ripePrice(price,0,4)),Math.ceil(2*price));
assert.equal(D.ripePrice(price,4,4),null);
assert.equal(D.ripePrice(price,0,5),null);

const model=require('../scripts/source-model/false-vacuum-estimate.js');
require('../scripts/source-model/false-vacuum-estimate-result.js');
const estimate=model.estimate();
assert.deepEqual(estimate,OGFalseVacuumEstimateResult);
const [none,early,all,late]=estimate.rows;
assert.equal(none.pairs,0);assert.equal(early.pairs,10);assert.equal(all.pairs,15);assert.equal(late.pairs,15);
assert(early.vacuum>none.vacuum&&Math.abs(early.seconds-none.seconds)<1);
const sample=model.sampleCheck(1024);for(let i=0;i<sample.length;i++){assert(Math.abs(sample[i].seconds-estimate.rows[i].seconds)<1);assert(Math.abs(sample[i].vacuum-estimate.rows[i].vacuum)/estimate.rows[i].vacuum<.01);}
assert(all.seconds<late.seconds&&all.vacuum>late.vacuum);
assert(estimate.rows.every(x=>x.spentHeat===1742));
assert(estimate.rows.every(x=>x.spentVacuum===3265000&&Math.abs(x.earnedVacuum-x.spentVacuum-x.vacuum)<1e-6));
assert.deepEqual(estimate.rows.map(x=>x.bubbles),[151,151,161,181]);
console.log('PASS X pairing estimates and deterministic generated data');

assert.equal(D.terrain.points,48);assert(D.terrain.centers.every((v,i)=>i===0||D.potential(v)<D.potential(D.terrain.centers[i-1])));
assert(Math.abs(D.potential(.1)-.8)<1e-5);assert(Math.abs(D.potential(.9)-.05)<1e-5);
console.log('PASS source landscape potential and six valleys');
