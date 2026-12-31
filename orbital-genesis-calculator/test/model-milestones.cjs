const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const M=SupernovaModel;
for(const e of M.milestones){assert.equal(M.milestoneReached(10**(e-1),e+1,e),false);assert.equal(M.milestoneReached(10**(e+1),e-1,e),false);assert.equal(M.milestoneReached(10**e,e,e),true);assert.ok(M.milestoneProgress(10**e*(1-1e-15),e)<e);assert.ok(M.milestoneProgress(10**e,e-1e-12)<e);}
const opts={fromStart:true,seconds:0,policy:'none',gameNova:false,autoChallenges:false,autoStars:false,autoCollapse:false};
const initial=M.simulate(opts).points[0];assert.ok(initial.milestoneRecord<40);
// Ordinary production and challenges must not unlock milestones until a supernova settles.
const read=(peak,cap,record=0)=>M.simulate({...opts,resume:{...initial,record,energy:peak,peak,totalPeak:peak,cap}}).points[0];
const settle=(peak,cap,record=0)=>M.simulate({...opts,resume:read(peak,cap,record),manual:{kind:'supernova'}}).points[0];
assert.equal(read(1e44,46).milestoneRecord,0);
assert.equal(settle(1e44,46).milestoneRecord,44);
assert.equal(settle(1e46,44).milestoneRecord,46); // Source display floor e50 even if raw progress is below 50.
assert.equal(settle(1e60,50).milestoneRecord,50);
assert.equal(settle(1e46,46).milestoneRecord,46);
assert.equal(settle(1e44,46,45).milestoneRecord,45);
const replay=M.simulate({startPreset:'full-map',seconds:180,policy:'none',gameNova:false,autoChallenges:false,autoStars:false,autoCollapse:false});
assert.ok(replay.points.some(f=>f.totalPeak>=1e45&&f.cap>=45));
assert.ok(replay.points.every(f=>f.milestoneRecord===0&&f.novaCount===0));
const won=M.simulate({...opts,resume:replay.points.at(-1),manual:{kind:'supernova'}}).points[0];
assert.ok(won.milestoneRecord>=45);assert.equal(won.novaCount,1);
const ch=M.simulate({...opts,resume:initial,manual:{kind:'challenge',index:0}}).points[0];
const high={...ch,energy:1.99e40,peak:1.99e40,totalPeak:1.99e40};
const during=M.simulate({...opts,resume:high}).points[0];
assert.equal(during.challenge,0);assert.equal(during.milestoneRecord,0);assert.equal(during.totalPeak,1.99e40);
const left=M.simulate({...opts,resume:during,manual:{kind:'exit'}}).points[0];
assert.equal(left.milestoneRecord,0);assert.equal(left.totalPeak,1.99e40);
const normal=M.simulate({...opts,resume:{...left,energy:1e40,peak:1e40}}).points[0];
assert.equal(normal.milestoneRecord,0);
const nova=M.simulate({...opts,resume:normal,manual:{kind:'supernova'}}).points[0];
assert.equal(nova.milestoneRecord,40);
console.log('PASS milestone settlement, dual gates and anomaly isolation');

assert.equal(M.novaRecommended(1e39,50,300),false);
assert.equal(M.novaRecommended(1e40,50,299.9),false);
assert.equal(M.novaRecommended(1e40,50,300),true);
assert.equal(M.novaRecommended(1e50,50,5),true);
assert.equal(M.novaRecommended(1e50,50,300,0),false);
assert.equal(M.challengeRecommended(2,98,[0,1]),false);
assert.equal(M.challengeRecommended(2,114,[0,1]),true);
assert.equal(M.challengeRecommended(2,114,[0,1,2]),false);
assert.equal(M.challengeRecommended(2,114,[0,1],1),false);
console.log('PASS recommendation boundaries');

 // A higher record is not carried through a separate manually triggered collapse.
const preCollapse={...initial,cap:170,completedChallenges:[0,1,2,3],record:153,milestoneRecord:153,energy:1e158,peak:1e158,totalPeak:1e158,reward:100};
const direct=M.simulate({...opts,resume:preCollapse,manual:{kind:'supernova'}}).points[0];
assert.equal(direct.record,158);
const collapsed=M.simulate({...opts,resume:preCollapse,manual:{kind:'lower',action:'collapse'}}).points[0];
assert.equal(collapsed.record,153);assert.equal(collapsed.energy,10);assert.equal(collapsed.totalPeak,1e158);
const after=M.simulate({...opts,resume:{...collapsed,energy:1e64,peak:1e64},manual:{kind:'supernova'}}).points[0];
assert.equal(after.record,153);assert.equal(after.milestoneRecord,153);assert.equal(after.totalPeak,1e158);
console.log('PASS supernova record cannot inherit a previous collapse peak');

 // Source DoSupernovaCore records the shared effective peak, not the post-purchase wallet.
