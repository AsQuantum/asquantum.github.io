/* Genesis bonuses use cumulative credited Origin, independent of the spendable balance. */
globalThis.OGInstallGenesisBonuses=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGOrbitProduction&&typeof require==='function')require('./orbit-production.js');
const W=OGWide,OP=OGOrbitProduction;
const timeCapBase=1001;
function production(base){return W.pow(base,2)}
function timeFlow(base){return Math.sqrt(W.cmp(base,timeCapBase)>=0?timeCapBase:Number(base))}
function nextBase(base,reward){return W.add(base,reward)}
function nextProduction(base,reward){return production(nextBase(base,reward))}
// The base API remains available for historical preview callers.
function productionFromOrigin(totalOrigin){return OP.origin(totalOrigin)}
function timeFlowFromOrigin(totalOrigin){return timeFlow(W.add(1,totalOrigin))}
function creditOrigin(totalOrigin,reward){return W.add(totalOrigin,reward)}
function retainOrigin(totalOrigin,firstLaw=false){return firstLaw?W.mul(.1,totalOrigin):0}

// Shared root formula: the permanent sources, cumulative Origin and
// repeatable all-orbit upgrade are independent multiplicative factors.
function allOrbitProduction(permanentLog,totalOrigin,repeatLevel){return OP.late({permanentLog,totalOrigin,repeatLevel})}
function originRepeatProduction(level){return OP.repeat(level)}
function originReward({base,rung,blackHoleMultiplier=1,repeatMultiplier=1,distortionMultiplier=1}){
 const depth=typeof rung==='number'?1+.4*rung:W.add(1,W.mul(.4,rung));
 return W.floor(W.mul(base,depth,blackHoleMultiplier,repeatMultiplier,distortionMultiplier));
}
// Requirement reductions multiply log10(E), not E. The fully enabled preview
// is independent of the not-yet-implemented continuous Genesis state.
const fullRequirement=Object.freeze({constants:8,pairCuts:3,relicLevel:12,polished:16,timeArrow:true,distortionLevel:0,natureMultiplier:1});
function requirementMultiplier({constants=0,pairCuts=0,relicLevel=0,polished=0,timeArrow=false,distortionLevel=0,natureMultiplier=1}={}){return .98**constants*.97**pairCuts*.98**relicLevel*.997**polished*(timeArrow?.8:1)*(1+.05*distortionLevel)*natureMultiplier}
const requirementGrowth=1.11;
const massRetentionSources=Object.freeze([
 Object.freeze({era:'V',group:'origin-tree:INHERIT:3',hundredths:75}),
 Object.freeze({era:'V',group:'origin-tree:ACCEL:7',hundredths:5}),
 Object.freeze({era:'VI',group:'combo:0',hundredths:2}),
 Object.freeze({era:'VI',group:'combo:2',hundredths:2})
]);
function massRetention(){return massRetentionSources.reduce((a,x)=>a+x.hundredths,0)/100}
function requirementLog(rung=0,config={}){return W.mul(1000*requirementMultiplier(config),W.pow(requirementGrowth,W.max(0,W.sub(rung,20))))}
function formatRequirement(exponent){if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');return typeof exponent==='number'?OGWide.formatLog(exponent,2):OGWide.formatSimulationValue(OGWide.fromLogValue(exponent))}
// OGEngine.HeatNeedFn / HeatNeedRungFn, current og_data.json heat defaults.
function freezeNeed({constantLaw=false,heatLaw=false,heatCount=0,baseNeed=60,perHd=0,extraReduction=0,fateNeed=0,primActive=false}={}){
 return Math.max(1,baseNeed+perHd*heatCount-(constantLaw?2:0)-(heatLaw?3:0)-extraReduction-(primActive?0:fateNeed));
}
function freezeRequiredRung(config={}){return Math.ceil(freezeNeed(config)-1e-9)}
// The base reward is one latent heat per eligible rung. Each unlocked effect
// is independent. Later bubble effects are optional inputs, not fixed bonuses.
const fullFreeze=Object.freeze({constantLaw:true,heatLaw:true,originTree:true,zeroLaw:true,Nh:true,Mc:true,Ts:true,bubble:1});
function heatFactors({originTree=false,zeroLaw=false,heatLaw=false,Nh=false,Mc=false,Ts=false,bubble=1,other=1}={}){
 return [['base',1],['originTree',originTree?2:1],['zeroLaw',zeroLaw?2:1],['heatLaw',heatLaw?3:1],['Nh',Nh?1.1:1],['Mc',Mc?1.1:1],['Ts',Ts?1.1:1],['bubble',bubble],['other',other]];
}
function heatMultiplier(config={}){return heatFactors(config).reduce((a,[,v])=>W.mul(a,v),1)}
function freezePreview({rung=0,requirementConfig={},requirementLog:current,freezeConfig={},requiredRung,heatPerRung,resetRequirementLog=1000}={}){
 const need=requiredRung??freezeNeed(freezeConfig),minimum=Math.ceil(need-1e-9),perRung=heatPerRung??heatMultiplier(freezeConfig);
 return {rung,minimum,perRung,reward:freezeReward(rung,need,perRung,freezeConfig),requirementLog:current??requirementLog(rung,requirementConfig),resetRequirementLog};
}
// EntropyAtFn. The full-unlock forecast is post-first-freeze by design;
 // callers may pass real lifetime heatCount=0 for the first-settlement rule.
function freezeReward(rung,minimum,multiplier,{heatCount,firstMode=2,firstFlat=30,firstCap=30,gainPerHd=0}={}){
 if(W.cmp(rung,minimum)<0)return 0;
 let reward=W.floor(W.add(W.mul(W.sub(W.add(rung,1),minimum),multiplier,1+gainPerHd*(heatCount??0)),1e-9));
 if(heatCount===0){
  if(firstMode===2)reward=firstFlat;
  else if(firstMode===1)reward=W.cmp(reward,firstCap)>0?firstCap:reward;
 }
 return W.max(0,reward);
}
globalThis.OGGenesisBonuses=Object.freeze({timeCapBase,production,timeFlow,nextBase,nextProduction,productionFromOrigin,timeFlowFromOrigin,allOrbitProduction,originRepeatProduction,originReward,creditOrigin,retainOrigin,fullRequirement,requirementGrowth,massRetentionSources,massRetention,requirementMultiplier,requirementLog,formatRequirement,freezeNeed,freezeRequiredRung,fullFreeze,heatFactors,heatMultiplier,freezeReward,freezePreview});
if(typeof module!=='undefined')module.exports=OGGenesisBonuses;
};
globalThis.OGInstallGenesisBonuses();
