/* OGEngine DrawRelics (assembly 0xC17E0), AutoPickIndex, RelicScoreFn, Genesis delivery, relic charge. */
(function(){
'use strict';
const data={"balance":{"everyMin":60,"maxWaiting":6,"choices":3,"maxLevel":5,"weights":[60,30,10],"luck":0.5,"setPower":1.5},"rarity":[0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2,0,0,0,1,1,2]};
const b=data.balance;
function rarityWeights(luck=0){return b.weights.map((x,i)=>x*(1+b.luck)**(i*luck))}
function charge(current,seconds,rate=1,capacity=b.maxWaiting){return current>=capacity?current:Math.min(capacity,current+seconds*rate/(b.everyMin*60))}
function nextTime(current,rate=1){return rate<=0?Infinity:(Math.floor(current)+1-current)*b.everyMin*60/rate}
function drawRelics({levels=Array(48).fill(0),hidden=[],maxLevel=b.maxLevel,choices=b.choices,luck=0,random=Math.random}={}){
 const weights=rarityWeights(luck),pool=data.rarity.flatMap((r,i)=>!hidden[i]&&(levels[i]??0)<maxLevel?[i]:[]),out=[];
 for(let k=0;k<choices&&k<5&&pool.length;k++){
  let u=random()*pool.reduce((sum,id)=>sum+weights[data.rarity[id]],0),i=0;
  for(;i<pool.length-1;i++){u-=weights[data.rarity[pool[i]]];if(u<=0)break}
  out.push(pool.splice(i,1)[0]);
 }
 return out;
}
function score(id,levels){const level=levels[id]??0,set=Math.floor(id/6),owned=levels.slice(set*6,set*6+6).filter(x=>x>0).length;return (level===0?10:0)+2*owned+5*data.rarity[id]-level}
function autoPick(offer,levels,{smart=false,maxLevel=b.maxLevel,random=Math.random}={}){
 const ok=offer.filter(id=>id>=0&&id<48&&(levels[id]??0)<maxLevel);if(!ok.length)return null;
 if(!smart)return ok[Math.floor(random()*ok.length)];
 return ok.reduce((best,id)=>score(id,levels)>score(best,levels)?id:best);
}
const api=Object.freeze({data,rarityWeights,charge,nextTime,drawRelics,score,autoPick});
globalThis.OGSourceRelicOffers=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
