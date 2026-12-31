/* Shared purchase arithmetic. No game state, unlocks, or production mutation. */
globalThis.OGInstallPurchaseMath=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
function purchasePrefix(wallet,streams,limit){
 const B=W.log(wallet),ln=Math.LN10;
 if(!Number.isFinite(B)||!streams.length||limit<2)return null;
 const first=streams.map(q=>q.log),r=streams.map(q=>Math.log10(q.node.factor)),den=r.map(g=>-Math.expm1(-g*ln)),infiniteCost=den.map(d=>Math.log10(1/d));
 const len=first.length;
 const countAt=(x,out=new Array(len))=>{for(let i=0;i<len;i++)out[i]=Math.max(0,Math.floor((x-first[i])/r[i])+1);return out};
 const same=(a,b)=>{for(let i=0;i<len;i++)if(a[i]!==b[i])return false;return true};
 let lo=Math.min(...first)-1,hi=Math.min(B,...first.map((v,i)=>v+limit*r[i])),best=null;
 let upperCounts=countAt(hi),upperCost,upperN,upperRevision=0,checkedBest=null,checkedRevision=-1;
 const discreteGuard=B>=0&&B<1e7&&first.every(v=>Number.isFinite(v)&&v>=0)&&r.every(v=>Number.isFinite(v)&&v>0);
 let lastCounts=null,lastCost=-Infinity,lastN=0;const scratch=new Array(len);
 const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
 // A geometric upper bound narrows the feasible cutoff to a few decades,
 // rather than the entire wallet exponent. Verify the candidate using the
 // original discrete predicate before using it as the lower bracket.
 if(B<1e7&&B>=0&&hi-lo>8){
  const C=1+den.reduce((v,d,i)=>v+(streams[i].paid===false?0:1/d),0);
  const x=Math.min(hi,B-Math.log10(C)-1e-7);
  if(x>lo){
   const counts=countAt(x),n=counts.reduce((a,b)=>a+b,0);
   let cost=-Infinity;
   if(n<=limit){
    for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+(k*g*ln>=40?infiniteCost[i]:Math.log10(-Math.expm1(-k*g*ln)/den[i])))}
    if(plus(cost,x)<=B-1e-9){lo=x;best={counts,n,cost}}
   }
  }
 }
 for(let j=0;j<52;j++){
  const priorLo=lo,priorHi=hi,x=lo+(hi-lo)*.5,counts=countAt(x,scratch);
  let cost,n;
  // Identical discrete purchase counts have identical geometric cost.
  // Only the cutoff reserve changes; keep the original feasibility test.
  if(lastCounts&&same(counts,lastCounts)){cost=lastCost;n=lastN}else{
   n=0;for(let i=0;i<len;i++)n+=counts[i];cost=-Infinity;
   if(n<=limit)for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+(k*g*ln>=40?infiniteCost[i]:Math.log10(-Math.expm1(-k*g*ln)/den[i])))}
   if(lastCounts)for(let i=0;i<len;i++)lastCounts[i]=counts[i];else lastCounts=counts.slice();lastCost=cost;lastN=n;
  }
  if(n<=limit&&plus(cost,x)<=B-1e-9){lo=x;if(!best||!same(best.counts,counts))best={counts:counts.slice(),n,cost}}else{hi=x;if(!same(upperCounts,counts))upperRevision++;for(let i=0;i<len;i++)upperCounts[i]=counts[i];upperCost=cost;upperN=n}
  // Counts are componentwise monotone in the cutoff. Once both bounds
  // agree, every later feasible midpoint has the same discrete prefix,
  // including identical geometric costs; further bisection cannot change it.
  if(best&&same(best.counts,upperCounts))break;
  // If only one more discrete purchase fits between the two bounds,
  // test that prefix at a conservative lower bound on its first possible
  // cutoff. No need to resolve the continuous reserve threshold itself.
  // Limit the proof to nonnegative price logs below 1e7; 1e-7 is larger
  // than the roundoff in the count boundary and log-sum in this range.
  if(discreteGuard&&best&&upperCost!==undefined&&hi-lo<.1&&(checkedBest!==best||checkedRevision!==upperRevision)){
   checkedBest=best;checkedRevision=upperRevision;
   let next=-1,valid=true;
   for(let i=0;i<len;i++){
    const d=upperCounts[i]-best.counts[i];
    if(d===0)continue;
    if(d!==1||next!==-1){valid=false;break}
    next=i;
   }
   if(valid&&next!==-1&&Number.isSafeInteger(best.counts[next])){
    const edge=first[next]+best.counts[next]*r[next]-1e-7;
    if(upperN>limit||plus(upperCost,edge)>B+1e-7)break;
   }
  }
  // A rounded midpoint may equal one bracket endpoint. If neither
  // endpoint moved, all later deterministic iterations are identical.
  if(lo===priorLo&&hi===priorHi)break;
 }
 return best?.n>=32?best:null;
}


