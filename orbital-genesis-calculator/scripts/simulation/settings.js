/* Read initial configuration from the UI once per simulation request. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const number=(id,min,max,def)=>{const v=Number($(id)?.value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function veteran(){return OGPrimordialVeteran.infer(safeStorage.getItem('og-veteran-display')??'2.53')}
// The achievements page can replace this provider with a fixed snapshot
// without changing any model, worker, or calculator entry point.
let achievementProvider=()=>OGAchievementEffects.snapshot;
function setAchievementProvider(provider){
 if(provider!==null&&typeof provider!=='function')throw new TypeError('Achievement provider must be a function');
 achievementProvider=provider;
}
function achievement(){
 return OGOrbitProduction.normalizeAchievement(achievementProvider?achievementProvider():OGAchievementEffects.snapshot);
}
// Catalogue configuration is global; applied effects belong to the selected universe.
// Both early simulation presets and the historical route are isolated from V+.
function forPreset(preset){
 const early=SupernovaModel.isEarlyUniverse({startPreset:preset}),a=early?OGOrbitProduction.normalizeAchievement():achievement();
 return {timeFlow:preset==='primordial'||preset==='start'?veteran().flow:1,achievementEffects:a,achievements:a.count,achievementMultiplier:a.multiplier};
}
function caseReplay(){return {...forPreset('primordial'),fromStart:true,startPreset:'primordial',universeMode:'primordial'}}
function common(){return globalThis.ogSimulationMode==='case'?caseReplay():forPreset($('simStartPreset').value)}
function earlyUniverse(){return globalThis.ogSimulationMode==='case'||SupernovaModel.isEarlyUniverse({startPreset:$('simStartPreset').value})}
function researchChoices(){try{const a=JSON.parse(safeStorage.getItem('og-bh-research-choices')||'{}');return OGBlackHole.normalizeResearchChoices(a)}catch{return {}}}
 let cachedProfile=null;
 function nova(){const preset=$('simStartPreset').value,late=['normal-full','normal-inherited'].includes(preset);if(late&&!cachedProfile)cachedProfile=OGGenesisRuntime.profile();return {lateProfile:late?cachedProfile:null,nextDistortions:OGDistortionDraft.snapshot().levels,...globalThis.ogLowerAutomation?.(),fromStart:$('simStartPreset').value!=='full-map',universeMode:SupernovaModel.isEarlyUniverse({startPreset:preset})?'primordial':'normal',startPreset:$('simStartPreset').value,...forPreset(preset),capStart:50,growth:1.02,policy:pressed('snAuto')?'cap':'none',gameNova:$('snGameNova').checked,autoElements:$('snHydrogen').checked,factoryElements:pressed('snFactoryElements'),autoChallenges:pressed('snChallenges'),researchChoices:researchChoices()}}
globalThis.OGSimulationSettings=Object.freeze({number,achievement,setAchievementProvider,common,caseReplay,earlyUniverse,nova,veteran,windowSeconds:()=>number('snMinutes',.1,60,3)*60});
})();
