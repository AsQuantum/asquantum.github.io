/* XI starting condition: expected X completion with all 15 combinations; continued single True Vacuum. */
(function(root){
'use strict';
if(typeof require==='function'){
 if(!root.OGFalseVacuumData)require('../features/false-vacuum-data.js');
 if(!root.OGFalseVacuumEstimateResult)require('./false-vacuum-estimate-result.js');
}
const D=root.OGFalseVacuumData,estimate=root.OGFalseVacuumEstimateResult.rows.find(x=>x.policy==='earlyAll');
const interval=90,wallSeconds=D.base.layerSeconds*8;
const launchDelay=estimate.charges>0?0:Math.max(0,interval-estimate.ripeningProgress);
const scenario=Object.freeze({
 policy:estimate.policy,
 purchasePolicy:'immediate-or-skip',
 initial:Object.freeze({vacuum:estimate.vacuum,crystal:estimate.crystals,ash:estimate.ash}),
 xSeconds:estimate.seconds,
 trueVacuum:Object.freeze({
  interval,firstCrystal:launchDelay+2*D.base.layerSeconds,firstAsh:launchDelay+3*D.base.layerSeconds,firstVacuum:launchDelay+wallSeconds,
  vacuum:D.fullDecayNewest({valley:5,wallLevel:3,rungGap:25,pairs:15}),
  crystal:D.crystalRewardAtLog10(330),ash:D.ashReward(30)
 }),
 // No simulation of latent heat generation in XI; treat it as sufficient, track spending.
 latentUnlimited:true
});
root.OGWebFiniteScenario=scenario;
if(typeof module!=='undefined'&&module.exports)module.exports=scenario;
})(globalThis);
