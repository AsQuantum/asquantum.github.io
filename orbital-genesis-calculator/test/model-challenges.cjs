const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const M=SupernovaModel,opts={fromStart:true,seconds:0,policy:'none',gameNova:false,autoChallenges:false,autoStars:false,autoCollapse:false,autoElements:false};
const initial=M.simulate(opts).points[0];
assert.equal(initial.cap,50);assert.equal(initial.energy,10);assert.ok(initial.milestoneRecord<40);
const enter=M.simulate({...opts,resume:{...initial,energy:100,peak:100,totalPeak:100},manual:{kind:'challenge',index:0}}).points[0];
assert.equal(enter.challenge,0);assert.equal(enter.energy,10);
const afford={...enter,energy:1e8,peak:1e8,totalPeak:1e8};
const buy=M.simulate({...opts,resume:afford,manual:{kind:'lower',action:'orbit',index:0}}).points[0];
assert.equal(buy.challenge,0);assert.ok(buy.purchases[0]>enter.purchases[0]);
const up=M.simulate({...opts,resume:afford,manual:{kind:'lower',action:'upgrade',index:0}}).points[0];
assert.ok(up.upgrades[0]);assert.equal(up.challenge,0);
const well=M.simulate({...opts,resume:afford,manual:{kind:'lower',action:'well'}}).points[0];
assert.equal(well.gravity,afford.gravity);
const exit=M.simulate({...opts,resume:buy,manual:{kind:'exit'}}).points[0];
assert.equal(exit.challenge,null);assert.equal(exit.energy,10);assert.equal(exit.completedChallenges.length,0);
// Cancelling after crossing the collapse threshold neither pays stardust nor counts a collapse.
const cancel=M.simulate({...opts,resume:{...enter,energy:1e14,peak:1e14,totalPeak:1e14,reward:3,dust:17,earned:17,totalEarnedDust:17},manual:{kind:'exit'}});
const cancelled=cancel.points[0];assert.equal(cancelled.energy,10);assert.equal(cancelled.dust,17);assert.equal(cancelled.earned,17);assert.equal(cancelled.totalEarnedDust,17);assert.equal(cancelled.totalCollapses,enter.totalCollapses);assert.equal(cancelled.novaCount,enter.novaCount);assert.equal(cancelled.challenge,null);assert.ok(!cancel.events.some(e=>e.kind==='collapse'||e.kind==='supernova'));

