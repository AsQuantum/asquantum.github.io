/* Source rules: OGEngine.SoftBaseLog, NovaKnee, CollapseKnee,
 * function_45, PrestigeCondition, functions 103/110/111/119/401.
 * Pure functions; all rewards and amounts here are log10, unless named otherwise.
 */
globalThis.OGInstallSourcePrestige=function(){
const root=globalThis;
'use strict';
const HORIZON_LOG=308.25471555991675,ZERO=-1e300;
const effectiveLog=(peakLog,horizon=HORIZON_LOG,dilation=0)=>peakLog>horizon?(dilation===0?horizon:horizon+(peakLog-horizon)*dilation):peakLog;
const novaKnee=({req=40,start=10,perAnomaly=32,completed=0,ceiling=50,soft=true})=>soft?Math.max(req+start,Math.min(ceiling,req+start+perAnomaly*completed)):1e300;
function collapseKnee({req=12,start=6,step=1.5,multiplier=1.8,lifeCollapses=0,lifeBestCollapseLog=0,novaSoftLog=306,soft=true}={}){
 return soft?Math.max(req+start,Math.min(req+start+step*lifeCollapses,multiplier*lifeBestCollapseLog,novaSoftLog)):1e300;
}
function softBaseLog({peakLog,req,exponent,knee,width,power=1,soft=true}){
 const linear=(peakLog-req)*exponent,over=peakLog-knee;
 return !soft||!(over>0)?linear:(knee-req)*exponent+power*Math.log10(1+over/width);
}
function floorLog(log){
 if(log<-1)return ZERO;
 if(log>=17)return log;
 const n=Math.floor(10**log);return n>0?Math.log10(n):ZERO;
}
function ordinaryGainLog({peakLog,req,exponent,knee,width,power=1,multiplierLog=0,horizon=HORIZON_LOG,dilation=0,soft=true}){
 if(peakLog<req-1e-12)return ZERO;
 return floorLog(softBaseLog({peakLog:effectiveLog(peakLog,horizon,dilation),req,exponent,knee,width,power,soft})+multiplierLog);
}
function singularityGainLog({peakLog,horizon=HORIZON_LOG,runHorizon=false,base=3,exponent=3,multiplierLog=0}){
 if(!runHorizon&&peakLog<horizon-1e-12)return ZERO;
 return Math.max(0,floorLog(Math.log10(base)+exponent*Math.log10(Math.max(peakLog,horizon)/horizon)+multiplierLog));
}
function genesisGainLog({peakLog,genesisPeakLog=ZERO,req=1000,rung=0,exponent=0,perRung=.4,multiplierLog=0}){
 const peak=Math.max(peakLog,genesisPeakLog);
 if(peak<req-1e-12)return ZERO;
 return Math.max(0,floorLog(exponent*Math.log10(peak/req)+Math.log10(1+perRung*rung)+multiplierLog));
}
const hintSeconds=lifeGeneses=>lifeGeneses>=50?2:45;
function collapseRecommended({canCollapse,canNova,lifeCollapses,age,gainLog,layerTotalLog,logEff,knee}){
 return !!canCollapse&&!canNova&&(lifeCollapses===0||(age>=10&&gainLog>=layerTotalLog+Math.log10(.5)-1e-12)||age>=300||logEff>=knee);
}
function singularityRecommended({canSingularity,breached,lifeSingularities,lifeGeneses,age,gainLog,layerTotalLog}){
 return !!canSingularity&&(!breached||lifeSingularities===0||gainLog>=layerTotalLog+Math.log10(.3)-1e-12||age>=hintSeconds(lifeGeneses));
}
function prestigeCondition(ctx){
 const {kind,age,mode=0,gainLog,amountLog=0,time=1,gate=true,logEff,knee,novaKneeLog,horizon=HORIZON_LOG,recordHold=3,novaCycleOpen=false,novaWaitCode,novaHeld=false,singularityAge=0,canNova=false,singularityCount=0,breached=false,recommended=false}=ctx;
 if(kind==='nova'&&novaCycleOpen&&logEff>=Math.min(novaKneeLog,horizon-recordHold))return novaWaitCode===0||(novaWaitCode===8&&singularityAge<=5);
 if(age<1||(kind==='collapse'&&canNova)||(kind==='nova'&&novaHeld))return false;
 if(kind==='singularity'&&singularityCount===0)return true;
 if(mode===3){if(gate&&kind!=='singularity')return logEff>=knee||age>=300;return kind==='singularity'&&breached&&singularityCount>0?recommended:true}
 if(mode===2)return age>=Math.max(1,time);
 if(mode===1){const amountReady=gainLog>=Math.max(0,amountLog)-1e-12;return amountReady&&(kind!=='nova'||!gate||logEff>=novaKneeLog||age>=300)}
 return recommended;
}
function genesisWanted({canGenesis,age,minDelay,climbLeft=0,primReserved=false,relicFullEnabled=false,relicsFull=false,mode=0,gainLog,amountLog=0,oaMinLoop=0,time=0,recommended=false}){
 if(!canGenesis||age<minDelay||climbLeft>0||primReserved)return false;
 return relicFullEnabled&&relicsFull|| (mode===1?gainLog>=Math.max(0,amountLog)-1e-12:mode===2?age>=Math.max(oaMinLoop,time):mode===3?true:recommended);
}
function selectReset({genesis=false,singularity=false,nova=false,collapse=false,anomalyActive=false}){if(anomalyActive)return null;return genesis?'genesis':singularity?'singularity':nova?'nova':collapse?'collapse':null}
const api=Object.freeze({HORIZON_LOG,ZERO,effectiveLog,novaKnee,collapseKnee,softBaseLog,floorLog,ordinaryGainLog,singularityGainLog,genesisGainLog,hintSeconds,collapseRecommended,singularityRecommended,prestigeCondition,genesisWanted,selectReset});
root.OGSourcePrestige=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
};
globalThis.OGInstallSourcePrestige();
