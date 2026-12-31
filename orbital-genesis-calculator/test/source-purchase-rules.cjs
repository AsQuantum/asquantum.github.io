'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/orbital.js');
const P=OGPurchaseMath,W=OGWide,O=OrbitalModel;
const stream=(id,base,ratio,owned=0)=>({id,baseLog:Math.log10(base),ratioLog:Math.log10(ratio),owned});
const near=(a,b)=>assert(Math.abs(Number(a)-b)<1e-8,`${a} != ${b}`);
// Geometric prices use purchased count rather than generated inventory.
near(W.from(P.sumGeoLog(1,Math.log10(2),2,3)),280);
assert.equal(P.affordGeoLog(Math.log10(280),stream(0,10,2,2)),3);
let r=P.nativeBuy({energy:100,streams:[stream(0,50,2)],upgrades:[{id:1,costLog:Math.log10(75)}]});
assert.deepEqual(r.upgradeIds,[1]);assert.equal(r.bought[0],0);near(r.energy,25);
r=P.nativeBuy({energy:20,streams:[stream(0,10,2),stream(1,20,2)]});
assert.equal(r.bought[0],0);assert.equal(r.bought[1],1);assert.equal(r.energy,0);
r=P.nativeBuy({energy:10000,streams:[stream(8,1000,10)],freeGravity:true});
assert.equal(r.bought[8],1);assert.equal(r.energy,10000);
r=P.nativeBuy({energy:11000,streams:[stream(8,1000,10)],freeGravity:true});
assert.equal(r.bought[8],2);assert.equal(r.energy,11000);
r=P.nativeBuy({energy:100,streams:[stream(0,10,2,1),stream(1,15,2,1)],totalOwned:2});
assert.deepEqual(r.bought.slice(0,2),[2,1]);near(r.energy,10);
const cap=P.PURCHASE_CAP;
r=P.nativeBuy({energy:1e50,streams:[stream(0,10,2,0),stream(1,10,2,0)],totalOwned:cap-1});
assert.equal(r.bought.reduce((a,b)=>a+b,0),1);
r=P.nativeSingle(1e50,stream(0,10,2),0);assert.equal(r.count,0);
const opts={nodes:[],initialEnergy:10000,seconds:0,timeFlow:1,baseTimeFlow:1,automation:{initialFallback:true,initial:{buy:false}}};
const f=O.simulate(opts).points[0],manual=O.manualAction(f,'allOrbits');
const streams=Array.from({length:f.maxorb},(_,i)=>stream(i,O.base[i],O.growth[i]));streams.push(stream(8,1000,10));
const expected=P.nativeBuy({energy:f.energy,streams});
assert.deepEqual(manual.purchases,expected.bought.slice(0,8));assert.equal(manual.gravity,expected.bought[8]);near(manual.energy,expected.energy);
console.log('PASS source purchase: geometric sums, upgrade priority, reverse first purchases, free gravity, equalized counts, total cap, manual parity');

for(const [stars,energy] of [[[],10],[[31],1000],[[33],1e6],[[31,33,34],1e9]]){const f=O.simulate({nodes:stars,previous:stars,seconds:0}).points[0];assert.equal(f.energy,energy);}
console.log('PASS source start-energy maximum of active Phoenix stars');

const entropy=O.simulate({challenge:5,nodes:[],seconds:.05,timeFlow:1,baseTimeFlow:1,initialEnergy:10,automation:{linked:true,initial:{buy:false}}}).points.at(-1);assert.equal(entropy.sourceDrain,1);assert.equal(entropy.gameRate,0);near(entropy.energy,10.05*.9**.05);
console.log('PASS entropy net rate versus exact multiplicative energy decay');