const done=M.simulate({...opts,resume:{...enter,energy:1e42,peak:1e42,totalPeak:1e42},seconds:.1});
const completed=done.points.find(x=>x.event==='challenge');assert.ok(completed);assert.equal(completed.energy,10);assert.equal(completed.challenge,null);assert.ok(completed.completedChallenges.includes(0));
const early=M.simulate({...opts,seconds:1,autoChallenges:true});assert.ok(!early.events.some(e=>e.kind==='challengeStart'));
assert.equal(M.challengeGoalExponent(0,180),42);assert.equal(M.challengeGoalExponent(0,240),41);assert.equal(M.challengeGoalExponent(0,1380),22);assert.equal(M.challengeGoalExponent(0,1800),22);assert.equal(M.challengeGoalExponent(3,300),160);
const hold={...opts,timeFlow:1,seconds:120};
const a=M.simulate({...hold,resume:enter}).points.at(-1);
assert.ok(Math.abs(a.challengeGameAge-120)<1e-8);assert.equal(a.challengeGoalExponent,42);
const b=M.simulate({...hold,resume:a}).points.at(-1);
assert.ok(Math.abs(b.challengeGameAge-240)<1e-8);assert.ok(Math.abs(b.challengeGoalExponent-41)<1e-8);
const single=M.simulate({...hold,seconds:240,resume:enter}).points.at(-1);
assert.ok(Math.abs(single.challengeGameAge-b.challengeGameAge)<1e-8);
const lowered=M.simulate({...opts,seconds:.1,timeFlow:1,resume:{...enter,challengeGameAge:240,energy:1e41,peak:1e41,totalPeak:1e41}});
assert.ok(lowered.events.some(e=>e.kind==='challenge'));assert.equal(lowered.points.find(f=>f.event==='challenge').energy,10);
const frozen=OrbitalModel.simulate({nodes:[8,9,10,11,12,13,14],dust:12345,earned:12345,initialEnergy:1e30,seconds:2,timeFlow:1,challenge:0,milestonePassiveFraction:.11});
assert.equal(frozen.dust,12345);assert.equal(frozen.passiveDustRate,0);assert.equal(OrbitalModel.manualAction(frozen.points.at(-1),"collapse"),null);
// The new source screenshot completed Gravity Vacuum at its reduced e22 target,
// earns 17 dust under the source soft-cap formula with the collapse reward upgrade, and opened the next anomaly via reserve.
const aged=M.simulate({...opts,timeFlow:1,seconds:1000}).points.at(-1);
assert.equal(aged.cap,50);assert.equal(aged.capReserve,16);assert.ok(aged.milestoneRecord<40);
const upgrades=enter.upgrades.map((v,i)=>i===9?1:v);
const success=M.simulate({...opts,timeFlow:1,seconds:.1,resume:{...enter,cap:50,capReserve:16,challengeGameAge:1380,energy:1e22,peak:1e22,totalPeak:1e22,upgrades}});
const result=success.points.find(f=>f.event==='challenge');
assert.ok(result);assert.equal(result.energy,10);assert.equal(result.dust,17);assert.equal(result.totalCollapses,1);assert.equal(result.novaCount,0);assert.ok(result.cap>=66&&result.cap<67);assert.ok(result.milestoneRecord<40);
assert.equal(success.events.filter(e=>e.kind==='collapse').length,1);
const full=M.simulate({...opts,timeFlow:2.53,manual:{kind:'challenge',index:0},seconds:900});
const completeIndex=full.points.findIndex(f=>f.event==='challenge'),pre=full.points[completeIndex-1],post=full.points[completeIndex];
assert.ok(completeIndex>0);assert.equal(pre.starNodes.length,0);assert.equal(pre.upgrades[9],1);assert.equal(pre.challengeGoalExponent,22);const logPeak=Math.log10(Number(pre.peak)),expectedReward=Math.floor(2*10**(.12*(Math.min(logPeak,18)-12))*(1+Math.max(0,logPeak-18)/6));assert.ok(Number(pre.peak)>=1e22);assert.equal(expectedReward,17);assert.equal(pre.reward,expectedReward);assert.equal(post.dust,expectedReward);assert.equal(post.cores,0);assert.equal(post.totalCollapses,1);assert.equal(post.energy,10);
console.log('PASS manual entry, exit, upgrades, restrictions, success reset and early automatic gating');

// Eclipse blocks conjunction and overdrive, not manual or copper touch energy.
const OM=OrbitalModel,W=OGWide;
const eclipseOpts={challenge:3,seconds:1,timeFlow:1,baseTimeFlow:1,initialEnergy:100,autoTouchRate:3,automation:{initialFallback:true,initial:{buy:false,conjunction:true}}};
const ef=OM.simulate(eclipseOpts).points.at(-1);
const manualTouch=OM.manualAction(ef,'touch');
assert.ok(manualTouch&&W.cmp(manualTouch.energy,ef.energy)>0);
assert.equal(manualTouch.overdrive,1);assert.equal(manualTouch.overdriveCharge,0);
assert.ok(W.cmp(ef.autoTouchEnergy,0)>0);
assert.equal(W.cmp(ef.sourceBase,W.add(1,W.mul(3,ef.autoTouchEnergy))),0);
assert.equal(OM.manualAction({...ef,charge:0},'conjunction'),null);
const resumed=OM.simulate({...eclipseOpts,seconds:0,resume:{...ef,active:4,overdriveCharge:.08}}).points[0];
assert.equal(resumed.active,0);assert.equal(resumed.overdrive,1);
const normal=OM.simulate({...eclipseOpts,challenge:null}).points.at(-1);
assert.ok(OM.manualAction(normal,'touch').overdrive>1);
console.log('PASS Eclipse: manual/copper energy remains, overdrive and conjunction disabled');

// Copper contributes to the very same bounded overdrive charge as manual touch.
// Source normalized charge: Cu5 × .1 per second minus .25 decay.
const cuOpts={seconds:4,timeFlow:1,baseTimeFlow:1,initialEnergy:100,autoTouchRate:5,automation:{initialFallback:true,initial:{buy:false,conjunction:false,well:false,upgrade:false}}};
const cu=OM.simulate(cuOpts).points;
assert.ok(cu[1].overdrive>1);assert.ok(cu[2].overdrive>1);assert.equal(cu.at(-1).autoTouchCount,20);
assert.ok(Math.abs(cu.at(-1).overdrive-1.09875)<1e-12);

