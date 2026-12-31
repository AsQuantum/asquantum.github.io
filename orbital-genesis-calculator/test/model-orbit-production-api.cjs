'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');require('../scripts/models/distortion-analytic.js');require('../scripts/models/genesis-runtime.js');
const W=OGWide,OP=OGOrbitProduction,R=OGGenesisRuntime,P=OGSupernovaProgression,E=OGGenesisCycleEffects;
const full=Array.from({length:37},(_,i)=>i),a=OP.achievements({count:200,multiplier:952.18});
const near=(a,b)=>assert(Math.abs(W.log(a)-W.log(b))<1e-10,JSON.stringify([a,b]));
for(const nodes of [[],[0],[0,21],full,full.filter(x=>x!==16)]){
 const old=a.multiplier*(nodes.includes(0)?1.5:1)*(nodes.includes(21)?1+nodes.length/25:1)*([15,16,17,18,19,20,21].every(i=>nodes.includes(i))?1.5:1);
 assert.equal(OP.evaluate({nodes,achievementEffects:a}).early,old);
}
for(const L of [1,12,20]){
 const profile=R.profile(L),state=R.initial(profile);state.totalOrigin=1e10;state.repeat[0]=13;
 const late=R.effects(state,profile),seed=R.lowerSeed(state,profile);
 const expected=OP.evaluate({nodes:full,achievementEffects:a,lateContext:{permanentLog:profile.allLog,totalOrigin:state.totalOrigin,repeatLevel:state.repeat[0]}});
 const options=P.lowerOptions(seed,{timeFlow:1,achievementEffects:a,higherEffects:late});
 const f=OrbitalModel.simulate({...options,seconds:.1}).points.at(-1);
 near(f.allOrbitProduction,expected.value);
 near(late.allOrbitMultiplier,expected.late);
 const c=E.fullConfig({L,C:state.totalOrigin,pulse:state.repeat[0],achievementEffects:a,crown:false});
 assert(Math.abs(c.allLog-W.log(expected.value))<1e-10);
 assert.equal(c.sources.energySources.neon,a.count*Math.log10(1+.02*5));
 assert.equal(profile.allLog,OP.permanentLog(OP.profileSources(L)));
 assert.deepEqual(OGLateProfile.specificOutputLogs(L),[0,2+L,5+2*L,L,0,3*L,3*L,3+3*L]);
 for(let i=0;i<8;i++){near(profile.orbitFactors[i],W.from(OGLateProfile.specificOutputLogs(L)[i]));assert(Math.abs(c.specific[i]-OGLateProfile.specificOutputLogs(L)[i]-(i<4?Math.log10(2):0))<1e-10);}
 assert(Math.abs(OGRelicEffects.logMultiplier('allOrbit',L)-(8+Math.log10(3))*L)<1e-10);
 // Crown is intentionally not included in the normal-universe runtime.
 assert(Math.abs(E.fullConfig({L,C:state.totalOrigin,pulse:state.repeat[0],achievementEffects:a,crown:true}).allLog-c.allLog-10)<1e-10);
}
const cfg={lateProfile:R.profile(),power:100,maxRung:55,sliceSeconds:.5};
const legacy={achievements:a.count,achievementMultiplier:a.multiplier},modern={achievementEffects:a};
const h=R.highRungSlice({...cfg,...legacy}),j=R.highRungSlice({...cfg,...modern});
assert.deepEqual(h.rows,j.rows);assert.deepEqual(h.frame,j.frame);
const f=R.freezeOptimalSlice({...cfg,...legacy}),g=R.freezeOptimalSlice({...cfg,...modern});
assert.deepEqual(f.rows,g.rows);assert.deepEqual(f.frame,g.frame);
const n=SupernovaModel.simulate({...R.calculationConfig({...cfg,...legacy}),seconds:.5}),m=SupernovaModel.simulate({...R.calculationConfig({...cfg,...modern}),seconds:.5});
assert.deepEqual(n.events,m.events);assert.deepEqual(n.points.at(-1),m.points.at(-1));
const altered=R.highRungSlice({...cfg,achievementEffects:{count:200,multiplier:2}});
assert.notEqual(altered.frame.allOrbitProduction,j.frame.allOrbitProduction);
const huge=OP.evaluate({nodes:full,achievementEffects:{count:200,multiplier:'ee10000'},lateContext:{permanentLog:1,totalOrigin:'ee10000',repeatLevel:'1e10000'}});
assert(W.finite(huge.value)&&W.cmp(huge.value,'ee9999')>0);
console.log('PASS root API: partial/full star maps, 3 late profiles, analytic coefficients, legacy/snapshot equivalence for simulation, high rung and freeze, layered root');

