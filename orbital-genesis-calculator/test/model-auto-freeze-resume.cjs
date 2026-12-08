'use strict';
const assert=require('node:assert/strict');
for(const f of ['star-data','orbital','blackhole','supernova','genesis-bonuses','origin-repeat','multiverse-selection','genesis-runtime'])require('../scripts/models/'+f+'.js');
const R=OGGenesisRuntime,p=R.profile(),minimum=OGGenesisBonuses.freezeRequiredRung(p.freeze),cfg=R.calculationConfig({lateProfile:p,power:100}),base=SupernovaModel.simulate({...cfg,seconds:0}).points.at(-1);
let count=0;
for(const [rung,seen,opportunity,due] of [[minimum-1,false,false,false],[minimum,false,false,false],[minimum,true,true,true],[minimum+1,true,false,true],[minimum+14,true,false,true],[minimum+15,false,false,true],[minimum+30,false,false,true]]){
 for(const roundAge of [0,2.75])for(const seconds of [0,.05]){
  const resume={...base,genesis:{...base.genesis,rung,cycleAge:1500,roundAge,freezeOpportunitySeen:seen,freezeOpportunity:opportunity}};
  const off={...cfg,automation:{...cfg.automation,genesis:{genesis:false,repeat:false,freeze:false}}};
  const paused=SupernovaModel.simulate({...off,resume,seconds:0}).points.at(-1);
  assert.equal(paused.freeze.stage,rung<minimum?0:due?2:1);
  assert.equal(paused.freeze.passed,due&&!opportunity);
  assert.equal(paused.freeze.due,due);
  const on=SupernovaModel.simulate({...off,automation:{...off.automation,genesis:{...off.automation.genesis,freeze:true}},resume:paused,seconds});
  const ev=on.events.filter(e=>e.kind==='freeze');
  assert.equal(ev.length,due?1:0,JSON.stringify({rung,seen,opportunity,roundAge,seconds}));
  if(due){assert.equal(ev[0].time,0);assert.equal(ev[0].rung,rung);assert.equal(on.points.at(-1).genesis.totalFreezes,1);assert.equal(on.points.at(-1).genesis.freezeOpportunitySeen,false)}
  count++;
 }
}
console.log('PASS '+count+' auto-freeze resume cases, overdue latch, cap fallback, zero-tick and mid-round settlement');
