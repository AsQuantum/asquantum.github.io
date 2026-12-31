'use strict';
const assert=require('node:assert/strict');
const M=require('../scripts/source-model/cosmic-web-route.js');require('../scripts/source-model/cosmic-web-route-result.js');
const r=OGWebRouteResult;
assert.deepEqual(M.simulate(null,2000,true),r.baseline);
assert.deepEqual(M.simulate(r.plan,2000,true),r.best);
assert.equal(M.simulate(r.plan,r.best.steps).complete,true);
assert.equal(M.simulate(r.plan,r.best.steps-1).complete,false);
assert.equal(M.simulate(Array(55).fill(2),2000).steps,0);
assert.equal(r.baseline.steps,356);assert(r.best.steps<=345);assert(M.compare(r.best,r.baseline)<0);
assert.deepEqual(M.lowerBound,{first:203,second:81});
assert.equal(r.proven,r.best.steps===r.lowerBound.first+r.lowerBound.second);
assert.equal(r.best.actions.filter(a=>a.kind==='strand').length,8);
assert.equal(r.best.voids,7);
for(const result of [r.baseline,r.best])for(const [k,v] of Object.entries(result.cost)){const total=result.actions.reduce((n,a)=>n+(a.cost[k]||0),0);assert(Math.abs(total-v)<1e-6);assert(v>0)}
assert(r.best.mass>=OGCosmicWebData.rules.M_goal);
console.log('PASS deterministic infinite-resource route replay, lower bound and phase transitions:',r.tested,'candidates');
