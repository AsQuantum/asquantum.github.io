/* OGEngine Crown growth and shared JetCloseGain; data from og_data.heat.crown. */
(function(){
'use strict';
const data=Object.freeze({"stars":[{"m0":0.01,"m1":0.08,"price":700},{"m0":0.08,"m1":1,"price":750},{"m0":1,"m1":20,"price":800}],"tauH":1.5,"base":0.4,"jetMinS":700,"jetMaxS":5400,"jetDurS":300,"jetBonus":0.1,"jetAuto":0.05,"reserve":1287,"stageFrac":[0.3333,0.6667],"jetSlotS":1800,"jetShared":true,"works":{"on":true,"disk":{"mul":1.03,"per":5,"from":0,"at":[0,0.06,0.15,0.3,0.55],"price":[250,312,390,488,610,762,953,1192,1490,1862,2328,2910,3637,4547,5684]},"way":{"add":0.04,"per":3,"from":1,"at":[0,0.2,0.5],"price":[900,1350,2025,3037,4556,6834]}}});
function jetWindow(now=Date.now()){
 const slotMs=data.jetSlotS*1000,duration=data.jetDurS*1000;
 const start=Math.floor(now/slotMs)*slotMs,end=start+duration;
 return {active:now>=start&&now<end,start,end,next:start+slotMs};
}
function growthMultiplier(diskLevel){return data.works.disk.mul**Math.max(0,Math.floor(diskLevel));}
function jetFraction(manual,channelLevel){return manual?data.jetBonus+data.works.way.add*Math.max(0,Math.floor(channelLevel)):data.jetAuto;}
function jetGain({mass,target,elapsed,diskLevel=0,channelLevel=0,manual=true}){
 if(!(mass>0)||!(target>=mass)||!Number.isFinite(elapsed))return 0;
 const gain=Math.min(Math.max(0,Math.log(target/mass)),jetFraction(manual,channelLevel)*growthMultiplier(diskLevel)*Math.max(0,elapsed)/(data.tauH*3600));
 return Math.max(0,Math.min(target-mass,mass*Math.expm1(gain)));
}
function workLevel(kind,level){
 const work=data.works[kind];if(!work||!Number.isInteger(level)||level<1||level>work.price.length)return null;
 const star=Math.min(2,work.from+Math.floor((level-1)/work.per)),fraction=work.at[(level-1)%work.per],m=data.stars[star];
 return {level,star:star+1,mass:fraction>0?m.m0*(m.m1/m.m0)**fraction:0,cost:work.price[level-1]};
}
// OGEngine crownEtaLimitS / crownEtaS: constant current growth rate,
 // not a prediction incorporating future jet observations or upgrades.
function ignitionSeconds({mass,target,diskLevel=0,feed=true}){
 if(!(mass>0)||!(target>=mass))return null;
 return Math.log(target/mass)*data.tauH*3600/growthMultiplier(diskLevel)/(feed?1:data.base);
}
const api=Object.freeze({data,jetWindow,growthMultiplier,jetFraction,jetGain,workLevel,ignitionSeconds});
globalThis.OGSourceCrown=api;
if(typeof module!=='undefined')module.exports=api;
})();
