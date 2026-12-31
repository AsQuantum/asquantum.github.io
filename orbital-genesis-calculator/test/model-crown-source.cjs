const assert=require('node:assert/strict');
const C=require('../scripts/source-model/crown.js');
assert.equal(C.data.jetSlotS,1800); assert.equal(C.data.jetDurS,300);
assert(C.jetWindow(Date.UTC(2026,11,31,7,0)).active);
assert(C.jetWindow(Date.UTC(2026,11,31,7,4,59)).active);
assert(!C.jetWindow(Date.UTC(2026,11,31,7,5)).active);
assert.equal(C.jetWindow(Date.UTC(2026,11,31,7,5)).next,Date.UTC(2026,11,31,7,30));
for(let level=0;level<=15;level++)for(let way=0;way<=6;way++)for(const manual of [true,false])for(const elapsed of [0,100,700,1800,5400,1e9]){
 const mass=.03,target=.08;
 const by=manual?.1+.04*way:.05;
 const delta=Math.min((Math.log10(target)-Math.log10(mass))*Math.log(10),by*1.03**level*elapsed/5400);
 const expected=10**(Math.log10(mass)+delta/Math.log(10))-mass;
 const actual=C.jetGain({mass,target,elapsed,diskLevel:level,channelLevel:way,manual});
 assert(Math.abs(expected-actual)<1e-12);
 assert(actual<=target-mass+1e-12);
}
console.log('PASS Crown shared slot boundaries and 1344 source formula cases');

assert.deepEqual(C.workLevel('way',1),{level:1,star:2,mass:0,cost:900});
assert(Math.abs(C.workLevel('disk',2).mass-.01*8**.06)<1e-12);
assert.equal(C.workLevel('disk',15).star,3);
assert.equal(C.workLevel('way',7),null);

for(const x of C.data.stars){const limit=C.ignitionSeconds({mass:x.m0,target:x.m1}),natural=C.ignitionSeconds({mass:x.m0,target:x.m1,feed:false});assert(Math.abs(limit-5400*Math.log(x.m1/x.m0))<1e-8);assert.equal(natural,limit/.4);}
