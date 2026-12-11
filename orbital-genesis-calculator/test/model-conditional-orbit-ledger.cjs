'use strict';
const assert=require('node:assert/strict'),A=require('../scripts/models/distortion-analytic.js'),C=OGOrbitChainIntegral,M=OGMultiverseSelection;
const log=x=>x===0?-Infinity:Math.log10(x),val=x=>x===-Infinity?0:10**x;
const near=(a,b)=>assert(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),JSON.stringify({a,b}));
let cases=0;
for(let n=1;n<=24;n++)for(const variable of [false,true])for(const mode of [0,1,2]){
 const initial=[100000,2,3,4,5,6,7,8,9],t=Array.from({length:n},(_,k)=>Array.from({length:8},(_,i)=>((i+k*(variable?1:0))%5)/4));
 const orders=[],stock=initial.slice();
 let cost=0;
 for(let k=0;k<n;k++){
  const old=stock.slice();
  for(let i=0;i<8;i++)stock[i]+=old[i+1]*t[k][i];
  if((k+mode)%3===0){
   const counts=Array.from({length:8},(_,i)=>(i+k)%3),pulse=2,debit=17;
   for(let i=0;i<8;i++)stock[i+1]+=counts[i];
   stock[0]+=pulse-debit;cost+=debit;
   orders.push({tick:k+1,counts:counts.map(log),pulse:log(pulse),debit:log(debit)});
  }
 }
 const options={initial:initial.map(log),orders,...(variable?{transfers:t.map(a=>a.map(log))}:{transfer:t[0].map(log),ticks:n})};
 const r=A.projectKnownSchedule(options);
 r.stocks.forEach((x,i)=>near(val(x),stock[i]));near(val(r.debit),cost);cases++;
}
for(const r of [1.5,2.3,3.6,7,10,30])for(let n0=0;n0<10;n0++)for(let n1=n0;n1<n0+6;n1++){
 let cost=0;for(let i=n0;i<n1;i++)cost+=10*r**i;
 near(val(C.purchaseCostLog(10,r,n0,n1)),cost);cases++;
}
const z=M.empty();z[5]=4;const c=A.conditions(z,100);near(c.power,92);near(c.capFlowRatio,1);near(c.massGrowthRatio,.92);
const big=C.fixedLedger([0,0,...Array(7).fill(-Infinity)],[0,...Array(7).fill(-Infinity)],1000000000);
near(val(big.stocks[0]),1000000001);
const p=A.projectKnownSchedule({initial:[4,...Array(8).fill(-Infinity)],transfer:Array(8).fill(-Infinity),ticks:0,prices:[{base:100,ratio:2,start:0,end:2},{base:1000,ratio:7,start:0,end:2,paid:false}]});
near(val(p.debit),300);near(val(p.stocks[0]),9700);
console.log('PASS '+cases+' conditional chain and price cases, billion-tick fixed interval, free well');
