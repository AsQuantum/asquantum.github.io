const assert=require('node:assert/strict');const G=require('../scripts/models/genesis-bonuses.js');
for(const [a,r,b] of [[2.21e22,1.14e10,2.56e22],[6.87e22,1.93e10,7.92e22],[2.37e23,2.98e10,2.67e23]])assert.equal(G.nextProduction(Math.sqrt(a),r).toExponential(2),b.toExponential(2));
assert.equal(G.timeFlow(1001).toFixed(2),'31.64');assert.equal(G.timeFlow(100000).toFixed(2),'31.64');assert.equal(G.production(10),100);
console.log('PASS Genesis preview and candidate time cap');

for(let n=0;n<=20;n++)assert.equal(G.requirementLog(n),1000);
assert.ok(Math.abs(G.requirementLog(21)-1110)<1e-10);
const full=G.fullRequirement;
assert.ok(Math.abs(G.requirementLog(20,full)-464.5679410125405)<1e-9);
assert.equal(G.formatRequirement(G.requirementLog(52,full)),'2.61e13103');
assert.equal(G.formatRequirement(G.requirementLog(54,full)),'5.25e16144');
assert.equal(G.freezeRequiredRung(),60);assert.equal(G.freezeRequiredRung({constantLaw:true,heatLaw:true}),55);
assert.equal(G.heatMultiplier({originTree:true,zeroLaw:true,heatLaw:true}),12);
for(let n=0;n<55;n++)assert.equal(G.freezeReward(n,55,15.93),0);assert.equal(G.freezeReward(55,55,15.93),15);
console.log('PASS requirement factors and two recorded high-rung thresholds, freeze minimum');

assert.equal(G.heatMultiplier({}),1);
assert.ok(Math.abs(G.heatMultiplier(G.fullFreeze)-15.972)<1e-10);
assert.equal(G.heatMultiplier({Nh:true}),1.1);
const bubble=d=>(1+.1*d/8)*(1-.1*d/8);
assert.equal(G.heatMultiplier({...G.fullFreeze,bubble:bubble(4)}).toFixed(2),'15.93');
assert.equal(G.heatMultiplier({...G.fullFreeze,bubble:bubble(6)}).toFixed(2),'15.88');
const observed=G.heatMultiplier({...G.fullFreeze,bubble:bubble(4)});
assert.equal(G.freezeReward(62,55,observed),127);
assert.equal(G.freezeReward(63,55,observed),143);
assert.equal(G.freezeReward(69,55,observed),238);
assert.equal(G.freezeReward(70,55,observed),254);
assert.equal(G.freezeReward(70,55,G.heatMultiplier(G.fullFreeze)),255);
const preview=G.freezePreview({rung:57,requirementConfig:G.fullRequirement,freezeConfig:G.fullFreeze});
assert.equal(preview.minimum,55);assert.equal(preview.reward,47);
assert.equal(preview.resetRequirementLog,1000);
console.log('PASS complete heat preview and post-reset requirement');

assert.equal(G.productionFromOrigin(0),1);
assert.equal(G.timeFlowFromOrigin(0),1);
assert.equal(G.productionFromOrigin(9),100);
assert.equal(G.timeFlowFromOrigin(9).toFixed(2),'3.16');
assert.equal(G.timeFlowFromOrigin(1000).toFixed(2),'31.64');
assert.equal(G.timeFlowFromOrigin(1e10),G.timeFlowFromOrigin(1000));
assert.equal(G.retainOrigin(1000,false),0);
assert.equal(G.retainOrigin(1000,true),100);
assert.equal(G.retainOrigin(G.creditOrigin(100,200),true),30);
assert.equal(G.productionFromOrigin(5.05e7+81432354.06409946).toExponential(2),'1.74e+16');
for(const [pre,reward,post] of [[9.30e23,4.63e10,1.02e22]]){
 assert.equal(G.productionFromOrigin(G.retainOrigin(G.creditOrigin(Math.sqrt(pre)-1,reward),true)).toExponential(2),post.toExponential(2));
}
console.log('PASS cumulative Origin bonuses, first-law retention, historical and two-cycle evidence');

for(const [e,expected] of [[1e6,'1.00e1000000'],[9999999,'1.00e9999999'],[1e7,'1e1.00e7'],[1.2345e7,'1e1.23e7'],[1e8,'1e1.00e8'],[1.234e12,'1e1.23e12']])assert.equal(G.formatRequirement(e),expected);
assert.equal(OGWide.log(OGWide.from(1.2345e7)),1.2345e7);
assert.equal(OGWide.from(1e7),'1.00000000000000e10000000');
console.log('PASS display-only nested exponent notation and unchanged exact storage');

// OGEngine.EntropyAtFn: first freeze is flat 30, not normal per-rung gain.
assert.equal(G.freezeReward(59,60,15.972,{heatCount:0}),0);
assert.equal(G.freezeReward(60,60,15.972,{heatCount:0}),30);
assert.equal(G.freezeReward(90,60,15.972,{heatCount:0}),30);
assert.equal(G.freezeReward(90,60,15.972,{heatCount:0,firstMode:1}),30);
assert.equal(G.freezeReward(60,60,15.972,{heatCount:1}),15);
assert.equal(G.freezeReward(59.9,60,15.972),0);
assert.equal(G.freezeRequiredRung({constantLaw:true,heatLaw:true,fateNeed:4}),51);
assert.equal(G.freezeRequiredRung({constantLaw:true,heatLaw:true,fateNeed:4,primActive:true}),55);
assert.equal(G.freezePreview({rung:60,freezeConfig:{heatCount:0}}).reward,30);
console.log('PASS source-backed first-freeze, strict eligibility, fate reduction and preview');