const spent=M.simulate({...opts,resume:{...preCollapse,energy:1e150},manual:{kind:'supernova'}}).points[0];
assert.equal(spent.record,158);assert.equal(spent.totalPeak,1e158);
const improved=M.simulate({...opts,resume:{...preCollapse,energy:1e156},manual:{kind:'supernova'}}).points[0];
assert.equal(improved.record,158);assert.equal(improved.milestoneRecord,158);
console.log('PASS record uses source effective peak, not the purchase-depleted energy');

// The milestone unlocked by this very reset cannot protect its old star map.
const fullMap=Array.from({length:37},(_,i)=>i);
const fullSeed=M.simulate({...opts,fromStart:false,seconds:0}).points[0];
const first=M.simulate({...opts,resume:{...fullSeed,energy:1e50,peak:1e50,record:0,milestoneRecord:0},manual:{kind:'supernova'}}).points[0];
assert.equal(first.milestoneRecord,50);
assert.equal(first.cores,126);
assert.deepEqual(first.starNodes,[]);
assert.deepEqual(first.starPrevious,[]);
assert.deepEqual(first.nodes,[]);
assert.equal(OrbitalModel.automationUnlocked('nova',first.milestoneRecord,first.starNodes),true);
assert.equal(OrbitalModel.automationUnlocked('orbit',first.milestoneRecord,first.starNodes,7),true);
const next=M.simulate({...opts,resume:{...first,energy:1e50,peak:1e50,starNodes:fullMap,starPrevious:fullMap,nodes:fullMap,previous:fullMap},manual:{kind:'supernova'}}).points[0];
assert.deepEqual(next.starNodes,fullMap);
assert.deepEqual(next.starPrevious,fullMap);
assert.deepEqual(next.nodes,fullMap);
assert.equal(M.milestoneEffects(39).retainStars,false);
assert.equal(M.milestoneEffects(40).retainStars,true);
assert.equal(M.milestoneEffects(44).novaAutomation,false);
assert.equal(M.milestoneEffects(45).novaAutomation,true);
assert.equal(M.milestoneEffects(58).retainUpgrades,true);
assert.equal(M.milestoneEffects(78).elementAutomation,true);
assert.equal(M.milestoneEffects(110).passiveDustFraction,.01);
assert.equal(M.milestoneEffects(174).novaRewardMultiplier,2);
assert.equal(M.milestoneEffects(206).passiveDustFraction,.11);
assert.equal(M.milestoneEffects(270).novaRewardMultiplier,6);
assert.equal(M.milestoneEffects(290).novaRewardMultiplier,12);
console.log('PASS pre-settlement star inheritance and all nine milestone effects');

// e40 grants the lower-layer automations without requiring their star nodes.
for(const kind of ['orbit','well','upgrade','conjunction','collapse']){
 assert.equal(OrbitalModel.automationUnlocked(kind,39,[],7),false);
 assert.equal(OrbitalModel.automationUnlocked(kind,40,[],7),true);
}
assert.equal(OrbitalModel.automationUnlocked('nova',40,[]),false);
assert.equal(OrbitalModel.automationUnlocked('stars',40,[]),false);
console.log('PASS e40 permanent lower automation gates; no auto-overdrive milestone');

// Directly observed e146 gate, no Fe, full map, no e174+ milestone.
// UI energy can be below the round peak after auto-purchases.
for(const [energy,observed] of [[1.28e232,3.05e17],[3.41e235,3.17e17],[1.38e236,3.19e17],[2.20e236,3.19e17]]){
 const predicted=M.rewardAt(energy,146,145,{},fullMap);
 assert.ok(Math.abs(OGWide.log(predicted)-Math.log10(observed))<.002, 'live over-cap reward');
}
assert.equal(M.rewardAt(1e50,50,0,{},fullMap),126);
assert.equal(M.rewardAt(1e60,50,0,{},fullMap),252);
assert.equal(M.rewardAt(1e70,50,0,{},fullMap),379);
assert.equal(M.rewardAt(1e39,50,0,{},fullMap),0);
assert.equal(M.milestoneProgress(1e236,146),146);
console.log('PASS live over-cap linear reward; record ceiling remains unchanged');

for(const [energy,observed] of [[1.71e192,2.79e27],[3.27e192,2.83e27],[6.34e192,2.86e27],[1.12e193,2.89e27],[1.44e194,3.02e27],[1.94e194,3.03e27],[2.59e194,3.05e27],[3.31e194,3.06e27]]){
 const predicted=M.rewardAt(energy,178,178,{Fe:31},fullMap);
 assert.ok(Math.abs(10**(OGWide.log(predicted)-Math.log10(observed))-1)<.002,'controlled e178 over-cap');
}
console.log('PASS controlled e178');

