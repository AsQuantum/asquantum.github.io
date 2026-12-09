const assert=require('node:assert/strict');require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');require('../scripts/models/genesis-cycle-series.js');require('../scripts/models/distortion-analytic.js');require('../scripts/models/genesis-runtime.js');require('../scripts/models/primordial-veteran.js');
const N=SupernovaModel;
const base={seconds:.2,gameNova:false,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false};
for(const preset of ['normal-full','normal-inherited','full-map','primordial']){
 const opts={...base,startPreset:preset,...(preset.startsWith('normal')?{universeMode:'normal',lateProfile:OGGenesisRuntime.profile()}:{} )};
 const actual=N.simulate(opts), expected=N.simulate({...opts,timeFlow:['primordial','full-map'].includes(preset)?2.53:1});
 assert.deepEqual(actual,expected,preset);
 console.log('PASS default clock',preset,actual.elapsed);
}
const vm=require('node:vm'),fs=require('node:fs');let raw='2.53',preset='normal-full';
const fake={document:{getElementById:id=>({value:id==='simStartPreset'?preset:1})},safeStorage:{getItem:()=>raw},OGPrimordialVeteran,SupernovaModel:N,OGOrbitProduction,OGAchievementEffects:{snapshot:OGOrbitProduction.normalizeAchievement()}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../scripts/simulation/settings.js'),'utf8'),fake);
for(const name of ['normal-full','normal-inherited','full-map','primordial']){
 preset=name;raw='1.00';let a=fake.OGSimulationSettings.common().timeFlow;raw='2.53';let b=fake.OGSimulationSettings.common().timeFlow;
 assert.equal(a,1);assert.equal(b,['primordial','full-map'].includes(name)?OGPrimordialVeteran.infer(raw).flow:1);
 console.log('PASS UI settings',name,a,b);
}

preset='normal-full'; raw='2.53'; fake.ogSimulationMode='case'; const replay=fake.OGSimulationSettings.common(); assert.equal(replay.universeMode,'primordial'); assert.equal(replay.timeFlow,OGPrimordialVeteran.infer(raw).flow); console.log('PASS historical primordial case clock');
