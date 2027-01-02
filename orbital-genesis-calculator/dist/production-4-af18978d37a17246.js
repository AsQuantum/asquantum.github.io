/* Common wide-exponent arithmetic, used by all progression layers. */
globalThis.OGInstallWide=function(){
'use strict';
// Fixed-size direct-mapped cache. The complete string is always compared;
 // collisions only cause reparsing, never a wrong logarithm.
 const cacheKeys=new Array(65536),cacheValues=new Float64Array(65536);
 function slot(x){const i=x.length;return ((x.charCodeAt(0)<<12)+(x.charCodeAt(4)<<8)+(x.charCodeAt(9)<<4)+Math.imul(x.charCodeAt(i-1)+x.charCodeAt(i-2)*11,257)+i)&65535}
 function parseWideLog(x){if(typeof x!=='string')return Math.log10(x);if(/^e/i.test(x)||/e[^e]*e/i.test(x))return layer(x).log10().toNumber();const i=x.indexOf('e');return i<0?Math.log10(Number(x)):Number(x.slice(i+1))+Math.log10(Number(x.slice(0,i)))}
 function wideLog(x){if(typeof x!=='string')return Math.log10(x);const k=slot(x);if(cacheKeys[k]===x)return cacheValues[k];const v=parseWideLog(x);cacheKeys[k]=x;cacheValues[k]=v;return v}
 // All high-exponent arithmetic uses the vendored decimal.js library.
 // Its direct value exponent is limited to 9e15, so store the logarithm
 // as a Decimal instead of constructing the enormous resource itself.
 const DecimalLib=globalThis.Decimal||(typeof require==='function'?require('../../vendor/decimal/decimal.js'):null);
 if(!DecimalLib)throw new Error('decimal.js is required');
 const Dec=DecimalLib.clone({precision:100,rounding:DecimalLib.ROUND_HALF_EVEN,toExpNeg:-100,toExpPos:100});
 const Layer=globalThis.OGLayeredDecimal||(typeof require==='function'?require('../../vendor/break-eternity/break_eternity.js'):null);
 if(!Layer)throw new Error('break_eternity.js is required');
 // Cache only the representation class, keyed by the entire string.
 // Ordinary exponent resources are read repeatedly inside one tick.
 const classKeys=new Array(65536),classValues=new Uint8Array(65536);
 function valueClass(v){
  if(typeof v!=='string')return 0;
  const k=slot(v);if(classKeys[k]===v)return classValues[k];
  const special=/^e/i.test(v)||/e[^e]*e/i.test(v),e=special?Infinity:wideLog(v);
  const c=special||e>=1e75?3:/^1e\d{13,}(?:\.\d+)?$/.test(v)||e>=1e16?1:0;
  classKeys[k]=v;classValues[k]=c;return c;
 }
 const layered=v=>(valueClass(v)&2)!==0;
 const layer=v=>new Layer(v);
 function packLayer(v){
  if(!v.isFinite())throw new RangeError('Nonfinite layered resource');
  if(v.layer===0)return v.toNumber();
  return v.toString();
 }
 const logValue=v=>layered(v)?(layer(v).eq(0)?-Infinity:packLayer(layer(v).log10())):wideLog(v);
 const fromLogValue=v=>typeof v==='number'?from(v):packLayer(Layer.pow(10,layer(v)));
 const finite=v=>layered(v)?layer(v).isFinite():Number.isFinite(wideLog(v))||v===0||v==='0';
 const div=(a,b)=>layered(a)||layered(b)||typeof a==='string'||typeof b==='string'?packLayer(layer(a).div(layer(b))):a/b;
 // Extreme purchase arithmetic: use the library's representable
 // log-price difference as count. At these magnitudes a unit price
 // edge is below precision; the indistinguishable cutoff is exhausted
 // for this wallet. Never manufacture exact integer digits.
 function layeredPurchase(wallet,streams){
  const B=layer(wallet),h=B.log10(),counts=[],next=[];
  let cost=new Layer(0);
  for(const q of streams){
   const price=layer(q.value),a=price.log10(),r=layer(q.ratioLog?.toString()??Math.log10(q.node.factor));
   if(r.lte(0))throw new RangeError('Invalid price growth');
   const n=h.gt(a)?h.sub(a).div(r).floor():new Layer(0);
   counts.push(packLayer(n));
   if(n.gt(0)){
    next.push(packLayer(Layer.max(Layer.pow(10,a.add(r.mul(n))),B)));
    if(q.paid!==false){
     const ratio=Layer.pow(10,r);
     cost=cost.add(price.mul(ratio.pow(n).sub(1)).div(ratio.sub(1)));
    }
   }else next.push(q.value);
  }
  // Quantized settlement: costs rounding to the wallet consume it.
  cost=Layer.min(cost,B);
  return {counts,next,cost:packLayer(cost),energy:packLayer(Layer.max(0,B.sub(cost))),approximate:true};
 }
 const HIGH=new Dec('1e12'),ZERO=new Dec(0),TEN=new Dec(10);
 const high=v=>valueClass(v)!==0;
 function exactLog(v){
  if(v===0||v==='0')return new Dec(-Infinity);
  if(typeof v==='string'&&v.includes('e')){
   const i=v.indexOf('e'),m=new Dec(v.slice(0,i)),e=new Dec(v.slice(i+1));
   return m.eq(1)?e:e.plus(m.log(10));
  }
  return new Dec(String(v)).log(10);
 }
 function fromExact(v){
  v=new Dec(v);
  if(v.eq(-Infinity))return 0;
  if(!v.isFinite())throw new RangeError('Nonfinite resource logarithm');
  if(v.lt(HIGH))return from(v.toNumber());if(v.gte('1e75'))return packLayer(Layer.pow(10,layer(v.toString())));
  return '1e'+v.toFixed();
 }
 function logAdd(x,y,subtract=false){
  x=new Dec(x);y=new Dec(y);
  if(y.eq(-Infinity))return x;
  if(x.eq(-Infinity))return subtract?x:y;
  if(subtract&&x.lte(y))return new Dec(-Infinity);
  const h=Dec.max(x,y),d=Dec.min(x,y).minus(h);
  if(d.lt(-110))return h;
  const z=TEN.pow(d);
  return h.plus((subtract?new Dec(1).minus(z):new Dec(1).plus(z)).log(10));
 }
 function int(v){return typeof v==='bigint'?v:BigInt(v)}
 function packInt(v){return v<=BigInt(Number.MAX_SAFE_INTEGER)&&v>=0n?Number(v):v.toString()}
 function intAdd(a,b){if(typeof a==='number'&&typeof b==='number'&&Number.isSafeInteger(a+b))return a+b;if(layered(a)||layered(b)||typeof a==='string'&&!/^\d+$/.test(a)||typeof b==='string'&&!/^\d+$/.test(b))return packLayer(layer(a).add(layer(b)));return packInt(int(a)+int(b))}
 function integerPow(a,b){
  if(layered(a)||layered(b)||typeof b==='string'&&!/^\d+$/.test(b))return packLayer(layer(a).pow(layer(b)));
  if(typeof b==='number'&&Number.isSafeInteger(b)&&!high(a)&&Math.abs(wideLog(a)*b)<1e16)return W.pow(a,b);
  if(b===0||b==='0'||b===0n)return 1;
  return fromExact(exactLog(a).times(String(b)));
 }
 function integerString(v){return typeof v==='string'&&/^\d+$/.test(v)}
 function tierCount(v){if(layered(v)||typeof v==='string'&&!/^\d+$/.test(v))return packLayer(layer(v).div(10).floor());return typeof v==='number'?Math.floor(v/10):packInt(int(v)/10n)}
 const stableLog=e=>e>=512&&e<=1e15;
 // In the proven round-trip range the formatted string encodes exactly the
 // input binary64 exponent. Seed the cache without parsing it again.
 // Numeric-to-string memo uses the binary64 bit pattern for indexing, and
 // exact exponent equality for hits. It never changes the formatted value.
 const fromKeys=new Float64Array(65536),fromValues=new Array(65536),scratch=new Float64Array(1),bits=new Uint32Array(scratch.buffer);
 function from(e){
  if(typeof e!=='number')return fromLogValue(e);if(e===-Infinity)return 0;if(e>=1e75&&Number.isFinite(e))return packLayer(Layer.pow(10,e));if(e<300)return 10**e;if(e>=1e16&&Number.isFinite(e))return fromExact(new Dec(e.toString()));
  scratch[0]=e;const i=(Math.imul(bits[0]^(bits[0]>>>16),65599)^bits[1])&65535;
  const cached=fromValues[i];if(cached!==undefined&&fromKeys[i]===e)return cached;
  const k=Math.floor(e),v=(10**(e-k)).toPrecision(15)+'e'+k;
  fromKeys[i]=e;fromValues[i]=v;
  if(stableLog(e)){const j=slot(v);cacheKeys[j]=v;cacheValues[j]=e}
  return v
 }
// Unlimited price streams at high exponents. Decimal.js handles
// logarithmic prices and geometric costs; BigInt handles count indices.
// This algorithm preserves a feasible sorted prefix, then resolves the
// remaining few discrete edges using actual post-debit affordability.
function geometricPurchase(wallet,streams){
 if(layered(wallet)||streams.some(q=>layered(q.value)))return layeredPurchase(wallet,streams);
 const D=W.Dec,B=W.exactLog(wallet),one=new D(1),ten=new D(10);
 if(!B.isFinite()||!streams.length)return null;
 // Exact integer purchase boundaries require enough significant digits
 // to resolve a single geometric price increment. Reject unsupported
 // precision instead of inventing exact BigInt counts from rounded data.
 if(B.abs().e>=D.precision-20)return layeredPurchase(wallet,streams);

 const a=streams.map(q=>W.exactLog(q.value)),r=streams.map(q=>q.ratioLog??new D(q.node.factor).log(10));
 if(r.some(x=>!x.isFinite()||x.lte(0)))throw new RangeError('Invalid price growth');
 const den=r.map(x=>one.minus(ten.pow(x.neg()))),tails=den.map(d=>one.div(d).log(10));
 const counts=x=>a.map((v,i)=>x.lt(v)?0n:BigInt(x.minus(v).div(r[i]).floor().toFixed())+1n);
 const costOf=(i,n)=>{
  if(n===0n||streams[i].paid===false)return new D(-Infinity);
  const k=new D(n.toString()),tail=k.times(r[i]).gt(110)?tails[i]:one.minus(ten.pow(k.times(r[i]).neg())).div(den[i]).log(10);
  return a[i].plus(r[i].times(k.minus(1))).plus(tail);
 };
 const costOfAll=c=>c.reduce((v,n,i)=>W.logAdd(v,costOf(i,n)),new D(-Infinity));
 // Bound the reserve by all geometric stream tails, including free
 // streams. The interval width is independent of the wallet exponent.
 const reserve=den.reduce((v,d)=>v.plus(one.div(d)),one).log(10).plus('0.00000000000000000001');
 const lo=B.minus(reserve),c=counts(lo);let cost=costOfAll(c);
 if(W.logAdd(cost,lo).gt(B))throw new Error('Geometric reserve infeasible');
 // The reserve interval contains only a small number of discrete
 // prices for the game's ratios. Resolve them directly, not by bisection.
 let balance=W.logAdd(B,cost,true);
 const edges=c.map((n,i)=>a[i].plus(r[i].times(n.toString())));
 // Reserve leaves at most a constant number of boundary candidates
 // for the game's geometric ratios. No cap on total purchased count.
 for(let guard=0;;guard++){
  let i=0;for(let j=1;j<edges.length;j++)if(edges[j].lt(edges[i])||edges[j].eq(edges[i])&&(streams[j].rank??j)<(streams[i].rank??i))i=j;
  if(edges[i].gt(balance))break;
  if(guard>=10000)throw new Error('High purchase tail failed to converge');
  if(streams[i].paid!==false){balance=W.logAdd(balance,edges[i],true);cost=W.logAdd(cost,edges[i])}
  c[i]++;edges[i]=a[i].plus(r[i].times(c[i].toString()));
 }
 return {counts:c.map(W.packInt),cost:W.fromExact(cost),energy:W.fromExact(balance),next:edges.map(W.fromExact)};
}
// NumberFormat construction is comparatively expensive on the live
 // display path; reuse the locale formatter, never cache a model value.
 const displayFormats=new Map();
 function formatOrdinary(v,locale){
  let f=displayFormats.get(locale);
  if(!f){if(displayFormats.size>=16)displayFormats.clear();f=new Intl.NumberFormat(locale,{maximumFractionDigits:2});displayFormats.set(locale,f)}
  return f.format(v);
 }
const W={
 log:wideLog,parseLog:parseWideLog,layered,layer,packLayer,logValue,fromLogValue,finite,div,Layer,exactLog,fromExact,logAdd,Dec,high,int,packInt,intAdd,integerPow,tierCount,geometricPurchase,
 // Display only: compact the exponent itself at 10^7. Never feed this
 // abbreviated notation into resource storage, comparisons or simulation.
 formatLog:(e,places=2)=>{
  if(e===-Infinity)return '0';if(!Number.isFinite(e))return '—';
  let n=Math.floor(e),m=Number((10**(e-n)).toFixed(places));
  if(m>=10){m=1;n++}
  return n>=1e7?'1e'+e.toExponential(places).replace('e+','e'):m.toFixed(places)+'e'+n;
 },
 // Presentation of game UI values only (live outputs, prices and previews). Never use in symbolic equations or model inputs.
 formatSimulationValue:(v,locale='en',threshold=1e4)=>{
  if(v==null||v==='')return '—';
  if(typeof v==='string'){
   if(layered(v)||/^\d{309,}$/.test(v))return layer(v).toString();
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)?$/i.test(v))return '—';
   const m=Number(v.split(/e/i)[0]),e=Number(v.includes('e')?v.slice(v.indexOf('e')+1):0);
   if(m===0)return '0';const lg=Math.log10(Math.abs(m))+e;
   if(lg>=Math.log10(threshold)||lg<=-3)return (m<0?'−':'')+W.formatLog(lg);
   v=Number(v);
  }
  if(!Number.isFinite(v))return '—';if(v===0)return '0';
  const a=Math.abs(v);if(a>=threshold||a<.001)return (v<0?'−':'')+W.formatLog(Math.log10(a));
  return formatOrdinary(v,locale);
 },
 from,
 cmp:(a,b)=>a===b?0:typeof a==='number'&&typeof b==='number'?Math.sign(a-b):a===Infinity||b===-Infinity?1:b===Infinity||a===-Infinity?-1:layered(a)||layered(b)?layer(a).cmp(layer(b)):integerString(a)&&integerString(b)?(int(a)<int(b)?-1:1):high(a)||high(b)?exactLog(a).cmp(exactLog(b)):Math.sign(W.log(a)-W.log(b)),
 add:(a,b)=>{if(a===0)return b;if(b===0)return a;if(typeof a==='number'&&typeof b==='number'&&a+b<1e300)return a+b;if(layered(a)||layered(b))return packLayer(layer(a).add(layer(b)));if((integerString(a)||integerString(b))&&(integerString(a)||Number.isSafeInteger(a))&&(integerString(b)||Number.isSafeInteger(b)))return intAdd(a,b);if(high(a)||high(b))return fromExact(logAdd(exactLog(a),exactLog(b)));const x=W.log(a),y=W.log(b);return W.from(Math.max(x,y)+Math.log10(1+10**(-Math.abs(x-y))))},
 sub:(a,b)=>{if(typeof a==='number'&&typeof b==='number')return a>b?a-b:0;if(layered(a)||layered(b))return packLayer(Layer.max(0,layer(a).sub(layer(b))));if(a===b)return 0;if(high(a)||high(b))return fromExact(logAdd(exactLog(a),exactLog(b),true));const x=W.log(a),y=W.log(b);return x<=y?0:W.from(x+Math.log10(1-10**(y-x)))},
 // For e >= 512 the binary64 spacing is >= 2^-43. Converting
 // 10^(e-floor(e)) to 15 significant digits and back to log10
 // introduces < 1e-14 error, far below half an ulp. Thus log(from(e))
 // is exactly e in this range; defer intermediate string formatting.
 mul:(...a)=>{
  let x=1,wide=null;
  for(const y of a){
   if(y===0||wide===null&&x===0){x=0;wide=null;continue}
   if(wide===null&&typeof x==='number'&&typeof y==='number'&&x*y<1e300){x*=y;continue}
   if(layered(x)||layered(y)){x=packLayer(layer(wide===null?x:W.from(wide)).mul(layer(y)));wide=null;continue}
   if(high(x)||high(y)){x=fromExact((wide===null?exactLog(x):new Dec(wide)).plus(exactLog(y)));wide=null;continue}
   const e=(wide===null?W.log(x):wide)+W.log(y);
   if(stableLog(e))wide=e;else{x=W.from(e);wide=null}
  }
  return wide===null?x:W.from(wide);
 },
 pow:(a,b)=>b===0?1:a===0?0:layered(a)||layered(b)||typeof b==='string'?packLayer(layer(a).pow(layer(b))):high(a)?fromExact(exactLog(a).times(String(b))):typeof a==='number'&&a**b<1e300?a**b:W.from(W.log(a)*b),
 floor:a=>layered(a)?packLayer(layer(a).floor()):typeof a==='number'?Math.floor(a):a,
 max:(a,b)=>W.cmp(a,b)>=0?a:b
};
globalThis.OGWide=W;
if(typeof module!=='undefined'&&module.exports)module.exports=W;
};
globalThis.OGInstallWide();

;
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

;
/* Root all-orbit production rule. Pure functions, shared by simulation and
 * analytical tools. Permanent late-era sources are supplied by game data.
 * No DOM, save state or implicit achievement selection in the engine. */
globalThis.OGInstallOrbitProduction=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
const permanentKeys=Object.freeze(['tree','relic','set','probe','G','catalog','objects','law']);
const sumLogs=values=>values.reduce((a,b)=>a+b,0);
const product=values=>W.mul(...values);
const achievementKinds=Object.freeze(['allOrbit','alignment','click','dust','novaCore','revolution']);
const achievementField=k=>k==='allOrbit'?'multiplier':k;
function achievements(input={}){
 const count=input.count??0,multiplier=input.multiplier??1;
 if(!Number.isSafeInteger(count)||count<0||!W.finite(multiplier)||W.cmp(multiplier,1)<0)throw new RangeError('Invalid achievement snapshot');
 const out={count,multiplier};
 for(const kind of achievementKinds.slice(1)){
  const v=input[kind]??1;
  if(!W.finite(v)||W.cmp(v,1)<0)throw new RangeError('Invalid achievement multiplier: '+kind);
  if(W.cmp(v,1)!==0)out[kind]=v;
 }
 return Object.freeze(out);
}
function achievementFactor(snapshot,kind){
 if(!achievementKinds.includes(kind))throw new RangeError('Unknown achievement effect: '+kind);
 return snapshot?.[achievementField(kind)]??1;
}
// Stable source IDs identify effects, not calls. Compose once from the
// selected configuration, rather than mutate global multipliers.
function multiplySources(sources){
 const seen=new Set(),values=[];
 for(const [id,value] of sources){
  if(typeof id!=='string'||!id||seen.has(id))throw new RangeError('Duplicate or invalid multiplier source: '+id);
  if(!W.finite(value)||W.cmp(value,0)<=0)throw new RangeError('Invalid multiplier source: '+id);
  seen.add(id);values.push(value);
 }
 return values.length?product(values):1;
}
function fromAchievementSources({count=0,sources=[]}={}){
 const groups=Object.fromEntries(achievementKinds.map(k=>[k,[]])),seen=new Set();
 // Two-item legacy rows mean allOrbit; three-item rows mirror DB kinds.
 for(const row of sources){
  const [id,kind,value]=row.length===2?[row[0],'allOrbit',row[1]]:row;
  if(typeof id!=='string'||!id||seen.has(id)||!achievementKinds.includes(kind))throw new RangeError('Duplicate or invalid achievement source: '+id);
  seen.add(id);groups[kind].push([id,value]);
 }
 return achievements({count,...Object.fromEntries(achievementKinds.map(k=>[achievementField(k),multiplySources(groups[k])]))});
}
function normalizeAchievement(input={}){
 if(input.sources!==undefined){
  if(achievementKinds.some(k=>input[achievementField(k)]!==undefined))throw new TypeError('Use either achievement sources or precomputed multipliers');
  return fromAchievementSources(input);
 }
 return achievements(input);
}
function fromOptions(o={}){
 return normalizeAchievement(o.achievementEffects??{count:o.achievements??0,multiplier:o.achievementMultiplier??1});
}
// Resolve lower-layer modifier inputs once, without mutating the caller's
// config or reapplying its achievement snapshot on a reset.
function lowerModifiers(options={},snapshot=fromOptions(options)){
 const af=k=>achievementFactor(snapshot,k),speed=af('revolution'),extra=options.extraSpeedFactors??[];
 return {conjunctionMultiplier:W.mul(options.conjunctionMultiplier??1,af('alignment')),clickMultiplier:W.mul(options.clickMultiplier??1,af('click')),dustMultiplier:W.mul(options.dustMultiplier??1,af('dust')),extraSpeedFactors:speed===1?extra:[...extra,['achievement',speed]]};
}
function novaMultiplier(snapshot,...sources){return W.mul(...sources,achievementFactor(snapshot,'novaCore'))}
function starFactors({firstStar=false,starScale=false,starCount=0,constellation=false}={}){
 return [firstStar?1.5:1,starScale?1+starCount/25:1,constellation?1.5:1];
}
function starContext(nodes=[]){
 const set=new Set(nodes);return {firstStar:set.has(0),starScale:set.has(21),starCount:set.size,constellation:[15,16,17,18,19,20,21].every(i=>set.has(i))};
}
function origin(total=0){return W.pow(W.add(1,total),2)}
function originLog(total=0){return typeof total==='number'?2*Math.log10(1+total):W.log(origin(total))}
function repeatLog(level=0){return typeof level==='number'?2*level:W.log(repeat(level))}
function repeat(level=0){return W.integerPow(100,level)}
function late({permanentLog=0,totalOrigin=0,repeatLevel=0}={}){
 // Preserve the historical grouping for ordinary snapshots. The wide
 // path never projects a layered resource or a repeat level to Number.
 if(typeof totalOrigin==='number'&&typeof repeatLevel==='number'&&Number.isSafeInteger(repeatLevel))
  return W.from(permanentLog+originLog(totalOrigin)+repeatLog(repeatLevel));
 if(W.layered(totalOrigin)||typeof repeatLevel==='string'&&!/^\d+$/.test(repeatLevel))
  return W.mul(W.from(permanentLog),origin(totalOrigin),repeat(repeatLevel));
 return W.fromExact(new W.Dec(permanentLog).plus(W.exactLog(W.add(1,totalOrigin)).times(2)).plus(new W.Dec(repeatLevel).times(2)));
}
function evaluate({stars={},nodes,achievement=1,achievementEffects,lateContext,lateMultiplier=1}={}){
 const a=achievementEffects?normalizeAchievement(achievementEffects).multiplier:achievement, sf=starFactors(nodes===undefined?stars:starContext(nodes));
 const sources=[["achievement",a],["star:0",sf[0]],["star:21",sf[1]],["constellation:2",sf[2]]],early=product(sources.map(([,v])=>v)),later=lateContext?late(lateContext):lateMultiplier;
 return {value:W.mul(early,later),early,late:later,achievement:a,starFactors:sf,star:W.mul(sf[0],sf[1]),constellation:sf[2],sources:[...sources,["late",later]]};
}
// Same permanent profile for actual and reduced engines. Crown remains
// an explicit assumption, not implicitly granted in normal-universe runs.
function profileSources(L=12){
 const R=globalThis.OGRelicEffects,U=globalThis.OGUniverseConstants,D=globalThis.OGLateEraData,log=Math.log10;
 return {tree:28,relic:R.logMultiplier('allOrbit',L),set:R.setLogMultiplier('allOrbit'),probe:D.probeEffects.filter(x=>x==='orbit').length,G:log(U.effect(0,true,true).main),catalog:3,objects:sumLogs([3,10,100].map(log)),law:10};
}
function permanentLog(s){return sumLogs(permanentKeys.map(k=>s[k]))}
function analyticalSources({L=12,C=0,pulse=0,achievement=1,achievementEffects,crown=false,allExtraLog=0}={}){
 const p=profileSources(L),a=achievementEffects?normalizeAchievement(achievementEffects).multiplier:achievement,log=Math.log10;
 return {stars:sumLogs(starFactors(starContext(Array.from({length:37},(_,i)=>i))).map(log)),achievement:W.log(a),tree:p.tree,pulse:repeatLog(pulse),genesis:originLog(C),relic:p.relic,set:p.set,probe:p.probe,G:p.G,catalog:p.catalog,objects:p.objects,law:p.law,crown:crown?10:0,other:allExtraLog};
}
function analytical(options){const sources=analyticalSources(options);return {sources,log:sumLogs(Object.values(sources))}}
function fromFrame(frame){
 if(!frame)return null;
 if(frame.orbitProductionContext)return evaluate({nodes:frame.challenge===7?[]:frame.nodes??[],...frame.orbitProductionContext});
 // Old saved snapshots predate the root API; do not invent missing
 // achievement or late-universe sources from the displayed total.
 return frame.allOrbitProduction===undefined?null:{value:frame.allOrbitProduction};
}
globalThis.OGOrbitProduction=Object.freeze({achievementKinds,achievementFactor,lowerModifiers,novaMultiplier,achievements,fromAchievementSources,multiplySources,normalizeAchievement,fromOptions,starFactors,starContext,origin,originLog,repeat,repeatLog,late,evaluate,fromFrame,profileSources,permanentLog,analyticalSources,analytical,permanentKeys});
if(typeof module!=='undefined'&&module.exports)module.exports=OGOrbitProduction;
};
globalThis.OGInstallOrbitProduction();

;
/* Fixed achievement catalogue configuration; no UI or simulation dependencies. */
(function(){
'use strict';
if(typeof require==='function'){if(!globalThis.OGAchievementData)require('../features/achievement-data.js');if(!globalThis.OGOrbitProduction)require('./orbit-production.js')}
const D=OGAchievementData,OP=OGOrbitProduction;
const keys=Object.freeze({allOrbit:'ACH_ALL_ORBIT',alignment:'ACH_ALIGNMENT',click:'ACH_CLICK',dust:'ACH_DUST',novaCore:'ACH_NOVA_CORE',revolution:'ACH_REVOLUTION',count:'SN_TERM_ACH'});
const records=Object.freeze(D.items.slice());
const byKind=Object.freeze(Object.fromEntries(OP.achievementKinds.map(k=>[k,Object.freeze(records.filter(a=>a.reward?.kind===k))])));
const sources=Object.freeze(OP.achievementKinds.flatMap(k=>byKind[k].map(a=>Object.freeze([a.id,k,a.reward.value]))));
const snapshot=OP.fromAchievementSources({count:records.length,sources});
const value=k=>k==='count'?snapshot.count:OP.achievementFactor(snapshot,k);
globalThis.OGAchievementEffects=Object.freeze({keys,records,byKind,sources,snapshot,value});
if(typeof module!=='undefined'&&module.exports)module.exports=OGAchievementEffects;
})();

