const assert=require('node:assert/strict'),V=require('../scripts/models/primordial-veteran.js');
for(let i=100;i<=300;i++){
 const n=Array.from({length:1000},(_,j)=>j).find(n=>Math.round(V.multiplier(n)*100)===i),r=V.infer((i/100).toFixed(2));
 assert.equal(r.valid,n!==undefined);
 assert.equal(r.count,n??null);
 assert.equal(r.flow,n===undefined?1:V.multiplier(n));
}
for(const [n,x] of [[0,1],[10,1.02],[20,1.12],[30,1.36],[50,2],[74,2.53],[100,2.78],[369,3]])assert.equal(V.infer(x).count,n);
for(const x of [0.99,3.01,2.531,'',NaN,Infinity,'abc'])assert.deepEqual(V.infer(x),{valid:false,count:null,flow:1});
console.log('PASS all 201 displayed values, minimum integer, rounded upper bound and invalid fallback');
