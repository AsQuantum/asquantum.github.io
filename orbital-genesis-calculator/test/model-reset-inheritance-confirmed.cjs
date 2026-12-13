'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');
require('../scripts/models/distortion-analytic.js');
require('../scripts/models/genesis-runtime.js');
const N=SupernovaModel,E=OGSupernovaProgression,W=OGWide,R=OGGenesisRuntime,B=OGBlackHole;
const gates=Array.from({length:8},(_,i)=>i);
const prerequisites={He:'H',Li:'He',C:'He',N:'C',O:'C',Ne:'O',Na:'O',Mg:'O',Al:'Mg',Si:'Mg',S:'Si',Cl:'S',Ar:'S',K:'Ar',Ca:'Ar',Fe:'Si',Ni:'Fe',Cu:'Fe'};
for(const [symbol,parent] of Object.entries(prerequisites)){
 const levels={[symbol]:1};
 assert.deepEqual(E.elementLock(symbol,levels,gates),{kind:'element',symbol:parent,certain:true});
 assert.equal(E.elementLock(symbol,{...levels,[parent]:1},gates),null);
 const state={levels,cores:'1e100',completedChallenges:gates};
 assert.equal(E.synthesize(state,symbol),false);
}
assert.equal(E.elementLock('Mg',{Mg:1},[]).kind,'challenge');
assert.equal(E.elementLock('Fe',{Fe:3},[0,1]).kind,'challenge');
assert.equal(E.effectOf({C:12},'C'),4096);
const b={levels:{C:4,H:1},cores:'1e100',completedChallenges:gates};
const copy=structuredClone(b); E.buyElements(b); E.buyElements(copy,100000);
assert.deepEqual(b,copy);
const p=R.profile(),s=R.initial(p);
assert.equal(R.lowerSeed(s,p).cap,50);
for(const [cap,reserve,expected] of [[204.4,0,122.2],[123.2,0,81.6],[82.8,0,61.4],[63.6,0,51.8],[50,0,50],[306,0,173],[306,16,181]]){
 const seed=R.lowerSeed(s,p,{cap,capReserve:reserve,levels:{}});
 assert(Math.abs(seed.cap-expected)<1e-9);assert.equal(seed.record,100);assert.equal(seed.milestoneRecord,100);
}
let seed=R.lowerSeed(s,p,{cap:306,capReserve:16,levels:{},blackhole:{...B.defaults(),dm:'1.05e26'}});
assert.equal(seed.capRaw,181);assert(Math.abs(W.log(seed.blackhole.dm)-Math.log10(2.625e25))<1e-10);
for(let i=1;i<10;i++)seed=R.lowerSeed(s,p,seed);
assert.equal(seed.cap,50);assert(Math.abs(seed.capRaw-40.275390625)<1e-10);
const multiplier=W.mul(W.fromLogValue(213.2025763113556),5,1.2);
for(const [Fe,C,record,expected] of [[350,306,306,1.915193698171557],[353,306,306,6.463778731329005],[0,50,100,3.245898372019865]]){
 const exp=Fe?317:217,actual=E.rewardAt('1e149554',C,record,{Fe},Array.from({length:37},(_,i)=>i),multiplier);
 assert(Math.abs(W.log(actual)-(exp+Math.log10(expected)))<1e-8);
 assert.equal(W.cmp(actual,E.rewardAt(Number.MAX_VALUE,C,record,{Fe},Array.from({length:37},(_,i)=>i),multiplier)),0);
}
const automation={blackhole:{singularity:false,upgrades:false,research:false,feed:false,burst:false,trials:false},linked:true,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false,collapse:false,stars:false,initial:{buy:false,conjunction:false,collapse:false,stars:false}};
const cfg={fromStart:true,timeFlow:1,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,gameNova:false,blackholeEnabled:true,automation};
const f=r=>r.points.at(-1),base=f(N.simulate({...cfg,seconds:0}));
const sample={...base,cap:306,record:306,milestoneRecord:306,completedChallenges:gates,upgrades:Array(10).fill(1),bestCollapseGameTime:3,bestNovaTime:2,bestNovaGameTime:2,novaAge:5,novaGameAge:5,totalCollapses:17,novaCount:19,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,prePurchaseEnergy:Number.MAX_VALUE,dust:1e20,earned:1e20,blackhole:{...base.blackhole,born:true,research1:[1,5,8]}};
for(const kind of ['supernova','singularity'])for(const full of [false,true]){
 const out=N.simulate({...cfg,seconds:0,resume:sample,higherEffects:full?{retainOrbitUpgradesOnHigherReset:true}:null,manual:{kind}});
 assert.equal(out.events[0]?.kind,kind);
 assert.equal(f(out).upgrades.reduce((a,b)=>a+b,0),full?10:0);
 assert.equal(f(out).bestCollapseGameTime,null);assert.equal(f(out).bestNovaTime,kind==="supernova"?2:null);assert.equal(f(out).bestNovaGameTime,kind==="supernova"?2:null);assert.equal(f(out).totalCollapses,17);assert.equal(f(out).novaCount,kind==="supernova"?20:19);
}
const resumed=f(N.simulate({...cfg,seconds:0,resume:sample}));assert.equal(resumed.bestCollapseGameTime,3);assert.equal(resumed.bestNovaGameTime,2);
const capSeed={...sample,blackhole:{...sample.blackhole,born:false,research1:[8]},energy:'1e400',peak:'1e400',prePurchaseEnergy:'1e400'};
const open=f(N.simulate({...cfg,seconds:.05,resume:capSeed}));
assert(W.cmp(open.energy,Number.MAX_VALUE)>0);
const ceilingSeed={...sample,cap:306,capRaw:306,capFloor:50,capReserve:0};
const grown=f(N.simulate({...cfg,seconds:20,resume:ceilingSeed,growth:60}));
assert.equal(grown.cap,306);assert.equal(grown.capRaw,322);assert.equal(grown.capReserve,16);
const lowSeed={...sample,cap:50,capRaw:40.25,capFloor:50,capReserve:0};
const low=f(N.simulate({...cfg,seconds:.05,resume:lowSeed,growth:1}));
assert.equal(low.cap,50);assert(low.capRaw>40.25&&low.capRaw<50);assert.equal(low.capFloor,50);
const lowAgain=f(N.simulate({...cfg,seconds:0,resume:low}));assert.equal(lowAgain.capRaw,low.capRaw);
console.log('PASS direct prerequisites, anomaly priority, retained effects, scalar/batch parity, cap inheritance, higher-reset upgrade retention and inherited horizon');