;
/* Source rules: OGEngine.SoftBaseLog, NovaKnee, CollapseKnee,
 * function_45, PrestigeCondition, functions 103/110/111/119/401.
 * Pure functions; all rewards and amounts here are log10, unless named otherwise.
 */
globalThis.OGInstallSourcePrestige=function(){
const root=globalThis;
'use strict';
const HORIZON_LOG=308.25471555991675,ZERO=-1e300;
const effectiveLog=(peakLog,horizon=HORIZON_LOG,dilation=0)=>peakLog>horizon?(dilation===0?horizon:horizon+(peakLog-horizon)*dilation):peakLog;
const novaKnee=({req=40,start=10,perAnomaly=32,completed=0,ceiling=50,soft=true})=>soft?Math.max(req+start,Math.min(ceiling,req+start+perAnomaly*completed)):1e300;
function collapseKnee({req=12,start=6,step=1.5,multiplier=1.8,lifeCollapses=0,lifeBestCollapseLog=0,novaSoftLog=306,soft=true}={}){
 return soft?Math.max(req+start,Math.min(req+start+step*lifeCollapses,multiplier*lifeBestCollapseLog,novaSoftLog)):1e300;
}
function softBaseLog({peakLog,req,exponent,knee,width,power=1,soft=true}){
 const linear=(peakLog-req)*exponent,over=peakLog-knee;
 return !soft||!(over>0)?linear:(knee-req)*exponent+power*Math.log10(1+over/width);
}
function floorLog(log){
 if(log<-1)return ZERO;
 if(log>=17)return log;
 const n=Math.floor(10**log);return n>0?Math.log10(n):ZERO;
}
function ordinaryGainLog({peakLog,req,exponent,knee,width,power=1,multiplierLog=0,horizon=HORIZON_LOG,dilation=0,soft=true}){
 if(peakLog<req-1e-12)return ZERO;
 return floorLog(softBaseLog({peakLog:effectiveLog(peakLog,horizon,dilation),req,exponent,knee,width,power,soft})+multiplierLog);
}
function singularityGainLog({peakLog,horizon=HORIZON_LOG,runHorizon=false,base=3,exponent=3,multiplierLog=0}){
 if(!runHorizon&&peakLog<horizon-1e-12)return ZERO;
 return Math.max(0,floorLog(Math.log10(base)+exponent*Math.log10(Math.max(peakLog,horizon)/horizon)+multiplierLog));
}
function genesisGainLog({peakLog,genesisPeakLog=ZERO,req=1000,rung=0,exponent=0,perRung=.4,multiplierLog=0}){
 const peak=Math.max(peakLog,genesisPeakLog);
 if(peak<req-1e-12)return ZERO;
 return Math.max(0,floorLog(exponent*Math.log10(peak/req)+Math.log10(1+perRung*rung)+multiplierLog));
}
const hintSeconds=lifeGeneses=>lifeGeneses>=50?2:45;
function collapseRecommended({canCollapse,canNova,lifeCollapses,age,gainLog,layerTotalLog,logEff,knee}){
 return !!canCollapse&&!canNova&&(lifeCollapses===0||(age>=10&&gainLog>=layerTotalLog+Math.log10(.5)-1e-12)||age>=300||logEff>=knee);
}
function singularityRecommended({canSingularity,breached,lifeSingularities,lifeGeneses,age,gainLog,layerTotalLog}){
 return !!canSingularity&&(!breached||lifeSingularities===0||gainLog>=layerTotalLog+Math.log10(.3)-1e-12||age>=hintSeconds(lifeGeneses));
}
function prestigeCondition(ctx){
 const {kind,age,mode=0,gainLog,amountLog=0,time=1,gate=true,logEff,knee,novaKneeLog,horizon=HORIZON_LOG,recordHold=3,novaCycleOpen=false,novaWaitCode,novaHeld=false,singularityAge=0,canNova=false,singularityCount=0,breached=false,recommended=false}=ctx;
 if(kind==='nova'&&novaCycleOpen&&logEff>=Math.min(novaKneeLog,horizon-recordHold))return novaWaitCode===0||(novaWaitCode===8&&singularityAge<=5);
 if(age<1||(kind==='collapse'&&canNova)||(kind==='nova'&&novaHeld))return false;
 if(kind==='singularity'&&singularityCount===0)return true;
 if(mode===3){if(gate&&kind!=='singularity')return logEff>=knee||age>=300;return kind==='singularity'&&breached&&singularityCount>0?recommended:true}
 if(mode===2)return age>=Math.max(1,time);
 if(mode===1){const amountReady=gainLog>=Math.max(0,amountLog)-1e-12;return amountReady&&(kind!=='nova'||!gate||logEff>=novaKneeLog||age>=300)}
 return recommended;
}
function genesisWanted({canGenesis,age,minDelay,climbLeft=0,primReserved=false,relicFullEnabled=false,relicsFull=false,mode=0,gainLog,amountLog=0,oaMinLoop=0,time=0,recommended=false}){
 if(!canGenesis||age<minDelay||climbLeft>0||primReserved)return false;
 return relicFullEnabled&&relicsFull|| (mode===1?gainLog>=Math.max(0,amountLog)-1e-12:mode===2?age>=Math.max(oaMinLoop,time):mode===3?true:recommended);
}
function selectReset({genesis=false,singularity=false,nova=false,collapse=false,anomalyActive=false}){if(anomalyActive)return null;return genesis?'genesis':singularity?'singularity':nova?'nova':collapse?'collapse':null}
const api=Object.freeze({HORIZON_LOG,ZERO,effectiveLog,novaKnee,collapseKnee,softBaseLog,floorLog,ordinaryGainLog,singularityGainLog,genesisGainLog,hintSeconds,collapseRecommended,singularityRecommended,prestigeCondition,genesisWanted,selectReset});
root.OGSourcePrestige=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
};
globalThis.OGInstallSourcePrestige();

