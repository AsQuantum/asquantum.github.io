'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/models/genesis-bonuses.js');
require('../scripts/models/origin-repeat.js');
require('../scripts/models/multiverse-selection.js');
require('../scripts/models/genesis-runtime.js');
require('../scripts/models/distortion-analytic.js');
require('../scripts/features/high-rung-calculator.js');
const {predict,massParameters,massPoint}=OGHighRungCalculator,B=OGBlackHole,G=OGGenesisBonuses,R=OGGenesisRuntime;
const profile=R.profile(12),frame={genesis:{totalOrigin:1e11},blackhole:{...B.defaults(),born:true,mass:20000,peak:20000,levels:[67,10,10],research1:Array.from({length:12},(_,i)=>i),research2:[0,1,2,3,8,9,10,11],trials:[0,1,2,3,4],trial:-1,extraPower:profile.power,activeBonus:profile.activeBonus,massBonus:profile.massBonus*2}};
const m=massParameters(frame,profile);assert(m);assert(Math.abs(m.p-99.6)<1e-8);assert(Math.abs(m.g-43.658305644259414)<1e-9);assert(!('k' in m));assert.equal(m.A,75.25);assert(Math.abs(m.L-76.3)<1e-9);assert(Math.abs(m.initialDelay-3.05)<1e-9);
const r=70,H=G.requirementLog(r-1,profile.requirement),anchor={rung:r,H,mass:16832.277968051552,elapsed:822.5};
const prev={rung:69,massLog:14800,duration:90,elapsed:718.6};
const row={rung:r,requirementLog:H,massLog:anchor.mass,duration:103.9,elapsed:anchor.elapsed},rows=[prev,row];
const original=JSON.stringify({rows,frame}),v=predict(rows,200,frame,profile);assert(v&&v.complete);assert.equal(v.kind,'mass');assert.equal(v.rows.length,130);assert.equal(JSON.stringify({rows,frame}),original);
let sum=anchor.elapsed;for(const point of v.rows){const n=point.rung-r,ref=massPoint(anchor,n,m);assert(Math.abs(point.massLog-(anchor.mass+(point.requirementLog-H)/m.energyPerMass))<1e-10*Math.max(1,point.massLog));assert(Math.abs(point.elapsed-ref.elapsed)<1e-10*Math.max(1,ref.elapsed));assert(Math.abs(point.requirementLog/G.requirementLog(point.rung-1,profile.requirement)-1)<1e-12);sum+=point.duration;assert.equal(point.elapsed,sum);assert.equal(point.elapsed,ref.elapsed);}
assert.equal(predict(rows,70,frame,profile),null);assert.equal(predict([{...prev,massLog:0},row],100,frame,profile),null);assert.equal(predict([prev,{...row,massLog:0}],100,frame,profile),null);
// Actual observed requirement (not the nominal previous rung) anchors the ratio.
const special={...row,requirementLog:H*.95},specialResult=predict([prev,special],r+2,frame,profile);
assert(specialResult);assert(Math.abs(specialResult.rows[0].massLog-(row.massLog+(G.requirementLog(r,profile.requirement)-special.requirementLog)/m.energyPerMass))<1e-8);
assert(Math.abs((specialResult.rows[1].massLog-specialResult.rows[0].massLog)*m.energyPerMass-(specialResult.rows[1].requirementLog-specialResult.rows[0].requirementLog))<1e-8);
// The last actual 99->100 boundary, verified against ordinary simulation.
const p99={rung:99,requirementLog:1593094.6603656383,massLog:417496.58112302894,duration:2368,elapsed:23349.7};
const v100=predict([{...prev,rung:98},p99],100,frame,profile);
assert(v100);assert(Math.abs(v100.rows[0].massLog-(p99.massLog+(v100.rows[0].requirementLog-p99.requirementLog)/m.energyPerMass))<1e-6);assert(v100.rows[0].duration>0);
assert.equal(predict([prev,{...row,requirementLog:undefined}],100,frame,profile),null);
const bigger=massParameters({...frame,blackhole:{...frame.blackhole,levels:[167,10,10]}},profile);assert(bigger.g>m.g);assert(massPoint(anchor,1,bigger).duration<massPoint(anchor,1,m).duration);
// No average duty factor: independently invert a known staircase, including
// exact active-interval boundaries, asymmetric first cycle, and later rests.
const phase={g:2,q:0,r:2,p:1,energyPerMass:1,A:4,L:7,firstA:5,firstL:7,initialDelay:3};
for(const [u,expected] of [[1,4],[5,8],[5.5,10.5],[9,14],[9.5,17.5],[13,21]]){
 const a={rung:70,H:1,mass:1,elapsed:100,nextRequirementLog:u*phase.g};
 const point=massPoint(a,1,phase);
 assert.equal(point.duration,expected,'active time '+u);
 assert.equal(point.elapsed,100+expected);
}
const phaseAnchor={rung:70,H:1,mass:1,elapsed:100,nextRequirementLog:10};
let exact=phaseAnchor.elapsed;
for(let i=1;i<=8;i++){
 const point=massPoint(phaseAnchor,i,phase);exact+=point.duration;
 assert.equal(point.elapsed,exact);
}
const max=predict(rows,1000,frame,profile);assert(max.complete&&Number.isFinite(max.rows.at(-1).elapsed));
assert.equal(max.rows.at(-1).elapsed,max.rows.reduce((sum,point)=>sum+point.duration,anchor.elapsed));
for(const L of [1,6,12,20]){const p=R.profile(L),x=massParameters(frame,p);assert(x&&x.g>0&&x.L>=x.A);}
console.log('PASS anchored mass-log slope/phase model, O(1) rung inversion, O(N) exact sum of predicted durations, ordinary requirements, power/relic changes, no mutation',JSON.stringify(m));