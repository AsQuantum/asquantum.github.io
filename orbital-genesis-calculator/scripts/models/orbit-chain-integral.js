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
// Evaluate a prescribed synchronous transfer schedule with purchases at
// the end of each tick. No endogenous purchase schedule is inferred here.
// Debit and pulse are in log10 units of their actual amounts.
// Signed energy accounting is kept as separate positive/negative totals;
// never propagate a negative debit through the inventory chain.
function subtractLog(a,b){
 if(b===-Infinity)return a;
 if(b>=a)return -Infinity;
 return a+Math.log(-Math.expm1((b-a)*ln))/ln;
}
function ledger(initial,transfers,orders=[]){
 if(initial.length!==9||orders.some(o=>!Number.isInteger(o.tick)||o.tick<1||o.tick>transfers.length||o.counts.length!==8))throw new RangeError('invalid ledger');
 const n=transfers.length,positive=applyKernel(orderedKernel(transfers),initial);
 let debit=-Infinity;
 // Suffix kernel shared by every purchase impulse at the same tick.
 // For a prescribed variable schedule, input size is O(n).
 const byTick=new Map();
 for(const o of orders){const list=byTick.get(o.tick)??[];list.push(o);byTick.set(o.tick,list);debit=add(debit,o.debit??-Infinity)}
 const G=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>i===j?0:-Infinity));
 for(let k=n;k>=1;k--){
  for(const o of byTick.get(k)??[]){const x=applyKernel(G,[o.pulse??-Infinity,...o.counts]);for(let i=0;i<9;i++)positive[i]=add(positive[i],x[i])}
  const tr=transfers[k-1];
  // Right multiply by the current tick matrix; descending columns
  // preserve the old G[i][j-1] during this multiplication.
  for(let i=0;i<8;i++)for(let j=8;j>i;j--)G[i][j]=add(G[i][j],G[i][j-1]+tr[j-1]);
 }
 return {stocks:[subtractLog(positive[0],debit),...positive.slice(1)],grossEnergy:positive[0],debit};
}
// Fixed per-tick coefficients: binomial finite sum, independent of the
// length of a purchase-free interval. Work depends on impulses, not ticks.
function fixedLedger(initial,transfer,ticks,orders=[]){
 if(!Number.isSafeInteger(ticks)||ticks<0||orders.some(o=>!Number.isInteger(o.tick)||o.tick<1||o.tick>ticks||o.counts.length!==8))throw new RangeError('invalid fixed ledger');
 const at=(x,t)=>t===0?x.slice():propagate(x,transfer,t,{mode:'tick',steps:t});
 const positive=at(initial,ticks);let debit=-Infinity;
 for(const o of orders){const x=at([o.pulse??-Infinity,...o.counts],ticks-o.tick);for(let i=0;i<9;i++)positive[i]=add(positive[i],x[i]);debit=add(debit,o.debit??-Infinity)}
 return {stocks:[subtractLog(positive[0],debit),...positive.slice(1)],grossEnergy:positive[0],debit};
}
// Total expenditure for a fixed geometric price stream, expressed in
// log10. n0 and n1 are purchased levels, not produced inventory.
function purchaseCostLog(base,ratio,n0,n1){
 if(![base,ratio].every(Number.isFinite)||base<=0||ratio<=1||![n0,n1].every(Number.isSafeInteger)||n0<0||n1<n0)throw new RangeError('invalid geometric expenditure');
 const k=n1-n0;if(!k)return -Infinity;
 const r=log(ratio);
 return log(base)+(n1-1)*r+Math.log(-Math.expm1(-k*r*ln)/-Math.expm1(-r*ln))/ln;
}
// After all first-priority purchases have been resolved, each geometric
// stream is a fixed sorted price sequence. The gross-energy threshold
// for one candidate is all earlier paid prices + this candidate's price.
// Return an enclosure on uncertain floating-point ties rather than
// assert a particular integer outcome. The threshold itself does not
// depend on the history of production or purchase ticks.
function purchaseThreshold(streams,index,k){
 if(!Number.isSafeInteger(k)||k<0||!streams[index]||streams.some(x=>!(x.first>0&&x.ratio>1&&Number.isFinite(x.first)&&Number.isFinite(x.ratio))))throw new RangeError('invalid stream');
 const target=streams[index],h=log(target.first)+k*log(target.ratio);
 const lo=[],hi=[];
 for(let i=0;i<streams.length;i++){
  const x=streams[i],a=log(x.first),r=log(x.ratio);
  if(i===index){lo.push(k);hi.push(k);continue}
  const raw=(h-a)/r,eps=32*Number.EPSILON*Math.max(1,Math.abs(h),Math.abs(a),Math.abs(raw*r))/r;
  // At a tie, the exact real count depends on stable rank. In numerical
  // arithmetic a near tie is not assumed to be exact.
  lo.push(Math.max(0,Math.ceil(raw-eps)));
  hi.push(Math.max(0,Math.floor(raw+eps)+1));
 }
 const sum=counts=>counts.reduce((v,n,i)=>streams[i].paid===false?v:add(v,purchaseCostLog(streams[i].first,streams[i].ratio,0,n)),h);
 return {priceLog:h,lowerLog:sum(lo),upperLog:sum(hi),earlierLower:lo,earlierUpper:hi,conditional:true};
}
const api=Object.freeze({propagate,orderedKernel,applyKernel,ledger,fixedLedger,purchaseCostLog,purchaseThreshold,subtractLog,add});
globalThis.OGOrbitChainIntegral=api;
if(typeof module!=='undefined')module.exports=api;
})();
