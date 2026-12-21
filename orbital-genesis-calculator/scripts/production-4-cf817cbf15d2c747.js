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
globalThis.OGPurchaseMath=Object.freeze({first,prefer,purchasePrefix,directPrefix,precise:W.geometricPurchase});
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
/* Pure I-II upgrade effect rules: no UI, no mutable simulation state. */
globalThis.OGInstallOrbitalRules=function(){
'use strict';
if(typeof require==='function'){
 if(!globalThis.OGWide)require('./wide.js');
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
const dustReward=(peak,ceiling=306,multiplier=1)=>{if(W.cmp(peak,1e12)<0)return 0;const h=Math.min(W.log(peak),Math.log10(Number.MAX_VALUE)),c=Math.min(306,ceiling);return W.floor(W.mul(multiplier,W.fromLogValue(.12*(Math.min(h,c)-12)),1+Math.max(0,h-c)/6))};
const Rules=Object.freeze({
 dustReward,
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
const priceTransitions=new Map(), purchaseBlocks=new Map();let priceId=0;const purchaseResults=new Map();
function priceNode(value,factor){let cache=priceTransitions.get(factor);if(!cache){if(priceTransitions.size>=32)priceTransitions.clear();priceTransitions.set(factor,cache=new Map())}let node=cache.get(value);if(!node){node={id:++priceId,value,log:W.log(value),next:null,factor};if(cache.size>=12000)cache.clear();cache.set(value,node)}return node}
function advancePrice(node){return node.next||(node.next=priceNode(W.mul(node.value,node.factor),node.factor))}
// Monotone geometric prefix, restricted to the new late-game profile.
// Reserve the cutoff price in addition to all paid debits, so every earlier
// paid or free item is affordable. The scalar tail resolves ties and boundaries.
const PM=OGPurchaseMath,purchasePrefix=PM.purchasePrefix,highPurchase=PM.precise;

const recommendationTarget=(earned,dust=0,spent=0)=>typeof earned==="number"&&typeof dust==="number"?Math.max(1,Math.ceil(.5*Math.max(0,earned,dust+spent))):W.max(1,W.mul(.5,W.max(earned,W.add(dust,spent))));
const isRecommended=(reward,target,gameAge)=>W.cmp(reward,0)>0&&(W.cmp(reward,target)>=0||gameAge>=300-1e-7);
 const touchCharge=doubleStar=>.02*(doubleStar?2:1);
 function touchReward(production,upgrade=false,doubleStar=false){return W.mul(W.max(1,W.mul(production,.005)),upgrade?3:1,doubleStar?10:1)}
// Initial preferences substitute only while the game gate is locked.
 const automationUnlocked=(kind,record,nodes,index=0)=>{
  const owns=i=>nodes instanceof Set?nodes.has(i):nodes?.includes(i);
  if(kind==='stars'||kind==='nova')return record>=45;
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
 function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,totalEarnedDust=null,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53,baseTimeFlow=timeFlow,untilRecommendation=false,achievementMultiplier=1,achievementEffects=null,energyMultiplier=1,energyFactors=null,displayFactorGroups=null,extraTimeFactors=[],extraSpeedFactors=[],dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,dustCeiling=306,stopCondition=null,stopConditionFrame=false,sampleEveryTick=false,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,resetFrom=null,initialEnergy=null,supernovaRecord=null,milestoneRecord=supernovaRecord,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1,energyHardCap=null,productionExponent=1,allOrbitMultiplier=1,orbitFactors=null,orbitSpeeds=null,clickMultiplier=1,lateBatch=false,unboundedLateBuy=false,purchaseRequests=[],beforePurchases=null}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),owned=Array.from({length:37},(_,i)=>+m.has(i)),has=i=>owned[i],full=(a,b)=>{for(let i=a;i<=b;i++)if(!owned[i])return false;return true};
 const constellation1=full(1,7),constellation2=full(15,21),constellation3=full(22,28),constellation4=full(29,36);
 const sourceExternal=energyFactors?energyFactors.filter(([k])=>k!=='core'):[['external',energyMultiplier]],sourceCore=energyFactors?energyFactors.filter(([k])=>k==='core'):[];
 const achievementSnapshot=OP.fromOptions({achievementMultiplier,achievementEffects});
 const {extraSpeedFactors:speedSources,conjunctionMultiplier:alignmentEffect,clickMultiplier:clickEffect,dustMultiplier:dustEffect}=OP.lowerModifiers({extraSpeedFactors,conjunctionMultiplier,clickMultiplier,dustMultiplier},achievementSnapshot);
 const higherSpeed=speedSources.reduce((v,[,x])=>W.mul(v,x),1);
 const completed=new Set(challengeRewards), pricePower=priceExponent*(challenge===2?2:1)*(completed.has(2)?.95:1);
const externalFlow=Math.max(.01,Math.min(100,Number(baseTimeFlow)||2.53)),elementTime=Math.max(.01,Number(timeFlow)||2.53)/externalFlow,timeFactors=[['timeStar',has(28)?1.25:1],['timeElement',elementTime],['timeAnomaly',completed.has(5)?1.2:1],...extraTimeFactors],displayFlow=timeFactors.reduce((v,[,x])=>W.mul(v,x),1),flow=W.mul(externalFlow,displayFlow),baseTick=OGProgression.TICK_SECONDS,dt=W.mul(baseTick,displayFlow),wideTime=typeof dt!=='number'||dt>1e15,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*externalFlow/baseTick+1e-10);
let E=initialEnergy??10,H=E,S=W.floor(W.max(0,dust)),earnedTotal=W.floor(W.max(earned,S)),lifetimeDust=W.max(totalEarnedDust??earnedTotal,earnedTotal),lifetimePeak=W.max(totalPeak,H),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce(W.intAdd,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0),orbitPhase=Array(8).fill(0);let sourceSpark=0,sourceOrbitBase=1,sourceBoost=0,sourceBase=0,sourceSpeed=1,sourceStarEnergy=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=W.mul(touchReward(1,!!U[3],!!has(3)),clickEffect);
const orbitOutput=OP.evaluate({nodes:[...m],achievementEffects:achievementSnapshot,lateMultiplier:allOrbitMultiplier}),allprod=orbitOutput.early,dm=(has(29)?2:1)*(has(30)?(W.cmp(rounds,40)>=0?5:1+Number(rounds)/10):1)*(has(32)?3:1)*(constellation4?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(constellation1?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
// III explicitly tracks dust earned in this nova cycle; inherited nodes are not income.
const spent=0; // Recommendation is based on earned dust, not inherited star cost.
let ct=charge*(U[5]?.75:1),sampleEvery=sampleEveryTick?1:Math.max(1,Math.floor(.1*externalFlow/baseTick)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
let prePurchaseEnergy=E;
let roundGameTime=0,roundProductionTime=0,passiveRemainder=0,overdriveCharge=resetFrom?.overdriveCharge||0,autoTouchPhase=resetFrom?.autoTouchPhase||0,autoTouchCount=resetFrom?.autoTouchCount||0;
if(resume){
 overdriveCharge=resume.overdriveCharge||0;autoTouchPhase=resume.autoTouchPhase||0;autoTouchCount=resume.autoTouchCount||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;prePurchaseEnergy=resume.prePurchaseEnergy??E;H=resume.peak;S=W.floor(resume.dust);earnedTotal=W.floor(resume.earned);lifetimeDust=W.max(resume.totalEarnedDust??totalEarnedDust??earnedTotal,earnedTotal);lifetimePeak=W.max(W.max(resume.totalPeak??0,totalPeak),H);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=typeof L==='string'||W.high(resume.gravityPrice)?resume.gravityPrice:W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>typeof n[i]==='string'&&!/^\d+$/.test(n[i])?W.mul(v,W.pow(growth[i],W.mul(n[i],pricePower))):typeof n[i]==='string'?W.fromExact(new W.Dec(v).log(10).plus(Rules.priceGrowthLog(i,pricePower).times(n[i]))):W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce(W.intAdd,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);orbitPhase.splice(0,8,...(resume.orbitPhase??resume.orbitTurns.map(v=>typeof v==='number'?v%1:0)));
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;roundProductionTime=resume.roundProductionTime??W.mul(roundGameTime,displayFlow);bestCollapseGameTime=resume.bestCollapseGameTime??bestCollapseGameTime;sourceSpark=resume.sourceSpark;sourceOrbitBase=resume.sourceOrbitBase??1;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceSpeed=resume.sourceSpeed;sourceStarEnergy=resume.sourceStarEnergy;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
}
const enabled=(kind,i)=>automationEnabled(automation,kind,milestoneRecord,m,i);
 const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 if(challenge===3){overdriveCharge=0;active=0}else overdriveCharge=Math.min(maxOverdrive(),Math.max(0,overdriveCharge));
 const frame=()=>({time:elapsed,autoTouchPhase,autoTouchCount,overdriveBonus,overdriveDecay,overdriveCharge,overdrive:1+Math.min(maxOverdrive(),overdriveCharge),overdriveMax:1+maxOverdrive(),challenge,roundGameTime,roundProductionTime,bestCollapseGameTime,energy:E,prePurchaseEnergy,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)}),charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:Rules.conjunctionEnergy({anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1}).value,conjunctionSpeed:Rules.conjunctionSpeed(has(5)),flow,externalFlow,displayFlow,timeFactors,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),orbitPhase:orbitPhase.slice(),sourceSpark,sourceOrbitBase,sourceBoost,sourceBase,sourceSpeed,sourceStarEnergy,sourceFactors,speedFactors,displayFactorGroups,allOrbitProduction:orbitOutput.value,orbitProductionContext:{achievementEffects:achievementSnapshot,lateMultiplier:orbitOutput.late},lowerEffectContext:{clickMultiplier,conjunctionMultiplier,dustMultiplier,orbitSpeedMultiplier,extraSpeedFactors},sourceSparkSpeed:orbitSpeeds?.[0]??1,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0,growthFactors=growth.map((g,i)=>Rules.priceGrowth(i,pricePower));
// Price transitions persist for this production round.
// In unbounded late batching the scalar block and purchase-result caches
// are disabled. Transient nodes need only their actual price and factor.
const makePrice=lateBatch?(value,factor)=>({value,log:W.log(value),factor}):priceNode;
const nextPrice=lateBatch?node=>makePrice(W.mul(node.value,node.factor),node.factor):advancePrice;
const pn=prices.map((v,i)=>makePrice(v,growthFactors[i])),upgradeLogs=uc.map(Math.log10),freeWell=!!has(14);
let gn=makePrice(gp,gr);
// Keep a sorted stream of currently enabled prices. Stable rank reproduces
// the original scan order (orbits, upgrades, well), including equal prices.
const candidates=[];
const less=(a,b)=>W.high(a.value)||W.high(b.value)?W.cmp(a.value,b.value)<0||W.cmp(a.value,b.value)===0&&a.rank<b.rank:typeof a.value==='number'&&typeof b.value==='number'?a.value<b.value||a.value===b.value&&a.rank<b.rank:a.log<b.log||a.log===b.log&&a.rank<b.rank;
function insertCandidate(q,list=candidates){let l=0,h=list.length;while(l<h){const m=(l+h)>>1;if(less(q,list[m]))h=m;else l=m+1}list.splice(l,0,q)}
for(let i=0;i<maxorb;i++)if(buyOrbit[i])insertCandidate({k:i,rank:i,value:prices[i],log:pn[i].log,node:pn[i]});
if(buyUpgrade)for(let i=0;i<10;i++)if(!U[i])insertCandidate({k:9+i,rank:8+i,value:uc[i],log:upgradeLogs[i]});
if(buyWell)insertCandidate({k:8,rank:18,value:gp,log:gn.log,node:gn});
// Cache deterministic 128-purchase price-only transitions. A block can
// execute only when every debit would round to the exact same wallet.
// Otherwise replay the unchanged scalar purchase loop.
const blockSize=128;
function purchaseBlock(){
 const key=candidates.map(q=>q.rank+':'+(q.node?.id??0)).join(',');
 let block=purchaseBlocks.get(key);if(block)return block;
 const list=candidates.map(q=>({...q})),counts=Array(19).fill(0);
 let max=0,maxLog=-Infinity,count=0;
 for(;count<blockSize&&list.length;count++){
  const q=list.shift();counts[q.k]++;maxLog=Math.max(maxLog,q.log);max=typeof q.value==='number'&&typeof max==='number'?Math.max(max,q.value):Infinity;
  if(q.node){q.node=nextPrice(q.node);q.value=q.node.value;q.log=q.node.log;insertCandidate(q,list)}
 }
 block={list,counts,max,maxLog,count};
 if(purchaseBlocks.size>=4096)purchaseBlocks.clear();
 purchaseBlocks.set(key,block);return block;
}
function moveFirst(q){let i=1;while(i<candidates.length&&less(candidates[i],q)){candidates[i-1]=candidates[i];i++}candidates[i-1]=q}
function buyAll(){
 if(!candidates.length)return;
 const head=candidates[0],numeric=typeof E==="number"&&typeof head.value==="number";
 if((W.high(E)||W.high(head.value)?W.cmp(head.value,E)>0:numeric?head.value>E:head.log>W.log(E))&&!(numeric&&head.value-E<=1e-12*Math.max(1,head.value)))return;
 // Only large purchase bursts justify building cache keys.
 const key=!lateBatch&&!W.layered(E)&&(typeof E==="number"?numeric&&E>=1e20&&E/head.value>=1e8:W.log(E)-head.log>=8)?typeof E+":"+String(E)+"|"+candidates.map(q=>q.rank+":"+(q.node?.id??0)).join(",")+"|"+freeWell:null;
 const counts=Array(8).fill(0);let walletLog=typeof E==='number'?null:W.log(E),normalizedWallet=false,dirtyWallet=false;
 const getLog=()=>walletLog??(walletLog=W.log(E));
 const debit=(v,vl)=>{
  if(W.high(E)||W.high(v)){E=W.sub(E,v);walletLog=null;normalizedWallet=false;dirtyWallet=false;return}
  if(typeof E==='number'&&typeof v==='number'){E=E>v?E-v:0;walletLog=null;return}
  const wl=getLog();if(wl<=vl){E=0;walletLog=-Infinity;dirtyWallet=false;return}
  const next=vl-wl<=-17?wl:wl+Math.log10(1-10**(vl-wl));
  if(next===wl&&normalizedWallet)return;
  // Wide.from formats a mantissa to 15 significant digits. If the
  // entire conservative rounding interval maps to the same binary64
  // logarithm, materialize the string only at the end of this tick.
  if(typeof E==='string'&&next>=300&&Number.isFinite(next)){
   const exp=Math.floor(next),center=Math.log10(10**(next-exp));
   if(exp+(center-1e-14)===next&&exp+(center+1e-14)===next){walletLog=next;normalizedWallet=true;dirtyWallet=true;return}
  }
  E=W.from(next);walletLog=W.parseLog(E);normalizedWallet=next===walletLog;dirtyWallet=false;
 };
 let j=0;const memo=key===null?null:purchaseResults.get(key);if(memo){E=memo.energy;for(let k=0;k<8;k++)counts[k]=memo.counts[k];L+=memo.wells;for(const k of memo.upgrades){U[k]=1;if(k===5)ct*=.75}
 candidates.length=0;for(const q of memo.list){const copy={...q};candidates.push(copy);if(q.k<8){pn[q.k]=q.node;prices[q.k]=q.value}else if(q.k===8){gn=q.node;gp=q.value}}
 }else{const oldL=L,oldU=key===null?null:U.slice();
 // First purchases use purchased levels, never generated inventory.
 // Candidates are already price sorted, so first buys have stable
 // cheapest-first order without sorting the normal hot path again.
 const firstPending=q=>q.k<8?PM.first(n[q.k]):q.k===8?PM.first(L):true;
 if(candidates.some(firstPending)){
  for(const q of candidates.filter(firstPending)){
   if(j>=2000)break;
   const {k,value:v,log:vl}=q;
   if((W.high(E)||W.high(v)?W.cmp(v,E)>0:typeof v==='number'&&typeof E==='number'?v>E:vl>getLog())&&!(typeof v==='number'&&typeof E==='number'&&v-E<=1e-12*Math.max(1,v)))break;
   candidates.splice(candidates.indexOf(q),1);
   if(k<8){debit(v,vl);counts[k]=1;pn[k]=nextPrice(pn[k]);prices[k]=pn[k].value;q.value=prices[k];q.log=pn[k].log;q.node=pn[k];insertCandidate(q)}
   else if(k===8){if(!freeWell)debit(v,vl);L=W.intAdd(L,1);gn=nextPrice(gn);gp=gn.value;q.value=gp;q.log=gn.log;q.node=gn;insertCandidate(q)}
   else{debit(v,vl);U[k-9]=1;if(k===14)ct*=.75}
   j++;
  }
  if(dirtyWallet){E=W.from(walletLog);dirtyWallet=false}
 }


 // Fast-forward blocks only when affordability and unchanged debit are proven.
 if(key!==null&&candidates.length&&(typeof E==='number'?typeof candidates[0].value==='number'&&E-candidates[0].value===E:walletLog-candidates[0].log>=17&&W.from(walletLog)===E)){
  while(j+blockSize<=2000&&candidates.length){
   const block=purchaseBlock();
   if(!block.count||(typeof E==='number'?!Number.isFinite(block.max)||E-block.max!==E:block.maxLog-walletLog>-17))break;
   for(let k=0;k<8;k++)counts[k]+=block.counts[k];
   L+=block.counts[8];for(let k=9;k<19;k++)if(block.counts[k]){U[k-9]=1;if(k===14)ct*=.75}
   candidates.length=0;for(const q of block.list){const copy={...q};candidates.push(copy);if(q.k<8){pn[q.k]=q.node;prices[q.k]=q.value}else if(q.k===8){gn=q.node;gp=q.value}}
   j+=block.count;
  }
 }
 let layeredSettled=false;
 const bulk=()=>{if((lateBatch||W.layered(E))&&candidates.length&&candidates.every(q=>q.k<=8)){
  if((unboundedLateBuy||W.layered(E))&&(W.log(E)>=1e14||W.high(E)||candidates.some(q=>W.high(q.value)))){
   const list=candidates.slice(),batch=highPurchase(E,list.map(q=>({...q,ratioLog:q.k===8?new W.Dec(gr).log(10):Rules.priceGrowthLog(q.k,pricePower),paid:q.k!==8||!freeWell})));
   if(batch){
    layeredSettled=!!batch.approximate;
    E=batch.energy;walletLog=null;normalizedWallet=false;dirtyWallet=false;candidates.length=0;
    for(let i=0;i<list.length;i++){
     const q=list[i],c=batch.counts[i],value=batch.next[i];
     q.node=makePrice(value,q.node.factor);q.value=value;q.log=q.node.log;
     if(q.k<8){counts[q.k]=W.intAdd(counts[q.k],c);pn[q.k]=q.node;prices[q.k]=value}else{L=W.intAdd(L,c);gn=q.node;gp=value}
     insertCandidate(q);
    }
    return;
   }
  }

  const batch=purchasePrefix(E,candidates.map(q=>({...q,paid:q.k!==8||!freeWell})),unboundedLateBuy?Number.MAX_SAFE_INTEGER:2000-j);
  if(batch){
   if(batch.cost!==-Infinity)debit(W.from(batch.cost),batch.cost);
   const list=candidates.slice();candidates.length=0;
   for(let i=0;i<list.length;i++){
    const q=list[i],n=batch.counts[i];
    if(n){const value=W.from(q.log+n*Math.log10(q.node.factor));q.node=makePrice(value,q.node.factor);q.value=value;q.log=q.node.log;
     if(q.k<8){counts[q.k]+=n;pn[q.k]=q.node;prices[q.k]=value}else{L+=n;gn=q.node;gp=value}
    }
    insertCandidate(q);
   }
   if(!unboundedLateBuy)j+=batch.n;
  }
 }};
 bulk();
 for(;j<2000&&!layeredSettled;j++){
  const q=candidates[0];if(!q)break;const {k,value:v,log:vl}=q;
  if((W.high(E)||W.high(v)?W.cmp(v,E)>0:typeof v==='number'&&typeof E==='number'?v>E:vl>getLog())&&!(typeof v==='number'&&typeof E==='number'&&v-E<=1e-12*Math.max(1,v)))break;
  if(k<8){debit(v,vl);counts[k]=W.intAdd(counts[k],1);pn[k]=nextPrice(pn[k]);prices[k]=pn[k].value;q.value=prices[k];q.log=pn[k].log;q.node=pn[k];moveFirst(q)}
  else if(k===8){if(!freeWell)debit(v,vl);L=W.intAdd(L,1);gn=nextPrice(gn);gp=gn.value;q.value=gp;q.log=gn.log;q.node=gn;moveFirst(q)}
  else{candidates.shift();debit(v,vl);U[k-9]=1;if(k===14)ct*=.75;if(unboundedLateBuy||W.layered(E))bulk()}
 }

 if(dirtyWallet)E=W.from(walletLog);
 if(key!==null&&j>=128){if(purchaseResults.size>=4096)purchaseResults.clear();purchaseResults.set(key,{energy:E,counts:counts.slice(),wells:L-oldL,upgrades:U.flatMap((v,i)=>v&&!oldU[i]?[i]:[]),list:candidates.map(q=>({...q})),j})}
 }
 for(let k=0;k<8;k++){
  const c=counts[k];if(!c)continue;n[k]=W.intAdd(n[k],c);buys=W.intAdd(buys,c);
  if(typeof c==='string'){N[k]=Number.isSafeInteger(N[k])||typeof N[k]==='string'&&/^\d+$/.test(N[k])?W.intAdd(N[k],c):W.add(N[k],c)}
  else if(Number.isSafeInteger(N[k])&&N[k]<=Number.MAX_SAFE_INTEGER-c)N[k]+=c;
  else if(typeof N[k]==='string'&&!N[k].includes('e'))N[k]=W.intAdd(N[k],c);
  else for(let i=0;i<c;i++){const next=W.add(N[k],1);if(next===N[k])break;N[k]=next}
 }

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

 const turnSpeed=Array(8).fill(0),completedTurns=Array(8).fill(0);
const points=[frame()],manualPurchaseResults=[];
// Automatic purchases are settled at the end of each production tick, including the first tick after a reset or resume.
for(let step=0;step<steps;step++){

 // Copper schedules discrete touches per game second, independent of rendering.
 // Keep the fractional phase when resuming the same round.
 let touches;
 if(wideTime){
  touches=W.floor(W.add(autoTouchPhase,W.mul(Math.max(0,autoTouchRate),dt)));
  autoTouchPhase=0;autoTouchCount=W.add(autoTouchCount,touches);
  // Production work may be huge, but overdrive decay advances on the base clock.
  // A positive integral automatic touch rate saturates the bounded charge here.
  overdriveCharge=challenge===3?0:W.cmp(touches,0)>0?maxOverdrive():Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*baseTick);
 }else{
  autoTouchPhase+=Math.max(0,autoTouchRate)*dt;
  touches=Math.floor(autoTouchPhase+1e-10);
  autoTouchPhase=Math.max(0,autoTouchPhase-touches);autoTouchCount=W.add(autoTouchCount,touches);
  overdriveCharge=challenge===3?0:Math.min(maxOverdrive(),Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*baseTick)+touches*touchCharge(!!has(3)));
 }
 if(challenge!==3&&active<=1e-9){ct=wideTime?0:Math.max(0,ct-dt);if(ct<=1e-9)ct=0;if(ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1)}}
 const A=active>1e-9,well=Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)});let large=typeof allprod!=='number'||wideTime||typeof higherSpeed!=='number'||typeof well!=='number'||typeof buys==='string'&&!/^\d+$/.test(buys)||W.layered(E)||W.layered(S)||W.layered(earnedTotal);
 const rev=Rules.revolution({well,upgrade:U[2],star:has(22),constellation:constellation3,element:orbitSpeedMultiplier,active:A,conjunctionStar:has(5),overdrive:1+Math.min(maxOverdrive(),overdriveCharge),higher:higherSpeed,extra:speedSources,allOrbit:allprod,wide:large});large=rev.wide;const revolution=rev.value,G=rev.combined,tier=Rules.tierBase({upgrade:U[4],star:has(18),bonus:tierBonus,anomaly:completed.has(6),challenge:challenge===6});
 for(let i=0;i<maxorb;i++){turnSpeed[i]=large?W.mul(revolution,1/period[i],U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,orbitSpeeds?.[i]??1):revolution/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1)*(orbitSpeeds?.[i]??1);completedTurns[i]=0;}
 for(let i=0;i<maxorb;i++){if(W.cmp(N[i],0)<=0)continue;if(wideTime||typeof turnSpeed[i]==='string'||dt*turnSpeed[i]>1e15){const advance=W.mul(dt,turnSpeed[i]);completedTurns[i]=W.floor(advance);orbitPhase[i]=0;orbitTurns[i]=W.add(orbitTurns[i],advance);continue}const advance=dt*turnSpeed[i],total=orbitPhase[i]+advance;const cycles=Math.floor(total+1e-10);completedTurns[i]=cycles;orbitPhase[i]=Math.max(0,total-cycles);orbitTurns[i]=W.add(orbitTurns[i],advance);}
 const energyRule=Rules.energyProduction({upgrades:U,buys,well:L,earned:earnedTotal,dust:S,dustExponentBonus,star15:has(15),star19:has(19),star20:has(20),star25:has(25),external:energyMultiplier,anomaly:anomalyEnergy,conjunction:{active:A,anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1},wide:large});
 const {value:em,earnedFactor,dustFactor}=energyRule,tier0=Rules.tierMultiplier(tier,n[0]),w=Rules.windEnergy(roundGameTime,has(16)),logmul=Rules.logEnergy(E,U[8],large);
 sourceSpark=N[0];
 // Orbit output and energy-only output are distinct. Heat Death's active
 // rule applies to the former; its completed reward applies to their product.
 const orbitBase=W.mul(tier0,allprod,outputBonuses[0],combinedOrbit?.[0]??1);
 const energyOnly=W.mul(em,w,logmul);
 sourceOrbitBase=orbitBase;
 if(challenge===4){
  const adjusted=W.mul(W.pow(orbitBase,orbitExponent),energyOnly);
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
 // Video 00-19-29: 0.5% of passive game-second production, minimum one; click upgrade x3. Star x10 is explicit. Manual overdrive is modeled separately.
 autoTouchEnergy=touchReward(orbitProduction,!!U[3],!!has(3));if(clickEffect!==1)autoTouchEnergy=W.mul(autoTouchEnergy,clickEffect);
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 rate=W.add(orbitProduction,sourceBase);E=W.add(E,W.add(dt,W.mul(autoTouchEnergy,touches)));if(W.cmp(completedTurns[0],0)>0)E=W.add(E,W.mul(orbitProduction,wideTime||typeof turnSpeed[0]==='string'||dt*turnSpeed[0]>1e15?dt:completedTurns[0]/turnSpeed[0]));
 for(let i=1;i<maxorb;i++){orbitRates[i]=challenge===4?W.mul(N[i],1/period[i],W.pow(W.mul(allprod,Rules.tierMultiplier(tier,n[i]),outputBonuses[i]),orbitExponent),revolution,U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1):W.mul(N[i],1/period[i],W.pow(W.mul(G,Rules.tierMultiplier(tier,n[i]),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonuses[i]),orbitExponent));if(hasOrbitMultiplier)orbitRates[i]=W.mul(orbitRates[i],scaledOrbit[i]);if(orbitSpeeds)orbitRates[i]=W.mul(orbitRates[i],orbitSpeeds[i]??1);if(W.cmp(completedTurns[i],0)>0)N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],wideTime||typeof turnSpeed[i]==='string'||dt*turnSpeed[i]>1e15?dt:completedTurns[i]/turnSpeed[i]));}
 if(challenge===5)E=W.mul(E,W.pow(.9,dt));
 if(energyHardCap!==null&&W.cmp(E,energyHardCap)>0)E=energyHardCap;
 if(A)active=wideTime?0:active-dt;H=W.max(H,E);lifetimePeak=W.max(lifetimePeak,H);D=Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling((step+1)*baseTick/externalFlow):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1));
 if(challenge===null&&(passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0){const raw=W.add(passiveRemainder,W.mul(D,W.mul((passive?passiveFraction:0)+milestonePassiveFraction,dt)));const gain=W.floor(raw);passiveRemainder=W.sub(raw,gain);S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain);lifetimeDust=W.add(lifetimeDust,gain)}
 elapsed=(step+1)*baseTick/externalFlow;roundGameTime+=baseTick;roundProductionTime=W.add(roundProductionTime,dt);
 prePurchaseEnergy=E; // snapshot this tick before any purchase debit
 if(beforePurchases)beforePurchases(elapsed);
 // Manual lower-layer purchases are FIFO and are evaluated against this
 // tick's produced resources, before automatic buying.
 if(step===0)for(const request of purchaseRequests){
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
 if(step===0&&manualPurchaseResults.length){
  candidates.length=0;
  for(let i=0;i<8;i++)pn[i]=makePrice(prices[i],growthFactors[i]);
  gn=makePrice(gp,gr);
  for(let i=0;i<maxorb;i++)if(buyOrbit[i])insertCandidate({k:i,rank:i,value:prices[i],log:pn[i].log,node:pn[i]});
  if(buyUpgrade)for(let i=0;i<10;i++)if(!U[i])insertCandidate({k:9+i,rank:8+i,value:uc[i],log:upgradeLogs[i]});
  if(buyWell)insertCandidate({k:8,rank:18,value:gp,log:gn.log,node:gn});
 }
 if(anyPurchase)buyAll();
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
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
 return {clock,external,multiplier,allOrbitProduction:f.allOrbitProduction??1,speed,core,spark,total:W.mul(f.gameRate??0,clock),rates:(f.orbitRates||[]).map(x=>W.mul(x,clock)),sourceFactors:expand(f.sourceFactors),speedFactors:expand(f.speedFactors),timeFactors:active?expand(f.timeFactors):[],internalSpeed,postSparkSpeed:f.sourceSparkSpeed??1,realRate:f.rate??0};
}
function affordableOrbit(f,i){
 const first=f.prices[i];if(i<0||i>=f.maxorb||W.cmp(first,0)<=0||W.cmp(first,f.energy)>0)return {count:0,cost:first,next:first};
 if(W.high(f.energy)||W.high(first)||W.log(f.energy)-W.log(first)>4000*Math.log10(Rules.priceGrowth(i,f.pricePower??1))){
  const b=W.geometricPurchase(f.energy,[{value:first,node:{factor:Rules.priceGrowth(i,f.pricePower??1)},ratioLog:Rules.priceGrowthLog(i,f.pricePower??1),paid:true}]);
  return b?{count:b.counts[0],cost:b.counts[0]?b.cost:first,next:b.next[0],energy:b.energy}:{count:0,cost:first,next:first};
 }
 let count=0,cost=0,next=first;
 while(count<4000&&W.cmp(next,W.sub(f.energy,cost))<=0){cost=W.add(cost,next);count++;next=W.mul(next,growth[i]**(f.pricePower??1))}
 return {count,cost:count?cost:first,next};
}
function affordableWell(f){
 const first=f.gravityPrice,ratio=f.nodes.includes(27)?7:10,paid=!f.nodes.includes(14);
 if(f.challenge===0||W.cmp(first,0)<=0||W.cmp(f.energy,first)<0)return {count:0,cost:first,next:first,energy:f.energy};
 if(W.high(f.energy)||W.high(first)||W.log(f.energy)-W.log(first)>4000*Math.log10(ratio)){
  const b=W.geometricPurchase(f.energy,[{value:first,node:{factor:ratio},paid}]);
  if(b)return {count:b.counts[0],cost:paid?b.cost:W.div(b.next[0],ratio),next:b.next[0],energy:b.energy};
 }
 const g=Math.log10(ratio),h=W.log(f.energy)-W.log(first);
 const raw=paid?Math.log1p((ratio-1)*10**Math.min(300,h))/Math.log(ratio):1+h/g;
 let count=Math.max(1,Math.floor(paid&&h>300?(h+Math.log10(ratio-1))/g:raw));
 if(!Number.isSafeInteger(count))return {count:0,cost:first,next:first,energy:f.energy};
 const total=k=>k<=0?0:paid?W.mul(first,W.div(W.sub(W.pow(ratio,k),1),ratio-1)):W.mul(first,W.pow(ratio,k-1));
 // Correct integer boundary with the actual wide arithmetic.
 for(let k=0;k<3&&count>0&&W.cmp(total(count),f.energy)>0;k++)count--;
 for(let k=0;k<3&&W.cmp(total(count+1),f.energy)<=0;k++)count++;
 const cost=count?total(count):first,next=W.mul(first,W.pow(ratio,count));
 return {count,cost,next,energy:paid&&count?W.sub(f.energy,cost):f.energy};
}
function bestCollapseTime(f){const age=Math.max(0,f.roundGameTime||0);return f.bestCollapseGameTime==null?age:Math.min(f.bestCollapseGameTime,age)}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){const reward=W.mul(touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3)),q.lowerEffectContext?.clickMultiplier??1,OP.achievementFactor(q.orbitProductionContext?.achievementEffects,'click'));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);q.totalPeak=W.max(q.totalPeak??0,q.peak);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=q.challenge===3?0:Math.min(cap,(q.overdriveCharge||0)+touchCharge(q.nodes.includes(3)));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=buy.energy??W.sub(q.energy,buy.cost);q.orbits[i]=typeof buy.count==='string'&&Number.isSafeInteger(q.orbits[i])?W.intAdd(q.orbits[i],buy.count):W.add(q.orbits[i],buy.count);q.purchases[i]=W.intAdd(q.purchases[i],buy.count);q.prices[i]=buy.next}
 else if(kind==='allOrbits'){
  const freeWell=q.nodes.includes(14),gr=q.nodes.includes(27)?7:10;
  const list=Array.from({length:q.maxorb},(_,i)=>({i,rank:i,value:q.prices[i],level:q.purchases[i],node:{factor:Rules.priceGrowth(i,q.pricePower??1)},paid:true}));
  if(q.challenge!==0)list.push({i:8,rank:18,value:q.gravityPrice,level:q.gravity,node:{factor:gr},paid:!freeWell});
  let count=0;
  function apply(x,k,next){if(W.cmp(k,0)<=0)return;count++;x.level=W.intAdd(x.level,k);x.value=next;
   if(x.i===8){q.gravity=x.level;q.gravityPrice=next}
   else{q.purchases[x.i]=x.level;q.orbits[x.i]=typeof k==='string'&&Number.isSafeInteger(q.orbits[x.i])?W.intAdd(q.orbits[x.i],k):W.add(q.orbits[x.i],k);q.prices[x.i]=next}
  }
  function one(x){if(W.cmp(x.value,q.energy)>0)return false;if(x.paid)q.energy=W.sub(q.energy,x.value);apply(x,1,W.mul(x.value,x.node.factor));return true}
  for(const x of list.filter(x=>PM.first(x.level)).sort((a,b)=>W.cmp(a.value,b.value)||a.rank-b.rank))if(!one(x))break;
  if(W.high(q.energy)||list.reduce((v,x)=>v+Math.max(0,(W.log(q.energy)-W.log(x.value))/Math.log10(x.node.factor)),0)>20000){
   const b=highPurchase(q.energy,list.map(x=>({...x,ratioLog:x.i===8?new W.Dec(gr).log(10):Rules.priceGrowthLog(x.i,q.pricePower??1)})));
   if(b){q.energy=b.energy;for(let i=0;i<list.length;i++)apply(list[i],b.counts[i],b.next[i])}
  }else for(let j=0;j<20000;j++){let best=null;for(const x of list)if(!best||W.cmp(x.value,best.value)<0)best=x;if(!best||!one(best))break}
  if(!count)return null;
 }
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='wellMax'){const buy=affordableWell(q);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='well'){if(W.cmp(q.energy,q.gravityPrice)<0)return null;if(!q.nodes.includes(14))q.energy=W.sub(q.energy,q.gravityPrice);q.gravity=W.intAdd(q.gravity,1);q.gravityPrice=W.mul(q.gravityPrice,q.nodes.includes(27)?7:10)}
 else if(kind==='conjunction'){if(q.challenge===3||q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(q.challenge!=null||W.cmp(q.reward,0)<=0)return null;return simulate({...q.lowerEffectContext,nodes:q.nodes,previous:q.nodes,achievementEffects:q.orbitProductionContext?.achievementEffects,allOrbitMultiplier:q.orbitProductionContext?.lateMultiplier??1,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),totalEarnedDust:W.add(q.totalEarnedDust??q.earned,q.reward),totalPeak:W.max(q.totalPeak??0,q.peak),rounds:W.intAdd(q.rounds,1),bestCollapseGameTime:bestCollapseTime(q),retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],baseTimeFlow:q.externalFlow??1,timeFlow:(q.externalFlow??1)*(q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1),extraTimeFactors:(q.timeFactors||[]).filter(([k])=>!["timeStar","timeElement","timeAnomaly"].includes(k)),autoTouchRate:q.autoTouchRate,overdriveBonus:q.overdriveBonus,overdriveDecay:q.overdriveDecay,resetFrom:q,seconds:0}).points[0]}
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
const nextGate=completed=>gates.find((_,i)=>!completed.includes(i))??306;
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
const challengeRecommended=(i,cap,completed=[],active=null)=>active===null&&!completed.includes(i)&&cap>=gates[i];
const rewardAt=(peak,cap,record=0,levels={},stars=nodes,rewardMultiplier=1)=>{
 if(W.cmp(peak,1e40)<0||cap<40)return 0;
 // Live gate-e146 samples support a linear 10% of cap reward per excess log decade.
 const h=novaEnergyLog(peak),overCap=1+.1*Math.max(0,h-cap);
 const raw=W.mul(W.mul(coreFactor(record,levels,stars),W.pow(10,.15*(Math.min(h,cap)-40))),overCap);
 return W.floor(rewardMultiplier===1?raw:W.mul(raw,rewardMultiplier));
};
// Retain 1% of the current balance; Silicon sets a minimum, not a replacement or additive bonus.
const startingDust=(balance,levels={})=>W.max(W.floor(W.mul(balance??0,.01)),(levels.Si||0)>0?10**effectOf(levels,'Si'):0);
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
const elementPrerequisites={He:'H',Li:'He',C:'He',N:'C',O:'C',Ne:'O',Na:'O',Mg:'O',Al:'Mg',Si:'Mg',S:'Si',Cl:'S',Ar:'S',K:'Ar',Ca:'Ar',Fe:'Si',Ni:'Fe',Cu:'Fe'};
const elementChallenge={Na:2,Mg:2,Al:2,Si:2,S:2,Cl:2,Ar:2,K:4,Ca:4,Fe:4,Ni:4,Cu:4};
function elementRequirements(k){return {anomalies:elementChallenge[k]??0,prerequisite:elementPrerequisites[k]??null,known:!!costs[k]};}
function elementLock(k,levels={},completed=[]){
 const requirements=elementRequirements(k),challenge=requirements.anomalies;if(challenge!==undefined&&new Set(completed).size<challenge)return {kind:'challenge',required:challenge,remaining:challenge-new Set(completed).size,certain:true};
 const prior=requirements.prerequisite;if(prior&&W.cmp(levels[prior]||0,1)<0)return {kind:'element',symbol:prior,certain:true};
 if(!requirements.known)return {kind:'unknown',certain:false};
 return null;
}
function synthesize(state,k){
 const l=state.levels[k]||0,c=costs[k]?.(l);
 return OGProgression.purchase({allowed:!elementLock(k,state.levels,state.completedChallenges)&&(maxLevel(k)===Infinity||W.cmp(l,maxLevel(k))<0),balance:state.cores,cost:c,compare:W.cmp,subtract:(a,b)=>W.floor(W.sub(a,W.floor(b))),commit:balance=>{state.cores=balance;state.levels[k]=W.intAdd(l,1)}});
}
// Cache unchanged candidate prices within a pass; preserve the original
// order and debit rounding. Recheck locked prerequisites after each purchase.
function buyElements(state,limit=Infinity){
 const keys=Object.keys(costs),entries=keys.map(k=>({k,l:-1,c:null,locked:true}));
 let bought=0;
 const refresh=e=>{const l=state.levels[e.k]||0;e.l=l;e.locked=(maxLevel(e.k)!==Infinity&&W.cmp(l,maxLevel(e.k))>=0)||!!elementLock(e.k,state.levels,state.completedChallenges);e.c=e.locked?null:costs[e.k](l)};
 for(const e of entries)refresh(e);
 while(W.cmp(bought,limit)<0){
  let pick=null,firstPick=null;
  for(const e of entries)if(!e.locked){
   if(!pick||W.cmp(e.c,pick.c)<0)pick=e;
   if(OGPurchaseMath.first(e.l)&&W.cmp(e.c,state.cores)<=0&&(!firstPick||W.cmp(e.c,firstPick.c)<0))firstPick=e;
  }
  pick=firstPick||pick;
  if(!pick||W.cmp(state.cores,pick.c)<0)break;
  // Only unbounded, already unlocked geometric streams remain after
  // all affordable finite upgrades and prerequisite first purchases.
  // A large absolute wallet is not a large purchase burst. Keep the
   // original cheap, ordered scalar settlement for a small affordable
   // prefix; reserve Decimal/BigInt for genuinely large counts or
   // price edges whose unit increments cannot be represented.
   if(limit===Infinity&&(W.high(state.cores)||W.high(pick.c)||W.log(state.cores)-W.log(pick.c)>512)){
   const open=entries.filter(e=>!e.locked);
   const finite=open.some(e=>(maxLevel(e.k)!==Infinity||W.cmp(e.l,0)===0)&&W.cmp(e.c,state.cores)<=0);
   if(!finite){
    const streams=open.filter(e=>maxLevel(e.k)===Infinity);
    if(!streams.length)break;
    const batch=OGPurchaseMath.precise(state.cores,streams.map(e=>({value:e.c,node:{factor:elementRatio(e.k)},rank:keys.indexOf(e.k),paid:true})));
    if(batch){state.cores=W.floor(batch.energy);for(let i=0;i<streams.length;i++){const n=batch.counts[i];if(W.cmp(n,0)>0){const e=streams[i];state.levels[e.k]=W.intAdd(e.l,n);bought=W.intAdd(bought,n)}}}
    break;
   }
  }
  state.cores=W.floor(W.sub(state.cores,W.floor(pick.c)));state.levels[pick.k]=W.intAdd(pick.l,1);bought=W.intAdd(bought,1);
  refresh(pick);for(const e of entries)if(e.locked&&e!==pick)refresh(e);
 }
 return bought;
}
function initial({capStart=50,fromStart=false,startPreset=null}={}){return {cores:0,earnedCores:0,record:0,milestoneRecord:0,starNodes:fromStart?[]:[...nodes],starPrevious:fromStart?[]:[...nodes],cap:Math.min(capStart,gates[0]),capReserve:Math.min(16,Math.max(0,capStart-gates[0])),novaCount:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,levels:{H:0,C:0,O:0,He:0,N:0,Ag:0,Ar:0},completedChallenges:[],challenge:null,challengeGameAge:0,dust:0,earned:0,totalEarnedDust:0,totalPeak:0,rounds:0,totalCollapses:0,bestCollapseGameTime:null,lower:null}}
 const lowerOptions=(state,{automation,timeFlow,achievements,achievementMultiplier=1,achievementEffects=null,higherEffects=null})=>{const a=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});achievements=a.count;const energy=elementEnergy(state.cores,state.levels,state.record,achievements,state.challenge);const options={automation,achievementMultiplier:a.multiplier,achievementEffects:a,nodes:state.starNodes,previous:state.starPrevious,retained:[],supernovaRecord:state.record,milestoneRecord:state.milestoneRecord,passiveFraction:.01,milestonePassiveFraction:milestoneEffects(state.milestoneRecord).passiveDustFraction,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,totalPeak:state.totalPeak,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime??null,baseTimeFlow:timeFlow,timeFlow:timeFlow*effectOf(state.levels,'Ar'),challenge:state.challenge,challengeRewards:state.completedChallenges,energyMultiplier:energy.energyMultiplier,energyFactors:energy.energyFactors,...effects(state.levels),peakLimit:Infinity};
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
   options.priceExponent*=higherEffects.priceExponent??1;
   options.conjunctionMultiplier*=higherEffects.conjunctionMultiplier??1;
   options.conjunctionChargeMultiplier*=higherEffects.conjunctionChargeMultiplier??1;
   options.conjunctionDurationBonus+=higherEffects.conjunctionDurationBonus??0;
   options.autoTouchRate+=higherEffects.autoTouchRate??0;
   options.overdriveBonus+=higherEffects.overdriveBonus??0;
   options.milestonePassiveFraction+=higherEffects.passiveFractionBonus??0;

 }
 return options;
 };
 globalThis.OGSupernovaProgression=Object.freeze({milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,progressTimeFlow,capRawOf,novaEnergyLog,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,challengeRecommended,rewardAt,startingDust,coreBoost,elementEnergy,elementEffect,effectOf,elementRatio,costs,effects,maxLevel,elementRequirements,elementLock,synthesize,buyElements,initial,lowerOptions});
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
const timerReached=seconds=>seconds>=2-1e-9;
const SINGULARITY_AUTO_COOLDOWN=1,autoCooldownReached=seconds=>seconds>=SINGULARITY_AUTO_COOLDOWN-1e-9;
function singularityRecommended(s,reward,roundGameSeconds){
 if(reward==null||!(log(reward)>-Infinity))return false;
 if(root.OGWide.layered(reward)||root.OGWide.layered(s.dm))return timerReached(roundGameSeconds)||root.OGWide.cmp(reward,root.OGWide.mul(s.dm,.3))>=0;
 return timerReached(roundGameSeconds)||log(reward)>=log(s.dm)+Math.log10(.3)-1e-12;
}
// During an unchanged parent segment, reward is nondecreasing in peak.
 // If even the upper bound cannot meet the 30% branch, only the timer
 // can trigger. The caller must re-evaluate after each state mutation.
