'use strict';
const assert=require('node:assert/strict'),{fixture,ach}=require('../research/test-cycle-current-model.cjs'),R=OGGenesisRuntime;
if(!OGProgression.LEGACY_CYCLE_ENABLED){
 for(const effects of [undefined,ach]){
  const {cfg,anchor}=fixture(effects),opts={...cfg,resume:anchor,seconds:4,compact:true};
  const a=SupernovaModel.simulate({...opts,acceleratedCycles:false}),b=SupernovaModel.simulate({...opts,acceleratedCycles:true});
  assert.equal(b.acceleratedCount,0);assert.deepEqual(a,b);
  const args={lateProfile:R.profile(),power:100,achievementEffects:effects,resume:anchor,maxRung:161,sliceSeconds:2};
  const x=R.highRungSlice(args),y=R.highRungSlice({...args,cyclePreview:true}),{cyclePreview,...same}=y;
  assert.deepEqual(same,x);assert.equal(cyclePreview.ok,false);assert.equal(cyclePreview.why,'global-50ms-revalidation');
 }
 const args={lateProfile:R.profile(),power:100,maxRung:75,sliceSeconds:2};
 const a=R.freezeOptimalSlice(args),b=R.freezeOptimalSlice({...args,cyclePreview:true}),{cyclePreview,...same}=b;
 assert.deepEqual(same,a);assert.equal(cyclePreview.why,'global-50ms-revalidation');
 console.log('PASS global 50ms fallback, legacy map disabled, high-rung and Freeze preview cannot change results');
 process.exit(0);
}
for(const a of [undefined,ach]){
 const {cfg,anchor}=fixture(a),opts={...cfg,resume:anchor,seconds:40,compact:true};
 const t=performance.now(),plain=SupernovaModel.simulate({...opts,acceleratedCycles:false}),mid=performance.now(),fast=SupernovaModel.simulate({...opts,acceleratedCycles:true}),end=performance.now();
 assert.equal(fast.acceleratedCount,20);assert.deepEqual(fast.points.at(-1),plain.points.at(-1));
 assert.equal(fast.events.length,plain.events.length);
 for(let i=0;i<plain.events.length;i++){const {time:x,...e}=plain.events[i],{time:y,...f}=fast.events[i];assert(Math.abs(x-y)<1e-8);assert.deepEqual(f,e)}
 const args={lateProfile:R.profile(),power:100,achievementEffects:a,resume:anchor,maxRung:161,sliceSeconds:40};
 const x=R.highRungSlice({...args,acceleratedCycles:false}),y=R.highRungSlice(args);
 assert(y.acceleratedCount>0);assert.deepEqual(x.frame,y.frame);assert.deepEqual(x.rows,y.rows);
 const z=R.highRungSlice({...args,cyclePreview:true});
 assert(z.cyclePreview);assert.equal(z.cyclePreview.horizon,150);assert.deepEqual(z.frame,y.frame);assert.deepEqual(z.rows,y.rows);assert.equal(z.elapsed,y.elapsed);assert.equal(z.acceleratedCount,y.acceleratedCount);
 assert(!Object.hasOwn(y,"cyclePreview"));
 console.log(JSON.stringify({preview:z.cyclePreview.ok?"accepted":z.cyclePreview.why,attempts:z.cyclePreview.attempts}));
 const before=JSON.stringify(anchor);const interval=OGAcceleratedCycle.estimate(anchor,cfg,40);
 assert.equal(JSON.stringify(anchor),before);
 console.log(JSON.stringify({achievement:!!a,cycles:fast.acceleratedCount,plainMs:mid-t,fastMs:end-mid,highRung:y.acceleratedCount,interval:interval.ok?'accepted':interval.why}));
}

// Natural progression through both independent calculator paths.
// The optional interval result must never alter a committed simulation field.
for(const [name,fn] of [['high',R.highRungSlice],['freeze',R.freezeOptimalSlice]]){
 let args={lateProfile:R.profile(),power:100,maxRung:75,sliceSeconds:300},accepted=0,complete=false;
 for(let i=0;i<30;i++){
  const normal=fn(args),withPreview=fn({...args,cyclePreview:true});
  const {cyclePreview:p,...actual}=withPreview;assert.deepEqual(actual,normal);
  if(p?.ok){assert(p.safe>=0&&p.safe<=150);if(p.safe)assert(p.endpoint);accepted++}
  if(normal.complete||normal.limit){assert(normal.complete);complete=true;break}
  args={...args,resume:normal.frame,elapsed:normal.elapsed,phase:normal.phase,simulated:normal.simulated};
 }
 assert(complete);assert(accepted>0,name+' has no accepted predictions');console.log(name+' accepted '+accepted+'; identical results');
}
