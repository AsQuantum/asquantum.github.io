/* Shared layer lifecycle. No DOM, wall clock, currency representation or game rules. */
globalThis.OGInstallProgression=function(){
'use strict';
const TICK_SECONDS=0.05;
const LEGACY_CYCLE_ENABLED=false; // old segment maps are not compatible with global ticks
const forecasts=new Map();
// Purchase is atomic: validate before touching balance or levels. Each layer
// supplies its own resource math (wide values or logarithmic balances).
function purchase({allowed=true,balance,cost,compare,subtract,commit}){
 if(!allowed||cost==null||!(compare(balance,cost)>=0))return false;
 commit(subtract(balance,cost));return true;
}
// Child layers own reset rules. Never resume production with a reset snapshot:
// resetFrom is transient inheritance only; resume preserves the whole state.
function childDriver(simulate,options){
 const run=overrides=>simulate({...options(),...overrides});
 return Object.freeze({
  advance:(snapshot,seconds,stopCondition,overrides={})=>run({...overrides,resume:snapshot,seconds,stopCondition}),
  resume:(snapshot,overrides={})=>run({...overrides,resume:snapshot,seconds:0}).points[0],
  reset:(snapshot,overrides={})=>run({...overrides,resume:null,resetFrom:snapshot,seconds:0}).points[0]
 });
}
// A command is dispatched by its owning layer, not by UI or forecast worker.
function isManualReset(q){
 return !!q&&(['supernova','singularity','genesis','freeze','bhBurst'].includes(q.kind)||q.kind==='lower'&&q.action==='collapse');
}
// All layers share a single manual big-reset slot per game tick.
function isBigReset(q){return isManualReset(q)&&q.kind!=='bhBurst';}
function selectManualResets(requests){
 let bigResetSeen=false;
 return uniquePurchases(requests).filter(q=>{
  if(!isManualReset(q))return false;
  if(!isBigReset(q))return true;
  if(bigResetSeen)return false;
  bigResetSeen=true;return true;
 });
}
function commandKey(q){
 if(isManualReset(q))return JSON.stringify([q.kind,q.kind==='lower'?q.action:null,null,null,null]);
 return JSON.stringify([q.kind,q.action??null,q.index??null,q.symbol??null,q.tier??null]);
}
function uniquePurchases(requests){
 const seen=new Set();
 return (Array.isArray(requests)?requests:[]).filter(q=>{
  if(!q||typeof q.kind!=='string')return false;
  const key=commandKey(q);
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
}
function dispatch(handlers,command){
 const handler=command&&Object.hasOwn(handlers,command.kind)?handlers[command.kind]:null;
 return handler?handler(command):false;
}
// The shared forecast entry point is used by local execution and both worker modes.
function registerForecast(kind,simulate){
 if(typeof simulate!=='function')throw TypeError('Invalid layer forecast: '+kind);
 forecasts.set(kind,simulate);
}
function forecast(kind,options){
 const run=forecasts.get(kind);if(!run)throw Error('Unknown forecast layer: '+kind);
 return run(options);
}
function handleForecast({data},post){
 try{post({result:forecast(data.kind,data.options)})}
 catch(e){post({error:String(e)})}
}
globalThis.OGProgression=Object.freeze({TICK_SECONDS,LEGACY_CYCLE_ENABLED,purchase,childDriver,dispatch,uniquePurchases,isManualReset,isBigReset,selectManualResets,commandKey,registerForecast,forecast,handleForecast});
};
globalThis.OGInstallProgression();
