const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const W=OGWide,M=OrbitalModel;
const close=(a,b)=>assert(Math.abs(W.log(a)-W.log(b))<1e-9||a===b,String(a)+' != '+String(b));
for(const challenge of [null,4,6])for(const heat of [false,true]){
 const options={nodes:[...Array(37).keys()],previous:[12],seconds:3,timeFlow:3.795,baseTimeFlow:2.53,dust:100,challenge,challengeRewards:[1,5,...(heat?[4]:[])],autoTouchRate:3,automation:{initialFallback:true,initial:{buy:false},groups:[false,false]}};
 const result=M.simulate(options);
 let count=0;
 for(const f of result.points.slice(1)){
  const d=M.productionDisplay(f);
  close(d.total,W.add(d.spark,d.core));close(d.realRate,W.mul(d.total,d.external));close(d.clock,1.25*1.5*1.2);close(d.rates[0],d.spark);
  if(f.sourceFactors.length&&f.speedFactors.length){
   const factors=f.sourceFactors.filter(([k])=>!['heat','challengePower','orbitPower'].includes(k)).map(([,v])=>v),base=W.mul(...factors),h=heat?1.05:1,p=1,op=challenge===4?.75:1;
   close(d.multiplier,W.mul(W.pow(W.mul(W.div(base,f.sourceOrbitBase),W.pow(f.sourceOrbitBase,op)),h*p)));
   close(d.speed,f.speedFactors.reduce((a,[,v])=>a*v,1)*d.clock);
  }
  count++;
 }
 assert(count>0);console.log('source identity verified:',{challenge,heat,frames:count});
}
const game=SupernovaModel.simulate({fromStart:true,seconds:8,timeFlow:2.53});
for(const f of game.points){const d=M.productionDisplay(f);close(d.total,W.add(d.spark,d.core))}
console.log('source display and real-time conversion OK');

require('../scripts/models/genesis-cycle-series.js');require('../scripts/models/distortion-analytic.js');require('../scripts/models/genesis-runtime.js');
const R=OGGenesisRuntime,profile=R.profile(12),state=R.initial(profile);state.totalOrigin=1000;state.repeat[0]=2;state.distortions=[0,2,1,0,0,0,0,0];
const higher=R.effects(state,profile),seed=R.lowerSeed(state,profile);
const opts=OGSupernovaProgression.lowerOptions(seed,{timeFlow:1,achievements:200,achievementMultiplier:952.18,higherEffects:higher});
for(const challenge of [null,4,6]){
 const r=M.simulate({...opts,seconds:.3,challenge,previous:[12],challengeRewards:[1,4,5],sampleEveryTick:true});
 for(const f of r.points.slice(1)){
  const d=M.productionDisplay(f),factors=d.sourceFactors,base=W.mul(...factors.filter(([k])=>!['heat','challengePower','orbitPower'].includes(k)).map(([,v])=>v)),h=factors.find(([k])=>k==='heat')?.[1]??1,p=factors.find(([k])=>k==='challengePower')?.[1]??1;
  close(d.multiplier,W.mul(W.pow(W.mul(W.div(base,f.sourceOrbitBase),W.pow(f.sourceOrbitBase,challenge===4?.75:1)),h*p),d.postSparkSpeed));
  close(d.speed,d.speedFactors.reduce((n,[,v])=>n*v,1)*d.timeFactors.reduce((n,[,v])=>n*v,1));
  close(d.total,W.add(d.spark,d.core));assert(factors.some(([k,v])=>k==='origin'&&W.cmp(v,1)>0));assert(factors.some(([k,v])=>k==='achievement'&&v===952.18));
  assert(![...d.sourceFactors,...d.speedFactors,...d.timeFactors].some(([k])=>['lateAllOrbit','lateEnergy','lateOrbitSpeed','lateTime'].includes(k)));
 }
}
console.log('PASS full late profile source decomposition, challenge exponent and source totals');
for(const [v,expected] of [[0,'0'],['0','0'],[1.23456,'1.23'],[32700,'3.27e4'],['8.840e28068','8.84e28068'],['9.999e400','1.00e401'],['1e9999999','1.00e9999999'],['1e10000000','1e1.00e7'],['4.567e12345678','1e1.23e7'],[1e-5,'1.00e-5']])assert.equal(W.formatSimulationValue(v),expected);
console.log('PASS shared resource formatting with nested exponent and rounding carry');


