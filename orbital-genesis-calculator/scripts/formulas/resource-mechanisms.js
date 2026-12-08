/* Canonical resource rewards, mass growth and distortion factors. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const rewardItems=(kind,label)=>OGCombinedFormulas.outputSources(kind,t(label)).sourceLists.find(x=>x.role==='REWARD').sections.flatMap(s=>s.items);
const maxEnergy=(api,reset)=>n(api,'MAIN_MAX_ENERGY')+'_{'+n(api,reset)+'}';
const atom=(api,ref,label,key)=>ref(n(api,label),api.ref('combined|'+key));
for(const [key,target] of [
 ['combined|cores|sheet:0','combined|cores:multiplier'],['combined|cores|line:1','combined|cores:excess'],
 ['combined|dark|sheet:0','combined|dark:multiplier'],['combined|origin|sheet:0','combined|origin:multiplier'],
 ['combined|mass|sheet:0','combined|mass:growth-factor']
])R.registerAlias({key,target});
define('mass:growth-factor',api=>api.aggregate({key:'combined|mass:growth-factor',title:t('BH_F_MBONUS'),items:OGCombinedFormulas.massSources().map(x=>source(api,x,'mass-growth'))}));
define('mass',api=>{
 const title=t('BH_UI_MASS'),m=n(api,'BH_UI_MASS');
 return api.definition('combined|mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>'\\frac{d'+m+'}{dt}=0.00021\\times '+m+'\\times '+atom(api,ref,'SN_TIME_FLOW','clock:flow')+'\\times '+atom(api,ref,'BH_F_MBONUS','mass:growth-factor'))
 ]})]);
});
define('cores:multiplier',api=>api.aggregate({key:'combined|cores:multiplier',title:t('SN_TERM_MULT'),items:rewardItems('cores','CF_CORE_GAIN').map(x=>source(api,x,'nova-cores'))}));
define('cores:excess',api=>{
 const title=t('CF_CAP_EXCESS');
 return api.definition('combined|cores:excess',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_CAP_EXCESS')+'=1+0.1\\max(0,\\log_{10}'+maxEnergy(api,'SN_MANUAL_NOVA')+'-'+atom(api,ref,'MAIN_CAP_VALUE','cap:value')+')')
 ]})]);
});
define('cores',api=>{
 const title=t('MAIN_CORES');
 return api.definition('combined|cores',title,()=>[api.equationBlock({title:t('CF_CORE_GAIN'),lines:[
  api.semantic(ref=>n(api,'SN_TERM_REWARD')+'=\\lfloor10^{0.15(\\min(\\log_{10}'+maxEnergy(api,'SN_MANUAL_NOVA')+','+atom(api,ref,'MAIN_CAP_VALUE','cap:value')+')-40)}\\cdot'+atom(api,ref,'SN_TERM_MULT','cores:multiplier')+'\\cdot'+atom(api,ref,'CF_CAP_EXCESS','cores:excess')+'\\rfloor')
 ]}),api.references(title,[api.ref('combined|nova-record')])]);
});
define('dark:multiplier',api=>api.aggregate({key:'combined|dark:multiplier',title:t('MAIN_DARK_MULT'),items:rewardItems('dark','CF_DARK_GAIN').map(x=>source(api,x,'dark-matter'))}));
define('dark',api=>{
 const title=t('MAIN_DARK');
 return api.definition('combined|dark',title,()=>[api.equationBlock({title:t('CF_DARK_GAIN'),lines:[
  api.semantic(ref=>n(api,'CF_DARK_GAIN')+'=\\left\\lfloor3\\times\\left(\\frac{\\log_{10}('+maxEnergy(api,'BH_UI_SINGULARITY')+')}{\\log_{10}(1.7976931348623157\\times10^{308})}\\right)^3\\times'+atom(api,ref,'MAIN_DARK_MULT','dark:multiplier')+'\\right\\rfloor')
 ]})]);
});
const distortionTex=(api,k)=>'1+'+k+'\\times '+n(api,'MAIN_DISTORTION_REWARD_MULT')+'\\times '+n(api,'CF_DIST_LEVEL_SUM');
define('origin:multiplier',api=>api.aggregate({key:'combined|origin:multiplier',title:t('BH_UI_ORIGIN_GAIN'),items:rewardItems('origin','GAME_ORIGIN_GAIN').map(item=>item.era==='VI'&&item.group==='shards'?api.source({...item,title:()=>t('MAIN_ORIGIN_DISTORTION_BONUS'),target:api.ref('combined|dist:origin'),previewTex:distortionTex(api,'0.3'),rule:'×1'}):source(api,item,'origin'))}));
define('origin',api=>{
 const title=t('LATE_ORIGIN');
 return api.definition('combined|origin',title,()=>[api.equationBlock({title:t('GAME_ORIGIN_GAIN'),description:t('CF_ORIGIN_NOTE'),showDescription:false,lines:[
  api.semantic(ref=>n(api,'GAME_ORIGIN_GAIN')+'=\\lfloor(1+0.4\\cdot'+n(api,'LATE_RUNG')+')\\cdot'+atom(api,ref,'BH_UI_ORIGIN_GAIN','origin:multiplier')+'\\rfloor')
 ]})]);
});
define('dist:reward',api=>api.aggregate({key:'combined|dist:reward',title:t('MAIN_DISTORTION_REWARD_MULT'),items:OGCombinedFormulas.outputSources('shards',t('CF_SHARDS_GAIN')).sourceLists[0].sections.flatMap(s=>s.items).map(x=>source(api,x,'distortion-reward'))}));
define('dist:sum',api=>{
 const title=t('CF_DIST_LEVEL_SUM');
 return api.definition('combined|dist:sum',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_DIST_LEVEL_SUM')+'='+Array.from({length:8},(_,i)=>ref(api.tex(debuffName(i)),api.ref('VI|distortion:'+i))+'_{'+n(api,'CF_CURRENT_LEVEL')+'}').join('+'))
 ]})]);
});
for(const scope of ['origin','shards']){
 const label=scope==='origin'?'MAIN_ORIGIN_DISTORTION_BONUS':'MAIN_SHARD_DISTORTION_BONUS',group='dist:'+scope;
 define(group,api=>{
  const title=t(label);
  return api.definition('combined|'+group,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>n(api,label)+'=1+'+(scope==='origin'?'0.3':'0.1')+'\\times '+atom(api,ref,'MAIN_DISTORTION_REWARD_MULT','dist:reward')+'\\times '+atom(api,ref,'CF_DIST_LEVEL_SUM','dist:sum'))
  ]})]);
 });
}
define('dist:slots',api=>{
 const title=t('MAIN_DISTORTION_SLOTS');
 return api.definition('combined|dist:slots',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_DISTORTION_SLOTS')+'=2+'+ref(n(api,'LATE_MULTI_0'),api.ref('VI|tree:0'))+'+'+ref(n(api,'LATE_MULTI_4'),api.ref('VI|tree:4')))
 ]})]);
});
define('shards',api=>{
 const title=t('MAIN_SHARDS'),bank=n(api,'MAIN_SHARD_CARRY'),gain=n(api,'CF_SHARDS_GAIN'),time=n(api,'OR_FORMULA_TERMS_23')+'_{'+n(api,'MAIN_SHARD_ROUND_ELIGIBLE')+'}',before=bank+'_{'+n(api,'MAIN_SHARD_BEFORE')+'}',after=bank+'_{'+n(api,'MAIN_SHARD_AFTER')+'}',total=bank+'_{'+n(api,'MAIN_SHARD_PENDING')+'}';
 return api.definition('combined|shards',title,()=>[api.equationBlock({title:t('CF_SHARDS_GAIN'),lines:[
  api.semantic(ref=>gain+'=\\left\\lfloor15\\times\\frac{'+total+'}{3600}\\times '+atom(api,ref,'MAIN_SHARD_DISTORTION_BONUS','dist:shards')+'\\right\\rfloor\\quad('+n(api,'LATE_RUNG')+'\\ge50)'),
  total+'='+before+'+'+time,after+'=\\begin{cases}0,&'+gain+'\\ge1\\\\'+total+',&'+gain+'=0\\end{cases}'
 ]})]);
});
for(let i=0;i<8;i++){
 const group='distortion:'+i,key='VI|'+group;
 R.registerDefinition({key,factory:api=>{
  const title=debuffName(i),name=api.tex(title),effects=api.effects('VI',group);
  const value=n(api,['SN_ORBIT_COST_GROWTH','MAIN_ENERGY_OUTPUT','SN_TIME_FLOW','LATE_FORMULA_MASS_INHERIT','massEffectLabel','BH_F_POWER','BH_F_MBONUS','LATE_REQUIREMENT'][i]);
  const next=[0,1,4].includes(i)?value+'^{'+name+'}':i===5?value+'+'+name:value+'\\times '+name;
  return api.item({era:'VI',group,title,category:'LATE_DISTORTION',get:()=>[api.equationBlock({title,lines:[name+'='+effects[0].rhs,value+'\\mapsto '+next],effectIds:effects.map(e=>e.id)})]});
 }});
}
R.registerAlias({key:'VI|shards',target:'combined|shards'});
})();
