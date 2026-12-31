/* Achievement definitions are registered once and shared by both formula hosts. */
(function(){
'use strict';
const labels=Object.freeze({'achievement-mechanism':'NAV_ACHIEVEMENTS','achievement:allOrbit':'ACH_FORMULA_ALL_ORBIT','achievement:alignment':'ACH_FORMULA_ALIGNMENT','achievement:click':'ACH_FORMULA_CLICK','achievement:dust':'ACH_FORMULA_DUST','achievement:novaCore':'ACH_FORMULA_NOVA_CORE','achievement:revolution':'ACH_FORMULA_REVOLUTION','achievement:count':'SN_TERM_ACH'});
const formulaKey=k=>'achievement:'+k;
function name(a){return OGAchievementData.localizedNames[lang][a.id]||t('ACH_UNKNOWN')}
function item(id){const d=OGAchievementData;return [...d.items,...d.mementos,...d.titles,...d.seasonalTitles].find(a=>a.id===id)}
function aggregate(kind,api){
 const A=OGAchievementEffects,key=formulaKey(kind);
 if(!A.keys[kind])return null;
 const title=t(labels[key]),value=A.value(kind);
 if(kind==='count')return api.definition('combined|'+key,title,()=>[api.equationBlock({title,lines:[api.tex(title)+'='+OGAchievementData.totals.join('+')+'='+value]})]);
 return api.aggregate({key:'combined|'+key,title,result:value,items:A.byKind[kind].map(a=>api.source({era:'A',group:a.id,category:'NAV_ACHIEVEMENTS',title:()=>name(a),rule:'×'+a.reward.value,condition:a.reward.gate==='afterGenesis'?'ACH_AFTER_GENESIS':'GAME_UNLOCKED'}))});
}
function resolve(g,api,{directory}){
 if(g==='achievement-mechanism'){const title=t(labels[g]);return api.definition('combined|'+g,title,()=>[api.references(title,[...OGOrbitProduction.achievementKinds,'count'].map(k=>aggregate(k,api)))]);}
 if(g.startsWith('achievement:'))return aggregate(g.slice(12),api);
 if(directory)return null;
 const a=item(g);if(!a)return null;
 const title=name(a);
 return api.item({era:'A',group:g,title,category:'NAV_ACHIEVEMENTS',get:()=>[api.equationBlock({title,lines:a.kind==='title'||a.reward?.value==null?[]:[api.tex(title)+'='+a.reward.value],description:OGAchievementData.localizedConditions[lang][a.id]||title})]});
}
OGFormulaModules.register({page:'A',view:'achievements',label:'NAV_ACHIEVEMENTS',rootIds:['achievement-mechanism'],labels,resolve,current:()=>globalThis.OGAchievementView?.selectedId(),locate:id=>globalThis.OGAchievementView?.locate(id)??false});
})();
