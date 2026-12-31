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
 if(id==='observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_observation','1',[
 tree(0),tree(4),relic(42),relic(45),set(7,0,'observation'),set(7,2,'observation'),nature(0),nature(5),obj(2,5),obj(4,5),...probe('obs'),rank(3),law(8),['X','vacuum:4'],['X','rewrite:observation']]);
 if(id==='rare-observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_rareObservation','1',[
 tree(7),relic(44),relic(47),set(7,1,'rareObservation'),obj(3,1),...probe('rare'),law(8)]);
 if(id==='relic-speed')return mainCollectionFormula(id,'MAIN_RELIC_SPEED','1',[tree(6),nature(4),...probe('relic'),rank(1)]);
 if(id==='relic-max-level')return mainCollectionFormula(id,'CF_RELIC_MAX_LEVEL','5',[tree(8),rank(2),['VI','combo:7'],law(7),['VIII','heavy:Lv',null,null,null,'+1'],['X','vacuum:3']],true);
 if(id==='relic-options')return mainCollectionFormula(id,'MAIN_RELIC_OPTIONS','3',[tree(1),law(9)],true);
 if(id==='relic-luck')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_luck','0',[tree(3),relic(37),set(6,1,'luck'),law(9)],true);
 return null;
}

OGFormulaModules.registerDefinition({key:'combined|observation:chance',factory:api=>{
 const title=t('SOURCE_OBSERVATION_CHANCE'),n=k=>api.tex(t(k)),data=OGSourceObservation.data.codex;
 const observation=ref=>ref(n('LATE_RELIC_EFFECT_observation'),api.ref('combined|collection:observation'));
 const rare=ref=>ref(n('LATE_RELIC_EFFECT_rareObservation'),api.ref('combined|collection:rare-observation'));
 const base=n('MAIN_BASE_OBSERVATION'),hour=api.tex('('+t('HIGH_RUNG_HOUR')+')'),k=n('SOURCE_OBSERVATION_RARITY'),vol=n('LATE_CATALOG_BOOK'),rate=base+'_{'+vol+','+k+'}'+hour;
 const row=(v,values)=>base+'_{'+v+','+k+'}'+hour+'=\\begin{cases}'+values.map((x,i)=>x+ ',&'+n('LATE_RARITY_'+i)).join('\\\\')+'\\end{cases}';
 return api.definition('combined|observation:chance',title,()=>[api.equationBlock({title,lines:[
  row('I',data.rate),row('II-V',data.v2Rate),
  api.semantic(ref=>'P_{'+n('SOURCE_OBSERVATION_SINGLE')+'}='+ '\\min\\left(1,\\frac{1}{'+(3600/data.rollSec)+'}\\times '+rate+'\\times '+observation(ref)+'\\times\\begin{cases}'+rare(ref)+'\\times '+n('SOURCE_TRANSIENT_BOOST_FACTOR')+ ',&'+n('LATE_RARITY_2')+'\\lor '+n('LATE_RARITY_3')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}\\times\\begin{cases}'+data.v2Aim+',&'+n('SOURCE_OBSERVATION_AIM')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}\\right)'),
  api.semantic(ref=>n('SOURCE_TRANSIENT_BOOST_FACTOR')+'=\\begin{cases}'+n('SOURCE_TRANSIENT_BOOST')+',&'+n('SOURCE_TRANSIENT_ACTIVE_BOOST')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:discovery-cap',factory:api=>{
 const title=t('CF_RELIC_DISCOVERY_CAP'),n=k=>api.tex(t(k));
 return api.definition('combined|relic:discovery-cap',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('CF_RELIC_DISCOVERY_CAP')+'=\\max(6,\\begin{cases}12,&'+ref(n('ELEMENT_LV_NAME'),api.ref('VIII|heavy:Lv'))+'\\;'+n('MAIN_HEAVY_COMPLETED')+'\\land\\neg '+n('LATE_PRIMORDIAL')+'\\\\0,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases})')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:interval',factory:api=>{
 const title=t('SOURCE_RELIC_INTERVAL'),n=k=>api.tex(t(k));
 return api.definition('combined|relic:interval',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('SOURCE_RELIC_INTERVAL')+'=\\frac{3600\\,s}{'+ref(n('MAIN_RELIC_SPEED'),api.ref('combined|collection:relic-speed'))+'}')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:offers',factory:api=>{
 const title=t('CF_RELIC_MECHANICS'),n=k=>api.tex(t(k)),b=OGSourceRelicOffers.data.balance;
 const game=n('OR_FORMULA_TERMS_23'),found=n('LATE_RELIC_FOUND'),next=n('SOURCE_RELIC_NEXT_TIME'),wait=n('SOURCE_RELIC_WAITING'),weight=n('SOURCE_RELIC_WEIGHT'),r=n('SOURCE_OBSERVATION_RARITY'),level=n('LATE_RELIC_LEVEL'),pool=n('SOURCE_RELIC_POOL'),delivered=n('SOURCE_RELIC_DELIVERED'),candidate=n('SOURCE_RELIC_CANDIDATES'),selected=n('SOURCE_RELIC_SELECTED'),score=n('SOURCE_RELIC_SCORE'),before=n('SOURCE_RELIC_BEFORE'),after=n('SOURCE_RELIC_AFTER'),mode=n('SOURCE_RELIC_AUTO_MODE');
 const interval=ref=>ref(n('SOURCE_RELIC_INTERVAL'),api.ref('combined|relic:interval')),speed=ref=>ref(n('MAIN_RELIC_SPEED'),api.ref('combined|collection:relic-speed')),luck=ref=>ref(n('LATE_RELIC_EFFECT_luck'),api.ref('combined|collection:relic-luck')),choices=ref=>ref(n('MAIN_RELIC_OPTIONS'),api.ref('combined|collection:relic-options')),cap=ref=>ref(n('CF_RELIC_DISCOVERY_CAP'),api.ref('combined|relic:discovery-cap')),maxLevel=ref=>ref(n('CF_RELIC_MAX_LEVEL'),api.ref('combined|collection:relic-max-level')),intuition=ref=>ref(n('LATE_INHERIT_11'),api.ref('V|origin-tree:INHERIT:11')),gift=ref=>ref(n('LATE_NATURE_9'),api.ref('VI|nature:9')),fl=ref=>ref(n('ELEMENT_FL_NAME'),api.ref('VIII|heavy:Fl'));
 const sub=(v,k)=>v+'_{'+k+'}',old=v=>sub(v,before),now=v=>sub(v,after);
 const block=(label,lines)=>api.equationBlock({title:t(label),sectionLabel:t(label),lines,showDescription:false});
 return api.definition('combined|relic:offers',title,()=>[
  block('LATE_RELIC_FOUND',[
   api.semantic(ref=>interval(ref)+'=\\frac{3600\\,s}{'+speed(ref)+'}'),
   sub(found,n('SOURCE_RELIC_FIRST_GENESIS'))+'=1',
   api.semantic(ref=>now(found)+'=\\begin{cases}\\min\\left('+cap(ref)+','+old(found)+'+\\left\\lfloor\\frac{\\Delta '+game+'+'+interval(ref)+'-'+old(next)+'}{'+interval(ref)+'}\\right\\rfloor\\right),&'+old(found)+'<'+cap(ref)+'\\land '+n('LATE_GENESIS_COUNT')+'>0\\\\'+old(found)+',&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'),
   api.semantic(ref=>now(next)+'=\\begin{cases}'+interval(ref)+'-\\operatorname{mod}(\\Delta '+game+'+'+interval(ref)+'-'+old(next)+','+interval(ref)+'),&'+now(found)+'<'+cap(ref)+'\\\\\\text{'+t('SOURCE_RELIC_STOP')+'},&'+now(found)+'\\ge'+cap(ref)+'\\end{cases}'),
   api.semantic(ref=>sub(found,n('SOURCE_RELIC_TRANSIENT_OBSERVED'))+'=\\min('+cap(ref)+','+old(found)+'+1),\\quad '+fl(ref)+'\\;'+n('MAIN_HEAVY_COMPLETED')),
   api.semantic(ref=>sub(found,n('SOURCE_RELIC_PATROL_COMPLETE'))+'=\\min('+cap(ref)+','+old(found)+'+1),\\quad '+ref(n('SOURCE_RELIC_PATROL_COMPLETE'),api.ref('combined|catalog:VI:probe')))
  ]),
  block('LATE_GENESIS',[
   api.semantic(ref=>sub(found,n('LATE_GENESIS'))+'='+old(found)+'+\\begin{cases}1,&'+gift(ref)+'\\land '+game+'_{'+n('LATE_GENESIS')+'}\\ge60\\,s\\\\0,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'),
   delivered+'\\le\\min('+sub(found,n('LATE_GENESIS'))+','+b.maxWaiting+'-'+old(wait)+')',
   now(found)+'='+sub(found,n('LATE_GENESIS'))+'-'+delivered,
   now(wait)+'='+old(wait)+'+'+delivered
  ]),
  block('LATE_RELIC_ALTAR',[
   api.semantic(ref=>pool+'=\\{i\\in '+n('SOURCE_RELIC_VISIBLE_POOL')+'\\mid '+level+'_i<'+maxLevel(ref)+'\\}'),
   api.semantic(ref=>n('SOURCE_RELIC_DRAW_COUNT')+'=\\min(5,'+choices(ref)+',|'+pool+'|)'),
   api.semantic(ref=>weight+'=\\begin{cases}60,&'+n('LATE_RARITY_0')+'\\\\30\\times1.5^{'+luck(ref)+'},&'+n('LATE_RARITY_2')+'\\\\10\\times1.5^{2\\times'+luck(ref)+'},&'+n('LATE_RARITY_3')+'\\end{cases}'),
   'P_{i}=\\frac{'+weight+'_i}{\\sum_{j\\in'+pool+'}'+weight+'_j}',
   now(pool)+'='+old(pool)+'\\setminus\\{i\\}',
   api.semantic(ref=>selected+'=\\begin{cases}'+n('SOURCE_RELIC_MANUAL_PICK')+',&'+mode+'='+n('SOURCE_RELIC_OFF')+'\\\\i\\sim\\mathrm{Uniform}('+candidate+'),&'+mode+'='+n('SOURCE_RELIC_ON')+'\\land\\neg '+intuition(ref)+'\\\\\\operatorname*{argmax}_{i\\in'+candidate+'}'+score+'_i,&'+mode+'='+n('SOURCE_RELIC_ON')+'\\land '+intuition(ref)+'\\end{cases}'),
   api.semantic(ref=>ref(score,api.ref('V|origin-tree:INHERIT:11'))+'=\\begin{cases}10,&'+level+'=0\\\\0,&'+level+'>0\\end{cases}+2\\times '+n('SOURCE_RELIC_SET_OWNED')+'+5\\times '+r+'-'+level),
   r+'=\\begin{cases}0,&'+n('LATE_RARITY_0')+'\\\\1,&'+n('LATE_RARITY_2')+'\\\\2,&'+n('LATE_RARITY_3')+'\\end{cases}',
   sub(level,selected+','+after)+'='+sub(level,selected+','+before)+'+1',
   now(wait)+'='+old(wait)+'-1'
  ])
 ]);
}});
for(const id of ['observation','rare-observation','relic-speed','relic-max-level','relic-options','relic-luck']){
 OGFormulaModules.registerDefinition({key:'combined|collection:'+id,factory:api=>collection(id,api)});
}
})();
