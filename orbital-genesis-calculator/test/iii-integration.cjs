const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/supernova.js');
const o=OrbitalModel,s=SupernovaModel;
const all=Array.from({length:37},(_,i)=>i);
const close=(a,b)=>assert(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a),Math.abs(b)),a+' != '+b);
assert.equal(s.coreFactor(40,{},[]),1);
assert.equal(s.coreFactor(40,{},[35]),2);
assert.equal(s.coreFactor(40,{},all),4);
assert.equal(s.coreFactor(290,{},all),48);
assert.equal(s.rewardAt(1e40,40,40,{},[]),1);
assert.equal(s.rewardAt(1e40,40,40,{},all),4);
assert.equal(s.effects({Al:5}).priceExponent,.95);
assert.equal(s.effects({Ca:5}).dustExponentBonus,.1);
const base=o.simulate({seconds:0, nodes:all,previous:all}).points[0];
const noStars=o.simulate({seconds:0,nodes:all,previous:all,challenge:7}).points[0];
assert.equal(noStars.energy,10);assert(noStars.purchases.every(n=>n===0));assert.equal(noStars.nodes.length,0);
const f=o.simulate({seconds:0,priceExponent:.95,challenge:2}).points[0];
f.energy=10000;
const q=o.affordableOrbit(f,0),g=o.growth[0]**1.9;
close(q.cost,f.prices[0]*(g**q.count-1)/(g-1));
close(q.next,f.prices[0]*g**q.count);
const b=o.manualAction(f,'orbit',0);
close(b.prices[0],q.next);
const changed=o.simulate({seconds:0,resume:b,priceExponent:1}).points[0];
close(changed.prices[0],o.base[0]*o.growth[0]**b.purchases[0]);
console.log('III cross-stage reward, element, price and challenge inheritance regression passed');

const sim=s.simulate({seconds:90,autoChallenges:false,autoElements:false,policy:'cap'});
const novaEvents=sim.events.filter(e=>e.kind==='supernova');
assert.equal(sim.points.at(-1).novaCount,novaEvents.length);
assert(novaEvents.length>0);
assert(sim.points.at(-1).bestNovaTime>0);
const snap=sim.points.at(-1),continued=s.simulate({seconds:15,resume:snap,autoChallenges:false,autoElements:false,policy:'cap'});
assert.equal(continued.points.at(-1).novaCount,snap.novaCount+continued.events.filter(e=>e.kind==='supernova').length);
const already={...snap,peak:10**snap.cap,energy:10**snap.cap,challenge:null};
const immediate=s.simulate({seconds:1,resume:already,autoChallenges:false,autoElements:false,policy:'cap'});
assert(immediate.events.some(e=>e.kind==='supernova'&&e.time===0));
assert.equal(immediate.points.at(-1).novaCount,snap.novaCount+immediate.events.filter(e=>e.kind==='supernova').length);
console.log('nova counter, resumed timeline, immediately settled cap verified');

assert.equal(s.startingDust(1.4e6,{Si:5},10),1e10);
assert.equal(s.startingDust(75600,{},10),0);

assert.equal(s.startingDust(1e20,{Si:5},10),1e10);
const blocked=s.simulate({seconds:900,timeFlow:2.53,policy:'none',gameNova:false,autoChallenges:false,autoElements:false}).points.at(-1);
assert.equal(blocked.cap,50);assert.equal(blocked.capReserve,16);
assert(Number.isInteger(blocked.dust));
const release=s.simulate({seconds:1,resume:{...blocked,completedChallenges:[0]},policy:'none',gameNova:false,autoChallenges:false,autoElements:false}).points[0];
assert.equal(release.cap,66);assert.equal(release.capReserve,0);
console.log('gate reserve, integer wallet and fixed Si checked');

const goldStart=s.simulate({seconds:0}).points[0];const goldRun=s.simulate({seconds:0,resume:{...goldStart,cores:1e9},factoryElements:true,autoElements:false,autoChallenges:false}).points[0];assert(goldRun.levels.Au>0);assert(goldRun.levels.U>0);assert(s.coreBoost(100,{Au:10,U:10})===s.coreBoost(100,{}));

