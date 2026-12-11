'use strict';
const assert=require('node:assert/strict');
for(const name of ['star-data','orbital','blackhole','supernova'])require('../scripts/models/'+name+'.js');
const N=SupernovaModel,B=OGBlackHole,W=OGWide;
const iv={singularity:false,upgrades:false,research:false,feed:false,burst:false,trials:false};
const cfg={timeFlow:1,blackholeEnabled:true,gameNova:false,policy:'off',autoElements:false,autoCollapse:false,autoStars:false,autoChallenges:false,automation:{blackhole:iv,linked:true,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false,collapse:false,stars:false,initial:{singularity:false}}};
const run=(resume,extra={})=>N.simulate({...cfg,resume,seconds:0,...extra});
const last=r=>r.points.at(-1),base=last(run(null)),all=Array.from({length:37},(_,i)=>i);
const high='1e1000';
const before={...base,cap:306,capReserve:0,record:306,milestoneRecord:306,completedChallenges:Array.from({length:8},(_,i)=>i),energy:'1e900',prePurchaseEnergy:'1e900',peak:high,totalPeak:'1e2000',starNodes:all,starPrevious:all,roundGameTime:5,novaAge:8,novaGameAge:8,blackhole:{...base.blackhole,born:true,active:true,remaining:60,mass:100,peak:100,levels:[1,10,10],research1:[1,5,8],energyPeak:1000,dm:'1',novaSinceSingularity:1,singularityGameAge:2}};
const view=last(run(before));assert(W.cmp(view.novaReward,0)>0);assert(view.blackhole.recommended);
assert.equal(view.blackhole.energyPeak,1000);
const seed={...view,reward:OGOrbitalRules.dustReward(view.peak,view.cap,1)};
assert(W.cmp(seed.reward,0)>0);
function checkReset(kind){
 const r=run(seed,{manual:kind==='collapse'?{kind:'lower',action:'collapse'}:{kind}});
 assert(r.events.some(e=>e.kind===kind),kind+' '+JSON.stringify(r.events));
 const f=last(r);assert.equal(W.cmp(f.peak,f.energy),0,kind);
 assert.equal(f.blackhole.energyPeak,W.logValue(f.peak),kind);
 assert.equal(f.novaReward,0,kind);assert.equal(f.reward,0,kind);
 assert.equal(f.blackhole.reward,'0',kind);assert.equal(f.blackhole.recommended,false,kind);
 assert.equal(f.novaRecommended,false,kind);assert.equal(f.passiveDustRate,0,kind);
 assert.equal(W.cmp(f.totalPeak,seed.totalPeak),0,kind+' lifetime peak');
 if(kind==='collapse'){assert.equal(f.novaGameAge,seed.novaGameAge);assert.equal(f.blackhole.singularityGameAge,seed.blackhole.singularityGameAge);}
 if(kind==='supernova')assert.equal(f.blackhole.singularityGameAge,seed.blackhole.singularityGameAge);
 if(kind==='singularity'){
  assert(!r.events.some(e=>e.kind==='supernova'),'manual singularity must not implicitly call supernova');
  assert.equal(W.cmp(f.novaCount,seed.novaCount),0);
  assert.equal(f.cap,seed.cap);assert.equal(f.record,seed.record);
  assert.equal(f.novaGameAge,0);
 }
 const fresh={...f,energy:1e45,prePurchaseEnergy:1e45,peak:1e45};
 const resumed=last(run(fresh));assert.equal(resumed.blackhole.energyPeak,45);assert(W.cmp(resumed.novaReward,0)>0);assert.equal(resumed.blackhole.reward,'0');
 const on={...cfg.automation,blackhole:{...iv,singularity:true}};
 const auto=run(f,{seconds:.05,gameNova:true,automation:on});assert(!auto.events.some(e=>e.kind==='supernova'||e.kind==='singularity'));
}
for(const kind of ['collapse','supernova','singularity'])checkReset(kind);
const stale=last(run({...seed,energy:10,prePurchaseEnergy:10,peak:10,blackhole:{...seed.blackhole,energyPeak:1000}}));
assert.equal(stale.blackhole.energyPeak,1);assert.equal(stale.blackhole.recommended,false);assert.equal(stale.novaReward,0);
const manual=run({...seed,energy:10,prePurchaseEnergy:10,peak:10},{manual:{kind:'singularity'}});assert(!manual.events.some(e=>e.kind==='singularity'));
console.log('PASS shared peak: manual collapse/nova/singularity, stale resume, lifetime peak, lower-reset timer inheritance and new production');
// Ordinary purchase is NOT an energy reset. Keep the existing shared peak
// and its quotes, even if the wallet falls below a reward threshold.
const purchaseSeed={...seed,energy:1e6,prePurchaseEnergy:1e6};
const purchase=run(purchaseSeed,{manual:{kind:'lower',action:'orbit',index:0}});
assert(purchase.events.some(e=>e.kind==='lower'&&e.action==='orbit'));
const bought=last(purchase);assert(W.cmp(bought.energy,purchaseSeed.energy)<0);
assert.equal(W.cmp(bought.peak,seed.peak),0);assert.equal(bought.blackhole.energyPeak,1000);
assert.equal(bought.novaReward,seed.novaReward);assert.equal(bought.blackhole.reward,seed.blackhole.reward);
console.log('PASS ordinary purchase preserves all shared reward peaks');
