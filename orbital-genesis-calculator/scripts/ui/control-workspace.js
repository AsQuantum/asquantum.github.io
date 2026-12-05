/* Navigation is independent of formula rendering and the simulation engine. */
(function(){
'use strict';
const $=id=>document.getElementById(id),menu=$('ogNavMenu'),nav=menu.querySelector('nav');
const mobile=matchMedia('(max-width:750px)');
const bottom=document.createElement('nav');bottom.className='og-mobile-nav';document.body.append(bottom);
let last=null;
const buttons=[...nav.querySelectorAll('[data-view-target]')];
const active=()=>buttons.find(b=>b.classList.contains('active'));
const sync=()=>{const b=active();if(b){$('ogNavLabel').textContent=b.textContent; if(!['simulation','parameters'].includes(b.dataset.viewTarget))last=b}menu.open=false;};
function mobileButtons(){bottom.replaceChildren();for(const [key,action] of [
 ['CONTROL_CURRENT',()=>{globalThis.OGFormulaPrefab.close();(last||buttons.find(b=>b.dataset.viewTarget==="orbital")).click()}],
 ['CONTROL_SIM',()=>{globalThis.OGFormulaPrefab.close();globalThis.OGSimulationSession.openSettings()}],
 ['CONTROL_NAV',()=>{menu.open=!menu.open}],
 ['CONTROL_FORMULAS',()=>globalThis.OGFormulaPrefab.open()]
 ]){const b=document.createElement('button');b.type='button';b.textContent=t(key);b.onclick=action;bottom.append(b)}}
document.addEventListener('og:view',sync);document.addEventListener('og:language',()=>{sync();mobileButtons()});document.addEventListener('DOMContentLoaded',()=>{sync();mobileButtons()});
document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target)&&!bottom.contains(e.target))menu.open=false});
})();