// Isolate the two Syzygy factors: one affects energy production, the
// other physical revolution. Never treat the speed as the energy factor.
{
 const R=OGOrbitalRules;
 for(const [c,expected] of [[{},3],[{star1:true},5],[{star1:true,star6:true},10],[{star1:true,star6:true,constellation:true},15],[{star1:true,star6:true,constellation:true,anomaly:true,multiplier:1.5},45]]){
  close(R.conjunctionEnergy(c).value,expected);
  close(R.conjunctionEnergy({...c,active:false}).value,1);
 }
 close(R.conjunctionSpeed(false),1.25);close(R.conjunctionSpeed(true),1.5);
 const active=R.energyProduction({conjunction:{active:true,star1:true,star6:true,constellation:true}}),idle=R.energyProduction({conjunction:{active:false,star1:true,star6:true,constellation:true}});
 close(W.div(active.value,idle.value),15);
 close(W.div(R.revolution({active:true,conjunctionStar:true}).value,R.revolution({active:false,conjunctionStar:true}).value),1.5);
 console.log('PASS isolated Syzygy output 15x and revolution 1.5x, combined 22.5x');
}

 // Independent isolation: the heat challenge must not exponentiate an
 // added energy-only multiplier or a physical speed multiplier.
{
 const o={nodes:[...Array(37).keys()],previous:[12],seconds:0,timeFlow:1,baseTimeFlow:1,dust:100,challenge:4,challengeRewards:[1,5],sampleEveryTick:true,automation:{linked:true,orbits:Array(8).fill(false),groups:[false,false],upgrade:false,well:false,conjunction:false}};
 const seed=M.simulate(o).points[0];seed.orbits=Array(8).fill(10);seed.purchases=Array(8).fill(10);
 const sample=extra=>M.simulate({...o,...extra,seconds:M.dt,resume:seed}).points.at(-1);
 const a=sample({}),b=sample({energyMultiplier:1e8}),c=sample({allOrbitMultiplier:1e8}),d=sample({orbitSpeedMultiplier:2});
 close(W.div(b.sourceBoost,a.sourceBoost),1e8);
 close(W.div(c.sourceBoost,a.sourceBoost),1e6);
 close(W.div(d.sourceBoost,a.sourceBoost),W.div(d.sourceSpeed,a.sourceSpeed));
 close(W.div(b.orbitRates[1],a.orbitRates[1]),1);
 close(W.div(c.orbitRates[1],a.orbitRates[1]),1e6);
 console.log('PASS Heat Death B: energy-only ×1e8 stays ×1e8, all-orbit ×1e8 becomes ×1e6');
}

// Core pulse is fixed at one per internal game second. Auto-click frequency
// is an event rate, not an energy rate; time flow applies once to their sum.
for(const timeFlow of [1,2.53,265.87])for(const autoTouchRate of [0,1,5]){
 const r=M.simulate({nodes:[],seconds:.1,timeFlow,baseTimeFlow:1,autoTouchRate,sampleEveryTick:true,automation:{groups:[false,false],orbits:Array(8).fill(false),upgrade:false,well:false,conjunction:false}});
 for(const f of r.points.slice(1)){
  const auto=W.mul(f.autoTouchRate,f.autoTouchEnergy),expected=W.add(1,auto),d=M.productionDisplay(f);
  close(f.sourceBase,expected);close(d.core,W.mul(expected,d.clock));close(d.total,W.add(d.spark,W.mul(expected,d.clock)));
 }
}
// Independent recorded panel from 2026-12-05 03-02-43, at 24.1s.
const recordedSpark=W.from(352+Math.log10(1.17)),recordedTouch=W.from(350+Math.log10(5.21)),recordedFlow=3.38;
const actualTouchPrediction=W.mul(W.div(recordedSpark,recordedFlow),.15);
assert(Math.abs(Number(W.div(actualTouchPrediction,recordedTouch))-1)<.005);
const recordedCore=W.mul(recordedTouch,3,recordedFlow),observedCore=W.from(351+Math.log10(5.30));
assert(Math.abs(Number(W.div(recordedCore,observedCore))-1)<.005);
console.log('PASS fixed game-second core, separate click frequency, recorded touch and auto-output within 0.5%');


