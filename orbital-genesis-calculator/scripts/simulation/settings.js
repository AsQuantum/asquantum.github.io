/* Read initial configuration from the UI once per simulation request. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const number=(id,min,max,def)=>{const v=Number($(id).value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function veteran(){return OGPrimordialVeteran.infer(safeStorage.getItem('og-veteran-display')??'2.53')}
function common(){const primordial=$('simStartPreset').value==='primordial'||globalThis.ogSimulationMode==='case';return {timeFlow:primordial?veteran().flow:1,achievements:Math.floor(number('snAchievements',0,10000,0)),achievementMultiplier:number('snAchievementMultiplier',1,Number.MAX_VALUE,1)}}
function researchChoices(){try{const a=JSON.parse(safeStorage.getItem('og-bh-research-choices')||'{}');return OGBlackHole.normalizeResearchChoices(a)}catch{return {}}}
 let cachedProfile=null;
 function nova(){const preset=$('simStartPreset').value,late=['normal-full','normal-inherited'].includes(preset);if(late&&!cachedProfile)cachedProfile=OGGenesisRuntime.profile();return {lateProfile:late?cachedProfile:null,priorRung:late?number('simPriorRung',55,150,55):undefined,nextDistortions:OGDistortionDraft.snapshot().levels,...globalThis.ogLowerAutomation?.(),fromStart:$('simStartPreset').value!=='full-map',universeMode:$('simStartPreset').value==='primordial'?'primordial':'normal',startPreset:$('simStartPreset').value,...common(),capStart:50,growth:1.02,policy:pressed('snAuto')?'cap':'none',gameNova:$('snGameNova').checked,autoElements:$('snHydrogen').checked,factoryElements:pressed('snFactoryElements'),autoChallenges:pressed('snChallenges'),researchChoices:researchChoices()}}
globalThis.OGSimulationSettings=Object.freeze({number,common,nova,veteran,windowSeconds:()=>number('snMinutes',.1,60,3)*60});
})();
