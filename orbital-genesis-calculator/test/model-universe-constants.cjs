const assert=require('node:assert/strict');require('../scripts/models/universe-constants.js');
const U=OGUniverseConstants;assert.deepEqual(U.base,[1e15,1e30,3,1e10,1e6,10,100,2]);
for(let i=0;i<8;i++)for(const r of [false,true])for(const l of [false,true]){const e=U.effect(i,r,l);assert.equal(e.requirement,.98);assert.equal(e.main,U.base[i]**((r?1.5:1)*(l?2:1)))}
assert.equal(U.effect(2,false,true).main,9);assert.equal(U.effect(7,true,true).main,8);
console.log('PASS 8 constants x 4 enhancement configurations, independent requirement cut');
