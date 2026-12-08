'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/orbital.js');
const W=OGWide, fast=OrbitalModel.purchasePrefix;
function purchasePrefix(wallet,streams,limit){
 const B=W.log(wallet),ln=Math.LN10;
 if(!Number.isFinite(B)||!streams.length||limit<2)return null;
 const first=streams.map(q=>q.log),r=streams.map(q=>Math.log10(q.node.factor));
 let lo=Math.min(...first)-1,hi=Math.min(B,...first.map((v,i)=>v+limit*r[i])),best=null;
 const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
 for(let j=0;j<52;j++){
  const x=lo+(hi-lo)*.5,counts=first.map((v,i)=>Math.max(0,Math.floor((x-v)/r[i])+1)),n=counts.reduce((a,b)=>a+b,0);
  let cost=-Infinity;
  if(n<=limit)for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+Math.log10(-Math.expm1(-k*g*ln)/-Math.expm1(-g*ln)))}
  if(n<=limit&&plus(cost,x)<=B-1e-9){lo=x;best={counts,n,cost}}else hi=x;
 }
 return best?.n>=32?best:null;
}

let seed=123456789;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const cases=[];
for(let i=0;i<2400;i++){
 const B=[10,100,1000,1e4,1e6,1e9,1e11,1e13][i%8]*(.5+rand());
 const streams=Array.from({length:1+i%9},(_,j)=>({log:B*rand(),node:{factor:1.1+rand()*9},paid:j!==8&&rand()>.15}));
 cases.push([W.from(B),streams,i%3?Number.MAX_SAFE_INTEGER:2000]);
}
for(const args of cases)assert.deepEqual(fast(...args),purchasePrefix(...args));
const bench=fn=>{const t=performance.now();for(let k=0;k<3;k++)for(const args of cases)fn(...args);return performance.now()-t};
const slow=bench(purchasePrefix),quick=bench(fast);
console.log('PASS 2400 deterministic discrete prefix comparisons; original '+slow.toFixed(1)+' ms, optimized '+quick.toFixed(1)+' ms, '+(slow/quick).toFixed(2)+'x');