assert.ok(cu.every(f=>f.overdrive<=f.overdriveMax));
const noCu=OM.simulate({...cuOpts,autoTouchRate:0}).points.at(-1);
assert.equal(noCu.overdrive,1);
const slowCu=OM.simulate({...cuOpts,autoTouchRate:1}).points.at(-1);
assert.ok(Math.abs(slowCu.overdrive-1)<1e-10);assert.equal(slowCu.autoTouchCount,4);
const decayCu=OM.simulate({...cuOpts,resume:cu.at(-1),autoTouchRate:0,seconds:1}).points.at(-1);
assert.ok(Math.abs(decayCu.overdrive-1.07375)<1e-10);
const boosted=OM.simulate({...cuOpts,nodes:[3,7],retained:[3],overdriveBonus:.4,overdriveDecay:.85**5,seconds:10}).points.at(-1);
assert.ok(Math.abs(boosted.overdrive-(1+.7*(1-.25*.5*.85**5*.05)))<1e-10);
const eclipseCu=OM.simulate({...cuOpts,challenge:3}).points.at(-1);
assert.equal(eclipseCu.overdrive,1);assert.ok(W.cmp(eclipseCu.autoTouchEnergy,0)>0);
const firstHalf=OM.simulate({...cuOpts,seconds:1}).points.at(-1);
const secondHalf=OM.simulate({...cuOpts,seconds:1,resume:firstHalf}).points.at(-1);
const whole=OM.simulate({...cuOpts,seconds:2}).points.at(-1);
assert.ok(Math.abs(whole.overdrive-secondHalf.overdrive)<1e-12);
assert.ok(Math.abs(OM.simulate({...cuOpts,seconds:1,timeFlow:2,baseTimeFlow:2}).points.at(-1).overdrive-whole.overdrive)<1e-12);
console.log('PASS Copper charge, saturation, decay, modifiers, Eclipse, resume and game time');

// Verify actual Era III copper level is propagated into the Era I projection.
const cuSeed=M.simulate({...opts,seconds:0,timeFlow:1}).points[0];
const cuProjected=M.simulate({...opts,seconds:4,timeFlow:1,resume:{...cuSeed,levels:{...cuSeed.levels,Cu:5}}}).points.at(-1);
assert.equal(cuProjected.levels.Cu,5);
assert.equal(cuProjected.autoTouchRate,5);
assert.ok(cuProjected.overdrive>1&&cuProjected.overdrive<=cuProjected.overdriveMax);
console.log('PASS Era III Copper Lv5 -> Era I full overdrive');

const isolated={...cuOpts,initialEnergy:10,seconds:.1};
const beforeTap=OM.simulate(isolated).points.at(-1);
assert.equal(beforeTap.autoTouchCount,0);assert.ok(Math.abs(beforeTap.energy-10.6)<1e-10);
const afterTap=OM.simulate({...isolated,resume:beforeTap}).points.at(-1);
assert.equal(afterTap.autoTouchCount,1);assert.ok(Math.abs(afterTap.energy-11.2)<1e-10);
for(const lv of [1,2,3,4,5]){
 const frames=OM.simulate({...cuOpts,autoTouchRate:lv,seconds:5}).points;
 assert.equal(frames.at(-1).autoTouchCount,lv*5);
 const half=OM.simulate({...cuOpts,autoTouchRate:lv,seconds:.7}).points.at(-1);
 const tail=OM.simulate({...cuOpts,autoTouchRate:lv,seconds:4.3,resume:half}).points.at(-1);
 assert.equal(tail.autoTouchCount,lv*5);assert.ok(Math.abs(tail.overdrive-frames.at(-1).overdrive)<1e-10);
}
console.log('PASS continuous Copper timing, exact counts, energy settlement and fractional phase resume');

