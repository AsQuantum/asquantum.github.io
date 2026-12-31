/* Pure I-II upgrade effect rules: no UI, no mutable simulation state. */
globalThis.OGInstallOrbitalRules=function(){
'use strict';
if(typeof require==='function'){
 if(!globalThis.OGWide)require('./wide.js');
 if(!globalThis.OGSourcePrestige)require('../source-model/prestige-rules.js');
 if(!globalThis.OGOrbitProduction)require('./orbit-production.js');
 if(!globalThis.OG_ORBITAL_DATA)require('./orbital-data.js');
}
const W=OGWide,OP=OGOrbitProduction,{growth}=OG_ORBITAL_DATA;
const growthLogs=growth.map(x=>new W.Dec(x).log(10));
const linear=(level,coefficient)=>typeof level==='number'?1+coefficient*level:W.add(1,W.mul(coefficient,level));
function wellPerLevel({upgrade=0,star23=false,star26=false,bonus=0,anomaly=false}={}){
 return .06+.01*upgrade+.02*star23+.03*star26+bonus+(anomaly?.03:0);
}
function wellFactor({level=0,...context}={}){return linear(level,wellPerLevel(context))}
function starRevolution({star=false,constellation=false}={}){return (star?1.25:1)*(constellation?1.5:1)}
function conjunctionSpeed(star=false){return 1.25+.25*star}
function conjunctionEnergy({active=true,anomaly=false,multiplier=1,star1=false,star6=false,constellation=false}={}){
 const factors=active?[anomaly?2:1,multiplier,3+2*star1,star6?2:1,constellation?1.5:1]:[];
 return {value:factors.length?W.mul(...factors):1,factors};
}
function revolution({well=1,upgrade=false,star=false,constellation=false,element=1,active=false,conjunctionStar=false,overdrive=1,higher=1,extra=[],allOrbit=1,wide=false}={}){
 const u=upgrade?1.2:1,st=starRevolution({star,constellation}),c=active?conjunctionSpeed(conjunctionStar):1;
 const factors=[['well',well],['upgrade',u],['star',star?1.25:1],['constellation',constellation?1.5:1],['element',element],['conjunction',c],['overdrive',overdrive],...extra];
 // Physical speed is independent of production. Retain the historical
 // numeric multiplication grouping for the combined production term.
 const values=[well,u,st,element,c,overdrive,higher,allOrbit];
 wide=wide||values.some(x=>typeof x!=='number');
 let value=wide?0:well*u*st*element*c*overdrive*higher;
 let combined=wide?0:well*u*st*element*allOrbit*c*overdrive*higher;
 if(wide||!Number.isFinite(value)||!Number.isFinite(combined)){
  wide=true;value=W.mul(well,u,st,element,c,overdrive,higher);combined=W.mul(value,allOrbit);
 }
 return {value,combined,factors,wide};
}
function purchaseEnergy(count,enabled=true){return enabled?linear(count,.02):1}
function wellEnergy(level,enabled=true){return enabled?(typeof level==='number'?1+level/10:linear(level,.1)):1}
function earnedDustEnergy(earned,enabled=true,wide=false){
 if(wide||W.layered(earned))return W.pow(W.add(1,W.max(0,W.logValue(W.add(1,earned)))),enabled?2:0);
 return (1+W.log(W.add(1,earned)))**(enabled?2:0);
}
function dustEnergy(dust,star=false,bonus=0){return W.pow(W.add(1,dust),.5+.1*star+bonus)}
function windEnergy(majorResetGameSeconds,enabled=true){return enabled?Math.min(10,1+Math.max(0,majorResetGameSeconds)/60):1}
function logEnergy(energy,enabled=true,wide=false){return enabled?(wide||W.layered(energy)?W.add(1,W.max(0,W.logValue(W.max(energy,1)))):1+Math.max(0,W.log(W.max(energy,1)))):1}
function energyProduction({upgrades=[],buys=0,well=0,earned=0,dust=0,dustExponentBonus=0,star15=false,star19=false,star20=false,star25=false,external=1,anomaly=1,conjunction={},wide=false}={}){
 const fixed=upgrades[0]?2:1,purchase=purchaseEnergy(buys,!!upgrades[1]),star=star15?5:1,earnedFactor=earnedDustEnergy(earned,star19,wide),dustFactor=dustEnergy(dust,star20,dustExponentBonus),wellFactor=wellEnergy(well,star25),con=conjunctionEnergy(conjunction);
 let value=W.mul(fixed,purchase,star,earnedFactor,dustFactor,wellFactor);
 value=W.mul(value,external,anomaly);
 if(con.factors.length)value=W.mul(value,...con.factors);
 return {value,fixed,purchase,star,earnedFactor,dustFactor,wellFactor,conjunction:con.value};
}
// History is explicit: synthetic late-game presets without original history use their saturated knee.
const dustKnee=(ceiling,history)=>history?OGSourcePrestige.collapseKnee({...history,novaSoftLog:OGSourcePrestige.novaKnee({completed:history.completed??0,ceiling})}):Math.min(306,ceiling);
const dustReward=(peak,ceiling=306,multiplier=1,history=null)=>{if(W.cmp(peak,1e12)<0)return 0;const h=OGSourcePrestige.effectiveLog(W.log(peak)),c=dustKnee(ceiling,history);return W.floor(W.mul(multiplier,W.fromLogValue(.12*(Math.min(h,c)-12)),1+Math.max(0,h-c)/6))};
const Rules=Object.freeze({
 dustReward,dustKnee,
 allOrbitProduction:({achievement=1,...stars}={})=>OP.evaluate({achievement,stars}).early,
 tierBase:({upgrade=0,star=false,bonus=0,anomaly=false,challenge=false}={})=>1+(1+.1*upgrade+.1*star+bonus+(anomaly?.1:0))*(challenge?.5:1),
 tierCount:W.tierCount,
 tierMultiplier:(tier,n)=>W.integerPow(tier,W.tierCount(n)),
 priceGrowth:(i,power=1)=>growth[i]**power,
 priceGrowthLog:(i,power=1)=>growthLogs[i].times(power),
 wellPerLevel,wellFactor,wellFromCoefficient:linear,
 starRevolution,conjunctionSpeed,conjunctionEnergy,revolution,purchaseEnergy,wellEnergy,earnedDustEnergy,dustEnergy,windEnergy,logEnergy,energyProduction,
 countAdd:W.intAdd
});
globalThis.OGOrbitalRules=Rules;
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;
};
globalThis.OGInstallOrbitalRules();
