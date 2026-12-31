/* Source reference for OGEngine.LogAdd / LogSub and function_402 ring loop.
 * Deliberately uses the game's double-log representation, not OGWide.
 * Rates/multipliers are inputs from the future source-derived effect evaluator.
 */
'use strict';
const ZERO=-1e300,ZERO_THRESHOLD=-1e299;
const isZero=x=>x<ZERO_THRESHOLD;
function logAdd(a,b){
 if(isZero(a))return isZero(b)?ZERO:b;
 if(isZero(b))return a;
 if(a<b)[a,b]=[b,a];
 const d=b-a;return d<-18?a:a+Math.log10(1+10**d);
}
function logSub(a,b){
 if(isZero(b))return a;
 if(isZero(a))return ZERO;
 const d=b-a;return d>=-1e-12?ZERO:a+Math.log10(1-10**d);
}
function numLog(n){return n>0?Math.log10(n):ZERO}
function logToNumber(l){
 if(isZero(l)||Math.floor(l)<-324)return 0;
 if(Math.floor(l)>308)return Infinity;
 return 10**l;
}
function orbitSegment(state,config,dtGame){
 if(!(dtGame>0))return {state,revolutions:Array(8).fill(0)};
 const amount=state.amount.slice(),progress=state.progress.slice(),revolutions=Array(8).fill(0);
 let energy=state.energy,lifeEnergy=state.lifeEnergy,lifeRevolutions=state.lifeRevolutions;
 const addEnergy=x=>{energy=logAdd(energy,x);lifeEnergy=logAdd(lifeEnergy,x)};
 for(let i=0;i<8;i++){
  const x=progress[i]+config.rps[i]*dtGame;
  if(x<1){progress[i]=x;continue}
  let rev,revLog;
  if(x<1e15){rev=Math.floor(x);revLog=Math.log10(rev);progress[i]=x-rev}
  else{
   revLog=config.rpsLog[i]+Math.log10(dtGame);rev=logToNumber(revLog);
   const p=progress[i]+.137;progress[i]=p-Math.floor(p);
  }
  lifeRevolutions=Math.min(1e300,lifeRevolutions+rev);
  revolutions[i]=rev;
  if(!isZero(amount[i])){
   const out=amount[i]+config.multLog[i]+revLog;
   if(i===0)addEnergy(out);else amount[i-1]=logAdd(amount[i-1],out);
  }
 }
 addEnergy(numLog(config.corePulse*dtGame));
 return {state:{...state,amount,progress,energy,lifeEnergy,lifeRevolutions},revolutions};
}
module.exports={ZERO,isZero,logAdd,logSub,numLog,logToNumber,orbitSegment};
