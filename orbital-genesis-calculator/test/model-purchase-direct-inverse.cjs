'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/orbital.js');
const W=OGWide,P=OGPurchaseMath;
let seed=721;const u=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
let count=0;
for(let j=0;j<15000;j++){
 const B=1e4+u()*9e6,streams=Array.from({length:1+j%9},(_,i)=>({log:Math.max(1,B-u()*1e5),node:{factor:1.13+u()*10},paid:i!==8&&u()>.1})).map(x=>({...x,value:W.from(x.log)})).sort((a,b)=>a.log-b.log);
 for(const v of [B,B+(u()-.5)*3,B+(u()-.5)*3000]){
  const wallet=W.from(v),limit=Number.MAX_SAFE_INTEGER;
  assert.deepEqual(P.directPrefix(wallet,streams,limit),P.purchasePrefix(wallet,streams,limit));count++;
 }
}
// Reset seed prices, with ordinary growth reduction, and free well.
// Test the whole budget range, including exact and near-price thresholds.
for(const power of [.95,1,1.25,2]){
 const streams=OG_ORBITAL_DATA.base.map((v,i)=>({log:Math.log10(v)+Math.log10(OG_ORBITAL_DATA.growth[i]**power)*(i<4?10:1),node:{factor:OG_ORBITAL_DATA.growth[i]**power},paid:true}));
 streams.push({log:Math.log10(7000),node:{factor:7},paid:false});
 streams.sort((a,b)=>a.log-b.log);
 for(let j=0;j<1000;j++){
  const B=1e4+u()*9e6,wallet=W.from(B);
  assert.deepEqual(P.directPrefix(wallet,streams,Number.MAX_SAFE_INTEGER),P.purchasePrefix(wallet,streams,Number.MAX_SAFE_INTEGER));count++;
 }
}
console.log('PASS '+count+' direct geometric purchase comparisons');