;
/* Observation and transient time slots: OGEngine TxSlotEvent, TxNextStartFn, Cx2RateFn; source data og_data.json. */
(function(){
'use strict';
const data={"transients":{"slotMin":30,"chance":0.3333333333333333,"windowSec":180,"boostMin":3,"boostMax":6,"boostSec":600,"burstFind":0.25,"quickSec":10,"fadeSec":20,"salt":7919,"scanSlots":48,"types":[29,25,30,24,26,27,28,31]},"season":{"on":true,"enabled":true,"tzMin":540,"fromM":10,"fromD":26,"fromH":0,"toM":11,"toD":3,"share":0.5},"codex":{"rollSec":10,"rate":[0.08,0.02,0.003,0.0007],"stageLog":[0,20,45,0,500],"first":34,"v2On":true,"v2Rate":[0.0045,0.0032,0.00022,0.00012],"v2Need":24,"v2Aim":3,"v2First":48},"types":["LATE_OBJECT_3_5","LATE_OBJECT_3_1","LATE_OBJECT_3_6","LATE_OBJECT_3_0","LATE_OBJECT_3_2","LATE_OBJECT_3_3","LATE_OBJECT_3_4","LATE_OBJECT_3_7"]};
const c=data.transients,b=data.codex,season=data.season,slotMs=c.slotMin*60000;
function seasonYear(ms){
 if(!season.on||!season.enabled)return 0;
 const d=new Date(ms+season.tzMin*60000),md=(d.getUTCMonth()+1)*100+d.getUTCDate(),a=season.fromM*100+season.fromD,z=season.toM*100+season.toD,early=md===a&&d.getUTCHours()<season.fromH;
 if(a<=z)return md>=a&&md<=z&&!early?d.getUTCFullYear():0;
 return md>=a&&!early?d.getUTCFullYear():md<=z?d.getUTCFullYear()-1:0;
}
function transientAtSlot(slot){
 const h=(slot+c.salt)*.6180339887498949;
 let seed=(Math.floor((h-Math.floor(h))*2147483646)+1)|0,u=[];
 for(let i=0;i<7;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;if(i>=2)u.push((seed>>>0)%1000000/1000000);}
 if(u[0]>=c.chance||!c.types.length)return null;
 const start=slot*slotMs+Math.floor(u[1]*Math.max(0,c.slotMin*60-c.windowSec))*1000;
 let type=Math.min(c.types.length-1,Math.floor(u[2]*c.types.length));
 if(u[4]<season.share&&seasonYear(start)>0)type=8;
 const boost=Math.floor((c.boostMin+(c.boostMax-c.boostMin)*u[3])*10+.5)/10;
 return {slot,start,end:start+c.windowSec*1000,type,nameKey:type===8?'SOURCE_TRANSIENT_SEASON':data.types[type],boost};
}
function transientSchedule(now=Date.now(),count=6){
 const startSlot=Math.floor(now/slotMs),current=transientAtSlot(startSlot),active=current&&current.start<=now&&now<current.end?current:null,upcoming=[];
 for(let i=0;i<=c.scanSlots&&upcoming.length<count;i++){const e=transientAtSlot(startSlot+i);if(e&&e.start>now)upcoming.push(e);}
 return {active,upcoming};
}
function observationChance({volume=1,tier=0,observation=1,rareObservation=1,boost=1,aim=false}={}){
 const rate=(volume===1?b.rate:b.v2Rate)[tier];
 if(rate==null)return 0;
 return Math.min(1,Math.max(0,rate*observation*(tier>=2?rareObservation*boost:1)*(volume>1&&aim?b.v2Aim:1)*b.rollSec/3600));
}
const api=Object.freeze({data,slotMs,seasonYear,transientAtSlot,transientSchedule,observationChance});
globalThis.OGSourceObservation=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

;
/* OGEngine Crown growth and shared JetCloseGain; data from og_data.heat.crown. */
(function(){
'use strict';
const data=Object.freeze({"stars":[{"m0":0.01,"m1":0.08,"price":700},{"m0":0.08,"m1":1,"price":750},{"m0":1,"m1":20,"price":800}],"tauH":1.5,"base":0.4,"jetMinS":700,"jetMaxS":5400,"jetDurS":300,"jetBonus":0.1,"jetAuto":0.05,"reserve":1287,"stageFrac":[0.3333,0.6667],"jetSlotS":1800,"jetShared":true,"works":{"on":true,"disk":{"mul":1.03,"per":5,"from":0,"at":[0,0.06,0.15,0.3,0.55],"price":[250,312,390,488,610,762,953,1192,1490,1862,2328,2910,3637,4547,5684]},"way":{"add":0.04,"per":3,"from":1,"at":[0,0.2,0.5],"price":[900,1350,2025,3037,4556,6834]}}});
function jetWindow(now=Date.now()){
 const slotMs=data.jetSlotS*1000,duration=data.jetDurS*1000;
 const start=Math.floor(now/slotMs)*slotMs,end=start+duration;
 return {active:now>=start&&now<end,start,end,next:start+slotMs};
}
function growthMultiplier(diskLevel){return data.works.disk.mul**Math.max(0,Math.floor(diskLevel));}
function jetFraction(manual,channelLevel){return manual?data.jetBonus+data.works.way.add*Math.max(0,Math.floor(channelLevel)):data.jetAuto;}
function jetGain({mass,target,elapsed,diskLevel=0,channelLevel=0,manual=true}){
 if(!(mass>0)||!(target>=mass)||!Number.isFinite(elapsed))return 0;
 const gain=Math.min(Math.max(0,Math.log(target/mass)),jetFraction(manual,channelLevel)*growthMultiplier(diskLevel)*Math.max(0,elapsed)/(data.tauH*3600));
 return Math.max(0,Math.min(target-mass,mass*Math.expm1(gain)));
}
function workLevel(kind,level){
 const work=data.works[kind];if(!work||!Number.isInteger(level)||level<1||level>work.price.length)return null;
 const star=Math.min(2,work.from+Math.floor((level-1)/work.per)),fraction=work.at[(level-1)%work.per],m=data.stars[star];
 return {level,star:star+1,mass:fraction>0?m.m0*(m.m1/m.m0)**fraction:0,cost:work.price[level-1]};
}
// OGEngine crownEtaLimitS / crownEtaS: constant current growth rate,
 // not a prediction incorporating future jet observations or upgrades.
function ignitionSeconds({mass,target,diskLevel=0,feed=true}){
 if(!(mass>0)||!(target>=mass))return null;
 return Math.log(target/mass)*data.tauH*3600/growthMultiplier(diskLevel)/(feed?1:data.base);
}
const api=Object.freeze({data,jetWindow,growthMultiplier,jetFraction,jetGain,workLevel,ignitionSeconds});
globalThis.OGSourceCrown=api;
if(typeof module!=='undefined')module.exports=api;
})();

;
/* OGEngine EngraveByShards, CurEngravesFn, PolishMaxFn (assembly 0x33C50-0x33D88), PolishCostAt, PolishLatentCostAt. */
(function(){
'use strict';
const data={"unlockGeneses":50,"constLevel":3,"comboLevel":3,"engraveMin":600,"engraveConst":60,"engraveCombo":100,"polish":{"costs":[45,80,120],"stage":[2,3,3],"heat":[0,1,10],"treeAll":[0,1,1],"req":0.997,"steps":3,"latentPer":50,"latentLaws":12},"treeAll":[32,33,34,36,37,38],"pairs":[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]]};
const p=data.polish;
function engravingCost(kind){return kind==='CONST'?data.engraveConst:kind==='COMBO'?data.engraveCombo:null}
function engravingEligible(kind,i,levels,elapsed,{normal=true}={}){
 if(!normal||elapsed<data.engraveMin||i<0||i>=8)return false;
 return kind==='CONST'?levels[i]>=data.constLevel:kind==='COMBO'?data.pairs[i].every(j=>levels[j]>=data.comboLevel):false;
}
function polishMaximum({multiverse=false,owned=0,stage=2,countedFreezes=0,treeDone=false}={}){
 if(!multiverse||owned<16)return 0;
 let n=0;
 for(let i=0;i<p.costs.length;i++){
  if(stage<p.stage[i]||countedFreezes<p.heat[i]||(p.treeAll[i]&&!treeDone))break;
  n++;
 }
 return n;
}
function polishShardCost(level,steps=0,max=3){if(level<0||level>=max||level>=p.costs.length)return null;return level===0?Math.max(0,Math.ceil(p.costs[0]*(p.steps-Math.min(p.steps-1,Math.max(0,steps)))/p.steps-1e-9)):p.costs[level]}
function polishLatentCost(level,{mainLaws=0,max=3}={}){const cost=polishShardCost(level,0,max);return mainLaws>=p.latentLaws&&level>=1&&cost!=null?Math.ceil(cost*p.latentPer-1e-9):null}
const api=Object.freeze({data,engravingCost,engravingEligible,polishMaximum,polishShardCost,polishLatentCost});
globalThis.OGSourceEngraving=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

;
/* OGEngine DrawRelics (assembly 0xC17E0), AutoPickIndex, RelicScoreFn, Genesis delivery, relic charge. */
(function(){
'use strict';
const data={"balance":{"everyMin":60,"maxWaiting":6,"choices":3,"maxLevel":5,"weights":[60,30,10],"luck":0.5,"setPower":1.5},"rarity":[0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2]};
const b=data.balance;
function rarityWeights(luck=0){return b.weights.map((x,i)=>x*(1+b.luck)**(i*luck))}
function charge(current,seconds,rate=1,capacity=b.maxWaiting){return current>=capacity?current:Math.min(capacity,current+seconds*rate/(b.everyMin*60))}
function nextTime(current,rate=1){return rate<=0?Infinity:(Math.floor(current)+1-current)*b.everyMin*60/rate}
function drawRelics({levels=Array(48).fill(0),hidden=[],maxLevel=b.maxLevel,choices=b.choices,luck=0,random=Math.random}={}){
 const weights=rarityWeights(luck),pool=data.rarity.flatMap((r,i)=>!hidden[i]&&(levels[i]??0)<maxLevel?[i]:[]),out=[];
 for(let k=0;k<choices&&k<5&&pool.length;k++){
  let u=random()*pool.reduce((sum,id)=>sum+weights[data.rarity[id]],0),i=0;
  for(;i<pool.length-1;i++){u-=weights[data.rarity[pool[i]]];if(u<=0)break}
  out.push(pool.splice(i,1)[0]);
 }
 return out;
}
function score(id,levels){const level=levels[id]??0,set=Math.floor(id/6),owned=levels.slice(set*6,set*6+6).filter(x=>x>0).length;return (level===0?10:0)+2*owned+5*data.rarity[id]-level}
function autoPick(offer,levels,{smart=false,maxLevel=b.maxLevel,random=Math.random}={}){
 const ok=offer.filter(id=>id>=0&&id<48&&(levels[id]??0)<maxLevel);if(!ok.length)return null;
 if(!smart)return ok[Math.floor(random()*ok.length)];
 return ok.reduce((best,id)=>score(id,levels)>score(best,levels)?id:best);
}
const api=Object.freeze({data,rarityWeights,charge,nextTime,drawRelics,score,autoPick});
globalThis.OGSourceRelicOffers=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

;
/* Pure I-II upgrade effect rules: no UI, no mutable simulation state. */
globalThis.OGInstallOrbitalRules=function(){
'use strict';
if(typeof require==='function'){
 if(!globalThis.OGWide)require('./wide.js');
 if(!globalThis.OGSourcePrestige)require('../source-model/prestige-rules.js');
 if(!globalThis.OGOrbitProduction)require('./orbit-production.js');
 if(!globalThis.OG_ORBITAL_DATA)require('./orbital-data.js');
}
const W=OGWide,OP=OGOrbitProduction,{growth}=OG_ORBITAL_DATA;
const growthLogs=growth.map(x=>new W.Dec(x).log(10));
const linear=(level,coefficient)=>typeof level==='number'?1+coefficient*level:W.add(1,W.mul(coefficient,level));
function wellPerLevel({upgrade=0,star23=false,star26=false,bonus=0,anomaly=false}={}){
 return .06+.01*upgrade+.02*star23+.03*star26+bonus+(anomaly?.03:0);
}
function wellFactor({level=0,...context}={}){return linear(level,wellPerLevel(context))}
function starRevolution({star=false,constellation=false}={}){return (star?1.25:1)*(constellation?1.5:1)}
function conjunctionSpeed(star=false){return 1.25+.25*star}
function conjunctionEnergy({active=true,anomaly=false,multiplier=1,star1=false,star6=false,constellation=false}={}){
 const factors=active?[anomaly?2:1,multiplier,3+2*star1,star6?2:1,constellation?1.5:1]:[];
 return {value:factors.length?W.mul(...factors):1,factors};
}
function revolution({well=1,upgrade=false,star=false,constellation=false,element=1,active=false,conjunctionStar=false,overdrive=1,higher=1,extra=[],allOrbit=1,wide=false}={}){
 const u=upgrade?1.2:1,st=starRevolution({star,constellation}),c=active?conjunctionSpeed(conjunctionStar):1;
 const factors=[['well',well],['upgrade',u],['star',star?1.25:1],['constellation',constellation?1.5:1],['element',element],['conjunction',c],['overdrive',overdrive],...extra];
 // Physical speed is independent of production. Retain the historical
 // numeric multiplication grouping for the combined production term.
 const values=[well,u,st,element,c,overdrive,higher,allOrbit];
 wide=wide||values.some(x=>typeof x!=='number');
 let value=wide?0:well*u*st*element*c*overdrive*higher;
 let combined=wide?0:well*u*st*element*allOrbit*c*overdrive*higher;
 if(wide||!Number.isFinite(value)||!Number.isFinite(combined)){
  wide=true;value=W.mul(well,u,st,element,c,overdrive,higher);combined=W.mul(value,allOrbit);
 }
 return {value,combined,factors,wide};
}
function purchaseEnergy(count,enabled=true){return enabled?linear(count,.02):1}
function wellEnergy(level,enabled=true){return enabled?(typeof level==='number'?1+level/10:linear(level,.1)):1}
function earnedDustEnergy(earned,enabled=true,wide=false){
 if(wide||W.layered(earned))return W.pow(W.add(1,W.max(0,W.logValue(W.add(1,earned)))),enabled?2:0);
 return (1+W.log(W.add(1,earned)))**(enabled?2:0);
}
function dustEnergy(dust,star=false,bonus=0){return W.pow(W.add(1,dust),.5+.1*star+bonus)}
function windEnergy(majorResetGameSeconds,enabled=true){return enabled?Math.min(10,1+Math.max(0,majorResetGameSeconds)/60):1}
function logEnergy(energy,enabled=true,wide=false){return enabled?(wide||W.layered(energy)?W.add(1,W.max(0,W.logValue(W.max(energy,1)))):1+Math.max(0,W.log(W.max(energy,1)))):1}
function energyProduction({upgrades=[],buys=0,well=0,earned=0,dust=0,dustExponentBonus=0,star15=false,star19=false,star20=false,star25=false,external=1,anomaly=1,conjunction={},wide=false}={}){
 const fixed=upgrades[0]?2:1,purchase=purchaseEnergy(buys,!!upgrades[1]),star=star15?5:1,earnedFactor=earnedDustEnergy(earned,star19,wide),dustFactor=dustEnergy(dust,star20,dustExponentBonus),wellFactor=wellEnergy(well,star25),con=conjunctionEnergy(conjunction);
 let value=W.mul(fixed,purchase,star,earnedFactor,dustFactor,wellFactor);
 value=W.mul(value,external,anomaly);
 if(con.factors.length)value=W.mul(value,...con.factors);
 return {value,fixed,purchase,star,earnedFactor,dustFactor,wellFactor,conjunction:con.value};
}
// History is explicit: synthetic late-game presets without original history use their saturated knee.
const dustKnee=(ceiling,history)=>history?OGSourcePrestige.collapseKnee({...history,novaSoftLog:OGSourcePrestige.novaKnee({completed:history.completed??0,ceiling})}):Math.min(306,ceiling);
const dustReward=(peak,ceiling=306,multiplier=1,history=null)=>{if(W.cmp(peak,1e12)<0)return 0;const h=OGSourcePrestige.effectiveLog(W.log(peak)),c=dustKnee(ceiling,history);return W.floor(W.mul(multiplier,W.fromLogValue(.12*(Math.min(h,c)-12)),1+Math.max(0,h-c)/6))};
const Rules=Object.freeze({
 dustReward,dustKnee,
 allOrbitProduction:({achievement=1,...stars}={})=>OP.evaluate({achievement,stars}).early,
 tierBase:({upgrade=0,star=false,bonus=0,anomaly=false,challenge=false}={})=>1+(1+.1*upgrade+.1*star+bonus+(anomaly?.1:0))*(challenge?.5:1),
 tierCount:W.tierCount,
 tierMultiplier:(tier,n)=>W.integerPow(tier,W.tierCount(n)),
 priceGrowth:(i,power=1)=>growth[i]**power,
 priceGrowthLog:(i,power=1)=>growthLogs[i].times(power),
 wellPerLevel,wellFactor,wellFromCoefficient:linear,
 starRevolution,conjunctionSpeed,conjunctionEnergy,revolution,purchaseEnergy,wellEnergy,earnedDustEnergy,dustEnergy,windEnergy,logEnergy,energyProduction,
 countAdd:W.intAdd
});
globalThis.OGOrbitalRules=Rules;
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;
};
globalThis.OGInstallOrbitalRules();

;
/* Fixed 0.05 BASE universe-second settlement; production time multipliers scale work per tick, not tick frequency. */
globalThis.OGInstallOrbital=function(){
if(!globalThis.OGProgression&&typeof require==='function')require('./progression.js');
if(!globalThis.OG_ORBITAL_DATA&&typeof require==='function')require('./orbital-data.js');
const {base,growth,period,upgradeCosts:uc}=OG_ORBITAL_DATA,dt=OGProgression.TICK_SECONDS;
// Video-calibrated hypothesis, not the game's disclosed implementation.
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
if(!globalThis.OGOrbitProduction&&typeof require==='function')require('./orbit-production.js');
if(!globalThis.OGOrbitalRules&&typeof require==='function')require('./orbital-rules.js');
const W=OGWide,OP=OGOrbitProduction,Rules=OGOrbitalRules;
// Monotone geometric prefix, restricted to the new late-game profile.
// Reserve the cutoff price in addition to all paid debits, so every earlier
// paid or free item is affordable. The scalar tail resolves ties and boundaries.
const PM=OGPurchaseMath,purchasePrefix=PM.purchasePrefix,highPurchase=PM.precise;

const recommendationTarget=(earned,dust=0,spent=0)=>typeof earned==="number"&&typeof dust==="number"?Math.max(1,Math.ceil(.5*Math.max(0,earned,dust+spent))):W.max(1,W.mul(.5,W.max(earned,W.add(dust,spent))));
const isRecommended=(reward,target,gameAge)=>W.cmp(reward,0)>0&&(W.cmp(reward,target)>=0||gameAge>=300-1e-7);
 const touchCharge=doubleStar=>.1*(doubleStar?2:1);
 function touchReward(production,upgrade=false,doubleStar=false){return W.mul(W.max(1,W.mul(W.add(1,production),.005)),upgrade?3:1,doubleStar?10:1)}
// Initial preferences substitute only while the game gate is locked.
 const automationUnlocked=(kind,record,nodes,index=0,novaCount=0)=>{
  const owns=i=>nodes instanceof Set?nodes.has(i):nodes?.includes(i);
  if(kind==='stars')return record>=45;
  if(kind==='nova')return record>=45||W.cmp(novaCount,10)>=0;
  if(kind==='elements')return record>=78;
  const gate=kind==='orbit'?(index<4?8:9):({well:10,upgrade:11,conjunction:2,collapse:11})[kind];
  return gate!==undefined&&(record>=40||!!owns(gate));
 };
 const automationEnabled=(a,kind,record,nodes,index=0)=>{
  if(!a)return true;
  const unlocked=automationUnlocked(kind,record,nodes,index),group=index<4?0:1,initial=a.initial||{};
  const game=kind==='orbit'?(a.groups?.[group]??true)&&(a.orbits?.[index]??true):!!a[kind];
  const fallback=['orbit','well','upgrade'].includes(kind)&&typeof initial.buy==='boolean'?initial.buy:kind==='orbit'?(initial.groups?.[group]??a.factoryBuy)&&(initial.orbits?.[index]??true):initial[kind]??(kind==='conjunction'?a.factoryConjunction:a.factoryBuy);
  return a.linked||a.initialFallback?(unlocked?game:!!fallback):!!fallback||unlocked&&game;
 };
 function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,totalEarnedDust=null,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53,baseTimeFlow=timeFlow,elementTimeFactor=null,untilRecommendation=false,achievementMultiplier=1,achievementEffects=null,energyMultiplier=1,energyFactors=null,displayFactorGroups=null,extraTimeFactors=[],extraSpeedFactors=[],dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,dustCeiling=306,collapseHistory=null,collapseLayerTotal=0,stopCondition=null,stopConditionFrame=false,sampleEveryTick=false,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,resetFrom=null,initialEnergy=null,supernovaRecord=null,milestoneRecord=supernovaRecord,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1,energyHardCap=null,productionExponent=1,allOrbitMultiplier=1,orbitFactors=null,orbitSpeeds=null,clickMultiplier=1,lateBatch=false,unboundedLateBuy=false,purchaseRequests=[],beforePurchases=null}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),owned=Array.from({length:37},(_,i)=>+m.has(i)),has=i=>owned[i],full=(a,b)=>{for(let i=a;i<=b;i++)if(!owned[i])return false;return true};
 const constellation1=full(1,7),constellation2=full(15,21),constellation3=full(22,28),constellation4=full(29,36);
 const sourceExternal=energyFactors?energyFactors.filter(([k])=>k!=='core'):[['external',energyMultiplier]],sourceCore=energyFactors?energyFactors.filter(([k])=>k==='core'):[];
 const achievementSnapshot=OP.fromOptions({achievementMultiplier,achievementEffects});
 const {extraSpeedFactors:speedSources,conjunctionMultiplier:alignmentEffect,clickMultiplier:clickEffect,dustMultiplier:dustEffect}=OP.lowerModifiers({extraSpeedFactors,conjunctionMultiplier,clickMultiplier,dustMultiplier},achievementSnapshot);
 const higherSpeed=speedSources.reduce((v,[,x])=>W.mul(v,x),1);
 const completed=new Set(challengeRewards), pricePower=Math.max(.3,(priceExponent-(completed.has(2)?.05:0))*(challenge===2?2:1));
const externalFlow=Math.max(.01,Math.min(100,Number(baseTimeFlow)||2.53)),elementTime=elementTimeFactor??Math.max(.01,Number(timeFlow)||2.53)/externalFlow,timeFactors=[['timeStar',has(28)?1.25:1],['timeElement',elementTime],['timeAnomaly',completed.has(5)?1.2:1],...extraTimeFactors],displayFlow=timeFactors.reduce((v,[,x])=>W.mul(v,x),1),flow=W.mul(externalFlow,displayFlow),baseTick=OGProgression.TICK_SECONDS,dt=W.mul(baseTick,displayFlow),wideTime=typeof dt!=='number'||dt>1e15,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*externalFlow/baseTick+1e-10);
const starStartEnergy=Math.max(10,p.has(31)?1e3:0,p.has(33)?1e6:0,p.has(34)?1e9:0);
let E=initialEnergy??starStartEnergy,H=E,S=W.max(0,dust),earnedTotal=W.max(earned,S),lifetimeDust=W.max(0,totalEarnedDust??earnedTotal),lifetimePeak=W.max(totalPeak,H),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce(W.intAdd,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0),orbitPhase=Array(8).fill(0);let sourceSpark=0,sourceOrbitBase=1,sourceBoost=0,sourceBase=0,sourceDrain=0,sourceSpeed=1,sourceStarEnergy=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=W.mul(touchReward(1,!!U[3],!!has(3)),clickEffect);
const orbitOutput=OP.evaluate({nodes:[...m],achievementEffects:achievementSnapshot,lateMultiplier:allOrbitMultiplier}),allprod=orbitOutput.early,dm=(has(29)?2:1)*(has(30)?(W.cmp(rounds,40)>=0?5:1+Number(rounds)/10):1)*(has(32)?3:1)*(constellation4?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(constellation1?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
// III explicitly tracks dust earned in this nova cycle; inherited nodes are not income.
let layerTotal=collapseLayerTotal;
const spent=0; // Recommendation is based on earned dust, not inherited star cost.
let ct=charge*(U[5]?.75:1),sampleEvery=sampleEveryTick?1:Math.max(1,Math.floor(.1*externalFlow/baseTick)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
const ceilingAt=t=>typeof dustCeiling==='function'?dustCeiling(t):dustCeiling;
 const collapseHint=()=>collapseHistory?OGSourcePrestige.collapseRecommended({canCollapse:W.cmp(D,0)>0&&challenge===null,canNova:!!collapseHistory.novaUnlocked&&W.log(H)>=40,lifeCollapses:collapseHistory.lifeCollapses,age:roundGameTime,gainLog:W.cmp(D,0)>0?W.log(D):OGSourcePrestige.ZERO,layerTotalLog:W.cmp(layerTotal,0)>0?W.log(layerTotal):OGSourcePrestige.ZERO,logEff:OGSourcePrestige.effectiveLog(W.log(H)),knee:Rules.dustKnee(ceilingAt(elapsed),collapseHistory)}):isRecommended(D,threshold,roundGameTime);
let prePurchaseEnergy=E;
let roundGameTime=0,roundProductionTime=0,passiveRemainder=0,overdriveFraction=0,autoTouchPhase=resetFrom?.autoTouchPhase||0,autoTouchCount=resetFrom?.autoTouchCount||0;
if(resume){
 layerTotal=resume.collapseLayerTotal??layerTotal;
 overdriveFraction=(resume.overdriveCharge||0)/Math.max(.1,(resume.overdriveMax??1.1)-1);autoTouchPhase=resume.autoTouchPhase||0;autoTouchCount=resume.autoTouchCount||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;prePurchaseEnergy=resume.prePurchaseEnergy??E;H=resume.peak;S=W.max(0,resume.dust);earnedTotal=W.max(0,resume.earned);lifetimeDust=W.max(0,resume.totalEarnedDust??totalEarnedDust??earnedTotal);lifetimePeak=W.max(W.max(resume.totalPeak??0,totalPeak),H);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=typeof L==='string'||W.high(resume.gravityPrice)?resume.gravityPrice:W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>typeof n[i]==='string'&&!/^\d+$/.test(n[i])?W.mul(v,W.pow(growth[i],W.mul(n[i],pricePower))):typeof n[i]==='string'?W.fromExact(new W.Dec(v).log(10).plus(Rules.priceGrowthLog(i,pricePower).times(n[i]))):W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce(W.intAdd,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);orbitPhase.splice(0,8,...(resume.orbitPhase??resume.orbitTurns.map(v=>typeof v==='number'?v%1:0)));
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;roundProductionTime=resume.roundProductionTime??W.mul(roundGameTime,displayFlow);bestCollapseGameTime=resume.bestCollapseGameTime??bestCollapseGameTime;sourceSpark=resume.sourceSpark;sourceOrbitBase=resume.sourceOrbitBase??1;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceDrain=resume.sourceDrain??0;sourceSpeed=resume.sourceSpeed;sourceStarEnergy=resume.sourceStarEnergy;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=collapseHint();
}
const enabled=(kind,i)=>automationEnabled(automation,kind,milestoneRecord,m,i);
 const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 if(challenge===3){overdriveFraction=0;active=0}else overdriveFraction=Math.min(1,Math.max(0,overdriveFraction));
 const frame=()=>({time:elapsed,autoTouchPhase,autoTouchCount,overdriveBonus,overdriveDecay,overdriveCharge:maxOverdrive()*overdriveFraction,overdrive:1+maxOverdrive()*overdriveFraction,overdriveMax:1+maxOverdrive(),challenge,roundGameTime,roundProductionTime,bestCollapseGameTime,energy:E,prePurchaseEnergy,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)}),charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:Rules.conjunctionEnergy({anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1}).value,conjunctionSpeed:Rules.conjunctionSpeed(has(5)),flow,externalFlow,displayFlow,timeFactors,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),orbitPhase:orbitPhase.slice(),sourceSpark,sourceOrbitBase,sourceBoost,sourceBase,sourceDrain,sourceSpeed,sourceStarEnergy,sourceFactors,speedFactors,displayFactorGroups,allOrbitProduction:orbitOutput.value,orbitProductionContext:{achievementEffects:achievementSnapshot,lateMultiplier:orbitOutput.late},lowerEffectContext:{clickMultiplier,conjunctionMultiplier,dustMultiplier,orbitSpeedMultiplier,extraSpeedFactors,collapseHistory},sourceSparkSpeed:orbitSpeeds?.[0]??1,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,collapseLayerTotal:layerTotal,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0;
const baseLogs=base.map(Math.log10),ratioLogs=growth.map(g=>Math.log10(g)*pricePower),upgradeLogs=uc.map(Math.log10),freeWell=!!has(14),gravRatioLog=Math.log10(gr);
function buyAll(){
 const B=W.log(E),total=Number(buys),streams=[];
 for(let i=0;i<maxorb;i++)if(buyOrbit[i]&&total<PM.PURCHASE_CAP&&Number(n[i])<PM.PURCHASE_CAP)streams.push({id:i,baseLog:baseLogs[i],ratioLog:ratioLogs[i],owned:n[i]});
 if(buyWell&&Number(L)<PM.PURCHASE_CAP)streams.push({id:8,baseLog:3,ratioLog:gravRatioLog,owned:L});
 const upgrades=buyUpgrade?uc.flatMap((v,i)=>!U[i]&&B>=upgradeLogs[i]-1e-12?[{id:i,costLog:upgradeLogs[i]}]:[]):[];
 if(!upgrades.length&&!streams.some(x=>B>=x.baseLog+Number(x.owned)*x.ratioLog-1e-12))return;
 const result=PM.nativeBuy({energy:E,streams,upgrades,freeGravity:freeWell,totalOwned:buys});
 if(!result.changed)return;
 E=result.energy;
 for(const k of result.upgradeIds){U[k]=1;if(k===5)ct*=.75;}
 for(let k=0;k<8;k++){const c=result.bought[k];if(!c)continue;n[k]=W.intAdd(n[k],c);buys=W.intAdd(buys,c);N[k]=W.add(N[k],c);prices[k]=W.from(baseLogs[k]+Number(n[k])*ratioLogs[k]);}
 if(result.bought[8]){L=W.intAdd(L,result.bought[8]);gp=W.from(3+Number(L)*gravRatioLog);}
}
const anyPurchase=buyWell||buyUpgrade||buyOrbit.some(Boolean);
// Constant throughout this child segment. Preserve the original grouping
// and rounding of each wide operation, merely evaluate it once.
const orbitExponent=challenge===4?.75:1,exponent=orbitExponent*productionExponent;
const heatAnomaly=completed.has(4),hasOrbitMultiplier=orbitOutput.late!==1||!!orbitFactors;
const outputBonuses=Array.from({length:maxorb},(_,i)=>completed.has(1)&&i<4?2:1);
const combinedOrbit=hasOrbitMultiplier?Array.from({length:maxorb},(_,i)=>W.mul(orbitOutput.late,orbitFactors?.[i]??1)):null;
const scaledOrbit=combinedOrbit?.map(v=>W.pow(v,orbitExponent));
const sparkOrbit=combinedOrbit&&!heatAnomaly?W.pow(combinedOrbit[0],exponent):null;
const anomalyEnergy=completed.has(7)?1.2**nodes.length:1;

 const turnSpeed=Array(8).fill(0),completedTurns=Array(8).fill(0),continuousTurns=Array(8).fill(false);
const points=[frame()],manualPurchaseResults=[];
// Automatic purchases are settled at the end of each production tick, including the first tick after a reset or resume.
for(let step=0;step<steps;step++){
 // Keep externally visible 50ms ticks; the source splits a production
 // segment only when an active Syzygy ends inside it (maximum six splits).
 let remainingGame=dt,remainingBase=baseTick;
 for(let segment=0;segment<7&&W.cmp(remainingGame,1e-12)>0;segment++){
 const split=segment<6&&active>1e-9&&W.cmp(remainingGame,active)>0;
 const gameDelta=split?active:remainingGame,realDelta=split?remainingBase*Number(W.div(gameDelta,remainingGame)):remainingBase;
 const dt=gameDelta,wideTime=typeof dt!=='number'||dt>1e15;
 remainingGame=split?W.sub(remainingGame,gameDelta):0;remainingBase-=realDelta;
 const finalSegment=W.cmp(remainingGame,1e-12)<=0;
 // Source integrates auto-click earnings and normalized overdrive over the
 // base clock, not the accelerated production clock. Keep integer/phase
 // counters only as diagnostics; they do not gate payouts.
 const touches=Math.max(0,autoTouchRate)*realDelta;
 autoTouchPhase+=touches;
 const wholeTouches=Math.floor(autoTouchPhase+1e-10);
 autoTouchPhase=Math.max(0,autoTouchPhase-wholeTouches);autoTouchCount=W.add(autoTouchCount,wholeTouches);
 const passiveBefore=challenge===null&&(passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0?Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling(elapsed):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1),collapseHistory):0;
 const A=active>1e-9,well=Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)});let large=typeof allprod!=='number'||wideTime||typeof higherSpeed!=='number'||typeof well!=='number'||typeof buys==='string'&&!/^\d+$/.test(buys)||W.layered(E)||W.layered(S)||W.layered(earnedTotal);
 const rev=Rules.revolution({well,upgrade:U[2],star:has(22),constellation:constellation3,element:orbitSpeedMultiplier,active:A,conjunctionStar:has(5),overdrive:1+maxOverdrive()*overdriveFraction,higher:higherSpeed,extra:speedSources,allOrbit:allprod,wide:large});large=rev.wide;const revolution=rev.value,G=rev.combined,tier=Rules.tierBase({upgrade:U[4],star:has(18),bonus:tierBonus,anomaly:completed.has(6),challenge:challenge===6});
 for(let i=0;i<8;i++){turnSpeed[i]=large?W.mul(revolution,1/period[i],U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,orbitSpeeds?.[i]??1):revolution/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1)*(orbitSpeeds?.[i]??1);completedTurns[i]=0;}
 for(let i=0;i<8;i++){const advance=W.mul(dt,turnSpeed[i]);const total=W.add(orbitPhase[i],advance);continuousTurns[i]=W.cmp(total,1e15)>=0;if(continuousTurns[i]){completedTurns[i]=advance;orbitPhase[i]=(orbitPhase[i]+.137)%1;}else{const x=Number(total),cycles=Math.floor(x);completedTurns[i]=cycles;orbitPhase[i]=x-cycles;}orbitTurns[i]=W.add(orbitTurns[i],advance);}
 const energyRule=Rules.energyProduction({upgrades:U,buys,well:L,earned:earnedTotal,dust:S,dustExponentBonus,star15:has(15),star19:has(19),star20:has(20),star25:has(25),external:energyMultiplier,anomaly:anomalyEnergy,conjunction:{active:A,anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1},wide:large});
 const {value:em,earnedFactor,dustFactor}=energyRule,tier0=Rules.tierMultiplier(tier,n[0]),w=Rules.windEnergy(roundGameTime,has(16)),logmul=Rules.logEnergy(E,U[8],large);
 sourceSpark=N[0];
 // OGEngine applies the active anomaly exponent after adding all Spark energy rows.
 const orbitBase=W.mul(tier0,allprod,outputBonuses[0],combinedOrbit?.[0]??1);
 const energyOnly=W.mul(em,w,logmul);
 sourceOrbitBase=orbitBase;
 if(challenge===4){
  const adjusted=W.pow(W.mul(orbitBase,energyOnly),orbitExponent);
  sourceBoost=W.mul(W.pow(W.pow(adjusted,heatAnomaly?1.05:1),productionExponent),revolution);
 }else if(heatAnomaly){
  let totalMultiplier=W.mul(tier0,allprod,em,w,logmul,outputBonuses[0]);if(hasOrbitMultiplier)totalMultiplier=W.mul(totalMultiplier,orbitOutput.late,orbitFactors?.[0]??1);
  sourceBoost=W.mul(W.pow(W.pow(totalMultiplier,1.05),productionExponent),revolution);
 }else{
  sourceBoost=productionExponent===1?W.mul(tier0,G,em,w,logmul,outputBonuses[0]):W.mul(W.pow(W.mul(tier0,allprod,em,w,logmul,outputBonuses[0]),productionExponent),revolution);
  if(hasOrbitMultiplier)sourceBoost=W.mul(sourceBoost,sparkOrbit);
 }
 sourceBase=1;sourceSpeed=revolution;if(orbitSpeeds)sourceBoost=W.mul(sourceBoost,orbitSpeeds[0]??1);
 const starEnergyFactors=[energyRule.star,earnedFactor,energyRule.wellFactor,w];sourceStarEnergy=W.mul(...starEnergyFactors);
 sourceFactors=[['tier',tier0],['star',W.mul(orbitOutput.starFactors[0],orbitOutput.starFactors[1],...starEnergyFactors)],['constellation',orbitOutput.constellation],['upgrade',W.mul(energyRule.fixed,energyRule.purchase,logmul)],...sourceExternal,['achievement',orbitOutput.achievement],['lateAllOrbit',orbitOutput.late],['specificOrbit',orbitFactors?.[0]??1],['anomaly',W.mul(anomalyEnergy,outputBonuses[0])],['dust',dustFactor],...sourceCore,['conjunction',energyRule.conjunction]];
  speedFactors=rev.factors;
  if(completed.has(4))sourceFactors.push(['heat',1.05]);if(orbitExponent!==1)sourceFactors.push(['orbitPower',orbitExponent]);if(productionExponent!==1)sourceFactors.push(['challengePower',productionExponent]);
  const orbitProduction=W.mul(N[0],sourceBoost);orbitRates[0]=orbitProduction;
 // OGEngine cClickGain uses passive production including core pulse; then applies separate click multipliers.
 autoTouchEnergy=touchReward(orbitProduction,!!U[3],!!has(3));if(clickEffect!==1)autoTouchEnergy=W.mul(autoTouchEnergy,clickEffect);
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 sourceDrain=challenge===5?W.mul(E,.1):0;rate=W.max(0,W.sub(W.add(orbitProduction,sourceBase),sourceDrain));E=W.add(E,W.add(dt,W.mul(autoTouchEnergy,touches)));if(W.cmp(completedTurns[0],0)>0)E=W.add(E,W.mul(orbitProduction,continuousTurns[0]?dt:completedTurns[0]/turnSpeed[0]));
 for(let i=1;i<maxorb;i++){orbitRates[i]=challenge===4?W.mul(N[i],1/period[i],W.pow(W.mul(allprod,Rules.tierMultiplier(tier,n[i]),outputBonuses[i]),orbitExponent),revolution,U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1):W.mul(N[i],1/period[i],W.pow(W.mul(G,Rules.tierMultiplier(tier,n[i]),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonuses[i]),orbitExponent));if(hasOrbitMultiplier)orbitRates[i]=W.mul(orbitRates[i],scaledOrbit[i]);if(orbitSpeeds)orbitRates[i]=W.mul(orbitRates[i],orbitSpeeds[i]??1);if(W.cmp(completedTurns[i],0)>0)N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],continuousTurns[i]?dt:completedTurns[i]/turnSpeed[i]));}
 // Production uses the previous charge. Apply this tick's charge, then decay.
 overdriveFraction=challenge===3?0:Math.max(0,Math.min(1,overdriveFraction+touches*touchCharge(!!has(3)))-.25*(has(7)?.5:1)*overdriveDecay*realDelta);
 if(challenge===5)E=W.mul(E,W.pow(.9,dt));
 if(energyHardCap!==null&&W.cmp(E,energyHardCap)>0)E=energyHardCap;
 if(A){active=wideTime?0:Math.max(0,active-dt);if(active<=1e-9){active=0;ct=charge*(U[5]?.75:1);}}else if(challenge!==3){ct=wideTime?0:Math.max(0,ct-dt);}
 H=W.max(H,E);lifetimePeak=W.max(lifetimePeak,H);D=Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling((step+1)*baseTick/externalFlow):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1),collapseHistory);
 if(W.cmp(passiveBefore,0)>0){const raw=W.add(passiveRemainder,W.mul(passiveBefore,W.mul((passive?passiveFraction:0)+milestonePassiveFraction,dt)));const gain=raw;passiveRemainder=0;S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain);lifetimeDust=W.add(lifetimeDust,gain);layerTotal=W.add(layerTotal,gain)}
 elapsed=finalSegment?(step+1)*baseTick/externalFlow:elapsed+realDelta/externalFlow;roundGameTime+=realDelta;roundProductionTime=W.add(roundProductionTime,dt);
 prePurchaseEnergy=E; // snapshot this tick before any purchase debit
 if(finalSegment&&beforePurchases)beforePurchases(elapsed);
 // Manual lower-layer purchases are FIFO and are evaluated against this
 // tick's produced resources, before automatic buying.
 if(finalSegment&&step===0)for(const request of purchaseRequests){
  const k=request.action,i=request.index;
  if(!['orbit','allOrbits','upgrade','well','wellMax'].includes(k))continue;
  if((k==='well'||k==='wellMax')&&challenge===0)continue;
  if(k==='orbit'&&(!Number.isInteger(i)||i<0||i>=maxorb)||k==='upgrade'&&(!Number.isInteger(i)||i<0||i>=U.length))continue;
  const q=manualAction(frame(),k,i);if(!q)continue;
  E=q.energy;L=q.gravity;gp=q.gravityPrice;ct=q.charge;
  for(let j=0;j<8;j++){N[j]=q.orbits[j];n[j]=q.purchases[j];prices[j]=q.prices[j]}
  for(let j=0;j<U.length;j++)U[j]=q.upgrades[j];
  buys=n.reduce(W.intAdd,0);
  manualPurchaseResults.push(request);
 }
 // Auto Syzygy start is evaluated after production/charging. An expired
 // active phase cannot start again until the following segment charges it.
 if(!A&&challenge!==3&&ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1);}
 if(anyPurchase)buyAll();
 }
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=collapseHint();
 const boundaryFrame=stopCondition&&stopConditionFrame?frame():null;
 const hit=stopCondition&&stopCondition(boundaryFrame||{time:elapsed,peak:H,totalPeak:lifetimePeak,energy:E,prePurchaseEnergy,reward:D,dust:S,earned:earnedTotal,recommended,recommendationTarget:threshold});
 if((step+1)%sampleEvery===0||step===steps-1||W.cmp(H,peakLimit)>0||recommended!==wasRecommended||(untilRecommendation&&recommended)||hit)points.push(boundaryFrame||frame());
 if(hit)break;
 if(untilRecommendation&&recommended)break;
 if(W.cmp(H,peakLimit)>0||!W.finite(H)){stopped=true;break}
}
return {elapsed,energy:E,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,orbits:N,purchases:n,upgrades:U,points,stopped,purchaseResults:manualPurchaseResults};
}
// Factory runs keep the chosen map fixed. Reset snapshots are taken before
// the next round, and retained upgrades are evaluated on the old map.
let starOrder,starNeighbors;
function nextStar(f){
 const owned=f.nodes;if(owned.length===OG_STAR_DATA.cost.length&&new Set(owned).size===owned.length)return undefined;
 if(!starOrder){starOrder=OG_STAR_DATA.cost.map((cost,i)=>({cost,i})).sort((a,b)=>a.cost-b.cost||a.i-b.i);starNeighbors=OG_STAR_DATA.cost.map(()=>[]);for(const [a,b] of OG_STAR_DATA.edges){starNeighbors[a].push(b);starNeighbors[b].push(a)}}
 for(const {cost,i} of starOrder)if(!owned.includes(i)&&(i===0||starNeighbors[i].some(j=>owned.includes(j))))return {cost,i};
}
function simulateFactory(options={}){
 if(options.autoStars||options.automation?.initialFallback){
  let state=options.resume||simulate({...options,seconds:0}).points[0],offset=0,points=[],collapseTimes=[],res;
  const total=options.seconds??60;
  for(let guard=0;guard<100000;guard++){
   const stars=options.automation?.initialFallback?(state.record>=45?options.automation.stars:options.autoStars):options.autoStars;let pick=stars?nextStar(state):null;
   while(pick&&W.cmp(state.dust,pick.cost)>=0){state=manualAction(state,'star',pick.i);points.push({...state,time:offset,event:'star',star:pick.i});pick=nextStar(state)}
   const collapse=options.automation?.initialFallback?(state.nodes.includes(11)||state.record>=40?options.automation.collapse:options.autoCollapse):options.automation?.linked?options.autoCollapse:options.autoCollapse||state.nodes.includes(11)&&options.automation?.collapse;
   if(collapse&&state.recommended&&W.cmp(state.reward,0)>0){const gain=state.reward;state=manualAction(state,'collapse');collapseTimes.push({time:offset,gain});points.push({...state,time:offset,event:'collapse',gain});continue}
   res=simulate({...options,nodes:state.nodes,previous:state.previous,resume:state,rounds:state.rounds,seconds:Math.max(0,total-offset),untilRecommendation:collapse,stopCondition:f=>!!pick&&W.cmp(f.dust,pick.cost)>=0});
   points.push(...res.points.map(f=>({...f,time:offset+f.time})));offset+=res.elapsed;state=res.points.at(-1);
   if(res.stopped||res.elapsed<=0||offset>=total-1e-9)break;
  }
  return {...res,points,elapsed:offset,collapseTimes};
 }

 if(!options.autoCollapse)return simulate(options);
 const total=Math.max(0,options.seconds??60),nodes=options.nodes.slice(),spent=nodes.reduce((s,i)=>s+OG_STAR_DATA.cost[i],0);
 let {previous=[],dust=0,earned=0,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53}=options;
 earned=W.max(earned,W.add(dust,spent));
 let offset=0,res,points=[],collapseTimes=[],resume=options.resume||null,resetFrom=options.resetFrom||null;
 while(true){
  res=simulate({...options,nodes,previous,dust,earned,totalPeak,rounds,bestCollapseGameTime,retained,timeFlow,resume,resetFrom,seconds:Math.max(0,total-offset),untilRecommendation:true});resume=null;
  for(const f of res.points)points.push({...f,time:offset+f.time,event:f.time===0&&collapseTimes.length?'collapse':'production',...(f.time===0&&collapseTimes.length?{gain:collapseTimes.at(-1).gain}:{} )});
  offset+=res.elapsed;
  if(res.stopped||!res.points.at(-1).recommended||res.elapsed<=0)break;
  const gain=res.reward;resetFrom=res.points.at(-1);collapseTimes.push({time:offset,gain});bestCollapseGameTime=bestCollapseTime(res.points.at(-1));
  dust=W.add(res.dust,gain);earned=W.add(res.earned,gain);totalPeak=res.totalPeak;rounds=W.intAdd(rounds,1);previous=nodes.slice();
  retained=nodes.includes(13)?res.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  // Include a reset at the exact horizon even if no additional tick fits.
  if(offset>=total-1e-9){
   res=simulate({...options,nodes,previous,dust,earned,totalPeak,rounds,bestCollapseGameTime,retained,timeFlow,resume:null,resetFrom,seconds:0});
   points.push({...res.points[0],time:offset,event:'collapse',gain});break;
  }
 }
 return {...res,elapsed:offset,points,collapseTimes};
}
// Exact geometric cost, bounded by wallet; use incremental sums to match auto-buy.
function productionDisplay(f){
 const active=W.cmp(f.flow??0,0)>0,clock=active?(f.displayFlow??1):1,external=Number(f.externalFlow??1);
 const internalSpeed=W.max(1e-12,f.sourceSpeed||1),wide=typeof internalSpeed==='string'||typeof clock==='string'||W.layered(f.sourceBoost);
 const multiplier=W.cmp(f.sourceBoost??0,0)>0?(wide?W.div(f.sourceBoost,internalSpeed):W.from(W.log(f.sourceBoost)-Math.log10(internalSpeed))):0;
 const speed=W.mul(internalSpeed,clock),core=W.mul(f.sourceBase??0,clock),spark=W.mul(f.sourceSpark??0,multiplier,speed);
 const expand=items=>(items||[]).flatMap(([k,v])=>{
   const detail=f.displayFactorGroups?.[k];if(!detail?.length)return [[k,v]];
   if(W.layered(v)||detail.some(([,x])=>W.layered(x)))return W.cmp(W.mul(...detail.map(([,x])=>x)),v)===0?detail:[[k,v]];
   const actual=detail.reduce((n,[,x])=>n+W.log(x),0);
   return Math.abs(actual-W.log(v))<=1e-9*Math.max(1,Math.abs(actual))?detail:[[k,v]];
 });
 return {clock,external,multiplier,allOrbitProduction:f.allOrbitProduction??1,speed,core,spark,drain:W.mul(f.sourceDrain??0,clock),total:W.mul(f.gameRate??0,clock),rates:(f.orbitRates||[]).map(x=>W.mul(x,clock)),sourceFactors:expand(f.sourceFactors),speedFactors:expand(f.speedFactors),timeFactors:active?expand(f.timeFactors):[],internalSpeed,postSparkSpeed:f.sourceSparkSpeed??1,realRate:f.rate??0};
}
function orbitStream(f,i){return {id:i,baseLog:Math.log10(base[i]),ratioLog:Math.log10(growth[i])*(f.pricePower??1),owned:Number(f.purchases[i])};}
function gravityStream(f){return {id:8,baseLog:3,ratioLog:Math.log10(f.nodes.includes(27)?7:10),owned:Number(f.gravity)};}
function affordableOrbit(f,i){
 if(i<0||i>=f.maxorb)return {count:0,cost:0,next:0,energy:f.energy};
 const x=orbitStream(f,i);return PM.nativeSingle(f.energy,x,Math.max(0,Math.min(PM.PURCHASE_CAP-x.owned,PM.PURCHASE_CAP-f.purchases.reduce((a,b)=>a+Number(b),0))));
}
function affordableWell(f,requested=null){
 if(f.challenge===0)return {count:0,cost:f.gravityPrice,next:f.gravityPrice,energy:f.energy};
 const x=gravityStream(f);return PM.nativeSingle(f.energy,x,Math.max(0,PM.PURCHASE_CAP-x.owned),f.nodes.includes(14),requested);
}
function bestCollapseTime(f){const age=Math.max(0,f.roundGameTime||0);return f.bestCollapseGameTime==null?age:Math.min(f.bestCollapseGameTime,age)}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){const reward=W.mul(touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3)),q.lowerEffectContext?.clickMultiplier??1,OP.achievementFactor(q.orbitProductionContext?.achievementEffects,'click'));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);q.totalPeak=W.max(q.totalPeak??0,q.peak);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=q.challenge===3?0:Math.min(cap,(q.overdriveCharge||0)+cap*touchCharge(q.nodes.includes(3)));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=buy.energy??W.sub(q.energy,buy.cost);q.orbits[i]=typeof buy.count==='string'&&Number.isSafeInteger(q.orbits[i])?W.intAdd(q.orbits[i],buy.count):W.add(q.orbits[i],buy.count);q.purchases[i]=W.intAdd(q.purchases[i],buy.count);q.prices[i]=buy.next}
 else if(kind==='allOrbits'){
  const list=Array.from({length:q.maxorb},(_,i)=>orbitStream(q,i));if(q.challenge!==0)list.push(gravityStream(q));
  const r=PM.nativeBuy({energy:q.energy,streams:list,freeGravity:q.nodes.includes(14),totalOwned:q.purchases.reduce((a,b)=>a+Number(b),0)});
  if(!r.changed)return null;q.energy=r.energy;
  for(let k=0;k<8;k++)if(r.bought[k]){q.purchases[k]=W.intAdd(q.purchases[k],r.bought[k]);q.orbits[k]=W.add(q.orbits[k],r.bought[k]);const x=orbitStream(q,k);q.prices[k]=W.from(x.baseLog+x.owned*x.ratioLog);}
  if(r.bought[8]){q.gravity=W.intAdd(q.gravity,r.bought[8]);const x=gravityStream(q);q.gravityPrice=W.from(x.baseLog+x.owned*x.ratioLog);}
 }
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='wellMax'){const buy=affordableWell(q);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='well'){const buy=affordableWell(q,1);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='conjunction'){if(q.challenge===3||q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(q.challenge!=null||W.cmp(q.reward,0)<=0)return null;return simulate({...q.lowerEffectContext,nodes:q.nodes,previous:q.nodes,achievementEffects:q.orbitProductionContext?.achievementEffects,allOrbitMultiplier:q.orbitProductionContext?.lateMultiplier??1,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),totalEarnedDust:W.add(q.totalEarnedDust??q.earned,q.reward),totalPeak:W.max(q.totalPeak??0,q.peak),rounds:W.intAdd(q.rounds,1),bestCollapseGameTime:bestCollapseTime(q),retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],baseTimeFlow:q.externalFlow??1,elementTimeFactor:q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1,timeFlow:(q.externalFlow??1)*(q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1),extraTimeFactors:(q.timeFactors||[]).filter(([k])=>!["timeStar","timeElement","timeAnomaly"].includes(k)),autoTouchRate:q.autoTouchRate,overdriveBonus:q.overdriveBonus,overdriveDecay:q.overdriveDecay,resetFrom:q,seconds:0}).points[0]}
 else return null;
 q.prePurchaseEnergy=q.energy;
 if(kind==='star'&&q.orbitProductionContext)q.allOrbitProduction=OP.fromFrame(q).value;
 return q;
}
globalThis.OrbitalModel={purchasePrefix,highPurchase,rules:Rules,productionDisplay,touchReward,nextStar,simulate,simulateFactory,manualAction,bestCollapseTime,affordableOrbit,affordableWell,recommendationTarget,isRecommended,automationUnlocked,automationEnabled,base,growth,period,upgradeCosts:uc,dt};
 OGProgression.registerForecast('orbital',simulateFactory);
};
globalThis.OGInstallOrbital();