// First local singularity after either high reset gates the physical BH clock,
// not inherited research effects or the independent singularity eligibility clock.
{
 const options={...cfg,lateProfile:p,startPreset:'normal-full',universeMode:'normal',automation:{...automation,genesis:{genesis:false,repeat:false,freeze:false}}};
 const initial=f(N.simulate({...options,seconds:0}));
 const rung=OGGenesisBonuses.freezeRequiredRung(p.freeze)+1;
 const need=R.target({...initial.genesis,rung},p);
 const old={...initial,energy:W.from(need+1),peak:W.from(need+1),prePurchaseEnergy:W.from(need+1),genesis:{...initial.genesis,rung,cycleAge:60,roundAge:10},blackhole:{...initial.blackhole,mass:80,peak:80,active:true,remaining:15,phaseDuration:75,radiation:12,singularities:10,dm:'1e25',massTickCarry:.03}};
 for(const kind of ['genesis','freeze']){
  const reset=N.simulate({...options,seconds:0,resume:old,manual:{kind}});
  assert(reset.events.some(e=>e.kind===kind),kind);
  const start=f(reset);assert.equal(start.blackhole.radiation,0,kind+' radiation reset');const snap={...start,genesis:{...start.genesis,manualGenesisRemaining:0}};
  assert.equal(start.blackhole.singularities,0);
  assert.equal(start.blackhole.active,false);assert.equal(start.blackhole.remaining,90*.85**start.blackhole.levels[2]);assert.equal(start.blackhole.phaseDuration,start.blackhole.remaining);
  assert(B.awaitingLocalSingularity(start.blackhole));
  assert(B.horizonUnlocked(start.blackhole));
  assert.equal(B.timeFactors(start.blackhole).find(([id])=>id==='timeBlackhole')[1],1);
  const end=f(N.simulate({...options,seconds:2,resume:snap}));
  for(const k of ['mass','peak','remaining','radiation','active','phaseDuration','massTickCarry'])assert.equal(end.blackhole[k],start.blackhole[k],kind+' '+k);
  assert(end.blackhole.singularityGameAge>=2-1e-8);
  const ready={...end,energy:'1e400',peak:'1e400',prePurchaseEnergy:'1e400',blackhole:{...end.blackhole,energyPeak:400}};
  const first=N.simulate({...options,seconds:0,resume:ready,manual:{kind:'singularity'}});
  assert(first.events.some(e=>e.kind==='singularity'));
  const activated=f(first);
  assert.equal(activated.blackhole.singularities,1);
  assert(!B.awaitingLocalSingularity(activated.blackhole));
  const progressed=f(N.simulate({...options,seconds:.2,resume:activated}));
  assert(progressed.blackhole.remaining<activated.blackhole.remaining,kind+' phase resumes');
  assert.equal(progressed.blackhole.mass,activated.blackhole.mass,kind+' dormant mass remains fixed');
 }
 console.log('PASS Genesis/Freeze: inherited black hole freezes physical state until first local singularity, then resumes');
}
