'use strict';
const assert=require('node:assert/strict');
for(const n of ['star-data','orbital','blackhole','supernova','genesis-bonuses','origin-repeat','multiverse-selection','genesis-runtime','achievement-effects'])require('../scripts/models/'+n+'.js');
require('../scripts/simulation/automation-preferences.js');
const R=OGGenesisRuntime,defaults=OGAutomationPreferences.load({getItem:()=>null}).snapshot();
function config(fast,repeat){
 const cfg={lateProfile:R.profile(),nextDistortions:Array(8).fill(0),...structuredClone(defaults),fromStart:true,universeMode:'normal',startPreset:'normal-inherited',timeFlow:1,achievementEffects:OGAchievementEffects.snapshot,capStart:50,growth:1.02,policy:'cap',gameNova:true,autoElements:true,factoryElements:true,autoChallenges:true,researchChoices:{},compact:true};
 cfg.automation.initial.fastBurst=fast;cfg.automation.genesis.repeat=repeat;
 return cfg;
}
function first(cfg){return SupernovaModel.simulate({...cfg,seconds:350}).events.filter(e=>e.kind==='freeze').slice(0,3).map(e=>[e.rung,e.duration,e.gain]);}
const fast=first(config(true,true)),slow=first(config(false,false));
assert.equal(fast.length,3);assert.equal(slow.length,3);
assert(fast.every(([r,t,g])=>r===55&&g===15&&t<60));
assert(slow.every(([r,t,g])=>r===56&&g===31&&t>100&&t<125));
console.log('PASS VIII actual catalogue and UI automation config:',{fast,slow});
const cfg=config(false,false),events=[];let frame=null;
for(let i=0;i<35;i++){
 const r=SupernovaModel.simulate({...cfg,resume:frame,seconds:10});frame=r.points.at(-1);
 events.push(...r.events.filter(e=>e.kind==='freeze').map(e=>[e.rung,e.duration,e.gain]));
}
assert.equal(events.length,slow.length);
for(let i=0;i<slow.length;i++){assert.equal(events[i][0],slow[i][0]);assert.equal(events[i][2],slow[i][2]);assert(Math.abs(events[i][1]-slow[i][1])<1e-7,JSON.stringify({segmented:events[i],continuous:slow[i]}));}
console.log('PASS continuous and segmented auto-freeze:',events);

// Every native lower gate is immediately available from inherited e100.
const f=SupernovaModel.simulate({...config(true,true),seconds:0}).points.at(-1);
assert.equal(f.milestoneRecord,100);assert.equal(f.starNodes.length,37);assert.equal(f.blackhole.singularities,0);
for(const game of [false,true]){
 const a={linked:true,initialFallback:true,groups:[game,game],orbits:Array(8).fill(game),well:game,upgrade:game,conjunction:game,collapse:game,initial:{buy:!game,conjunction:!game,collapse:!game}};
 for(const [kind,i] of [['orbit',0],['orbit',4],['well',0],['upgrade',0],['conjunction',0],['collapse',0]]){
  assert(OrbitalModel.automationUnlocked(kind,f.milestoneRecord,f.starNodes,i));
  assert.equal(OrbitalModel.automationEnabled(a,kind,f.milestoneRecord,f.starNodes,i),game);
 }
 for(const kind of ['nova','stars','elements'])assert(OrbitalModel.automationUnlocked(kind,f.milestoneRecord,f.starNodes));
}
console.log('PASS inherited e100 lower automation gates override initial preferences at universe start');
