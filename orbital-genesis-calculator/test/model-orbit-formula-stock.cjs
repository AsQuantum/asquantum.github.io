const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova.js');
const M=OrbitalModel,W=OGWide,h=M.dt;
const near=(a,b)=>assert(Math.abs(W.log(a)-W.log(b))<1e-8||a===b,JSON.stringify({a,b}));
let checks=0,nonContinuous=0;
for(const challenge of [null,4,6])for(const heat of [false,true])for(const p of [1,.9]){
 const options={nodes:[...Array(37).keys()],previous:[12],seconds:0,baseTimeFlow:2.53,timeFlow:3.795,dust:100,challenge,challengeRewards:[1,5,...(heat?[4]:[])],productionExponent:p,sampleEveryTick:true,automation:{linked:true,orbits:Array(8).fill(false),groups:[false,false],upgrade:false,well:false,conjunction:false}};
 const seed=M.simulate(options).points[0];
 seed.orbits=Array(8).fill(10);seed.purchases=Array(8).fill(10);seed.orbitPhase=Array(8).fill(.2);
 const frames=M.simulate({...options,seconds:3/2.53,resume:seed}).points;
 const stock=seed.orbits.slice();
 for(let k=1;k<frames.length;k++){
  const a=frames[k-1],b=frames[k],d=M.productionDisplay(b);
  for(let i=0;i<8;i++){
   const bought=b.purchases[i]-a.purchases[i];let output=0;
   if(i<7){const j=i+1,advance=b.orbitTurns[j]-a.orbitTurns[j],cycles=Math.round(a.orbitPhase[j]+advance-b.orbitPhase[j]),frequency=advance/h;
    if(frequency>0){output=W.mul(d.rates[j],cycles/frequency);
     if(Math.abs(cycles-frequency*h)>1e-9)nonContinuous++;
    }
   }
   stock[i]=W.add(stock[i],W.add(bought,output));near(stock[i],b.orbits[i]);checks++;
  }
  const base=W.mul(...b.sourceFactors.filter(([id])=>!['heat','challengePower','orbitPower'].includes(id)).map(([,v])=>v));
  near(d.multiplier,W.pow(W.mul(W.div(base,b.sourceOrbitBase),W.pow(b.sourceOrbitBase,challenge===4?.75:1)),(heat?1.05:1)*p));
 }
}
assert(checks>0&&nonContinuous>0);console.log('PASS exact cumulative stock, fractional-turn carryover, heat reward and challenge scope:',{checks,nonContinuous});
