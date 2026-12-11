'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
const O=OrbitalModel,R=OGOrbitalRules,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b].join(' vs '));
const automation={initialFallback:true,initial:{buy:false,conjunction:false,well:false,upgrade:false}};
for(const external of [1,2.53])for(const flow of [1,1.2,1.25,265.87,1e18]){
 const opts={seconds:2/external,nodes:[16],timeFlow:external,baseTimeFlow:external,extraTimeFactors:[['timeBlackhole',flow]],initialEnergy:10,automation};
 const f=O.simulate(opts).points.at(-1);
 near(f.roundGameTime,2);near(f.sourceStarEnergy,1+1.95/60);
 const reset=O.simulate({...opts,seconds:.05/external,resetFrom:f}).points.at(-1);
 near(reset.roundGameTime,.05);near(reset.sourceStarEnergy,1);
}
near(R.windEnergy(540),10);near(R.windEnergy(800),10);near(R.windEnergy(60,false),1);
console.log('PASS windbox base game clock, reset, cap, 10 flow/speed cases');