;
/* Element mechanics, numeric evidence and translation keys only. */
globalThis.OG_NOVA_ELEMENTS = [
  {
    "symbol": "H",
    "z": 1,
    "row": 1,
    "col": 1,
    "category": "non",
    "max": Infinity,
    "formula": "2^{L}",
    "cost": "H",
    "nameKey": "ELEMENT_H_NAME",
    "effectKey": "ELEMENT_H_EFFECT",
    "effectParams": {
      "FACTOR": 2
    }
  },
  {
    "symbol": "He",
    "z": 2,
    "row": 1,
    "col": 18,
    "category": "noble",
    "max": 10,
    "formula": "1+0.5L",
    "cost": "He",
    "nameKey": "ELEMENT_HE_NAME",
    "effectKey": "ELEMENT_HE_EFFECT",
    "observedCosts": {
      "1": 5,
      "2": 12,
      "3": 31,
      "5": 195
    },
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.5
    }
  },
  {
    "symbol": "Li",
    "z": 3,
    "row": 2,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "0.85^L;\\quad +4\\%\\times L",
    "cost": "Li",
    "nameKey": "ELEMENT_LI_NAME",
    "effectKey": "ELEMENT_LI_EFFECT",
    "observedCosts": {
      "0": 5,
      "2": 45,
      "4": 405
    },
    "effectParams": {
      "DECAY": 0.85,
      "ACCEL_PERCENT": 4
    }
  },
  {
    "symbol": "C",
    "z": 6,
    "row": 2,
    "col": 14,
    "category": "non",
    "max": Infinity,
    "formula": "2^{L}",
    "cost": "C",
    "nameKey": "ELEMENT_C_NAME",
    "effectKey": "ELEMENT_C_EFFECT",
    "effectParams": {
      "FACTOR": 2
    }
  },
  {
    "symbol": "N",
    "z": 7,
    "row": 2,
    "col": 15,
    "category": "non",
    "max": 5,
    "formula": "+0.01L",
    "cost": "N",
    "nameKey": "ELEMENT_N_NAME",
    "effectKey": "ELEMENT_N_EFFECT",
    "observedCosts": {
      "0": 8,
      "1": 24,
      "2": 72,
      "3": 216
    },
    "effectParams": {
      "SPEED_POINTS": 1
    }
  },
  {
    "symbol": "O",
    "z": 8,
    "row": 2,
    "col": 16,
    "category": "non",
    "max": 10,
    "formula": "1+0.1L",
    "cost": "O",
    "nameKey": "ELEMENT_O_NAME",
    "effectKey": "ELEMENT_O_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.1
    }
  },
  {
    "symbol": "Ne",
    "z": 10,
    "row": 2,
    "col": 18,
    "category": "noble",
    "max": 5,
    "formula": "(1+0.02L)^A",
    "cost": "Ne",
    "nameKey": "ELEMENT_NE_NAME",
    "effectKey": "ELEMENT_NE_EFFECT",
    "observedCosts": {
      "0": 25,
      "2": 225,
      "4": 2025
    },
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.02
    }
  },
  {
    "symbol": "Na",
    "z": 11,
    "row": 3,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "+0.02L",
    "cost": "Na",
    "observedCost": null,
    "nameKey": "ELEMENT_NA_NAME",
    "effectKey": "ELEMENT_NA_EFFECT",
    "effectParams": {
      "BONUS": 0.02
    }
  },
  {
    "symbol": "Mg",
    "z": 12,
    "row": 3,
    "col": 2,
    "category": "earth",
    "max": 5,
    "formula": "+2L",
    "cost": "Mg",
    "observedCost": null,
    "nameKey": "ELEMENT_MG_NAME",
    "effectKey": "ELEMENT_MG_EFFECT",
    "effectParams": {
      "SECONDS": 2
    }
  },
  {
    "symbol": "Al",
    "z": 13,
    "row": 3,
    "col": 13,
    "category": "post",
    "max": 5,
    "formula": "1-0.01L",
    "cost": "Al",
    "nameKey": "ELEMENT_AL_NAME",
    "effectKey": "ELEMENT_AL_EFFECT",
    "effectParams": {
      "BASE": 1,
      "REDUCTION": 0.01
    }
  },
  {
    "symbol": "Si",
    "z": 14,
    "row": 3,
    "col": 14,
    "category": "semi",
    "max": 5,
    "formula": "10^{2L}",
    "cost": "Si",
    "observedCost": null,
    "nameKey": "ELEMENT_SI_NAME",
    "effectKey": "ELEMENT_SI_EFFECT",
    "effectParams": {
      "BASE": 10,
      "EXPONENT": 2
    }
  },
  {
    "symbol": "S",
    "z": 16,
    "row": 3,
    "col": 16,
    "category": "non",
    "max": 5,
    "formula": "1-0.08L",
    "cost": "S",
    "observedCost": null,
    "nameKey": "ELEMENT_S_NAME",
    "effectKey": "ELEMENT_S_EFFECT",
    "effectParams": {
      "BASE": 1,
      "REDUCTION": 0.08
    }
  },
  {
    "symbol": "Cl",
    "z": 17,
    "row": 3,
    "col": 17,
    "category": "halogen",
    "max": 10,
    "formula": "(1+L)^2",
    "cost": "Cl",
    "nameKey": "ELEMENT_CL_NAME",
    "effectKey": "ELEMENT_CL_EFFECT",
    "effectParams": {
      "BASE": 1,
      "POWER": 2
    }
  },
  {
    "symbol": "Ar",
    "z": 18,
    "row": 3,
    "col": 18,
    "category": "noble",
    "max": 10,
    "formula": "1+0.05L",
    "cost": "Ar",
    "observedCost": null,
    "nameKey": "ELEMENT_AR_NAME",
    "effectKey": "ELEMENT_AR_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.05
    }
  },
  {
    "symbol": "K",
    "z": 19,
    "row": 4,
    "col": 1,
    "category": "alkali",
    "max": 5,
    "formula": "+0.04L",
    "cost": "K",
    "nameKey": "ELEMENT_K_NAME",
    "effectKey": "ELEMENT_K_EFFECT",
    "effectParams": {
      "ACCEL_PERCENT": 4
    }
  },
  {
    "symbol": "Ca",
    "z": 20,
    "row": 4,
    "col": 2,
    "category": "earth",
    "max": 5,
    "formula": "+0.02L",
    "cost": "Ca",
    "nameKey": "ELEMENT_CA_NAME",
    "effectKey": "ELEMENT_CA_EFFECT",
    "effectParams": {
      "EXPONENT": 0.02
    }
  },
  {
    "symbol": "Fe",
    "z": 26,
    "row": 4,
    "col": 8,
    "category": "transition",
    "max": Infinity,
    "formula": "1.5^{L}",
    "cost": "Fe",
    "nameKey": "ELEMENT_FE_NAME",
    "effectKey": "ELEMENT_FE_EFFECT",
    "observedCosts": {
      "1": 160,
      "4": 81920
    },
    "effectParams": {
      "FACTOR": 1.5
    }
  },
  {
    "symbol": "Ni",
    "z": 28,
    "row": 4,
    "col": 10,
    "category": "transition",
    "max": 4,
    "formula": "(R-39)^{0.5L}",
    "cost": "Ni",
    "nameKey": "ELEMENT_NI_NAME",
    "effectKey": "ELEMENT_NI_EFFECT",
    "effectParams": {
      "RECORD_OFFSET": 39,
      "EXPONENT": 0.5
    }
  },
  {
    "symbol": "Cu",
    "z": 29,
    "row": 4,
    "col": 11,
    "category": "transition",
    "max": 5,
    "formula": "L",
    "cost": "Cu",
    "nameKey": "ELEMENT_CU_NAME",
    "effectKey": "ELEMENT_CU_EFFECT",
    "effectParams": {}
  },
  {
    "symbol": "Ag",
    "z": 47,
    "row": 5,
    "col": 11,
    "category": "transition",
    "max": 5,
    "formula": "(1+Q)^{0.1L}",
    "cost": "Ag",
    "nameKey": "ELEMENT_AG_NAME",
    "effectKey": "ELEMENT_AG_EFFECT",
    "observedCosts": {
      "0": 10000,
      "1": 50000
    },
    "effectParams": {
      "BASE": 1,
      "EXPONENT": 0.1
    }
  },
  {
    "symbol": "Au",
    "z": 79,
    "row": 6,
    "col": 11,
    "category": "transition",
    "max": Infinity,
    "formula": "1+L",
    "cost": "Au",
    "nameKey": "ELEMENT_AU_NAME",
    "effectKey": "ELEMENT_AU_EFFECT",
    "effectParams": {
      "BASE": 1
    }
  },
  {
    "symbol": "U",
    "z": 92,
    "row": 7,
    "col": 3,
    "category": "actinide",
    "max": 10,
    "formula": "1+0.1L",
    "cost": "U",
    "nameKey": "ELEMENT_U_NAME",
    "effectKey": "ELEMENT_U_EFFECT",
    "effectParams": {
      "BASE": 1,
      "BONUS": 0.1
    }
  },
  {
    "symbol": "Nh",
    "z": 113,
    "row": 8,
    "col": 13,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_NH_NAME"
  },
  {
    "symbol": "Fl",
    "z": 114,
    "row": 8,
    "col": 14,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_FL_NAME"
  },
  {
    "symbol": "Mc",
    "z": 115,
    "row": 8,
    "col": 15,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_MC_NAME"
  },
  {
    "symbol": "Lv",
    "z": 116,
    "row": 8,
    "col": 16,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_LV_NAME"
  },
  {
    "symbol": "Ts",
    "z": 117,
    "row": 8,
    "col": 17,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_TS_NAME"
  },
  {
    "symbol": "Og",
    "z": 118,
    "row": 8,
    "col": 18,
    "category": "late",
    "max": null,
    "nameKey": "ELEMENT_OG_NAME"
  }
];

;
/* III economy, unlocks, rewards and lower-layer effect adapter. Pure game rules. */
globalThis.OGInstallSupernovaProgression=function(){
'use strict';
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
const W=OGWide;
const milestones=[40,45,58,78,110,174,206,270,290],gates=[50,82,114,146,178,210,242,274],unlocks=[50,66,98,130,162,194,226,258],goals=[42,61,84,162,127,257,181,210];
// Milestones are permanent settlement records, not current energy or reserve.
const milestoneEffects=(record=0)=>({
 basicAutomation:record>=40,retainStars:record>=40,novaAutomation:record>=45,
 starAutomation:record>=45,retainUpgrades:record>=58,elementAutomation:record>=78,
 passiveDustFraction:(record>=110?.01:0)+(record>=206?.1:0),
 novaRewardMultiplier:(record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1)
});
const nodes=Array.from({length:37},(_,i)=>i),retained=Array.from({length:10},(_,i)=>i);
const challengeReliefStart=180,challengeReliefPerMinute=1,challengeReliefMax=20;
// Gravity vacuum verified; other anomalies provisionally share the same relief rule.
const challengeGoalExponent=(i,gameAge=0)=>goals[i]==null?null:goals[i]-Math.min(challengeReliefMax,Math.max(0,gameAge-challengeReliefStart)*challengeReliefPerMinute/60);
// OGEngine NovaGate: completed anomalies count, not the next record milestone.
const nextGate=completed=>50+32*Math.min(8,completed.length);
const capAt=(t,flow,start,growth,max=306)=>typeof flow==='number'?Math.min(max,start+t*flow*growth/60):t<=0?Math.min(max,start):Number(W.max(0,W.cmp(W.mul(t,flow,growth,1/60),max-start)>=0?max:W.add(start,W.mul(t,flow,growth,1/60))));
// Raw progress is independent of the displayed e50 floor and e306 cap.
// The nova progress clock excludes only the effective active black-hole
// multiplier. All other time sources (including research and trials) remain.
const progressTimeFlow=(flow,factors=[])=>{
 const active=factors.find(([key])=>key==='timeBlackhole')?.[1]??1;
 return active===1?flow:W.div(flow,active);
};
const capRawOf=s=>s.capRaw!=null&&s.capRaw<50&&s.cap===50?s.capRaw:Math.min(322,(s.cap??50)+(s.capReserve??0));
const novaEnergyLog=peak=>Math.min(W.log(peak),Math.log10(Number.MAX_VALUE));
const coreFactor=(record,levels={},stars=nodes)=>W.mul((stars.includes(35)?2:1)*(nodes.slice(29,37).every(i=>stars.includes(i))?2:1)*milestoneEffects(record).novaRewardMultiplier,effectOf(levels,'Fe'));
// Supernova settlement record uses energy at trigger time and actual (not reserve) ceiling.
const milestoneReached=(peak,cap,exp)=>cap>=exp&&W.cmp(peak??0,10**exp)>=0;
const milestoneProgress=(peak,cap)=>{
 const progress=Math.max(0,Math.min(W.log(W.max(1,peak??0)),cap));
 // log10 can round a value immediately below a milestone up to the integer.
 const edge=milestones.find(exp=>Math.abs(progress-exp)<1e-10);
 return edge===undefined?progress:milestoneReached(peak,cap,edge)?Math.max(progress,edge):Math.min(progress,edge-1e-10);
};
const atMovingGate=(peak,cap)=>W.cmp(peak,1e40)>=0&&W.log(peak)>=cap-1e-10;
const novaRecommended=(peak,cap,gameAge,challenge=null)=>challenge===null&&cap>=40&&W.cmp(peak,1e40)>=0&&(atMovingGate(peak,cap)||gameAge>=300-1e-7);
// Source RecommendSupernovaFn + RecordHoldFn + PrestigeCondition (before breach).
// The simulation-only initial takeover uses the same predicate.
function novaOptimalBeforeBreach({peak,cap,gameAge,roundGameAge,record,lifeCount,gain,cumulative,automatic=true}){
 if(automatic&&gameAge<1||W.cmp(gain,1)<0)return false;
 if(W.cmp(lifeCount,0)===0)return true;
 const effective=novaEnergyLog(peak),next=milestones.find(x=>x>record),horizon=Math.log10(Number.MAX_VALUE);
 const recordHold=roundGameAge<300&&((next!==undefined&&effective<next&&next-effective<=3)||(effective<horizon&&horizon-effective<=3));
 if(recordHold)return false;
 return effective>=cap||(gameAge>20&&(W.cmp(gain,W.mul(cumulative,.3))>=0||gameAge>=300));
}

// Source SupernovaWaitFn; mode codes remain internal, matching the game.
function novaWaitCode({breached,localSingularities,novaSinceSingularity,singularityAutoOff,novaFirst,canSingularity,nearHorizon,roundHorizon,roundGameAge,horizonAt,currentEnergyLog,singularityRecommended}){
 const horizon=Math.log10(Number.MAX_VALUE);
 if(localSingularities===0&&!singularityAutoOff)return canSingularity||nearHorizon?4:0;
 if(breached){
  if(novaFirst)return novaSinceSingularity>=1&&!roundHorizon&&W.cmp(currentEnergyLog,horizon)<0?10:0;
  if(singularityAutoOff)return novaSinceSingularity>=1||W.cmp(currentEnergyLog,horizon)>=0?8:0;
  if(novaSinceSingularity>=1)return 7;
  if(W.cmp(currentEnergyLog,horizon)>=0)return 8;
  return singularityRecommended?9:0;
 }
 if(singularityAutoOff)return 0;
 const declined=roundHorizon&&roundGameAge-(horizonAt??roundGameAge)>=30;
 return canSingularity&&!declined?5:nearHorizon?6:0;
}
// Source PrestigeCondition handles this recovery window before the regular age gate.
function novaOptimalAfterBreach({peak,cap,gain,gameAge,localSingularities,novaSinceSingularity,waitCode,singularityGameAge,currentEnergyLog,novaFirst=false,automatic=true}){
 if(W.cmp(gain,1)<0)return false;
 const effective=novaEnergyLog(peak),horizon=Math.log10(Number.MAX_VALUE);
 if(automatic&&localSingularities>0&&novaSinceSingularity<1&&effective>=Math.min(cap,horizon-3))
  return waitCode===0||waitCode===8&&singularityGameAge<=5;
 if(automatic&&gameAge<1||waitCode!==0||localSingularities<=0)return false;
 return (novaFirst||novaSinceSingularity<1&&W.cmp(currentEnergyLog,horizon)<0)&&effective>=cap;
}
const challengeRecommended=(i,cap,completed=[],active=null)=>active===null&&!completed.includes(i)&&cap>=gates[i];
const rewardAt=(peak,cap,record=0,levels={},stars=nodes,rewardMultiplier=1)=>{
 if(W.cmp(peak,1e40)<0||cap<40)return 0;
 // Live gate-e146 samples support a linear 10% of cap reward per excess log decade.
 const h=novaEnergyLog(peak),overCap=1+.1*Math.max(0,h-cap);
 const raw=W.mul(W.mul(coreFactor(record,levels,stars),W.pow(10,.15*(Math.min(h,cap)-40))),overCap);
 return W.floor(rewardMultiplier===1?raw:W.mul(raw,rewardMultiplier));
};
// Retain 1% of the current balance; Silicon sets a minimum, not a replacement or additive bonus.
// OGEngine.function_68: LogMax(cStartStardust, pre-reset Stardust × 0.01), without integer rounding.
const startingDust=(balance,levels={},startBonus=0)=>W.max(W.max(W.mul(balance??0,.01),(levels.Si||0)>0?10**effectOf(levels,'Si'):0),startBonus);
const coreBoost=(cores,levels={},record=40)=>W.mul(W.pow(W.add(1,cores),.3+effectOf(levels,'Ag')),effectOf(levels,'H'),Math.max(1,record-39)**effectOf(levels,'Ni'));
// Element catalogue: price, cap and effect, in canonical purchase order.
// Effects are pure and have the same unit as the corresponding game rule.
const specs=Object.freeze({
 Al:[5e8,4,5,l=>1-.01*l],Ca:[8e34,4,5,l=>.02*l],Cu:[3e38,5,5,l=>Math.min(5,Math.max(0,l))],
 Au:[1e5,6,Infinity,l=>W.add(1,l)],Na:[30,3,5,l=>.02*l],Mg:[40,3,5,l=>2*l],Si:[80,4,5,l=>2*l],S:[120,3,5,l=>1-.08*l],
 Cl:[4e16,3,10,l=>(1+l)**2],Fe:[20,8,Infinity,l=>W.pow(1.5,l)],
 He:[2,2.5,10,l=>1+.5*l,true],H:[1,5,Infinity,l=>W.pow(2,l)],C:[3,5,Infinity,l=>W.pow(2,l)],
 O:[10,2.5,10,l=>1+.1*l,true],Ar:[250,4,10,l=>1+.05*l],K:[3e22,3,5,l=>.04*l],
 Ni:[1e29,4,4,l=>.5*l],Li:[5,3,5,l=>.04*l],N:[8,3,5,l=>.01*l],
 Ne:[25,3,5,l=>1+.02*l],Ag:[1e4,5,5,l=>.1*l],U:[1e6,5,10,l=>1+.1*l]
});
const elementEffect=(k,level=0)=>specs[k][3](level);
const effectOf=(levels,k)=>elementEffect(k,levels[k]||0);
const elementRatio=k=>specs[k]?.[1];
const costs=Object.freeze(Object.fromEntries(Object.entries(specs).map(([k,[base,growth,max,effect,floor]])=>[k,l=>{
 const v=W.pow(growth,l),cost=base===1?v:W.mul(base,v);
 return floor?W.floor(cost):cost;
}])));
const maxLevel=k=>specs[k]?.[2]??Infinity;
function elementEnergy(cores,levels={},record=40,achievementCount=0,challenge=null){
 const stock=W.add(1,cores),silver=effectOf(levels,'Ag'),hydrogen=effectOf(levels,'H'),nickel=Math.max(1,record-39)**effectOf(levels,'Ni'),neon=W.pow(effectOf(levels,'Ne'),Math.max(0,Math.floor(achievementCount))),chlorine=challenge!==null?effectOf(levels,'Cl'):1;
 const core=W.pow(stock,.3),boost=coreBoost(cores,levels,record);
 return {coreBoost:boost,energyMultiplier:W.mul(boost,neon,chlorine),energyFactors:[['core',core],['elementEnergy',W.mul(W.pow(stock,silver),hydrogen,nickel,neon,chlorine)]]};
}
const effects=levels=>({priceExponent:effectOf(levels,'Al'),dustExponentBonus:effectOf(levels,'Ca'),dustMultiplier:effectOf(levels,'C'),orbitSpeedMultiplier:effectOf(levels,'O'),conjunctionMultiplier:effectOf(levels,'He'),wellBonus:effectOf(levels,'N'),conjunctionChargeMultiplier:effectOf(levels,'S'),conjunctionDurationBonus:effectOf(levels,'Mg'),tierBonus:effectOf(levels,'Na'),overdriveBonus:.04*((levels.Li||0)+(levels.K||0)),overdriveDecay:.85**(levels.Li||0),autoTouchRate:effectOf(levels,'Cu')});
// Recorded progression: Li requires He Lv1; S requires Si Lv1. Other links provisional. Row gates count completed anomalies.
const elementOrder=Object.freeze(["H","He","Li","C","N","O","Ne","Na","Mg","Al","Si","S","Cl","Ar","K","Ca","Fe","Ni","Cu","Ag","Au","U"]);
const elementPrerequisites={He:'H',Li:'He',C:'He',N:'C',O:'C',Ne:'O',Na:'O',Mg:'O',Al:'Mg',Si:'Mg',S:'Si',Cl:'S',Ar:'S',K:'Ar',Ca:'Ar',Fe:'Si',Ni:'Fe',Cu:'Fe'};
const elementChallenge={Na:2,Mg:2,Al:2,Si:2,S:2,Cl:2,Ar:2,K:4,Ca:4,Fe:4,Ni:4,Cu:4};
function elementRequirements(k){return {anomalies:elementChallenge[k]??0,prerequisite:elementPrerequisites[k]??null,requiresSingularity:["Ag","Au","U"].includes(k),known:!!costs[k]};}
function elementLock(k,levels={},completed=[],lifeSingularities=0){
 const requirements=elementRequirements(k),challenge=requirements.anomalies;if(challenge!==undefined&&new Set(completed).size<challenge)return {kind:'challenge',required:challenge,remaining:challenge-new Set(completed).size,certain:true};
 if(requirements.requiresSingularity&&W.cmp(lifeSingularities,1)<0)return {kind:"singularity",required:1,certain:true};
 const prior=requirements.prerequisite;if(prior&&W.cmp(levels[prior]||0,1)<0)return {kind:'element',symbol:prior,certain:true};
 if(!requirements.known)return {kind:'unknown',certain:false};
 return null;
}
function synthesize(state,k){
 const l=state.levels[k]||0,c=costs[k]?.(l);
 return OGProgression.purchase({allowed:!elementLock(k,state.levels,state.completedChallenges,state.lifeSingularities??0)&&(maxLevel(k)===Infinity||W.cmp(l,maxLevel(k))<0),balance:state.cores,cost:c,compare:W.cmp,subtract:(a,b)=>W.sub(a,W.floor(b)),commit:balance=>{state.cores=balance;state.levels[k]=W.intAdd(l,1)}});
}
// Cache unchanged candidate prices within a pass; preserve the original
// order and integral purchase prices; preserve the fractional wallet. Recheck locked prerequisites after each purchase.
function buyElements(state,limit=200){
 // OGEngine function_401 scans all 22 eligible elements by price, then
 // synthesizes one at a time, at most 200 in a single automatic update.
 const keys=elementOrder,entries=keys.map(k=>({k,l:-1,c:null,locked:true}));
 let bought=0;
 const refresh=e=>{const l=state.levels[e.k]||0;e.l=l;e.locked=(maxLevel(e.k)!==Infinity&&W.cmp(l,maxLevel(e.k))>=0)||!!elementLock(e.k,state.levels,state.completedChallenges,state.lifeSingularities??0);e.c=e.locked?null:costs[e.k](l)};
 for(const e of entries)refresh(e);
 while(bought<Math.min(200,limit)){
  let pick=null;
  for(const e of entries)if(!e.locked&&W.cmp(e.c,state.cores)<=0&&(!pick||W.log(e.c)<W.log(pick.c)-1e-12))pick=e;
  if(!pick)break;
  state.cores=W.sub(state.cores,W.floor(pick.c));state.levels[pick.k]=W.intAdd(pick.l,1);bought++;
  refresh(pick);for(const e of entries)if(e.locked&&e!==pick)refresh(e);
 }
 return bought;
}
function initial({capStart=50,fromStart=false,startPreset=null}={}){return {cores:0,earnedCores:0,record:0,milestoneRecord:0,starNodes:fromStart?[]:[...nodes],starPrevious:fromStart?[]:[...nodes],cap:Math.min(capStart,gates[0]),capReserve:Math.min(16,Math.max(0,capStart-gates[0])),novaCount:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,levels:{H:0,C:0,O:0,He:0,N:0,Ag:0,Ar:0},completedChallenges:[],challenge:null,challengeGameAge:0,dust:0,earned:0,totalEarnedDust:0,totalPeak:0,rounds:0,totalCollapses:0,lifeBestCollapseLog:fromStart?0:null,collapseLayerTotal:0,bestCollapseGameTime:null,lower:null}}
 const lowerOptions=(state,{automation,timeFlow,achievements,achievementMultiplier=1,achievementEffects=null,higherEffects=null})=>{const a=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});achievements=a.count;const energy=elementEnergy(state.cores,state.levels,state.record,achievements,state.challenge);const options={automation,achievementMultiplier:a.multiplier,achievementEffects:a,nodes:state.starNodes,previous:state.starPrevious,retained:[],supernovaRecord:state.record,milestoneRecord:state.milestoneRecord,passiveFraction:.01,milestonePassiveFraction:milestoneEffects(state.milestoneRecord).passiveDustFraction,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,totalPeak:state.totalPeak,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime??null,baseTimeFlow:timeFlow,elementTimeFactor:effectOf(state.levels,'Ar'),timeFlow:timeFlow*effectOf(state.levels,'Ar'),challenge:state.challenge,challengeRewards:state.completedChallenges,energyMultiplier:energy.energyMultiplier,energyFactors:energy.energyFactors,...effects(state.levels),peakLimit:Infinity};
 // Higher layers send named factors, never overwrite lower-layer state or costs.
 if(higherEffects){
  const energy=higherEffects.energyFactors||[];
  options.energyFactors.push(...energy);
  options.energyMultiplier=W.mul(options.energyMultiplier,...energy.map(([,v])=>v));
  options.extraTimeFactors=higherEffects.timeFactors||[];
  options.extraSpeedFactors=higherEffects.speedFactors||[];
  options.dustMultiplier=W.mul(options.dustMultiplier,higherEffects.dustMultiplier??1);
  options.energyHardCap=higherEffects.energyHardCap??null;options.productionExponent=higherEffects.productionExponent??1;
   for(const k of ['allOrbitMultiplier','orbitFactors','orbitSpeeds','displayFactorGroups','initialEnergy','clickMultiplier','lateBatch','unboundedLateBuy'])if(higherEffects[k]!==undefined)options[k]=higherEffects[k];
   options.priceExponent+=(higherEffects.priceExponent??1)-1;
   options.conjunctionMultiplier*=higherEffects.conjunctionMultiplier??1;
   options.conjunctionChargeMultiplier*=higherEffects.conjunctionChargeMultiplier??1;
   options.conjunctionDurationBonus+=higherEffects.conjunctionDurationBonus??0;
   options.autoTouchRate+=higherEffects.autoTouchRate??0;
   options.overdriveBonus+=higherEffects.overdriveBonus??0;
   options.milestonePassiveFraction+=higherEffects.passiveFractionBonus??0;

 }
 return options;
 };
 globalThis.OGSupernovaProgression=Object.freeze({milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,progressTimeFlow,capRawOf,novaEnergyLog,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,novaOptimalBeforeBreach,novaWaitCode,novaOptimalAfterBreach,challengeRecommended,rewardAt,startingDust,coreBoost,elementEnergy,elementEffect,effectOf,elementRatio,costs,effects,maxLevel,elementOrder,elementRequirements,elementLock,synthesize,buyElements,initial,lowerOptions});
};
globalThis.OGInstallSupernovaProgression();

