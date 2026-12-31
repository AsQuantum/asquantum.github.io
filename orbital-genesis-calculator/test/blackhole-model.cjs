const assert=require('node:assert/strict'),M=require('../scripts/models/blackhole.js');
const near=(a,b,t=1e-8)=>assert(Math.abs(a-b)<t,String(a)+' != '+b);
let s=M.defaults();near(M.log('1.06e12'),12+Math.log10(1.06));assert.equal(M.log('0'),-Infinity);near(M.log('e500'),500);near(M.log(M.fmt(500)),500);
near(M.derive(s).p,3);s.cores='1.58e34';assert(M.feed(s));near(M.derive(s).spin,34.198657/(334.198657),1e-6);
s.mass=s.peak=110.42;s.swallowed=254;s.research2=[0,9];near(M.derive(s).spin,.871355,0.0002);s.swallowed=778;near(M.derive(s).spin,.954,0.0003);
s=M.defaults();s.tau=2.53;s.remaining=28.1;M.advance(s,6);near(s.remaining,12.92);near(s.mass,0);s.radiation=120;M.burst(s);near(s.remaining,40);M.advance(s,1);near(s.mass,(.00021/Math.LN10)*3*2.53);near(s.remaining,37.47);
s.dm='1000';assert(M.buyUpgrade(s,0));assert.equal(s.levels[0],1);near(M.log(s.dm),Math.log10(998),1e-6);
s.trial=1;let before=s.mass;M.advance(s,1);near(s.mass,before);s.trial=4;near(M.derive(s).p,1);s.trials=[0];s.trial=3;near(M.derive(s).energyBonus,9);console.log('black hole model math OK');

s=M.defaults();s.research1=[2,3,9];s.research2=[0,2,3,5,7,8,10];s.mass=s.peak=20;let d=M.derive(s);near(d.tau,1.5);near(d.active,30);near(d.novaMultiplier,5);near(d.radiationMultiplier,3);near(d.energyBonus,41);near(d.dmMultiplier,4);near(d.originMultiplier,1.5);s.trial=2;d=M.derive(s);near(d.tau,1);near(d.active,10);near(d.novaMultiplier,1);near(d.radiationMultiplier,1);near(d.energyBonus,0);console.log('video-confirmed research effects OK');

s=M.defaults();s.mass=s.peak=12;s.research1=[7,10];s.research2=[4,11];d=M.derive(s);near(d.p,5);near(d.growth,(.00021/Math.LN10)*5*1.25);near(d.massEffect,15);near(d.originMultiplier,2);s.trial=2;d=M.derive(s);near(d.p,3);near(d.growth,(.00021/Math.LN10)*3);near(d.massEffect,12);near(d.originMultiplier,1);console.log('additional video-confirmed independent effects OK');

// Dense source frames: 03-39-52 at 35.6, 37.6, 49.8.
s=M.defaults();s.mass=s.peak=110.42;s.swallowed=254;s.research1=[11];s.research2=[0,1,9,7,11];
d=M.derive(s);near(d.spinB,8);near(d.spin,2032/2332);near(d.halfLife,240);near(d.originMultiplier,9);
s.trial=2;d=M.derive(s);near(d.spinB,2);near(d.halfLife,120);near(d.originMultiplier,1.5);
s=M.defaults();s.research2=[1];s.active=true;s.remaining=300;s.radiation=100;M.advance(s,240);near(s.radiation,50);
console.log('dense-video research effects: Bell of the Void, Endless Accretion and Seed of Genesis OK');

// Capped reward candidate is deliberately unavailable outside observed conditions.
s=M.defaults();s.energy=Math.log10(Number.MAX_VALUE);
assert.equal(M.cappedSingularityReward(s,34),105);
s.trials=[1];assert.equal(M.cappedSingularityReward(s,47),288);
assert.equal(M.cappedSingularityReward(s,48),294);
assert.equal(408+M.cappedSingularityReward(s,48)-486,216);
s.research1=[8];assert.equal(M.cappedSingularityReward(s,48),null);
s.research1=[6];assert.equal(M.cappedSingularityReward(s,48),null);
s.research1=[];s.energy=300;assert.equal(M.cappedSingularityReward(s,48),null);
console.log('capped Singularity reward candidate matches historical ledgers; no post-breach extrapolation');

