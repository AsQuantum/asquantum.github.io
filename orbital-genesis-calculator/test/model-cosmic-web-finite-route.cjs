const assert=require('node:assert/strict');
const scenario=require('../scripts/source-model/cosmic-web-finite-scenario.js');
const M=require('../scripts/source-model/cosmic-web-route.js');
require('../scripts/source-model/cosmic-web-immediate-route-result.js');
const data=OGWebImmediateRouteResult,r=M.simulate(data.plan,2000,true,scenario);
assert.deepEqual(r,data.best);
assert(data.plan.every(k=>k===0||k===2));assert.equal(scenario.purchasePolicy,'immediate-or-skip');assert.throws(()=>M.simulate(data.plan.map((k,i)=>i===0?1:k),2000,false,scenario),RangeError);
assert(data.attempted>=data.tested);
assert(r.complete&&r.steps>=M.lowerBound.first+M.lowerBound.second);
assert.equal(scenario.trueVacuum.interval,90);
assert.equal(scenario.trueVacuum.firstCrystal,30);assert.equal(scenario.trueVacuum.firstAsh,40);assert.equal(scenario.trueVacuum.firstVacuum,90);
const elapsed=r.steps*60;
for(const [k,first] of [['crystal',30],['ash',40],['vacuum',90]]){
 const expected=Math.max(0,1+Math.floor((elapsed-first)/90))*scenario.trueVacuum[k];
 assert(Math.abs(r.income[k]-expected)<1e-5);
 const earned=r.income[k]+(k==='vacuum'?r.income.web:0);
 assert(Math.abs(scenario.initial[k]+earned-r.cost[k]-r.remaining[k])<1e-5);
 assert(r.remaining[k]>=0);
}
assert(r.actions.every((a,i)=>i===0||a.seconds>=r.actions[i-1].seconds));
assert.equal(M.simulate(data.plan,r.steps-1,false,scenario).complete,false);
assert(M.simulate(data.plan,r.steps,true,scenario).complete);
console.log('PASS finite route replay, exact harvest timing and resource ledger',r.steps+'min',data.tested+' candidates');

const auto=M.simulateAuto(scenario,2000,true);
assert(auto.complete);assert.equal(auto.steps,384);
assert.equal(auto.actions.find(a=>a.kind==='thread').id,'local|virgo');
assert(auto.actions.every(a=>a.seconds%60===0));
assert.notEqual(auto.steps,M.simulate(null,2000,false,scenario).steps);
for(const k of ['vacuum','crystal','ash'])assert(Math.abs(scenario.initial[k]+auto.income[k]+(k==='vacuum'?auto.income.web:0)-auto.cost[k]-auto.remaining[k])<1e-5);
console.log('PASS source automatic thread scoring and auto-ash baseline',auto.steps+'min');
