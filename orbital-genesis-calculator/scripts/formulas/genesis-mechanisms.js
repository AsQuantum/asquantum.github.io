/* V/VI cross-era requirements and inheritance. Canonical formulas only. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const T=(api,key)=>api.tex(t(key));
define('constant:power',api=>{
 const title=t('MAIN_CONSTANT_EFFECT'),n=k=>T(api,k);
 return api.definition('combined|constant:power',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('MAIN_CONSTANT_EFFECT')+'='+ref(n('LATE_MULTI_2'),api.ref('VI|tree:2'))+'\\times '+ref(n('LATE_LAW_5'),api.ref('VII|law:5')))
 ]})]);
});
define('requirement:polish',api=>{
 const title=t('LATE_POLISH');
 return api.definition('combined|requirement:polish',title,()=>[api.equationBlock({title,
  lines:api.effects('VI','polish').map(e=>e.lhs+'='+e.rhs),effectIds:['VI|polish|genesis-requirement'],description:t('MAIN_POLISH_STAR1_NOTE'),showDescription:false
 })]);
});
define('requirement:factor',api=>{
 const title=t('LATE_REQUIREMENT'),n=k=>T(api,k);
 const source=(era,group,category,label,target,scopeLabel)=>{
  const id=era+'|'+group+'|genesis-requirement',effect=api.effects(era,group).find(e=>e.id===id);
  return api.source({era,group,category,title:()=>label,target:target??api.ref(era+'|'+group),
   effectId:id,rule:'×1',previewTex:effect?.rhs,effectScopeLabel:scopeLabel});
 };
 const items=[
  source('V','relic:39','LATE_RELICS',t('LATE_RELIC_39')),
  ...Array.from({length:8},(_,i)=>source('VI','constant:'+i,'LATE_SINGLE_CONSTANTS',t('DB_CONSTANT_'+i+'_1'),null,'LATE_REQUIREMENT')),
  ...[3,4,6].map(i=>source('VI','combo:'+i,'LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_'+i+'_1'))),
  source('VI','polish','',t('LATE_POLISH'),api.ref('combined|requirement:polish')),
  source('VI','distortion:7','LATE_DISTORTION',debuffName(7)),
  source('VI','nature:7','LATE_NATURE',t('LATE_NATURE_7')),
  source('VII','law:2','LATE_LAWS',t('LATE_LAW_2')),
  source('X','vacuum:1','FV_TYPES',t('FV_1'),null,'LATE_REQUIREMENT')
 ];
 return api.aggregate({key:'combined|requirement:factor',title,base:'1',items});
});
define('requirement',api=>{
 const title=t('LATE_REQUIREMENT'),n=k=>T(api,k),req=n('LATE_REQUIREMENT'),rung=n('LATE_RUNG');
 return {...api.definition('combined|requirement',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('STAR_ENERGY')+'_{'+req+'}=10^{1000\\times'+ref(req,api.ref('combined|requirement:factor'))+'\\times'+OGGenesisBonuses.requirementGrowth+'^{\\max(0,'+rung+'-20)}}')
 ]})]),group:'requirement',referenceTex:n('STAR_ENERGY')+'_{'+req+'}'};
});
define('genesis:initial-energy',api=>{
 const title=t('OR_FORMULA_TERMS_17'),n=k=>T(api,k);
 return api.definition('combined|genesis:initial-energy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('OR_FORMULA_TERMS_17')+'=\\max\\left(10,'+[
   ...[31,33,34].map(i=>['II|star'+i,starName(i)]),
   ['V|origin-tree:INHERIT:6',t('LATE_INHERIT_6')],['V|relic:38',t('LATE_RELIC_38')]
  ].map(([key,name])=>ref(api.tex(name),api.ref(key))).join(',')+'\\right)')
 ]})]);
});
define('mass:retention',api=>{
 const title=t('LATE_FORMULA_MASS_INHERIT'),n=k=>T(api,k);
 const source=(era,group,category,label,rule,scope='mass-retention')=>{
  const effectId=era+'|'+group+'|'+scope,e=api.effects(era,group).find(x=>x.id===effectId);
  return api.source({era,group,category,title:()=>label,rule,effectId,previewTex:e?.rhs});
 };
 return api.aggregate({key:'combined|mass:retention',title,operation:'custom',formulaTex:n('LATE_FORMULA_MASS_INHERIT')+'=(0+\\cdots)\\times '+api.tex(debuffName(3)),items:[
  source('V','origin-tree:INHERIT:3','LATE_ORIGIN_TREE',t('LATE_INHERIT_3'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='V'&&x.group==='origin-tree:INHERIT:3').hundredths/100),
  source('V','origin-tree:ACCEL:7','LATE_ORIGIN_TREE',t('LATE_ACCEL_7'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='V'&&x.group==='origin-tree:ACCEL:7').hundredths/100),
  source('VI','combo:0','LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_0_1'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='VI'&&x.group==='combo:0').hundredths/100),
  source('VI','combo:2','LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_2_1'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='VI'&&x.group==='combo:2').hundredths/100),
  source('VI','distortion:3','LATE_DISTORTION',debuffName(3),'×1','initial-mass-log')
 ]});
});
define('mass:initial',api=>{
 const title=t('MAIN_INITIAL_MASS'),n=k=>T(api,k);
 return api.definition('combined|mass:initial',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>'\\log_{10}('+n('MAIN_INITIAL_MASS')+')=\\log_{10}('+n('MAIN_PREVIOUS_FINAL_MASS')+')\\times '+ref(n('LATE_FORMULA_MASS_INHERIT'),api.ref('combined|mass:retention')))
 ]})]);
});
define('freeze:origin-retention',api=>{
 const title=t('LATE_INHERIT'),n=k=>T(api,k),origin=n('LATE_TOTAL_ORIGIN');
 return api.definition('combined|freeze:origin-retention',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>origin+'_{'+n('MAIN_FREEZE_AFTER')+'}='+origin+'_{'+n('MAIN_FREEZE_BEFORE')+'}\\times '+ref(n('LATE_LAW_6'),api.ref('VII|law:6'))+'_{'+n('LATE_INHERIT')+'}')
 ]})]);
});
define('origin:cumulative',api=>{
 const title=t('LATE_TOTAL_ORIGIN'),n=k=>T(api,k);
 return api.definition('combined|origin:cumulative',title,()=>[
  api.equationBlock({title,lines:[api.semantic(ref=>OGGenesisFormulas.cumulativeOriginLine(ref(OGFormulaNotation.resourceAmount('origin','LATE_GENESIS'),api.ref('combined|origin'))))]}),
  api.equationBlock({title:t('LATE_FREEZE'),lines:[api.semantic(ref=>ref(n('LATE_FREEZE'),api.ref('combined|freeze:origin-retention')))]})
 ]);
});
OGFormulaModules.registerDefinition({key:'V|genesis:bonus',factory:api=>{
 const title=t('LATE_FORMULA_GENESIS_BONUS');
 return {...api.definition('V|genesis:bonus',title,()=>[api.equationBlock({title,lines:['all-orbits','time-flow'].map(scope=>api.semantic(ref=>OGGenesisFormulas.bonusLine(scope,ref(T(api,'LATE_TOTAL_ORIGIN'),api.ref('combined|origin:cumulative'))))),effectIds:api.effects('V','genesis:bonus').map(e=>e.id)})]),era:'V',group:'genesis:bonus',category:'LATE_COMMON_MECHANICS'};
}});
define('relic:general',api=>{
 const title=t('LATE_RELICS'),base=OGGenesisFormulas.generalDetail();
 const token=T(api,'LATE_EXPLORE_5');
 return api.definition('combined|relic:general',title,()=>[api.equationBlock({title,description:base.description,showDescription:false,lines:base.lines.map(line=>{
  const eq=line.indexOf('=');
  return eq>=0&&line.slice(eq+1).includes(token)?api.semantic(ref=>line.slice(0,eq+1)+line.slice(eq+1).replaceAll(token,()=>ref(token,api.ref('V|origin-tree:EXPLORE:5')))):line;
 })})]);
});
})();
