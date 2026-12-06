const assert=require('node:assert/strict');
require('../scripts/models/legacy-genesis.js');
const M=OGLegacyGenesis,params={k:1.1,bonus:1.2,q:.5,massEffect:2,power:10,spark:.2};
const near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),JSON.stringify({a,b}));
assert.equal(M.target(0,1.1,1.2),0);
near(M.target(20,1.1,1.2),1200);near(M.target(21,1.1,1.2),1320);
near(M.elapsed(1,1,1,params),600);
const none=Array(8).fill(0);
for(const prior of [0,1,21,100])for(const end of [1,20,21,60]){
 near(M.comboRatio(none,params,false),1);
 near(M.comboElapsed(end,prior,2,none,false,params),M.elapsed(end,prior,2,params));
}
for(let i=0;i<8;i++)for(let lv=1;lv<=4;lv++){
 const levels=Array(8).fill(0);levels[i]=lv;
 assert.ok(Number.isFinite(M.comboRatio(levels,params,true)));
 assert.ok(Number.isFinite(M.comboElapsed(50,55,2,levels,true,params)));
}
console.log('PASS legacy calculators run without DOM or locale, common no-debuff equivalence');
