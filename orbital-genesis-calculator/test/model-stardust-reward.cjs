'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');require('../scripts/models/genesis-cycle-series.js');require('../scripts/models/distortion-analytic.js');require('../scripts/models/genesis-runtime.js');
const W=OGWide,R=OGOrbitalRules,L=Math.log10(Number.MAX_VALUE),p=OGGenesisRuntime.profile(12);
assert.equal(R.dustReward(1e11,306,1),0);assert.equal(R.dustReward(1e12,306,1),1);
for(const H of [1e13,1e15,1e19,1e25,1e39])for(const m of [1,4,7.8,12])assert.equal(R.dustReward(H,50,m),W.floor(W.mul(m,W.pow(W.mul(H,1e-12),.12))));
for(const c of [50,100,178,280,306])for(const H of ['1e400','1e10000','ee10000'])assert.equal(W.cmp(R.dustReward(H,c,'1e350'),R.dustReward(Number.MAX_VALUE,c,'1e350')),0);
for(const [c,r,u,q] of [[96,100,2,'1.06e314'],[193,100,2,'1.68e343'],[96,306,2,'4.65e314'],[98,306,2,'1.85e315'],[12,100,1,'2.73e288'],[12,306,1,'1.20e289'],[0,100,1,'6.68e284']]){
 const m=W.mul(p.dustMultiplier,W.pow(2,c),12,r-39,u,1.1);
 const pred=R.dustReward('1e10000',306,m);
 assert(Math.abs(10**(W.log(pred)-W.log(q))-1)<.005,JSON.stringify({c,r,u,q,pred}));
}
const o=OrbitalModel.simulate({seconds:.2,timeFlow:1,baseTimeFlow:1,nodes:Array.from({length:37},(_,i)=>i),previous:Array.from({length:37},(_,i)=>i),supernovaRecord:100,initialEnergy:'1e1000',peakLimit:Infinity,dustCeiling:t=>100+t*20,passiveFraction:.55,sampleEveryTick:true,automation:{linked:false,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false}});
for(const f of o.points.slice(1)){
 const expected=R.dustReward(f.peak,100+f.time*20,12*61);
 assert(Math.abs(W.log(f.reward)-W.log(expected))<1e-10);
 assert(Math.abs(W.log(f.passiveDustRate)-W.log(W.mul(expected,.55)))<1e-10);
}
console.log('PASS early reward parity, 7 normal-universe recorded plateaus, wide energy input saturation, moving ceiling and passive reward');