// Controlled purchase depletion: preview holds the round peak, not current balance.
const peakSeed={...fullSeed,cap:178,completedChallenges:[0,1,2,3],record:178,milestoneRecord:178,levels:{...fullSeed.levels,Fe:31},energy:1.68e202,peak:2.56e202,totalPeak:2.56e202};
const peakFrame=M.simulate({...opts,resume:peakSeed}).points[0];
assert.equal(peakFrame.novaReward,M.rewardAt(2.56e202,178,178,peakSeed.levels,fullMap));
assert.ok(Math.abs(10**(OGWide.log(peakFrame.novaReward)-Math.log10(3.97e27))-1)<.002);
assert.notEqual(peakFrame.novaReward,M.rewardAt(peakSeed.energy,178,178,peakSeed.levels,fullMap));
const peakRestored=M.simulate({...opts,resume:{...peakFrame,energy:4.46e202,peak:4.46e202,totalPeak:4.46e202}}).points[0];
assert.ok(Math.abs(10**(OGWide.log(peakRestored.novaReward)-Math.log10(4e27))-1)<.002);
console.log('PASS controlled peak depletion');

// Automatic and manual reset share the peak of the current round.
const autoSeed={...fullSeed,energy:7.796018477920706e39,prePurchaseEnergy:4.296025357549624e40,peak:1e44,totalPeak:1e60,record:0,milestoneRecord:0,novaGameAge:300};
const auto=M.simulate({...opts,seconds:.1,resume:autoSeed,policy:'cap'}),autoFrame=auto.points.find(f=>f.event==='supernova');
assert.ok(autoFrame);assert.equal(autoFrame.record,M.milestoneProgress(autoSeed.peak,autoSeed.cap));
const manual=M.simulate({...opts,resume:autoSeed,manual:{kind:'supernova'}}).points[0];
assert.equal(manual.record,M.milestoneProgress(autoSeed.peak,autoSeed.cap));
const reset=OrbitalModel.manualAction(autoSeed,'touch');assert.equal(reset.prePurchaseEnergy,reset.energy);
console.log('PASS source common current-round peak for both auto and manual resets');

// Source function_68 preserves fractional carried dust; starting dust is not lifetime income.
assert.equal(M.startingDust(0,{Si:0},1000),1000);
assert.equal(M.startingDust(12345,{Si:1},1000),1000);
assert.equal(M.startingDust(200000,{Si:1},1000),2000);
for(const [before,after] of [[424000,4240],[429000,4290],[407000,4070],[295800,2958],[99,.99],[0,0]]){
 assert.equal(M.startingDust(before,{Si:0}),after);
 const seed={...fullSeed,energy:1e50,peak:1e50,dust:before,earned:before+1000,totalEarnedDust:before+2000,record:45,milestoneRecord:45};
 const r=M.simulate({...opts,resume:seed,manual:{kind:'supernova'}}),f=r.points[0];
 assert.equal(f.dust,after);assert.equal(f.totalEarnedDust,seed.totalEarnedDust);assert.equal(f.starNodes.length,37);
}
// Silicon floor: smaller, equal and larger inherited balances; no double-credit of inheritance.
for(const [before,si,expected,topUp] of [[0,1,100,100],[5000,1,100,50],[10000,1,100,0],[424000,1,4240,0],[424000,2,10000,5760],[1e14,5,1e12,0]]){
 assert.equal(M.startingDust(before,{Si:si}),expected);
 const seed={...fullSeed,energy:1e50,peak:1e50,dust:before,earned:before,totalEarnedDust:before+2000,record:45,milestoneRecord:45,levels:{...fullSeed.levels,Si:si}};
 const f=M.simulate({...opts,resume:seed,manual:{kind:'supernova'}}).points[0];
 assert.equal(f.dust,expected);assert.equal(f.totalEarnedDust,seed.totalEarnedDust);
}
const capped=M.simulate({...opts,resume:{...fullSeed,energy:1e54,peak:1e54,cap:50},manual:{kind:'supernova'}}).points[0];
assert.equal(capped.record,50);assert.equal(Math.max(1,capped.record-39),11);
console.log('PASS 1% Si0 retention, lifetime accounting, Si minimum and top-up accounting and capped Rebirth x11');

{
 const optimal=OGSupernovaProgression.novaOptimalBeforeBreach;
 const ctx={peak:1e42,cap:50,gameAge:21,roundGameAge:21,record:45,lifeCount:1,gain:30,cumulative:100};
 assert(optimal(ctx));assert(!optimal({...ctx,gameAge:20}));assert(!optimal({...ctx,gain:29}));
 assert(optimal({...ctx,gain:29,gameAge:300}));assert(!optimal({...ctx,gameAge:.95,lifeCount:0}));
 assert(optimal({...ctx,gameAge:1,lifeCount:0}));assert(!optimal({...ctx,gain:0,lifeCount:0}));
 assert(!optimal({...ctx,record:40,peak:1e43,gameAge:300,roundGameAge:299}));
 assert(optimal({...ctx,record:40,peak:1e43,gameAge:300,roundGameAge:300}));
 assert(optimal({...ctx,peak:1e50,gameAge:1}));
}
console.log('PASS source optimal nova: first lifetime, minimum age, 20s, 30%, 300s, record hold and ceiling');

assert.equal(OGSupernovaProgression.nextGate([]),50);assert.equal(OGSupernovaProgression.nextGate([2,4]),114);assert.equal(OGSupernovaProgression.nextGate(Array.from({length:8},(_,i)=>i)),306);
console.log('PASS source NovaGate counts completed anomalies, independent of record milestones');
