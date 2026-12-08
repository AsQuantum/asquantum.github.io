/* Fixed achievement catalogue configuration; no UI or simulation dependencies. */
(function(){
'use strict';
if(typeof require==='function'){if(!globalThis.OGAchievementData)require('../features/achievement-data.js');if(!globalThis.OGOrbitProduction)require('./orbit-production.js')}
const D=OGAchievementData,OP=OGOrbitProduction;
const keys=Object.freeze({allOrbit:'ACH_ALL_ORBIT',alignment:'ACH_ALIGNMENT',click:'ACH_CLICK',dust:'ACH_DUST',novaCore:'ACH_NOVA_CORE',revolution:'ACH_REVOLUTION',count:'SN_TERM_ACH'});
const records=Object.freeze(D.items.slice());
const byKind=Object.freeze(Object.fromEntries(OP.achievementKinds.map(k=>[k,Object.freeze(records.filter(a=>a.reward?.kind===k))])));
const sources=Object.freeze(OP.achievementKinds.flatMap(k=>byKind[k].map(a=>Object.freeze([a.id,k,a.reward.value]))));
const snapshot=OP.fromAchievementSources({count:records.length,sources});
const value=k=>k==='count'?snapshot.count:OP.achievementFactor(snapshot,k);
globalThis.OGAchievementEffects=Object.freeze({keys,records,byKind,sources,snapshot,value});
if(typeof module!=='undefined'&&module.exports)module.exports=OGAchievementEffects;
})();