function timerOnlyBefore(s,goldLevel,upperPeak){
 if(!s?.born||!Number.isFinite(upperPeak)||upperPeak<HORIZON_LOG)return false;
 const gain=singularityReward(s,goldLevel,upperPeak,s.darkMultiplier??1);
 return gain!==null&&Number.isFinite(log(gain))&&log(gain)<log(s.dm)+Math.log10(.3)-1e-9;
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
 const firstAvailable=(f,s=state)=>!!s&&!s.born&&allGatesOpen()&&atEnergy(f,s);
 const followPending=()=>false; // Linked nova settles within the singularity transaction; never a future eligibility gate.
 const recommended=(f,at=0,s=state)=>{const gain=reward(f,s);return gain!==null&&(!s.born?allGatesOpen():singularityRecommended(s,gain,(s.singularityGameAge||0)+at*timeFlow))};
 const ready=(f,at=0,s=state)=>enabled(s)&&recommended(f,at,s)&&(!s.born||autoCooldownReached((s.singularityGameAge||0)+at*timeFlow));
 const waitingFirst=(f,s=state)=>!!s&&!s.born&&challenge()===null&&s.trial<0&&allGatesOpen()&&!(firstAvailable(f,s)&&enabled(s));
 const waitingHorizon=(f,s=state)=>firstAvailable(f,s)&&enabled(s)||!!s?.born&&!horizonUnlocked(s)&&challenge()===null&&s.trial<0&&atEnergy(f,s);
 const waiting=(f,s=state)=>!!s&&challenge()===null&&s.trial<0&&(waitingFirst(f,s)||waitingHorizon(f,s)||!!s.born&&horizonUnlocked(s));
 const climbing=(f,s=state)=>!!s?.born&&horizonUnlocked(s)&&waiting(f,s)&&!enabled(s);
 const snapshot=(f,cores,s=state)=>{if(!s)return undefined;const gain=reward(f,s);return {...s,levels:[...s.levels],research1:[...s.research1],research2:[...s.research2],trials:[...s.trials],researchChoices:{...s.researchChoices},energy:W.logValue(W.max(1,f.energy)),energyPeak:peak(f,s),cores:storeLog(W.logValue(cores)),reward:gain??'0',recommended:recommended(f,0,s)}};
 return Object.freeze({peak,atEnergy,reward,recommended,enabled,followCycle,firstPending,firstAvailable,followPending,ready,waitingFirst,waitingHorizon,waiting,climbing,snapshot});
}
const trialGoals=data.trials.map(t=>t.goal),trialMass=data.trials.map(t=>t.recommendationMass??0);
function trialAvailable(s,i,challenge=null){return !!s?.born&&Number.isInteger(i)&&i>=0&&i<trialGoals.length&&s.trial<0&&challenge===null&&(i<2||horizonUnlocked(s))&&(i!==2||s.trials.includes(0))&&(i!==3||s.trials.includes(1))&&(i!==4||s.trials.includes(2)&&s.trials.includes(3))}
function trialRecommended(s,i,challenge,peakEnergy){return trialAvailable(s,i,challenge)&&!s.trials.includes(i)&&root.OGWide.cmp(highestMass(s),trialMass[i])>=0&&peakEnergy>=data.trials[i].recommendationEnergy}
 function recommendedTrial(s,challenge,peakEnergy){return trialGoals.findIndex((g,i)=>trialRecommended(s,i,challenge,peakEnergy))}