// Live controlled upgrade transitions, 2026-12-05.
s=M.defaults();s.dm='1000';s.remaining=44.2;assert(M.buyUpgrade(s,2));near(s.remaining,30.7);near(M.derive(s).dormant,76.5);near(M.log(s.dm),Math.log10(997));
s.remaining=15.3;assert(M.buyUpgrade(s,2));near(s.remaining,3.825);near(M.derive(s).dormant,65.025);
s.active=true;s.remaining=8.5;assert(M.buyUpgrade(s,1));near(s.remaining,11.5);near(M.derive(s).active,13);
s.remaining=5;assert(M.buyUpgrade(s,2));near(s.remaining,5);
s.active=false;s.remaining=12;assert(M.buyUpgrade(s,1));near(s.remaining,12);
s.remaining=1;assert(M.buyUpgrade(s,2));near(s.remaining,0);M.advance(s,.1);assert(s.active);near(s.remaining,15.9);
console.log('live phase upgrade deltas, opposite phase isolation and zero clamp OK');

// Three-minute ordinary-universe fit: independently reconstructed multipliers and 50ms lattice.
s=M.defaults();s.active=true;s.extraPower=88.6;s.research1=[3];s.research2=[4];s.tau=1.25*1.2*Math.sqrt(1001)*1.05**12*1.1*1.125*1.25*1.1;s.massBonus=2*1.1**12*1.1*1.2*1.25;
near(M.derive(s).p,91.6);near(M.massTickDelta(s),1.1763168289410066,1e-10);assert(M.massTickDelta(s)>=1.1763167259786451&&M.massTickDelta(s)<=1.176316989737737);s.remaining=100;M.advance(s,.05);near(s.mass,1.1763168289410066,1e-10);s.active=false;near(M.massTickDelta(s),0);
console.log('180-second mass fit and 50ms mass increment OK');

// adopted IV reward policy: floor after all factors, use peak energy, independent OR branches.
s=M.defaults();s.energy=M.HORIZON_LOG;assert.equal(M.singularityReward(s,34),105);
s.research1=[6,8];s.singularities=1;s.mass=s.peak=20;s.energy=200;
assert.equal(M.singularityReward(s,0,500),Math.floor(3*(500/M.HORIZON_LOG)**3*2*1.1));
assert.equal(M.singularityReward(s,0,300),null);
s.dm='100';assert(!M.singularityRecommended(s,29,1.99));assert(M.singularityRecommended(s,30,0));assert(M.singularityRecommended(s,1,2));assert(!M.singularityRecommended(s,null,2));s.dm='0';assert(M.singularityRecommended(s,3,0));
assert.deepEqual(M.singularityRetention(s),{stars:false,elements:false,dustFraction:.01,feedRemainingCores:true});s.research1.push(1,5);assert(M.singularityRetention(s).stars&&M.singularityRetention(s).elements);
console.log('adopted IV reward, recommendation and retention flags OK');

// auto-feed rule candidate: fraction of current nova reward, stop at internal spin 99.9%.
s=M.defaults();near(M.log(M.autoFeedAmount(s,'1e100')),99);s.swallowed=299700;assert.equal(M.autoFeedAmount(s,'1e100'),'0');s.swallowed=299699;near(M.log(M.autoFeedAmount(s,'100')),1);console.log('auto-feed trigger amount and spin cutoff OK');

// Existing radiation may be spent while active; normal active production generates none.
for(const active of [true,false]){const s={...M.defaults(),born:true,peak:3,mass:3,active,remaining:8,radiation:32};assert(M.automate(s,{burst:true}));assert.equal(s.radiation,0);assert.equal(s.active,true);assert.equal(s.remaining,(active?8:M.derive(s).active)+8)}

