/* Root all-orbit production rule. Pure functions, shared by simulation and
 * analytical tools. Permanent late-era sources are supplied by game data.
 * No DOM, save state or implicit achievement selection in the engine. */
globalThis.OGInstallOrbitProduction=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
const permanentKeys=Object.freeze(['tree','relic','set','probe','G','catalog','objects','law']);
const sumLogs=values=>values.reduce((a,b)=>a+b,0);
const product=values=>W.mul(...values);
const achievementKinds=Object.freeze(['allOrbit','alignment','click','dust','novaCore','revolution']);
const achievementField=k=>k==='allOrbit'?'multiplier':k;
function achievements(input={}){
 const count=input.count??0,multiplier=input.multiplier??1;
 if(!Number.isSafeInteger(count)||count<0||!W.finite(multiplier)||W.cmp(multiplier,1)<0)throw new RangeError('Invalid achievement snapshot');
 const out={count,multiplier};
 for(const kind of achievementKinds.slice(1)){
  const v=input[kind]??1;
  if(!W.finite(v)||W.cmp(v,1)<0)throw new RangeError('Invalid achievement multiplier: '+kind);
  if(W.cmp(v,1)!==0)out[kind]=v;
 }
 return Object.freeze(out);
}
function achievementFactor(snapshot,kind){
 if(!achievementKinds.includes(kind))throw new RangeError('Unknown achievement effect: '+kind);
 return snapshot?.[achievementField(kind)]??1;
}
// Stable source IDs identify effects, not calls. Compose once from the
// selected configuration, rather than mutate global multipliers.
function multiplySources(sources){
 const seen=new Set(),values=[];
 for(const [id,value] of sources){
  if(typeof id!=='string'||!id||seen.has(id))throw new RangeError('Duplicate or invalid multiplier source: '+id);
  if(!W.finite(value)||W.cmp(value,0)<=0)throw new RangeError('Invalid multiplier source: '+id);
  seen.add(id);values.push(value);
 }
 return values.length?product(values):1;
}
function fromAchievementSources({count=0,sources=[]}={}){
 const groups=Object.fromEntries(achievementKinds.map(k=>[k,[]])),seen=new Set();
 // Two-item legacy rows mean allOrbit; three-item rows mirror DB kinds.
 for(const row of sources){
  const [id,kind,value]=row.length===2?[row[0],'allOrbit',row[1]]:row;
  if(typeof id!=='string'||!id||seen.has(id)||!achievementKinds.includes(kind))throw new RangeError('Duplicate or invalid achievement source: '+id);
  seen.add(id);groups[kind].push([id,value]);
 }
 return achievements({count,...Object.fromEntries(achievementKinds.map(k=>[achievementField(k),multiplySources(groups[k])]))});
}
function normalizeAchievement(input={}){
 if(input.sources!==undefined){
  if(achievementKinds.some(k=>input[achievementField(k)]!==undefined))throw new TypeError('Use either achievement sources or precomputed multipliers');
  return fromAchievementSources(input);
 }
 return achievements(input);
}
function fromOptions(o={}){
 return normalizeAchievement(o.achievementEffects??{count:o.achievements??0,multiplier:o.achievementMultiplier??1});
}
// Resolve lower-layer modifier inputs once, without mutating the caller's
// config or reapplying its achievement snapshot on a reset.
function lowerModifiers(options={},snapshot=fromOptions(options)){
 const af=k=>achievementFactor(snapshot,k),speed=af('revolution'),extra=options.extraSpeedFactors??[];
 return {conjunctionMultiplier:W.mul(options.conjunctionMultiplier??1,af('alignment')),clickMultiplier:W.mul(options.clickMultiplier??1,af('click')),dustMultiplier:W.mul(options.dustMultiplier??1,af('dust')),extraSpeedFactors:speed===1?extra:[...extra,['achievement',speed]]};
}
function novaMultiplier(snapshot,...sources){return W.mul(...sources,achievementFactor(snapshot,'novaCore'))}
function starFactors({firstStar=false,starScale=false,starCount=0,constellation=false}={}){
 return [firstStar?1.5:1,starScale?1+starCount/25:1,constellation?1.5:1];
}
function starContext(nodes=[]){
 const set=new Set(nodes);return {firstStar:set.has(0),starScale:set.has(21),starCount:set.size,constellation:[15,16,17,18,19,20,21].every(i=>set.has(i))};
}
function origin(total=0){return W.pow(W.add(1,total),2)}
function originLog(total=0){return typeof total==='number'?2*Math.log10(1+total):W.log(origin(total))}
function repeatLog(level=0){return typeof level==='number'?2*level:W.log(repeat(level))}
function repeat(level=0){return W.integerPow(100,level)}
function late({permanentLog=0,totalOrigin=0,repeatLevel=0}={}){
 // Preserve the historical grouping for ordinary snapshots. The wide
 // path never projects a layered resource or a repeat level to Number.
 if(typeof totalOrigin==='number'&&typeof repeatLevel==='number'&&Number.isSafeInteger(repeatLevel))
  return W.from(permanentLog+originLog(totalOrigin)+repeatLog(repeatLevel));
 if(W.layered(totalOrigin)||typeof repeatLevel==='string'&&!/^\d+$/.test(repeatLevel))
  return W.mul(W.from(permanentLog),origin(totalOrigin),repeat(repeatLevel));
 return W.fromExact(new W.Dec(permanentLog).plus(W.exactLog(W.add(1,totalOrigin)).times(2)).plus(new W.Dec(repeatLevel).times(2)));
}
function evaluate({stars={},nodes,achievement=1,achievementEffects,lateContext,lateMultiplier=1}={}){
 const a=achievementEffects?normalizeAchievement(achievementEffects).multiplier:achievement, sf=starFactors(nodes===undefined?stars:starContext(nodes));
 const sources=[["achievement",a],["star:0",sf[0]],["star:21",sf[1]],["constellation:2",sf[2]]],early=product(sources.map(([,v])=>v)),later=lateContext?late(lateContext):lateMultiplier;
 return {value:W.mul(early,later),early,late:later,achievement:a,starFactors:sf,star:W.mul(sf[0],sf[1]),constellation:sf[2],sources:[...sources,["late",later]]};
}
// Same permanent profile for actual and reduced engines. Crown remains
// an explicit assumption, not implicitly granted in normal-universe runs.
function profileSources(L=12){
 const R=globalThis.OGRelicEffects,U=globalThis.OGUniverseConstants,D=globalThis.OGLateEraData,log=Math.log10;
 return {tree:28,relic:R.logMultiplier('allOrbit',L),set:R.setLogMultiplier('allOrbit'),probe:D.probeEffects.filter(x=>x==='orbit').length,G:log(U.effect(0,true,true).main),catalog:3,objects:sumLogs([3,10,100].map(log)),law:10};
}
function permanentLog(s){return sumLogs(permanentKeys.map(k=>s[k]))}
function analyticalSources({L=12,C=0,pulse=0,achievement=1,achievementEffects,crown=false,allExtraLog=0}={}){
 const p=profileSources(L),a=achievementEffects?normalizeAchievement(achievementEffects).multiplier:achievement,log=Math.log10;
 return {stars:sumLogs(starFactors(starContext(Array.from({length:37},(_,i)=>i))).map(log)),achievement:W.log(a),tree:p.tree,pulse:repeatLog(pulse),genesis:originLog(C),relic:p.relic,set:p.set,probe:p.probe,G:p.G,catalog:p.catalog,objects:p.objects,law:p.law,crown:crown?10:0,other:allExtraLog};
}
function analytical(options){const sources=analyticalSources(options);return {sources,log:sumLogs(Object.values(sources))}}
function fromFrame(frame){
 if(!frame)return null;
 if(frame.orbitProductionContext)return evaluate({nodes:frame.challenge===7?[]:frame.nodes??[],...frame.orbitProductionContext});
 // Old saved snapshots predate the root API; do not invent missing
 // achievement or late-universe sources from the displayed total.
 return frame.allOrbitProduction===undefined?null:{value:frame.allOrbitProduction};
}
globalThis.OGOrbitProduction=Object.freeze({achievementKinds,achievementFactor,lowerModifiers,novaMultiplier,achievements,fromAchievementSources,multiplySources,normalizeAchievement,fromOptions,starFactors,starContext,origin,originLog,repeat,repeatLog,late,evaluate,fromFrame,profileSources,permanentLog,analyticalSources,analytical,permanentKeys});
if(typeof module!=='undefined'&&module.exports)module.exports=OGOrbitProduction;
};
globalThis.OGInstallOrbitProduction();
