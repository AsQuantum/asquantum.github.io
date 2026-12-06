/* Active simulation session gateway. Engines own their clocks; views never integrate independently. */
(function(){
'use strict';
const engines=new Map();let mode='sim';
 const UI_REFRESH_MS=150;
const active=()=>engines.get(mode);
function register(name,adapter){
 if(!adapter||['getState','getFrame','play','pause','reset','seek'].some(k=>typeof adapter[k]!=='function'))throw Error('Invalid simulation adapter: '+name);
 engines.set(name,Object.freeze(adapter));
}
function publish(){document.dispatchEvent(new Event('og:simulation-frame'))}
function select(name){if(!engines.has(name))throw Error('Unknown simulation adapter: '+name);mode=name;publish()}
globalThis.OGSimulationSession=Object.freeze({
 UI_REFRESH_MS,register,select,publish,mode:()=>mode,
 state:()=>active()?.getState()||{},
 frame:()=>active()?.getFrame()||null,
 play:()=>active()?.play(),
 pause:()=>active()?.pause(),
 reset:()=>active()?.reset(),
 seek:(time)=>active()?.seek(time),
 // navigation remains in the workspace controller
 openSettings:()=>globalThis.OGSimulationNavigation?.settings(),
 openAutomation:category=>globalThis.OGSimulationNavigation?.automation(category)
});
})();