;
/* IV observed research catalog; unknown gates/prices remain null. */
(function(){
'use strict';
const names=[1,2].map(i=>Array.from({length:12},(_,j)=>'BH_R'+i+'_'+j));
const costs=[[1,1,2,2,4,5,6,8,20,150,1500,15000],[60,150,600,900,3000,3000,6000,6000,20000,40000,70000,120000]];
const gates=[[0,0,1,1,2,2,3,3,12,6,40,90],[0,5,22,26,45,45,55,55,60,75,80,85]];
const trials=[155,175,470,575,835].map((goal,i)=>({name:'BH_TRIAL_'+i,rule:'BH_TRIAL_'+i+'_RULE',reward:'BH_TRIAL_'+i+'_REWARD',goal,recommendationMass:[null,null,26,38,70][i],recommendationEnergy:Math.ceil(goal*115/100),recommendationEnergyVerified:i>=3}));

globalThis.OGBlackHoleData=Object.freeze({names,costs,gates,trials});
})();

;
/* IV pure rules: logarithmic resources, effects, automation and shared clock advancement. */
globalThis.OGInstallBlackHole=function(){
const root=globalThis;
'use strict';
if(!root.OGProgression&&typeof require==='function')require('./progression.js');
if(!root.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
if(!root.OGBlackHoleData&&typeof require==='function')require('./blackhole-data.js');
const data=root.OGBlackHoleData;
const MASS_GROWTH_NATURAL=0.00021, MASS_GROWTH_LOG10=MASS_GROWTH_NATURAL/Math.LN10, MASS_TICK_SECONDS=root.OGProgression?.TICK_SECONDS??0.05;
const milestones=[1,2,3,20,30,50,65,90], spinStages=[25,50,65,75,90];
 // Original UI: unlocks after reaching the first singularity.
 const singularityAutoUnlocked=s=>!!(s?.born||s?.originAutoSingularity);
 // Accretion automation permission follows the current universe's highest mass.
 // The local singularity is a physical-phase activation boundary, not a purchase gate.
 const voidAutomationUnlocked=(s,gate=0)=>!!s?.born&&root.OGWide.cmp(highestMass(s),gate)>=0;
const defaults=()=>({mass:0,peak:0,energy:0,dm:'0',earned:'0',cores:'0',swallowed:0,feeds:0,singularities:0,levels:[0,0,0],research1:[],research2:[],trials:[],trial:-1,active:false,remaining:90,radiation:0,tau:1,k:MASS_GROWTH_LOG10,massBonus:1,extraPower:0,extraSpin:1,activeBonus:0,halfLife:120,reward:'0'});
function log(v){if(root.OGWide.layered(v))return root.OGWide.log(v);let s=String(v).trim(),m=s.match(/^(?:(\d+(?:\.\d*)?|\.\d+))?(?:e([+-]?\d+(?:\.\d+)?))?$/i);if(!m||(!m[1]&&!m[2]))return NaN;if(m[1]&&Number(m[1])===0)return -Infinity;return Math.log10(m[1]?Number(m[1]):1)+Number(m[2]||0)}
function fmt(x){if(x===-Infinity)return '0';if(!Number.isFinite(x))return '—';if(x>=1e7)return 'e'+x.toExponential(2).replace('e+','e');if(x<5&&x>=0)return Number((10**x).toPrecision(8)).toString();let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(4));if(m>=10){m=1;e++}return m+'e'+e}
function storeLog(x){if(typeof x==='string')return String(root.OGWide.fromLogValue(x));if(x===-Infinity)return '0';if(!Number.isFinite(x))throw Error('Invalid resource logarithm');if(x<15&&x>=0)return String(Number((10**x).toPrecision(15)));let e=Math.floor(x),m=Number((10**(x-e)).toPrecision(15));if(m>=10){m=1;e++}return m+'e'+e}
function add(a,b){if(a===-Infinity)return b;if(b===-Infinity)return a;let h=Math.max(a,b),l=Math.min(a,b);return h+Math.log10(1+10**(l-h))}
function sub(a,b){if(b===-Infinity)return a;if(b>=a-1e-12)return -Infinity;return a+Math.log10(-Math.expm1((b-a)*Math.LN10))}
function owned(s,i,j){return (i===1?s.research1:s.research2).includes(j)}
const highestMass=s=>root.OGWide.max(s.mass,s.peak);
const horizonUnlocked=s=>owned(s,1,8);
// Inherited research is available immediately; physical phases start only after the local singularity.
const awaitingLocalSingularity=s=>!!s?.originAutoSingularity&&root.OGWide.cmp(s.singularities??0,0)===0;
const radiationAutoUnlocked=s=>!!s?.born&&(s.earlyRadiationAutomation?root.OGWide.cmp(s.singularities??0,0)>0:voidAutomationUnlocked(s,3));
const novaMultiplier=s=>s.trial!==2&&owned(s,1,2)?5:1;
function timeFactors(s){const silent=s.trial===2;return [['timeResearch',!silent&&owned(s,1,3)?1.5:1],['timeBlackhole',s.active&&!awaitingLocalSingularity(s)?spinPower(s).p:1],['timeTrial',s.trial===0?.1:1]]}
// Keep the same physical equations, but do not evaluate unrelated reward
// and display fields when advancing a phase or checking a trigger.
function stageOf(highest){let stage=0;for(const gate of milestones)if(root.OGWide.cmp(highest,gate)>=0)stage++;return stage}
function spinPower(s,stage=stageOf(highestMass(s)),detail=false){
 const silent=s.trial===2;
 const researchSpin=owned(s,2,0)&&!silent?2:1,stageSpin=stage>=6?2:1,extraResearchSpin=owned(s,2,9)&&!silent?2:1;
 const spinB=researchSpin*stageSpin*extraResearchSpin*s.extraSpin;
 const q=Math.max(0,Number(s.swallowed))*spinB/300,spin=typeof s.swallowed==='string'&&!Number.isFinite(q)?1:Number.isFinite(q)?q/(1+q):1;
 const W=root.OGWide,base=3,disk=s.levels[0],spinBonus=4*spin,extra=s.extraPower,research=!silent&&owned(s,1,7)?2:0,trial=s.trials.includes(3)?1:0;
 const raw=()=>typeof disk==='number'?base+disk+spinBonus+extra+research+trial:W.add(disk,base+spinBonus+extra+research+trial);
 const override=s.trial===4?'trial:4':Number.isFinite(s.fixedPower)?'fixedPower':null;
 const p=override==='trial:4'?1:override==='fixedPower'?Math.max(1,s.fixedPower):W.max(1,raw());
 if(!detail)return {spinB,spin,p};
 return {spinB,spin,p,power:{id:'blackhole.power',value:p,operation:'sum',base,minimum:1,raw:raw(),override:override?{id:override,value:p}:null,
 sources:[{id:'IV|item:disk',value:disk},{id:'blackhole.spin',value:spinBonus,coefficient:4},{id:'blackhole.extraPower',value:extra},{id:'IV|research:1:7',value:research,active:!!research},{id:'IV|item:trial:3',value:trial,active:!!trial}]},
 spinDetail:{id:'blackhole.spin',value:spin,scaledSwallowed:q,swallowed:s.swallowed,divisor:300,operation:'product',sources:[{id:'IV|research:2:0',value:researchSpin},{id:'IV|item:stage:5',value:stageSpin},{id:'IV|research:2:9',value:extraResearchSpin},{id:'blackhole.extraSpin',value:s.extraSpin}]}};
}
function powerBreakdown(s,{lateSources=null,distortionReduction=0}={}){
 const d=spinPower(s,undefined,true),W=root.OGWide;
 if(lateSources){
  const total=lateSources.reduce((a,row)=>a+row.value,0)-distortionReduction;
  // Never invent a decomposition for an arbitrary imported/configured
  // extraPower: attach sources only when their aggregate matches the input.
  if(typeof s.extraPower==='number'&&Math.abs(total-s.extraPower)<1e-10){
   const extra=d.power.sources.find(x=>x.id==='blackhole.extraPower');
   const rows=[...lateSources,{id:'VI|distortion:5',value:-distortionReduction}];
   // Group by era, not by insertion order of numerical addends.
   const eras=['A','I','II','III','IV','V','VI','VII','VIII','IX','X'];
   const grouped=new Map();
   for(const row of rows){const era=row.id.split('|')[0];if(!grouped.has(era))grouped.set(era,[]);grouped.get(era).push(row)}
   extra.sections=[...grouped].sort(([a],[b])=>(eras.includes(a)?eras.indexOf(a):eras.length)-(eras.includes(b)?eras.indexOf(b):eras.length)).map(([era,items])=>({era,items}));
   extra.sources=extra.sections.flatMap(x=>x.items);
  }
 }
 return d;
}
function dynamics(s){
 const silent=s.trial===2,highest=highestMass(s),stage=stageOf(highest),{spinB,spin,p}=spinPower(s,stage);
 const r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const active=10+3*s.levels[1]+s.activeBonus+(r1(9)?20:0),dormant=90*.85**s.levels[2];
 const halfLife=s.halfLife*(r2(1)?2:1);
 const growth=s.trial===1?0:root.OGWide.mul(s.k,p,s.massBonus,r2(4)?1.25:1);
 return {stage,highest,spinB,spin,p,active,dormant,halfLife,growth,radiationMultiplier:r2(5)?3:1};
}
function darkMatterMultiplier(s,stage=stageOf(highestMass(s))){
 const silent=s.trial===2;
 return (stage>=4?2:1)*(s.trials.includes(1)?2:1)*(!silent&&owned(s,2,3)?2:1)*(!silent&&owned(s,2,6)?4:1);
}
function upgradeCosts(s){const W=root.OGWide;return [typeof s.levels[0]==='number'?Math.log10(2)+s.levels[0]*Math.log10(4):W.add(Math.log10(2),W.mul(s.levels[0],Math.log10(4))),Math.log10(2)+s.levels[1]*Math.log10(3),Math.log10(3)+s.levels[2]*Math.log10(3)]}
function energyEffects(s,stage=stageOf(highestMass(s))){
 const W=root.OGWide,silent=s.trial===2,r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j),earnedLog=log(s.earned);
 const embrace=r1(0)?(W.layered(s.earned)?W.mul(1.5,W.logValue(W.add(1,s.earned))):1.5*add(0,earnedLog)):0;
 const fixed=[r2(2)?8:0,r2(5)?12:0,r2(8)?20:0],massResearch=r2(10)?W.mul(.05,s.mass):0,accretion=[stage>=5?10:0,stage>=7?15:0],trial=[s.trials.includes(0)?10:0,s.trials.includes(2)?15:0],productionExponent=s.trial===3?.9:1;
 const research=[...fixed,massResearch].reduce((a,b)=>W.add(a,b),embrace);
 const energyBonusRaw=[...accretion,...trial].reduce((a,b)=>W.add(a,b),research);
 const massEffect=W.mul(s.mass,r1(10)?1.25:1,s.trial===1?.5:1);
 return {embrace,research,accretion:accretion[0]+accretion[1],trial:trial[0]+trial[1],energyBonus:W.mul(energyBonusRaw,productionExponent),massEffect,actualMassEffect:W.mul(massEffect,s.massEffectMultiplier??1),productionExponent};
}
function originMultiplier(s,stage=stageOf(highestMass(s))){
 const silent=s.trial===2,r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 return (r1(11)?2:1)*(stage>=8?1.5:1)*(s.trials.includes(4)?1.5:1)*(r2(7)?1.5:1)*(r2(11)?2:1);
}
function residueMultiplier(s){
 const W=root.OGWide;
 return owned(s,1,6)?(W.cmp(s.singularities,20)>=0?3:1+Math.max(0,Number(s.singularities))/10):1;
}
function singularityEnergyFactor(s,peakEnergyLog){
 const W=root.OGWide;
 return horizonUnlocked(s)?W.div(peakEnergyLog,HORIZON_LOG):1;
}
function derive(s){
 const silent=s.trial===2,{stage,highest,spinB,spin,p,active,dormant,halfLife,growth,radiationMultiplier}=dynamics(s);
 const r1=j=>!silent&&owned(s,1,j),r2=j=>!silent&&owned(s,2,j);
 const costs=upgradeCosts(s);
 const W=root.OGWide,e=energyEffects(s,stage);
 return {stage,highest,productionExponent:e.productionExponent,spinB,spin,p,active,dormant,costs,growth,energyBonus:e.energyBonus,embrace:e.embrace,dmMultiplier:darkMatterMultiplier(s,stage),originMultiplier:originMultiplier(s,stage),novaMultiplier:novaMultiplier(s),radiationMultiplier,halfLife,massEffect:W.mul(e.massEffect,e.productionExponent),horizon:horizonUnlocked(s),tau:s.tau*(r1(3)?1.5:1)*(s.trial===0?.1:1),spinStage:spinStages.filter(x=>100*spin>=x).length};
}
// Early, capped-horizon candidate only. Returns null outside the observed regime.
function cappedSingularityReward(s,goldLevel){
 const d=derive(s);
 if(d.horizon||s.trial!==-1||s.energy<Math.log10(Number.MAX_VALUE)||owned(s,1,6)||!Number.isSafeInteger(goldLevel)||goldLevel<0)return null;
 return 3*(1+goldLevel)*d.dmMultiplier;
}
// Adopted IV policy: peak energy is separate from s.peak (peak BLACK HOLE MASS).
const HORIZON_LOG=Math.log10(Number.MAX_VALUE);
function singularityReward(s,goldLevel,peakEnergyLog=s.energy,extraMultiplier=1){
 const W=root.OGWide;
 if(typeof peakEnergyLog==='string'||typeof goldLevel==='string'||typeof extraMultiplier==='string'||typeof s.singularities==='string'||Number.isFinite(goldLevel)&&!Number.isSafeInteger(goldLevel)){
  if(s.trial!==-1||!W.finite(peakEnergyLog)||W.cmp(peakEnergyLog,HORIZON_LOG)<0||W.cmp(goldLevel,0)<0||W.cmp(extraMultiplier,0)<=0)return null;
  const x=singularityEnergyFactor(s,peakEnergyLog);
  const residue=residueMultiplier(s);
  return W.floor(W.mul(3,W.pow(x,3),W.add(1,goldLevel),darkMatterMultiplier(s),residue,extraMultiplier));
 }

 if(s.trial!==-1||!Number.isFinite(peakEnergyLog)||peakEnergyLog<HORIZON_LOG||!Number.isSafeInteger(goldLevel)||goldLevel<0||!Number.isFinite(extraMultiplier)||extraMultiplier<=0)return null;
 const dmMultiplier=darkMatterMultiplier(s),x=singularityEnergyFactor(s,peakEnergyLog);
 const residue=residueMultiplier(s);
 const raw=3*x**3*(1+goldLevel)*dmMultiplier*residue*extraMultiplier;
 // Below safe-integer precision, floor only the final reward. Larger values use log storage.
 return Number.isSafeInteger(Math.floor(raw))?Math.floor(raw):storeLog(Math.log10(3)+3*Math.log10(x)+Math.log10(1+goldLevel)+Math.log10(dmMultiplier)+Math.log10(residue)+Math.log10(extraMultiplier));
}
// Source hint timer: 45s before 50 lifetime Genesis, 2s thereafter. A saturated preset has no original life history.
const timerReached=(seconds,lifeGeneses=null)=>seconds>=(lifeGeneses===null?2:lifeGeneses>=50?2:45)-1e-9;
const SINGULARITY_AUTO_COOLDOWN=1,autoCooldownReached=seconds=>seconds>=SINGULARITY_AUTO_COOLDOWN-1e-9;
function singularityRecommended(s,reward,roundGameSeconds){
 if(reward==null||!(log(reward)>-Infinity))return false;
 const total=s.singularityLayerTotal??s.dm;
 if(s.lifeSingularities===0||!horizonUnlocked(s))return true;
 if(root.OGWide.layered(reward)||root.OGWide.layered(total))return timerReached(roundGameSeconds,s.lifeGeneses??null)||root.OGWide.cmp(reward,root.OGWide.mul(total,.3))>=0;
 return timerReached(roundGameSeconds,s.lifeGeneses??null)||log(reward)>=log(total)+Math.log10(.3)-1e-12;
}
// During an unchanged parent segment, reward is nondecreasing in peak.
 // If even the upper bound cannot meet the 30% branch, only the timer
 // can trigger. The caller must re-evaluate after each state mutation.
function timerOnlyBefore(s,goldLevel,upperPeak){
 if(!s?.born||!Number.isFinite(upperPeak)||upperPeak<HORIZON_LOG)return false;
 const gain=singularityReward(s,goldLevel,upperPeak,s.darkMultiplier??1);
 return gain!==null&&Number.isFinite(log(gain))&&log(gain)<log(s.singularityLayerTotal??s.dm)+Math.log10(.3)-1e-9;
}
// IV owns its eligibility and waiting policy. The coordinator supplies only
// the III gates, gold level, switches and base clock. Predicates never mutate.
function cyclePolicy(state,{challenge,allGatesOpen,goldLevel,initialEnabled,gameEnabled,novaEnabled,timeFlow}){
 const W=root.OGWide;
 // All energy resets restart the same lower-round peak (Dec 10 user test).
 const peak=f=>W.logValue(W.max(1,f?.peak??0));
 const atEnergy=(f,s=state)=>!!s&&!!f&&challenge()===null&&s.trial<0&&W.cmp(peak(f,s),HORIZON_LOG)>=0;
 const reward=(f,s=state)=>atEnergy(f,s)?singularityReward(s,goldLevel(),W.max(HORIZON_LOG,peak(f,s)),s.darkMultiplier??1):null;

 const enabled=(s=state)=>!!s&&(singularityAutoUnlocked(s)?gameEnabled():initialEnabled());
 const followCycle=(s=state)=>!!s?.born&&horizonUnlocked(s);
 const firstPending=()=>false; // Legacy first-recovery flag is not a forced pre-horizon reset.
 const firstAvailable=(f,s=state)=>!!s&&!s.born&&atEnergy(f,s);
 const followPending=()=>false; // Linked nova settles within the singularity transaction; never a future eligibility gate.
 const recommended=(f,at=0,s=state)=>{const gain=reward(f,s);return gain!==null&&singularityRecommended(s,gain,(s.singularityGameAge||0)+at*timeFlow)};
 const ready=(f,at=0,s=state)=>enabled(s)&&reward(f,s)!==null&&autoCooldownReached((s.singularityGameAge||0)+at*timeFlow)&&(W.cmp(s.singularities??0,0)===0||recommended(f,at,s));
 const waitingFirst=(f,s=state)=>!!s&&!s.born&&challenge()===null&&s.trial<0&&allGatesOpen()&&!(firstAvailable(f,s)&&enabled(s));
 const waitingHorizon=(f,s=state)=>firstAvailable(f,s)&&enabled(s)||!!s?.born&&!horizonUnlocked(s)&&challenge()===null&&s.trial<0&&atEnergy(f,s);
 const waiting=(f,s=state)=>!!s&&challenge()===null&&s.trial<0&&(waitingFirst(f,s)||waitingHorizon(f,s)||!!s.born&&horizonUnlocked(s));
 const climbing=(f,s=state)=>!!s?.born&&horizonUnlocked(s)&&waiting(f,s)&&!enabled(s);
 const snapshot=(f,cores,s=state)=>{if(!s)return undefined;const gain=reward(f,s);return {...s,levels:[...s.levels],research1:[...s.research1],research2:[...s.research2],trials:[...s.trials],researchChoices:{...s.researchChoices},energy:W.logValue(W.max(1,f.energy)),energyPeak:peak(f,s),cores:storeLog(W.logValue(cores)),reward:gain??'0',recommended:gain!==null&&singularityRecommended(s,gain,s.singularityGameAge||0)}};
 return Object.freeze({peak,atEnergy,reward,recommended,enabled,followCycle,firstPending,firstAvailable,followPending,ready,waitingFirst,waitingHorizon,waiting,climbing,snapshot});
}
const trialGoals=data.trials.map(t=>t.goal),trialMass=data.trials.map(t=>t.recommendationMass??0);
function trialAvailable(s,i,challenge=null){return !!s?.born&&Number.isInteger(i)&&i>=0&&i<trialGoals.length&&s.trial<0&&challenge===null&&(i<2||horizonUnlocked(s))&&(i!==2||s.trials.includes(0))&&(i!==3||s.trials.includes(1))&&(i!==4||s.trials.includes(2)&&s.trials.includes(3))}
function trialRecommended(s,i,challenge,peakEnergy){return trialAvailable(s,i,challenge)&&!s.trials.includes(i)&&root.OGWide.cmp(highestMass(s),trialMass[i])>=0&&peakEnergy>=data.trials[i].recommendationEnergy}
 function recommendedTrial(s,challenge,peakEnergy){return trialGoals.findIndex((g,i)=>trialRecommended(s,i,challenge,peakEnergy))}
