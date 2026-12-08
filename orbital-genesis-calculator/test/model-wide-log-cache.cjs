'use strict';
const assert=require('node:assert/strict'),W=require('../scripts/models/wide.js');
for(let i=0;i<80000;i++){
 const a=(1+i%9/10).toPrecision(15)+'e'+(300+i);
 const b=(1+i%3/10).toPrecision(15)+'e'+(1e7+i);
 for(const x of [a,a,b,a,b,b,0,1,-1,2])assert(Object.is(W.log(x),W.parseLog(x)),String(x));
}
// Cache seeding must give exactly the parsed value, including near
// exponent boundaries and beyond the certified interval.
for(const e of [299.9,300,511.99999999999994,512,512+2**-43,1024-2**-43,1e7+.125,1e15,1e15+.125,1e16]){
 const x=W.from(e);assert(Object.is(W.log(x),W.parseLog(x)),String(e));
}
for(let i=0;i<80000;i++){
 const e=512+i*.137;
 const x=W.from(e);assert.equal(W.log(x),W.parseLog(x));
}
// Since the wide-number migration, finite exponent >=1e16 is stored
// as a canonical decimal logarithm, not a rounded binary64 mantissa.
// The cache must preserve that representation rather than the old format.
const reference=e=>e===-Infinity?0:e<300?10**e:Number.isFinite(e)&&e>=1e16?'1e'+new W.Dec(e.toString()).toFixed():(10**(e-Math.floor(e))).toPrecision(15)+'e'+Math.floor(e);
let seed=937217;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const edges=[-Infinity,-323,-1,0,299.99999999999,300,511.99999999999994,512,512+2**-43,1e15,1e15+.125,1e16,Infinity,NaN];
for(let i=0;i<100000;i++){
 const e=i%5===0?edges[i%edges.length]:i%3===0?300+rand()*1000:i%3===1?1e9*rand():1e15*rand();
 const a=W.from(e),b=reference(e);
 assert(Object.is(a,b),String(e));assert(Object.is(W.from(e),b),String(e));
 assert(Object.is(W.log(a),W.parseLog(a)),String(e));
 // Distinct exponents can land in the same slot; repeated arbitrary
 // strings must also return their own parsed value.
 const c=W.from(e+0.125);assert(Object.is(c,reference(e+0.125)));
 assert(Object.is(W.from(e),b));
}
console.log('PASS exact wide logarithms, format memo, boundary values and cache collisions');

// Representation-class cache must be keyed by the full string too.
for(let i=0;i<80000;i++){
 const a='1.25e'+(i+512),b='1e'+(10000000000000+i),c='ee'+(10000+i);
 for(const [v,h,l] of [[a,false,false],[b,true,false],[c,true,true],[a,false,false]]){assert.equal(W.high(v),h,v);assert.equal(W.layered(v),l,v)}
}
console.log('PASS representation classification cache and collision guards');
