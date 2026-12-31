/* Next-universe draft selection. Acquisition and active universe state are separate. */
globalThis.OGInstallMultiverseSelection=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
const slots=4,maxLevel=4,constantLevel=3;
const empty=()=>Array(8).fill(0);
function valid(a){return Array.isArray(a)&&a.length===8&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=maxLevel)&&a.filter(x=>x>0).length<=slots}
function normalize(a){return valid(a)?a.slice():empty()}
function used(a){return a.filter(x=>x>0).length}
function canAdjust(a,i,delta){if(!valid(a)||!Number.isInteger(i)||i<0||i>=8||![-1,1].includes(delta))return false;const next=a[i]+delta;return next>=0&&next<=maxLevel&&!(a[i]===0&&delta===1&&used(a)>=slots)}
function adjust(a,i,delta){const b=normalize(a);if(canAdjust(b,i,delta))b[i]+=delta;return b}
function rewards(a,pairs=OGLateEraData.comboPairs){const b=normalize(a);return {constants:b.flatMap((v,i)=>v>=constantLevel?[i]:[]),combinations:pairs.flatMap((p,i)=>p.every(j=>b[j]>=constantLevel)?[i]:[])}}
// Actual gameplay factors, independent of the old estimated elapsed-time model.
const unlockGenesisCount=50;
function effects(a){const l=normalize(a);return {
 priceGrowthMultiplier:1+.05*l[0],energyExponent:.97**l[1],timeMultiplier:.85**l[2],
 initialMassLogMultiplier:1-.05*l[3],massEffectExponent:.95**l[4],
 powerReduction:2*l[5],massGrowthMultiplier:.85**l[6],genesisRequirementMultiplier:1+.05*l[7]
}}
// The main formula tree and independent analytic view share these rule expressions.
function effectTex(i,L){return ['1+0.05\\times '+L,'0.97^{'+L+'}','0.85^{'+L+'}','1-0.05\\times '+L,'0.95^{'+L+'}','-2\\times '+L,'0.85^{'+L+'}','1+0.05\\times '+L][i]}
// Original OGEngine DistLoopMul level table; estimate only, never simulation time.
const loopMul=[[1,1.12,1.18,1.24,1.31],[1,1.09,1.14,1.16,1.22],[1,1.24,1.37,1.56,1.88],[1,1.12,1.31,1.4,1.52],[1,1.05,1.09,1.16,1.18],[1,1.05,1.14,1.16,1.27],[1,1.2,1.37,1.58,1.84],[1,1.09,1.14,1.17,1.19]];
function gameLoopMultiplier(a){return normalize(a).reduce((m,lv,i)=>m*loopMul[i][lv],1)}
function levelSum(a){return normalize(a).reduce((sum,v)=>sum+v,0)}
// Full observed reward configuration: +94.5% Origin, +31.5% shards per level.
// Base shard +10% from in-game instructions; base Origin +30% is a candidate.
const rewardSources=Object.freeze({treeI:1.25,treeII:1.5,probeFive:1.12,law:1.5});
function rewardScale(enabled={}){return Object.entries(rewardSources).reduce((v,[k,m])=>v*(enabled[k]===false?1:m),1)}
const observedRewardScale=rewardScale();
function rewardMultipliers(a,scale=observedRewardScale){const n=levelSum(a);return {levels:n,origin:1+.3*scale*n,shards:1+.1*scale*n}}
function removalPreview(a,i,scale=observedRewardScale){
 const current=normalize(a),removed=current.slice();if(!Number.isInteger(i)||i<0||i>=8||!current[i])return null;
 removed[i]=0;return {levels:removed,before:rewardMultipliers(current,scale),after:rewardMultipliers(removed,scale)};
}
function shardAccrual(eligibleElapsedSeconds){return typeof eligibleElapsedSeconds==='number'?Math.max(0,eligibleElapsedSeconds)*15/3600:W.mul(W.max(0,eligibleElapsedSeconds),15/3600)}
function shardReward(eligibleElapsedSeconds,a,scale=observedRewardScale,rare=false){return W.mul(shardAccrual(eligibleElapsedSeconds),rewardMultipliers(a,scale).shards,rare?1.5:1)}
// Fractions are carried across completed universes; only the integer part
// is credited to the spendable balance. The epsilon handles tick-sum error.
function settleShards(carry,eligibleElapsedSeconds,a,scale=observedRewardScale,rare=false){
 const pending=W.add(W.max(0,carry||0),shardReward(eligibleElapsedSeconds,a,scale,rare));
 const gain=W.floor(W.add(pending,1e-9));
 return {pending,gain,carry:W.max(0,W.sub(pending,gain))};
}
// Candidate B: bank unweighted time and price it using the universe
// completed at settlement. Reset the time bank only on a positive payout.
function settleShardTime(bank,eligibleElapsedSeconds,a,scale=observedRewardScale){
 const pending=W.add(W.max(0,bank||0),W.max(0,eligibleElapsedSeconds));
 const gain=W.floor(W.add(shardReward(pending,a,scale),1e-10));
 return {pending,gain,carry:W.cmp(gain,0)>0?0:pending};
}
function unlocked(genesisCount){return W.cmp(genesisCount,unlockGenesisCount)>=0}
function nextUniverse(a,genesisCount){return unlocked(genesisCount)?normalize(a):empty()}
globalThis.OGMultiverseSelection=Object.freeze({slots,maxLevel,constantLevel,empty,valid,normalize,used,canAdjust,adjust,rewards,effects,effectTex,gameLoopMultiplier,levelSum,rewardSources,rewardScale,observedRewardScale,rewardMultipliers,removalPreview,shardAccrual,shardReward,settleShards,settleShardTime,unlockGenesisCount,unlocked,nextUniverse});
};
globalThis.OGInstallMultiverseSelection();
