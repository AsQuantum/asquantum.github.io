/* OGEngine EngraveByShards, CurEngravesFn, PolishMaxFn (assembly 0x33C50-0x33D88), PolishCostAt, PolishLatentCostAt. */
(function(){
'use strict';
const data={"unlockGeneses":50,"constLevel":3,"comboLevel":3,"engraveMin":600,"engraveConst":60,"engraveCombo":100,"polish":{"costs":[45,80,120],"stage":[2,3,3],"heat":[0,1,10],"treeAll":[0,1,1],"req":0.997,"steps":3,"latentPer":50,"latentLaws":12},"treeAll":[32,33,34,36,37,38],"pairs":[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]]};
const p=data.polish;
function engravingCost(kind){return kind==='CONST'?data.engraveConst:kind==='COMBO'?data.engraveCombo:null}
function engravingEligible(kind,i,levels,elapsed,{normal=true}={}){
 if(!normal||elapsed<data.engraveMin||i<0||i>=8)return false;
 return kind==='CONST'?levels[i]>=data.constLevel:kind==='COMBO'?data.pairs[i].every(j=>levels[j]>=data.comboLevel):false;
}
function polishMaximum({multiverse=false,owned=0,stage=2,countedFreezes=0,treeDone=false}={}){
 if(!multiverse||owned<16)return 0;
 let n=0;
 for(let i=0;i<p.costs.length;i++){
  if(stage<p.stage[i]||countedFreezes<p.heat[i]||(p.treeAll[i]&&!treeDone))break;
  n++;
 }
 return n;
}
function polishShardCost(level,steps=0,max=3){if(level<0||level>=max||level>=p.costs.length)return null;return level===0?Math.max(0,Math.ceil(p.costs[0]*(p.steps-Math.min(p.steps-1,Math.max(0,steps)))/p.steps-1e-9)):p.costs[level]}
function polishLatentCost(level,{mainLaws=0,max=3}={}){const cost=polishShardCost(level,0,max);return mainLaws>=p.latentLaws&&level>=1&&cost!=null?Math.ceil(cost*p.latentPer-1e-9):null}
const api=Object.freeze({data,engravingCost,engravingEligible,polishMaximum,polishShardCost,polishLatentCost});
globalThis.OGSourceEngraving=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