function settleSingularity(s,gain,cores,followedWait){
 const W=root.OGWide,wasBorn=s.born,age=s.singularityGameAge||0;
 s.cores=storeLog(W.logValue(cores));feed(s);
 s.dm=W.layered(s.dm)||W.layered(gain)?String(W.add(s.dm,gain)):storeLog(add(log(s.dm),log(gain)));s.earned=W.layered(s.earned)||W.layered(gain)?String(W.add(s.earned,gain)):storeLog(add(log(s.earned),log(gain)));s.singularities=W.intAdd(s.singularities,1);if(s.singularityLayerTotal!=null)s.singularityLayerTotal=String(W.add(s.singularityLayerTotal,gain));if(s.lifeSingularities!=null)s.lifeSingularities=W.intAdd(s.lifeSingularities,1);s.born=true;
 s.bestSingularityGameTime=wasBorn?(s.bestSingularityGameTime==null?age:Math.min(age,s.bestSingularityGameTime)):null;
 s.singularityGameAge=0;s.followNovaCycle=horizonUnlocked(s);s.firstAutoNovaPending=false;s.novaSinceSingularity=0;s.energyPeak=0;s.energy=1;
}
function redefine(s){if(!s?.born||log(s.dm)<3||!s.research2.some(j=>j>=4&&j<=7))return false;s.dm=storeLog(sub(log(s.dm),3));s.research2=s.research2.filter(j=>j<4||j>7);s.researchChoices={};return true}
// Lower-layer reset flags only; the shared parent scheduler owns the actual reset.
function singularityRetention(s){return {stars:owned(s,1,1),elements:owned(s,1,5),dustFraction:.01,feedRemainingCores:true}}
// Source OGEngine function_390: fraction of the post-Supernova wallet; no rounding.
const AUTO_FEED_FRACTION=0.1,AUTO_FEED_STOP_SPIN=0.999;
function autoFeedAmount(s,coreBalance){
 if(spinPower(s).spin>=AUTO_FEED_STOP_SPIN)return '0';
 if(root.OGWide.layered(coreBalance))return String(root.OGWide.mul(coreBalance,AUTO_FEED_FRACTION));
 const gain=log(coreBalance);
 // Fractional cores are valid; the source subtracts the exact share.
 return Number.isFinite(gain)?storeLog(gain+Math.log10(AUTO_FEED_FRACTION)):'0';
}
// Manual, automatic and singularity feeding use log10(1 + amount) per event.
function feedCredit(amount){const W=root.OGWide;return W.logValue(W.add(1,amount))}
function captureCores(s,amount){
 const W=root.OGWide;if(!W.finite(amount)||W.cmp(amount,0)<=0)return false;
 const n=feedCredit(amount);s.swallowed=typeof n==='string'||typeof s.swallowed==='string'?W.add(s.swallowed,n):s.swallowed+n;s.feeds=W.intAdd(s.feeds,1);return true;
}
function feed(s){if(!captureCores(s,s.cores))return false;s.cores='0';return true}
// The dial uses the full duration of the current phase, including any extensions.
function phaseTotal(s,d=derive(s)){return Math.max(1e-12,s.remaining,s.phaseDuration??(s.active?d.active:d.dormant))}
function phaseProgress(s,d=derive(s)){const remaining=Math.max(0,Math.min(100,100*s.remaining/phaseTotal(s,d)));return s.active?remaining:100-remaining}
function beginPhase(s,active,d=dynamics(s)){s.active=active;s.remaining=active?d.active:d.dormant;s.phaseDuration=s.remaining}
function adjustPhase(s,delta,d=derive(s)){const total=phaseTotal(s,d);s.remaining=Math.max(0,s.remaining+delta);s.phaseDuration=Math.max(s.remaining,1e-12,total+delta)}
function burst(s){if(!(s.radiation>=1))return false;let d=derive(s),extension=s.radiation/4;if(!s.active)beginPhase(s,true,d);adjustPhase(s,extension,d);s.radiation=0;return true}
function massLogDelta(rate,elapsedProductionSeconds){return root.OGWide.mul(rate,elapsedProductionSeconds)}
function massTickDelta(s){const d=derive(s);return s.active&&!awaitingLocalSingularity(s)?massLogDelta(d.growth,d.tau*MASS_TICK_SECONDS):0}
// Event-based calculator integrates the same rate continuously; the 50 ms mass-only helper is available for the future shared tick scheduler.
function advance(s,seconds){if(awaitingLocalSingularity(s))return 0;let time=Math.max(0,seconds)*derive(s).tau;let count=0;while(time>1e-8&&count++<20000){let d=derive(s),dt=Math.min(time,Math.max(0,s.remaining));s.phaseDuration=phaseTotal(s,d);const gate=milestones[d.stage];if(s.active&&root.OGWide.cmp(d.growth,0)>0&&gate!==undefined&&root.OGWide.cmp(gate,s.mass)>0){const toGate=Number(root.OGWide.div(root.OGWide.sub(gate,s.mass),d.growth));if(toGate>1e-10)dt=Math.min(dt,toGate)}let decay=Math.exp(-Math.LN2*dt/d.halfLife);s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));if(s.active)s.mass=root.OGWide.add(s.mass,massLogDelta(d.growth,dt));s.peak=root.OGWide.max(s.peak,s.mass);s.remaining-=dt;time-=dt;if(s.remaining<=1e-8){beginPhase(s,!s.active)}}return time}
const researchCosts=data.costs, researchGates=data.gates;
 const normalizeResearchChoices=value=>Object.fromEntries([0,1].filter(k=>Number.isInteger(value?.[k])&&value[k]>=4+2*k&&value[k]<=5+2*k).map(k=>[k,value[k]]));
// Research I is four vertical chains, each of three research nodes.
const researchPrerequisite=(i,j)=>i===1&&Number.isInteger(j)&&j>=4&&j<12?j-4:null;
function canResearch(s,i,j,balance=log(s.dm)){const list=i===1?s.research1:s.research2, cost=researchCosts[i-1]?.[j],gate=researchGates[i-1]?.[j];return cost!=null&&!list.includes(j)&&root.OGWide.cmp(highestMass(s),gate)>=0&&(researchPrerequisite(i,j)===null||list.includes(researchPrerequisite(i,j)))&&(i!==2||j<4||j>7||!list.includes(j%2===0?j+1:j-1))&&balance>=Math.log10(cost)-1e-12}
function buyResearch(s,i,j){if(!canResearch(s,i,j))return false;const before=derive(s),cost=researchCosts[i-1][j];s.dm=root.OGWide.layered(s.dm)?String(root.OGWide.sub(s.dm,cost)):storeLog(sub(log(s.dm),Math.log10(cost)));(i===1?s.research1:s.research2).push(j);if(i===2&&j>=4&&j<=7){s.researchChoices??={};s.researchChoices[j<6?0:1]=j}const after=derive(s);if(s.active&&after.active!==before.active)adjustPhase(s,after.active-before.active,before);return true}
// Initial simulator buying yields independently to the original e1/e2 automation.
function purchaseAutomation(s,a){
 const h=highestMass(s),W=root.OGWide,initial=!!a?.initialBuy;
 return {upgrades:voidAutomationUnlocked(s,0)&&(W.cmp(h,1)>=0?!!a?.upgrades:initial),research:voidAutomationUnlocked(s,0)&&(W.cmp(h,2)>=0?!!a?.research:initial)};
}
function automate(s,a){if(!s.born||!a)return false;let changed=false;const buy=purchaseAutomation(s,a);
 if(buy.upgrades){
  const W=root.OGWide;
  for(let n=0;n<1000;n++){
   const costs=upgradeCosts(s),eligible=[0,1,2].filter(i=>i===0||s.levels[i]<10),firsts=s.levels.some(OGPurchaseMath.first)?eligible.filter(i=>OGPurchaseMath.first(s.levels[i])&&W.cmp(log(s.dm),costs[i])>=0):[],i=(firsts.length?firsts:eligible).sort((i,j)=>W.cmp(costs[i],costs[j]))[0];
   if(i===0&&s.levels[1]>=10&&s.levels[2]>=10&&(W.layered(s.dm)||typeof costs[0]==='string'||log(s.dm)-costs[0]>500)){
    const b=OGPurchaseMath.precise(s.dm,[{value:W.mul(2,W.integerPow(4,s.levels[0])),node:{factor:4},paid:true}]);
    if(b&&W.cmp(b.counts[0],0)>0){s.levels[0]=W.intAdd(s.levels[0],b.counts[0]);s.dm=String(b.energy);changed=true}
    break;
   }
   if(!buyUpgrade(s,i))break;changed=true;
  }
 }
 if(buy.research)for(let n=0;n<24;n++){const picks=[],balance=log(s.dm);for(let i=1;i<=2;i++)for(let j=0;j<12;j++)if((i===1||j<4||j>7||s.researchChoices?.[j<6?0:1]===j)&&canResearch(s,i,j,balance))picks.push([i,j,researchCosts[i-1][j]]);picks.sort((a,b)=>a[2]-b[2]);if(!picks.length||!buyResearch(s,...picks[0].slice(0,2)))break;changed=true}
 if(!awaitingLocalSingularity(s)&&voidAutomationUnlocked(s,0)&&((s.earlyRadiationAutomation&&radiationAutoUnlocked(s)?a.burst&&s.radiation>=1:a.fastBurst?s.radiation>=1:a.burst&&radiationAutoUnlocked(s)&&s.radiation>=Math.max(1,a.burstThreshold??s.burstThreshold??30)))){if(burst(s))changed=true}return changed}
function fastBurstDelay(s,phaseFlow){if(!s.born||awaitingLocalSingularity(s)||s.active||s.radiation>=1)return Infinity;const d=dynamics(s),k=Math.LN2/d.halfLife,eq=d.radiationMultiplier/k;if(eq<=1||phaseFlow<=0)return Infinity;return Math.log1p((1-s.radiation)/(eq-1))/k/phaseFlow}
function advanceShared(s,seconds,phaseFlow,productionFlow){
 if(!s.born||awaitingLocalSingularity(s)||seconds<=0)return;const W=root.OGWide;let left=seconds,guard=0;const baseProductionFlow=W.div(productionFlow,s.active?spinPower(s).p:1);
 while(left>1e-10&&guard++<10000){const d=dynamics(s);s.phaseDuration=phaseTotal(s,d);const span=Math.min(left,Math.max(0,s.remaining)/phaseFlow),dt=span*phaseFlow,decay=Math.exp(-Math.LN2*dt/d.halfLife);
  s.radiation=s.radiation*decay+(s.active?0:d.radiationMultiplier*d.halfLife/Math.LN2*(1-decay));
  // Shared 50 ms base-universe grid; remainder stored in base seconds.
  const sum=(s.massTickCarry||0)+dt, ticks=Math.floor((sum+1e-9)/MASS_TICK_SECONDS);s.massTickCarry=Math.max(0,sum-ticks*MASS_TICK_SECONDS);
  if(s.active)s.mass=W.add(s.mass,massLogDelta(W.mul(W.div(d.growth,W.max(1,d.p)),W.div(baseProductionFlow,phaseFlow),d.p),ticks*MASS_TICK_SECONDS));
  s.peak=root.OGWide.max(s.peak,s.mass);s.remaining-=dt;left-=span;
  if(s.remaining<=1e-8){beginPhase(s,!s.active);continue}
 }
 // Parent scheduler limits segments to phase transitions; tick-alignment overshoot is integrated under the new phase.
}
function effects(s){
 const d=dynamics(s),W=root.OGWide,e=energyEffects(s,d.stage),silent=s.trial===2,r1=j=>!silent&&owned(s,1,j);
 return {energyFactors:[['research',W.fromLogValue(e.research)],['accretion',W.from(e.accretion)],['trial',W.from(e.trial)],['mass',W.fromLogValue(e.actualMassEffect)]],timeFactors:timeFactors(s),speedFactors:[['research',r1(4)?W.add(1,W.logValue(W.add(1,s.singularities))):1]],novaRewardMultiplier:novaMultiplier(s),productionExponent:e.productionExponent,energyHardCap:horizonUnlocked(s)?null:Number.MAX_VALUE};
}
function buyUpgrade(s,i){const W=root.OGWide,d=dynamics(s),costs=upgradeCosts(s),balance=log(s.dm);if(W.layered(s.dm)||typeof costs[i]==='string'){if(i!==0&&s.levels[i]>=10)return false;const price=W.fromLogValue(costs[i]);if(W.cmp(s.dm,price)<0||W.layered(price)&&W.cmp(s.dm,price)===0)return false;s.dm=String(W.sub(s.dm,price));s.levels[i]=W.intAdd(s.levels[i],1);const next=dynamics(s);if(i===1&&s.active)adjustPhase(s,next.active-d.active,d);if(i===2&&!s.active)adjustPhase(s,next.dormant-d.dormant,d);return true}return root.OGProgression.purchase({allowed:i===0||s.levels[i]<10,balance,cost:costs[i],compare:(a,b)=>a>=b-1e-10?1:-1,subtract:(a,b)=>storeLog(sub(a,b)),commit:v=>{s.dm=v;s.levels[i]++;const next=dynamics(s);if(i===1&&s.active)adjustPhase(s,next.active-d.active,d);if(i===2&&!s.active)adjustPhase(s,next.dormant-d.dormant,d)}})}
const api={powerBreakdown,energyEffects,originMultiplier,residueMultiplier,singularityEnergyFactor,spinPower,dynamics,upgradeCosts,darkMatterMultiplier,cyclePolicy,trialGoals,trialMass,trialAvailable,trialRecommended,normalizeResearchChoices,recommendedTrial,settleSingularity,redefine,highestMass,horizonUnlocked,awaitingLocalSingularity,radiationAutoUnlocked,novaMultiplier,timeFactors,singularityAutoUnlocked,voidAutomationUnlocked,MASS_GROWTH_NATURAL,MASS_GROWTH_LOG10,MASS_TICK_SECONDS,massTickDelta,massLogDelta,milestones,spinStages,defaults,log,fmt,storeLog,add,sub,derive,cappedSingularityReward,HORIZON_LOG,singularityReward,singularityRecommended,timerReached,autoCooldownReached,SINGULARITY_AUTO_COOLDOWN,timerOnlyBefore,singularityRetention,AUTO_FEED_FRACTION,AUTO_FEED_STOP_SPIN,autoFeedAmount,feedCredit,captureCores,feed,burst,phaseTotal,phaseProgress,fastBurstDelay,advance,advanceShared,effects,purchaseAutomation,automate,buyResearch,canResearch,researchPrerequisite,researchCosts,researchGates,buyUpgrade};
root.OGBlackHole=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
};
globalThis.OGInstallBlackHole();

