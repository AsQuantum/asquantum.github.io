/* Convert catalogue records to explicit sources before rendering. */
(function(){
'use strict';
const mainOrbitScopes=Object.freeze({
 'III|anomaly:1':[0,1,2,3],
 'I|upgrade:6':[4,5,6,7],
 'II|star24':[6,7],
 'V|relic:7':[0,1,2,3],
 'V|relic:9':[4,5,6,7],
 'VI|object:1:1':[2],
 'VI|object:1:6':[2],
 'VI|object:1:7':[1],
 'VI|object:2:6':[7],
 'VI|object:1:5':[2],
 'VI|object:2:4':[7]
});
function orbitScope(item){
 const key=item.era+'|'+item.group;
 const ids=mainOrbitScopes[key]??(key.startsWith('V|relic:')?OGRelicEffects.orbitScope(Number(key.split(':')[1])):null);
 if(ids)return {ids,label:ids.map(orbitName).join(' · ')};
 return null;
}
// Canonical sources choose an explicit effect ID/scope. For older catalogue
// records with no structured effect, use the original rule as display data.
function effectSource(api,item,scope){
 const orbit=orbitScope(item),raw=()=>OGCombinedFormulas.factorEffect(item)||'';
 const rule=()=>scope==='auto-click'&&item.group==='element:Cu'?'+'+t('CF_CURRENT_LEVEL'):orbit?raw().split(' · ')[0]:raw();
 if(item.term==='power')return api.source({...item,target:api.ref('combined|term:power'),rule});
 const effects=api.effects(item.era,item.group),selected=item.effectId?effects.find(x=>x.id===item.effectId):effects.find(x=>x.scope===scope)??(effects.length===1?effects[0]:null);
 let preview=selected?.rhs;
 if(!preview&&item.era==='III'&&item.group.startsWith('element:')){
  const symbol=item.group.slice(8),values=OGOrbitalFormulas.elementEffects(symbol);
  const value=values.length===1?values[0]:symbol==='Li'?values[scope==='overdrive-decay'?1:0]:null;
  if(value){
   const normalized=scope==='auto-click'&&symbol==='Cu'?api.elementLevel(symbol):api.elementTex(symbol,value.value.replaceAll(api.tex(t('SN_RECORD')),api.tex(t('MAIN_NOVA_RECORD_EXP'))));
   preview=/^[+−-]/.test(rule())?rule()[0]+normalized:normalized;
  }
  else if(['Fe','Au','U'].includes(symbol)){
   const record=OG_NOVA_ELEMENTS.find(e=>e.symbol===symbol);
   if(record?.formula)preview=api.elementTex(symbol,record.formula.replace(/L/g,api.elementLevel(symbol)));
  }
 }
 if(item.era==='II'&&item.group==='star16')preview='\\min(10,1+\\frac{'+api.tex(t('OR_FORMULA_TERMS_23'))+'_{'+api.tex(t('MAIN_MAJOR_RESET'))+'}}{60})';
 return api.source({...item,rule,orbitScope:orbit,previewTex:preview??item.previewTex,effectId:selected?.id??item.effectId});
}
globalThis.OGFormulaCatalogSource=Object.freeze({create:effectSource,orbitScope});
})();
