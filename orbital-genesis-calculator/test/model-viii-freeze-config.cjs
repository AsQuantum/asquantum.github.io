'use strict';
const assert=require('node:assert/strict');
for(const n of ['star-data','orbital','blackhole','supernova','genesis-bonuses','origin-repeat','multiverse-selection','genesis-runtime','achievement-effects'])require('../scripts/models/'+n+'.js');
require('../scripts/simulation/automation-preferences.js');
const R=OGGenesisRuntime,defaults=OGAutomationPreferences.load({getItem:()=>null}).snapshot();
function config(fast,repeat,Nh=true){
 const cfg={lateProfile:R.profile(),nextDistortions:Array(8).fill(0),...structuredClone(defaults),fromStart:true,universeMode:'normal',startPreset:'normal-inherited',timeFlow:1,achievementEffects:OGAchievementEffects.snapshot,capStart:50,growth:1.02,policy:'cap',gameNova:true,autoElements:true,factoryElements:true,autoChallenges:true,researchChoices:{},compact:true};
 cfg.lateProfile.freeze={...cfg.lateProfile.freeze,Nh};
 cfg.automation.initial.fastBurst=fast;cfg.automation.genesis.repeat=repeat;
 return cfg;
}
function freezes(r){return r.events.filter(e=>e.kind==='freeze').map(e=>[e.rung,e.duration,e.gain]);}
for(const Nh of [false,true]){
 const cfg=config(false,false,Nh),bh=SupernovaModel.simulate({...cfg,seconds:0}).points.at(-1).blackhole;
 assert.equal(bh.earlyRadiationAutomation,Nh);assert.equal(bh.burstThreshold,Nh?1:30);
 const probe={...bh,mass:1,peak:1,singularities:0};assert.equal(OGBlackHole.radiationAutoUnlocked(probe),false);probe.singularities=1;assert.equal(OGBlackHole.radiationAutoUnlocked(probe),Nh);probe.mass=probe.peak=1000;assert.equal(OGBlackHole.radiationAutoUnlocked(probe),true);
 for(const fast of [false,true]){
  const c=config(fast,fast,Nh),continuous=freezes(SupernovaModel.simulate({...c,seconds:700})),events=[];let frame=null;
  console.log({Nh,fast,continuous});// Old empirical cycle durations are not validity checks after correcting production scopes.
  assert(continuous.length>=1);assert(continuous.every(([r,t,g])=>r>=55&&t>0&&g>0));
  // Compare exact segmented replay below rather than requiring one historical freeze rung.
  for(let i=0;i<70;i++){const r=SupernovaModel.simulate({...c,resume:frame,seconds:10});frame=r.points.at(-1);events.push(...freezes(r));}
  assert.equal(events.length,continuous.length);for(let i=0;i<events.length;i++){assert.equal(events[i][0],continuous[i][0]);assert.equal(events[i][2],continuous[i][2]);assert(Math.abs(events[i][1]-continuous[i][1])<1e-7);}
  console.log('PASS Nh/fast/segmented',Nh,fast,continuous);
 }
}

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
