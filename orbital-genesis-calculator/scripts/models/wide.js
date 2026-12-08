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
