'use strict';
const assert=require('node:assert/strict'),W=require('../scripts/models/wide.js');
const old=(...a)=>a.reduce((x,y)=>x===0||y===0?0:typeof x==='number'&&typeof y==='number'&&x*y<1e300?x*y:W.from(W.log(x)+W.log(y)),1);
let seed=739211;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const exps=[-323,-100,-1,0,1,299.9,300,301,511.9999999999,512,513,1000,1e6,1e12,1e15];
let n=0;
for(let i=0;i<100000;i++){
 const e=i%2?512+random()*1000:exps[i%exps.length]+random();
 if(e>=512&&e<=1e15)assert.equal(W.parseLog(W.from(e)),e);
 const a=Array.from({length:i%9+1},()=>{const e=exps[Math.floor(random()*exps.length)]+random();return random()<.025?0:W.from(e)});
 const b=old(...a),c=W.mul(...a);assert(Object.is(b,c),JSON.stringify({a,b,c}));n++;
}
const a=[W.from(1000),2,.5,W.from(100000),3,0,5];
assert.equal(W.mul(...a),old(...a));assert.equal(W.mul(),1);
console.log('PASS '+n+' exact multiplication chains, including zeros, exponent transitions and extreme exponents');