// Direct geometric inverse from the current budget. The conservative
// prefix bound eliminates the search from the reset seed to the frontier.
// Only a bounded number of discrete price edges remain. Ambiguous
// numeric boundaries use the unchanged purchasePrefix implementation.
const direct=(()=>{
const ln=Math.LN10,eps=1e-7;
const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
function constants(factor){
 const r=Math.log10(factor),den=-Math.expm1(-r*ln);return {r,den,tail:Math.log10(1/den)};
}
// Same guard as the prior direct-edge experiment. Cache only the constant
// geometric factors. Recompute the ordered floating-point sum at each edge.
function solve(B,streams,limit){
 if(!(B>=1e4&&B<1e7)||limit!==Number.MAX_SAFE_INTEGER||!streams.length)return undefined;
 const len=streams.length,c=new Array(len),terms=new Array(len),edges=new Array(len),params=new Array(len);
 let C=1,min=Infinity,n=0,cost=-Infinity;
 for(let i=0;i<len;i++){
  const q=streams[i],v=q.node.geometric??constants(q.node.factor);
  if(!Number.isFinite(q.log)||q.log<0||!(v.r>.05&&Number.isFinite(v.r)))return undefined;
  params[i]=v;min=Math.min(min,q.log);if(q.paid!==false)C+=1/v.den;
 }
 if(B-min<=8)return undefined;
 // Match original C=1+sum(...) grouping, not sum starting at one.
 let sum=0;for(let i=0;i<len;i++)if(streams[i].paid!==false)sum+=1/params[i].den;C=1+sum;
 const x=B-Math.log10(C)-eps;
 if(x<=min-1)return undefined;
 function term(i,k){
  const {r,den,tail}=params[i],a=streams[i].log;
  return k&&streams[i].paid!==false?a+(k-1)*r+(k*r*ln>=40?tail:Math.log10(-Math.expm1(-k*r*ln)/den)):-Infinity;
 }
 for(let i=0;i<len;i++){
  const a=streams[i].log,r=params[i].r,k=Math.max(0,Math.floor((x-a)/r)+1);
  if(!Number.isSafeInteger(k))return undefined;
  c[i]=k;n+=k;terms[i]=term(i,k);if(k&&streams[i].paid!==false)cost=plus(cost,terms[i]);edges[i]=a+k*r;
 }
 if(n<32||n>limit||plus(cost,x)>B-1e-9)return undefined;
 for(let j=0;j<64;j++){
  let edge=Infinity;for(let i=0;i<len;i++)edge=Math.min(edge,edges[i]);
  if(edge>B+eps)return {counts:c,n,cost};
  if(edge>B-eps)return undefined;
  let nextCost=-Infinity,nextN=n;
  for(let i=0;i<len;i++){
   const a=streams[i].log,r=params[i].r,k=c[i],l=Math.max(0,Math.floor((edge-eps-a)/r)+1),h=Math.max(0,Math.floor((edge+eps-a)/r)+1);
   if(l!==k||h!==k+(edges[i]===edge?1:0))return undefined;
   if(h!==k)nextN++;
   if(h&&streams[i].paid!==false)nextCost=plus(nextCost,h===k?terms[i]:term(i,h));
  }
  if(nextN<=n||nextN>limit)return undefined;
  if(plus(nextCost,edge+eps)<=B-1e-9-eps){
   for(let i=0;i<len;i++)if(edges[i]===edge){c[i]++;terms[i]=term(i,c[i]);edges[i]=streams[i].log+c[i]*params[i].r}
   n=nextN;cost=nextCost;continue;
  }
  if(plus(nextCost,edge-eps)>B-1e-9+eps)return {counts:c,n,cost};
  return undefined;
 }
 return undefined;
}

 return {solve};
})();
function directPrefix(wallet,streams,limit){
 if(W.high(wallet)||W.layered(wallet)||streams.some(q=>W.high(q.value)))return purchasePrefix(wallet,streams,limit);
 return direct.solve(W.log(wallet),streams,limit)??purchasePrefix(wallet,streams,limit);
}

// The high-precision backend already handles geometric stream batches.
// First ownership precedes repeat purchases. Within each priority class,
 // use the current price, then the existing stable rank. Callers supply
 // only unlocked, eligible candidates; zero purchase level is not stock.
