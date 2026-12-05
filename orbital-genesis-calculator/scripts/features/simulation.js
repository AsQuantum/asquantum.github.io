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
 preset.value=saved==='full-map'?'full-map':'start';
 function automationTab(initial){
  $('simGameAutoPanel').hidden=initial;$('simInitialAutoPanel').hidden=!initial;
  safeStorage.setItem('og-control-auto-tab',initial?'initial':'game');$('simAutoGameTab').setAttribute('aria-selected',String(!initial));$('simAutoInitialTab').setAttribute('aria-selected',String(initial));
 }
 function gameAutomationTab(category){
  const isVoid=category==='void';
  for(const [id,selected] of [['simAutoBasicTab',!isVoid],['simAutoVoidTab',isVoid]]){$(id).setAttribute('aria-selected',String(selected));$(id).tabIndex=selected?0:-1}
  $('simAutoBasicPanel').hidden=isVoid;$('simAutoVoidPanel').hidden=!isVoid;
  safeStorage.setItem('og-control-game-auto-tab',isVoid?'void':'basic');
 }
 $('simAutoBasicTab').onclick=()=>gameAutomationTab('basic');$('simAutoVoidTab').onclick=()=>gameAutomationTab('void');
 for(const id of ['simAutoBasicTab','simAutoVoidTab'])$(id).addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const target=e.key==='Home'?'basic':e.key==='End'?'void':id==='simAutoBasicTab'?'void':'basic';gameAutomationTab(target);$(target==='void'?'simAutoVoidTab':'simAutoBasicTab').focus()}});
 gameAutomationTab(safeStorage.getItem('og-control-game-auto-tab'));
 $('simAutoGameTab').onclick=()=>automationTab(false);$('simAutoInitialTab').onclick=()=>automationTab(true);automationTab(safeStorage.getItem('og-control-auto-tab')==='initial');
 function mode(next){
  const isCase=next==='case';safeStorage.setItem('og-control-sim-mode',next);if(globalThis.ogSimulationMode===next){if(isCase)globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure();return}
  globalThis.ogSimulationMode=next;globalThis.OGSimulationSession.select(next);for(const id of ['simGameAutoPanel','simInitialAutoPanel'])$(id).inert=isCase;document.querySelector('.og-unified-automation').classList.toggle('og-case-automation',isCase);
  $('simModePanel').hidden=isCase;$('simCasePanel').hidden=!isCase;
  $('orbModeCustom').setAttribute('aria-selected',String(!isCase));$('orbModeRoute').setAttribute('aria-selected',String(isCase));
  if(isCase){globalThis.ogNovaControls.suspend();globalThis.ogOrbitalCaseControls.enter();globalThis.ogOrbitalCaseControls.refresh()}
  else{globalThis.ogOrbitalCaseControls.leave();globalThis.ogNovaControls.reset()}
  globalThis.ogUpdateSimulationLocks?.();
 }
 $('orbModeCustom').onclick=()=>mode('sim');$('orbModeRoute').onclick=()=>mode('case');
 preset.addEventListener('change',()=>{safeStorage.setItem('og-sim-start-preset',preset.value);globalThis.ogNovaControls.reset()});
 const session=globalThis.OGSimulationSession,nova=globalThis.ogNovaControls,route=globalThis.ogOrbitalCaseControls;
 session.register('sim',{getState:nova.getState,getFrame:nova.getFrame,play:nova.play,pause:nova.pause,reset:nova.reset,seek:nova.seek});
 session.register('case',{getState:route.getState,getFrame:route.getFrame,play:route.play,pause:route.pause,reset:route.reset,seek:route.seek});
 globalThis.OGSimulationNavigation=Object.freeze({
  settings(){globalThis.OGFormulaPrefab?.openSection('simulation')},
  automation(category){globalThis.OGFormulaPrefab?.openSection('automation');automationTab(false);if(category)gameAutomationTab(category)}
 });
 globalThis.ogOpenAutomation=()=>{document.querySelector('[data-view-target="simulation"]').click();mode('sim');automationTab(false);requestAnimationFrame(()=>document.querySelector('.og-unified-automation').scrollIntoView({block:'start',behavior:'smooth'}))};
 document.addEventListener('og:view',e=>{if(!['orbital','supernova','simulation','blackhole'].includes(e.detail))return;if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure()});
 document.addEventListener('DOMContentLoaded',()=>{if(safeStorage.getItem('og-control-sim-mode')==='case')mode('case')});
 document.addEventListener('og:language',()=>{globalThis.syncStyledSelect?.(preset);globalThis.syncStyledSelect?.($('simCaseSelect'))});
})();