// Direct spin panel evidence, 2026-12-06 06:15–06:17.
assert.deepEqual(M.spinStages,[25,50,65,75,90]);
for(const [pct,stage] of [[13.8,0],[24.999,0],[25.001,1],[27.8,1],[49.999,1],[50.001,2],[52.1,2],[64.999,2],[65.001,3],[65.7,3],[74.999,3],[75.001,4],[75.1,4],[89.999,4],[90.001,5],[99.9,5]]){
 const q=pct/100,s={...M.defaults(),swallowed:300*q/(1-q)};
 assert.equal(M.derive(s).spinStage,stage,'spin '+pct);
}
console.log('PASS observed spin stage thresholds and all boundary sides');

// Research I: every later row requires the immediately preceding node in its column.
for(let j=0;j<12;j++){
 const parent=j<4?null:j-4;
 assert.equal(M.researchPrerequisite(1,j),parent);
 assert.equal(M.researchPrerequisite(2,j),null);
 const x={...M.defaults(),born:true,mass:100,peak:100,dm:'1000000'};
 assert.equal(M.canResearch(x,1,j),parent===null);
 if(parent!==null){
  assert.equal(M.buyResearch(x,1,j),false);
  x.research1=[(parent+1)%4];assert.equal(M.canResearch(x,1,j),false);
  x.research1=[parent];assert.equal(M.canResearch(x,1,j),true);
  assert.equal(M.buyResearch(x,1,j),true);
 }
}
const chain={...M.defaults(),born:true,mass:100,peak:100,dm:'1000000'};
M.automate(chain,{research:true});assert.equal(chain.research1.length,12);
for(const j of chain.research1.filter(j=>j>=4))assert.ok(chain.research1.indexOf(j-4)<chain.research1.indexOf(j));
console.log('PASS four Research I chains, manual and automatic purchase order');

// Dormant starts empty and fills clockwise; active starts full and empties counterclockwise.
for(const active of [false,true]){
 const x={...M.defaults(),born:true,active,remaining:1};
 M.advanceShared(x,1,1,active?M.derive(x).p:1);
 assert.equal(x.active,!active);near(M.phaseProgress(x),x.active?100:0);
 M.advanceShared(x,.5,1,x.active?M.derive(x).p:1);
 const remain=100*(x.phaseDuration-.5)/x.phaseDuration;near(M.phaseProgress(x),x.active?remain:100-remain);
}
const extended={...M.defaults(),born:true,active:false,radiation:80,remaining:30};
assert(M.burst(extended));near(M.phaseProgress(extended),100);
M.advanceShared(extended,1,1,M.derive(extended).p);
near(M.phaseProgress(extended),100*29/30);
extended.radiation=40;M.burst(extended);near(M.phaseProgress(extended),100*39/40);
console.log('PASS dormant filling and active emptying phase dial, including radiation extension');

// Simulator-only fast burst: born, radiation >=1, independently of native automation and mass.
for(const active of [false,true])for(const radiation of [.999,1,2]){
 const x={...M.defaults(),born:true,mass:0,peak:0,active,radiation};
 assert.equal(M.automate(x,{fastBurst:true,burst:false}),radiation>=1);
 if(radiation>=1){assert.equal(x.radiation,0);assert.equal(x.active,true)}
}
const fast={...M.defaults(),born:true,active:false,radiation:0};
const delay=M.fastBurstDelay(fast,2.53);assert.ok(delay>0&&delay<1);
M.advanceShared(fast,delay+1e-8,2.53,2.53);assert.ok(fast.radiation>=1);assert(M.automate(fast,{fastBurst:true}));
const ordinary={...M.defaults(),born:true,active:false,mass:3,peak:3,radiation:1};
assert.equal(M.automate(ordinary,{burst:true}),false);
console.log('PASS fast burst independent threshold, phase and original automation');

for(const active of [true,false])for(const radiation of [0,.999,1,2]){const s={...M.defaults(),born:true,active,radiation};assert.equal(M.burst(s),radiation>=1)}
console.log('PASS native manual burst threshold >=1 in both phases');