function first(level){return level===0||level==='0'||level==null}
function prefer(a,b){return first(a.level)!==first(b.level)?first(a.level):W.cmp(a.value,b.value)<0||W.cmp(a.value,b.value)===0&&(a.rank??0)<(b.rank??0)}
// OGEngine SumGeoLog, AffordGeo, RingRoom, EqualizedCounts and BuyRingsAndGravity.
// A stream has base/rate logarithms and an owned count; id 8 is gravity.
const PURCHASE_CAP=9e15, EPS=1e-12;
function sumGeoLog(baseLog,ratioLog,owned,count){
 if(count<=0)return -Infinity;
 const first=baseLog+owned*ratioLog;
 if(count===1)return first;
 const y=count*ratioLog;
 return first+y+(y>=17?0:Math.log10(1-10**(-y)))-Math.log10(10**ratioLog-1);
}
function affordGeoLog(budget,stream,room=PURCHASE_CAP){
 if(budget===-Infinity||room<1)return 0;
 if(!Number.isFinite(budget))return room;
 const first=stream.baseLog+stream.owned*stream.ratioLog;
 const x=budget-first+Math.log10(10**stream.ratioLog-1);
 const value=x>17?x:Math.log10(1+10**x);
 return Math.max(0,Math.min(room,Math.max(1,Math.floor(value/stream.ratioLog))));
}
function equalizedCounts(budget,streams){
 if(!streams.length)return [];
 let lo=Math.min(...streams.map(x=>x.baseLog+x.owned*x.ratioLog)),hi=budget;
 if(lo>hi)return streams.map(()=>0);
 const at=(v,x)=>Math.max(0,Math.floor((v-x.baseLog)/x.ratioLog)-x.owned+1);
 if(!Number.isFinite(hi))return streams.map(()=>PURCHASE_CAP);
 for(let i=0;i<48;i++){
  if(i%4===0&&streams.every(x=>at(lo,x)===at(hi,x)))break;
  const mid=(lo+hi)/2,parts=streams.map(x=>sumGeoLog(x.baseLog,x.ratioLog,x.owned,at(mid,x))).filter(Number.isFinite);
  const m=Math.max(...parts),cost=parts.length?m+Math.log10(parts.reduce((v,x)=>v+10**(x-m),0)):-Infinity;
  if(cost<=budget)lo=mid;else hi=mid;
 }
 return streams.map(x=>at(lo,x));
}
function nativeBuy({energy,streams,upgrades=[],freeGravity=false,totalOwned=0}){
 let wallet=energy,log=W.log(wallet),total=Math.min(PURCHASE_CAP,Number(totalOwned)),changed=false,debited=false;
 const bought=Array(9).fill(0),upgradeIds=[];
 const debit=cost=>{if(cost-log>=-EPS){wallet=0;log=-Infinity;}else if(Number.isFinite(log)){log+=Math.log10(1-10**(cost-log));wallet=W.from(log);}else wallet=W.sub(wallet,W.from(cost));debited=true;};
 const room=x=>Math.max(0,Math.min(PURCHASE_CAP-x.owned,x.id===8?PURCHASE_CAP:PURCHASE_CAP-total));
 const list=streams.map(x=>({...x,owned:Math.min(PURCHASE_CAP,Number(x.owned))})).filter(x=>room(x)>=1);
 function buy(x,count,free=false){
  count=Math.min(room(x),count);if(count<1)return false;
  const cost=sumGeoLog(x.baseLog,x.ratioLog,x.owned,count);
  if(log<cost-EPS)return false;
  if(!free)debit(cost);
  x.owned+=count;bought[x.id]+=count;if(x.id!==8)total+=count;changed=true;return true;
 }
 // The game buys eligible upgrades first, cheapest-first, up to ten.
 for(const x of upgrades.slice().sort((a,b)=>a.costLog-b.costLog||a.id-b.id)){
  if(log<x.costLog-EPS)break;debit(x.costLog);upgradeIds.push(x.id);changed=true;
 }
 const grav=list.find(x=>x.id===8);
 if(freeGravity&&grav){const count=affordGeoLog(log,grav,room(grav));if(count>0)buy(grav,count,true);list.splice(list.indexOf(grav),1);}
 // First purchases are in reverse ring order, not ascending price order.
 for(let i=list.length-1;i>=0;i--){const x=list[i];if(x.id!==8&&x.owned===0)buy(x,1);}
 const eligible=list,counts=equalizedCounts(log,eligible);
 // Settle expensive next prices first. If a requested batch cannot be
 // afforded after a previous debit, shrink it like BuyRingsAndGravity.
 const order=eligible.map((x,i)=>({x,count:counts[i],price:x.baseLog+x.owned*x.ratioLog})).sort((a,b)=>b.price-a.price);
 for(const {x,count} of order){let k=Math.min(room(x),count);while(k>0){if(buy(x,k))break;k=k>8?Math.floor(k*.9):k-1;}}
 return {energy:debited?wallet:energy,bought,upgradeIds,changed};
}
function nativeSingle(energy,stream,room,free=false,requested=null){
 const budget=W.log(energy),first=stream.baseLog+stream.owned*stream.ratioLog;
 const count=Math.max(0,Math.min(room,requested??affordGeoLog(budget,stream,room)));
 const costLog=sumGeoLog(stream.baseLog,stream.ratioLog,stream.owned,count);
 if(count<1||budget<costLog-EPS)return {count:0,cost:W.from(first),next:W.from(first),energy};
 const cost=W.from(costLog),next=W.from(first+count*stream.ratioLog),balance=free?energy:costLog-budget>=-EPS?0:Number.isFinite(budget)?W.from(budget+Math.log10(1-10**(costLog-budget))):W.sub(energy,cost);
 return {count,cost,next,energy:balance};
}
globalThis.OGPurchaseMath=Object.freeze({first,prefer,purchasePrefix,directPrefix,precise:W.geometricPurchase,PURCHASE_CAP,sumGeoLog,affordGeoLog,equalizedCounts,nativeBuy,nativeSingle});
if(typeof module!=='undefined'&&module.exports)module.exports=OGPurchaseMath;
};
globalThis.OGInstallPurchaseMath();
