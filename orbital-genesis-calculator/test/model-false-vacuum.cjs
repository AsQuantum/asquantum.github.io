const assert=require('node:assert/strict');
require('../scripts/features/false-vacuum-data.js');
const D=globalThis.OGFalseVacuumData;
for(const [x,y] of [[-Infinity,4],[0,4],[329.999,4],[330,5],[330+Math.log10(1.01),5],[10000,5]]) assert.equal(D.crystalRewardAtLog10(x),y);
for(const [n,y] of [[0,1],[1,2],[3,3],[7,4],[15,5],[20,5],[31,6]])assert.equal(D.ashReward(n),y);
assert.equal(D.rewrites.find(x=>x.id==='time-flow').factor,1.25);
assert.deepEqual(D.rewrites.find(x=>x.id==='heat').factors,[.8,1.25]);
assert.equal((15.972*.9*1.1*1.25).toFixed(2),'19.77');
console.log('PASS crystal threshold, ash candidate, rewrite data');

assert.deepEqual(D.researchLayout.map(x=>x.filter(Boolean)),D.valleys.slice(0,5));
assert.equal(D.researchLayout.flat().filter(Boolean).length,12);