// Overdrive is a transient core state, not a purchased orbit or upgrade.
// Source clears normalized overdrive on every lower reset. Diagnostic click phase is retained.
const nearTap=OM.simulate({...cuOpts,seconds:.3}).points.at(-1);
const directReset=OM.manualAction({...nearTap,peak:1e14,reward:1},'collapse');
assert.ok(directReset);
assert.equal(directReset.overdriveCharge,0);
assert.equal(directReset.autoTouchPhase,nearTap.autoTouchPhase);
assert.equal(directReset.autoTouchCount,nearTap.autoTouchCount);
assert.equal(directReset.energy,10);
assert.equal(directReset.autoTouchRate,5);
const nextAfterReset=OM.simulate({...cuOpts,resume:directReset,seconds:.1}).points.at(-1);
assert.equal(nextAfterReset.autoTouchCount,nearTap.autoTouchCount+1);
// Reset clears charge even when retaining automatic click parameters.
const clamped=OM.manualAction({...boosted,nodes:[3,7],reward:1},'collapse');
assert.ok(Math.abs(clamped.overdrive-1)<1e-10);
const prepared={...cuProjected,levels:{...cuProjected.levels,Cu:5},peak:1e42,energy:1e42,reward:1,record:40,milestoneRecord:40,overdriveCharge:.08,overdrive:1.08,autoTouchPhase:.5,autoTouchCount:19};
for(const manual of [{kind:'lower',action:'collapse'},{kind:'supernova'}]){
 const result=M.simulate({...opts,seconds:0,timeFlow:1,resume:prepared,manual});
 const f=result.points.at(-1);
 assert.equal(f.energy,10,manual.kind);
 assert.equal(f.overdriveCharge,0,manual.kind);
 assert.equal(f.overdrive,1,manual.kind);
 assert.equal(f.levels.Cu,5,manual.kind);
 assert.equal(f.autoTouchPhase,.5,manual.kind);
 assert.equal(f.autoTouchCount,19,manual.kind);
 assert.equal(f.autoTouchRate,5,manual.kind);
}
const enterEclipse=M.simulate({...opts,seconds:0,timeFlow:1,resume:{...prepared,completedChallenges:[0,1,2],cap:130},manual:{kind:'challenge',index:3}}).points.at(-1);
assert.equal(enterEclipse.challenge,3);assert.equal(enterEclipse.overdrive,1);
const clean=M.simulate({...opts,seconds:0,timeFlow:1}).points[0];
assert.equal(clean.overdrive,1);assert.equal(clean.autoTouchCount,0);
console.log('PASS collapse and supernova clear charge, Copper and phase retained');

// Repeated short rounds preserve diagnostic count, not normalized overdrive.
let shortRound=OM.simulate({...cuOpts,seconds:0}).points[0];
for(let i=0;i<40;i++){
 shortRound=OM.simulate({...cuOpts,seconds:.1,resume:shortRound}).points.at(-1);
 shortRound=OM.manualAction({...shortRound,peak:1e14,reward:1},'collapse');
}
assert.equal(shortRound.autoTouchCount,20);
assert.equal(shortRound.overdrive,1);
const autoNova=M.simulate({...opts,seconds:.1,timeFlow:1,gameNova:true,policy:'cap',resume:{...prepared,peak:1e50,energy:1e50}});
const novaReset=autoNova.points.find(f=>f.event==='supernova');
assert.ok(novaReset);assert.equal(novaReset.overdriveCharge,0);assert.equal(novaReset.overdrive,1);assert.equal(novaReset.levels.Cu,5);assert.ok(novaReset.autoTouchCount>=19);
console.log('PASS repeated short collapses and automatic nova clear overdrive');
// Copper Lv1–5 resumes charging after a supernova, with no changes to its frequency.
for(let lv=1;lv<=5;lv++){
 const seed={...prepared,levels:{...prepared.levels,Cu:lv},autoTouchPhase:0};
 const reset=M.simulate({...opts,seconds:0,timeFlow:1,resume:seed,manual:{kind:'supernova'}}).points.at(-1);
 assert.equal(reset.overdrive,1);assert.equal(reset.levels.Cu,lv);assert.equal(reset.autoTouchRate,lv);
 const recovered=M.simulate({...opts,seconds:1,timeFlow:1,resume:reset,gameNova:false,autoCollapse:false}).points.at(-1);
 assert.equal(recovered.autoTouchCount-reset.autoTouchCount,lv);assert.ok(recovered.overdrive>=1&&recovered.overdrive<=recovered.overdriveMax);
}
console.log('PASS Copper Lv1–5 recharges after supernova');


// Live Fourfold relief follows the base clock, even with the time star and Ar.
// Production and cap growth still receive their separate multipliers.
const timedSeed=M.simulate({...opts,seconds:0,timeFlow:2.53}).points[0];
const timedMap={...timedSeed,starNodes:[28],starPrevious:[28],nodes:[28],previous:[28],levels:{...timedSeed.levels,Ar:10},cap:70,completedChallenges:[0],record:61,milestoneRecord:61,challenge:1,challengeGameAge:180};
const timed=M.simulate({...opts,timeFlow:2.53,seconds:60,resume:timedMap}).points.at(-1);
assert.equal(timed.challenge,1);
assert.ok(Math.abs(timed.challengeGameAge-(180+2.53*timed.time))<1e-7);
assert.ok(Math.abs(timed.challengeGoalExponent-(61-2.53*timed.time/60))<1e-7);
assert.ok(timed.cap>70+2.53*timed.time/60);
console.log('PASS challenge persistence clock independent of production-time multipliers');
