/* Deterministic 240-state exact reference generated before purchase batching.
 * Includes numeric/wide balances, heterogeneous prices, fractional orbit counts,
 * disabled upgrades and repeated-cache runs. */
const assert=require('node:assert/strict'),crypto=require('node:crypto');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');
const W=OGWide,O=OrbitalModel,hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
let seed=19321;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const results=[];
for(let i=0;i<240;i++){
 const nodes=Array.from({length:37},(_,k)=>k).filter(()=>rand()<.7),purchases=Array.from({length:8},()=>Math.floor(rand()*900)),prices=purchases.map((n,k)=>{let p=OG_ORBITAL_DATA.base[k];for(let j=0;j<n;j++)p=W.mul(p,OG_ORBITAL_DATA.growth[k]);return p});
 const energy=W.from(10+rand()*700),orbits=purchases.map(n=>rand()<.3?W.from(rand()*650):n+rand()),timeFlow=[1,2.53,20][i%3],record=i%3===0?0:290;
 const automation={linked:true,orbits:Array.from({length:8},()=>rand()<.8),groups:[true,true],well:rand()<.8,upgrade:rand()<.8,conjunction:false,initial:{buy:true}};
 const opt={nodes,previous:[],seconds:0,timeFlow,peakLimit:Infinity,automation,supernovaRecord:record,challengeRewards:[],priceExponent:1};
 const initial=O.simulate(opt).points[0];
 const state={...initial,energy,peak:energy,prePurchaseEnergy:energy,orbits,purchases,prices,gravity:Math.floor(rand()*160),upgrades:Array.from({length:10},()=>rand()<.4?1:0)};
 const run=()=>O.simulate({...opt,resume:state,seconds:.05/timeFlow*(1+i%4)});
 const r=run();results.push(hash(r));if(hash(run())!==results.at(-1))throw Error('cache changed result '+i);
}
assert.equal(results.length,240);if(process.env.OG_WRITE_BASELINE==='1')console.log(JSON.stringify(results,null,2));else{assert.deepEqual(results,require('./fixtures/source-purchase-parity.json'));console.log('PASS 240 deterministic source purchase fingerprints')}