// Extended exponent arithmetic and continuation above IEEE-754 range.
{
 const W=OGWide;
 assert.equal(W.log(W.pow(10,32022)),32022);
 assert.equal(W.cmp(W.add('1e400','1e400'),'1e400'),1);
 const r=o.simulate({nodes:all,previous:all,initialEnergy:10,energyMultiplier:'1e500',peakLimit:Infinity,seconds:1});
 assert(W.log(r.peak)>308);assert.equal(r.stopped,false);
 const rr=o.simulate({nodes:all,previous:all,resume:r.points.at(-1),energyMultiplier:'1e500',peakLimit:Infinity,seconds:1});
 assert(W.log(rr.peak)>=W.log(r.peak));assert.equal(rr.stopped,false);
 const initial=s.simulate({seconds:0}).points[0];
 const a=s.simulate({resume:{...initial,levels:{H:2000},cores:'1e400'},seconds:1,policy:'none',gameNova:false,autoChallenges:false,autoElements:false});
 assert(W.log(a.points.at(-1).peak)>308);assert(!a.limit);
 const b=s.simulate({resume:a.points.at(-1),seconds:1,policy:'none',gameNova:false,autoChallenges:false,autoElements:false});
 assert(!b.limit);assert(b.elapsed>0);
 assert(W.log(s.costs.Fe(1000))>308);
 console.log('wide exponent production, synthesis costs and resumed III passed');
}

// Heat death reward applies to total production multiplier, not orbital speed.
{
 const x=o.simulate({seconds:.1,timeFlow:1,nodes:[],previous:[],initialEnergy:100,energyMultiplier:16,orbitSpeedMultiplier:3,automation:{factoryBuy:false,orbits:Array(8).fill(false),groups:[false,false],well:false,upgrade:false,conjunction:false},challengeRewards:[4]}).points.at(-1);
 close(x.sourceBoost,16**1.05*3);
}

// Entropy time basis: equal game seconds give equal decay at different real-time flows.
{
 const opts={nodes:[],previous:[],initialEnergy:100,challenge:5,automation:{factoryBuy:false,orbits:Array(8).fill(false),groups:[false,false],well:false,upgrade:false,conjunction:false}};
 const x=o.simulate({...opts,timeFlow:1,seconds:1}),y=o.simulate({...opts,timeFlow:2,seconds:.5});
 close(x.energy,y.energy);
 close(x.energy,100*.9+.1*.9**.1*(1-.9)/(1-.9**.1));
}

const fresh=s.simulate({seconds:3600,fromStart:true,autoChallenges:false});
assert.equal(fresh.points[0].record,0);assert.equal(fresh.points[0].starNodes.length,0);assert.equal(fresh.points[0].earned,0);assert(fresh.points.at(-1).starNodes.length>0);assert(fresh.points.at(-1).novaCount>0);assert(fresh.elapsed>3599);
const restored=s.simulate({seconds:1,fromStart:true,resume:fresh.points.at(-1),autoChallenges:false});assert.deepEqual(restored.points[0].starNodes,fresh.points.at(-1).starNodes);console.log("from-scratch factory and retained star purchases verified");

let late=null;for(let i=0;i<30;i++){let r=s.simulate({seconds:180,resume:late,factoryElements:true,autoChallenges:true});late=r.points.at(-1);if(late.record>=200)break}assert(late.record>=200);const noNova=s.simulate({seconds:60,resume:late,policy:"none",gameNova:false,autoCollapse:true,autoChallenges:false,factoryElements:true});assert(noNova.points.some(p=>OGWide.log(p.peak)>=308));assert.equal(noNova.points.at(-1).novaCount,late.novaCount);console.log("e200 stage can reach e308 with automatic nova disabled");

assert(noNova.points.at(-1).waiting);assert(!noNova.events.some(e=>e.kind==="collapse"));console.log("unlocked collapse waits even when auto nova is off");

close(o.touchReward(59),1);close(o.touchReward(463),2.315);close(o.touchReward(4.71e6,true),70650);close(o.touchReward(2.07e26,true),3.105e24);
const tap=o.simulate({seconds:2,nodes:[0,3],autoTouchRate:5});assert(tap.points.some(p=>OGWide.cmp(p.autoTouchEnergy,0)>0));console.log("touch base rate and recorded x3 samples verified");

const retrySeed={...s.simulate({seconds:0,autoChallenges:false}).points[0],record:119,cap:119,completedChallenges:[0]};
const retry=s.simulate({seconds:0,resume:retrySeed,manual:{kind:'challenge',index:0},autoChallenges:false});
assert.equal(retry.points.at(-1).challenge,0);assert.deepEqual(retry.points.at(-1).completedChallenges,[0]);
const retryDone=s.simulate({seconds:120,resume:retry.points.at(-1),autoChallenges:false,policy:'none'});assert.equal(retryDone.points.at(-1).completedChallenges.filter(x=>x===0).length,1);assert(retryDone.events.some(e=>e.kind==='challenge'&&e.challenge===0));console.log('manual retry retains unique reward');
