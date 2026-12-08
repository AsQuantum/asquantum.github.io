/* Reset criteria: definitions only; scheduler remains in the model. */
(function(){
'use strict';
 function automation(id,api){
 const mt=k=>api.tex(t(k)),n=mt,sc=(k,scope)=>n(k)+'_{'+n(scope)+'}',age=scope=>sc('OR_FORMULA_TERMS_23',scope);
 const freezeAge=scope=>n('OR_FORMULA_TERMS_23')+'_{'+n('LATE_FREEZE')+','+n(scope)+'}';
 const label={collapse:'MAIN_AUTO_COLLAPSE',nova:'SN_GAME_NOVA',singularity:'SIM_AUTO_BH_SINGULARITY',feed:'SIM_AUTO_BH_FEED',burst:'SIM_AUTO_BH_BURST',genesis:'LATE_AUTO_GENESIS',freeze:'LATE_AUTO_FREEZE'}[id];
 const title=t(label),line=condition=>n(label)+':\\quad '+condition;
 const peak=sc('MAIN_MAX_ENERGY','SN_MANUAL_NOVA'),cap=n('MAIN_CAP_VALUE');
 const energy=n('STAR_ENERGY'),mass=n('BH_UI_MASS'),dust=n('CF_DUST_GAIN'),dm=n('BH_F_DMGAIN'),origin=n('CF_ORIGIN_REWARD'),heat=n('LATE_HEAT');
 const link=(ref,label,key)=>ref(n(label),api.ref('combined|'+key));
 const spec={
  collapse:()=>({lines:[api.semantic(ref=>line(link(ref,'CF_DUST_GAIN','dust:gain')+'\\ge\\max(1,0.5\\times\\max('+sc('OR_CUM_DUST','MAIN_COLLAPSE_CYCLE')+','+n('STAR_DUST')+'))\\quad\\lor\\quad'+age('OR_COLLAPSE_ACTION')+'\\ge300\\,\\mathrm{s}'))],description:t('MAIN_AUTO_COLLAPSE_NOTE')}),
  nova:()=>({lines:[api.semantic(ref=>line(peak+'\\ge10^{40}\\quad\\land\\quad\\left(\\log_{10}('+peak+')\\ge'+link(ref,'MAIN_CAP_VALUE','cap:value')+'\\quad\\lor\\quad'+age('SN_MANUAL_NOVA')+'\\ge300\\,\\mathrm{s}\\right)'))],description:t('MAIN_AUTO_NOVA_NOTE')}),
  singularity:()=>({lines:[line(energy+'\\ge1.7976931348623157\\times10^{308}'),api.semantic(ref=>sc(label,'MAIN_AFTER_FIRST_SINGULARITY')+':\\quad'+link(ref,'BH_F_DMGAIN','dark')+'\\ge0.3\\times'+n('BH_F_DM')+'\\quad\\lor\\quad'+age('BH_UI_SINGULARITY')+'\\ge2\\,\\mathrm{s}')],description:t('MAIN_AUTO_SINGULARITY_NOTE')}),
  feed:()=>({lines:[api.semantic(ref=>line(link(ref,'BH_F_SPIN','spin')+'<0.999')),api.semantic(ref=>sc('MAIN_CORES','BH_UI_FEED')+'=\\left\\lfloor\\min('+n('SN_TERM_CORES')+',0.1\\times'+link(ref,'SN_TERM_REWARD','cores')+')\\right\\rfloor')],description:t('MAIN_AUTO_FEED_NOTE')}),
  burst:()=>({lines:[line(n('BH_UI_RADIATION')+'\\ge30'),sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'],description:t('MAIN_AUTO_BURST_NOTE')}),
  genesis:()=>({lines:[api.semantic(ref=>n('LATE_AUTO_GENESIS')+':\\quad '+energy+'\\ge'+n('STAR_ENERGY')+'_{'+link(ref,'LATE_REQUIREMENT','requirement')+'}')]}),
  freeze:()=>{
   const required=api.ref('combined|heat:required'),first=api.semantic(ref=>line(mt('FREEZE_BASE_HOURLY')+'=\\frac{3600\\max(0,'+mt('LATE_RUNG')+'-'+ref(mt('MAIN_FREEZE_REQUIRED'),required)+'+1)}{\\max(60,'+mt('LATE_CYCLE_TIME')+')}')),second=api.semantic(ref=>line(mt('FREEZE_BASE_HOURLY')+'\\ge50\\quad\\lor\\quad '+mt('LATE_RUNG')+'-'+ref(mt('MAIN_FREEZE_REQUIRED'),required)+'\\ge15'));
   return {lines:[first,second],description:t('MAIN_AUTO_FREEZE_NOTE')};
  },

 }[id]();
 return api.definition('combined|automation:'+id,title,()=>[api.equationBlock({title,sectionLabel:id==='freeze'?t('MAIN_AUTO_FREEZE_CANDIDATE'):title,...spec,lines:spec.lines,showDescription:false})]);
}

for(const id of ['collapse','nova','singularity','feed','burst','genesis','freeze']){
 OGFormulaModules.registerDefinition({key:'combined|automation:'+id,factory:api=>automation(id,api)});
}
})();
