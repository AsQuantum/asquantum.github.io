/* One section navigation, mounted in the desktop dropdown or the mobile navigation page. */
(function(){
'use strict';
const $=id=>document.getElementById(id),menu=$('ogNavMenu'),nav=menu.querySelector('nav'),host=$('ogMobileNavHost');
const mobile=matchMedia('(max-width:750px)');
const bottom=document.createElement('nav');bottom.className='og-mobile-nav';document.body.append(bottom);
const buttons=[...nav.querySelectorAll('[data-view-target]')];
let last=null,currentTab='home',view='orbital';
const active=()=>buttons.find(b=>b.classList.contains('active'));
function paint(){for(const b of bottom.children){const on=b.dataset.mobileTab===currentTab;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false')}}
const sync=()=>{const b=active();if(b){$('ogNavLabel').textContent=b.textContent;if(b.dataset.viewTarget!=='simulation')last=b}menu.open=false;paint()};
function home(){globalThis.OGFormulaPrefab.close();(last||buttons.find(b=>b.dataset.viewTarget==='orbital')).click()}
function section(kind){if(view==='navigation')home();globalThis.OGFormulaPrefab.openSection(kind)}
function mobileButtons(){bottom.replaceChildren();bottom.setAttribute('aria-label',t('CONTROL_NAV'));for(const [id,key,action] of [
 ['home','CONTROL_HOME',home],
 ['automation','CONTROL_AUTO',()=>section('automation')],
 ['simulation','CONTROL_SIM',()=>{if(view==='navigation')home();globalThis.OGFormulaPrefab.close();globalThis.OGSimulationSession.openSettings()}],
 ['formula','CONTROL_FORMULAS',()=>{if(view==='navigation')home();globalThis.OGFormulaPrefab.open()}],
 ['navigation','CONTROL_NAV',()=>{globalThis.OGFormulaPrefab.close();setView('navigation');window.scrollTo(0,0)}]
 ]){const b=document.createElement('button');b.type='button';b.dataset.mobileTab=id;b.textContent=t(key);b.onclick=()=>{action();currentTab=id;paint()};bottom.append(b)}paint()}
function mount(){if(mobile.matches){host.append(nav);menu.open=false}else{menu.append(nav);if(view==='navigation')home()}sync()}
document.addEventListener('og:view',e=>{view=e.detail;if(mobile.matches&&view!=='navigation')globalThis.OGFormulaPrefab?.close();currentTab=view==='navigation'?'navigation':view==='simulation'?(safeStorage.getItem('og-full-control-section')||'simulation'):'home';sync()});
document.addEventListener('og:control-mode',e=>{if(mobile.matches){currentTab=e.detail|| (view==='navigation'?'navigation':view==='simulation'?'simulation':'home');paint()}});
document.addEventListener('og:language',()=>{sync();mobileButtons()});
document.addEventListener('DOMContentLoaded',()=>{mount();mobileButtons()});
mobile.addEventListener('change',mount);
document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target)&&!bottom.contains(e.target))menu.open=false});
})();
