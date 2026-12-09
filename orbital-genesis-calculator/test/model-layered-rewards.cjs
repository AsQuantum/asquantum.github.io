'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova-data.js');require('../scripts/models/supernova-progression.js');require('../scripts/models/blackhole.js');
const W=OGWide,B=OGBlackHole,P=OGSupernovaProgression;
for(const e of ['ee10000','ee100000']){
 const s={...B.defaults(),born:true,research1:[8],energyPeak:0};
 const peak=W.logValue(e),nova=P.rewardAt(e,306,306,{},Array.from({length:37},(_,i)=>i)),gain=B.singularityReward(s,0,peak);
 assert(W.finite(nova));assert.equal(W.cmp(nova,P.rewardAt(Number.MAX_VALUE,306,306,{},Array.from({length:37},(_,i)=>i))),0);
 const high=P.rewardAt(e,306,306,{Fe:100000},Array.from({length:37},(_,i)=>i));assert(W.finite(high)&&W.cmp(high,'1e9999')>0);
 assert(gain!==null&&W.finite(gain)&&W.cmp(gain,'1e29990')>0);
 B.settleSingularity(s,gain,nova,true);
 assert(W.cmp(s.dm,0)>0&&W.finite(s.dm)&&W.finite(s.swallowed));
 console.log('PASS layered Nova and singularity reward '+e);
}

for(const value of ['1e10000','ee10000']){
 const s={...B.defaults(),mass:100,peak:100,born:true,active:true,remaining:40,dm:value,earned:value,levels:[0,10,10],research1:[8,10],research2:[10]};
 const old=s.mass;
 assert(B.automate(s,{upgrades:true}));
 const d=B.derive(s);
 assert(W.cmp(s.levels[0],1000)>0);
 assert(W.finite(d.p)&&W.cmp(d.p,1000)>0);
 assert(W.finite(d.growth));
 B.advanceShared(s,.1,1,d.p);
 assert(W.finite(s.mass)&&W.cmp(s.mass,old)>0);
 const o=OrbitalModel.simulate({seconds:.1,timeFlow:1,baseTimeFlow:1,nodes:Array.from({length:37},(_,i)=>i),previous:Array.from({length:37},(_,i)=>i),initialEnergy:100,energyMultiplier:W.fromLogValue(s.mass),extraTimeFactors:[['blackhole',d.p]],autoTouchRate:1,peakLimit:Infinity,lateBatch:true,unboundedLateBuy:true,automation:{linked:true,groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true}});
 assert(!o.stopped&&W.finite(o.peak));
 console.log('PASS disk batch, wide power, mass and two-tick orbit production '+value+' level='+s.levels[0]);
}

for(const value of ['1e10000','ee10000']){
 const state={levels:{},cores:value,completedChallenges:[0,1,2,3,4,5,6,7]};
 const n=P.buyElements(state);
 assert(W.cmp(n,2000)>0);
 for(const k of ['H','C','Fe','Au'])assert(W.cmp(state.levels[k],1000)>0&&W.finite(state.levels[k]));
 assert(W.finite(P.coreBoost(state.cores,state.levels,306)));
 assert(W.finite(P.effects(state.levels).dustMultiplier));
 assert(W.finite(state.cores));
 console.log('PASS unlimited element batch '+value);
}