function settleSingularity(s,gain,cores,followedWait){
 const W=root.OGWide,wasBorn=s.born,age=s.singularityGameAge||0;
 s.cores=storeLog(W.logValue(cores));feed(s);
 s.dm=W.layered(s.dm)||W.layered(gain)?String(W.add(s.dm,gain)):storeLog(add(log(s.dm),log(gain)));s.earned=W.layered(s.earned)||W.layered(gain)?String(W.add(s.earned,gain)):storeLog(add(log(s.earned),log(gain)));s.singularities=W.intAdd(s.singularities,1);s.born=true;
 s.bestSingularityGameTime=wasBorn?(s.bestSingularityGameTime==null?age:Math.min(age,s.bestSingularityGameTime)):null;
 s.singularityGameAge=0;s.followNovaCycle=horizonUnlocked(s);s.firstAutoNovaPending=false;s.novaSinceSingularity=0;s.energyPeak=0;s.energy=1;
}
function redefine(s){if(!s?.born||log(s.dm)<3||!s.research2.some(j=>j>=4&&j<=7))return false;s.dm=storeLog(sub(log(s.dm),3));s.research2=s.research2.filter(j=>j<4||j>7);s.researchChoices={};return true}
// Lower-layer reset flags only; the shared parent scheduler owns the actual reset.
function singularityRetention(s){return {stars:owned(s,1,1),elements:owned(s,1,5),dustFraction:.01,feedRemainingCores:true}}
// UI-confirmed auto-feed cadence, ratio and spin stop. Basis = post-Supernova wallet (2026-12-09 controlled footage).
const AUTO_FEED_FRACTION=0.1,AUTO_FEED_STOP_SPIN=0.999;
function autoFeedAmount(s,coreBalance){
 if(spinPower(s).spin>=AUTO_FEED_STOP_SPIN)return '0';
 if(root.OGWide.layered(coreBalance))return String(root.OGWide.mul(coreBalance,AUTO_FEED_FRACTION));
 const gain=log(coreBalance);
 // Sub-one and rounding behavior are unknown; leave the amount unrounded.
 return Number.isFinite(gain)?storeLog(gain+Math.log10(AUTO_FEED_FRACTION)):'0';
}
function feed(s){const W=root.OGWide,n=W.logValue(s.cores);if(n===-Infinity||!W.finite(n)||W.cmp(n,0)<0)return false;s.swallowed=typeof n==='string'||typeof s.swallowed==='string'?W.add(s.swallowed,n):s.swallowed+Math.max(0,n);s.feeds=W.intAdd(s.feeds,1);s.cores='0';return true}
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
const api={powerBreakdown,energyEffects,originMultiplier,residueMultiplier,singularityEnergyFactor,spinPower,dynamics,upgradeCosts,darkMatterMultiplier,cyclePolicy,trialGoals,trialMass,trialAvailable,trialRecommended,normalizeResearchChoices,recommendedTrial,settleSingularity,redefine,highestMass,horizonUnlocked,awaitingLocalSingularity,radiationAutoUnlocked,novaMultiplier,timeFactors,singularityAutoUnlocked,voidAutomationUnlocked,MASS_GROWTH_NATURAL,MASS_GROWTH_LOG10,MASS_TICK_SECONDS,massTickDelta,massLogDelta,milestones,spinStages,defaults,log,fmt,storeLog,add,sub,derive,cappedSingularityReward,HORIZON_LOG,singularityReward,singularityRecommended,timerReached,autoCooldownReached,SINGULARITY_AUTO_COOLDOWN,timerOnlyBefore,singularityRetention,AUTO_FEED_FRACTION,AUTO_FEED_STOP_SPIN,autoFeedAmount,feed,burst,phaseTotal,phaseProgress,fastBurstDelay,advance,advanceShared,effects,purchaseAutomation,automate,buyResearch,canResearch,researchPrerequisite,researchCosts,researchGates,buyUpgrade};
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
function simulate({seconds=300,timeFlow,capStart=50,growth=1.02,achievements=0,achievementMultiplier=1,achievementEffects=null,policy='cap',autoElements=true,factoryElements=false,autoChallenges=true,gameNova=true,automation=null,autoCollapse=true,autoStars=true,fromStart=false,startPreset=null,universeMode=null,resume=null,resetFrom=null,initialState=null,higherEffects=null,stopCondition=null,stopEnergyLog=null,fastTiming=true,acceleratedCycles=false,onCycleAnchor=null,finishSegment=false,compact=false,manual=null,manualPurchases=[],manualResets=[],onPurchaseBoundary=null,route=null,blackholeEnabled=!!automation?.blackhole,blackholeInitial=null,researchChoices=null}={}){
 timeFlow??=defaultBaseFlow({universeMode,startPreset,route});
 if(isEarlyUniverse({universeMode,startPreset,route})){higherEffects=null;achievements=0;achievementMultiplier=1;achievementEffects=OGOrbitProduction.normalizeAchievement();}
 else achievementEffects=OGOrbitProduction.fromOptions({achievements,achievementMultiplier,achievementEffects});
 const points=[],events=[],prev=resume||{...initial({capStart,fromStart,startPreset}),...initialState},state={...prev,totalEarnedDust:W.max(prev.totalEarnedDust??0,prev.earned??0),totalPeak:W.max(prev.totalPeak??0,prev.peak??0),totalCollapses:prev.totalCollapses??prev.rounds??0,levels:{...prev.levels},completedChallenges:[...prev.completedChallenges],starNodes:[...(prev.starNodes??prev.nodes??nodes)],starPrevious:[...(prev.starPrevious??prev.previous??nodes)]};
 state.totalSingularities=prev.totalSingularities??prev.blackhole?.singularities??blackholeInitial?.singularities??0;
 const BH=globalThis.OGBlackHole,ivEnabled=!route&&!!BH&&(blackholeEnabled||!!prev.blackhole?.born);
 const bh=ivEnabled?{...BH.defaults(),born:false,energyPeak:0,singularityGameAge:0,bestSingularityGameTime:null,novaSinceSingularity:0,trialGameAge:0,...blackholeInitial,...prev.blackhole}:null;
 if(bh){bh.levels=[...bh.levels];bh.research1=[...bh.research1];bh.research2=[...bh.research2];bh.trials=[...bh.trials];bh.researchChoices=BH.normalizeResearchChoices(researchChoices??bh.researchChoices);bh.baseMassBonus=bh.baseMassBonus??bh.massBonus??1;}
 const ivAuto={...automation?.blackhole,fastBurst:!!automation?.initial?.fastBurst,initialBuy:!!automation?.initial?.blackholeBuy};
 const bhEffects=()=>bh?bh.born?BH.effects(bh):BH.horizonUnlocked(bh)?null:{energyHardCap:Number.MAX_VALUE}:null;
 const combinedEffects=()=>{const b=bhEffects(),a=higherEffects;if(!b)return a;if(!a)return b;return {...a,...b,energyFactors:[...(a.energyFactors||[]),...(b.energyFactors||[])],timeFactors:[...(a.timeFactors||[]),...(b.timeFactors||[])],speedFactors:[...(a.speedFactors||[]),...(b.speedFactors||[])],novaRewardMultiplier:W.mul(a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:a.energyHardCap==null?(b.energyHardCap??null):b.energyHardCap==null?a.energyHardCap:W.cmp(a.energyHardCap,b.energyHardCap)<=0?a.energyHardCap:b.energyHardCap}};
 const updateMassBonus=()=>{if(bh)bh.massBonus=W.mul(bh.baseMassBonus,OGSupernovaProgression.effectOf(state.levels,'U'))};
 updateMassBonus();
 let novaStart=-(prev.novaAge||0),novaGameAgeBase=prev.novaGameAge??(prev.novaAge||0)*timeFlow,novaGameAnchor=0;state.bestNovaGameTime=prev.bestNovaGameTime??(prev.bestNovaTime==null?null:prev.bestNovaTime*timeFlow);
 // The cycle timer uses base game time, independent of production/cap bonuses. Real age remains for resume.
 const novaGameAgeAt=t=>Math.max(0,novaGameAgeBase+(t-novaGameAnchor)*timeFlow);
 // Only a completed supernova writes a permanent milestone record.
 state.milestoneRecord=state.record;
 let lower=resume?{...resume}:null,time=0,limit=false,halt='',acceleratedPeak=0,acceleratedCount=0;
 const baseStep=OrbitalModel.dt/timeFlow,requestedTicks=Math.floor(Math.max(0,seconds)/baseStep+1e-10);let elapsedTicks=0;let capBase=OGSupernovaProgression.capRawOf(state),capTime=0,waiting=resume?.waiting||false;
 const clockFactors=()=>[...(higherEffects?.timeFactors||[]),...(bh?.born?BH.timeFactors(bh):[])];
 const flow=factors=>W.mul(timeFlow,state.challenge!==7&&state.starNodes.includes(28)?1.25:1,OGSupernovaProgression.effectOf(state.levels,'Ar'),state.completedChallenges.includes(5)?1.2:1,factors.reduce((v,[,x])=>W.mul(v,x),1));
 // Integrate the independent nova progress clock at each segment.
 const initialFactors=clockFactors();
 let capFlow=progressTimeFlow(flow(initialFactors),initialFactors);
 // Challenge persistence clock follows base game time, not production multipliers.
 let challengeAgeBase=prev.challengeGameAge??0,challengeAnchor=0;
 const challengeAgeAt=t=>state.challenge===null?0:Math.max(0,challengeAgeBase+(t-challengeAnchor)*timeFlow);
 const goalAt=t=>challengeGoalExponent(state.challenge,challengeAgeAt(t));
 const resetChallengeClock=()=>{challengeAgeBase=0;challengeAnchor=time};
 const rawCap=t=>Math.min(322,nextGate(state.completedChallenges)+16,capAt(t-capTime,capFlow,capBase,growth,322));
 const cap=t=>Math.max(state.capFloor??0,Math.min(nextGate(state.completedChallenges),rawCap(t)));
 const reserve=t=>Math.max(0,rawCap(t)-cap(t));
 const advanceCap=()=>{capBase=rawCap(time);capTime=time;state.cap=cap(time);state.capRaw=rawCap(time);state.capReserve=reserve(time)};

 const lowerOpts=()=>({...lowerOptions(state,{automation,timeFlow,achievements,achievementMultiplier,achievementEffects,higherEffects:combinedEffects()}),dustCeiling:offset=>cap(time+offset)});
 const child=OGProgression.childDriver(OrbitalModel.simulate,lowerOpts);
 // All new/reset production rounds start with the same base energy.
 const syncPeak=f=>{if(bh){bh.energyPeak=W.logValue(W.max(1,f?.peak??0));bh.energy=W.logValue(W.max(1,f?.energy??0))}return f};
 const reset=()=>syncPeak(child.reset(lower??resetFrom));
 // Full late profile: directly observed across nova and singularity, not Genesis/Freeze.
 const higherResetUpgrades=()=>higherEffects?.retainOrbitUpgradesOnHigherReset?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
 const novaReward=(peak,ceiling,record=state.milestoneRecord)=>rewardAt(peak,ceiling,record,state.levels,state.starNodes,OGOrbitProduction.novaMultiplier(achievementEffects,higherEffects?.novaRewardMultiplier??1,bh?.born?BH.novaMultiplier(bh):1));
 const iv=BH?.cyclePolicy(bh,{challenge:()=>state.challenge,allGatesOpen:()=>gates.every((_,i)=>state.completedChallenges.includes(i)),goldLevel:()=>state.levels.Au||0,initialEnabled:()=>!!automation?.initial?.singularity,gameEnabled:()=>!!ivAuto.singularity,novaEnabled:()=>autoNova(),timeFlow});
 const ivPeak=iv?.peak??(f=>W.log(W.max(1,f?.peak??0)));
 const ivReward=iv?.reward??(()=>null),ivReady=iv?.ready??(()=>false);
 const firstNovaPending=iv?.firstPending??(()=>false);
 const waitForSingularity=iv?.waiting??(()=>false);
 // Recommendation and reward share the same round peak; record settlement remains separate.
 const novaPeak=f=>f?.peak??0;
 const novaAtRecommendation=(f,at=time,b=bh)=>!!f&&state.challenge===null&&!(b?.trial>=0)&&novaRecommended(novaPeak(f),cap(at),novaGameAgeAt(at),state.challenge);
 const novaAllowed=(f,b=bh)=>!!f&&state.challenge===null&&(!b||b.trial<0)&&!waitForSingularity(f,b)&&!ivReady(f,0,b);
 const enrich=(f,offset,b=bh)=>{const at=offset+f.time,c=cap(at),mr=state.milestoneRecord;return {...f,time:at,starNodes:[...state.starNodes],starPrevious:[...state.starPrevious],cores:state.cores,earnedCores:state.earnedCores??0,record:state.record,milestoneRecord:mr,cap:c,capRaw:rawCap(at),capFloor:state.capFloor??0,capReserve:reserve(offset+f.time),nextGate:nextGate(state.completedChallenges),novaReward:novaReward(f.peak,c,mr),capReward:novaReward(10**c,c,mr),novaCount:state.novaCount,totalCollapses:state.totalCollapses,novaAge:Math.max(0,offset+f.time-novaStart),bestNovaTime:state.bestNovaTime??null,novaGameAge:novaGameAgeAt(offset+f.time),bestNovaGameTime:state.bestNovaGameTime??null,atCap:atMovingGate(novaPeak(f),c),novaRecommended:novaAtRecommendation(f,at,b),...(b||state.totalSingularities?{totalSingularities:state.totalSingularities}:{}),...(b?{initialSingularityAvailable:iv.firstAvailable(f,b),firstAutoNovaPending:iv.firstPending(b),waitingSingularity:iv.waiting(f,b),waitingFirstSingularity:iv.waitingFirst(f,b),waitingHorizon:iv.waitingHorizon(f,b),followNovaPending:iv.followPending(b),climbingGenesis:iv.climbing(f,b),darkMatter:Number(b.dm)<1e300?Number(b.dm):b.dm,blackhole:iv.snapshot(f,state.cores,b)}:{}),waiting,challenge:state.challenge,challengeGameAge:challengeAgeAt(at),challengeGoalExponent:goalAt(at),completedChallenges:[...state.completedChallenges],levels:{...state.levels},coreBoost:coreBoost(state.cores,state.levels,state.record)}};
 const event=(kind,extra={})=>events.push({time,kind,...extra});
 const useInitialFallback=automation?.initialFallback;const unlocked=kind=>OrbitalModel.automationUnlocked(kind,state.milestoneRecord,state.starNodes);const autoNova=()=>!route&&(unlocked('nova')?gameNova:policy==='cap');const collapseEnabled=()=>useInitialFallback?(unlocked('collapse')?automation.collapse:autoCollapse):autoCollapse;const starsEnabled=()=>route?false:useInitialFallback?(unlocked('stars')?automation.stars:autoStars):autoStars;const elementsEnabled=()=>route?false:useInitialFallback?(unlocked('elements')?autoElements:factoryElements):factoryElements||(autoElements&&unlocked('elements'));
 // Before e45, the initial preference temporarily unlocks nova only in an eligible round.
 // At e45, native nova progression suppresses automatic collapse even if its switch is off.
 const waitForNova=(f=lower)=>!!f&&!route&&state.challenge===null&&!(bh?.trial>=0)&&(unlocked('nova')||autoNova()&&novaAllowed(f)&&W.cmp(novaPeak(f),1e40)>=0);
 const autoNovaReady=(f,at=time)=>autoNova()&&novaAllowed(f)&&novaAtRecommendation(f,at);
 if(!collapseEnabled()||!(waitForNova()||lower&&waitForSingularity(lower)))waiting=false;
 // A case supplies only collapse thresholds and ordered manual purchases. Production stays in this loop.
 const routeStage=()=>route?.[state.rounds];
 const routeReady=f=>{const r=routeStage();return !!r&&W.cmp(f.reward,r.minimumReward??1)>=0&&W.cmp(W.add(f.dust,f.reward),r.bought.reduce((sum,i)=>sum+OG_STAR_DATA.cost[i],0))>=0;};
 const buyStars=()=>{if(!starsEnabled()||state.challenge===7)return false;let changed=false,pick;while((pick=OrbitalModel.nextStar({nodes:state.starNodes}))&&W.cmp(state.dust,pick.cost)>=0){state.dust=W.sub(state.dust,pick.cost);state.starNodes.push(pick.i);changed=true}if(changed&&lower)lower={...lower,nodes:[...state.starNodes],dust:state.dust};return changed;};
 // Reset transactions are shared by manual, automatic, case and challenge paths.
 const creditCollapse=()=>{
  const gain=lower.reward;
  state.bestCollapseGameTime=OrbitalModel.bestCollapseTime(lower);
  state.dust=W.add(lower.dust,gain);state.earned=W.add(lower.earned,gain);state.totalEarnedDust=W.add(lower.totalEarnedDust,gain);
  state.rounds=W.intAdd(lower.rounds,1);state.totalCollapses=W.intAdd(state.totalCollapses,1);return gain;
 };
 const collapse=()=>{
  const gain=creditCollapse();buyStars();state.starPrevious=[...state.starNodes];
  const kept=(milestoneEffects(state.milestoneRecord).retainUpgrades||state.starNodes.includes(13))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  lower=syncPeak(child.reset(lower,{retained:kept}));waiting=false;event('collapse',{gain});return gain;
 };
 const purchaseRouteStars=stage=>{const purchased=[];for(const i of stage.bought){const q=OrbitalModel.manualAction(lower,'star',i);if(!q)throw Error('Invalid scripted star purchase: '+i);lower=q;state.starNodes=[...q.nodes];state.dust=q.dust;purchased.push(i);event('star',{node:i})}lower=child.resume(lower);return purchased};
 // Cost and level limit evaluated once per eligible candidate. Stable first-min selection.
 const autoBuy=()=>{if(elementsEnabled())OGSupernovaProgression.buyElements(state)};
 const nova=(settleCollapse=false,reserved=null,firstRecovery=false)=>{if(!lower||state.challenge!==null||bh?.trial>=0)return false;const gain=reserved?.gain??novaReward(lower.peak,cap(time));if(!gain&&!firstRecovery)return false;const settlementEnergy=reserved?.settlementEnergy??(settleCollapse?(lower.prePurchaseEnergy??lower.energy):lower.energy),oldMilestones=milestoneEffects(state.milestoneRecord);advanceCap();if(collapseEnabled()&&settleCollapse&&lower.recommended&&W.cmp(lower.reward,0)>0){const collapseGain=creditCollapse();event('collapse',{gain:collapseGain,beforeSupernova:true});points.push({...enrich({...lower,time:0,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime},time),event:'collapse'});}buyStars();/* Inheritance is decided using the record BEFORE this settlement. */if(!oldMilestones.retainStars&&!(bh?.born&&bh.research1.includes(1))){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];state.record=Math.max(state.record,milestoneProgress(settlementEnergy,reserved?.ceiling??cap(time)));state.milestoneRecord=state.record;state.cores=W.floor(W.add(state.cores,gain));state.earnedCores=W.floor(W.add(state.earnedCores??0,gain));if(bh?.born){bh.novaSinceSingularity=W.intAdd(bh.novaSinceSingularity,1);if(firstRecovery)bh.firstAutoNovaPending=false;if(ivAuto.feed&&BH.voidAutomationUnlocked(bh,1)){const amount=W.fromLogValue(W.logValue(BH.autoFeedAmount(bh,state.cores))),fed=W.floor(W.cmp(state.cores,amount)<0?state.cores:amount);if(W.cmp(fed,1)>=0){bh.swallowed=W.add(bh.swallowed,W.max(0,W.logValue(fed)));bh.feeds=W.intAdd(bh.feeds,1);state.cores=W.sub(state.cores,fed);event('autoFeed',{gain:fed})}}}state.novaCount=W.intAdd(state.novaCount,1);const age=reserved?.age??Math.max(0,time-novaStart);state.bestNovaTime=state.bestNovaTime==null?age:Math.min(state.bestNovaTime,age);const gameAge=reserved?.gameAge??novaGameAgeAt(time);state.bestNovaGameTime=state.bestNovaGameTime==null?gameAge:Math.min(state.bestNovaGameTime,gameAge);novaGameAgeBase=0;novaGameAnchor=time;novaStart=time;waiting=false;autoBuy();updateMassBonus();const dustBeforeReset=state.dust;state.dust=startingDust(dustBeforeReset,state.levels);/* Inherited dust is not new lifetime income; only the Silicon top-up is newly credited. */const inheritedDust=startingDust(dustBeforeReset,{Si:0}),siliconTopUp=W.sub(state.dust,inheritedDust);state.earned=state.dust;state.totalEarnedDust=W.add(state.totalEarnedDust,siliconTopUp);const initialDust=state.dust;state.rounds=0;state.bestCollapseGameTime=null;lower=syncPeak(child.reset({...lower,overdriveCharge:0},{retained:higherResetUpgrades()}));buyStars();event('supernova',{gain,...(firstRecovery?{firstRecovery:true}:{}),retainedStars:oldMilestones.retainStars,settlementEnergy,dustBeforeReset,initialDust,inheritedDust,siliconTopUp});return true};
 const singularity=(reservedGain=null)=>{
  if(!bh||!lower||state.challenge!==null||bh.trial>=0)return false;
  const gain=reservedGain??ivReward(lower);if(gain===null)return false;
  const followedWait=waitForSingularity(lower),wasBorn=bh.born,keep=BH.singularityRetention(bh);
   // After horizon breakthrough, settle the eligible automatic nova from
   // the pre-reset production boundary, within this same transaction.
   const linkedNova=wasBorn&&BH.horizonUnlocked(bh)&&autoNova()&&novaAtRecommendation(lower,time)
    ?{gain:novaReward(lower.peak,cap(time)),ceiling:cap(time),settlementEnergy:lower.prePurchaseEnergy??lower.energy,age:Math.max(0,time-novaStart),gameAge:novaGameAgeAt(time)}:null;
  advanceCap();BH.settleSingularity(bh,gain,state.cores,followedWait);state.totalSingularities=W.intAdd(state.totalSingularities,1);
  state.cores=0;state.earnedCores=0;if(!keep.stars){state.starNodes=[];state.starPrevious=[]}else state.starPrevious=[...state.starNodes];
  if(!keep.elements)state.levels=Object.fromEntries(Object.keys(state.levels).map(k=>[k,0]));
  state.dust=W.floor(W.mul(lower.dust,keep.dustFraction));state.earned=state.dust;state.rounds=0;state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
  waiting=false;
  novaStart=time;novaGameAgeBase=0;novaGameAnchor=time;updateMassBonus();lower=syncPeak(child.reset(lower,{retained:higherResetUpgrades()}));event('singularity',{gain,first:!wasBorn});
   if(!wasBorn&&BH.automate(bh,{...ivAuto,burst:false,fastBurst:false})){updateMassBonus();lower=child.resume(lower);event('bhAutomation');}
   if(linkedNova&&W.cmp(linkedNova.gain,0)>0)nova(false,linkedNova);
   return true
 };
 // Manual and automatic singularities share the same linked settlement.
 const autoSingularity=()=>{if(!ivReady(lower))return false;return singularity(ivReward(lower))};
 const autoSettleNova=()=>nova(true);
 const trialGoals=BH?.trialGoals??[];
 const trialAvailable=i=>BH?.trialAvailable(bh,i,state.challenge)??false;
 const enterTrial=i=>{if(!trialAvailable(i))return false;advanceCap();bh.trial=i;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event('horizonTrialStart',{trial:i});return true};
 const leaveTrial=complete=>{if(!bh||bh.trial<0)return false;const i=bh.trial;if(complete&&W.log(lower.peak)<trialGoals[i])return false;if(complete&&!bh.trials.includes(i))bh.trials.push(i);advanceCap();bh.trial=-1;bh.trialGameAge=0;state.dust=lower.dust;state.earned=lower.earned;waiting=false;lower=reset();event(complete?'horizonTrial':'horizonTrialExit',{trial:i});return true};
 const autoTrial=()=>{if(!BH?.voidAutomationUnlocked(bh,0)||firstNovaPending()||!ivAuto.trials)return false;const i=BH.recommendedTrial(bh,state.challenge,ivPeak(lower));return i>=0&&enterTrial(i)};
 const canChallenge=(i,at=time,retry=false)=>Number.isInteger(i)&&i>=0&&i<gates.length&&goals[i]!==null&&(retry||!state.completedChallenges.includes(i))&&state.challenge===null&&!(bh?.trial>=0)&&cap(at)>=unlocks[i]&&(retry||state.milestoneRecord>=40);
 // Initial challenge automation follows the displayed recommendation, not mere unlock.
 const autoChallengeReady=(i,at=time)=>canChallenge(i,at)&&challengeRecommended(i,cap(at),state.completedChallenges,state.challenge);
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
   advanceCap();const factors=clockFactors(),segmentFlow=flow(factors);capFlow=progressTimeFlow(segmentFlow,factors);
   const remainingSeconds=Math.max(0,requestedTicks-elapsedTicks)*baseStep;
   const segmentSeconds=Math.min(baseStep,remainingSeconds);if(segmentSeconds<=0)break;
   const requests=pendingPurchases.splice(0),resets=pendingResets.splice(0),lowerRequests=requests.filter(x=>x.kind==='lower'&&['orbit','allOrbits','upgrade','well','wellMax'].includes(x.action));
   // All production is settled before the first purchase. IV consumes the
   // same tick-start coefficients, even when its phase crosses a boundary.
   const beforePurchases=bh?.born?span=>{
    BH.advanceShared(bh,span,timeFlow,segmentFlow);
    bh.singularityGameAge+=span*timeFlow;if(bh.trial>=0)bh.trialGameAge+=span*timeFlow;
   }:null;
   const r=child.advance(lower,segmentSeconds,null,{sampleEveryTick:true,purchaseRequests:lowerRequests,beforePurchases});
   if(r.elapsed<=0){halt=r.stopped?'numeric':'no-progress';limit=!!r.stopped;break}
   lower=r.points.at(-1);syncPeak(lower);
   elapsedTicks+=Math.round(r.elapsed/baseStep);time=elapsedTicks*baseStep;advanceCap();challengeAgeBase=challengeAgeAt(time);challengeAnchor=time;
   state.dust=lower.dust;state.earned=lower.earned;state.totalEarnedDust=lower.totalEarnedDust;state.totalPeak=lower.totalPeak;state.rounds=lower.rounds;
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
   if(points.length&&Math.abs(points.at(-1).time-time)<1e-8)points[points.length-1]=settled;else points.push(settled);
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
   if(!manualExecuted.has("collapse")&&!route&&collapseEnabled()&&state.challenge===null&&!(bh?.trial>=0)&&!waiting&&W.cmp(lower.reward,0)>0&&lower.recommended){
   if(waitForNova(lower)||waitForSingularity(lower)){waiting=true;event('wait');points.push({...enrich({...lower,time:0},time),event:'wait'});if(finishParent())break;continue}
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
globalThis.OG_BEST_ROUTE = {"seconds":605.9288537549409,"historicalCandidateSeconds":605.7826086956522,"historical100msSeconds":605.9288537549409,"replayTickSeconds":0.05,"replayBaseSeconds":1533,"replayRoundBaseSeconds":[805.55,528.8,178.4,20.25],"rounds":[{"time":318.49802371541506,"dust":9,"minimumReward":9,"energy":293373795678770100,"before":9,"after":2,"bought":[0,15,22,29],"mask":541097985,"reset_mask":0,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":209.01185770750993,"dust":313,"minimumReward":313,"energy":6.084650514713049e+27,"before":315,"after":34,"bought":[1,2,16,17,19,23,24,25,30,32],"mask":5969248263,"reset_mask":541097985,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":70.51383399209487,"dust":3355,"minimumReward":3333,"energy":5.348356190173511e+31,"before":3389,"after":446,"bought":[3,4,8,9,10,11,12,18,20,21,26,27,28,31,33],"mask":17179844383,"reset_mask":5969248263,"retained_upgrades":0,"kind":"collapse","stop":0},{"time":7.905138339920949,"dust":4903,"minimumReward":4869,"energy":6.4746536310230784e+32,"before":5349,"after":139,"bought":[5,6,7,13,14,34,35,36],"mask":137438953471,"reset_mask":17179844383,"retained_upgrades":0,"kind":"collapse","stop":0}]};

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
 const script='globalThis.OG_STAR_DATA='+JSON.stringify(globalThis.OG_STAR_DATA)+';globalThis.OG_ORBITAL_DATA='+JSON.stringify(globalThis.OG_ORBITAL_DATA)+';'+ 'globalThis.OGBlackHoleData='+JSON.stringify(globalThis.OGBlackHoleData)+';'+[OGInstallDecimal,OGInstallLayered,OGInstallProgression,OGInstallWide,OGInstallPurchaseMath,OGInstallOrbitProduction,OGInstallOrbitalRules,OGInstallOrbital,OGInstallSupernovaProgression,OGInstallBlackHole,OGInstallSupernova,OGInstallGenesisBonuses,OGInstallOriginRepeat,OGInstallMultiverseSelection,OGInstallLateProfile,OGInstallAcceleratedCycle,OGInstallGenesisRuntime].map(install=>'('+install.toString()+')();').join('')+'self.onmessage=event=>OGProgression.handleForecast(event,message=>self.postMessage(message));';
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
 function time(s){const ms=Math.round(Math.max(0,s)*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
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

;
/* I–II equations and reference IDs, independent of DOM and simulation. */
(function(){
'use strict';
const data=OG_ORBITAL_DATA;
const frac=(a,b)=>'\\frac{'+a+'}{'+b+'}';
const gameMinutesTex=()=>(t("OR_GAME_TIME_MIN")||'Game time (min)');
 const ft=k=>'\\text{'+t(k)+'}',sf=i=>'\\text{'+starName(i)+'}',ef=s=>ft('ELEMENT_'+s.toUpperCase()+'_NAME'),lev=s=>'\\text{'+t('ELEMENT_'+s.toUpperCase()+'_NAME')+t('SN_LEVEL_2')+'}',af=i=>ft('SN_A'+i),flag=i=>'['+af(i)+']',activeFlag=i=>'['+ft('OR_ACTIVE_CHALLENGE')+'='+af(i)+']';
 const anomalyOrbit=()=>ft('OR_ANOMALY_ORBIT_BOOST'),challengePower=()=>ft('OR_CHALLENGE_POWER'),heatPower=()=>ft('OR_HEAT_POWER'),costPower=()=>ft('OR_COST_POWER');
 const sparkFactorTex=()=>'(f_0\\cdot(B_0\\cdot M_{\\mathrm{all}}\\cdot M_E\\cdot '+anomalyOrbit()+')^{'+heatPower()+'})^{'+challengePower()+'}';
 const sparkRateTex=()=>'R_0=N_0\\cdot'+sparkFactorTex();
 const orbitRateTex=()=> 'R_i=\\frac{N_i}{P_i}\\cdot(B_i\\cdot G\\cdot K_i\\cdot M_{\\mathrm{all}}\\cdot '+anomalyOrbit()+')^{'+challengePower()+'}';

// Named benefit parameters represent their active values. The activation indicator is separate.
const upgradeParam=i=>'U_{'+i+'}',starParam=i=>'I_{'+i+'}',active=(condition='')=>'[ '+(condition?condition+'\\land ':'')+ft('OR_UPGRADE_ACTIVE')+' ]';
const mulFactor=(symbol,condition='')=>'{'+symbol+'}^{'+active(condition)+'}',addFactor=(symbol,condition='')=>symbol+'\\cdot'+active(condition);
const val=(symbol,value)=>symbol+'='+value;
const benefit=(target,symbol,value,op='\\times',condition='')=>[target+op+' '+(symbol),val(symbol,value),...(condition?[condition]:[])];
const touchParam=s=>'{'+s+'}_{'+ft('LATE_RELIC_EFFECT_click')+'}';
const anomalyParam=(i,key)=>af(i)+'_{'+ft(key)+'}',rewardParam=i=>anomalyParam(i,'SN_ANOMALY_REWARD'),ruleParam=i=>anomalyParam(i,'SN_CHALLENGE_PARAMETER'),doneFlag=i=>'['+ft('SN_CHALLENGE_DONE')+']';
const rewardMul=i=>'{'+rewardParam(i)+'}^{'+doneFlag(i)+'}',rewardAdd=i=>rewardParam(i)+'\\cdot'+doneFlag(i),ruleMul=i=>'{'+ruleParam(i)+'}^{'+activeFlag(i)+'}';

const upgradeFormula=i=>[
 ()=>benefit('M_E',upgradeParam(0),'2'),
 ()=>benefit('M_E',upgradeParam(1),'1+0.02\\cdot\\sum n_i'),
 ()=>benefit('G',upgradeParam(2),'1.2'),
 ()=>[...benefit(ft('LATE_RELIC_EFFECT_click'),touchParam(upgradeParam(3)),'3'),ft('OR_FORMULA_OVERDRIVE')+'_{\\max}+0.1'],
 ()=>benefit('B_{\\mathrm{base}}',upgradeParam(4),'0.1','+'),
 ()=>benefit('T_{\\mathrm{charge}}',upgradeParam(5),'0.75'),
 ()=>benefit('K_i',upgradeParam(6),'1.5','\\times','i\\ge5'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),upgradeParam(7),'0.01','+'),
 ()=>benefit('M_E',upgradeParam(8),'1+\\log_{10}(\\max(E,1))'),
 ()=>benefit('D',upgradeParam(9),'2')
][i]?.()||[];
const nodeFormula=i=>[
 ()=>[...benefit('M_{\\mathrm{all}}',starParam(0),'1.5'),'i_{\\max}\\ge7'],
 ()=>benefit('M_{\\mathrm{conj}}',starParam(1),'2','+'),
 ()=>benefit('T_{\\mathrm{charge}}',starParam(2),'0.8'),
 ()=>[...benefit(ft('LATE_RELIC_EFFECT_click'),touchParam(starParam(3)),'10'),ft('OR_FORMULA_OVERDRIVE')+'_{'+ft('OR_EFFECT_CHARGE')+'}\\times2'],
 ()=>benefit('T_{\\mathrm{active}}',starParam(4),'4','+'),
 ()=>benefit('M_{\\mathrm{conj,speed}}',starParam(5),'0.25','+'),
 ()=>benefit('M_{\\mathrm{conj}}',starParam(6),'2'),
 ()=>[ft('OR_FORMULA_OVERDRIVE')+'_{\\max}+0.1',ft('OR_EFFECT_DECAY')+'\\times0.5'],
 null,null,null,null,
 ()=>['n_i=N_i=10\\quad(1\\le i\\le4)'],
 ()=>['U_{\\mathrm{initial}}=U_{\\mathrm{previous}}'],
 ()=>['\\Delta E=0'],
 ()=>benefit('M_E',starParam(15),'5'),
 ()=>[...benefit('M_E',starParam(16),'\\min(10,1+\\frac{t}{60c})'),'c='+sf(28)],
 ()=>['i_{\\max}=8'],
 ()=>benefit('B_{\\mathrm{base}}',starParam(18),'0.1','+'),
 ()=>benefit('M_E',starParam(19),'(1+\\log_{10}(1+S_{\\mathrm{cycle}}))^2'),
 ()=>benefit(ft('SN_STARDUST_EXPONENT'),starParam(20),'0.1','+'),
 ()=>benefit('M_{\\mathrm{all}}',starParam(21),'1+\\frac{N_{\\mathrm{stars}}}{25}'),
 ()=>benefit('G',starParam(22),'1.25'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),starParam(23),'0.02','+'),
 ()=>benefit('K_i',starParam(24),'2','\\times','i\\ge7'),
 ()=>benefit('M_E',starParam(25),'1+\\frac{L}{10}'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),starParam(26),'0.03','+'),
 ()=>effectLines(starEffects(27)),
 ()=>benefit('\\tau',starParam(28),'1.25'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(29),'2'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(30),'\\min(5,1+\\frac{r}{10})'),
 ()=>['E_0=10^3'],
 ()=>benefit('M_{\\mathrm{dust}}',starParam(32),'3'),
 ()=>['E_0=10^6'],
 ()=>['E_0=10^9'],
 ()=>benefit(ft('SN_TERM_MULT'),starParam(35),'2'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(36),'\\max(1,'+ft('SN_RECORD')+'-39)')
][i]?.()||[];

// I is a static mathematical reference. A named factor represents the effect itself,
// not a boolean, owned-upgrade flag, or a value taken from a replay snapshot.
const u=i=>upgradeParam(i),star=i=>starParam(i),c=(name,effect)=>ft(({Lyra:'STAR_LYRA',Pyxis:'STAR_PYXIS',Fornax:'STAR_FORNAX',Clock:'STAR_CLOCK',Phoenix:'STAR_PHOENIX'})[name])+'_{'+ft(effect||({Fornax:'OF_ALL_OUTPUT',Clock:'OF_REVOLUTION',Pyxis:'OF_PASSIVE_DUST',Phoenix:'OF_COLLAPSE_DUST',Lyra:'OR_FORMULA_TERMS_6'})[name])+'}',an=(i,kind='SN_ANOMALY_REWARD')=>anomalyParam(i,kind);
const product=(...x)=>x.join('\\times '),sum=(...x)=>x.join('+');
const T=ft,term=i=>T('OR_FORMULA_TERMS_'+i),L=lev;
const scoped=(name,key)=>name+'_{'+T(key)+'}';
const EFF={
 energy:'OF_EFFECT_ENERGY',output:'OF_ALL_OUTPUT',speed:'OF_REVOLUTION',tier:'OR_FORMULA_TERMS_8',well:'SN_GRAVITY_WELL_SPEED_PER_LEVEL',
 charge:'OR_FORMULA_TERMS_6',duration:'OR_FORMULA_TERMS_7',conjEnergy:'OF_CONJ_ENERGY',conjSpeed:'OR_FORMULA_TERMS_5',touch:'LATE_RELIC_EFFECT_click',
 cap:'OF_OVERDRIVE_CAP',overCharge:'OF_TOUCH_CHARGE',decay:'OR_EFFECT_DECAY',dust:'OF_COLLAPSE_DUST',dustExp:'SN_STARDUST_EXPONENT',
 time:'SN_TIME_FLOW',cores:'OF_NOVA_CORES',price:'OR_COST_POWER',wellPrice:'OR_FORMULA_TERMS_12',autoTouch:'OF_AUTO_TOUCH_RATE'
};
const U=(i,k)=>scoped('\\text{'+upgradeName(i)+'}',EFF[k]),I=(i,k)=>scoped(sf(i),EFF[k]),El=(symbol,k)=>scoped(ef(symbol),EFF[k]);
const effect=(symbol,value,target,op='\\times',condition='')=>({symbol,value,target,op,condition});
const upEffects=i=>[
 [effect(U(0,'energy'),'2',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(1,'energy'),'1+0.02\\times\\sum n_i',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(2,'speed'),'1.2','G')],
 [effect(U(3,'touch'),'3',T('LATE_RELIC_EFFECT_click')),effect(U(3,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+')],
 [effect(U(4,'tier'),'0.1','B_{\\mathrm{base}}','+')],
 [effect(U(5,'charge'),'0.75','T_{\\mathrm{charge}}')],
 [effect(U(6,'speed'),'1.5','K_i','\\times','i\\ge5')],
 [effect(U(7,'well'),'0.01',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 [effect(U(8,'energy'),'1+\\log_{10}(\\max(E,1))',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(9,'dust'),'2','M_{\\mathrm{dust}}')]
][i]||[];
const starEffects=i=>({
 0:[effect(I(0,'output'),'1.5','M_{\\mathrm{all}}')],
 1:[effect(I(1,'conjEnergy'),'2','M_{\\mathrm{conj}}','+')],
 2:[effect(I(2,'charge'),'0.8','T_{\\mathrm{charge}}')],
 3:[effect(I(3,'touch'),'10',T('LATE_RELIC_EFFECT_click')),effect(I(3,'overCharge'),'2',T('OF_TOUCH_CHARGE'))],
 4:[effect(I(4,'duration'),'4','T_{\\mathrm{active}}','+')],
 5:[effect(I(5,'conjSpeed'),'0.25','M_{\\mathrm{conj,speed}}','+')],
 6:[effect(I(6,'conjEnergy'),'2','M_{\\mathrm{conj}}')],
 7:[effect(I(7,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+'),effect(I(7,'decay'),'0.5',T('OR_EFFECT_DECAY'))],
 15:[effect(I(15,'energy'),'5',T('OR_TOTAL_MULTIPLIER'))],
 16:[effect(scoped(sf(16),'MAIN_ENERGY_OUTPUT'),'\\min(10,1+\\frac{'+scoped(T('OR_FORMULA_TERMS_23'),'MAIN_MAJOR_RESET')+'}{60})',T('OR_TOTAL_MULTIPLIER'))],
 18:[effect(I(18,'tier'),'0.1','B_{\\mathrm{base}}','+')],
 19:[effect(I(19,'energy'),'(1+\\log_{10}(1+S_{\\mathrm{cycle}}))^2',T('OR_TOTAL_MULTIPLIER'))],
 20:[effect(I(20,'dustExp'),'0.1',T('SN_STARDUST_EXPONENT'),'+')],
 21:[effect(I(21,'output'),'1+\\frac{N_{\\mathrm{stars}}}{25}','M_{\\mathrm{all}}')],
 22:[effect(I(22,'speed'),'1.25','G')],
 23:[effect(I(23,'well'),'0.02',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 24:[effect(I(24,'speed'),'2','K_i','\\times','i\\ge7')],
 25:[effect(I(25,'energy'),'1+\\frac{L}{10}',T('OR_TOTAL_MULTIPLIER'))],
 26:[effect(I(26,'well'),'0.03',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 27:[effect(I(27,'wellPrice'),'0.7','b_{\\mathrm{well}}')],
 28:[effect(I(28,'time'),'1.25',T('SN_TIME_FLOW'))],
 29:[effect(I(29,'dust'),'2','M_{\\mathrm{dust}}')],
 30:[effect(I(30,'dust'),'\\min(5,1+\\frac{r}{10})','M_{\\mathrm{dust}}')],
 32:[effect(I(32,'dust'),'3','M_{\\mathrm{dust}}')],
 35:[effect(I(35,'cores'),'2',T('SN_TERM_MULT'))],
 36:[effect(I(36,'dust'),'\\max(1,'+T('MAIN_NOVA_RECORD_EXP')+'-39)','M_{\\mathrm{dust}}')]
})[i]||[];
const elementEffects=s=>({
 H:[effect(El('H','energy'),'2^{'+L('H')+'}',T('OR_TOTAL_MULTIPLIER'))],
 He:[effect(El('He','conjEnergy'),'1+0.5'+L('He'),'M_{\\mathrm{conj}}')],
 Li:[effect(El('Li','cap'),'0.04'+L('Li'),T('OF_OVERDRIVE_CAP'),'+'),effect(El('Li','decay'),'0.85^{'+L('Li')+'}',T('OR_EFFECT_DECAY'))],
 C:[effect(El('C','dust'),'2^{'+L('C')+'}','M_{\\mathrm{dust}}')],
 N:[effect(El('N','well'),'0.01'+L('N'),T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 O:[effect(El('O','speed'),'1+0.1'+L('O'),'G')],
 Ne:[effect(El('Ne','energy'),'(1+0.02'+L('Ne')+')^{'+T('SN_TERM_ACH')+'}',T('OR_TOTAL_MULTIPLIER'))],
 Na:[effect(El('Na','tier'),'0.02'+L('Na'),'B_{\\mathrm{base}}','+')],
 Mg:[effect(El('Mg','duration'),'2'+L('Mg'),'T_{\\mathrm{active}}','+')],
 S:[effect(El('S','charge'),'1-0.08'+L('S'),'T_{\\mathrm{charge}}')],
 Ar:[effect(El('Ar','time'),'1+0.05'+L('Ar'),T('SN_TIME_FLOW'))],
 Al:[effect(El('Al','price'),'1-0.01'+L('Al'),costPower())],
 K:[effect(El('K','cap'),'0.04'+L('K'),T('OF_OVERDRIVE_CAP'),'+')],
 Ca:[effect(El('Ca','dustExp'),'0.02'+L('Ca'),T('SN_STARDUST_EXPONENT'),'+')],
 Ni:[effect(El('Ni','energy'),'\\max(1,'+T('SN_RECORD')+'-39)^{0.5'+L('Ni')+'}',T('OR_TOTAL_MULTIPLIER'))],
 Cl:[effect(El('Cl','energy'),'(1+'+L('Cl')+')^2',T('OR_TOTAL_MULTIPLIER'),'\\times',T('OF_ANOMALY_CONTEXT'))],
 Cu:[effect(El('Cu','autoTouch'),'\\min(5,'+L('Cu')+')',T('OF_AUTO_TOUCH_RATE'),'=')],
 Ag:[effect(El('Ag','energy'),'(1+'+T('MAIN_CORES')+')^{0.1\\times '+L('Ag')+'}',T('MAIN_ENERGY_OUTPUT'))]
})[s]||[];
function effectLines(items){return items.flatMap(e=>[e.symbol+'='+e.value,e.target+e.op+e.symbol+(e.condition?'\\quad('+e.condition+')':'')])}
const baseValue=(key,value)=>[T(key)+'='+value];
// Use the game effect names directly. The category labels in Energy Sources
// are not independent mathematical quantities.
const flowResearch=()=>scoped(T('BH_R1_3'),'SN_TIME_FLOW');
const flowBlackhole=()=>scoped(T('BH_F_POWER'),'SN_TIME_FLOW');
const flowTrial=()=>scoped(T('BH_TRIAL_0'),'SN_CHALLENGE_PARAMETER');
const timeFlowLines=()=>[
 T('SN_TIME_FLOW')+'='+product(I(28,'time'),El('Ar','time'),an(5),flowResearch(),flowBlackhole(),flowTrial()),
 T('OF_SIM_FLOW')+'='+product(T('SN_TIME_FLOW'),term(26))
];
const constellationKeys=['STAR_LYRA','STAR_PYXIS','STAR_FORNAX','STAR_CLOCK','STAR_PHOENIX'];
function constellation(key){
 const i=constellationKeys.indexOf(key),rows=[
  [c('Lyra')+'=0.7',c('Lyra','OF_CONJ_ENERGY')+'=1.5','T_{\\mathrm{charge}}\\times '+c('Lyra'),'M_{\\mathrm{conj}}\\times '+c('Lyra','OF_CONJ_ENERGY')],
  [c('Pyxis')+'=0.01',ft('OR_DUST_S')+'=D\\times '+c('Pyxis')],
  [c('Fornax')+'=1.5','M_{\\mathrm{all}}\\times '+c('Fornax')],
  [c('Clock')+'=1.5','G\\times '+c('Clock')],
  [c('Phoenix')+'=2',c('Phoenix','OF_NOVA_CORES')+'=2','D\\times '+c('Phoenix'),ft('SN_TERM_REWARD')+'\\times '+c('Phoenix','OF_NOVA_CORES')]
 ][i];
 return {title:t(key),description:t('CONSTELLATION_EFFECT_'+i),lines:rows||[],related:related(constellationRefs[i]||[]),named:false};
}
// The public reference uses the game's single Energy/s readout.
// Keep internal settlement rates in the numerical engine only.
const baseOrbitFrequency=i=>frac(i===0?'G':'G\\times K_i',i===0?'P_0':'P_i');
// Official Energy Sources buckets (screenshot order). Only the bucket
// equations contain individual effects, so each effect has a single reference.
const energyGroup=k=>scoped(T('ES_'+k),'OR_TOTAL_MULTIPLIER');
const researchEnergy=(i,j)=>scoped(T('BH_R'+i+'_'+j),'OF_EFFECT_ENERGY');
const stageEnergy=i=>scoped(T('ES_STAGE_'+i),'OF_EFFECT_ENERGY');
const trialEnergy=i=>scoped(T('BH_TRIAL_'+i),'SN_ANOMALY_REWARD');
const challengeGate=(x,i)=>'1+('+x+'-1)\\times '+an(i,'SN_CHALLENGE_PARAMETER');
const totalMultiplierTex=()=> '('+product(T('ES_TIER'),...['STAR','CONSTELLATION','ACHIEVEMENT','ORIGIN','UPGRADE','ELEMENT','ANOMALY','RESEARCH','ACCRETION','TRIAL','DUST'].map(energyGroup),T('SN_CORE_BOOST'),energyGroup('MASS'),'M_{\\mathrm{conj}}')+')^{'+product(an(4),scoped(T('BH_TRIAL_3'),'SN_CHALLENGE_PARAMETER'))+'}';
const energyGroupRows=()=>[
 ['energy-stars',energyGroup('STAR')+'='+challengeGate(product(I(0,'output'),I(21,'output'),I(15,'energy'),I(16,'energy'),I(19,'energy'),I(25,'energy')),7)],
 ['energy-constellations',energyGroup('CONSTELLATION')+'='+challengeGate(c('Fornax'),7)],
 ['energy-upgrades',energyGroup('UPGRADE')+'='+product(U(0,'energy'),U(1,'energy'),U(8,'energy'))],
 ['energy-elements',energyGroup('ELEMENT')+'='+product(...['H','Ni','Ne','Cl','Ag'].map(x=>El(x,'energy')))],
 ['energy-anomalies',energyGroup('ANOMALY')+'='+product(an(1),an(7))],
 ['energy-research',energyGroup('RESEARCH')+'=('+product(researchEnergy(1,0),researchEnergy(2,2),researchEnergy(2,5),researchEnergy(2,8),researchEnergy(2,10))+')^{'+scoped(T('BH_TRIAL_2'),'SN_CHALLENGE_PARAMETER')+'}'],
 ['energy-accretion',energyGroup('ACCRETION')+'='+product(stageEnergy(30),stageEnergy(65))],
 ['energy-trials',energyGroup('TRIAL')+'='+product(trialEnergy(0),trialEnergy(2))],
 ['energy-dust',energyGroup('DUST')+'=(1+S)^{'+T('SN_STARDUST_EXPONENT')+'}'],
 ['dust-energy-exponent',T('SN_STARDUST_EXPONENT')+'='+sum('0.5',I(20,'dustExp'),El('Ca','dustExp'))],
 ['nova-core-boost',T('SN_CORE_BOOST')+'=(1+'+T('SN_TERM_CORES')+')^{0.3}'],
 ['energy-mass',energyGroup('MASS')+'='+T('BH_F_MEF')]
];
const sourceLines=()=>[
 T('OR_ENERGY_S')+'='+product(T('OR_SOURCE_SPARK_COUNT'),T('OR_TOTAL_MULTIPLIER'),T('OR_SOURCE_DISPLAY_FREQUENCY'))+'+'+T('OR_CORE_PULSE_AUTO_CLICK'),
 T('OR_TOTAL_MULTIPLIER')+'='+totalMultiplierTex()
];

const numberTex=n=>n>=1000&&Number.isInteger(Math.log10(n))?'10^{'+Math.log10(n)+'}':n.toString();
function costTex(i){return 'C_i='+numberTex(data.base[i])+'\\times'+data.growth[i]+'^{n_i\\times '+costPower()+'}'}
const genericRate=()=> 'R_i='+frac('N_i','P_i')+'\\times('+product('B_i','G','K_i','M_{\\mathrm{all}}',an(1))+')^{'+an(4,'SN_CHALLENGE_PARAMETER')+'}\\times '+T('SN_TIME_FLOW');
const wellPriceRows=()=>[
 ['well-cost','C_{\\mathrm{well}}=1000\\times b_{\\mathrm{well}}^L'],
 ['well-ratio','b_{\\mathrm{well}}=10\\times '+I(27,'wellPrice')]
];
const orbitPriceRows=i=>[
 ['orbit-cost',costTex(i)],
 ['cost-power',costPower()+'='+product(El('Al','price'),an(2,'SN_CHALLENGE_PARAMETER'),an(2))]
];
const refs=()=>{
 const make=(id,title,rows,note)=>({id,title:t(title),lines:rows.map(x=>x[1]),refs:rows.map(x=>x[0]),named:false,note:Array.isArray(note)?note.map(k=>t(k)).join(' '):note?t(note):''});
 return [
 make('orbEnergyFormula','FORMULA_ENERGY',[
 ...sourceLines().map((x,i)=>[['total-rate','source-total'][i],x]),
 ...energyGroupRows()
 ],'OF_ENERGY_NOTE'),
 make('orbCommonFormula','OF_ORBIT',[
 ['orbit-rate',genericRate()+'\\quad(2\\le i\\le i_{\\max})'],
 ['orbit-per-turn',T('OF_PER_TURN')+'=\\begin{cases}'+product('N_0',T('OR_TOTAL_MULTIPLIER'))+',&i=1\\\\'+frac('R_i',T('OR_SOURCE_DISPLAY_FREQUENCY'))+',&2\\le i\\le8\\end{cases}'],
 ['orbit-frequency',T('OR_SOURCE_DISPLAY_FREQUENCY')+'='+product(baseOrbitFrequency(1),T('SN_TIME_FLOW'))],
 ['orbit-speed','G='+product('G_{\\mathrm{well}}',U(2,'speed'),I(22,'speed'),c('Clock'),'M_{\\mathrm{conj,speed}}','M_{\\mathrm{overdrive}}',El('O','speed'),scoped(T('BH_R1_4'),'BH_F_ORBIT_SPEED'))],
 ['well-factor','G_{\\mathrm{well}}=1+'+product(T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'L',an(0,'SN_CHALLENGE_PARAMETER'))],
 ['well-level-speed',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL')+'='+sum('0.06',U(7,'well'),I(23,'well'),I(26,'well'),El('N','well'),an(0))],
 ['outer-orbit-speed','K_i=\\begin{cases}1,&1\\le i\\le4\\\\'+U(6,'speed')+',&5\\le i\\le6\\\\'+product(U(6,'speed'),I(24,'speed'))+',&7\\le i\\le8\\end{cases}'],
 ['all-output','M_{\\mathrm{all}}='+product(I(0,'output'),I(21,'output'),c('Fornax'))],
 ['tier-boost',T('ES_TIER')+'=B_{\\mathrm{base}}^{'+T('OF_TIER_LEVEL')+'}'],
 ['tier-base','B_{\\mathrm{base}}=1+('+sum('1',U(4,'tier'),I(18,'tier'),El('Na','tier'),an(6))+')\\times '+an(6,'SN_CHALLENGE_PARAMETER')],
 ['orbit-limit','i_{\\max}=\\min('+an(1,'SN_CHALLENGE_PARAMETER')+',\\max(6,6+['+sf(0)+'],6+2\\times ['+sf(17)+']))'],
 ['tier-level',T('OF_TIER_LEVEL')+'=\\lfloor '+frac('n_i','10')+'\\rfloor']
 ],['OF_ORBIT_NOTE','OF_GRAVITY_NOTE']),
 make('orbConjunctionFormula','OR_SYZYGY',[
 ['conj-charge','T_{\\mathrm{charge}}='+product('45',I(2,'charge'),c('Lyra'),U(5,'charge'),El('S','charge'))],
 ['conj-duration','T_{\\mathrm{active}}='+sum('8',I(4,'duration'),El('Mg','duration'))],
  ['conj-energy','M_{\\mathrm{conj}}='+product('('+'3'+'+'+I(1,'conjEnergy')+')',I(6,'conjEnergy'),c('Lyra','OF_CONJ_ENERGY'),El('He','conjEnergy'),an(3))],
  ['conj-speed','M_{\\mathrm{conj,speed}}='+sum('1.25',I(5,'conjSpeed'))]
 ],'OF_CONJ_NOTE'),
 make('orbTouchFormula','OF_TOUCH',[
 ['core-pulse',T('OR_CORE_PULSE_AUTO_CLICK')+'=('+'1'+'+'+product(T('LATE_RELIC_EFFECT_autoClick'),T('OR_TOUCH_ENERGY'),T('LATE_RELIC_EFFECT_click'))+')\\times '+T('SN_TIME_FLOW')],
 ['touch-energy',T('OR_TOUCH_ENERGY')+'='+product('\\max('+'1'+','+product('0.005',T('OR_SOURCE_SPARK_COUNT'),T('OR_TOTAL_MULTIPLIER'),baseOrbitFrequency(0))+')')],
 ['overdrive-factor','M_{\\mathrm{overdrive}}=1+\\min('+T('OF_OVERDRIVE_CHARGE')+','+T('OF_OVERDRIVE_CAP')+')\\times '+an(3,'SN_CHALLENGE_PARAMETER')],
 ['overdrive-limit',T('OF_OVERDRIVE_CAP')+'='+sum('0.1',U(3,'cap'),I(7,'cap'),El('Li','cap'),El('K','cap'))],
 ['overdrive-charge',T('OF_TOUCH_CHARGE')+'='+product('0.02',I(3,'overCharge'),an(3,'SN_CHALLENGE_PARAMETER'))],
 ['overdrive-decay',T('OR_EFFECT_DECAY')+'='+product('0.05',I(7,'decay'),El('Li','decay'))],
 ['overdrive-auto-charge',T('OF_OVERDRIVE_CHARGE')+'_{\\text{'+t('SN_RECORD_NEW')+'}}=\\min('+T('OF_OVERDRIVE_CAP')+',\\max(0,'+T('OF_OVERDRIVE_CHARGE')+'_{\\text{'+t('SN_RECORD_OLD')+'}}-'+product(T('OR_EFFECT_DECAY'),T('OF_SIM_STEP'))+')+'+product(T('OF_TOUCH_EVENT_COUNT'),T('OF_TOUCH_CHARGE'))+')']
 ],'OF_TOUCH_NOTE'),
 make('orbTimeFormula','SN_TIME_FLOW',[
 ...timeFlowLines().map((x,i)=>[['time-flow','simulation-flow'][i],x]),
 ['simulation-step',T('OF_SIM_STEP')+'='+OGProgression.TICK_SECONDS+'\\text{ s}']
 ],'OF_TIME_NOTE'),
 make('orbRewardFormula','FORMULA_REWARD',[
 ['reward',OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),h:OGFormulaNotation.effectiveRewardEnergy(),coefficient:'\\frac{1}{6}',cap:T('MAIN_CAP_VALUE'),multiplier:'M_{\\mathrm{dust}}',exponent:'0.12',threshold:12})],
 ['dust-boost','M_{\\mathrm{dust}}='+product(T('OR_UPGRADE_REWARD_BOOST'),T('OR_STAR_REWARD_BOOST'),El('C','dust'))],
 ['reward-upgrades',T('OR_UPGRADE_REWARD_BOOST')+'='+U(9,'dust')],
 ['reward-stars',T('OR_STAR_REWARD_BOOST')+'='+product(I(29,'dust'),I(32,'dust'),I(30,'dust'),c('Phoenix'),I(36,'dust'))],
 ['passive-dust','\\frac{dS}{dt}=D\\times '+T('OR_PASSIVE_DUST_FRACTION')],
 ['passive-fraction',T('OR_PASSIVE_DUST_FRACTION')+'='+sum(c('Pyxis'),T('OF_E110_DUST'),T('OF_E206_DUST'))]
 ],'OF_REWARD_NOTE')
 ];
};
// Constants intrinsic to a mechanic live in its selected detail, not in the global reference.
const mechanicConstants={




 collapse:()=>[...baseValue('OF_COLLAPSE_THRESHOLD','10^{12}'),...baseValue('OF_COLLAPSE_EXP','0.12'),T('OF_RECOMMEND_DUST')+'=\\max(1,\\lceil0.5S_{\\mathrm{cycle}}\\rceil)',T('OF_RECOMMEND_TIME')+'=300\\text{ s}']
};
function selectedStar(i){
 const items=starEffects(i);
 if(!items.length)return nodeFormula(i);
 const lines=effectLines(items);
 if(i===0)lines.push('i_{\\max}\\ge7');
 if(i===16)return lines.slice(0,1);
 return lines;
}
function references(){return refs()}
// Stable reference IDs shared by item indexes and Current details.
const relationKeys={
 'total-rate':'OR_ENERGY_S','source-total':'OR_TOTAL_MULTIPLIER','energy-stars':'ES_STAR','energy-constellations':'ES_CONSTELLATION','energy-upgrades':'ES_UPGRADE','energy-elements':'ES_ELEMENT','energy-anomalies':'ES_ANOMALY','energy-research':'ES_RESEARCH','energy-accretion':'ES_ACCRETION','energy-trials':'ES_TRIAL','energy-mass':'BH_UI_MASS_ENERGY_MULTIPLIER',
 'orbit-limit':'OR_FORMULA_TERMS_13','orbit-rate':'OR_FORMULA_TERMS_30','orbit-per-turn':'OF_PER_TURN','orbit-frequency':'OR_SOURCE_DISPLAY_FREQUENCY','orbit-speed':'OR_FORMULA_TERMS_2','outer-orbit-speed':'OR_FORMULA_TERMS_36','all-output':'OR_FORMULA_TERMS_0','tier-boost':'ES_TIER','tier-base':'OR_FORMULA_TERMS_8','tier-level':'OF_TIER_LEVEL',
 'well-factor':'MAIN_WELL_REVOLUTION','well-level-speed':'SN_GRAVITY_WELL_SPEED_PER_LEVEL','well-cost':'OR_FORMULA_TERMS_11','well-ratio':'OR_FORMULA_TERMS_12','orbit-cost':'OR_FORMULA_TERMS_31','cost-power':'OR_COST_POWER',
 'conj-charge':'OR_FORMULA_TERMS_6','conj-duration':'OR_FORMULA_TERMS_7','conj-energy':'OR_FORMULA_TERMS_4','conj-speed':'OR_FORMULA_TERMS_5',
 'core-pulse':'OR_CORE_PULSE_AUTO_CLICK','touch-energy':'OR_TOUCH_ENERGY','click-gain':'LATE_RELIC_EFFECT_click','overdrive-factor':'OR_FORMULA_OVERDRIVE','overdrive-limit':'OF_OVERDRIVE_CAP','overdrive-charge':'OF_TOUCH_CHARGE','overdrive-auto-charge':'OF_OVERDRIVE_CHARGE','overdrive-decay':'OR_EFFECT_DECAY','time-flow':'SN_TIME_FLOW','simulation-flow':'OF_SIM_FLOW',
 'reward':'OR_FORMULA_TERMS_20','dust-boost':'OR_FORMULA_TERMS_10','reward-upgrades':'OR_UPGRADE_REWARD_BOOST','reward-stars':'OR_STAR_REWARD_BOOST','passive-dust':'OR_DUST_S','passive-fraction':'OR_PASSIVE_DUST_FRACTION','dust-energy-exponent':'SN_STARDUST_EXPONENT',
 'nova-core-boost':'SN_CORE_BOOST','nova-reward':'SN_TERM_REWARD','nova-reward-factor':'SN_TERM_MULT','nova-record':'SN_RECORD','nova-cap-growth':'SN_CAP_EXPONENT_GROWTH_MIN','nova-cap':'SN_TERM_CAP','nova-reserve':'SN_RESERVE_TERM',
 'bh-power':'BH_F_POWER','bh-phase-flow':'BH_F_ACTIVE_FLOW','bh-active':'BH_F_ACTIVE','bh-sleep':'BH_F_SLEEP','bh-mass-growth':'BH_F_MBONUS','bh-mass-effect':'BH_F_MEF','bh-horizon':'BH_F_HORIZON_CAP','bh-dm-gain':'BH_F_DMGAIN','bh-origin-gain':'BH_F_ORIGIN','bh-spin-speed':'BH_F_SB','bh-spin':'BH_F_SPIN','bh-spin-power':'BH_F_SPINPOWER','bh-swallowed':'BH_F_TOTAL','bh-extension':'BH_F_EXTENSION','bh-radiation':'BH_F_RAD','bh-radiation-gain':'BH_F_RADGAIN','bh-half-life':'BH_F_HALF'
};
const related=(...ids)=>[...new Set(ids.flat(Infinity))].filter(id=>relationKeys[id]).map(ref=>({ref,label:t(relationKeys[ref])}));
const upgradeRefs=[['energy-upgrades'],['energy-upgrades'],['orbit-speed'],['click-gain','overdrive-limit'],['tier-base'],['conj-charge'],['outer-orbit-speed'],['well-level-speed'],['energy-upgrades'],['reward-upgrades']];
const starRefs=[
 ['all-output','energy-stars','orbit-limit'],['conj-energy'],['conj-charge'],['click-gain','overdrive-charge','overdrive-auto-charge'],['conj-duration'],['conj-speed'],['conj-energy'],['overdrive-limit','overdrive-decay'],
 ['orbit-cost'],['orbit-cost'],['well-cost'],['reward'],['tier-level','reward'],['reward'],['well-cost','well-ratio'],['energy-stars'],['energy-stars','time-flow'],['orbit-limit','orbit-rate'],['tier-base'],['energy-stars'],['dust-energy-exponent'],['all-output','energy-stars'],['orbit-speed'],['well-level-speed'],['outer-orbit-speed'],['energy-stars','well-factor'],['well-level-speed'],['well-ratio'],['time-flow','nova-cap-growth'],['reward-stars'],['reward-stars'],['reward'],['reward-stars'],['reward'],['reward'],['nova-reward-factor'],['reward-stars','nova-record']
];
const elementRefs={H:['energy-elements'],He:['conj-energy'],Li:['overdrive-limit','overdrive-decay','overdrive-auto-charge'],C:['dust-boost'],N:['well-level-speed'],O:['orbit-speed'],Ne:['energy-elements'],Na:['tier-base'],Mg:['conj-duration'],Al:['cost-power'],Si:['nova-reward'],S:['conj-charge'],Cl:['energy-elements'],Ar:['time-flow','nova-cap-growth'],K:['overdrive-limit'],Ca:['dust-energy-exponent'],Fe:['nova-reward-factor'],Ni:['energy-elements','nova-record'],Cu:['core-pulse','overdrive-auto-charge'],Ag:['energy-elements','nova-core-boost'],Au:['bh-dm-gain'],U:['bh-mass-growth']};
const anomalyRefs=[['well-factor','well-level-speed'],['orbit-limit','orbit-rate','energy-anomalies'],['cost-power'],['conj-energy','conj-speed','overdrive-factor','overdrive-charge'],['source-total','orbit-rate'],['time-flow','nova-cap-growth'],['tier-base'],['energy-stars','energy-constellations','energy-anomalies','time-flow']];
const constellationRefs=[['conj-charge','conj-energy'],['passive-fraction'],['all-output','energy-constellations'],['orbit-speed'],['reward-stars','nova-reward-factor']];
function current(selection){
 const b=refs(),pick=id=>b.find(x=>x.id===id);
 if(selection.kind==='mechanic'){
  const id={sources:'orbEnergyFormula',gravity:'orbCommonFormula',conjunction:'orbConjunctionFormula',collapse:'orbRewardFormula',overdrive:'orbTouchFormula'}[selection.index];
  if(id){const x=pick(id),prices=selection.index==='gravity'?wellPriceRows():[],constants=mechanicConstants[selection.index]?.()||[];
   return {title:t({sources:'OR_ENERGY_SOURCES',gravity:'OR_GRAVITY',conjunction:'OR_SYZYGY',collapse:'OR_COLLAPSE_ACTION',overdrive:'OR_OVERDRIVE'}[selection.index]),lines:[...constants,...prices.map(r=>r[1])],refs:[...constants.map(()=>null),...prices.map(r=>r[0])],related:related(selection.index==='gravity'?['well-factor','well-level-speed']:x.refs),note:selection.index==='gravity'?t('OF_GRAVITY_NOTE'):x.note,named:false};
  }
 }
 if(selection.kind==='orbit'){
  const i=selection.index;
  const rows=[
   ['orbit-period','P_i='+data.period[i]+'\\text{ s}'],
   ...orbitPriceRows(i)
  ];
  const related=[
   [i===0?'total-rate':'orbit-rate',i===0?t('OR_ENERGY_S'):orbitName(i-1)+' / '+t('OR_S')],
   ['orbit-per-turn',t('OF_PER_TURN')],
   ['orbit-frequency',t('OR_SOURCE_DISPLAY_FREQUENCY')],
   ['all-output',t('OR_FORMULA_TERMS_0')],
   ['tier-boost',t('ES_TIER')],
   ['tier-level',t('OF_TIER_LEVEL')]
  ].map(([ref,label])=>({ref,label}));
  if(i>=4)related.push({ref:'outer-orbit-speed',label:t('OR_FORMULA_TERMS_36')});
  return {title:orbitName(i),description:'',orbit:i,named:false,lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),production:{from:orbitName(i),to:i===0?t('OR_FORMULA_TERMS_18'):orbitName(i-1),index:i-1},related};
 }
 if(selection.kind==='upgrade'){
  const i=selection.index,lines=[...effectLines(upEffects(i)),T('OF_UPGRADE_COST')+'='+numberTex(data.upgradeCosts[i])];
  return {title:upgradeName(i),lines,related:related(upgradeRefs[i]),named:false};
 }
 return pick('orbEnergyFormula');
}
globalThis.OGOrbitalFormulas=Object.freeze({gameMinutesTex,timeFlowLines,flowResearch,flowBlackhole,flowTrial,sourceLines,energyGroup,researchEnergy,stageEnergy,trialEnergy,ft,sf,ef,lev,af,flag,activeFlag,anomalyOrbit,challengePower,heatPower,costPower,sparkRateTex,orbitRateTex,upgradeParam,starParam,active,mulFactor,addFactor,val,benefit,touchParam,anomalyParam,rewardParam,ruleParam,doneFlag,rewardMul,rewardAdd,ruleMul,upgradeFormula,nodeFormula,costTex,references,current,constellation,constellationKeys,constellationFactor:c,related,elementRefs,anomalyRefs,effectLines,elementEffects,upgradeEffects:upEffects,starEffects,star:i=>i===16?{title:starName(i),lines:selectedStar(i),named:true,related:related(starRefs[i]||[])}:({title:starName(i),description:t('STAR_EFFECT_'+i),note:[31,33,34].includes(i)?t('FORMULA_RESET_OVERRIDE'):i===16?t('FORMULA_WINDBOX_NOTE'):[3,7].includes(i)?t('FORMULA_OVERDRIVE_NOTE'):'',lines:selectedStar(i),related:related(starRefs[i]||[]),named:false})});
})();

;
/* Sorted sampled timeline operations, used by the single live simulation and route replay. */
(function(root){
'use strict';
function upperBound(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<=time)lo=mid+1;else hi=mid}return lo}
function prefixEnd(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<time-1e-9)lo=mid+1;else hi=mid}return lo}
function indexAt(points,time){return Math.max(0,upperBound(points,time)-1)}
function sample(points,time){return points[indexAt(points,time)]}
function replaceLiveSegment(result,segment,at){
 const end=at+segment.elapsed,points=result.points,begin=prefixEnd(points,at+1e-8),cut=prefixEnd(points,end+1e-8);
 const actual=segment.points.slice(1).map(f=>({...f,time:at+f.time}));
 if(cut-begin===actual.length){for(let i=0;i<actual.length;i++)points[begin+i]=actual[i]}
 else points.splice(begin,cut-begin,...actual);
 const eb=prefixEnd(result.events,at+1e-8),ee=prefixEnd(result.events,end+1e-8);
 result.events.splice(eb,ee-eb,...segment.events.filter(e=>e.time>1e-8).map(e=>({...e,time:at+e.time})));
 return {end,frame:actual.at(-1)};
}
function appendForecast(result,segment,at,cursor){
 if(!result||(at>cursor+1e-8&&result.elapsed!==at)||at+segment.elapsed<=cursor+1e-8)return false;
 if(segment.limit){result.limit=true;result.halt=segment.halt}
 if(segment.elapsed<=0)return false;
 for(const f of segment.points.slice(1))if(at+f.time>cursor+1e-8)result.points.push({...f,time:at+f.time});
 for(const e of segment.events)if(at+e.time>cursor+1e-8)result.events.push({...e,time:at+e.time});
 result.elapsed=at+segment.elapsed;return true
}
// Keep the last hour plus a one-minute anchor buffer for rolling forecasts.
function trimHistory(result,cursor){
 if(!result?.points.length||cursor-result.points[0].time<=3600)return false;
 const n=Math.min(result.points.length-1,prefixEnd(result.points,cursor-3540));
 if(!n)return false;
 result.points=result.points.slice(n);
 result.events=result.events.filter(e=>e.time>=result.points[0].time);
 return true;
}
root.OGTimeline=Object.freeze({upperBound,prefixEnd,indexAt,sample,replaceLiveSegment,appendForecast,trimHistory});
})(globalThis);

;
/* Active simulation session gateway. Engines own their clocks; views never integrate independently. */
(function(){
'use strict';
const engines=new Map();let mode='sim';
 const UI_REFRESH_MS=250;
const active=()=>engines.get(mode);
function register(name,adapter){
 if(!adapter||['getState','getFrame','play','pause','reset','seek'].some(k=>typeof adapter[k]!=='function'))throw Error('Invalid simulation adapter: '+name);
 engines.set(name,Object.freeze(adapter));
}
function publish(){document.dispatchEvent(new Event('og:simulation-frame'))}
function select(name){if(!engines.has(name))throw Error('Unknown simulation adapter: '+name);mode=name;publish()}
globalThis.OGSimulationSession=Object.freeze({
 UI_REFRESH_MS,register,select,publish,mode:()=>mode,
 state:()=>active()?.getState()||{},
 frame:()=>active()?.getFrame()||null,
 play:()=>active()?.play(),
 pause:()=>active()?.pause(),
 reset:()=>active()?.reset(),
 seek:(time)=>active()?.seek(time),
 // navigation remains in the workspace controller
 openSettings:()=>globalThis.OGSimulationNavigation?.settings(),
 openAutomation:category=>globalThis.OGSimulationNavigation?.automation(category)
});
})();

;
/* Official sample fit; not source-code verified. */
(function(){
'use strict';
const multiplier=n=>1+2/(1+(50/n)**3);
const display=n=>Math.round(multiplier(n)*100);
function infer(raw){
 const v=typeof raw==='string'&&raw.trim()===''?NaN:Number(raw),target=Math.round(v*100);
 if(!Number.isFinite(v)||v<1||v>3||Math.abs(v*100-target)>1e-8)return {valid:false,count:null,flow:1};
 let lo=0,hi=1;while(display(hi)<target)hi*=2;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(display(mid)<target)lo=mid+1;else hi=mid}
 if(display(lo)!==target)return {valid:false,count:null,flow:1};
 return {valid:true,count:lo,flow:multiplier(lo)};
}
const api=Object.freeze({multiplier,infer});
globalThis.OGPrimordialVeteran=api;if(typeof module!=='undefined')module.exports=api;
})();

;
/* Read initial configuration from the UI once per simulation request. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const number=(id,min,max,def)=>{const v=Number($(id)?.value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function veteran(){return OGPrimordialVeteran.infer(safeStorage.getItem('og-veteran-display')??'2.53')}
// The achievements page can replace this provider with a fixed snapshot
// without changing any model, worker, or calculator entry point.
let achievementProvider=()=>OGAchievementEffects.snapshot;
function setAchievementProvider(provider){
 if(provider!==null&&typeof provider!=='function')throw new TypeError('Achievement provider must be a function');
 achievementProvider=provider;
}
function achievement(){
 return OGOrbitProduction.normalizeAchievement(achievementProvider?achievementProvider():OGAchievementEffects.snapshot);
}
// Catalogue configuration is global; applied effects belong to the selected universe.
// Both early simulation presets and the historical route are isolated from V+.
function forPreset(preset){
 const early=SupernovaModel.isEarlyUniverse({startPreset:preset}),a=early?OGOrbitProduction.normalizeAchievement():achievement();
 return {timeFlow:early?veteran().flow:1,achievementEffects:a,achievements:a.count,achievementMultiplier:a.multiplier};
}
function caseReplay(){return {...forPreset('primordial'),fromStart:true,startPreset:'primordial',universeMode:'primordial'}}
function common(){return globalThis.ogSimulationMode==='case'?caseReplay():forPreset($('simStartPreset').value)}
function earlyUniverse(){return globalThis.ogSimulationMode==='case'||SupernovaModel.isEarlyUniverse({startPreset:$('simStartPreset').value})}
function researchChoices(){try{const a=JSON.parse(safeStorage.getItem('og-bh-research-choices')||'{}');return OGBlackHole.normalizeResearchChoices(a)}catch{return {}}}
 let cachedProfile=null;
 function nova(){const preset=$('simStartPreset').value,late=['normal-full','normal-inherited','normal-nature'].includes(preset);if(late&&!cachedProfile)cachedProfile=OGGenesisRuntime.profile();return {lateProfile:late?cachedProfile:null,nextDistortions:OGDistortionDraft.snapshot().levels,...globalThis.ogLowerAutomation?.(),fromStart:$('simStartPreset').value!=='full-map',universeMode:SupernovaModel.isEarlyUniverse({startPreset:preset})?'primordial':'normal',startPreset:$('simStartPreset').value,...forPreset(preset),capStart:50,growth:1.02,policy:pressed('snAuto')?'cap':'none',gameNova:$('snGameNova').checked,autoElements:$('snHydrogen').checked,factoryElements:pressed('snFactoryElements'),autoChallenges:pressed('snChallenges'),researchChoices:researchChoices()}}
globalThis.OGSimulationSettings=Object.freeze({number,achievement,setAchievementProvider,common,caseReplay,earlyUniverse,nova,veteran,windowSeconds:()=>number('snMinutes',.1,60,3)*60});
})();
