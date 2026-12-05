/* IV observed research catalog; unknown gates/prices remain null. */
(function(){
'use strict';
const names=[1,2].map(i=>Array.from({length:12},(_,j)=>'BH_R'+i+'_'+j));
const costs=[[1,1,2,2,4,5,6,8,20,150,1500,15000],[60,150,600,900,3000,3000,6000,6000,20000,40000,70000,120000]];
const gates=[[0,0,1,1,2,2,3,3,12,6,40,90],[0,5,22,26,45,45,55,55,60,75,80,85]];
const trials=[155,175,470,575,835].map((goal,i)=>({name:'BH_TRIAL_'+i,rule:'BH_TRIAL_'+i+'_RULE',reward:'BH_TRIAL_'+i+'_REWARD',goal,recommendationMass:[null,null,26,38,70][i],recommendationEnergy:Math.ceil(goal*115/100),recommendationEnergyVerified:i>=3}));

globalThis.OGBlackHoleData=Object.freeze({names,costs,gates,trials});
})();
