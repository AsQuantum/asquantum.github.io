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
   const factors=f.sourceFactors.filter(([k])=>!['heat','challengePower'].includes(k)).map(([,v])=>v),base=W.mul(...factors),h=heat?1.05:1,p=challenge===4?.75:1;
   close(d.multiplier,W.mul(W.pow(W.mul(W.pow(base,h),f.sourceSpeed),p),1/f.sourceSpeed));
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
  const d=M.productionDisplay(f),factors=d.sourceFactors,base=W.mul(...factors.filter(([k])=>!['heat','challengePower'].includes(k)).map(([,v])=>v)),h=factors.find(([k])=>k==='heat')?.[1]??1,p=factors.find(([k])=>k==='challengePower')?.[1]??1;
  close(d.multiplier,W.mul(W.pow(W.mul(W.pow(base,h),d.internalSpeed),p),1/d.internalSpeed,d.postSparkSpeed));
  close(d.speed,d.speedFactors.reduce((n,[,v])=>n*v,1)*d.timeFactors.reduce((n,[,v])=>n*v,1));
  close(d.total,W.add(d.spark,d.core));assert(factors.some(([k,v])=>k==='origin'&&W.cmp(v,1)>0));assert(factors.some(([k,v])=>k==='achievement'&&v===952.18));
  assert(![...d.sourceFactors,...d.speedFactors,...d.timeFactors].some(([k])=>['lateAllOrbit','lateEnergy','lateOrbitSpeed','lateTime'].includes(k)));
 }
}
console.log('PASS full late profile source decomposition, challenge exponent and source totals');
for(const [v,expected] of [[0,'0'],['0','0'],[1.23456,'1.23'],[32700,'3.27e4'],['8.840e28068','8.84e28068'],['9.999e400','1.00e401'],['1e9999999','1.00e9999999'],['1e10000000','1e1.00e7'],['4.567e12345678','1e1.23e7'],[1e-5,'1.00e-5']])assert.equal(W.formatSimulationValue(v),expected);
console.log('PASS shared resource formatting with nested exponent and rounding carry');
