/* Exact frozen-coefficient production-chain kernels in base-10 log space.
 * Index 0 = energy; 1..8 = orbit stocks. k[i-1] maps stock i to i-1.
 * No purchases, resets, or nonlinear multiplier updates inside this interval.
 */
(function(){
'use strict';
const log=Math.log10,ln=Math.LN10;
const add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
function propagate(x,k,dt,{mode='continuous',steps=1}={}){
 if(x.length!==9||k.length!==8||!(dt>=0)||!Number.isFinite(dt)||!Number.isInteger(steps)||steps<1||!['continuous','tick'].includes(mode))throw new RangeError('invalid chain interval');
 if(dt===0)return x.slice();
 const ldt=log(dt),out=x.slice();
 for(let i=0;i<8;i++){
  let term=0;
  for(let j=i+1;j<=8;j++){
   const d=j-i;
   if(mode==='tick'&&d>steps)break;
   term+=k[j-1]+ldt-log(d);
   if(mode==='tick')term+=log(steps-d+1)-log(steps);
   out[i]=add(out[i],x[j]+term);
  }
 }
 return out;
}
// Variable-coefficient, synchronous tick kernel. Each entry is the log10
// of the actual transfer per unit stock during this tick (not a rate).
// Entries at -Infinity represent zero transfer. A tick cannot propagate
// along more than one edge. The resulting kernel includes all ordered paths.
function orderedKernel(transfers){
 const G=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>i===j?0:-Infinity));
 for(const k of transfers){
  if(k.length!==8||k.some(x=>!Number.isFinite(x)&&x!==-Infinity))throw new RangeError('invalid tick transfer');
  // Ascending rows ensure G[i+1] still refers to the start of this tick.
  for(let i=0;i<8;i++)for(let j=i+1;j<9;j++)G[i][j]=add(G[i][j],k[i]+G[i+1][j]);
 }
 return G;
}
function applyKernel(G,x){
 if(x.length!==9)throw new RangeError('invalid stock vector');
 return G.map((row,i)=>row.slice(i).reduce((v,g,j)=>add(v,g+x[i+j]),-Infinity));
}
const api=Object.freeze({propagate,orderedKernel,applyKernel,add});
globalThis.OGOrbitChainIntegral=api;
if(typeof module!=='undefined')module.exports=api;
})();
