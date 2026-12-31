/* Source-defined Origin repeatable costs and RepeatPlanFn. */
globalThis.OGInstallOriginRepeat=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
const W=OGWide;
const items=Object.freeze([Object.freeze({base:100,growth:1.8,bonus:100}),Object.freeze({base:300,growth:2.5,bonus:1.2})]);
function nextCost(i,level){const a=items[i];if(typeof level==='number'&&level<700){let raw=a.base;for(let j=0;j<level;j++)raw*=a.growth;if(Number.isFinite(raw))return Math.floor(raw+1e-9);}return W.floor(W.mul(a.base,W.integerPow(a.growth,level)))}
function logCost(i,level){const a=items[i];return W.log(nextCost(i,level))}
function logBonus(i,level){return W.log(bonus(i,level))}
function totalCost(i,level){const a=items[i];if(typeof level==='number'&&level<700){let raw=a.base,total=0;for(let j=0;j<level;j++){total+=Math.floor(raw+1e-9);raw*=a.growth;}if(Number.isFinite(total))return total;}return W.mul(a.base/(a.growth-1),W.sub(W.integerPow(a.growth,level),1))}
function bonus(i,level){return W.integerPow(items[i].bonus,level)}
// RepeatPlanFn reserves the next non-repeatable upgrade if any. The full
// simulator preset has those upgrades unlocked, so its reserve is zero.
function buyCheapest(balance,levels=[0,0],limit=64,reserve=0){
 const next=levels.slice(),purchases=[];
 if(W.cmp(balance,reserve)<0)return {balance,levels:next,purchases};
 let remaining=W.sub(balance,reserve),costTotal=0;
 while(purchases.length<Math.min(64,limit)){
  const prices=next.map((l,i)=>nextCost(i,l)),i=W.cmp(prices[0],prices[1])<=0?0:1,cost=prices[i];
  if(W.cmp(cost,remaining)<0||W.cmp(cost,remaining)===0){remaining=W.sub(remaining,cost);costTotal=W.add(costTotal,cost);next[i]=W.intAdd(next[i],1);purchases.push({i,cost});}else break;
 }
 return {balance:W.sub(balance,costTotal),levels:next,purchases};
}
function buyOne(balance,levels,i){
 if(!Number.isInteger(i)||i<0||i>=items.length)throw new RangeError('Invalid Origin repeat item');
 const next=levels.slice(),cost=nextCost(i,next[i]);
 if(W.cmp(balance,cost)<0)return {balance,levels:next,purchases:[]};
 next[i]=W.intAdd(next[i],1);
 return {balance:W.sub(balance,cost),levels:next,purchases:[{i,cost}]};
}
globalThis.OGOriginRepeat=Object.freeze({items,nextCost,logCost,logBonus,totalCost,bonus,buyCheapest,buyOne});
if(typeof module!=='undefined')module.exports=OGOriginRepeat;
};
globalThis.OGInstallOriginRepeat();