// Formula inspector must use the same root, not reconstruct a second list
// of all-orbit sources. A huge output multiplier must not affect revolution.
require('../scripts/formulas/composition.js');
const plain={nodes:full,previous:[12],seconds:.05,automation:{linked:true,groups:[false,false],well:false,upgrade:false,conjunction:false},peakLimit:Infinity};
const v=OrbitalModel.simulate({...plain,achievementEffects:a}).points.at(-1);
const giant=OrbitalModel.simulate({...plain,achievementEffects:{count:200,multiplier:'ee10000'}}).points.at(-1);
near(v.sourceSpeed,giant.sourceSpeed);
assert.equal(OGCombinedFormulas.evaluateAllOrbit(v),v.allOrbitProduction);
const formula=OGCombinedFormulas.evaluateEnergy(v);
near(formula.rate,v.rate);
const display=OrbitalModel.productionDisplay(giant);
assert(W.finite(display.multiplier)&&W.finite(display.speed)&&W.finite(display.total));
const reset=OrbitalModel.manualAction({...v,reward:100},'collapse');
assert.equal(reset.allOrbitProduction,v.allOrbitProduction);
assert.deepEqual(reset.orbitProductionContext.achievementEffects,a);
// Exercise the provider after removing the two old input controls.
globalThis.document={getElementById(id){if(id==='simStartPreset')return {value:'normal-full'};throw Error('Unexpected legacy input access: '+id)}};
require('../scripts/simulation/settings.js');
OGSimulationSettings.setAchievementProvider(()=>a);
assert.deepEqual(OGSimulationSettings.achievement(),a);
assert.deepEqual(OGSimulationSettings.common().achievementEffects,a);
console.log('PASS formula inspector root, separated wide revolution, manual collapse and provider without legacy controls');

const sourceConfig={count:200,sources:[['achievement:a',2],['achievement:b',3],['achievement:c',5]]};
assert.deepEqual(OP.fromAchievementSources(sourceConfig),{count:200,multiplier:30});
assert.deepEqual(OP.fromOptions({achievementEffects:sourceConfig}),{count:200,multiplier:30});
assert.equal(OP.evaluate({nodes:[],achievementEffects:sourceConfig}).value,30);
assert.throws(()=>OP.fromAchievementSources({count:2,sources:[['same',2],['same',3]]}),/Duplicate/);
assert.throws(()=>OP.normalizeAchievement({...sourceConfig,multiplier:10}),/either/);
OGSimulationSettings.setAchievementProvider(()=>sourceConfig);
assert.deepEqual(OGSimulationSettings.common().achievementEffects,{count:200,multiplier:30});
assert.deepEqual(OGSimulationSettings.common().achievementEffects,{count:200,multiplier:30});
const rules=OGOrbitalRules;
const rev0=rules.revolution({well:2,upgrade:true,star:true,constellation:true,element:3,allOrbit:1});
const rev1=rules.revolution({well:2,upgrade:true,star:true,constellation:true,element:3,allOrbit:'ee10000'});
near(rev0.value,rev1.value);
const overflow=rules.revolution({well:1e200,element:1e200,allOrbit:1e200});
assert(overflow.wide&&W.finite(overflow.value)&&W.finite(overflow.combined));
near(overflow.value,'1e400');near(overflow.combined,'1e600');
const giantSources=OP.fromAchievementSources({count:2,sources:[['a','ee10000'],['b',2]]});
assert(W.finite(giantSources.multiplier));
console.log('PASS unique source composition, repeated read, independent revolution and wide overflow fallback');
