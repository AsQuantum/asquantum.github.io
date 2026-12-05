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
