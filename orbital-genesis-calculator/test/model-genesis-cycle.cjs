'use strict';
const assert=require('node:assert/strict');
const C=require('../scripts/models/genesis-cycle-series.js');
const R=require('../scripts/models/genesis-cycle-round.js');
const M=OGMultiverseSelection,zero=M.empty(),D=[0,4,0,0,4,4,0,4];
const options={P:100,n:90,distortion:D};
const a=C.compare(options);
assert.equal(R.config().capStart,100);
assert.equal(R.config().recordStart,100);
assert(a.stats[0].reward>0&&a.stats[0].time>0);
for(const row of [a.normal,a.first,a.same]){
 assert(row.energy>=row.req);
 assert(Math.abs(row.end-row.actualStart-row.growth)<1e-6);
 const ss=row.events.filter(e=>e.type==='singularity');
 for(const e of ss){assert(e.reason==='time'?e.age>=2-1e-9:e.dueReward&&e.age<2);assert(e.t>=0)}
 assert(ss.at(-1).age>=2-1e-9);
 for(let i=1;i<ss.length;i++)assert(Math.abs(ss[i].t-ss[i-1].t-ss[i].age)<1e-8);
 assert(row.events.every((e,i)=>e.type===(i%2?'nova':'singularity')));
}
// Capped stardust reward changes the reduced engine trajectory; the
// 2s/30% classification and exact counts remain regression-tested.
assert.equal(a.stats[0].time,397);
assert.equal(a.stats[0].total,414);
assert.equal(a.stats[1].time,1834);
assert.equal(a.stats[1].total,1851);
const at50=C.compare({...options,n:50});
assert(!at50.sameHistory);
assert.equal(at50.firstRatio,at50.sameRatio);
const none=C.compare({...options,n:60,distortion:zero});
assert.equal(none.firstRatio,1);
assert.equal(none.sameRatio,1);
const round=R.simulate(60,zero,0,R.config({P:100,elementLevels:{},autoElements:true,novaPolicy:'cycle'}));
const c=R.config({P:100,initialDustLog:0,coreStart:0});
const probe=R.simulate(90,zero,1e7,c,{trace:true,probeTicks:1});
const before=probe.rows[0],after=probe.rows.at(-1),dt=OGGenesisCycleEffects.state(zero,c).dt;
const multiplier=c.dustRewardLog+Math.log10(Math.max(1,before.record-39)/61);
const h=Math.min(after.peak,Math.log10(Number.MAX_VALUE)),cap=Math.min(306,after.cap);
const reward=multiplier+.12*(Math.min(h,cap)-12)+Math.log10(1+Math.max(0,h-cap)/6);
const passive=.01+.02*c.L+.30+(before.record>=110?.01:0)+(before.record>=206?.1:0);
assert(after.peak>1e6);
assert(Math.abs(after.dust-R.add(before.dust,reward+Math.log10(passive*dt)))<1e-8);
assert.equal(round.autoFed,-Infinity);assert.equal(round.singularityFed,-Infinity);assert.equal(round.collapses,0);
assert.throws(()=>C.compare({...options,n:49}));
assert.throws(()=>C.compare({...options,P:0}));
console.log('PASS shared Genesis cycle, fixed P, 2s vs 30%, no feeding, first/same histories');
