/* Canonical observation and relic aggregates. Every row has a stable source. */
(function(){
'use strict';
function aggregate(api,id,label,base,sources,additive=false){
 const title=t(label),key='combined|collection:'+id;
 const items=sources.map(([era,group,name,scope,effectId,previewTex])=>{
  const target=api.ref(era+'|'+group),effects=api.effects(era,group);
  const selected=effectId?effects.find(e=>e.id===effectId):group.startsWith('probe:destination:')?effects[0]:effects.find(e=>e.scope===id||(id==='rare-observation'&&e.scope==='rareObservation')||(id==='relic-luck'&&e.scope==='luck'));
  const effect=selected??(!effectId&&effects.length===1?effects[0]:null);
  return api.source({era,group,target,category:target.category,title:()=> (name?t(name):target.title)+(scope?' · '+scope:''),
   effectId:effect?.id,rule:effect?.rhs??previewTex??'',previewTex:effect?.rhs??previewTex});
 });
 return api.aggregate({key,title,base,operation:additive?'add':'multiply',items});
}
function collection(id,api){
 const mt=k=>api.tex(t(k)),mainCollectionFormula=(...args)=>aggregate(api,...args);
 const tree=i=>['V','origin-tree:EXPLORE:'+i],relic=i=>['V','relic:'+i],
 obj=(c,i)=>['VI','object:'+c+':'+i],nature=i=>['VI','nature:'+i],rank=i=>['VI','probe:rank:'+i],
 law=i=>['VII','law:'+i],probe=kind=>OGLateEraData.probeEffects.flatMap((v,i)=>v===kind?[['VI','probe:destination:'+i]]:[]),
 set=(i,j,kind)=>['V','relic-set:'+i,'LATE_RELIC_SET_'+i,(2*(j+1))+t('MAIN_SET_PIECES'),'V|relic-set:'+i+'|set:'+j+':'+kind];
 if(id==='observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_observation',mt('MAIN_BASE_OBSERVATION'),[
 tree(0),tree(4),relic(42),relic(45),set(7,0,'observation'),set(7,2,'observation'),nature(0),nature(5),obj(2,5),obj(4,5),...probe('obs'),rank(3),law(8),['X','vacuum:4']]);
 if(id==='rare-observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_rareObservation',mt('MAIN_BASE_RARE_OBSERVATION'),[
 tree(7),relic(44),relic(47),set(7,1,'rareObservation'),obj(3,1),...probe('rare'),law(8)]);
 if(id==='relic-speed')return mainCollectionFormula(id,'MAIN_RELIC_SPEED',mt('MAIN_BASE_RELIC_SPEED'),[tree(6),nature(4),...probe('relic'),rank(1)]);
 if(id==='relic-max-level')return mainCollectionFormula(id,'CF_RELIC_MAX_LEVEL','5',[tree(8),rank(2),['VI','combo:7'],law(7),['VIII','heavy:Lv',null,null,null,'+1'],['X','vacuum:3']],true);
 if(id==='relic-options')return mainCollectionFormula(id,'MAIN_RELIC_OPTIONS','3',[tree(1),law(9)],true);
 if(id==='relic-luck')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_luck',mt('MAIN_BASE_RELIC_LUCK'),[tree(3),relic(37),set(6,1,'luck'),law(9)],true);
 return null;
}

for(const id of ['observation','rare-observation','relic-speed','relic-max-level','relic-options','relic-luck']){
 OGFormulaModules.registerDefinition({key:'combined|collection:'+id,factory:api=>collection(id,api)});
}
})();
