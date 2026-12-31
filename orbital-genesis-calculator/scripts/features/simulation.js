/* Single I–III simulation workspace; cases are read-only route replays. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const simulator=document.querySelector('.og-unified-simulator');
 globalThis.ogSimulationPanelVisible=()=>!!simulator.getClientRects().length;
 globalThis.ogSimulationMode='sim';
 globalThis.ogSimulationOwner='supernova';
 globalThis.ogOrbitalSession=false;
 const preset=$('simStartPreset'),saved=safeStorage.getItem('og-sim-start-preset');
 preset.value=[...preset.options].some(o=>o.value===saved)?saved:'primordial';
 if(saved!==preset.value)safeStorage.setItem('og-sim-start-preset',preset.value);
 globalThis.syncStyledSelect?.(preset);
 function automationTab(initial){
  $('simGameAutoPanel').hidden=initial;$('simInitialAutoPanel').hidden=!initial;
  safeStorage.setItem('og-control-auto-tab',initial?'initial':'game');$('simAutoGameTab').setAttribute('aria-selected',String(!initial));$('simAutoInitialTab').setAttribute('aria-selected',String(initial));OGPageRoute.changed('simulation');
 }
 const gameCategories=[['basic','simAutoBasicTab','simAutoBasicPanel'],['void','simAutoVoidTab','simAutoVoidPanel'],['genesis','simAutoGenesisTab','simAutoGenesisPanel']];
 function gameAutomationTab(category){
  if(!gameCategories.some(([k])=>k===category))category='basic';
  for(const [k,tab,panel] of gameCategories){const selected=k===category;$(tab).setAttribute('aria-selected',String(selected));$(tab).tabIndex=selected?0:-1;$(panel).hidden=!selected}
  safeStorage.setItem('og-control-game-auto-tab',category);OGPageRoute.changed('simulation');
 }
 for(const [i,[k,tab]] of gameCategories.entries()){
  $(tab).onclick=()=>gameAutomationTab(k);
  $(tab).addEventListener('keydown',e=>{const n=gameCategories.length,j=e.key==='Home'?0:e.key==='End'?n-1:e.key==='ArrowLeft'?(i+n-1)%n:e.key==='ArrowRight'?(i+1)%n:-1;if(j>=0){e.preventDefault();gameAutomationTab(gameCategories[j][0]);$(gameCategories[j][1]).focus()}});
 }
 gameAutomationTab(safeStorage.getItem('og-control-game-auto-tab'));
 $('simAutoGameTab').onclick=()=>automationTab(false);$('simAutoInitialTab').onclick=()=>automationTab(true);automationTab(safeStorage.getItem('og-control-auto-tab')==='initial');
 function mode(next){
  const isCase=next==='case';safeStorage.setItem('og-control-sim-mode',next);if(globalThis.ogSimulationMode===next){if(isCase)globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure();return}
  globalThis.ogSimulationMode=next;globalThis.OGSimulationSession.select(next);document.querySelector('.og-unified-automation').classList.toggle('og-case-automation',isCase);
  $('simModePanel').hidden=isCase;$('simCasePanel').hidden=!isCase;
  $('orbModeCustom').setAttribute('aria-selected',String(!isCase));$('orbModeRoute').setAttribute('aria-selected',String(isCase));
  if(isCase){globalThis.ogNovaControls.suspend();globalThis.ogOrbitalCaseControls.enter();globalThis.ogOrbitalCaseControls.refresh()}
  else{globalThis.ogOrbitalCaseControls.leave();globalThis.ogNovaControls.reset()}
  globalThis.ogUpdateSimulationLocks?.();OGPageRoute.changed('simulation');
 }
 $('orbModeCustom').onclick=()=>mode('sim');$('orbModeRoute').onclick=()=>mode('case');
 preset.addEventListener('change',()=>{safeStorage.setItem('og-sim-start-preset',preset.value);globalThis.ogNovaControls.reset()});
 document.addEventListener('og:veteran-change',()=>{if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls.rebuild();return}if(SupernovaModel.isEarlyUniverse({startPreset:preset.value}))globalThis.ogNovaControls.reset()});
 const session=globalThis.OGSimulationSession,nova=globalThis.ogNovaControls,route=globalThis.ogOrbitalCaseControls;
 session.register('sim',{getState:nova.getState,getFrame:nova.getFrame,play:nova.play,pause:nova.pause,reset:nova.reset,seek:nova.seek});
 session.register('case',{getState:route.getState,getFrame:route.getFrame,play:route.play,pause:route.pause,reset:route.reset,seek:route.seek});
 globalThis.OGSimulationNavigation=Object.freeze({
  settings(){globalThis.OGFormulaPrefab?.openSection('simulation')},
  automation(category){globalThis.OGFormulaPrefab?.openSection('automation');automationTab(false);if(category)gameAutomationTab(category)}
 });
 globalThis.ogOpenAutomation=()=>{document.querySelector('[data-view-target="simulation"]').click();document.querySelector('#ogFullControlTabs [data-full-section=automation]')?.click();mode('sim');automationTab(false);requestAnimationFrame(()=>document.querySelector('.og-unified-automation').scrollIntoView({block:'start',behavior:'smooth'}))};
 document.addEventListener('og:view',e=>{if(!['orbital','supernova','simulation','blackhole'].includes(e.detail))return;if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure()});
 // A restored pocket may be the first consumer on a late-era page.
 document.addEventListener('og:control-mode',e=>{
  if(e.detail!=='automation'&&e.detail!=='simulation')return;
  if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls?.refresh();
  else if(!OGSimulationSession.frame())globalThis.ogNovaControls?.ensure();
  if(e.detail==='automation')globalThis.ogRefreshAutomationPanel?.();
 });
 document.addEventListener('DOMContentLoaded',()=>{if(safeStorage.getItem('og-control-sim-mode')==='case')mode('case')});
 document.addEventListener('og:language',()=>{globalThis.syncStyledSelect?.(preset);globalThis.syncStyledSelect?.($('simCaseSelect'))});
})();
