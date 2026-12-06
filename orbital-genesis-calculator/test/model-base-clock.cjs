const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/simulation/automation-preferences.js');
const W=OGWide,N=SupernovaModel,B=OGBlackHole;
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify({a,b,tol}));
const last=r=>r.points.at(-1);
const p=OGAutomationPreferences.load({getItem:()=>null,setItem(){}}).snapshot();
const opts={...p,fromStart:true,policy:'cap',gameNova:true,autoChallenges:true,autoElements:true,factoryElements:true};
const runs=[1,2.53].map(timeFlow=>N.simulate({...opts,timeFlow,seconds:5000/timeFlow}));
const resets=r=>r.events.filter(e=>['collapse','supernova'].includes(e.kind));
const a=resets(runs[0]),b=resets(runs[1]);assert.equal(a.length,b.length);
for(let i=0;i<a.length;i++){assert.equal(a[i].kind,b[i].kind);near(a[i].time,b[i].time*2.53);near(W.log(a[i].gain),W.log(b[i].gain))}
for(const k of ['roundGameTime','novaGameAge','bestNovaGameTime','record','cap'])near(last(runs[0])[k],last(runs[1])[k]);
near(W.log(last(runs[0]).energy),W.log(last(runs[1]).energy));
const seed=last(N.simulate({...opts,timeFlow:1,seconds:0}));
const iv={...seed,record:220,milestoneRecord:220,cap:240,cores:1e36,completedChallenges:[0,1,2,3,4,5],starNodes:Array.from({length:37},(_,i)=>i),starPrevious:Array.from({length:37},(_,i)=>i),levels:{H:15,Ar:10,Ag:5},blackhole:{...B.defaults(),born:true,active:true,mass:4,peak:4,remaining:30,dm:'1000',singularities:1}};
const ends=[1,2.53].map(timeFlow=>last(N.simulate({...opts,timeFlow,seconds:10/timeFlow,resume:iv,gameNova:false,autoChallenges:false,autoElements:false,automation:{...p.automation,blackhole:{}}})));
for(const k of ['mass','remaining','singularityGameAge'])near(ends[0].blackhole[k],ends[1].blackhole[k]);
near(W.log(ends[0].energy),W.log(ends[1].energy));near(ends[0].cap,ends[1].cap);
near(ends[0].roundGameTime,10);near(ends[1].roundGameTime,10);
// A production multiplier changes work per tick, never the base cycle clock.
for(const timeFlow of [1,2.53]){
 const r=OrbitalModel.simulate({seconds:0.05/timeFlow,timeFlow:timeFlow*1.5,baseTimeFlow:timeFlow,nodes:[28],previous:[],automation:{linked:true,orbits:Array(8).fill(false)}});
 near(r.elapsed*timeFlow,.05);near(last(r).roundGameTime,.05);near(last(r).roundProductionTime,.05*1.5*1.25);
}
console.log('PASS 50ms base tick, production clock separation, 1x/2.53x I-IV replay invariance');

// Cap growth integrates active/dormant production multipliers piecewise.
// A higher layer sees black-hole mass at each base tick, not the segment start.
{
 const options={timeFlow:1,autoElements:false,factoryElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,gameNova:false,policy:'none',blackholeEnabled:true,automation:{blackhole:{},initial:{},linked:true,orbits:Array(8).fill(false),groups:[false,false]}};
 const s=N.simulate({...options,seconds:0}).points[0];
 const seed={...s,cap:100,capReserve:0,record:100,milestoneRecord:100,completedChallenges:[0,1,2,3,4,5,6,7],starNodes:[],starPrevious:[],levels:{},blackhole:{...B.defaults(),born:true,active:true,remaining:1,phaseDuration:10,singularities:1}};
 const run=(resume,seconds,extra={})=>N.simulate({...options,resume,seconds,...extra});
 const a=last(run(seed,4)),first=last(run(seed,1)),b=last(run(first,3));
 // Entropy reward adds x1.2 production flow in both phases.
 near(first.cap,100+3*1.2*1.02/60);
 near(a.cap,100+(3*1.2+3*1.2)*1.02/60);
 near(a.cap,b.cap);near(a.blackhole.mass,b.blackhole.mass);
 const stepMass=B.MASS_GROWTH_LOG10*3*1.2*.05;
 const r=run(seed,4,{stopCondition:f=>f.blackhole.mass>=stepMass*3.5});
 assert.equal(r.halt,'external');near(r.elapsed,.2);near(last(r).blackhole.mass,stepMass*4);near(last(r).blackhole.singularityGameAge,.2);
 near(last(r).cap,100+.2*3*1.2*1.02/60);
}
console.log('PASS piecewise reward ceiling and exact higher-layer mass boundary');

// The 100x input limit belongs to the external clock, not the production multiplier.
for(const timeFlow of [2.53,100]){
 const r=OrbitalModel.simulate({seconds:1/timeFlow,timeFlow:timeFlow*1.5,baseTimeFlow:timeFlow,nodes:[28]});
 near(last(r).flow,timeFlow*1.5*1.25);
 near(last(r).roundGameTime,1);near(last(r).roundProductionTime,1.5*1.25);
}
// A higher layer may impose a stricter hard cap even when IV has broken its own.
{
 const options={...opts,seconds:0,blackholeEnabled:true,autoElements:false,autoChallenges:false,gameNova:false,policy:'none'};
 const base=last(N.simulate(options));
 for(const research1 of [[],[8]]){
  const seed={...base,energy:1e200,peak:1e200,blackhole:{...B.defaults(),born:true,research1}};
  const r=N.simulate({...options,seconds:.05/2.53,resume:seed,higherEffects:{energyHardCap:1e50}});
  assert.ok(W.cmp(last(r).energy,1e50)<=0);
 }
}
console.log('PASS external-flow limit and independent higher-layer hard cap');


// Integer tick budget: segment subtraction must not lose a final 50ms tick.
{
 const options={...opts,timeFlow:2.53,seconds:0,blackholeEnabled:true,autoChallenges:false,autoElements:true,factoryElements:true,autoStars:true,autoCollapse:false};
 const start=last(N.simulate(options)),all=Array.from({length:37},(_,i)=>i);
 const seed={...start,record:290,milestoneRecord:290,cap:306,completedChallenges:[0,1,2,3,4,5,6,7],starNodes:all,starPrevious:all,levels:{H:30,Ar:5,Ag:5,Cu:5,Fe:5},cores:1e25,dust:1e32,earned:1e32,blackhole:{...B.defaults(),born:true,mass:3,peak:3,active:true,remaining:30,dm:'1e5',singularities:1,followNovaCycle:false,research1:[0,1,2,3,4,5,6,7,8],energyPeak:0}};
 const run=(resume,seconds)=>N.simulate({...options,resume,seconds});
 const entire=run(seed,180);let f=seed,elapsed=0,events=0;
 for(let i=0;i<30;i++){const r=run(f,(i<18?304:303)*.05/2.53);elapsed+=r.elapsed;events+=r.events.length;f=last(r)}
 near(entire.elapsed,180);near(elapsed,180);assert.equal(entire.events.length,events);assert.equal(last(entire).totalSingularities,f.totalSingularities);assert.equal(last(entire).novaCount,f.novaCount);
 // Segmentation still affects some floating-point values. Do not assert
 // complete snapshot equality here; tracked in the engineering audit.
}
console.log('PASS aligned 9108-tick budget in continuous and 30-segment IV runs');
