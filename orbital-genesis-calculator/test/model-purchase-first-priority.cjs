'use strict';
const assert=require('node:assert/strict');require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/supernova-progression.js');require('../scripts/models/origin-repeat.js');
const O=OrbitalModel,W=OGWide,PM=OGPurchaseMath,R=OGOriginRepeat,E=OGSupernovaProgression;
const empty=O.simulate({seconds:0}).points[0];
const frame=(energy,n,well=0,nodes=[])=>({...empty,energy,maxorb:n.length,nodes,previous:nodes,gravity:well,gravityPrice:1000*(nodes.includes(27)?7:10)**well,purchases:[...n,...Array(8-n.length).fill(0)],prices:O.base.map((p,i)=>p*O.growth[i]**(n[i]??0)),orbits:Array(8).fill(100),upgrades:Array(10).fill(0),pricePower:1});
const samples=[
 [[19,6,1],2,[2,2,1,0],22700],[[21,8,2],2,[2,1,0,0],39100],[[23,9,2],2,[0,0,0,1],6030],[[27,11,3,0],3,[1,0,1,1,0],594000],[[40,17,7,3,0],5,[0,0,0,0,1,0],1270000],[[48,20,9,4,1],6,[0,0,0,0,1,0],858e6],[[48,20,9,4,2],6,[0,0,0,0,0,1],92.3e6],[[48,21,10,5,2,0],7,[1,0,0,0,0,1,0],2.16e9],[[51,22,11,6,2,1],7,[5,3,2,1,1,0,1],4.76e10]];
for(const [n,well,b,left] of samples){
 const f=frame(0,n,well),prices=[...f.prices.slice(0,n.length),f.gravityPrice],r=[...O.growth.slice(0,n.length),10];
 f.energy=left+prices.reduce((a,p,i)=>a+p*(r[i]**b[i]-1)/(r[i]-1),0);
 const q=O.manualAction(f,'allOrbits');
 const counts=[...q.purchases.slice(0,n.length).map((v,i)=>v-n[i]),q.gravity-well];
 const spent=prices.reduce((v,p,i)=>v+p*(r[i]**counts[i]-1)/(r[i]-1),0);
 assert(Math.abs(q.energy+spent-f.energy)<1e-8*Math.max(1,f.energy));
 assert.deepEqual(q.upgrades,f.upgrades);
}
// Zero bought level rather than stock; unaffordable first doesn't block repeats.
let f=frame(125,[5,0]);let q=O.manualAction(f,'allOrbits');assert.equal(q.purchases[1],1);assert.equal(q.purchases[0],5);
f=frame(80,[5,0]);q=O.manualAction(f,'allOrbits');assert(q.purchases[0]>5);assert.equal(q.purchases[1],0);
// Auto group and manual both use the first-purchase stage. No orbit production in this tick.
const automation={linked:true,initial:{buy:true},groups:[true,true],orbits:Array(8).fill(true),well:false,upgrade:false,conjunction:false};
f=frame(125,[5,0]);f.orbits=Array(8).fill(0);f.orbitRates=Array(8).fill(0);
const auto=O.simulate({resume:f,seconds:.05,baseTimeFlow:1,timeFlow:1,automation,supernovaRecord:40,milestoneRecord:40,sampleEveryTick:true}).points.at(-1);
// Compare actual runtime unlocks and its produced wallet (not synthetic maxorb).
const expected=PM.nativeBuy({energy:auto.prePurchaseEnergy,streams:Array.from({length:auto.maxorb},(_,i)=>({id:i,baseLog:Math.log10(O.base[i]),ratioLog:Math.log10(O.growth[i]),owned:f.purchases[i]})),totalOwned:5});
assert.deepEqual(auto.purchases,f.purchases.map((v,i)=>v+expected.bought[i]));
// Free well requires remaining wallet threshold, no debit.
f=frame(8000,[20,20],0,[14,27]);q=O.manualAction(f,'allOrbits');assert.equal(q.gravity,2);assert.equal(q.energy,8000);
assert.equal(O.affordableWell(f).count,2);assert.equal(O.manualAction(f,'wellMax').energy,8000);
assert.equal(O.affordableWell({...f,energy:6999}).count,1);
for(const paid of [true,false])for(const ratio of [7,10])for(const E0 of [999,1000,6999,7000,7999,8000,10000,11000,1e20,1e80]){
 const ff=frame(E0,[20,20],0,[...(paid?[]:[14]),...(ratio===7?[27]:[])]);
 let left=E0>=1e20?10n**BigInt(Math.round(Math.log10(E0))):BigInt(E0),price=1000n,n=0;while(price<=left){left-=price;price*=BigInt(ratio);n++}
 assert.equal(O.affordableWell(ff).count,n,JSON.stringify({paid,ratio,E0}));
}
assert.deepEqual(R.buyCheapest(1000).purchases.map(x=>x.i),[0,0,1,0]);
assert.deepEqual(R.buyCheapest(400,[1,0],1).levels,[2,0]);
// Independent element reference: select cheapest affordable.
let cases=0;
for(const cores of [1,10,20,100,1000,1e6,1e15])for(const limit of [1,2,8,100]){
 const state={levels:{H:1,C:1,He:0,O:0},cores,completedChallenges:[0,1,2,3,4,5,6,7]},ref=structuredClone(state);
 for(let j=0;j<limit;j++){
  const candidates=Object.keys(E.costs).map((k,rank)=>({k,rank,level:ref.levels[k]||0,value:E.costs[k](ref.levels[k]||0)})).filter(x=>!E.elementLock(x.k,ref.levels,ref.completedChallenges)&&(E.maxLevel(x.k)===Infinity||W.cmp(x.level,E.maxLevel(x.k))<0)&&W.cmp(x.value,ref.cores)<=0);
  candidates.sort((a,b)=>W.cmp(a.value,b.value)||a.rank-b.rank);
  if(!candidates.length)break;assert(E.synthesize(ref,candidates[0].k));
 }
 E.buyElements(state,limit);assert.deepEqual(state,ref);cases++;
}
console.log('PASS 9 historical budget samples, source automatic/manual allocation, free/paid well, repeat, '+cases+' element cases');

let takeoverCases=0;
for(const record of [0,39,40,45,78])for(const nodes of [[],[8],[9],[10],[11],[8,10],[8,9,10,11]])for(const initial of [false,true])for(const game of [false,true]){
 const a={linked:true,initialFallback:true,initial:{buy:initial},groups:[game,game],orbits:Array(8).fill(true),well:game,upgrade:game};
 for(const [kind,i] of [['orbit',0],['orbit',4],['well',0],['upgrade',0]]){
  assert.equal(O.automationEnabled(a,kind,record,nodes,i),O.automationUnlocked(kind,record,nodes,i)?game:initial);takeoverCases++;
 }
}
console.log('PASS independent initial automation handover '+takeoverCases+' cases');
