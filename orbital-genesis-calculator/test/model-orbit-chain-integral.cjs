'use strict';
const assert=require('node:assert/strict'),K=require('../scripts/models/orbit-chain-integral.js'),R=require('../scripts/models/genesis-cycle-round.js');
const close=(a,b)=>{if(a===b)return;assert(Math.abs(a-b)<1e-9, a+' != '+b)};
const x=Array(9).fill(-Infinity);x[8]=0;
const k=Array(8).fill(0);
close(K.propagate(x,k,1)[0],-Math.log10(40320));
assert.equal(K.propagate(x,k,1,{mode:'tick',steps:7})[0],-Infinity);
close(K.propagate(x,k,8,{mode:'tick',steps:8})[0],0);
for(const n of [1,2,4,8,20,40,100]){
 const stock=[2,1,0,-1,0,2,-2,1,3],rates=[1,-1,2,0,1,-2,0,2];
 let y=stock.slice();
 for(let j=0;j<n;j++)y=K.propagate(y,rates,.05,{mode:'tick'});
 K.propagate(stock,rates,n*.05,{mode:'tick',steps:n}).forEach((v,i)=>close(v,y[i]));
}
// Time-dependent coefficients: exact ordered kernel against sequential
// synchronous propagation, including zero-completion ticks.
for(const n of [0,1,2,4,8,20,40]){
 const stock=[2,1,0,-1,0,2,-2,1,3];
 const transfers=Array.from({length:n},(_,j)=>Array.from({length:8},(_,i)=>(i+j)%5===0?-Infinity:Math.sin((i+1)*(j+1))));
 let y=stock.slice();
 for(const k of transfers)y=K.propagate(y,k,1,{mode:'tick'});
 K.applyKernel(K.orderedKernel(transfers),stock).forEach((v,i)=>close(v,y[i]));
}
const zero=Array(8).fill(0);
const a=R.simulate(50,zero,0,R.config({P:100}),{trace:true});
assert.deepEqual(a.rows[0].purchases,[10,10,10,10,0,0,0,0]);
assert.deepEqual(a.rows[0].stocks,[1,1,1,1,-Infinity,-Infinity,-Infinity,-Infinity]);
console.log('PASS exact frozen chain, tick convolution, initial orbit stock');

// Full-overdrive research assumption is independent of actual auto-click charge.
const lo=R.config({P:1,elementLevels:{}});
const full=R.simulate(0,zero,0,lo,{trace:true});
assert(full.rows.every(x=>x.overdrive===x.overdriveLimit));
const dynamic=R.simulate(0,zero,0,R.config({P:1,elementLevels:{},overdriveMode:'dynamic'}),{trace:true});
assert.equal(dynamic.rows[0].overdrive,0);
console.log('PASS full overdrive vs optional dynamic state');
