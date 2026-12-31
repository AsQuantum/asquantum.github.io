/* I/II production multipliers. The effect catalogue supplies sources only. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const term=(api,id)=>api.ref('combined|term:'+id),label=id=>id==='overdrive'?t('OR_FORMULA_OVERDRIVE'):OGCombinedFormulas.termName(id);
const items=id=>OGCombinedFormulas.energyTerms().find(x=>x.id===id).factorSections.flatMap(s=>s.items);
const tr=(api,ref,id)=>ref(api.tex(id==='production'?t('MAIN_ENERGY_OUTPUT'):label(id)),term(api,id));
const identity=x=>x;
for(const [key,target] of [
 ['combined|term:well|sheet:0','combined|well:per-level'],
 ['combined|term:mass|sheet:0','combined|mass:effect-exponent'],
 ['combined|term:chain','combined|orbit-mechanism']
])R.registerAlias({key,target});
for(const [id,key,scope,base,operation] of [
 ['all',null,'all-orbits','1','multiply'],['specific',null,'specific-output','1','multiply'],
 ['specificSpeed',null,'specific-speed','1','multiply'],
 ['conjCharge',null,'syzygyCharge','45\\,\\mathrm{s}','multiply'],
 ['conjDuration',null,'syzygyDuration','8\\,\\mathrm{s}','add'],
 ['overdriveLimit','MAIN_OVERDRIVE_LIMIT','overdrive-limit','0.1','add'],
 ['overdriveDecay',null,'overdrive-decay','0.25','multiply'],
 ['auto',null,'auto-click','0','add'],['click',null,'click','1','multiply']
]){
 define('term:'+id,api=>api.aggregate({key:'combined|term:'+id,title:key?t(key):label(id),base,operation,items:items(id).map(x=>source(api,x,scope))}));
}
// Dark research energy is a separate factor: the trial disables this
// factor rather than the complete energy output or mass effect.
const energyResearch=x=>x.era==='IV'&&x.group.startsWith('research:');
// Energy-only mechanisms are source rows of energy output, not siblings
// of the total multiplier. Each mechanism keeps its own canonical definition.
define('term:production',api=>{
 const title=t('MAIN_ENERGY_OUTPUT'),target=api.ref('combined|term:research-energy');
 const rows=items('production').filter(x=>!energyResearch(x)).map(x=>source(api,x,'energy'));
 const mechanism=(era,id,previewTex,category='')=>api.source({era,group:'term:'+id,title:()=>label(id),category,rule:'',target:term(api,id),previewTex});
 return api.aggregate({key:'combined|term:production',title,items:[...rows,
  mechanism('I','conjEnergy','(3+\\cdots)\\times\\cdots'),
  mechanism('II','dust',resourceBoostRhs(api,identity,'dust'),'OR_COLLAPSE_ACTION'),
  mechanism('III','core',resourceBoostRhs(api,identity,'core'),'SN_MANUAL_NOVA'),
  mechanism('IV','mass',massEffectRhs(api,identity)),
  api.source({era:'IV',group:'term:research-energy',title:()=>t('ES_RESEARCH'),category:'',rule:'',target,previewTex:n(api,'ES_RESEARCH')+'_{'+n(api,'MAIN_ENERGY_OUTPUT')+'}'})
 ]});
});
define('term:research-energy',api=>{
 const title=t('ES_RESEARCH')+' · '+t('MAIN_ENERGY_OUTPUT'),lhs=n(api,'ES_RESEARCH')+'_{'+n(api,'MAIN_ENERGY_OUTPUT')+'}';
 const rows=items('production').filter(energyResearch);
 return api.definition('combined|term:research-energy',title,()=>[api.equationBlock({title,
  lines:[api.semantic(ref=>lhs+'=(1\\times\\cdots)^{'+ref(n(api,'BH_TRIAL_2'),api.ref('IV|item:trial:2'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}}')],
  sheets:[api.sourceSheet({items:rows.map(x=>source(api,x,'energy'))})]
 })]);
});
define('tier:base',api=>{
 const title=t('OR_FORMULA_TERMS_8'),rows=items('tier');
 return api.definition('combined|tier:base',title,()=>[api.equationBlock({title,sheets:[api.sourceSheet({
  title,formulaTex:n(api,'OR_FORMULA_TERMS_8')+'=1+(1+\\cdots)\\times '+n(api,'SN_A6')+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}',
  items:rows.filter(x=>x.condition!=='GAME_ACTIVE').map(x=>source(api,x,'tier'))
 })],directRules:rows.filter(x=>x.condition==='GAME_ACTIVE').map(x=>source(api,x,'tier')),links:[{name:t('SN_A6'),target:api.ref('III|anomaly:6')}]})]);
});
define('term:tier',api=>{
 const title=label('tier'),scope='_{'+n(api,'OR_ORBIT_SHORT')+'}';
 return api.definition('combined|term:tier',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+scope+'='+ref(n(api,'OR_FORMULA_TERMS_8'),api.ref('combined|tier:base'))+'^{'+ref('\\lfloor\\frac{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+scope+'}{10}\\rfloor',api.ref('combined|tier:level'))+'}')
 ]})]);
});
function resourceBoostRhs(api,ref,id){
 const dust=id==='dust',key=dust?'STAR_DUST':'MAIN_CORES';
 const exponent=dust?ref(n(api,'SN_STARDUST_EXPONENT'),api.ref('combined|dust:exponent')):'0.3';
 return '(1+'+n(api,key)+')^{'+exponent+'}';
}
for(const id of ['dust','core']){
 define('term:'+id,api=>{
  const title=label(id);
  return {...api.definition('combined|term:'+id,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>api.tex(title)+'='+resourceBoostRhs(api,ref,id))
  ]})]),locate:['card',id==='dust'?'orbCollapseDustBoost':'snBoost']};
 });
}
define('well:per-level',api=>api.aggregate({key:'combined|well:per-level',title:t('MAIN_WELL_PER_LEVEL'),base:'0.06',operation:'add',items:items('well').filter(x=>x.condition!=='GAME_ACTIVE').map(x=>source(api,x,'well'))}));
define('well-price-growth',api=>{
 const title=t('OR_FORMULA_TERMS_12');
 return api.definition('combined|well-price-growth',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'OR_FORMULA_TERMS_12')+'=10\\times'+ref(api.tex(starName(27)),api.ref('II|star27')))
 ]})]);
});
function wellRhs(api,ref){return '1+'+ref(n(api,'SN_A0'),api.ref('III|anomaly:0'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}\\times'+ref(n(api,'MAIN_WELL_PER_LEVEL'),api.ref('combined|well:per-level'))+'\\times'+n(api,'OR_FORMULA_TERMS_22');}
define('term:well',api=>{
 const title=label('well'),name=n(api,'OR_GRAVITY')+'_{'+n(api,'LATE_RELIC_EFFECT_orbitSpeed')+'}';
 return {...api.definition('combined|term:well',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>name+'='+wellRhs(api,ref)),
  api.semantic(ref=>n(api,'MAIN_WELL_PRICE')+'=1000\\times'+ref(n(api,'OR_FORMULA_TERMS_12'),api.ref('combined|well-price-growth'))+'^{'+n(api,'OR_FORMULA_TERMS_22')+'}')
 ]})]),referenceTex:name};
});
// Display the game attributes, not the runtime activation switch.
const conjunctionSpeedRhs=(api,ref)=>'1.25+'+ref(api.tex(starName(5)),api.ref('II|star5'));
define('term:conjEnergy',api=>{
 const title=label('conj'),rows=items('conj'),factors=rows.filter(x=>x.group!=='star1');
 return api.definition('combined|term:conjEnergy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=(3+'+ref(api.tex(starName(1)),api.ref('II|star1'))+')\\times(\\cdots)')
 ],sheets:[api.sourceSheet({items:factors.map(x=>{
  const item=source(api,x,'syzygy');
  return x.era==='A'?{...item,target:api.ref('combined|'+x.group)}:item;
 })})]})]);
});
define('term:conjSpeed',api=>{
 const title=label('conjSpeed');
 return api.definition('combined|term:conjSpeed',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+conjunctionSpeedRhs(api,ref))
 ]})]);
});
define('term:conj',api=>{
 const title=t('OR_SYZYGY');
 return api.definition('combined|term:conj',title,()=>[api.references(title,[term(api,'conjEnergy'),term(api,'conjSpeed'),term(api,'conjCharge'),term(api,'conjDuration')])]);
});
// Two operations on the same overdrive state. The base multiplier is 1.
function overdriveOperations(api,ref){
 const over=n(api,'OR_FORMULA_OVERDRIVE'),level=n(api,'OF_OVERDRIVE_CHARGE'),cap=ref(n(api,'MAIN_OVERDRIVE_LIMIT'),term(api,'overdriveLimit')),
 charge=ref(n(api,'OF_TOUCH_CHARGE'),api.ref('combined|overdrive:charge-per-touch')),
 decay=ref(n(api,'OR_EFFECT_DECAY'),term(api,'overdriveDecay'));
 return [
 over+'=1+'+level+'\\times '+cap,
 level+'\\leftarrow\\min(1,'+level+'+'+charge+')\\quad('+n(api,'MAIN_CORE_TOUCH')+')',
 level+'\\leftarrow\\max(0,\\min(1,'+level+'+'+charge+'\\times '+tr(api,ref,'auto')+'\\times 0.05)-'+decay+'\\times 0.05)',
 over+'=1\\quad('+ref(n(api,'SN_A3'),api.ref('III|anomaly:3'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}=0)'
 ];
}
define('term:overdrive',api=>{
 const title=t('OR_FORMULA_OVERDRIVE');
 return api.definition('combined|term:overdrive',title,()=>[api.equationBlock({title,lines:[0,1,2,3].map(i=>api.semantic(ref=>overdriveOperations(api,ref)[i]))})]);
});
define('term:revolution',api=>{
 const title=label('revolution'),mechanism=(id,target,previewTex)=>api.source({era:'I',group:'term:'+id,term:id,title:()=>label(id),category:'',rule:'',target,previewTex});
 return api.aggregate({key:'combined|term:revolution',title,items:[
  mechanism('well',term(api,'well'),wellRhs(api,identity)),
  mechanism('conjSpeed',term(api,'conjSpeed'),conjunctionSpeedRhs(api,identity)),
  mechanism('overdrive',term(api,'overdrive'),n(api,'OR_FORMULA_OVERDRIVE')),
  ...items('revolution').map(x=>source(api,x,'revolution'))
 ]});
});
// Keep the mechanism directory separate from the individual quantities.
const pulseRate=(api,key)=>n(api,key)+'_{'+n(api,'OR_ENERGY_S')+'}';
define('pulse:base',api=>{
 const title=t('MAIN_CORE_PULSE')+'（'+t('OR_ENERGY_S')+'）';
 return api.definition('combined|pulse:base',title,()=>[api.equationBlock({title,lines:[pulseRate(api,'MAIN_CORE_PULSE')+'=1']})]);
});
define('pulse:auto',api=>{
 const title=t('MAIN_AUTO_CLICK_OUTPUT')+'（'+t('OR_ENERGY_S')+'）';
 return api.definition('combined|pulse:auto',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>pulseRate(api,'MAIN_AUTO_CLICK_OUTPUT')+'='+tr(api,ref,'auto')+'\\times '+tr(api,ref,'touch')+'\\times '+tr(api,ref,'click'))
 ]})]);
});
define('pulse:combined',api=>{
 const title=t('OR_CORE_PULSE_AUTO_CLICK');
 return api.definition('combined|pulse:combined',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'OR_CORE_PULSE_AUTO_CLICK')+'=('+ref(pulseRate(api,'MAIN_CORE_PULSE'),api.ref('combined|pulse:base'))+'+'+ref(pulseRate(api,'MAIN_AUTO_CLICK_OUTPUT'),api.ref('combined|pulse:auto'))+')\\times '+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow')))
 ]})]);
});
define('pulse:manual',api=>{
 const title=t('MAIN_MANUAL_CLICK');
 return api.definition('combined|pulse:manual',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_MANUAL_CLICK')+'='+tr(api,ref,'touch')+'\\times '+tr(api,ref,'click')+'\\quad('+n(api,'MAIN_MANUAL_CLICK_LIMIT')+')')
 ]})]);
});
define('term:pulse',api=>{
 const title=t('OR_OVERDRIVE');
 return api.definition('combined|term:pulse',title,()=>[api.references(title,[
  api.ref('combined|pulse:combined'),api.ref('combined|pulse:manual'),{...term(api,'overdrive'),title:t('OR_FORMULA_OVERDRIVE')}
 ])]);
});
define('term:touch',api=>{
 const title=label('touch');
 return api.definition('combined|term:touch',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=\\max(1,0.005\\times (1+'+ref(api.tex(orbitName(0)),api.ref('orbit-chain|0|count'))+'\\times '+tr(api,ref,'total')+'_{'+api.tex(orbitName(0))+'}\\times '+ref(n(api,'OR_REVOLUTION'),term(api,'frequency'))+'_{'+api.tex(orbitName(0))+'} / '+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'))')
 ]})]);
});
define('mass:effect-exponent',api=>api.aggregate({key:'combined|mass:effect-exponent',title:t('CF_MASS_EFFECT_EXP'),items:items('mass').map(x=>source(api,x.group==='research:1:10'?{...x,rule:'×1.25'}:x,'mass-effect-exponent'))}));
function massEffectRhs(api,ref){return ref(n(api,'BH_UI_MASS'),api.ref('combined|mass'))+'^{'+ref(n(api,'CF_MASS_EFFECT_EXP'),api.ref('combined|mass:effect-exponent'))+'}';}
define('term:mass',api=>{
 const title=label('mass');
 return api.definition('combined|term:mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+massEffectRhs(api,ref))
 ]})]);
});
define('orbit:limit',api=>{
 const title=t('OR_FORMULA_TERMS_13'),n0=k=>n(api,k);
 return api.definition('combined|orbit:limit',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=\\min('+ref(n0('SN_A1'),api.ref('III|anomaly:1'))+'_{'+n0('SN_CHALLENGE_PARAMETER')+'},\\max(6,6+['+ref(api.tex(starName(0)),api.ref('II|star0'))+'],6+2\\times ['+ref(api.tex(starName(17)),api.ref('II|star17'))+']))')
 ]})]);
});
define('tier:level',api=>{
 const title=t('OF_TIER_LEVEL'),s=scope=> '_{'+n(api,scope)+'}';
 return api.definition('combined|tier:level',title,()=>[api.equationBlock({title,lines:[
  api.tex(title)+s('OR_ORBIT_SHORT')+'=\\left\\lfloor\\frac{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s('OR_ORBIT_SHORT')+'}{10}\\right\\rfloor'
 ]})]);
});
define('overdrive:charge-per-touch',api=>{
 const title=t('OF_TOUCH_CHARGE');
 return api.definition('combined|overdrive:charge-per-touch',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=0.1\\times '+ref(api.tex(starName(3)),api.ref('II|star3'))+'_{'+api.tex(title)+'}')
 ]})]);
});
define('dust:exponent',api=>{
 const title=t('SN_STARDUST_EXPONENT');
 return api.aggregate({key:'combined|dust:exponent',title,operation:'add',base:'0.5',items:items('dust').map(x=>source(api,x,'dust-exponent'))});
});
define('orbit:rates',api=>{
 const title=t('OR_FORMULA_TERMS_30');
 return api.definition('combined|orbit:rates',title,()=>[api.references(title,Array.from({length:7},(_,i)=>api.ref('orbit-chain|'+(i+1)+'|rate')))]);
});
})();
