/* Canonical IV mechanism definitions. Stable IDs, no DOM. */
(function(){
'use strict';
const R=OGFormulaModules;
const define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const T=(api,key)=>api.tex(t(key));
const source=(api,group,category,title,rule,previewTex)=>api.source({era:'IV',group,category,title,rule,previewTex});
const research=(api,branch,index,rule,previewTex)=>source(api,'research:'+branch+':'+index,'OF_INDEX_BH_RESEARCH'+branch,()=>t('BH_R'+branch+'_'+index),rule,previewTex);
define('spin:speed',api=>{
 const title=t('BH_F_SB');
 return api.aggregate({key:'combined|spin:speed',title,items:[
  research(api,2,0,'×2'),source(api,'item:stage:5','OF_INDEX_BH_STAGES',()=>t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[5],'×2'),research(api,2,9,'×2')
 ]});
});
define('spin',api=>{
 const title=t('BH_F_SPIN'),n=k=>T(api,k),speed=n('BH_F_SB');
 const sum='\\sum_{k=1}^{'+n('BH_UI_FEEDS')+'_{'+n('MAIN_GENESIS_CURRENT')+'}}\\log_{10}\\left('+n('MAIN_CORES')+'_{'+n('BH_UI_FEED')+',k}\\right)';
 return api.definition('combined|spin',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>{
  const s=()=>ref(speed,api.ref('combined|spin:speed'));
  return n('BH_F_SPIN')+'=\\frac{'+s()+'\\times '+sum+'}{300+'+s()+'\\times '+sum+'}';
 })]})]);
});
for(const active of [true,false]){
 const group='phase:'+(active?'active':'dormant');
 define(group,api=>{
  const key=active?'BH_F_ACTIVE':'BH_F_SLEEP',title=t(key),n=k=>T(api,k);
  const items=active?[
   source(api,'item:photon','OF_INDEX_BH_UPGRADES',()=>t('BH_UI_PHOTON_SPHERE'),'+3','+3\\times '+n('BH_F_PHOTON')+'\\,\\mathrm{s}'),
   research(api,1,9,'+20','+20\\,\\mathrm{s}'),
   {era:'V',group:'relic:32',category:'LATE_RELICS',title:()=>t('LATE_RELIC_32'),rule:'+1'},
   {era:'VI',group:'object:3:4',category:'LATE_CAT_3',title:()=>t('LATE_OBJECT_3_4'),rule:'+'+OGLateEraData.catalogActiveSeconds}
  ]:[source(api,'item:tidal','OF_INDEX_BH_UPGRADES',()=>t('BH_UI_TIDAL_DISRUPTION'),'×0.85','0.85^{'+n('BH_F_TIDAL')+'}')];
  return api.aggregate({key:'combined|'+group,title,formulaTex:n(key)+(active?'=10\\,\\mathrm{s}+\\cdots':'=90\\,\\mathrm{s}\\times\\cdots'),operation:'custom',items:items.map(x=>{
   const effects=api.effects(x.era,x.group),e=effects.length===1?effects[0]:null;
   return api.source({...x,previewTex:e?.rhs??x.previewTex,effectId:e?.id});
  })});
 });
}
for(const half of [true,false]){
 const group='radiation:'+(half?'half-life':'gain');
 define(group,api=>api.aggregate({key:'combined|'+group,title:t(half?'BH_F_HALF':'BH_F_RADGAIN'),base:half?'120\\,\\mathrm{s}':'1',items:[research(api,2,half?1:5,half?'×2':'×3')]}));
}
define('mechanism:radiation',api=>{
 const title=t('BH_UI_RADIATION'),n=k=>T(api,k),rad=n('BH_F_RAD'),age=n('BH_F_GAME');
 return api.definition('combined|mechanism:radiation',title,()=>{
  const half=api.ref('combined|radiation:half-life'),gain=api.ref('combined|radiation:gain');
  return [api.equationBlock({title,lines:[
   api.semantic(ref=>'\\frac{d'+rad+'}{d'+age+'}='+n('BH_F_DORMANT')+'\\times '+ref(n('BH_F_RADGAIN'),gain)+'-\\frac{\\ln 2}{'+ref(n('BH_F_HALF'),half)+'}\\times '+rad),
   api.semantic(ref=>ref(n('BH_F_RADGAIN'),gain)),api.semantic(ref=>ref(n('BH_F_HALF'),half)),
   api.semantic(ref=>ref(n('BH_F_EXTENSION'),api.ref('combined|radiation:extension'))),rad+'_{'+n('MAIN_AFTER_BURST')+'}=0'
  ],description:t('MAIN_RADIATION_NOTE'),showDescription:false})];
 });
});
define('term:power',api=>{
 const title=t('BH_F_POWER'),n=k=>T(api,k);
 const items=OGCombinedFormulas.powerSources().map(item=>{
  const effects=api.effects(item.era,item.group),effect=item.effectId?effects.find(e=>e.id===item.effectId):effects.length===1?effects[0]:null;
  const rule=()=>OGCombinedFormulas.factorEffect(item);
  const target=item.group==='1'&&item.era==='IV'?api.ref('combined|spin'):undefined;
  const disk=item.era==='IV'&&item.group==='item:disk';
  return api.source({...item,rule,target,title:disk?()=>t('BH_UI_ACCRETION_DISK'):item.title,category:disk?'OF_INDEX_BH_UPGRADES':item.category,
   previewTex:disk?n('BH_F_DISK'):target?'+4\\times '+n('BH_F_SPIN'):effect?.rhs,effectId:effect?.id??item.effectId});
 });
 return api.aggregate({key:'combined|term:power',title,operation:'custom',
  formulaTex:n('BH_F_POWER')+'=\\begin{cases}1,&'+n('BH_TRIAL_4')+'_{'+n('SN_CHALLENGE_PARAMETER')+'}\\text{ '+t('GAME_ACTIVE')+'}\\\\\\max(1,3+\\cdots),&'+n('OF_OUTSIDE_CHALLENGE')+'\\end{cases}',items});
});
define('phase:flow',api=>{
 const title=t('BH_F_ACTIVE_FLOW'),n=k=>T(api,k);
 return api.definition('combined|phase:flow',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>OGOrbitalFormulas.flowBlackhole()+'=\\begin{cases}'+ref(n('BH_F_POWER'),api.ref('combined|term:power'))+',&'+n('BH_UI_ACTIVE')+'\\\\1,&'+n('BH_UI_DORMANT')+'\\end{cases}')
 ]})]);
});
define('radiation:extension',api=>{
 const title=t('BH_F_EXTENSION'),n=k=>T(api,k);
 return api.definition('combined|radiation:extension',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('BH_F_EXTENSION')+'=\\frac{'+ref(n('BH_F_RAD'),api.ref('combined|mechanism:radiation'))+'}{4}')
 ]})]);
});
define('horizon',api=>{
 const title=t('BH_F_HORIZON_CAP'),n=k=>T(api,k);
 return api.definition('combined|horizon',title,()=>[api.equationBlock({title,lines:[
  n('BH_F_HORIZON_CAP')+'=\\begin{cases}1.80\\times10^{308},&'+n('BH_F_HORIZON_LOCKED')+'\\\\\\infty,&'+n('BH_F_HORIZON_UNLOCKED')+'\\end{cases}'
 ]})]);
});
for(const [key,target] of [
 ['IV|1#bh-phase-flow','combined|phase:flow'],
 ['IV|2#bh-extension','combined|radiation:extension'],
 ['IV|2#bh-radiation','combined|mechanism:radiation'],
 ['IV|currency#bh-horizon','combined|horizon']
])R.registerAlias({key,target});
})();
