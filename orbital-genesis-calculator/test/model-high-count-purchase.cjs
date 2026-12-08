'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
const O=OrbitalModel,W=OGWide,D=W.Dec;
for(const e of ['1e14','1e16','1e22','1e47']){
 const wallet=W.fromExact(new D(e)),first=10,r=O.rules.priceGrowthLog(0,1),b=O.highPurchase(wallet,[{value:first,node:{factor:1.5},ratioLog:r}]);
 const n=BigInt(b.counts[0]),expected=new D(e).minus(1).div(r).floor();
 assert(new D(n.toString()).minus(expected).abs().lte(10),JSON.stringify({e,n:n.toString()}));
 assert(W.cmp(b.next[0],b.energy)>0);
 assert(W.cmp(W.mul(b.next[0],1.5),b.next[0])>0);
 assert(W.exactLog(W.mul(wallet,2)).minus(W.exactLog(wallet)).minus(new D(2).log(10)).abs().lt('1e-45'));
 assert(W.cmp(W.add(wallet,wallet),wallet)>0);
 assert(W.cmp(W.sub(W.add(wallet,wallet),wallet),wallet)===0 || W.exactLog(W.sub(W.add(wallet,wallet),wallet)).minus(W.exactLog(wallet)).abs().lt('1e-45'));
 console.log('PASS single stream e'+e+', '+n+' purchases');
}
const options={nodes:Array.from({length:37},(_,i)=>i),previous:Array.from({length:37},(_,i)=>i),timeFlow:1,baseTimeFlow:1,seconds:0,peakLimit:Infinity,supernovaRecord:306,challengeRewards:[0,1,2,3,4,5,6,7],lateBatch:true,unboundedLateBuy:true,automation:{linked:true,orbits:Array(8).fill(true),groups:[true,true],well:true,upgrade:true,conjunction:true},retained:Array.from({length:10},(_,i)=>i)};
const f=O.simulate(options).points[0];
for(const e of ['1e16','1e22','1e47']){
 const E=W.fromExact(new D(e)),start={...f,energy:E,peak:E,prePurchaseEnergy:E};
 const manual=O.manualAction(start,'allOrbits');
 assert(manual&&manual.purchases.every(n=>BigInt(n)>1000000000000000n)&&manual.purchases.some(n=>BigInt(n)>9007199254740991n));
 assert(manual.prices.every(v=>W.cmp(v,manual.energy)>0));
 const run=O.simulate({...options,resume:start,seconds:.05});
 const end=run.points.at(-1);
 assert(end.purchases.every(n=>BigInt(n)>1000000000000000n)&&end.purchases.some(n=>BigInt(n)>9007199254740991n));
 assert(end.prices.every(v=>W.cmp(v,end.energy)>0));
 assert(W.cmp(end.gravityPrice,end.energy)>0);
 assert(JSON.stringify(end).length>0);
 const resumed=O.simulate({...options,resume:end,seconds:.05});
 assert(resumed.points.at(-1).purchases.every((n,i)=>BigInt(n)>=BigInt(end.purchases[i])));
 assert(W.exactLog(resumed.peak).isFinite());
 console.log('PASS automatic/manual/resume e'+e);
}

for(const e of ['ee10000','ee100000']){
 const E=W.packLayer(W.layer(e));
 assert(W.finite(E));
 const b=W.geometricPurchase(E,[{value:10,node:{factor:1.5}}]);
 assert(b.approximate&&W.cmp(b.counts[0],'1e9999')>0);
 assert(W.cmp(b.energy,E)<=0);
 const repeat=W.geometricPurchase(b.energy,[{value:b.next[0],node:{factor:1.5}}]);
 assert(!repeat||W.cmp(repeat.counts[0],0)===0);
 const start={...f,energy:E,peak:E,prePurchaseEnergy:E};
 const manual=O.manualAction(start,'allOrbits');
 assert(manual&&manual.purchases.every(n=>W.cmp(n,0)>0));
 const run=O.simulate({...options,resume:start,seconds:.1});
 const end=run.points.at(-1);
 assert(end.purchases.every(n=>W.cmp(n,0)>0));
 assert(W.finite(end.peak)&&end.orbits.every(W.finite));
 assert(!run.stopped);
 console.log('PASS layered purchase and two-tick production '+e);
}
