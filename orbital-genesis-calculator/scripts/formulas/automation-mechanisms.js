/* Reset criteria: definitions only; scheduler remains in the model. */
(function(){
'use strict';
 function automation(id,api){
 const mt=k=>api.tex(t(k)),n=mt,sc=(k,scope)=>n(k)+'_{'+n(scope)+'}',age=scope=>sc('OR_FORMULA_TERMS_23',scope);
 const freezeAge=scope=>n('OR_FORMULA_TERMS_23')+'_{'+n('LATE_FREEZE')+','+n(scope)+'}';
 const label={collapse:'MAIN_AUTO_COLLAPSE',nova:'SN_GAME_NOVA',singularity:'SIM_AUTO_BH_SINGULARITY',feed:'SIM_AUTO_BH_FEED',burst:'SIM_AUTO_BH_BURST',genesis:'LATE_AUTO_GENESIS',freeze:'LATE_AUTO_FREEZE'}[id];
 const title=t(label),line=condition=>n(label)+':\\quad '+condition;
 const peak=sc('MAIN_MAX_ENERGY','MAIN_BEFORE_RESET'),cap=n('MAIN_CAP_VALUE');
 const singularityPeak=peak,energy=n('STAR_ENERGY'),mass=n('BH_UI_MASS'),dust=n('CF_DUST_GAIN'),dm=n('BH_F_DMGAIN'),origin=n('CF_ORIGIN_REWARD'),heat=n('LATE_HEAT');
 const link=(ref,label,key)=>ref(n(label),api.ref('combined|'+key));
 const amount=OGFormulaNotation.resourceAmount,resourceLink=(ref,kind,scope,key)=>ref(amount(kind,scope),api.ref('combined|'+key));
 // Each mode is one Boolean formula. Use the same scoped resource/statistic
 // vocabulary as the rest of the formula catalog, without intermediate named gates.
 if(id==='collapse'){
  const time=age('OR_COLLAPSE_ACTION');
  const gain=ref=>resourceLink(ref,'dust','OR_COLLAPSE_ACTION','dust:gain');
  const atKnee=ref=>'\\log_{10}\\left('+OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key)))+'\\right)\\ge '+link(ref,'SOURCE_COLLAPSE_KNEE','dust:soft-cap');
  // Display the trigger assuming the automation is enabled and available.
  // A ready Supernova still suppresses auto-collapse; this is a real priority rule.
  const mode=(key,conditions,ref,minAge=true)=>sc(label,key)+'=\\neg '+n('SOURCE_NOVA_AVAILABLE')+'\\land '+(minAge?time+'\\ge1\\,\\mathrm{s}\\land ':'')+conditions(ref);
  return api.definition('combined|automation:collapse',title,()=>[api.equationBlock({title,sectionLabel:title+' · '+t('SOURCE_SIMULATOR_SELECTED')+': '+t('SOURCE_RECOMMENDED_MODE'),lines:[
   api.semantic(ref=>mode('SOURCE_RECOMMENDED_MODE',r=>'\\bigl('+n('OR_ROUND')+'=0 \\lor ('+time+'\\ge10\\,\\mathrm{s} \\land '+gain(r)+'\\ge0.5\\times '+sc('OR_CUM_DUST','OR_COLLAPSE_ACTION')+') \\lor '+time+'\\ge300\\,\\mathrm{s} \\lor '+atKnee(r)+'\\bigr)',ref)),
   api.semantic(ref=>mode('SOURCE_IMMEDIATE_MODE',r=>'('+atKnee(r)+' \\lor '+time+'\\ge300\\,\\mathrm{s})',ref)),
   api.semantic(ref=>mode('SOURCE_GAIN_MODE',r=>gain(r)+'\\ge\\max(1,'+n('SOURCE_CONFIGURED_GAIN')+')',ref)),
   api.semantic(ref=>mode('SOURCE_INTERVAL_MODE',()=>time+'\\ge\\max(1\\,\\mathrm{s},'+n('SOURCE_CONFIGURED_INTERVAL')+')',ref,false))
  ],showDescription:false})]);
 }
 const spec={
  nova:()=>{
   const novaTime=age('SN_MANUAL_NOVA'),roundTime=age('OR_COLLAPSE_ACTION'),singTime=age('BH_UI_SINGULARITY'),record=n('MAIN_NOVA_RECORD_EXP'),next=n('SOURCE_NEXT_NOVA_RECORD'),count=sc('SN_NOVA_COUNT_LABEL','BH_UI_SINGULARITY');
   const effective=r=>'\\log_{10}('+OGFormulaNotation.effectiveRewardEnergy((v,k)=>r(v,api.ref(k)))+')',horizon=r=>'\\log_{10}('+r('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+')',novaCap=r=>link(r,'MAIN_CAP_VALUE','cap:value');
   const gain=r=>resourceLink(r,'cores','SN_MANUAL_NOVA','cores'),cumulative=sc('SN_TOTAL_NOVA_CORES','MAIN_GENESIS_CURRENT');
   const before=r=>'('+n('SN_NOVA_COUNT_LABEL')+'=0\\lor(\\neg('+roundTime+'<300\\,\\mathrm{s}\\land(0<'+next+'-'+effective(r)+'\\le3\\lor0<'+horizon(r)+'-'+effective(r)+'\\le3))\\land('+effective(r)+'\\ge'+novaCap(r)+'\\lor('+novaTime+'>20\\,\\mathrm{s}\\land('+gain(r)+'\\ge0.3\\times'+cumulative+'\\lor'+novaTime+'\\ge300\\,\\mathrm{s})))))';
   const localSing=sc('BH_UI_SINGULARITIES','MAIN_GENESIS_CURRENT'),sinceHorizon=age('SOURCE_AFTER_HORIZON_ARRIVAL'),sgEnabled=n('MAIN_SINGULARITY_SWITCH_ENABLED'),sgUnlocked=sc('SIM_AUTO_BH_SINGULARITY','SIM_INITIAL_UNLOCKED');
   const holdBefore=r=>'(0<'+horizon(r)+'-'+effective(r)+'\\le3\\lor('+effective(r)+'\\ge'+horizon(r)+'\\land('+localSing+'=0\\lor'+sinceHorizon+'<30\\,\\mathrm{s})))';
   const horValue=r=>r('\\mathrm{Double.MaxValue}',api.ref('combined|double:max')),sgRecommended=r=>link(r,'BH_UI_SINGULARITY_RECOMMENDED','automation:singularity');
   return {lines:[
    api.semantic(r=>next+'=\\min(\\{40,45,58,78,110,174,206,270,290,\\infty\\}\\cap('+r(record,api.ref('combined|nova-record'))+',\\infty])'),
    api.semantic(r=>sc('MAIN_NOVA_RECOMMENDATION','SOURCE_PRE_NOVA_CYCLE')+'=\\neg'+holdBefore(r)+'\\land'+before(r)),
    api.semantic(r=>sc('SIM_OPTIMAL_AUTO_NOVA','SOURCE_PRE_NOVA_CYCLE')+'='+novaTime+'\\ge1\\,\\mathrm{s}\\land(('+sgUnlocked+'\\land\\neg '+sgEnabled+')\\lor\\neg'+holdBefore(r)+')\\land'+before(r)),
    api.semantic(r=>sc('MAIN_NOVA_RECOMMENDATION','SOURCE_POST_NOVA_CYCLE')+'='+count+'<1\\land'+n('STAR_ENERGY')+'<'+horValue(r)+'\\land\\neg '+sgRecommended(r)+'\\land'+effective(r)+'\\ge'+novaCap(r)),
    api.semantic(r=>sc('SIM_OPTIMAL_AUTO_NOVA','SOURCE_POST_NOVA_CYCLE')+'='+count+'<1\\land'+effective(r)+'\\ge\\min('+novaCap(r)+','+horizon(r)+'-3)\\land(('+n('STAR_ENERGY')+'<'+horValue(r)+'\\land(\\neg '+sgEnabled+'\\lor\\neg '+sgRecommended(r)+'))\\lor('+n('STAR_ENERGY')+'\\ge'+horValue(r)+'\\land'+singTime+'\\le5\\,\\mathrm{s}))')
   ]};
  },
  singularity:()=>({lines:[
    api.semantic(ref=>n('BH_UI_SINGULARITY_RECOMMENDED')+'='+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\land(\\neg '+ref(n('BH_R1_8'),api.ref('IV|research:1:8'))+'\\lor'+n('BH_TOTAL_SINGULARITIES')+'=0\\lor'+resourceLink(ref,'dark','BH_UI_SINGULARITY','dark')+'\\ge0.3\\times'+sc('BH_TOTAL_DARK','MAIN_GENESIS_CURRENT')+'\\lor'+age('BH_UI_SINGULARITY')+'\\ge'+link(ref,'SOURCE_SINGULARITY_HINT_TIME','singularity:hint-time')+')'),
    api.semantic(ref=>sc(label,'SOURCE_RECOMMENDED_MODE')+'='+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\land'+age('BH_UI_SINGULARITY')+'\\ge1\\,\\mathrm{s}\\land('+sc('BH_UI_SINGULARITIES','MAIN_GENESIS_CURRENT')+'=0\\lor'+n('BH_UI_SINGULARITY_RECOMMENDED')+')')
  ]}),
  feed:()=>({lines:[
    api.semantic(ref=>n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge1\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1'),
    api.semantic(ref=>line(link(ref,'BH_F_SPIN','spin')+'<0.999\\quad('+n('SN_MANUAL_NOVA')+'_{'+n('SN_RECORD_NEW')+'})')),
    api.semantic(ref=>amount('cores','BH_UI_FEED')+'=0.1\\times'+amount('cores')+'_{'+n('SN_MANUAL_NOVA')+','+n('SN_RECORD_NEW')+'}')
  ],description:t('MAIN_AUTO_FEED_NOTE')}),
  burst:()=>({lines:[
    n('SIM_AUTO_BH_FAST_BURST')+':\\quad '+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1\\;\\land\\;'+n('BH_UI_RADIATION')+'\\ge1',
    n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge3\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1',
    line(n('BH_UI_RADIATION')+'\\ge30'),
    sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'
  ],description:t('MAIN_AUTO_BURST_NOTE')}),
  genesis:()=>({lines:[api.semantic(ref=>sc('LATE_AUTO_GENESIS','SOURCE_IMMEDIATE_MODE')+'='+sc('MAIN_MAX_ENERGY','MAIN_GENESIS_CURRENT')+'\\ge'+n('STAR_ENERGY')+'_{'+link(ref,'LATE_REQUIREMENT','requirement')+'}')]}),
  freeze:()=>{
   const real=scope=>sc('BH_F_REAL',scope),cycle='\\max(60,'+real('LATE_FREEZE')+')',eta=n('BH_F_REAL')+'_{'+n('MAIN_GENESIS_NEXT')+','+n('SOURCE_REMAINING')+'}',sweetRung=n('SOURCE_FREEZE_BEST_RUNG'),rung=n('LATE_RUNG');
   const prior=real('SOURCE_LAST_GENESIS_TIME'),current=real('MAIN_GENESIS_CURRENT');
   const first=api.semantic(ref=>eta+'=\\max(60,1.2\\max\\left(60,\\begin{cases}'+prior+',&'+prior+'>0\\\\'+current+',&'+prior+'=0\\end{cases}\\right)-'+current+')');
   const second=api.semantic(ref=>sweetRung+'\\leftarrow '+rung+'\\quad\\text{'+t('SOURCE_FIRST_SATISFIED')+'}\\quad '+resourceLink(ref,'heat','LATE_FREEZE','heat')+'\\ge1\\,\\land\\,\\frac{'+resourceLink(ref,'heat','SOURCE_NEXT_RUNG','heat')+'}{'+cycle+'+'+eta+'}\\le\\frac{'+resourceLink(ref,'heat','LATE_FREEZE','heat')+'}{'+cycle+'}');
   const best=api.semantic(ref=>n('LATE_FREEZE_READY')+'=('+rung+'='+sweetRung+')');
   const passed=api.semantic(ref=>n('LATE_FREEZE_PASSED')+'=('+sweetRung+'\\ge0\\land '+rung+'>'+sweetRung+')');
   const third=api.semantic(ref=>sc('LATE_AUTO_FREEZE','LATE_FREEZE_READY')+'='+n('LATE_FREEZE_READY')+'\\lor '+n('LATE_FREEZE_PASSED'));
   return {lines:[first,second,best,passed,third]};
  },

 }[id]();
 return api.definition('combined|automation:'+id,title,()=>[api.equationBlock({title,sectionLabel:id==='freeze'?title+'（'+t('LATE_FREEZE_READY')+'）':title,...spec,lines:spec.lines,showDescription:false})]);
}


OGFormulaModules.registerVariable({key:'combined|singularity:hint-time',attachTo:'combined|automation:singularity',factory:api=>{
 const title=t('SOURCE_SINGULARITY_HINT_TIME'),count=()=>api.tex(t('LATE_GENESIS_COUNT'));
 return api.definition('combined|singularity:hint-time',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>api.tex(title)+'=\\begin{cases}45\\,\\mathrm{s},&'+count(ref)+'<50\\\\2\\,\\mathrm{s},&'+count(ref)+'\\ge50\\end{cases}')]})]);
}});

for(const id of ['collapse','nova','singularity','feed','burst','genesis','freeze']){
 OGFormulaModules.registerDefinition({key:'combined|automation:'+id,factory:api=>automation(id,api)});
}
})();