;
/* III: research model; cap gates and independently resumable lower production. */
globalThis.OGInstallSupernova=function(){
'use strict';
const W=OGWide;
if(!globalThis.OGSupernovaProgression&&typeof require==='function')require('./supernova-progression.js');
const {milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,progressTimeFlow,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,challengeRecommended,rewardAt,startingDust,coreBoost,costs,effects,maxLevel,elementLock,synthesize,initial,lowerOptions}=OGSupernovaProgression;
const isEarlyUniverse=({universeMode,startPreset,route}={})=>!!route||universeMode==='primordial'||['primordial','full-map','start'].includes(startPreset);
// Explicit timeFlow is an external clock for controlled replay tests; only the default is scoped.
// The primordial universe ends at the first Genesis. This is a read-only
// threshold, not the V+ runtime or a source of production bonuses.
function primordialGenesis(frame){
 const requirementLog=1000,peak=W.max(W.max(frame?.peak??0,frame?.prePurchaseEnergy??0),frame?.totalPeak??0);
 const progress=Math.max(0,Math.min(1,Number(W.div(W.logValue(W.max(1,peak)),requirementLog))));
 return {requirementLog,progress,ready:progress>=1&&frame?.challenge==null&&!(frame?.blackhole?.trial>=0)};
}
const defaultBaseFlow=({universeMode,startPreset,route,lateProfile}={})=>universeMode==='normal'||['normal-full','normal-inherited','normal-nature'].includes(startPreset)||lateProfile?1:2.53;
function simulate({seconds=300,timeFlow,capStart=50,growth=1.02,achievements=0,achievementMultiplier=1,achievementEffects=null,policy='cap',autoElements=true,factoryElements=false,autoChallenges=true,gameNova=true,automation=null,autoCollapse=true,autoStars=true,fromStart=false,startPreset=null,universeMode=null,resume=null,resetFrom=null,initialState=null,higherEffects=null,stopCondition=null,stopEnergyLog=null,fastTiming=true,acceleratedCycles=false,onCycleAnchor=null,finishSegment=false,compact=false,routeSampleSeconds=0,manual=null,manualPurchases=[],manualResets=[],onPurchaseBoundary=null,route=null,blackholeEnabled=!!automation?.blackhole,blackholeInitial=null,researchChoices=null}={}){
 timeFlow??=defaultBaseFlow({universeMode,startPreset,route});
 if(isEarlyUniverse({universeMode,startPreset,route})){higherEffects=null;achievements=0;achievementMultiplier=1;achievementEffects=OGOrbitProduction.normalizeAchievement();}
 else achievementEffects=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});
 const points=[],events=[],prev=resume||{...initial({capStart,fromStart,startPreset}),...initialState},state={...prev,totalEarnedDust:W.max(0,prev.totalEarnedDust??prev.earned??0),totalPeak:W.max(prev.totalPeak??0,prev.peak??0),totalCollapses:prev.totalCollapses??prev.rounds??0,lifeBestCollapseLog:prev.lifeBestCollapseLog??(fromStart?0:null),collapseLayerTotal:prev.collapseLayerTotal??0,levels:{...prev.levels},completedChallenges:[...prev.completedChallenges],starNodes:[...(prev.starNodes??prev.nodes??nodes)],starPrevious:[...(prev.starPrevious??prev.previous??nodes)]};
 state.totalSingularities=prev.totalSingularities??prev.blackhole?.singularities??blackholeInitial?.singularities??0;
 state.lifeSingularities=prev.lifeSingularities??prev.blackhole?.lifeSingularities??blackholeInitial?.lifeSingularities??state.totalSingularities;
 // Primordial is a universe preset, not a fresh lifetime save. Its career prerequisite is already satisfied.
 if(isEarlyUniverse({universeMode,startPreset,route}))state.lifeSingularities=W.max(1,state.lifeSingularities);
 const BH=globalThis.OGBlackHole,ivEnabled=!route&&!!BH&&(blackholeEnabled||!!prev.blackhole?.born);
 const bh=ivEnabled?{...BH.defaults(),born:false,energyPeak:0,singularityGameAge:0,bestSingularityGameTime:null,novaSinceSingularity:0,trialGameAge:0,...blackholeInitial,...prev.blackhole}:null;
 if(bh){if(fromStart&&state.lifeBestCollapseLog!==null){bh.lifeGeneses??=0;bh.lifeSingularities??=state.lifeSingularities;bh.singularityLayerTotal??='0';}if(isEarlyUniverse({universeMode,startPreset,route}))bh.lifeSingularities=state.lifeSingularities;bh.levels=[...bh.levels];bh.research1=[...bh.research1];bh.research2=[...bh.research2];bh.trials=[...bh.trials];bh.researchChoices=BH.normalizeResearchChoices(researchChoices??bh.researchChoices);bh.baseMassBonus=bh.baseMassBonus??bh.massBonus??1;}
 const ivAuto={...automation?.blackhole,fastBurst:!!automation?.initial?.fastBurst,initialBuy:!!automation?.initial?.blackholeBuy};
 const bhEffects=()=>bh?bh.born?BH.effects(bh):BH.horizonUnlocked(bh)?null:{energyHardCap:Number.MAX_VALUE}:null;
 const combinedEffects=()=>{const b=bhEffects(),a=higherEffects;if(!b)return a;if(!a)return b;return {...a,...b,energyFactors:[...(a.energyFactors||[]),...(b.energyFactors||[])],timeFactors:[...(a.timeFactors||[]),...(b.timeFactors||[])],speedFactors:[...(a.speedFactors||[]),...(b.speedFactors||[])],novaRewardMultiplier:W.mul(a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:a.energyHardCap==null?(b.energyHardCap??null):b.energyHardCap==null?a.energyHardCap:W.cmp(a.energyHardCap,b.energyHardCap)<=0?a.energyHardCap:b.energyHardCap}};
 const updateMassBonus=()=>{if(bh)bh.massBonus=W.mul(bh.baseMassBonus,OGSupernovaProgression.effectOf(state.levels,'U'))};
 updateMassBonus();
 let novaStart=-(prev.novaAge||0),novaGameAgeBase=prev.novaGameAge??(prev.novaAge||0)*timeFlow,novaGameAnchor=0;state.bestNovaGameTime=prev.bestNovaGameTime??(prev.bestNovaTime==null?null:prev.bestNovaTime*timeFlow);
 // The cycle timer uses base game time, independent of production/cap bonuses. Real age remains for resume.
 const novaGameAgeAt=t=>Math.max(0,novaGameAgeBase+baseSpan(t-novaGameAnchor));
 // Only a completed supernova writes a permanent milestone record.
 state.milestoneRecord=state.record;
 let lower=resume?{...resume}:null,time=0,limit=false,halt='',acceleratedPeak=0,acceleratedCount=0;
 const baseStep=OrbitalModel.dt/timeFlow,requestedTicks=Math.floor(Math.max(0,seconds)/baseStep+1e-10);let elapsedTicks=0;const baseSpan=seconds=>Math.round(seconds/baseStep)*OrbitalModel.dt;let capBase=OGSupernovaProgression.capRawOf(state),capTime=0,waiting=resume?.waiting||false;
 const clockFactors=()=>[...(higherEffects?.timeFactors||[]),...(bh?.born?BH.timeFactors(bh):[])];
 const productionFlow=factors=>W.mul(1,state.challenge!==7&&state.starNodes.includes(28)?1.25:1,OGSupernovaProgression.effectOf(state.levels,'Ar'),state.completedChallenges.includes(5)?1.2:1,factors.reduce((v,[,x])=>W.mul(v,x),1));
 const flow=factors=>W.mul(timeFlow,productionFlow(factors));
 // Integrate the independent nova progress clock at each segment.
 const initialFactors=clockFactors();
 let capFlow=progressTimeFlow(productionFlow(initialFactors),initialFactors);
 // Challenge persistence clock follows base game time, not production multipliers.
 let challengeAgeBase=prev.challengeGameAge??0,challengeAnchor=0;
 const challengeAgeAt=t=>state.challenge===null?0:Math.max(0,challengeAgeBase+baseSpan(t-challengeAnchor));
 const goalAt=t=>challengeGoalExponent(state.challenge,challengeAgeAt(t));
 const resetChallengeClock=()=>{challengeAgeBase=0;challengeAnchor=time};
 const rawCap=t=>{const base=Math.max(40,capBase),top=nextGate(state.completedChallenges)+16;return base>=top?base:capAt(baseSpan(t-capTime),capFlow,base,growth,top)};
 const cap=t=>Math.max(50,Math.min(nextGate(state.completedChallenges),rawCap(t)));
 const reserve=t=>Math.max(0,rawCap(t)-cap(t));
 const advanceCap=()=>{capBase=rawCap(time);capTime=time;state.cap=cap(time);state.capRaw=rawCap(time);state.capReserve=reserve(time)};

 const lowerOpts=()=>({...lowerOptions(state,{automation,timeFlow,achievements,achievementMultiplier,achievementEffects,higherEffects:combinedEffects()}),dustCeiling:offset=>cap(time+offset),collapseHistory:state.lifeBestCollapseLog===null?null:{lifeCollapses:Number(state.totalCollapses),lifeBestCollapseLog:state.lifeBestCollapseLog,completed:state.completedChallenges.length,novaUnlocked:unlocked('nova')},collapseLayerTotal:state.collapseLayerTotal});
 const child=OGProgression.childDriver(OrbitalModel.simulate,lowerOpts);
 // All new/reset production rounds start with the same base energy.
 const syncPeak=f=>{if(bh){
  const peak=W.logValue(W.max(1,f?.peak??0)),age=f?.roundGameTime??0;
  if(W.cmp(peak,BH.HORIZON_LOG)<0)bh.horizonAt=null;
  else if(bh.horizonAt==null||age<bh.horizonAt)bh.horizonAt=age;
  bh.energyPeak=peak;bh.energy=W.logValue(W.max(1,f?.energy??0));
 }return f};
 const reset=()=>syncPeak(child.reset(lower??resetFrom));
 // Full late profile: directly observed across nova and singularity, not Genesis/Freeze.
 const higherResetUpgrades=()=>higherEffects?.retainOrbitUpgradesOnHigherReset?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
 const novaReward=(peak,ceiling,record=state.milestoneRecord)=>ceiling<40||W.cmp(peak,1e40)<0?0:rewardAt(peak,ceiling,record,state.levels,state.starNodes,OGOrbitProduction.novaMultiplier(achievementEffects,higherEffects?.novaRewardMultiplier??1,bh?.born?BH.novaMultiplier(bh):1));
 const iv=BH?.cyclePolicy(bh,{challenge:()=>state.challenge,allGatesOpen:()=>gates.every((_,i)=>state.completedChallenges.includes(i)),goldLevel:()=>state.levels.Au||0,initialEnabled:()=>!!automation?.initial?.singularity,gameEnabled:()=>!!ivAuto.singularity,novaEnabled:()=>autoNova(),timeFlow});
 const ivPeak=iv?.peak??(f=>W.log(W.max(1,f?.peak??0)));
 const ivReward=iv?.reward??(()=>null),ivReady=iv?.ready??(()=>false);
 const firstNovaPending=iv?.firstPending??(()=>false);
 // Recommendation and reward use the effective peak; a wait condition uses the current energy separately.
 const novaPeak=f=>f?.peak??0;
 const novaCycleOpen=b=>!!b?.born&&BH.horizonUnlocked(b)&&W.cmp(b.singularities??0,0)>0&&W.cmp(b.novaSinceSingularity??0,1)<0;
 const novaWaitContext=(f,b)=>{
  if(!b||!f||state.challenge!==null||b.trial>=0)return null;
  const peak=ivPeak(f,b),currentEnergyLog=W.logValue(W.max(1,f.energy??0)),roundGameAge=f.roundGameTime??0,breached=BH.horizonUnlocked(b),localSingularities=Number(b.singularities??0),novaSinceSingularity=Number(b.novaSinceSingularity??0),canSingularity=W.cmp(peak,BH.HORIZON_LOG)>=0;
  return {breached,localSingularities,novaSinceSingularity,singularityAutoOff:BH.singularityAutoUnlocked(b)&&!iv.enabled(b),novaFirst:false,canSingularity,nearHorizon:!breached&&!canSingularity&&W.cmp(peak,BH.HORIZON_LOG-3)>=0,roundHorizon:canSingularity,roundGameAge,horizonAt:b.horizonAt,currentEnergyLog,singularityRecommended:breached&&localSingularities>0&&novaSinceSingularity<1&&canSingularity&&W.cmp(currentEnergyLog,BH.HORIZON_LOG)<0&&iv.recommended(f,0,b)};
 };
 const waitCode=(ctx,automatic)=>ctx?OGSupernovaProgression.novaWaitCode(automatic?ctx:{...ctx,singularityAutoOff:false}):0;
 const waitForSingularity=(f,b=bh)=>waitCode(novaWaitContext(f,b),true)!==0;
 const novaDecision=(f,at,b,automatic,gain,hold)=>{
  if(!f||state.challenge!==null||b?.trial>=0||W.cmp(gain,1)<0)return false;
  if(b?.born&&BH.horizonUnlocked(b)&&W.cmp(b.singularities??0,0)>0)
   return OGSupernovaProgression.novaOptimalAfterBreach({peak:novaPeak(f),cap:cap(at),gameAge:novaGameAgeAt(at),gain,localSingularities:Number(b.singularities),novaSinceSingularity:Number(b.novaSinceSingularity??0),waitCode:hold,singularityGameAge:b.singularityGameAge??0,currentEnergyLog:W.logValue(W.max(1,f.energy??0)),automatic});
  return hold===0&&OGSupernovaProgression.novaOptimalBeforeBreach({peak:novaPeak(f),cap:cap(at),gameAge:novaGameAgeAt(at),roundGameAge:f.roundGameTime??0,record:state.record,lifeCount:state.record>=40?W.max(1,state.novaCount):state.novaCount,gain,cumulative:state.earnedCores??0,automatic});
 };
 const novaAtRecommendation=(f,at=time,b=bh)=>{
  if(!f||state.challenge!==null||b?.trial>=0)return false;
  const gain=novaReward(novaPeak(f),cap(at));return W.cmp(gain,1)>=0&&novaDecision(f,at,b,true,gain,waitCode(novaWaitContext(f,b),true));
 };
 const enrich=(f,offset,b=bh)=>{const at=offset+f.time,c=cap(at),mr=state.milestoneRecord,gain=novaReward(f.peak,c,mr),ctx=W.cmp(gain,1)>=0?novaWaitContext(f,b):null,hold=waitCode(ctx,true),manualHold=ctx?.singularityAutoOff?waitCode(ctx,false):hold;return {...f,time:at,starNodes:[...state.starNodes],starPrevious:[...state.starPrevious],cores:state.cores,earnedCores:state.earnedCores??0,record:state.record,milestoneRecord:mr,cap:c,capRaw:rawCap(at),capFloor:state.capFloor??0,capReserve:reserve(offset+f.time),nextGate:nextGate(state.completedChallenges),novaReward:gain,capReward:novaReward(10**c,c,mr),novaCount:state.novaCount,lifeSingularities:state.lifeSingularities,totalCollapses:state.totalCollapses,lifeBestCollapseLog:state.lifeBestCollapseLog,novaAge:Math.max(0,offset+f.time-novaStart),bestNovaTime:state.bestNovaTime??null,novaGameAge:novaGameAgeAt(offset+f.time),bestNovaGameTime:state.bestNovaGameTime??null,atCap:atMovingGate(novaPeak(f),c),novaRecommended:novaDecision(f,at,b,false,gain,manualHold),autoNovaRecommended:novaDecision(f,at,b,true,gain,hold),autoNovaHoldCode:autoNova()?(state.challenge!==null?1:b?.trial>=0?2:hold):0,manualNovaHoldCode:manualHold,...(b||state.totalSingularities?{totalSingularities:state.totalSingularities}:{}),...(b?{initialSingularityAvailable:iv.firstAvailable(f,b),firstAutoNovaPending:iv.firstPending(b),waitingSingularity:hold!==0,waitingFirstSingularity:hold===4,waitingHorizon:[4,5,6,10].includes(hold),followNovaPending:novaCycleOpen(b),climbingGenesis:hold===8,darkMatter:Number(b.dm)<1e300?Number(b.dm):b.dm,blackhole:iv.snapshot(f,state.cores,b)}:{}),waiting,challenge:state.challenge,challengeGameAge:challengeAgeAt(at),challengeGoalExponent:goalAt(at),completedChallenges:[...state.completedChallenges],levels:{...state.levels},coreBoost:coreBoost(state.cores,state.levels,state.record)}};
 const event=(kind,extra={})=>events.push({time,kind,...extra});
 const useInitialFallback=automation?.initialFallback;const unlocked=kind=>OrbitalModel.automationUnlocked(kind,state.milestoneRecord,state.starNodes,0,state.novaCount);const autoNova=()=>!route&&(unlocked('nova')?gameNova:policy==='cap');const collapseEnabled=()=>useInitialFallback?(unlocked('collapse')?automation.collapse:autoCollapse):autoCollapse;const starsEnabled=()=>route?false:useInitialFallback?(unlocked('stars')?automation.stars:autoStars):autoStars;const elementsEnabled=()=>route?false:useInitialFallback?(unlocked('elements')?autoElements:factoryElements):factoryElements||(autoElements&&unlocked('elements'));
 // Source PrestigeCondition: suppress auto-collapse as soon as Nova is actually available, regardless of the Auto-Nova switch.
 const waitForNova=(f=lower)=>!!f&&!route&&state.challenge===null&&!(bh?.trial>=0)&&W.cmp(novaReward(novaPeak(f),cap(time)),1)>=0;
 const autoNovaReady=(f,at=time)=>autoNova()&&novaAtRecommendation(f,at);
 if(!collapseEnabled()||!waitForNova())waiting=false;
 // A case supplies only collapse thresholds and ordered manual purchases. Production stays in this loop.
 const routeStage=()=>route?.[state.rounds];
 const routeReady=f=>{const r=routeStage();return !!r&&W.cmp(f.reward,r.minimumReward??1)>=0&&W.cmp(W.add(f.dust,f.reward),r.bought.reduce((sum,i)=>sum+OG_STAR_DATA.cost[i],0))>=0;};
 const buyStars=()=>{if(!starsEnabled()||state.challenge===7)return false;let changed=false,pick;while((pick=OrbitalModel.nextStar({nodes:state.starNodes}))&&W.cmp(state.dust,pick.cost)>=0){state.dust=W.sub(state.dust,pick.cost);state.starNodes.push(pick.i);changed=true}if(changed&&lower)lower={...lower,nodes:[...state.starNodes],dust:state.dust};return changed;};
 // Reset transactions are shared by manual, automatic, case and challenge paths.
 const creditCollapse=()=>{
  const gain=lower.reward;
  state.bestCollapseGameTime=OrbitalModel.bestCollapseTime(lower);
  state.dust=W.add(lower.dust,gain);state.earned=W.add(lower.earned,gain);state.totalEarnedDust=W.add(lower.totalEarnedDust,gain);
  state.collapseLayerTotal=W.add(lower.collapseLayerTotal??state.collapseLayerTotal,gain);state.rounds=W.intAdd(lower.rounds,1);state.totalCollapses=W.intAdd(state.totalCollapses,1);if(state.lifeBestCollapseLog!==null)state.lifeBestCollapseLog=Math.max(state.lifeBestCollapseLog,OGSourcePrestige.effectiveLog(W.log(lower.peak)));return gain;
 };
 const collapse=()=>{
  const gain=creditCollapse();buyStars();state.starPrevious=[...state.starNodes];
  const kept=(milestoneEffects(state.milestoneRecord).retainUpgrades||state.starNodes.includes(13))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  lower=syncPeak(child.reset(lower,{retained:kept}));waiting=false;event('collapse',{gain});return gain;
 };
 const purchaseRouteStars=stage=>{const purchased=[];for(const i of stage.bought){const q=OrbitalModel.manualAction(lower,'star',i);if(!q)throw Error('Invalid scripted star purchase: '+i);lower=q;state.starNodes=[...q.nodes];state.dust=q.dust;purchased.push(i);event('star',{node:i})}lower=child.resume(lower);return purchased};
 // Cost and level limit evaluated once per eligible candidate. Stable first-min selection.
 const autoBuy=()=>{if(elementsEnabled())OGSupernovaProgression.buyElements(state)};
 const nova=()=>{if(!lower||state.challenge!==null||bh?.trial>=0)return false;const gain=novaReward(lower.peak,cap(time));if(W.cmp(gain,1)<0)return false;const settlementEnergy=lower.peak,oldMilestones=milestoneEffects(state.milestoneRecord);advanceCap();buyStars();/* Inheritance is decided using the record BEFORE this settlement. */if(!oldMilestones.retainStars&&!(bh?.born&&bh.research1.includes(1))){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];state.record=Math.max(state.record,milestoneProgress(settlementEnergy,cap(time)));state.milestoneRecord=state.record;state.cores=W.add(state.cores,gain);state.earnedCores=W.floor(W.add(state.earnedCores??0,gain));if(bh?.born){bh.novaSinceSingularity=W.intAdd(bh.novaSinceSingularity,1);if(ivAuto.feed&&BH.voidAutomationUnlocked(bh,1)){const amount=W.fromLogValue(W.logValue(BH.autoFeedAmount(bh,state.cores))),fed=W.cmp(state.cores,amount)<0?state.cores:amount;if(BH.captureCores(bh,fed)){state.cores=W.sub(state.cores,fed);event('autoFeed',{gain:fed})}}}state.novaCount=W.intAdd(state.novaCount,1);const age=Math.max(0,time-novaStart);state.bestNovaTime=state.bestNovaTime==null?age:Math.min(state.bestNovaTime,age);const gameAge=novaGameAgeAt(time);state.bestNovaGameTime=state.bestNovaGameTime==null?gameAge:Math.min(state.bestNovaGameTime,gameAge);novaGameAgeBase=0;novaGameAnchor=time;novaStart=time;waiting=false;updateMassBonus();const dustBeforeReset=state.dust;state.dust=startingDust(dustBeforeReset,state.levels,higherEffects?.initialDust??0);/* OGEngine.function_68 assigns the wallet; neither retained nor starting dust is earned income. */const inheritedDust=startingDust(dustBeforeReset,{Si:0}),siliconTopUp=W.sub(state.dust,inheritedDust);state.earned=state.dust;const initialDust=state.dust;state.rounds=0;state.collapseLayerTotal=0;state.bestCollapseGameTime=null;lower=syncPeak(child.reset({...lower,overdriveCharge:0},{retained:higherResetUpgrades()}));buyStars();event('supernova',{gain,retainedStars:oldMilestones.retainStars,settlementEnergy,dustBeforeReset,initialDust,inheritedDust,siliconTopUp});return true};
 const singularity=(reservedGain=null)=>{
  if(!bh||!lower||state.challenge!==null||bh.trial>=0)return false;
  const gain=reservedGain??ivReward(lower);if(gain===null)return false;
  const followedWait=waitForSingularity(lower),wasBorn=bh.born,keep=BH.singularityRetention(bh);
  advanceCap();BH.settleSingularity(bh,gain,state.cores,followedWait);state.totalSingularities=W.intAdd(state.totalSingularities,1);state.lifeSingularities=W.intAdd(state.lifeSingularities,1);
  state.cores=0;if(!keep.stars){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];
  if(!keep.elements)state.levels=Object.fromEntries(Object.keys(state.levels).map(k=>[k,0]));
  state.dust=startingDust(lower.dust,state.levels,higherEffects?.initialDust??0);state.earned=state.dust;state.rounds=0;state.collapseLayerTotal=0;state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
  waiting=false;
  novaStart=time;novaGameAgeBase=0;novaGameAnchor=time;updateMassBonus();lower=syncPeak(child.reset(lower,{retained:higherResetUpgrades()}));event('singularity',{gain,first:!wasBorn});
   if(!wasBorn&&BH.automate(bh,{...ivAuto,burst:false,fastBurst:false})){updateMassBonus();lower=child.resume(lower);event('bhAutomation');}
   return true
 };
 // Manual and automatic singularities reset independently; the next tick can recover a Nova.
 const autoSingularity=()=>{if(!ivReady(lower))return false;return singularity(ivReward(lower))};
 const autoSettleNova=()=>nova();
 const trialGoals=BH?.trialGoals??[];
 const trialAvailable=i=>BH?.trialAvailable(bh,i,state.challenge)??false;
 const enterTrial=i=>{if(!trialAvailable(i))return false;advanceCap();bh.trial=i;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event('horizonTrialStart',{trial:i});return true};
 const leaveTrial=complete=>{if(!bh||bh.trial<0)return false;const i=bh.trial;if(complete&&W.log(lower.peak)<trialGoals[i])return false;if(complete&&!bh.trials.includes(i))bh.trials.push(i);advanceCap();bh.trial=-1;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event(complete?'horizonTrial':'horizonTrialExit',{trial:i});return true};
 const autoTrial=()=>{if(!BH?.voidAutomationUnlocked(bh,0)||firstNovaPending()||!ivAuto.trials)return false;const i=BH.recommendedTrial(bh,state.challenge,ivPeak(lower));return i>=0&&enterTrial(i)};
 const canChallenge=(i,at=time,retry=false)=>Number.isInteger(i)&&i>=0&&i<gates.length&&goals[i]!==null&&(retry||!state.completedChallenges.includes(i))&&state.challenge===null&&!(bh?.trial>=0)&&cap(at)>=unlocks[i]&&(retry||state.milestoneRecord>=40);
 // Initial challenge automation follows the displayed recommendation, not mere unlock.
 // Initial challenge takeover is simulator-only. Do not enter an anomaly with a freshly reset core/element economy before the next enabled Nova.
 const autoChallengeReady=(i,at=time)=>!(bh?.born&&autoNova()&&W.cmp(bh.novaSinceSingularity??0,1)<0&&!BH.singularityRetention(bh).elements)&&canChallenge(i,at)&&challengeRecommended(i,cap(at),state.completedChallenges,state.challenge);
 const enter=(i,retry=false)=>{
  if(!canChallenge(i,time,retry))return false;
  advanceCap();waiting=false;state.challenge=i;resetChallengeClock();
  state.dust=lower?.dust??state.dust;state.earned=lower?.earned??state.earned;
  lower=reset();event('challengeStart',{challenge:i});return true;
 };
 const exitChallenge=()=>{
  if(state.challenge===null)return false;
  state.challenge=null;resetChallengeClock();lower=reset();event('challengeExit');return true;
 };
 const completeChallenge=()=>{
  if(state.challenge===null)return false;
  advanceCap();const done=state.challenge;
  if(!state.completedChallenges.includes(done))state.completedChallenges.push(done);
  state.challenge=null;resetChallengeClock();const gain=collapse();event('challenge',{challenge:done,gain});
  return true;
 };
 if(!lower)lower=reset();else syncPeak(lower);

 if(!resume||manual)autoBuy();updateMassBonus();
 const pendingPurchases=OGProgression.uniquePurchases(manualPurchases);
 const pendingResets=OGProgression.selectManualResets(manualResets).filter(q=>q.kind!=="freeze"&&(q.kind!=="genesis"||isEarlyUniverse({universeMode,startPreset,route})));
 const resetAttempts=[];
  const commands={
  element:({symbol})=>{if(synthesize(state,symbol))event('element',{symbol})},
  lower:({action:k,index})=>{
   if(k==='collapse'&&state.challenge===null&&W.cmp(lower.reward,0)>0){collapse();return}
   if(k==='collapse'||k==='star'&&state.challenge===7||(k==='well'||k==='wellMax')&&state.challenge===0||k==='conjunction'&&state.challenge===3)return;
   const q=OrbitalModel.manualAction(lower,k,index);if(!q)return;
   const hardCap=combinedEffects()?.energyHardCap;if(hardCap!=null){if(W.cmp(q.energy,hardCap)>0)q.energy=hardCap;if(W.cmp(q.peak,hardCap)>0)q.peak=hardCap;q.totalPeak=W.max(lower.totalPeak??0,q.peak)}
   q.prePurchaseEnergy=q.energy;lower=q;if(k==='star')state.starNodes=[...q.nodes];
   state.dust=q.dust;state.earned=q.earned;state.totalEarnedDust=q.totalEarnedDust??q.earned;state.totalPeak=W.max(state.totalPeak,q.totalPeak??q.peak);event('lower',{action:k,...(k==='touch'?{gain:q.autoTouchEnergy}: {})});
  },
  supernova:()=>nova(),
  singularity:()=>singularity(),
  bhUpgrade:({index})=>{if(bh?.born&&BH.buyUpgrade(bh,index))event('bhUpgrade',{index})},
  bhResearch:({tier,index})=>{if(bh?.born&&BH.buyResearch(bh,tier,index))event('bhResearch',{tier,index})},
  bhFeed:()=>{if(bh?.born){bh.cores=BH.storeLog(W.logValue(state.cores));if(BH.feed(bh)){state.cores=0;event('bhFeed')}}},
  bhBurst:()=>{if(bh?.born&&BH.burst(bh))event('bhBurst')},
  bhTrial:({index})=>enterTrial(index),bhTrialExit:()=>leaveTrial(false),bhTrialFinish:()=>leaveTrial(true),
  bhRedefine:()=>{if(BH?.redefine(bh))event('bhRedefine')},

  challenge:({index})=>enter(index,true),
  exit:exitChallenge
 };
 if(manual){advanceCap();OGProgression.dispatch(commands,manual);updateMassBonus();if(bh?.born)lower=child.resume(lower)}

 points.push({...enrich({...lower,time:0},0),event:events.at(-1)?.kind});
 const energyStop=f=>stopEnergyLog!==null&&state.challenge===null&&(!bh||bh.trial<0)&&W.cmp(W.logValue(W.max(1,f.peak)),stopEnergyLog)>=0;
 const stoppedByParent=frame=>energyStop(frame)||!!stopCondition?.(frame);
 if(stoppedByParent(points.at(-1)))return {points,events,elapsed:time,limit,halt:'external',resetAttempts};
 while(elapsedTicks<requestedTicks){
   if(route&&state.starNodes.length===nodes.length){halt='complete';break}
   // Optional stable-cycle map; detached state, fallback on unsupported branches.
   if(OGProgression.LEGACY_CYCLE_ENABLED&&acceleratedCycles&&compact&&globalThis.OGAcceleratedCycle&&timeFlow===1&&Number.isFinite(stopEnergyLog)&&!stopCondition&&!manual&&!pendingResets.length&&!route&&higherEffects&&bh?.born&&bh.singularityGameAge===0&&requestedTicks-elapsedTicks>=40&&autoNova()&&ivAuto.singularity&&ivAuto.feed&&elementsEnabled()&&!collapseEnabled()&&state.challenge===null&&bh.trial<0&&state.rounds===0&&state.starNodes.length===37&&state.completedChallenges.length===8&&bh.levels[1]===10&&bh.levels[2]===10&&bh.remaining>2&&Object.values(state.levels).every(Number.isSafeInteger)&&lower.purchases.every(Number.isSafeInteger)&&Number.isSafeInteger(lower.gravity)&&Number.isFinite(bh.mass)&&Number.isFinite(bh.swallowed)){
    let fast=null;
    try{
     const anchor=enrich({...lower,time:0},time);
     if(onCycleAnchor)try{onCycleAnchor(anchor,time)}catch{}
     fast=OGAcceleratedCycle.solve(anchor,{automation,achievements,achievementMultiplier,achievementEffects},{goal:stopEnergyLog,higherEffectsResolved:higherEffects,ceilingGrowth:growth})
    }catch{}
    if(fast?.ok&&W.cmp(W.logValue(W.max(1,fast.peak)),stopEnergyLog)<0){
     const x=fast.next,start=time;
     if(W.cmp(fast.feed,0)>0)events.push({time:start+.05,kind:'autoFeed',gain:fast.feed});
     events.push({time:start+.05,kind:'supernova',...fast.novaDetails},{time:start+2,kind:'singularity',gain:fast.gain,first:false});
     // The cycle ends with a singularity; lower-layer fastest times are cleared.
     state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
     for(const k of ['dust','earned','totalEarnedDust','totalPeak','rounds','cores','earnedCores','novaCount','totalSingularities','levels','starPrevious'])state[k]=x[k];
     Object.assign(bh,x.blackhole);lower=x;
     time=start+2;elapsedTicks+=40;capBase=x.capRaw;capTime=time;advanceCap();novaStart=time;novaGameAnchor=time;novaGameAgeBase=0;waiting=false;
     acceleratedPeak=W.max(acceleratedPeak,fast.peak);acceleratedCount++;
     points.push({...enrich({...lower,time:0},time),event:'singularity'});continue;
    }
   }
   // Calculate from a single committed tick-start state.
   const goal=goalAt(time),i=gates.findIndex((_,i)=>!state.completedChallenges.includes(i));
   advanceCap();const factors=clockFactors(),segmentFlow=flow(factors);capFlow=progressTimeFlow(productionFlow(factors),factors);
   const remainingSeconds=Math.max(0,requestedTicks-elapsedTicks)*baseStep;
   const segmentSeconds=Math.min(baseStep,remainingSeconds);if(segmentSeconds<=0)break;
   const requests=pendingPurchases.splice(0),resets=pendingResets.splice(0),lowerRequests=requests.filter(x=>x.kind==='lower'&&['orbit','allOrbits','upgrade','well','wellMax'].includes(x.action));
   // All production is settled before the first purchase. IV consumes the
   // same tick-start coefficients, even when its phase crosses a boundary.
   const beforePurchases=bh?span=>{
    if(bh.born)BH.advanceShared(bh,span,timeFlow,segmentFlow);
    bh.singularityGameAge+=span*timeFlow;if(bh.trial>=0)bh.trialGameAge+=span*timeFlow;
   }:null;
   const r=child.advance(lower,segmentSeconds,null,{sampleEveryTick:true,purchaseRequests:lowerRequests,beforePurchases});
   if(r.elapsed<=0){halt=r.stopped?'numeric':'no-progress';limit=!!r.stopped;break}
   lower=r.points.at(-1);syncPeak(lower);
   elapsedTicks+=Math.round(r.elapsed/baseStep);time=elapsedTicks*baseStep;advanceCap();challengeAgeBase=challengeAgeAt(time);challengeAnchor=time;
   state.dust=lower.dust;state.earned=lower.earned;state.totalEarnedDust=lower.totalEarnedDust;state.totalPeak=lower.totalPeak;state.rounds=lower.rounds;state.collapseLayerTotal=lower.collapseLayerTotal??state.collapseLayerTotal;
   // Purchase boundary: lower manual FIFO, lower automatic, then II/III/IV.
   for(const q of r.purchaseResults??[])event('lower',{action:q.action,index:q.index,requestId:q.requestId});
   const prePurchase=lower.prePurchaseEnergy;
    const dispatchPurchases=filter=>{
     for(const q of requests.filter(filter)){
      const before=events.length;OGProgression.dispatch(commands,q);
      for(let j=before;j<events.length;j++){events[j].requestId=q.requestId;if(q.index!=null)events[j].index=q.index;}
     }
    };
    dispatchPurchases(q=>q.kind==='lower'&&q.action==='star');
    const starsBought=buyStars();if(starsBought)event('star');
    dispatchPurchases(q=>q.kind==='element');
    if(elementsEnabled())autoBuy();updateMassBonus();
    dispatchPurchases(q=>q.kind==='bhUpgrade'||q.kind==='bhResearch');
    const blackholeBought=bh?.born&&BH.automate(bh,{...ivAuto,burst:false,fastBurst:false});
    if(blackholeBought)event('bhAutomation');
    for(const e of onPurchaseBoundary?.(requests,time)??[])event(e.kind,e);
   lower={...lower,prePurchaseEnergy:prePurchase};
   const settled=enrich({...lower,time:0},time);
   if(points.length&&Math.abs(points.at(-1).time-time)<1e-8)points[points.length-1]=settled;else if(!route||!routeSampleSeconds||settled.recommended!==points.at(-1).recommended||time-points.at(-1).time>=routeSampleSeconds-1e-8||elapsedTicks===requestedTicks)points.push(settled);
   // Record the parent boundary from the produced state before a manual
   // reset clears the lower peak. A forecast stop is not a failed command.
   const parentReached=stoppedByParent(settled);
    const deferParent=parentReached&&energyStop(settled)&&!stopCondition;
    const finishParent=()=>{if(deferParent){halt="external";return true}return false};
  // Manual requests are consumed exactly once per completed tick, even on failure.
  const manualExecuted=new Set();
  for(const q of resets){
   const before=events.length;
   if(q.kind==='genesis'){
    if(primordialGenesis(settled).ready)event('primordialGenesis');
   }else if(q.kind!=='bhBurst'||bh?.born&&!BH.awaitingLocalSingularity(bh))OGProgression.dispatch(commands,q);
   const success=events.length>before;
   resetAttempts.push({kind:q.kind,action:q.action,requestId:q.requestId,time,success});
   if(success){
    manualExecuted.add(q.kind==='lower'?q.action:q.kind);
    for(let j=before;j<events.length;j++){
      if(q.kind==='singularity'&&events[j].kind!=='singularity')continue;
      events[j].requestId=q.requestId;
     }
     if(events.slice(before).some(e=>e.kind==='supernova'))manualExecuted.add('supernova');
    if(q.kind!=='genesis'){updateMassBonus();if(bh?.born)lower=child.resume(lower);}
    points.push({...enrich({...lower,time:0},time),event:events.at(-1)?.kind});
    if(q.kind==='genesis')break;
   }
  }
  if(manualExecuted.has('genesis')){limit=true;halt='primordialGenesis';break}
  // Genesis energy boundaries defer until lower automation settles. The parent
  // observes both the produced and post-manual snapshots at this tick.
  if(parentReached&&!deferParent){halt='external';break}
  if(!manualExecuted.has('singularity')&&autoSingularity()){points.push({...enrich({...lower,time:0},time),event:'singularity'});if(finishParent())break;continue}
  if(bh?.born&&bh.trial>=0&&W.log(lower.peak)>=trialGoals[bh.trial]){leaveTrial(true);points.push({...enrich({...lower,time:0},time),event:'horizonTrial'});if(finishParent())break;continue}
  if(bh?.born&&BH.automate(bh,{...ivAuto,upgrades:false,research:false,initialBuy:false,...(manualExecuted.has("bhBurst")?{burst:false,fastBurst:false}:{})})){event('bhAutomation');points.push({...enrich({...lower,time:0},time),event:'bhAutomation'})}
   if(r.stopped||!W.finite(r.peak)){limit=true;halt='numeric';break}
  if(goal!==null&&W.log(lower.peak)>=goalAt(time)){completeChallenge();points.push({...enrich({...lower,time:0},time),event:'challenge'});if(finishParent())break;continue}
  if(!manualExecuted.has("supernova")&&autoNovaReady(lower)){if(autoSettleNova()){points.push({...enrich({...lower,time:0},time),event:'supernova'});if(finishParent())break;continue}}
  if(autoTrial()){points.push({...enrich({...lower,time:0},time),event:'horizonTrialStart'});if(finishParent())break;continue}
   if(starsBought){points.push({...enrich({...lower,time:0},time),event:'star'})}
   if(!route&&!firstNovaPending()&&autoChallenges&&autoChallengeReady(i)){enter(i);points.push({...enrich({...lower,time:0},time),event:'challengeStart'});if(finishParent())break;continue;}
  if(route&&routeReady(lower)){const stage=routeStage(),peak=lower.peak,gain=collapse();const purchased=purchaseRouteStars(stage);event('collapseBuy',{gain,purchased,collapseRound:state.rounds,peak});points.push({...enrich({...lower,time:0},time),event:'collapseBuy',gain,purchased,collapseRound:state.rounds});if(state.starNodes.length===nodes.length){halt='complete';break}if(finishParent())break;continue;}
   if(!manualExecuted.has("collapse")&&!route&&collapseEnabled()&&state.challenge===null&&!(bh?.trial>=0)&&!waiting&&W.cmp(lower.reward,0)>0&&(lower.recommended||(state.lifeBestCollapseLog!==null&&unlocked('nova')&&W.log(lower.peak)>=40&&waitForNova(lower)))){
   if(waitForNova(lower)){waiting=true;event('wait');points.push({...enrich({...lower,time:0},time),event:'wait'});if(finishParent())break;continue}
   collapse();points.push({...enrich({...lower,time:0},time),event:'collapse'});continue;
  }
  if(finishParent())break;
   if(r.elapsed<=0||time>=seconds-1e-8)break;

  // Every era uses the same base tick; no parent-factor segment hold.
  if(r.elapsed>0)continue;
  break;
 }
 return {points,events,elapsed:time,limit,halt,acceleratedPeak,acceleratedCount,resetAttempts};
}
const simulateUniverse=(options={})=>{const config={...options,timeFlow:options.timeFlow??defaultBaseFlow(options)};return config.lateProfile&&!isEarlyUniverse(config)?OGGenesisRuntime.simulate(config,simulate):simulate(config)};
 globalThis.SupernovaModel={milestones,milestoneEffects,gates,unlocks,goals,challengeGoalExponent,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,nextGate,capAt,coreFactor,milestoneProgress,milestoneReached,atMovingGate,novaRecommended,challengeRecommended,rewardAt,coreBoost,startingDust,costs,effects,simulate:simulateUniverse,simulateLower:simulate,isEarlyUniverse,primordialGenesis,initial,maxLevel,elementLock};
 OGProgression.registerForecast('nova',simulateUniverse);
};
globalThis.OGInstallSupernova();

