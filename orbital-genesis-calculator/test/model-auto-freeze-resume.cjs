'use strict';
const assert=require('node:assert/strict');
for(const f of ['star-data','orbital','blackhole','supernova','genesis-bonuses','origin-repeat','multiverse-selection','genesis-runtime'])require('../scripts/models/'+f+'.js');
const R=OGGenesisRuntime,p=R.profile(),minimum=OGGenesisBonuses.freezeRequiredRung(p.freeze),cfg=R.calculationConfig({lateProfile:p,power:100}),base=SupernovaModel.simulate({...cfg,seconds:0}).points.at(-1);
let count=0;
for(const [rung,seen,opportunity,due] of [[minimum-1,false,false,false],[minimum,false,false,false],[minimum,true,true,true],[minimum+1,true,false,true],[minimum+14,true,false,true],[minimum+15,false,false,false],[minimum+30,false,false,true]]){
 for(const roundAge of [0,2.75])for(const seconds of [0,.05]){
  const resume={...base,genesis:{...base.genesis,rung,cycleAge:1500,roundAge,freezeOpportunitySeen:seen,freezeOpportunity:opportunity}};
  const off={...cfg,automation:{...cfg.automation,genesis:{genesis:false,repeat:false,freeze:false}}};
  const paused=SupernovaModel.simulate({...off,resume,seconds:0}).points.at(-1);
  assert.equal(paused.freeze.stage,rung<minimum?0:due?2:1);
  assert.equal(paused.freeze.passed,seen&&!opportunity);
  assert.equal(paused.freeze.due,due);
  const on=SupernovaModel.simulate({...off,automation:{...off.automation,genesis:{...off.automation.genesis,freeze:true}},resume:paused,seconds});
  const ev=on.events.filter(e=>e.kind==='freeze');
  assert.equal(ev.length,due?1:0,JSON.stringify({rung,seen,opportunity,roundAge,seconds}));
  if(due){assert.equal(ev[0].time,0);assert.equal(ev[0].rung,rung);assert.equal(on.points.at(-1).genesis.totalFreezes,1);assert.equal(on.points.at(-1).genesis.freezeOpportunitySeen,false)}
  count++;
 }
}
console.log('PASS '+count+' auto-freeze resume cases, overdue latch, source ETA comparison, zero-tick and mid-round settlement');


// Genesis and Freeze share the same lower reset. No extra production or
// purchases are allowed while checking the boundary itself.
const W=OGWide,levels={H:11,He:10,Li:3,C:1,N:0,Ag:5,U:7},half={H:5,He:5,Li:1,C:0,N:0,Ag:2,U:3};
const clean={...cfg,seconds:0,autoElements:false,gameNova:false,automation:{...cfg.automation,genesis:{genesis:false,repeat:false,freeze:false}}};
const last=r=>r.points.at(-1),run=o=>SupernovaModel.simulate({...clean,...o});
function source(rung){
 const f={...base,levels:{...levels},blackhole:{...base.blackhole,mass:1000,peak:1000},genesis:{...base.genesis,rung,cycleAge:56,roundAge:1,distortions:MEmpty(),freezeOpportunity:false,freezeOpportunitySeen:false}};
 f.peak=W.from(R.target(f.genesis,p)+1);return f;
}
function MEmpty(){return OGMultiverseSelection.empty()}
const check=(f,expected=half,mass=840)=>{assert.deepEqual(f.levels,expected);assert.equal(f.blackhole.mass,mass)};
const ordinary=source(minimum);
const g=run({resume:ordinary,manual:{kind:'genesis'},nextDistortions:MEmpty()});
const fr=run({resume:ordinary,manual:{kind:'freeze'}});
check(last(g));check(last(fr));assert.equal(last(fr).genesis.rung,0);
assert.equal(fr.events.find(e=>e.kind==='freeze').initialMass,840);
// Separate manual actions are separate resets, even with no elapsed ticks.
check(last(run({resume:last(g),manual:{kind:'freeze'}})),{H:2,He:2,Li:0,C:0,N:0,Ag:1,U:1},W.mul(840,R.q));
// Auto Freeze in the same transaction does not halve twice. Draft distortions
// must not reduce the mass of the new, undistorted universe.
const candidate=source(minimum-1),draft=[0,0,0,4,0,0,0,0];
const auto=run({resume:candidate,manual:{kind:'genesis'},nextDistortions:draft,automation:{...clean.automation,genesis:{genesis:true,repeat:false,freeze:true}}});
assert.deepEqual(auto.events.map(e=>e.kind),['genesis','freeze']);
check(last(auto));assert.deepEqual(last(auto).genesis.distortions,MEmpty());assert.equal(last(auto).genesis.rung,0);
assert.equal(auto.events[0].initialMass,840);assert.equal(auto.events[1].initialMass,840);
// Without Freeze, the draft distortion applies to Genesis as before.
const distorted=run({resume:candidate,manual:{kind:'genesis'},nextDistortions:draft});
check(last(distorted),half,W.mul(1000,R.q,.8));
// Existing and queued distortions cannot leak into a fresh frozen universe.
const overdue={...ordinary,genesis:{...ordinary.genesis,distortions:draft,freezeOpportunitySeen:true}};
const pausedFreeze=run({resume:overdue,nextDistortions:draft,automation:{...clean.automation,genesis:{genesis:false,repeat:false,freeze:true}}});
check(last(pausedFreeze));assert.deepEqual(last(pausedFreeze).genesis.distortions,MEmpty());
console.log('PASS shared Genesis/Freeze inheritance, odd levels, separate resets and immediate auto-freeze with draft distortions');