// Initial buying transfers independently at e1 (upgrades) and e2 (research).
for(const born of [false,true])for(const highest of [0,.999,1,1.999,2])for(const initialBuy of [false,true])for(const upgrades of [false,true])for(const research of [false,true]){
 const state={...M.defaults(),born,mass:0,peak:highest,dm:'1000000'},a={initialBuy,upgrades,research};
 const expected={upgrades:born&&(highest>=1?upgrades:initialBuy),research:born&&(highest>=2?research:initialBuy)};
 assert.deepEqual(M.purchaseAutomation(state,a),expected);
 M.automate(state,a);
 assert.equal(state.levels.some(x=>x>0),expected.upgrades);
 assert.equal(state.research1.length>0,expected.research);
}
console.log('PASS 80 initial black hole purchase/handoff combinations');
// The inherited local singularity clock is not an automation permission gate.
for(const mass of [0,1,2,3,100])for(const initialBuy of [false,true])for(const upgrades of [false,true])for(const research of [false,true]){
 const x={...M.defaults(),born:true,originAutoSingularity:true,singularities:0,mass,peak:mass,dm:'1000000',active:false,radiation:1},a={initialBuy,upgrades,research};
 const expected={upgrades:mass>=1?upgrades:initialBuy,research:mass>=2?research:initialBuy};
 assert.deepEqual(M.purchaseAutomation(x,a),expected);
 M.automate(x,{...a,burst:true,fastBurst:true});
 assert.equal(x.levels.some(n=>n>0),expected.upgrades);
 assert.equal(x.research1.length>0,expected.research);
 assert.equal(x.radiation,1);assert.equal(x.active,false);
 assert.equal(M.advance(x,1),0);
}
console.log('PASS inherited mass handoff before local singularity; physical phase remains dormant');


 // The panel and auto-trial scheduler share exactly the same recommendation.
 const trialPrerequisites=[[],[],[0],[1],[2,3]],trialEnergy=[179,202,541,662,961],trialMass=[0,0,26,38,70];
 for(let i=0;i<5;i++){
  const x={...M.defaults(),born:true,mass:trialMass[i],peak:trialMass[i],research1:[8],trials:trialPrerequisites[i]};
  assert.equal(OGBlackHoleData.trials[i].recommendationEnergy,trialEnergy[i]);
  assert.equal(M.trialRecommended(x,i,null,trialEnergy[i]),true);
  assert.equal(M.trialRecommended(x,i,null,trialEnergy[i]-1e-6),false);
  assert.equal(M.trialRecommended(x,i,0,trialEnergy[i]),false);
  assert.equal(M.trialRecommended({...x,trial:0},i,null,trialEnergy[i]),false);
  assert.equal(M.trialRecommended({...x,trials:[...x.trials,i]},i,null,trialEnergy[i]),false);
  if(i>=2){
   assert.equal(M.trialRecommended({...x,mass:trialMass[i]-1e-6,peak:trialMass[i]-1e-6},i,null,trialEnergy[i]),false);
   assert.equal(M.trialRecommended({...x,research1:[]},i,null,trialEnergy[i]),false);
   assert.equal(M.trialRecommended({...x,trials:[]},i,null,trialEnergy[i]),false);
  }
 }
 console.log('PASS all five trial recommendation thresholds, eligibility and boundaries');

// Known history: purchased upgrades change the wallet, not the layer total or time threshold.
const sourceHint={...M.defaults(),dm:'1',singularityLayerTotal:'100',lifeGeneses:49,lifeSingularities:10,research1:[8]};
assert(!M.singularityRecommended(sourceHint,29,2));assert(M.singularityRecommended(sourceHint,30,0));assert(M.singularityRecommended(sourceHint,1,45));assert(M.singularityRecommended({...sourceHint,lifeGeneses:50},1,2));assert(M.singularityRecommended({...sourceHint,research1:[]},1,0));
console.log('PASS source singularity history, cumulative reward and hint timer');

// OGEngine Feed/function_390/function_392: every positive amount contributes log10(1+amount).
for(const amount of [.1,.5,1,10,100]){const q=M.defaults();q.cores=String(amount);assert(M.feed(q));near(q.swallowed,Math.log10(1+amount),1e-10);assert.equal(q.feeds,1);assert.equal(q.cores,'0');}
{const q=M.defaults();const part=M.autoFeedAmount(q,'1');assert(M.captureCores(q,part));near(q.swallowed,Math.log10(1.1),1e-10);assert.equal(q.feeds,1);assert(!M.captureCores(q,0));}
console.log('PASS source feeding: log10(1+amount), fractional and zero boundary');