// Isolate energy exponent scope from all seven upstream orbit rates.
// This tests the adopted model, not the source game's undocumented scope.
{
 const p=.97**4;
 const o={nodes:[...Array(37).keys()],previous:[12],seconds:0,timeFlow:1,baseTimeFlow:1,dust:100,challengeRewards:[1,5],sampleEveryTick:true,automation:{linked:true,orbits:Array(8).fill(false),groups:[false,false],upgrade:false,well:false,conjunction:false}};
 const seed=M.simulate(o).points[0];seed.orbits=Array(8).fill(10);seed.purchases=Array(8).fill(10);
 const sample=(extra={})=>M.simulate({...o,...extra,seconds:M.dt,resume:seed}).points.at(-1);
 for(const heat of [false,true])for(const challenge of [null,4]){
  const base={challenge,challengeRewards:[1,5,...(heat?[4]:[])]},h=heat?1.05:1,q=challenge===4?.75:1;
  const a=sample(base),b=sample({...base,productionExponent:p});
  const c=sample({...base,productionExponent:p,allOrbitMultiplier:1e8}),d=sample({...base,productionExponent:p,energyMultiplier:1e8});
  for(let i=1;i<8;i++){
   close(b.orbitRates[i],a.orbitRates[i]);
   close(W.div(c.orbitRates[i],b.orbitRates[i]),W.pow(1e8,q));
   close(d.orbitRates[i],b.orbitRates[i]);
  }
  close(W.div(c.sourceBoost,b.sourceBoost),W.pow(1e8,q*h*p));
  close(W.div(d.sourceBoost,b.sourceBoost),W.pow(1e8,h*p));
 }
 console.log('PASS separate energy exponent scope: all seven upstream rates unchanged; orbit-only and energy-only factors tested independently');
}

{
 const q=.97**4,log=(m,e)=>Math.log10(m)+e,delta=log(2.88,165)-log(1.63,158)+Math.log10(2.22/1.46);
 const actual=log(6.50,6543),predicted=log(1.93,5786)/q+1.05*delta;
 assert(Math.abs(10**(predicted-actual)-1)<.005);
 const o={nodes:[...Array(37).keys()],previous:[12],seconds:0,timeFlow:1,baseTimeFlow:1,dust:100,challengeRewards:[1,4,5],productionExponent:q,sampleEveryTick:true,automation:{linked:true,orbits:Array(8).fill(false),groups:[false,false],upgrade:false,well:false,conjunction:false}};
 const seed=M.simulate(o).points[0];seed.orbits=Array(8).fill(10);seed.purchases=Array(8).fill(10);
 const a=M.simulate({...o,seconds:M.dt,resume:seed,orbitSpeedMultiplier:1}).points.at(-1),b=M.simulate({...o,seconds:M.dt,resume:seed,orbitSpeedMultiplier:100}).points.at(-1);
 close(W.div(b.sourceBoost,a.sourceBoost),100);
 close(M.productionDisplay(a).multiplier,M.productionDisplay(b).multiplier);
 console.log('PASS recorded Dim Universe removal (<0.5%) and isolated unpowered physical revolution');
}
