/* Reset criteria: definitions only; scheduler remains in the model. */
(function(){
'use strict';
 function automation(id,api){
 const mt=k=>api.tex(t(k)),n=mt,sc=(k,scope)=>n(k)+'_{'+n(scope)+'}',age=scope=>sc('OR_FORMULA_TERMS_23',scope);
 const freezeAge=scope=>n('OR_FORMULA_TERMS_23')+'_{'+n('LATE_FREEZE')+','+n(scope)+'}';
 const label={collapse:'MAIN_AUTO_COLLAPSE',nova:'SN_GAME_NOVA',singularity:'SIM_AUTO_BH_SINGULARITY',feed:'SIM_AUTO_BH_FEED',burst:'SIM_AUTO_BH_BURST',genesis:'LATE_AUTO_GENESIS',freeze:'LATE_AUTO_FREEZE'}[id];
 const title=t(label),line=condition=>n(label)+':\\quad '+condition;
 const peak=sc('MAIN_MAX_ENERGY','SN_MANUAL_NOVA'),cap=n('MAIN_CAP_VALUE');
 const singularityPeak=sc('MAIN_MAX_ENERGY','BH_UI_SINGULARITY'),energy=n('STAR_ENERGY'),mass=n('BH_UI_MASS'),dust=n('CF_DUST_GAIN'),dm=n('BH_F_DMGAIN'),origin=n('CF_ORIGIN_REWARD'),heat=n('LATE_HEAT');
 const link=(ref,label,key)=>ref(n(label),api.ref('combined|'+key));
 const amount=OGFormulaNotation.resourceAmount,resourceLink=(ref,kind,scope,key)=>ref(amount(kind,scope),api.ref('combined|'+key));
 const spec={
  collapse:()=>({lines:[api.semantic(ref=>line(resourceLink(ref,'dust','OR_COLLAPSE_ACTION','dust:gain')+'\\ge\\max(1,0.5\\times\\max('+amount('dust','MAIN_RESOURCE_NOVA_CUMULATIVE')+','+amount('dust')+'))\\quad\\lor\\quad'+age('OR_COLLAPSE_ACTION')+'\\ge300\\,\\mathrm{s}'))],description:t('MAIN_AUTO_COLLAPSE_NOTE')}),
  nova:()=>({lines:[
   api.semantic(ref=>n('SN_AUTO_CAP')+'_{'+n('SN_ELEMENT_UNLOCK_CONDITION')+'}:\\quad '+peak+'\\ge10^{40}'),
   api.semantic(ref=>sc(label,'SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+link(ref,'MAIN_NOVA_RECORD_EXP','nova-record')+'\\ge45'),
    api.semantic(ref=>n('MAIN_NOVA_RECOMMENDATION')+':\\quad '+peak+'\\ge10^{40}\\;\\land\\;\\left(\\log_{10}('+peak+')\\ge'+link(ref,'MAIN_CAP_VALUE','cap:value')+'\\;\\lor\\;'+age('SN_MANUAL_NOVA')+'\\ge300\\,\\mathrm{s}\\right)\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    n(label)+':\\quad '+n('MAIN_NOVA_RECOMMENDATION')+'\\;\\land\\;'+n('MAIN_NOVA_SWITCH_ENABLED')+'\\;\\land\\;\\neg'+n('MAIN_NOVA_AUTOMATION_PAUSED'),
    n('MAIN_NOVA_AUTOMATION_PAUSED')+':\\quad '+n('SN_WAIT_FIRST_SINGULARITY')+'\\;\\lor\\;'+n('SN_WAIT_HORIZON')+'\\;\\lor\\;'+n('SN_WAIT_SINGULARITY')+'\\;\\lor\\;'+n('SN_CLIMB_GENESIS')+'\\;\\lor\\;'+n('SN_WAIT_CHALLENGE')
  ],description:t('MAIN_AUTO_NOVA_NOTE')}),
  singularity:()=>({lines:[
    api.semantic(ref=>sc('BH_UI_SINGULARITY_RECOMMENDED','MAIN_BEFORE_FIRST_SINGULARITY')+':\\quad '+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\;\\land\\;'+n('MAIN_ALL_GATES_OPEN')+'\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    api.semantic(ref=>sc('BH_UI_SINGULARITY_RECOMMENDED','MAIN_AFTER_FIRST_SINGULARITY')+':\\quad '+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\;\\land\\;\\left('+resourceLink(ref,'dark','BH_UI_SINGULARITY','dark')+'\\ge0.3\\times'+amount('dark')+'\\;\\lor\\;'+age('BH_UI_SINGULARITY')+'\\ge2\\,\\mathrm{s}\\right)\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    line(n('BH_UI_SINGULARITY_RECOMMENDED')+'\\;\\land\\;'+n('MAIN_SINGULARITY_SWITCH_ENABLED')+'\\;\\land\\;\\neg'+n('MAIN_SINGULARITY_PAUSED')+'\\;\\land\\;\\left('+n('MAIN_BEFORE_FIRST_SINGULARITY')+'\\;\\lor\\;'+age('BH_UI_SINGULARITY')+'\\ge1\\,\\mathrm{s}\\right)'),
    n('MAIN_SINGULARITY_PAUSED')+':\\quad \\left('+n('MAIN_RECOVERY_NOVA_PENDING')+'\\;\\land\\;'+n('MAIN_NOVA_SWITCH_ENABLED')+'\\right)\\;\\lor\\;'+n('SN_WAIT_CHALLENGE')
  ],description:t('MAIN_AUTO_SINGULARITY_NOTE')}),
  feed:()=>({lines:[
    api.semantic(ref=>n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge1\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1'),
    api.semantic(ref=>line(link(ref,'BH_F_SPIN','spin')+'<0.999\\quad('+n('SN_MANUAL_NOVA')+'_{'+n('SN_RECORD_NEW')+'})')),
    api.semantic(ref=>amount('cores','BH_UI_FEED')+'=\\left\\lfloor0.1\\times'+amount('cores')+'_{'+n('SN_MANUAL_NOVA')+','+n('SN_RECORD_NEW')+'}\\right\\rfloor')
  ],description:t('MAIN_AUTO_FEED_NOTE')}),
  burst:()=>({lines:[
    n('SIM_AUTO_BH_FAST_BURST')+':\\quad '+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1\\;\\land\\;'+n('BH_UI_RADIATION')+'\\ge1',
    n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge3\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1',
    line(n('BH_UI_RADIATION')+'\\ge30'),
    sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'
  ],description:t('MAIN_AUTO_BURST_NOTE')}),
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
