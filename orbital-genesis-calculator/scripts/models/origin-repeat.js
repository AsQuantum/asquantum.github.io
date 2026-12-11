/* Origin repeatables: next cost inferred from three rounded observations per upgrade. */
globalThis.OGInstallOriginRepeat=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
const W=OGWide;
const items=Object.freeze([Object.freeze({base:100,growth:1.8,bonus:100}),Object.freeze({base:300,growth:2.5,bonus:1.2})]);
function nextCost(i,level){const a=items[i];return W.mul(a.base,W.integerPow(a.growth,level))}
function logCost(i,level){const a=items[i];return W.log(nextCost(i,level))}
function logBonus(i,level){return W.log(bonus(i,level))}
function totalCost(i,level){const a=items[i];return typeof level==='number'&&level<700?a.base*Math.expm1(level*Math.log(a.growth))/(a.growth-1):W.mul(a.base/(a.growth-1),W.sub(W.integerPow(a.growth,level),1))}
function bonus(i,level){return W.integerPow(items[i].bonus,level)}
// User-observed priority. Pure candidate purchase pass; not yet a scheduler.
function buyCheapest(balance,levels=[0,0],limit=Infinity){
 if(!(W.log(balance)>-Infinity||W.cmp(balance,0)===0)||W.cmp(balance,0)<0||!Array.isArray(levels)||levels.length!==2||levels.some(l=>typeof l==='string'?!(W.finite(l)&&W.cmp(l,0)>=0):!Number.isSafeInteger(l)||l<0)||!(limit>=0))throw new RangeError('Invalid Origin repeat state');
 const next=levels.slice(),purchases=[];
 if(OGPurchaseMath.first(next[0])||OGPurchaseMath.first(next[1]))for(const i of [0,1].filter(i=>OGPurchaseMath.first(next[i]))){
  if(purchases.length>=limit)break;
  const cost=nextCost(i,next[i]);if(W.cmp(cost,balance)>0)break;
  balance=W.sub(balance,cost);next[i]=W.intAdd(next[i],1);purchases.push({i,cost});
 }
 if(limit===Infinity&&(W.log(balance)>1000||levels.some(l=>typeof l==='string'))){
  const streams=items.map((a,i)=>({value:nextCost(i,next[i]),node:{factor:a.growth},ratioLog:new W.Dec(a.growth).log(10),rank:i,paid:true}));
  const b=OGPurchaseMath.precise(balance,streams);
  if(b){for(let i=0;i<2;i++)if(b.counts[i]){next[i]=W.intAdd(next[i],b.counts[i]);purchases.push({i,count:b.counts[i]})}
   return {balance:b.energy,levels:next,purchases,batched:true}}
 }

 while(purchases.length<limit){
  const prices=next.map((l,i)=>nextCost(i,l)),i=W.cmp(prices[0],prices[1])<=0?0:1,cost=prices[i];
  if(W.cmp(cost,balance)>0)break;
  balance=W.sub(balance,cost);next[i]=W.intAdd(next[i],1);purchases.push({i,cost});
 }
 return {balance,levels:next,purchases};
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
