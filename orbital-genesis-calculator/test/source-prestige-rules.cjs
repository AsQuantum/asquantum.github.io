'use strict';
const a=require('node:assert/strict'),P=require('../scripts/source-model/prestige-rules.js');
const close=(x,y)=>a(Math.abs(x-y)<1e-10,x+' != '+y);
a.equal(P.novaKnee({completed:0,ceiling:66}),50);
a.equal(P.novaKnee({completed:1,ceiling:66}),66);
a.equal(P.collapseKnee(),18);
a.equal(P.collapseKnee({lifeCollapses:10,lifeBestCollapseLog:14,novaSoftLog:50}),25.2);
a.equal(P.collapseKnee({lifeCollapses:1000,lifeBestCollapseLog:308,novaSoftLog:306}),306);
close(P.ordinaryGainLog({peakLog:18,req:12,exponent:.12,knee:18,width:6}),Math.log10(5));
close(P.ordinaryGainLog({peakLog:30,req:12,exponent:.12,knee:18,width:6}),Math.log10(15));
close(P.singularityGainLog({peakLog:P.HORIZON_LOG}),Math.log10(3));
a.equal(P.genesisGainLog({peakLog:999}),P.ZERO);
close(P.genesisGainLog({peakLog:1000,rung:5}),Math.log10(3));
const c={canCollapse:true,canNova:false,lifeCollapses:5,age:9,gainLog:2,layerTotalLog:2,logEff:20,knee:25};
a.equal(P.collapseRecommended(c),false);a.equal(P.collapseRecommended({...c,age:10}),true);a.equal(P.collapseRecommended({...c,logEff:25}),true);a.equal(P.collapseRecommended({...c,canNova:true,age:300}),false);
const g={canSingularity:true,breached:true,lifeSingularities:8,lifeGeneses:49,age:2,gainLog:0,layerTotalLog:4};
a.equal(P.singularityRecommended(g),false);a.equal(P.singularityRecommended({...g,age:45}),true);a.equal(P.singularityRecommended({...g,lifeGeneses:50}),true);
a.equal(P.prestigeCondition({kind:'singularity',age:1,singularityCount:0,mode:1}),true);
a.equal(P.prestigeCondition({kind:'nova',novaCycleOpen:true,logEff:49,novaKneeLog:49,novaWaitCode:8,singularityAge:5}),true);
a.equal(P.prestigeCondition({kind:'nova',age:20,mode:1,gainLog:3,amountLog:2,logEff:49,novaKneeLog:50}),false);
a.equal(P.genesisWanted({canGenesis:true,age:2,minDelay:1,mode:3,primReserved:true}),false);
a.equal(P.genesisWanted({canGenesis:true,age:2,minDelay:1,mode:3}),true);
a.equal(P.selectReset({genesis:true,singularity:true,nova:true,collapse:true}),'genesis');
console.log('PASS actual four prestige rewards, dynamic soft caps, eligibility modes, first singularity, genesis and reset priority');

require("../scripts/models/orbital-rules.js");
const R=globalThis.OGOrbitalRules;const fresh={lifeCollapses:0,lifeBestCollapseLog:0,completed:0};
a.equal(R.dustKnee(306,fresh),18);
a.equal(R.dustReward(1e30,306,1,fresh),15);
a.equal(R.dustKnee(306,{lifeCollapses:10000,lifeBestCollapseLog:300,completed:8}),306);
console.log("PASS source rule used by runtime dustReward");

// OGEngine.PrestigeCondition: all collapse modes share the one-second gate and yield to any available Supernova.
const C={kind:"collapse",age:1,canNova:false,gate:true,logEff:17,knee:18,gainLog:0,amountLog:2,time:8,recommended:false};
for(const mode of [0,1,2,3]){a.equal(P.prestigeCondition({...C,mode,canNova:true,age:300,logEff:100,gainLog:20,recommended:true}),false);a.equal(P.prestigeCondition({...C,mode,age:.99,logEff:100,gainLog:20,recommended:true}),false);}
a.equal(P.prestigeCondition({...C,mode:0,recommended:true}),true);a.equal(P.prestigeCondition({...C,mode:3}),false);a.equal(P.prestigeCondition({...C,mode:3,logEff:18}),true);a.equal(P.prestigeCondition({...C,mode:3,age:300}),true);a.equal(P.prestigeCondition({...C,mode:1,gainLog:2}),true);a.equal(P.prestigeCondition({...C,mode:2,age:8}),true);
console.log("PASS all four source collapse mode conditions and shared Supernova priority");
