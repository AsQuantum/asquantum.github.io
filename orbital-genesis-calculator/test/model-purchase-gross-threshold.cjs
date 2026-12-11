'use strict';
const assert=require('node:assert/strict'),A=require('../scripts/models/distortion-analytic.js'),C=OGOrbitChainIntegral;
let seed=91827;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
function create(streams){return {wallet:0n,price:streams.map(x=>BigInt(x.first)),counts:streams.map(()=>0)}}
function settle(streams,s,income){
 s.wallet+=income;
 for(;;){
  let i=0;for(let j=1;j<s.price.length;j++)if(s.price[j]<s.price[i])i=j;
  if(s.price[i]>s.wallet)return;
  if(streams[i].paid!==false)s.wallet-=s.price[i];
  s.price[i]*=BigInt(streams[i].ratio);s.counts[i]++;
 }
}
let cases=0,thresholds=0,ambiguous=0;
for(let run=0;run<600;run++){
 const streams=Array.from({length:2+rand(7)},(_,i)=>({first:1+rand(70),ratio:2+rand(8),paid:i!==0||run%2===0}));
 const state=create(streams);let gross=0n;
 for(let tick=0;tick<30;tick++){
  const income=BigInt(rand(100000));gross+=income;settle(streams,state,income);
  const direct=create(streams);settle(streams,direct,gross);
  assert.deepEqual(state,direct);cases++;
 }
 // Exact real threshold for each next price, with stable stream index
 // ordering. Compare with the conservative numeric enclosure.
 for(let i=0;i<streams.length;i++)for(let k=0;k<8;k++){
  const p=BigInt(streams[i].first)*BigInt(streams[i].ratio)**BigInt(k);
  let threshold=p;
  for(let j=0;j<streams.length;j++){
   if(streams[j].paid===false)continue;
   let q=BigInt(streams[j].first);
   while(q<p||q===p&&j<i){threshold+=q;q*=BigInt(streams[j].ratio)}
  }
  const r=A.purchaseThreshold(streams,i,k),truth=Math.log10(Number(threshold));
  assert(r.lowerLog<=truth+1e-11&&r.upperLog>=truth-1e-11);
  if(Math.abs(r.lowerLog-r.upperLog)<1e-12)assert(Math.abs(r.lowerLog-truth)<1e-11);else ambiguous++;
  thresholds++;
 }
}
console.log(JSON.stringify({cases,thresholds,ambiguous,allPassed:true}));
