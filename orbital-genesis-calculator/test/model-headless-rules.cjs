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
const R=OGGenesisRuntime,W=OGWide;
assert.equal(globalThis.OGGenesisCycleEffects,undefined);
assert.equal(globalThis.OGGenesisCycleSeries,undefined);
assert.equal(globalThis.OGDistortionAnalytic,undefined);
assert.equal(globalThis.OGCombinedFormulas,undefined);
assert.equal(globalThis.document,undefined);
const profiles=[1,12,20].map(R.profile);
for(let i=0;i<profiles.length;i++){
 const {displaySources,...actual}=profiles[i];
 assert.deepEqual(actual,require('./fixtures/late-profile-reference.json')[i]);
 assert.equal(actual.allLog,OGOrbitProduction.permanentLog(displaySources.all));
}
const profile=profiles[1],cfg={lateProfile:profile,power:100,maxRung:55,sliceSeconds:.5,achievementEffects:{count:200,multiplier:952.18}};
const h=R.highRungSlice(cfg),f=R.freezeOptimalSlice(cfg);
assert(h.frame&&f.frame&&W.finite(h.frame.peak)&&W.finite(f.frame.peak));
assert.equal(globalThis.OGGenesisCycleEffects,undefined);
assert.equal(globalThis.OGCombinedFormulas,undefined);
assert.equal(R.initial(profile,{startPreset:'normal-inherited',priorMassLog:123}).seedMassLog,.84*123);
console.log('PASS pure headless runtime without formula tree or research engines; 3 exact legacy profiles, both calculator entries, explicit inherited mass');
