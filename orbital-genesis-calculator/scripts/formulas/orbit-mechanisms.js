/* I/II production multipliers. The effect catalogue supplies sources only. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const term=(api,id)=>api.ref('combined|term:'+id),label=id=>OGCombinedFormulas.termName(id);
const items=id=>OGCombinedFormulas.energyTerms().find(x=>x.id===id).factorSections.flatMap(s=>s.items);
const tr=(api,ref,id)=>ref(api.tex(id==='production'?t('MAIN_ENERGY_OUTPUT'):label(id)),term(api,id));
const identity=x=>x;
for(const [key,target] of [
 ['combined|term:well|sheet:0','combined|well:per-level'],
 ['combined|term:mass|sheet:0','combined|mass:effect-exponent'],
 ['combined|term:conjSpeed','combined|term:conj'],['combined|term:chain','combined|orbit-mechanism']
])R.registerAlias({key,target});
for(const [id,key,scope,base,operation] of [
 ['production','MAIN_ENERGY_OUTPUT','energy','1','multiply'],
 ['all',null,'all-orbits','1','multiply'],['specific',null,'specific-output','1','multiply'],
 ['specificSpeed',null,'specific-speed','1','multiply'],
 ['conjCharge',null,'syzygyCharge','45\\,\\mathrm{s}','multiply'],
 ['conjDuration',null,'syzygyDuration','8\\,\\mathrm{s}','add'],
 ['overdriveLimit','MAIN_OVERDRIVE_LIMIT','overdrive-limit','0.1','add'],
 ['overdriveDecay',null,'overdrive-decay','0.05','multiply'],
 ['auto',null,'auto-click','0','add']
]){
 define('term:'+id,api=>api.aggregate({key:'combined|term:'+id,title:key?t(key):label(id),base,operation,items:items(id).map(x=>source(api,x,scope))}));
}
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
for(const id of ['dust','core']){
 define('term:'+id,api=>{
  const title=label(id),dust=id==='dust',key=dust?'STAR_DUST':'SN_TERM_CORES',rows=items(id);
  return api.definition('combined|term:'+id,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>api.tex(title)+'=(1+'+n(api,key)+')^{'+(dust?'0.5':'0.3')+'+'+rows.map(x=>ref(api.tex(typeof x.title==='function'?x.title():t(x.title)),api.ref(x.era+'|'+x.group))).join('+')+'}')
  ]}),...(dust?[api.references(title,[api.ref('combined|dust:exponent')])]:[])]);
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
 const title=label('well');
 return api.definition('combined|term:well',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+wellRhs(api,ref)),
  api.semantic(ref=>n(api,'MAIN_WELL_PRICE')+'=1000\\times'+ref(n(api,'OR_FORMULA_TERMS_12'),api.ref('combined|well-price-growth'))+'^{'+n(api,'OR_FORMULA_TERMS_22')+'}')
 ]})]);
});
const conjLine=(api,id,ref)=>OGCombinedFormulas.conjunctionActiveLine(id,(name,z)=>ref(name,api.ref((z.era==='A'?'combined':z.era)+'|'+z.group)));
define('term:conj',api=>{
 const title=t('OR_SYZYGY');
 return api.definition('combined|term:conj',title,()=>[api.equationBlock({title,lines:['conj','conjSpeed'].map(id=>api.semantic(ref=>conjLine(api,id,ref))),directRules:[...items('conj'),...items('conjSpeed')].map(x=>source(api,x,'syzygy'))}),api.references(title,[term(api,'conjCharge'),term(api,'conjDuration')])]);
});
function overdriveRhs(api,ref){
 const m=k=>n(api,k),step=()=>ref(m('MAIN_GAME_STEP'),api.ref('game-step')),over=m('OR_FORMULA_OVERDRIVE');
 return '1+\\min('+ref(m('MAIN_OVERDRIVE_LIMIT'),term(api,'overdriveLimit'))+',\\max(0,'+over+'_t-1-'+ref(m('OR_EFFECT_DECAY'),term(api,'overdriveDecay'))+'\\times'+step()+')+0.02\\times'+ref(api.tex(starName(3)),api.ref('II|star3'))+'\\times'+tr(api,ref,'auto')+'\\times'+step()+')\\times'+ref(m('SN_A3'),api.ref('III|anomaly:3'))+'_{'+m('SN_CHALLENGE_PARAMETER')+'}';
}
define('term:overdrive',api=>{
 const title=t('OR_FORMULA_OVERDRIVE');
 return api.definition('combined|term:overdrive',t('OR_OVERDRIVE'),()=>[api.equationBlock({title,description:t('MAIN_OVERDRIVE_APPROX_NOTE'),showDescription:false,lines:[
  api.semantic(ref=>n(api,'OR_FORMULA_OVERDRIVE')+'_{t+\\Delta t}='+overdriveRhs(api,ref))
 ],directRules:items('overdrive').map(x=>source(api,x.group==='anomaly:3'?{...x,rule:'×0'}:x,'overdrive'))}),api.references(title,[api.ref('combined|overdrive:charge-per-touch')])]);
});
define('term:revolution',api=>{
 const title=label('revolution'),mechanism=(id,target,previewTex)=>api.source({era:'I',group:'term:'+id,term:id,title:()=>label(id),category:'',rule:'',target,previewTex});
 return api.aggregate({key:'combined|term:revolution',title,items:[
  mechanism('well',term(api,'well'),wellRhs(api,identity)),
  mechanism('conjSpeed',term(api,'conj'),conjLine(api,'conjSpeed',identity).split('=').slice(1).join('=')),
  mechanism('overdrive',term(api,'pulse'),overdriveRhs(api,identity)),
  ...items('revolution').map(x=>source(api,x,'revolution'))
 ]});
});
define('term:pulse',api=>{
 const title=t('OR_OVERDRIVE');
 return api.definition('combined|term:pulse',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(label('pulse'))+'=(1+'+tr(api,ref,'auto')+'\\times '+tr(api,ref,'touch')+')\\times '+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))),
  api.semantic(ref=>n(api,'MAIN_CORE_PULSE')+'_{'+n(api,'MAIN_MANUAL_CLICK')+'}='+tr(api,ref,'touch')+'\\quad('+n(api,'MAIN_MANUAL_CLICK_LIMIT')+')')
 ]}),api.references(title,[{...term(api,'overdrive'),title:t('OR_FORMULA_OVERDRIVE')}])]);
});
define('term:touch',api=>{
 const title=label('touch');
 return api.definition('combined|term:touch',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=\\max(1,0.005\\times '+ref(api.tex(orbitName(0)),api.ref('orbit-chain|0|count'))+'\\times '+tr(api,ref,'total')+'\\times '+tr(api,ref,'revolution')+')')
 ],sheets:[api.sourceSheet({items:items('touch').map(x=>source(api,x,'click'))})]})]);
});
define('mass:effect-exponent',api=>api.aggregate({key:'combined|mass:effect-exponent',title:t('CF_MASS_EFFECT_EXP'),items:items('mass').map(x=>source(api,x.group==='research:1:10'?{...x,rule:'×1.25'}:x,'mass-effect-exponent'))}));
define('term:mass',api=>{
 const title=label('mass');
 return api.definition('combined|term:mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+ref(n(api,'BH_UI_MASS'),api.ref('combined|mass'))+'^{'+ref(n(api,'CF_MASS_EFFECT_EXP'),api.ref('combined|mass:effect-exponent'))+'}')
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
  api.semantic(ref=>api.tex(title)+'=0.02\\times '+ref(api.tex(starName(3)),api.ref('II|star3'))+'_{'+api.tex(title)+'}\\times '+ref(n(api,'SN_A3'),api.ref('III|anomaly:3'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}')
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
