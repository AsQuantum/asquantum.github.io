const assert=require('node:assert/strict'),R=require('../scripts/source-model/relic-offers.js');
assert.deepEqual(R.rarityWeights(0),[60,30,10]);
assert.deepEqual(R.rarityWeights(1),[60,45,22.5]);
assert.equal(R.charge(0,3600),1);
assert.equal(R.charge(5,7200),6);
assert.equal(R.charge(11,7200,1,12),12);
assert.equal(R.nextTime(.5,2),900);
const levels=Array(48).fill(0),hidden=Array(48).fill(true);hidden[0]=hidden[3]=hidden[5]=false;
assert.deepEqual(R.drawRelics({levels,hidden,random:()=>0,choices:8}),[0,3,5]);
assert.deepEqual(R.drawRelics({levels,hidden,random:()=>.99,choices:8}),[5,3,0]);
levels[5]=5;
assert.deepEqual(R.drawRelics({levels,hidden,random:()=>.99}),[3,0]);
assert.equal(R.autoPick([0,3,5],levels,{smart:true}),3);
assert.equal(R.autoPick([0,3,5],levels,{smart:false,random:()=>0}),0);
assert.equal(R.score(3,levels),17);
// Equivalent formula using only the two original UI counters and discovery speed.
for(const rate of [1,1.5,2,3])for(const before of [0.125,1,2.5,5.75])for(const elapsed of [0,15,900,3600,10000]){
 const interval=3600/rate,t0=R.nextTime(before,rate),found=Math.floor(before);
 const projected=Math.min(6,found+Math.floor((elapsed+interval-t0)/interval));
 const actual=R.charge(before,elapsed,rate,6);
 assert.equal(projected,Math.floor(actual),JSON.stringify({rate,before,elapsed}));
 if(projected<6){const timer=interval-((elapsed+interval-t0)%interval);assert(Math.abs(timer-R.nextTime(actual,rate))<1e-8)}
}
console.log('PASS source relic charge, caps, rarity weights, unique candidates, smart score');
