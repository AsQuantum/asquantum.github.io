'use strict';
const assert=require('node:assert/strict');require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
const O=OrbitalModel,W=OGWide,base=O.simulate({seconds:0,nodes:Array.from({length:37},(_,i)=>i)}).points[0];
let cases=0;
for(const energy of [500,1e10,1e80,'1e500','1e10000'])for(const power of [.95,1])for(let i=0;i<8;i++){
 const f={...base,energy,maxorb:8,pricePower:power,prices:O.base.slice()};
 const a=O.affordableOrbit(f,i),b=O.affordableOrbit({...f,prices:f.prices.map((x,j)=>j===i?x:1),gravityPrice:1,gravity:100,upgrades:Array(10).fill(0)},i);
 assert.deepEqual(a,b);cases++;
}
console.log('PASS independent single-item preview '+cases+' cases');
