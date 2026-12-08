'use strict';
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');
require('../scripts/models/distortion-analytic.js');
require('../scripts/models/genesis-runtime.js');
const assert=require('node:assert/strict'),R=OGGenesisRuntime,B=OGBlackHole,G=OGGenesisBonuses;
const profile=R.profile(),options={lateProfile:profile,power:100,maxRung:65};
const initial=R.inheritedPower(profile,100);
assert.equal(initial.fixedPower,null);assert(initial.initialDisk>0);
assert.equal(initial.initialDisk,67);
assert.equal(initial.power,profile.power);
assert.equal(initial.initialSwallowed,0);
assert(Math.abs(initial.startingPower-95.6)<1e-8);
for(const L of [1,12,20]){
 const p=R.profile(L),ceiling=17+1.3*L;
 for(const P of [1,ceiling,ceiling+.1]){
  const x=R.inheritedPower(p,P);
  assert.equal(x.initialDisk,0);assert.equal(x.power,p.power);
  assert(Math.abs(x.startingPower-(ceiling-4))<1e-8);
 }
 const x=R.inheritedPower(p,ceiling+1);
 assert.equal(x.initialDisk,1);assert(Math.abs(x.startingPower-(ceiling-3))<1e-8);
}
let frame=null,elapsed=0,rows=[],v;
for(let i=0;i<100;i++){
 v=R.highRungSlice({...options,resume:frame,elapsed,sliceSeconds:5});
 frame=v.frame;elapsed=v.elapsed;rows.push(...v.rows);
 assert(!v.limit,JSON.stringify({rung:v.rung,reason:v.reason}));
 if(v.complete)break;
}
assert(v.complete);assert.equal(rows.length,65);assert.equal(rows.at(-1).rung,65);
assert.equal(rows[0].requirementLog,G.requirementLog(0,profile.requirement));
for(let i=0;i<rows.length;i++){
 assert.equal(rows[i].rung,i+1);
 assert(Math.abs(rows[i].elapsed-(rows[i-1]?.elapsed??0)-rows[i].duration)<1e-6);
}
assert(Math.abs(rows.at(-1).elapsed-elapsed)<1e-6);
assert.equal(v.frame.blackhole.swallowed,0);assert.equal(B.derive(v.frame.blackhole).spin,0);
assert(v.disk>=initial.initialDisk);assert(v.power>=initial.startingPower-1e-7);
const sample={...B.defaults(),born:true,swallowed:initial.initialSwallowed,research1:[7],research2:[0,9],trials:[3],extraPower:initial.power,levels:[initial.initialDisk,10,10],dm:B.storeLog(Math.log10(2)+initial.initialDisk*Math.log10(4))};
const before=B.derive(sample).p;assert(Math.abs(before-initial.startingPower)<1e-8);
assert(B.buyUpgrade(sample,0));assert(Math.abs(B.derive(sample).p-before-1)<1e-8);
console.log('PASS incremental 0–65 calculation and inherited power purchase',JSON.stringify({elapsed,power:v.power,initialDisk:initial.initialDisk,disk:v.disk}));

let state={phase:'warmup',resume:null,elapsed:0,simulated:0},optRows=[],o;
for(let i=0;i<150;i++){
 o=R.freezeOptimalSlice({...options,...state,sliceSeconds:5});
 assert(!o.limit);
 optRows.push(...o.rows);
 state={phase:o.phase,resume:o.frame,elapsed:o.elapsed,simulated:o.simulated};
 if(o.complete)break;
}
assert(o.complete);assert.equal(optRows.length,11);
const exact=R.optimizeFreeze(options);
assert.equal(optRows.length,exact.rows.length);
for(let i=0;i<optRows.length;i++){
 assert.equal(optRows[i].rung,exact.rows[i].rung);
 assert(Math.abs(optRows[i].time-exact.rows[i].time)<1e-6,JSON.stringify([optRows[i],exact.rows[i]]));
}
const a=R.highRungSlice({...options,sliceSeconds:5,compact:false,fastTiming:false}),b=R.highRungSlice({...options,sliceSeconds:5});
assert.deepEqual(a.rows,b.rows);assert.deepEqual(a.frame,b.frame);
console.log('PASS streaming optimum and compact equivalence');

// Exercise the actual high-rung runtime with and without the timer certificate.
function collect(fastTiming,compact,sliceSeconds=30){
 const started=performance.now(),rows=[];let frame=null,elapsed=0,last;
 for(let i=0;i<300;i++){
  last=R.highRungSlice({...options,maxRung:75,resume:frame,elapsed,sliceSeconds,fastTiming,compact});
  assert(!last.limit);rows.push(...last.rows);frame=last.frame;elapsed=last.elapsed;
  if(last.complete)break;
 }
 assert(last.complete);return {rows,frame,elapsed,wall:performance.now()-started};
}
const reference=collect(false,false),optimized=collect(true,true,7.35);
assert.deepEqual(optimized.rows.map(r=>({...r,duration:Math.round(r.duration*20),elapsed:Math.round(r.elapsed*20)})),reference.rows.map(r=>({...r,duration:Math.round(r.duration*20),elapsed:Math.round(r.elapsed*20)})));
for(const k of ["energy","peak","levels","purchases","orbits","cores","dust","blackhole"])assert.deepEqual(optimized.frame[k],reference.frame[k],k);
assert.equal(Math.round(optimized.elapsed*20),Math.round(reference.elapsed*20));
// Larger UI batches must not affect simulated settlement or resources.
const longSlice=collect(true,true,300);
assert.deepEqual(longSlice.rows.map(r=>({...r,duration:Math.round(r.duration*20),elapsed:Math.round(r.elapsed*20)})),reference.rows.map(r=>({...r,duration:Math.round(r.duration*20),elapsed:Math.round(r.elapsed*20)})));
for(const k of ["energy","peak","levels","purchases","orbits","cores","dust","blackhole"])assert.deepEqual(longSlice.frame[k],reference.frame[k],k);
let largeOpt={phase:'warmup',resume:null,elapsed:0,simulated:0},largeRows=[];
for(let i=0;i<30;i++){
 const v=R.freezeOptimalSlice({...options,...largeOpt,sliceSeconds:300});
 assert(!v.limit);largeRows.push(...v.rows);
 largeOpt={phase:v.phase,resume:v.frame,elapsed:v.elapsed,simulated:v.simulated};
 if(v.complete)break;
}
assert.equal(largeRows.length,optRows.length);
for(let i=0;i<largeRows.length;i++){
 assert.equal(largeRows[i].rung,optRows[i].rung);
 assert(Math.abs(largeRows[i].time-optRows[i].time)<1e-6);
 assert.equal(largeRows[i].heat,optRows[i].heat);
}
console.log('PASS 300s chunk size parity for both calculators');
const rich={...sample,dm:B.storeLog(100)};
assert(B.timerOnlyBefore(rich,100,1e6));
assert(!B.timerOnlyBefore({...rich,dm:'0'},100,1e6));
console.log('PASS exact 0–75 parity, elapsed '+optimized.elapsed+'s, original '+reference.wall.toFixed(1)+'ms optimized '+optimized.wall.toFixed(1)+'ms');
