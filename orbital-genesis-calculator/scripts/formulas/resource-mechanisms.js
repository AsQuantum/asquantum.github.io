/* Canonical resource rewards, mass growth and distortion factors. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const rewardItems=(kind,label)=>OGCombinedFormulas.outputSources(kind,t(label)).sourceLists.find(x=>x.role==='REWARD').sections.flatMap(s=>s.items);
const maxEnergy=api=>n(api,'MAIN_MAX_ENERGY')+'_{'+n(api,'MAIN_BEFORE_RESET')+'}';
const atom=(api,ref,label,key)=>ref(n(api,label),api.ref('combined|'+key));
for(const [key,target] of [
 ['combined|reward:energy-log','combined|reward:effective-energy'],['combined|cores|sheet:0','combined|cores:multiplier'],['combined|cores|line:1','combined|cores'],['combined|cores:excess','combined|cores'],['combined|reward:ceiling-mult','combined|cores'],
 ['combined|dark|sheet:0','combined|dark:multiplier'],['combined|origin|sheet:0','combined|origin:multiplier'],
 ['combined|mass|sheet:0','combined|mass:growth-factor']
])R.registerAlias({key,target});
define('mass:growth-factor',api=>api.aggregate({key:'combined|mass:growth-factor',title:t('BH_F_MBONUS'),items:OGCombinedFormulas.massSources().map(x=>source(api,x,'mass-growth'))}));
define('mass',api=>{
 const title=t('BH_UI_MASS'),m=n(api,'BH_UI_MASS'),lhs='\\frac{d'+m+'}{dt}';
 return api.definition('combined|mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>lhs+'=0.00021\\times '+m+'\\times '+atom(api,ref,'SN_TIME_FLOW','clock:flow')+'\\times '+atom(api,ref,'BH_F_MBONUS','mass:growth-factor')+'\\quad('+n(api,'GAME_ACTIVE_PHASE')+'\\land '+n(api,'MAIN_AFTER_FIRST_SINGULARITY')+')')
 ],showDescription:false})]);
});
define('cores:multiplier',api=>api.aggregate({key:'combined|cores:multiplier',title:t('SN_TERM_MULT'),items:rewardItems('cores','CF_CORE_GAIN').map(x=>source(api,x,'nova-cores'))}));
const doubleMax=(api,ref)=>ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'));
define('double:max',api=>api.definition('combined|double:max','Double.MaxValue',()=>[api.equationBlock({title:'Double.MaxValue',lines:['\\mathrm{Double.MaxValue}=1.7976931348623157\\times10^{308}']})]));
define('dark:inherit',api=>api.definition('combined|dark:inherit',t('MAIN_DARK_INHERITANCE'),()=>[api.equationBlock({title:t('MAIN_DARK_INHERITANCE'),lines:[
 n(api,'MAIN_DARK')+'_{'+n(api,'MAIN_NEXT_GENESIS')+'}=\\left\\lfloor0.25\\times'+n(api,'MAIN_DARK')+'\\right\\rfloor'
]})]));
// Shared mathematical variable; the caller adds the reset scope.
define('reward:effective-energy',api=>{
 const title=t('CF_REWARD_ENERGY_LOG');
 return api.definition('combined|reward:effective-energy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_REWARD_ENERGY_LOG')+'_{'+n(api,'MAIN_BEFORE_RESET')+'}=\\min('+maxEnergy(api)+','+doubleMax(api,ref)+')')
 ]})]);
});
define('cores',api=>{
 const title=t('MAIN_CORES');
 return api.definition('combined|cores',title,()=>[api.equationBlock({title:t('CF_CORE_GAIN'),lines:[
  api.semantic(ref=>OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('cores','SN_MANUAL_NOVA'),h:OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key))),cap:atom(api,ref,'MAIN_CAP_VALUE','cap:value'),multiplier:atom(api,ref,'SN_TERM_MULT','cores:multiplier'),exponent:'0.15',threshold:40,coefficient:'\\frac{1}{10}'}))
 ]})]);
});
define('dark:multiplier',api=>api.aggregate({key:'combined|dark:multiplier',title:t('MAIN_DARK_MULT'),items:rewardItems('dark','CF_DARK_GAIN').map(x=>source(api,x,'dark-matter'))}));
define('dark',api=>{
 const title=t('MAIN_DARK');
 return api.definition('combined|dark',title,()=>[api.equationBlock({title:t('CF_DARK_GAIN'),lines:[
  api.semantic(ref=>{
   const lhs=OGFormulaNotation.resourceAmount('dark','BH_UI_SINGULARITY'),mult=atom(api,ref,'MAIN_DARK_MULT','dark:multiplier'),peak=maxEnergy(api),gate=doubleMax(api,ref);
   return lhs+'=\\left\\lfloor3\\times\\left(\\frac{\\log_{10}('+peak+')}{\\log_{10}('+gate+')}\\right)^3\\times '+mult+'\\right\\rfloor';
  })
 ],description:t('MAIN_DARK_SCOPE_NOTE'),showDescription:true})]);
});
const distortionTex=(api,k)=>'1+'+k+'\\times '+n(api,'MAIN_DISTORTION_REWARD_MULT')+'\\times '+n(api,'CF_DIST_LEVEL_SUM');
define('origin:multiplier',api=>api.aggregate({key:'combined|origin:multiplier',title:t('BH_UI_ORIGIN_GAIN'),items:rewardItems('origin','GAME_ORIGIN_GAIN').map(item=>item.era==='VI'&&item.group==='shards'?api.source({...item,title:()=>t('MAIN_ORIGIN_DISTORTION_BONUS'),target:api.ref('combined|dist:origin'),previewTex:distortionTex(api,'0.3'),rule:'×1'}):source(api,item,'origin'))}));
define('origin',api=>{
 const title=t('LATE_ORIGIN');
 return api.definition('combined|origin',title,()=>[api.equationBlock({title:t('GAME_ORIGIN_GAIN'),description:t('CF_ORIGIN_NOTE'),showDescription:false,lines:[
  api.semantic(ref=>OGFormulaNotation.resourceAmount('origin','LATE_GENESIS')+'=\\lfloor(1+0.4\\cdot'+n(api,'LATE_RUNG')+')\\cdot'+atom(api,ref,'BH_UI_ORIGIN_GAIN','origin:multiplier')+'\\rfloor')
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
 const title=t('MAIN_SHARDS'),q=n(api,'MAIN_SHARDS'),scope=(v,k)=>v+'_{'+n(api,k)+'}',gain=n(api,'CF_SHARDS_GAIN'),hour=api.tex('('+t('HIGH_RUNG_HOUR')+')'),gameTime=n(api,'OR_FORMULA_TERMS_23'),current=scope(gameTime,'MAIN_GENESIS_CURRENT')+hour,first=gameTime+'_{'+n(api,'MAIN_GENESIS_CURRENT')+','+n(api,'MAIN_SHARD_FIRST_REACH')+'}'+hour,time=scope(gameTime,'LATE_REQUIREMENT')+hour,count=n(api,'LATE_GENESIS_COUNT');
 const carry=scope(q,'SOURCE_SHARD_FRACTION'),paid=scope(q,'SOURCE_SHARD_PAID'),pending=scope(q,'MAIN_SHARD_PENDING'),rare=ref=>'\\begin{cases}1.5,&'+ref(n(api,'LATE_NATURE_RARE'),api.ref('combined|nature:rare'))+'\\\\1,&'+n(api,'OR_SOURCE_OTHERWISE')+'\\end{cases}';
 return api.definition('combined|shards',title,()=>[api.equationBlock({title:t('CF_SHARDS_GAIN'),lines:[
  api.semantic(ref=>first+'\\leftarrow '+current+'\\quad\\bigl['+n(api,'MAIN_SHARD_FIRST_REACH')+'\\;'+scope(n(api,'MAIN_MAX_ENERGY'),'MAIN_GENESIS_CURRENT')+'\\ge '+ref(n(api,'LATE_REQUIREMENT'),api.ref('combined|requirement'))+'\\bigr]'),
  time+'=\\begin{cases} \\min('+current+','+first+'),&'+first+'\\ge0\\\\'+current+',&'+first+'<0\\end{cases}',
  api.semantic(ref=>pending+'=\\begin{cases}15\\times '+time+'\\times '+atom(api,ref,'MAIN_SHARD_DISTORTION_BONUS','dist:shards')+'\\times '+rare(ref)+'+'+carry+',&'+count+'+1\\ge50\\\\'+carry+',&'+count+'+1<50\\end{cases}'),
  api.semantic(ref=>paid+'=\\begin{cases}\\lfloor15\\lfloor'+time+'\\rfloor\\times '+rare(ref)+'\\rfloor,&'+count+'\\ge50\\\\0,&'+count+'<50\\end{cases}'),
  gain+'=\\begin{cases}\\max(0,\\lfloor'+pending+'\\rfloor-'+paid+'),&'+count+'+1\\ge50\\\\0,&'+count+'+1<50\\end{cases}',
  carry+'\\leftarrow '+pending+'-\\lfloor'+pending+'\\rfloor'
 ],showDescription:false})]);
});
for(let i=0;i<8;i++){
 const group='distortion:'+i,key='VI|'+group;
 R.registerDefinition({key,factory:api=>{
  const title=debuffName(i),name=api.tex(title),effects=api.effects('VI',group);
  const value=n(api,['SN_ORBIT_COST_GROWTH','SN_ENERGY_PRODUCTION_MULTIPLIER','SN_TIME_FLOW','LATE_FORMULA_MASS_INHERIT','massEffectLabel','BH_F_POWER','BH_F_MBONUS','LATE_REQUIREMENT'][i]);
  const next=[0,1,4].includes(i)?value+'^{'+name+'}':i===5?value+'+'+name:value+'\\times '+name;
  return api.item({era:'VI',group,title,category:'LATE_DISTORTION',get:()=>[api.equationBlock({title,lines:[name+'='+effects[0].rhs,i===1?api.semantic(ref=>{const v=ref(n(api,'OR_TOTAL_MULTIPLIER'),api.ref('combined|term:total'))+'_{'+api.tex(orbitName(0))+'}';return v+'\\mapsto '+v+'^{'+name+'}'}):value+'\\mapsto '+next],effectIds:effects.map(e=>e.id)})]});
 }});
}
R.registerAlias({key:'VI|shards',target:'combined|shards'});
})();
