/* Origin repeatables: next cost inferred from three rounded observations per upgrade. */
globalThis.OGInstallOriginRepeat=function(){
'use strict';
const items=Object.freeze([Object.freeze({base:100,growth:1.8,bonus:100}),Object.freeze({base:300,growth:2.5,bonus:1.2})]);
function nextCost(i,level){const a=items[i];return a.base*a.growth**level}
function logCost(i,level){const a=items[i];return Math.log10(a.base)+level*Math.log10(a.growth)}
function logBonus(i,level){return level*Math.log10(items[i].bonus)}
function totalCost(i,level){const a=items[i];return a.base*Math.expm1(level*Math.log(a.growth))/(a.growth-1)}
function bonus(i,level){return items[i].bonus**level}
// User-observed priority. Pure candidate purchase pass; not yet a scheduler.
function buyCheapest(balance,levels=[0,0],limit=Infinity){
 if(!Number.isFinite(balance)||balance<0||!Array.isArray(levels)||levels.length!==2||levels.some(l=>!Number.isSafeInteger(l)||l<0)||!(limit>=0))throw new RangeError('Invalid Origin repeat state');
 const next=levels.slice(),purchases=[];
 while(purchases.length<limit){
  const prices=next.map((l,i)=>nextCost(i,l)),i=prices[0]<=prices[1]?0:1,cost=prices[i];
  if(!Number.isFinite(cost)||cost>balance)break;
  balance-=cost;next[i]++;purchases.push({i,cost});
 }
 return {balance,levels:next,purchases};
}
globalThis.OGOriginRepeat=Object.freeze({items,nextCost,logCost,logBonus,totalCost,bonus,buyCheapest});
if(typeof module!=='undefined')module.exports=OGOriginRepeat;
};
globalThis.OGInstallOriginRepeat();
