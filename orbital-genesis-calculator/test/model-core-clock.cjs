'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
const O=OrbitalModel;
const automation={initialFallback:true,initial:{buy:false,conjunction:false,well:false,upgrade:false}};
const opts={seconds:0,timeFlow:1,baseTimeFlow:1,nodes:[7],initialEnergy:10,automation};
for(const extra of [1,1.25,1.2,120,1e18]){
 const config={...opts,extraTimeFactors:[['timeBlackhole',extra]]};
 const seed=O.simulate(config).points[0],start={...seed,overdriveCharge:.08};
 const end=O.simulate({...config,resume:start,seconds:1}).points.at(-1);
 assert.ok(Math.abs(end.overdriveCharge-.055)<1e-10,JSON.stringify({extra,over:end.overdriveCharge}));
 assert.ok(Math.abs(OGWide.log(end.energy)-Math.log10(10+extra))<1e-9);
 const cu=O.simulate({...config,seconds:1,autoTouchRate:5}).points.at(-1);
 assert.ok(Math.abs(OGWide.log(cu.autoTouchCount)-Math.log10(Math.floor(5*extra+1e-9)))<1e-9);
}
const seed=O.simulate(opts).points[0];
const base=O.simulate({...opts,baseTimeFlow:2.53,timeFlow:2.53,resume:{...seed,overdriveCharge:.08},seconds:1/2.53}).points.at(-1);
assert.ok(Math.abs(base.overdriveCharge-.055)<1e-10);
console.log('PASS base clock decay, production clock pulse and auto-click, wide time, primordial speed');
