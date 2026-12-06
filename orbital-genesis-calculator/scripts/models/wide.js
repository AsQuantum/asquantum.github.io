/* Common wide-exponent arithmetic, used by all progression layers. */
globalThis.OGInstallWide=function(){
'use strict';
const wideLogs=new Map();
 function parseWideLog(x){if(typeof x!=='string')return Math.log10(x);const i=x.indexOf('e');return Number(x.slice(i+1))+Math.log10(Number(x.slice(0,i)))}
 function wideLog(x){if(typeof x!=='string')return Math.log10(x);const cached=wideLogs.get(x);if(cached!==undefined)return cached;const v=parseWideLog(x);if(wideLogs.size>=65536)wideLogs.clear();wideLogs.set(x,v);return v}
const W={
 log:wideLog,parseLog:parseWideLog,
 from:e=>e===-Infinity?0:e<300?10**e:(10**(e-Math.floor(e))).toPrecision(15)+'e'+Math.floor(e),
 cmp:(a,b)=>a===b?0:typeof a==='number'&&typeof b==='number'?Math.sign(a-b):Math.sign(W.log(a)-W.log(b)),
 add:(a,b)=>{if(a===0)return b;if(b===0)return a;if(typeof a==='number'&&typeof b==='number'&&a+b<1e300)return a+b;const x=W.log(a),y=W.log(b);return W.from(Math.max(x,y)+Math.log10(1+10**(-Math.abs(x-y))))},
 sub:(a,b)=>{if(typeof a==='number'&&typeof b==='number')return a>b?a-b:0;if(a===b)return 0;const x=W.log(a),y=W.log(b);return x<=y?0:W.from(x+Math.log10(1-10**(y-x)))},
 mul:(...a)=>a.reduce((x,y)=>x===0||y===0?0:typeof x==='number'&&typeof y==='number'&&x*y<1e300?x*y:W.from(W.log(x)+W.log(y)),1),
 pow:(a,b)=>b===0?1:typeof a==='number'&&a**b<1e300?a**b:W.from(W.log(a)*b),
 floor:a=>typeof a==='number'?Math.floor(a):a,
 max:(a,b)=>W.cmp(a,b)>=0?a:b
};
globalThis.OGWide=W;
if(typeof module!=='undefined'&&module.exports)module.exports=W;
};
globalThis.OGInstallWide();
