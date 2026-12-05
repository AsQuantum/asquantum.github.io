/* Read initial configuration from the UI once per simulation request. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const number=(id,min,max,def)=>{const v=Number($(id).value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function common(){return {timeFlow:number('snFlow',.01,100,2.53),achievements:Math.floor(number('snAchievements',0,10000,0)),achievementMultiplier:number('snAchievementMultiplier',1,Number.MAX_VALUE,1)}}
function researchChoices(){try{const a=JSON.parse(safeStorage.getItem('og-bh-research-choices')||'{}');return Object.fromEntries([0,1].filter(k=>Number.isInteger(a?.[k])&&a[k]>=4+2*k&&a[k]<=5+2*k).map(k=>[k,a[k]]))}catch{return {}}}
 function nova(){return {...globalThis.ogLowerAutomation?.(),fromStart:$('simStartPreset').value==='start',startPreset:$('simStartPreset').value,...common(),capStart:50,growth:1.02,policy:pressed('snAuto')?'cap':'none',gameNova:$('snGameNova').checked,autoElements:$('snHydrogen').checked,factoryElements:pressed('snFactoryElements'),autoChallenges:pressed('snChallenges'),researchChoices:researchChoices()}}
globalThis.OGSimulationSettings=Object.freeze({number,common,nova,windowSeconds:()=>number('snMinutes',.1,60,3)*60});
})();
