/* Shared output / clock / orbital dependency definitions. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const term=(api,id)=>api.ref('combined|term:'+id);
const titleOf=id=>OGCombinedFormulas.termName(id);
const effectSource=OGFormulaCatalogSource.create;
for(const [key,target] of [['combined|clock|sheet:0','combined|clock:flow'],['combined|clock|sheet:1','VI|primordial:veteran']])OGFormulaModules.registerAlias({key,target});
define('clock:flow',api=>{
 const title=t('SN_TIME_FLOW'),items=OGCombinedFormulas.clockSources().map(x=>x.group==='1'?{...x,term:'power',group:'term:power',title:()=>t('BH_F_POWER'),rule:'',category:''}:x);
 return api.aggregate({key:'combined|clock:flow',title,items:items.map(x=>effectSource(api,x,'time-flow'))});
});
define('clock',api=>{
 const title=t('CF_CLOCK');
 return api.definition('combined|clock',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'BH_F_EFFECTIVE_TIME')+'='+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'\\times'+ref(n(api,'OR_FORMULA_TERMS_26'),api.ref('VI|primordial:veteran')))
 ]})]);
});
define('dust:passive',api=>{
 const title=t('LATE_RELIC_EFFECT_passiveDust'),list=OGCombinedFormulas.outputSources('dust',t('CF_DUST_GAIN')).sourceLists.find(x=>x.role==='PASSIVE');
 return api.aggregate({key:'combined|dust:passive',title,operation:'add',base:'0',items:list.sections.flatMap(x=>x.items).map(x=>effectSource(api,x,'passiveDust'))});
});
define('dust:multiplier',api=>{
 const title=t('CF_DUST_GAIN'),list=OGCombinedFormulas.outputSources('dust',title).sourceLists.find(x=>x.role==='REWARD');
 return api.aggregate({key:'combined|dust:multiplier',title:list.title,items:list.sections.flatMap(x=>x.items).map(x=>effectSource(api,x,'dust'))});
});
OGFormulaModules.registerAlias({key:'combined|dust:gain|sheet:0',target:'combined|dust:multiplier'});
define('dust:gain',api=>{
 const title=t('CF_DUST_GAIN');
 return api.definition('combined|dust:gain',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_DUST_GAIN')+'=\\lfloor(\\frac{'+n(api,'MAIN_MAX_ENERGY')+'_{'+n(api,'OR_COLLAPSE_ACTION')+'}}{10^{12}})^{0.12}\\cdot'+ref(api.tex(api.ref('combined|dust:multiplier').title),api.ref('combined|dust:multiplier'))+'\\rfloor')
 ]})]);
});
define('dust',api=>{
 const title=t('CF_DUST_GAIN');
 return api.definition('combined|dust',title,()=>[api.equationBlock({title:t('STAR_DUST'),lines:[
  api.semantic(ref=>n(api,'CF_PASSIVE_DUST')+'='+ref(n(api,'CF_DUST_GAIN'),api.ref('combined|dust:gain'))+'\\times '+ref(n(api,'LATE_RELIC_EFFECT_passiveDust'),api.ref('combined|dust:passive')))
 ]})]);
});
define('term:frequency',api=>{
 const title=titleOf('frequency'),m=k=>n(api,k),tx=api.tex,scope='_{'+m('OR_ORBIT_SHORT')+'}';
 return api.definition('combined|term:frequency',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>tx(title)+scope+'=\\frac{'+ref(tx(titleOf('revolution')),term(api,'revolution'))+'\\times'+ref(tx(titleOf('specificSpeed')),term(api,'specificSpeed'))+scope+'}{'+ref(m('OR_FORMULA_TERMS_29'),api.ref('orbit-periods'))+scope+'}\\times'+ref(m('SN_TIME_FLOW'),api.ref('combined|clock:flow')))
 ]})]);
});
define('term:total',api=>{
 const title=t('OR_TOTAL_MULTIPLIER'),m=k=>n(api,k),tx=api.tex,ids=['production','all','tier','dust','core','mass','conj','specific'];
 return api.definition('combined|term:total',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>{
  const heat=api.ref('III|anomaly:4'),twilight=api.ref('IV|item:trial:3'),dim=api.ref('VI|distortion:1');
  const challenge=()=>[ref(m('SN_A4'),heat)+'_{'+m('SN_CHALLENGE_PARAMETER')+'}',ref(m('BH_TRIAL_3'),twilight)+'_{'+m('SN_CHALLENGE_PARAMETER')+'}',ref(tx(debuffName(1)),dim)].join('\\times ');
  const product=ids.map((id,i)=>ref(id==='production'?m('MAIN_ENERGY_OUTPUT'):tx(titleOf(id)),term(api,id))+([2,7].includes(i)?'_{'+tx(orbitName(0))+'}':'')).join('\\times ');
  return m('OR_TOTAL_MULTIPLIER')+'=('+product+')^{'+ref(m('SN_A4'),heat)+'_{'+m('SN_ANOMALY_REWARD')+'}\\times '+challenge()+'}\\times '+ref(tx(titleOf('revolution')),term(api,'revolution'))+'^{'+challenge()+'-1}';
 })]})]);
});
define('energy',api=>{
 const title=t('CF_ENERGY'),tx=api.tex;
 return api.definition('combined|energy',title,()=>[api.equationBlock({title:t('OR_ENERGY_S'),mainSingleLine:true,lines:[
  api.semantic(ref=>OGCombinedFormulas.energyLine({spark:ref(tx(orbitName(0)),api.ref('orbit-chain|0|count')),total:ref(tx(titleOf('total')),term(api,'total')),frequency:ref(tx(titleOf('frequency')),term(api,'frequency'))+'_{'+tx(orbitName(0))+'}',pulse:ref(tx(titleOf('pulse')),term(api,'pulse'))}))
 ]})]);
});
})();
