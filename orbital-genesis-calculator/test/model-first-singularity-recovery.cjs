'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');require('../scripts/simulation/automation-preferences.js');
const N=SupernovaModel,E=OGSupernovaProgression,B=OGBlackHole,W=OGWide;
const state=OGAutomationPreferences.load({getItem:()=>null,setItem(){}});
const cfg={...state.snapshot(),fromStart:true,universeMode:'primordial',startPreset:'primordial',timeFlow:1,blackholeEnabled:true,gameNova:true,policy:'cap',autoElements:true,factoryElements:true,autoChallenges:true};
const last=r=>r.points.at(-1),run=(resume,seconds=.05,extra={})=>N.simulate({...cfg,resume,seconds,...extra});
const base=last(N.simulate({...cfg,seconds:0}));
assert.equal(base.lifeSingularities,1);assert.equal(base.blackhole.lifeSingularities,1);assert.equal(base.blackhole.singularities,0);assert.equal(base.blackhole.born,false);
for(const k of ["Ag","Au","U"])assert.equal(E.elementLock(k,base.levels,[],base.lifeSingularities),null);
const seed={...base,record:270,milestoneRecord:270,cap:274,capRaw:274,completedChallenges:[0,1,2,3,4,5,6],novaCount:100,earnedCores:1e30,cores:1e6,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,prePurchaseEnergy:Number.MAX_VALUE,blackhole:{...base.blackhole,singularityGameAge:500}};
for(const initial of [false,true])for(const game of [false,true]){const auto={...cfg.automation,initial:{...cfg.automation.initial,singularity:initial},blackhole:{...cfg.automation.blackhole,singularity:game}};const r=run(seed,.05,{automation:auto});assert.equal(r.events.some(e=>e.kind==='singularity'),initial,JSON.stringify({initial,game}));assert.equal(last(r).lifeSingularities,initial?2:1);}
const first=last(run(seed));assert.equal(first.blackhole.born,true);assert.equal(first.lifeSingularities,2);assert.equal(first.cores,0);assert.equal(first.earnedCores,seed.earnedCores);
const retry=run(first,.05);assert.equal(last(retry).challenge,null);assert(!retry.events.some(e=>e.kind==='challengeStart'));
// Source timer can recommend a new Nova below the knee after 300 game seconds.
const recovery=run({...first,energy:1e180,peak:1e180,prePurchaseEnergy:1e180,novaGameAge:300,blackhole:{...first.blackhole,singularityGameAge:300}},.05);assert(recovery.events.some(e=>e.kind==='supernova'));assert.equal(last(recovery).blackhole.novaSinceSingularity,1);
const bought=run(last(recovery),.05);assert(last(bought).levels.H>0&&last(bought).levels.He>0&&last(bought).levels.C>0);
for(const k of ['Ag','Au','U']){assert.equal(E.elementLock(k,{},[],0).kind,'singularity');assert.equal(E.elementLock(k,{},[],1),null);const pre={lifeSingularities:0,levels:{},cores:1e8,completedChallenges:[]};assert.equal(E.synthesize(pre,k),false);const post={...pre,lifeSingularities:1,levels:{}};assert(E.synthesize(post,k));}
const order=E.elementOrder;assert.deepEqual(order,['H','He','Li','C','N','O','Ne','Na','Mg','Al','Si','S','Cl','Ar','K','Ca','Fe','Ni','Cu','Ag','Au','U']);
assert.equal(OrbitalModel.automationUnlocked('nova',44,[],0,9),false);assert.equal(OrbitalModel.automationUnlocked('nova',44,[],0,10),true);
console.log('PASS first-Singularity switch matrix, source cumulative cores, initial anomaly deferral, recommended recovery Nova, dependent element purchases, 22-element order and lifetime gates');
