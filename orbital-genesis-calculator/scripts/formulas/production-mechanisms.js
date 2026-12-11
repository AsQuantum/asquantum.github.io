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
 const title=t('SN_TIME_FLOW'),items=OGCombinedFormulas.clockSources().map(x=>x.group==='1'?{...x,term:'power',group:'term:power',title:()=>t('BH_F_POWER'),rule:()=> '×'+t('BH_F_POWER')+' · '+t('GAME_ACTIVE_PHASE'),category:''}:x);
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
  api.semantic(ref=>OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),h:OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key))),cap:ref(n(api,'MAIN_CAP_VALUE'),api.ref('combined|cap:value')),multiplier:ref(api.tex(api.ref('combined|dust:multiplier').title),api.ref('combined|dust:multiplier')),exponent:'0.12',threshold:12,coefficient:'\\frac{1}{6}'}))
 ]})]);
});
define('dust',api=>{
 const title=t('CF_DUST_GAIN');
 return api.definition('combined|dust',title,()=>[api.equationBlock({title:t('STAR_DUST'),lines:[
  api.semantic(ref=>OGFormulaNotation.resourceAmount('dust','MAIN_RESOURCE_PASSIVE')+'='+ref(OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),api.ref('combined|dust:gain'))+'\\times '+ref(n(api,'LATE_RELIC_EFFECT_passiveDust'),api.ref('combined|dust:passive')))
 ]}),...api.ref('combined|dust:gain').get().map(b=>({...b,definitionContext:api.ref('combined|dust:gain')}))]);
});
// Exponent effects are scoped sources, not an additional multiplier or variable.
// Dim Universe removal experiment: energy powers act on the multiplier,
// not physical revolution. Twilight uses the same scope provisionally.
const powerEffects=(api,{energy=false,reward=false,scope=false,orbit=true}={})=>{
 const specs=[
  ...(orbit?[['III','anomaly:4',()=>t('SN_A4'),'OF_INDEX_ANOMALIES','GAME_ACTIVE','0.75',false]]:[]),
  ...(reward?[['III','anomaly:4',()=>t('SN_A4'),'OF_INDEX_ANOMALIES','GAME_COMPLETED','1.05',false]]:[]),
  ...(energy?[['IV','item:trial:3',()=>t('BH_TRIAL_3'),'OF_INDEX_BH_TRIALS','GAME_ACTIVE','0.9',true],
   ['VI','distortion:1',()=>debuffName(1),'LATE_DISTORTION',null,api.effects('VI','distortion:1')[0].rhs,true]]:[])
 ];
 return specs.map(([era,group,title,category,condition,value,spark])=>api.source({
  era,group,title,category,condition,rule:'^'+value,previewTex:'\\text{\\textasciicircum}'+value,target:api.ref(era+'|'+group),
  ...(scope&&spark?{orbitScope:{ids:[0],label:orbitName(0)}}:{})
 }));
};
const orbitScope=api=>'_{'+n(api,'OR_ORBIT_SHORT')+'}';
const revolutionLine=(api,ref)=>{
 const tx=api.tex,m=k=>n(api,k),scope=orbitScope(api);
 return m('OR_REVOLUTION')+scope+'=\\frac{1}{'+ref(m('OR_FORMULA_TERMS_29'),api.ref('orbit-periods'))+scope+'}\\times '+ref(tx(titleOf('revolution')),term(api,'revolution'))+'\\times '+ref(tx(titleOf('specificSpeed')),term(api,'specificSpeed'))+scope+'\\times '+ref(m('SN_TIME_FLOW'),api.ref('combined|clock:flow'));
};
define('term:frequency',api=>{
 const title=titleOf('frequency');
 return api.definition('combined|term:frequency',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>revolutionLine(api,ref))]})]);
});
OGFormulaModules.registerAlias({key:'combined|term:output-frequency',target:'combined|term:frequency'});
const multiplierLine=(api,ref,energy)=>{
 const tx=api.tex,scope=energy?'_{'+tx(orbitName(0))+'}':orbitScope(api);
 const ids=energy?['orbit-multiplier','production']:['tier','all','specific'];
 const product=ids.map(id=>ref(tx(titleOf(id)),term(api,id==='conj'?'conjEnergy':id))+(['tier','specific','orbit-multiplier'].includes(id)?scope:'')).join('\\times ');
 return tx(titleOf(energy?'energy-multiplier':'orbit-multiplier'))+(energy?'':scope)+(energy?'='+product:'=('+product+')^{1\\times\\cdots}');
};
define('term:energy-multiplier',api=>{
 const title=titleOf('energy-multiplier');
 return api.definition('combined|term:energy-multiplier',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>multiplierLine(api,ref,true))]})]);
});
define('term:orbit-multiplier',api=>{
 const title=titleOf('orbit-multiplier');
 return api.definition('combined|term:orbit-multiplier',title,()=>[api.equationBlock({title,
  lines:[api.semantic(ref=>multiplierLine(api,ref,false))],
  sheets:[api.sourceSheet({items:powerEffects(api)})]
 })]);
});
define('term:total',api=>{
 const title=t('OR_TOTAL_MULTIPLIER'),tx=api.tex;
 return api.definition('combined|term:total',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>tx(title)+'_{'+tx(orbitName(0))+'}='+ref(tx(titleOf('energy-multiplier')),term(api,'energy-multiplier'))+'^{1\\times\\cdots}')
 ],sheets:[api.sourceSheet({items:powerEffects(api,{energy:true,reward:true,orbit:false})})]})]);
});
define('energy:rate',api=>{
 const title=t('OR_ENERGY_S'),tx=api.tex;
 return api.definition('combined|energy:rate',title,()=>[api.equationBlock({title:t('OR_ENERGY_S'),mainSingleLine:true,lines:[
  api.semantic(ref=>OGCombinedFormulas.energyLine({spark:ref(tx(orbitName(0)),api.ref('orbit-chain|0|count')),total:ref(tx(titleOf('total')),term(api,'total'))+'_{'+tx(orbitName(0))+'}',frequency:ref(n(api,'OR_REVOLUTION'),term(api,'frequency'))+'_{'+tx(orbitName(0))+'}',pulse:ref(tx(titleOf('pulse')),api.ref('combined|pulse:combined'))}))
 ]})]);
});
define('energy',api=>api.definition('combined|energy',t('MAIN_ENERGY_FORMULA_TITLE'),()=>['energy:rate'].flatMap(id=>{
 const target=api.ref('combined|'+id);return target.get().map(b=>({...b,definitionContext:target}));
})));
})();
