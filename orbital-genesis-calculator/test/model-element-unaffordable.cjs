'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const E=OGSupernovaProgression,W=OGWide,levels=Object.fromEntries(Object.keys(E.costs).map(k=>[k,E.maxLevel(k)===Infinity?1000:E.maxLevel(k)]));
for(const cores of ['1e350','1e600']){
 const s={levels:{...levels},cores,completedChallenges:[0,1,2,3,4,5,6,7]},copy=JSON.stringify(s);
 assert.equal(E.buyElements(s),0);assert.equal(JSON.stringify(s),copy);
}
const s={levels:{...levels},cores:'1e10000',completedChallenges:[0,1,2,3,4,5,6,7]};
assert(W.cmp(E.buyElements(s),0)>0);
console.log('PASS no-affordable-element early return and high-count purchase');

// Large absolute balances with only a handful of available purchases
// do not need the arbitrary-precision geometric solver.
const oldBatch=W.geometricPurchase;let calls=0;
W.geometricPurchase=(...a)=>{calls++;return oldBatch(...a)};
try{
 const near={levels:{...levels,H:1000,C:1000,Au:1000,Fe:1000},cores:W.mul(E.costs.H(1000),1.01),completedChallenges:[0,1,2,3,4,5,6,7]};
 const slow=structuredClone(near),n=E.buyElements(near),m=E.buyElements(slow,100);
 assert.equal(n,m);assert.deepEqual(near,slow);assert.equal(calls,0);
 const f=OrbitalModel.simulate({nodes:Array.from({length:37},(_,i)=>i),seconds:0}).points[0];
 for(const e of ['1e100000','1e10000000000000000','ee10000']){
  const prices=Array(8).fill('ee10001'),x={...f,energy:e,prices,purchases:[9e15,0,0,0,0,0,0,0],maxorb:8};
  for(let i=0;i<8;i++)assert.equal(OrbitalModel.affordableOrbit(x,i).count,0);
 }
 assert.equal(calls,0);
 console.log('PASS ordinary-size element purchases and unaffordable high-exponent UI previews');
}finally{W.geometricPurchase=oldBatch}

// BuyElementCore: integral price, exact logarithmic debit, no floor on the remaining wallet.
for(const auto of [false,true]){const q={levels:{...levels,H:0},cores:1.5,completedChallenges:[0,1,2,3,4,5,6,7]};if(auto)assert.equal(E.buyElements(q,1),1);else assert(E.synthesize(q,'H'));assert(Math.abs(Number(q.cores)-.5)<1e-12);assert.equal(q.levels.H,1);}
console.log('PASS fractional core balance survives manual and automatic element purchase');