;
globalThis.OG_BEST_ROUTE = {"seconds":746.5810276679841,"replayTickSeconds":0.05,"replayBaseSeconds":1888.85,"replayRoundBaseSeconds":[775.85,285.8,304.3,222.25,121.65,110.4,42.8,3.45,22.35],"sourceVersion":"6.2.5","searchProof":false,"rounds":[{"time":306.66007905138343,"dust":7,"minimumReward":7,"energy":35024871896899656,"before":7,"after":0,"bought":[0,15,22,29],"mask":541097985,"reset_mask":0,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":112.96442687747037,"dust":24,"minimumReward":24,"energy":3100210910217013000,"before":24,"after":0,"bought":[16,23,30],"mask":1623293953,"reset_mask":541097985,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":120.27667984189725,"dust":88,"minimumReward":87,"energy":1.492555774071579e+24,"before":88,"after":1,"bought":[1,2,32],"mask":5918261255,"reset_mask":1623293953,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":87.84584980237155,"dust":226,"minimumReward":224,"energy":4.877003355470298e+21,"before":227,"after":2,"bought":[4,17,19,24,25,33],"mask":14559182871,"reset_mask":5918261255,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":48.08300395256918,"dust":472,"minimumReward":449,"energy":1.343995720612708e+24,"before":474,"after":23,"bought":[5,8,9,10,11,18,26],"mask":14626557751,"reset_mask":14559182871,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":43.63636363636364,"dust":1344,"minimumReward":1327,"energy":1.7933940962754934e+30,"before":1367,"after":17,"bought":[21,27,34],"mask":31942741815,"reset_mask":14626557751,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":16.916996047430832,"dust":1320,"minimumReward":1283,"energy":3.456881562503015e+27,"before":1337,"after":37,"bought":[20,28],"mask":32212225847,"reset_mask":31942741815,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":1.3636363636363638,"dust":11,"minimumReward":1,"energy":1965309332839.1638,"before":48,"after":31,"bought":[3,31],"mask":34359709503,"reset_mask":32212225847,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":8.833992094861662,"dust":4994,"minimumReward":4949,"energy":3.972429666446381e+33,"before":5025,"after":45,"bought":[6,7,12,13,14,35,36],"mask":137438953471,"reset_mask":34359709503,"retained_upgrades":0,"kind":"collapse","stop":0}]};

;
/* Theme-native grouped selects; keep the real select as the source of truth. */
(function(){
'use strict';
const entries=new Map();let current=null,serial=0;
const by=(tag,cls,parent)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(parent)parent.append(node);return node};
function sync(entry){
 const {select,trigger,label}=entry;const text=select.selectedOptions[0]?.textContent||'—';if(label.textContent!==text)label.textContent=text;
 trigger.disabled=select.disabled;trigger.setAttribute('aria-label',(select.getAttribute('aria-label')||select.labels?.[0]?.textContent||'').trim()+' '+label.textContent);
}
globalThis.syncStyledSelect=select=>{const e=entries.get(select);if(e)sync(e)};
function close(restore=false){if(!current)return;const e=current;current=null;e.popup.hidden=true;e.trigger.setAttribute('aria-expanded','false');if(restore)e.trigger.focus()}
function position(e){
 const r=e.trigger.getBoundingClientRect(),below=innerHeight-r.bottom-10,above=r.top-10,down=below>=Math.min(260,above)||below>=above;
 const formula=e.select.matches('.og-formula-index');
 const longest=formula?Math.max(0,...[...e.select.options].map(o=>[...o.textContent].reduce((n,c)=>n+(c.charCodeAt(0)>255?14:7.5),0))):0;
 const width=Math.min(innerWidth-16,Math.max(r.width,formula?Math.min(420,Math.max(200,longest+62)):e.select.id==='language'?142:100));
 e.popup.style.width=width+'px';e.popup.style.maxHeight=Math.max(72,Math.min(390,down?below:above))+'px';
 e.popup.style.left=Math.max(8,Math.min(r.left,innerWidth-width-8))+'px';
 e.popup.style.top=Math.max(8,Math.min(innerHeight-e.popup.offsetHeight-8,down?r.bottom+6:r.top-e.popup.offsetHeight-6))+'px';
}
// Scroll only the menu viewport; scrollIntoView can also scroll the
// underlying document and dismiss a freshly opened popup.
function reveal(e,target){
 if(!target)return;
 target.focus({preventScroll:true});
 const r=target.getBoundingClientRect(),p=e.popup.getBoundingClientRect();
 if(r.top<p.top+6)e.popup.scrollTop+=r.top-p.top-6;
 else if(r.bottom>p.bottom-6)e.popup.scrollTop+=r.bottom-p.bottom+6;
}
function open(e){
 close();const {select,popup,trigger}=e;if(!select.isConnected||!trigger.isConnected||trigger.disabled)return;popup.replaceChildren();
 const add=(opt,parent)=>{
  if(!opt.value&&opt.disabled&&select.matches('.og-formula-index'))return;
  const item=by('button','og-select-option',parent);item.type='button';item.disabled=opt.disabled||opt.parentElement.disabled===true;item.role='option';item.setAttribute('aria-selected',String(opt.selected));item.textContent=opt.textContent;
  if(opt.selected){const mark=by('span','og-select-check',item);mark.textContent='✓';mark.setAttribute('aria-hidden','true')}
  item.addEventListener('click',()=>{if(!select.isConnected||current!==e||!opt.isConnected)return;const changed=select.value!==opt.value;select.value=opt.value;sync(e);close(true);if(changed)select.dispatchEvent(new Event('change',{bubbles:true}))});
 };
 for(const child of select.children){if(child.tagName==='OPTGROUP'){const g=by('div','og-select-group',popup);g.role='group';g.setAttribute('aria-label',child.label);const h=by('div','og-select-group-label',g);h.textContent=child.label;for(const opt of child.children)add(opt,g)}else if(child.tagName==='OPTION')add(child,popup)}
 popup.hidden=false;current=e;trigger.setAttribute('aria-expanded','true');position(e);
 const target=popup.querySelector('[aria-selected="true"]:not(:disabled)')||popup.querySelector('button:not(:disabled)');reveal(e,target);
}
function enhance(select){
 if(!select?.isConnected||entries.has(select)||select.matches('[data-native-select]'))return;
 // A shared panel already clones the canonical wrapper. Adopt it instead
 // of nesting a second wrapper; both views use the very same themed select.
 const existing=select.hasAttribute('data-mirror-id')&&select.parentElement?.matches('.og-select-wrap')?select.parentElement:null;
 const wrap=existing||by('span','og-select-wrap');if(!existing){select.before(wrap);wrap.append(select)}select.classList.add('og-select-native');select.tabIndex=-1;
 const trigger=by('button','og-select-trigger',wrap);trigger.type='button';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const label=by('span','og-select-value',trigger);by('span','og-select-chevron',trigger).setAttribute('aria-hidden','true');
 if(select.matches('.db-title-level, [data-db-level], [data-db-custom-level], [data-freeze-custom-level], .db-level'))wrap.classList.add('og-select-compact');
 const popup=by('div','og-select-popup',document.body);popup.id='og-menu-'+(select.id||'dynamic-'+(++serial));popup.role='listbox';popup.hidden=true;trigger.setAttribute('aria-controls',popup.id);
 const entry={select,trigger,label,popup};entries.set(select,entry);sync(entry);
 trigger.addEventListener('click',()=>current===entry?close():open(entry));trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open(entry)}});
 popup.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();close(true);return}if(e.key==='Tab'){close(true);return}
  const buttons=[...popup.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);
  let target;if(e.key==='ArrowDown')target=buttons[(i+1+buttons.length)%buttons.length];else if(e.key==='ArrowUp')target=buttons[(i-1+buttons.length)%buttons.length];else if(e.key==='Home')target=buttons[0];else if(e.key==='End')target=buttons.at(-1);else if(e.key.length===1&&e.key!==' ')target=buttons.slice(i+1).concat(buttons.slice(0,i+1)).find(b=>b.textContent.trim().toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()));
  if(target){e.preventDefault();reveal(entry,target)}
 });
 select.addEventListener('change',()=>sync(entry));entry.observer=new MutationObserver(()=>{sync(entry);if(current===entry)close()});entry.observer.observe(select,{subtree:true,childList:true,characterData:true,attributes:true});
}
function scan(){for(const [select,entry] of entries)if(!select.isConnected){if(current===entry)close();entry.observer.disconnect();entry.popup.remove();entries.delete(select)}document.querySelectorAll('select:not([data-native-select])').forEach(enhance)}
 globalThis.OGThemeSelect={enhance,scan,sync:globalThis.syncStyledSelect};
 scan();
 // A simulation frame can replace dozens of unrelated DOM nodes. Enhance only
 // added selects; scan entries for cleanup only when a removed subtree contains one.
 const visitSelects=(n,fn)=>{if(n.nodeType!==1)return;if(n.matches('select:not([data-native-select])'))fn(n);for(const select of n.querySelectorAll('select:not([data-native-select])'))fn(select)};
 new MutationObserver(records=>{
  let removed=false;
  for(const record of records){for(const n of record.removedNodes)visitSelects(n,()=>{removed=true});for(const n of record.addedNodes)visitSelects(n,enhance)}
  if(removed)for(const [select,entry] of entries)if(!select.isConnected){if(current===entry)close();entry.observer.disconnect();entry.popup.remove();entries.delete(select)}
 }).observe(document.body,{childList:true,subtree:true});
document.addEventListener('og:language',()=>{for(const e of entries.values())sync(e);close()});
// Route native label activation to the themed menu instead of the OS picker.
const labelEntry=target=>{const caption=target.closest?.('.og-formula-menu-caption');if(caption)return entries.get(caption.closest('.og-formula-menu')?.querySelector('select'));const label=target.closest?.('label');return label?entries.get(label.control):null};
document.addEventListener('click',e=>{
 const native=entries.get(e.target);if(native){e.preventDefault();return}
 const entry=labelEntry(e.target);if(!entry||e.target.closest('button,input,textarea,a,select,[role="button"]'))return;
 e.preventDefault();if(!entry.trigger.disabled){if(current===entry)close(true);else open(entry)}
},true);
document.addEventListener('pointerdown',e=>{if(current&&!current.popup.contains(e.target)&&!current.trigger.contains(e.target)&&labelEntry(e.target)!==current)close()});
window.addEventListener('scroll',e=>{if(!current||current.popup.contains(e.target))return;const r=current.trigger.getBoundingClientRect();if(!current.trigger.isConnected||r.bottom<0||r.top>innerHeight||!r.width||!r.height)close();else position(current)},true);
window.addEventListener('resize',()=>{if(current)position(current)});
})();

;
/* Latest-only prediction queue; HTTP and local file URLs use independent workers. */
(function(){
globalThis.OGForecastRunner=function(kind){
 let worker=null,version=0,busy=false;
 const cancel=()=>{version++;busy=false;if(worker){worker.terminate();worker=null}};
 function submit(options,done,failed){if(busy)cancel();if(typeof Worker==='undefined')return false;
 const id=++version;try{if(!worker){if(location.protocol==='file:'){
 const script='globalThis.OG_STAR_DATA='+JSON.stringify(globalThis.OG_STAR_DATA)+';globalThis.OG_ORBITAL_DATA='+JSON.stringify(globalThis.OG_ORBITAL_DATA)+';'+ 'globalThis.OGBlackHoleData='+JSON.stringify(globalThis.OGBlackHoleData)+';'+[OGInstallDecimal,OGInstallLayered,OGInstallProgression,OGInstallWide,OGInstallPurchaseMath,OGInstallOrbitProduction,OGInstallSourcePrestige,OGInstallOrbitalRules,OGInstallOrbital,OGInstallSupernovaProgression,OGInstallBlackHole,OGInstallSupernova,OGInstallGenesisBonuses,OGInstallOriginRepeat,OGInstallMultiverseSelection,OGInstallLateProfile,OGInstallAcceleratedCycle,OGInstallGenesisRuntime].map(install=>'('+install.toString()+')();').join('')+'self.onmessage=event=>OGProgression.handleForecast(event,message=>self.postMessage(message));';
 const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 }else worker=new Worker(new URL('scripts/models/forecast-worker.js',document.baseURI));}const current=worker;busy=true;
 const finish=(value,error)=>{if(id!==version)return;busy=false;if(error){cancel();failed(error)}else done(value)};
 current.onmessage=({data})=>finish(data.result,data.error);current.onerror=e=>{e.preventDefault();finish(null,e.message||'worker failed')};current.postMessage({kind,options});return true}catch{cancel();return false}
 }
 return {submit,cancel};
};
})();

;
/* Shared logarithmic timeline renderer. Cached samples belong to immutable replay frames. */
(function(){
const W=OGWide,cache=new WeakMap(),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs,parent)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e};
const log=(f,k)=>{let m=cache.get(f);if(!m)cache.set(f,m={});if(!(k in m))m[k]=W.log(W.add(1,W.max(0,((k==='genesis.origin'?f.genesis?.origin:f[k])??0))));return m[k]};
globalThis.OGTimelineChart=function(root,legend,series){
 const visible=new Set(series.map(x=>x[0]));let last=null,length=0,drawSpan=0,span=0,start=0,cursor=null,config=null,language=null,drawVersion=0,axisStart=null,axisEnd=null,cursorLabel=null,plotLayer=null,plotStart=0,plotSpan=0,front=null,svg=null,tail=null,frontMax=1,frontSeries=[],latestSource=null,dragDomain=null,dragX=null,dragSource=null,invalidAt=null;
 const time=OGTime.playback;
 // Smooth cursor movement is cheap and independent of the 150 ms model/HUD
 // publication cadence and the asynchronous curve resampling jobs.
 function moveCursor(at){if(config)config[2]=at;if(cursor){const x=60+Math.max(0,Math.min(1,(at-start)/Math.max(.001,span-start)))*900;cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);if(cursorLabel){cursorLabel.setAttribute('x',Math.max(60,Math.min(960,x)));cursorLabel.setAttribute('text-anchor',x<100?'start':x>920?'end':'middle');const label=time(at);if(cursorLabel.textContent!==label)cursorLabel.textContent=label}}}
 function update(at,from=start,to=span,source=latestSource){latestSource=source;start=from;span=to;moveCursor(at);if(axisStart)axisStart.textContent=time(start);if(axisEnd)axisEnd.textContent=time(span);if(plotLayer){const scale=Math.max(.001,plotSpan-plotStart)/Math.max(.001,span-start),shift=60+(plotStart-start)/Math.max(.001,span-start)*900-60*scale;plotLayer.setAttribute('transform','translate('+shift+' 0) scale('+scale+' 1)')}if(front&&invalidAt!==null){const rect=front.querySelector('clipPath rect');if(rect)rect.setAttribute('width',Math.max(0,Math.min(900,900*(invalidAt-start)/Math.max(.001,span-start))))}paintTail(at)}
 function paintTail(at){
  if(!tail||!latestSource||!front)return;
  if(at<=plotSpan){if(tail.childNodes.length)tail.replaceChildren();return}tail.replaceChildren();
  const data=latestSource;let lo=0,hi=data.length;while(lo<hi){const m=(lo+hi)>>1;if(data[m].time<plotSpan)lo=m+1;else hi=m}const first=Math.max(0,lo-1);lo=first;hi=data.length;while(lo<hi){const m=(lo+hi)>>1;if(data[m].time<=at)lo=m+1;else hi=m}const end=lo;if(end<=first)return;
  const stride=Math.max(1,Math.ceil((end-first)/360));for(const [k,c] of frontSeries){const points=[];for(let j=first;j<end;j+=stride){const f=data[j];points.push((60+(f.time-start)/Math.max(.001,span-start)*900)+','+(225-Math.min(frontMax,log(f,k))/frontMax*190))}const f=data[end-1];const y=225-Math.min(frontMax,log(f,k))/frontMax*190;points.push((60+(f.time-start)/Math.max(.001,span-start)*900)+','+y);points.push((60+(at-start)/Math.max(.001,span-start)*900)+','+y);node('polyline',{points:points.join(' '),fill:'none',stroke:c,'data-series':k,'stroke-width':1.35},tail)}
 }
 function invalidate(at){drawVersion++;invalidAt=at;tail?.replaceChildren();last=null;length=0;update(at)}
 function draw(source,duration,at,onSeek,force=false){config=[source,duration,at,onSeek];latestSource=source;if(!force&&last===source&&length===source.length&&drawSpan===duration&&language===lang&&cursor){update(at);return}last=source;length=source.length;drawSpan=duration;span=duration;start=source[0]?.time||0;const rebuildLegend=language!==lang||legend.children.length!==series.length;language=lang;if(rebuildLegend){legend.replaceChildren();
 for(const [k,c,label] of series){const b=document.createElement('button');b.type='button';b.dataset.series=k;b.textContent=t(label);b.style.setProperty('color',c,'important');b.setAttribute('aria-pressed',String(visible.has(k)));b.onclick=()=>{if(visible.has(k))visible.delete(k);else visible.add(k);draw(...config,true)};legend.append(b)}}else for(let i=0;i<series.length;i++)legend.children[i].setAttribute('aria-pressed',String(visible.has(series[i][0])));
 if(!length){drawVersion++;root.replaceChildren();front=svg=cursor=axisStart=axisEnd=plotLayer=tail=cursorLabel=null;return;}
 root.title=t("UI_DENSE_REGIONS_SHOW_SAMPLED_PER_PIXEL_PEAKS_FULL_REPLAY_");if(!svg){svg=node('svg',{viewBox:'0 0 1000 265',role:'img','aria-label':t('STAR_CURVE')},root);tail=node('g',{'data-live-tail':''},svg);cursor=node('line',{x1:60,y1:24,x2:60,y2:225,stroke:'#f1f6ff','stroke-width':1.2},svg);cursorLabel=node('text',{x:60,y:16,fill:'#f1f6ff','font-size':12,'font-weight':600,'data-current-time':''},svg);axisStart=node('text',{x:60,y:247,fill:'#aec6dc','font-size':11},svg);axisEnd=node('text',{x:960,y:247,'text-anchor':'end',fill:'#aec6dc','font-size':11},svg)}const enabled=series.filter(([k])=>visible.has(k)),x=f=>60+(f.time-start)/Math.max(.001,span-start)*900;
 const job=++drawVersion,jobLength=length,jobStart=start,jobSpan=span,jobX=f=>60+(f.time-jobStart)/Math.max(.001,jobSpan-jobStart)*900;
 const back=document.createElementNS(ns,'g'),grid=node('g',{},back),defs=node('defs',{},back),clipId=root.id+'-plot-clip-'+job,clip=node('clipPath',{id:clipId},defs);node('rect',{x:60,y:24,width:900,height:202},clip);const clipped=node('g',{'clip-path':'url(#'+clipId+')'},back),layer=node('g',{},clipped);const samples=new Map();let maximum=1,seriesIndex=0,i=0,buckets=new Map(),stride=Math.max(1,Math.ceil(jobLength/3600));
 function sampleFrame(){
  if(job!==drawVersion||!svg.isConnected)return;
  const deadline=performance.now()+3;
  while(seriesIndex<enabled.length&&performance.now()<deadline){
   const [k]=enabled[seriesIndex];
   if(i>=jobLength){const indices=[];for(const b of buckets.values())indices.push(...(b.count>4?[b.max]:[...new Set([b.first,b.min,b.max,b.last])]));indices.sort((a,b)=>a-b);samples.set(k,indices.map(i=>source[i]).filter(Boolean));seriesIndex++;i=0;buckets=new Map();continue}
   const f=source[i];if(!f){return}const v=log(f,k);
   if(Number.isFinite(v)){maximum=Math.max(maximum,v);const id=Math.min(899,Math.floor(jobX(f)-60)),b=buckets.get(id);if(!b)buckets.set(id,{first:i,last:i,min:i,max:i,count:1});else{b.count++;b.last=i;if(v<log(source[b.min],k))b.min=i;if(v>log(source[b.max],k))b.max=i}}
   i=Math.min(jobLength,i===jobLength-1?jobLength:Math.min(jobLength-1,i+stride));
  }
  if(seriesIndex<enabled.length){requestAnimationFrame(sampleFrame);return}
  for(let j=0;j<=4;j++){const y=225-j*190/4;node('line',{x1:60,y1:y,x2:960,y2:y,stroke:'#2d4059'},grid);node('text',{x:50,y:y+4,'text-anchor':'end',fill:'#a5bbd2','font-size':11},grid).textContent='10^'+(j*maximum/4).toFixed(1)}
  let lineIndex=0;function paintLine(){if(job!==drawVersion||!svg.isConnected)return;if(lineIndex>=enabled.length){if(front)front.replaceWith(back);else svg.insertBefore(back,tail);front=back;invalidAt=null;frontMax=maximum;frontSeries=enabled;plotLayer=layer;plotStart=jobStart;plotSpan=jobSpan;update(config[2]);return;}const [k,c]=enabled[lineIndex++];node('polyline',{points:samples.get(k).map(f=>jobX(f)+','+(225-log(f,k)/maximum*190)).join(' '),fill:'none',stroke:c,'data-series':k,'stroke-width':1.35},layer);requestAnimationFrame(paintLine)}requestAnimationFrame(paintLine)
 }
 requestAnimationFrame(sampleFrame);
 update(at);
 const drag=e=>{const r=root.querySelector('svg')?.getBoundingClientRect();if(!r?.width||!dragDomain||dragX===e.clientX)return;dragX=e.clientX;const [from,to]=dragDomain;config[3](from+Math.max(0,Math.min(1,((e.clientX-r.left)/r.width*1000-60)/900))*(to-from),dragSource)};
 root.onpointerdown=e=>{if(e.button!==0)return;dragDomain=[start,span];dragSource=latestSource;dragX=null;root.setPointerCapture(e.pointerId);drag(e)};
 root.onpointermove=e=>{if(root.hasPointerCapture(e.pointerId))drag(e)};
 root.onpointerup=e=>{if(root.hasPointerCapture(e.pointerId)){drag(e);root.releasePointerCapture(e.pointerId)}dragDomain=null;dragX=null;dragSource=null};
 root.onpointercancel=e=>{if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId);dragDomain=null;dragX=null;dragSource=null};
 root.ogSeekFraction=f=>{if(config)config[3](start+Math.max(0,Math.min(1,f))*(span-start),latestSource)};
  root.style.touchAction='pan-y';
 }
 return {draw,update,invalidate,moveCursor};
};
})();
