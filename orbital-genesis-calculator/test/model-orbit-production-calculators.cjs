'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');require('../scripts/models/distortion-analytic.js');require('../scripts/models/genesis-runtime.js');
const R=OGGenesisRuntime,a={count:200,multiplier:952.18},base={lateProfile:R.profile(),power:100,maxRung:55,sliceSeconds:30};
let legacy={achievements:a.count,achievementMultiplier:a.multiplier},modern={achievementEffects:a};
const allEffects=process.argv.includes('all-effects');
if(allEffects){
 require('../scripts/features/achievement-data.js');
 const sources=OGAchievementData.items.filter(x=>OGOrbitProduction.achievementKinds.includes(x.reward?.kind)).map(x=>[x.id,x.reward.kind,x.reward.value]);
 const config={count:200,sources};
 legacy={achievementEffects:config};modern={achievementEffects:OGOrbitProduction.fromAchievementSources(config)};
}
function high(input){
 let frame=null,elapsed=0,rows=[];
 for(let i=0;i<80;i++){
  const r=R.highRungSlice({...base,...input,resume:frame,elapsed});
  assert(!r.limit,JSON.stringify({rung:r.rung,reason:r.reason}));
  frame=r.frame;elapsed=r.elapsed;rows.push(...r.rows);
  if(r.complete)return {frame,elapsed,rows};
 }
 throw Error('high-rung test did not finish');
}
function freeze(input){
 let state={phase:'warmup',resume:null,elapsed:0,simulated:0},rows=[];
 for(let i=0;i<80;i++){
  const r=R.freezeOptimalSlice({...base,...input,...state});
  assert(!r.limit,JSON.stringify({rung:r.rung,reason:r.reason,phase:r.phase}));
  rows.push(...r.rows);state={phase:r.phase,resume:r.frame,elapsed:r.elapsed,simulated:r.simulated};
  if(r.complete)return {state,rows};
 }
 throw Error('freeze test did not finish');
}
const start=performance.now(),mode=process.argv[2];
if(mode!=='freeze'){
 const h=high(legacy),j=high(modern);
 assert.deepEqual(h,j);assert.equal(h.rows.length,55);
 console.log('PASS high-rung 1-55 legacy vs achievement snapshot',JSON.stringify({rungs:h.rows.length,time:h.elapsed,ms:performance.now()-start}));
}
if(mode!=='high'){
 const f=freeze(legacy),g=freeze(modern);
 assert.deepEqual(f,g);assert.equal(f.rows.at(-1).rung,55);
 console.log('PASS freeze warmup and full measurement to 55 legacy vs snapshot',JSON.stringify({rungs:f.rows.length,simulated:f.state.simulated,ms:performance.now()-start}));
}
