/* Full-unlock V-VII profile: game effect constants, independent of
 * simulation time and the reduced/asymptotic research engines.
 * Configuration is assembled once on the caller; workers use plain data. */
globalThis.OGInstallLateProfile=function(){
'use strict';
if(typeof require==='function'){
 if(!globalThis.OGWide)require('./wide.js');
 if(!globalThis.OGOrbitProduction)require('./orbit-production.js');
 if(!globalThis.OGGenesisBonuses)require('./genesis-bonuses.js');
 if(!globalThis.OGLateEraData)require('../features/late-era-data.js');
 if(!globalThis.OGRelicEffects)require('./relic-effects.js');
 if(!globalThis.OGUniverseConstants)require('./universe-constants.js');
}
const W=OGWide,OP=OGOrbitProduction,G=OGGenesisBonuses,log=Math.log10;
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
function permanentSources(L=12){
 const R=OGRelicEffects,U=OGUniverseConstants;
 return {all:OP.profileSources(L),
  energy:{tree:10,relic:R.logMultiplier('energy',L),set:R.setLogMultiplier('energy'),h:log(U.effect(1,true,true).main),objects:41},
  speed:{tree:log(2),relic:R.logMultiplier('orbitSpeed',L),set:R.setLogMultiplier('orbitSpeed','allOrbitSpeed'),c:log(U.effect(2,true,true).main),catalog:log(2),objects:[1.5,1.2,1.5,3].map(log).reduce((a,b)=>a+b,0)}};
}
function specificOutputLogs(L=12){
 return [0,2,5,0,0,0,0,3].map((v,i)=>v+OGRelicEffects.orbitLogMultiplier(i,L));
}
function specificSpeedLogs(L=12){
 return [0,0,log(2),0,log(1.5),log(1.5),log(3),log(9)].map((v,i)=>v+OGRelicEffects.logMultiplier(i<4?'innerSpeed':'outerSpeed',L));
}
// The full research reward includes the IV factors x9. The actual
// runtime applies them through BlackHole.derive, not a second time.
function fullOriginBase(L=12){
 const r=OGRelicEffects.multiplier('origin',L),set=OGRelicEffects.setMultiplier('origin');
 return 2*1.5*2*1.5*2*3*r*set*OGUniverseConstants.effect(7,true,true).main*2*1.25*1.5*2*3*2*3;
}
function originBase(L=12){return fullOriginBase(L)/9}
function flow(L=12){return 1.05**L*1.1*1.25*1.1}
function massBonus(L=12){return 2*1.1**L*1.1*1.2}
function powerSources(L=12){
 return [{id:'V|origin-tree:ACCEL:10',value:3},{id:'V|relic:31',value:OGRelicEffects.data()[31][2]*L},{id:'V|relic:35',value:OGRelicEffects.data()[35][2]*L},{id:'V|relic-set:5',effectId:'V|relic-set:5|set:1:power',value:3},{id:'VI|object:0:3',value:1}];
}
// Preserve the historical arithmetic order independently of display order.
function extraPower(L=12){const rows=powerSources(L);return [rows[0],rows[4],...rows.slice(1,4)].reduce((a,x)=>a+x.value,0)}
function syzygyMultiplier(L=12){return 10*OGRelicEffects.multiplier('syzygy',L)*OGUniverseConstants.effect(6,true,true).main}
// Optional inherited-start estimate, not a gameplay law or an event
// solver. Captured from the previous 40-tick asymptotic normal reference.
// An explicit previousMassLog overrides this estimate; keep it out of
// all production and reward expressions.
const estimatedMassEnergyRatio=3.7830374678203467;
function profile(L=12){
 const a=permanentSources(L),relic=k=>OGRelicEffects.multiplier(k,L),set=OGRelicEffects.setMultiplier;
 return {L,displaySources:a,allLog:OP.permanentLog(a.all),energyLog:sum(a.energy),speed:10**sum(a.speed),
 orbitFactors:specificOutputLogs(L).map(W.from),orbitSpeeds:specificSpeedLogs(L).map((x,i)=>10**x/(i>=4?1.5*(i>=6?2:1):1)),flow:flow(L),massBonus:massBonus(L),power:extraPower(L),activeBonus:OGRelicEffects.data()[32][2]*L+OGLateEraData.catalogActiveSeconds,initialEnergy:W.from(Math.max(15,10*L)),initialDust:W.from(3*L),
 dustMultiplier:W.from(OGRelicEffects.logMultiplier('dust',L)+OGRelicEffects.setLogMultiplier('dust')+35),novaMultiplier:W.from(3+OGRelicEffects.logMultiplier('nova',L)+OGRelicEffects.setLogMultiplier('nova')+23+3*OGLateEraData.probeEffects.filter(x=>x==='nova').length+log(3*10*1e3*100*1e4)),darkMultiplier:relic('dark')*set('dark')*1000*10*100,originBase:originBase(L),
 syzygyMultiplier:syzygyMultiplier(L),syzygyCharge:.9**L*.8,syzygyDuration:10+5*L+3,autoTouch:2*L,clickMultiplier:relic('click')*set('click'),overdrive:.2*L+3+.25,passive:.02*L+.30,requirement:{...G.fullRequirement,relicLevel:L},freeze:{...G.fullFreeze},K40:estimatedMassEnergyRatio};
}
globalThis.OGLateProfile=Object.freeze({profile,permanentSources,specificOutputLogs,specificSpeedLogs,fullOriginBase,originBase,flow,massBonus,powerSources,extraPower,syzygyMultiplier,estimatedMassEnergyRatio});
if(typeof module!=='undefined'&&module.exports)module.exports=OGLateProfile;
};
globalThis.OGInstallLateProfile();
