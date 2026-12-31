/* VII heat and threshold: stable named dependencies, explicit source sheets. */
(function(){
'use strict';
for(const [key,target] of [['combined|heat|sheet:0','combined|heat:gain'],['combined|heat|sheet:1','combined|heat:required']])OGFormulaModules.registerAlias({key,target});
for(const kind of ['gain','required']){
 OGFormulaModules.registerDefinition({key:'combined|heat:'+kind,factory:api=>{
  const threshold=kind==='required',title=t(threshold?'MAIN_FREEZE_REQUIRED':'LATE_HEAT_PER_RUNG');
  const items=OGCombinedFormulas.freezeSources()[kind].map(item=>{
   const effects=api.effects(item.era,item.group);
   const effect=item.effectId?effects.find(e=>e.id===item.effectId):threshold&&item.era==='VII'&&item.group==='law:5'?effects.find(e=>e.scope==='freeze-required-rung'):effects.length===1?effects[0]:null;
   return api.source({...item,rule:()=>OGCombinedFormulas.factorEffect(item),previewTex:effect?.rhs,effectId:effect?.id??item.effectId});
  });
  return api.aggregate({key:'combined|heat:'+kind,title,operation:threshold?'add':'multiply',base:threshold?'60':'1',formulaTex:threshold?api.tex(title)+'=\\max(1,60+\\cdots)':undefined,items});
 }});
}
OGFormulaModules.registerDefinition({key:'combined|heat',factory:api=>{
 const n=k=>api.tex(t(k)),title=t('CF_HEAT_GAIN');
 return api.definition('combined|heat',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('LATE_HEAT')+'_{'+n('LATE_FREEZE')+'}=\\begin{cases}0,&'+n('LATE_RUNG')+'<'+ref(n('MAIN_FREEZE_REQUIRED'),api.ref('combined|heat:required'))+'\\\\30,&'+n('LATE_FREEZE_COUNT')+'=0\\\\\\left\\lfloor('+n('LATE_RUNG')+'-'+ref(n('MAIN_FREEZE_REQUIRED'),api.ref('combined|heat:required'))+'+1)\\times '+ref(n('LATE_HEAT_PER_RUNG'),api.ref('combined|heat:gain'))+'\\right\\rfloor,&'+n('LATE_FREEZE_COUNT')+'>0\\end{cases}')
 ]})]);
}});
})();
