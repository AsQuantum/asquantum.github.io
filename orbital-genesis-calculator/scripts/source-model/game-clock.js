/* Source reference: OGEngine.__0_Tick, AddFixedTime, function_405.
 * Real elapsed time and game-production time are separate.
 * This module is not yet substituted into the old video-derived simulator.
 */
'use strict';
const REAL_TICK_SECONDS=.05, REAL_FRAME_CAP=60, EPS=1e-12;
function tickPlan({elapsed=0,carry=0,heatOpen=false,ready=true}={}){
 if(!ready)return {mode:'paused',steps:[],carry,planSeconds:0};
 let dt=Number.isNaN(elapsed)?0:Math.min(elapsed,REAL_FRAME_CAP);
 if(heatOpen){
  if(dt<=0)return {mode:'fixed',steps:[],carry,planSeconds:0};
  const total=carry+dt,n=Math.floor((total+EPS)*20);
  let next=total-n*REAL_TICK_SECONDS;if(Math.abs(next)<EPS)next=0;
  return {mode:'fixed',steps:Array(n).fill(REAL_TICK_SECONDS),carry:next,planSeconds:n*REAL_TICK_SECONDS};
 }
 if(dt>0&&carry>0){dt+=carry;carry=0}
 return {mode:'variable',steps:[dt],carry,planSeconds:dt};
}
// Constant-settings reference for the black-hole phase split in function_405;
// actual runtime recalculates effects between segments and has a guard branch.
function splitBlackHole({elapsed,primSpeed=1,boost=1,offline=false,unlocked=false,active=false,t=0,idle=90,duration=10,power=3,baseScale=1}){
 let left=elapsed*primSpeed*(offline?1:boost),segments=[],guard=0;
 if(!(idle>0&&duration>0&&baseScale>0&&power>0))throw Error('Invalid phase constants');
 while(left>EPS){
  if(!unlocked){segments.push({real:left,game:left*baseScale,activeGame:0});break}
  if(guard>=12){
   const cycle=idle+duration,avg=baseScale*(idle+duration*power)/cycle;
   segments.push({real:left,game:left*avg,activeGame:left*duration/cycle*baseScale*power,averaged:true});
   const offset=((active?idle+t:t)+left)%cycle;
   active=offset>=idle;t=active?offset-idle:offset;break;
  }
  let seg=Math.min(left,Math.max(0,(active?duration:idle)-t));
  if(seg>0){const game=seg*baseScale*(active?power:1);segments.push({real:seg,game,activeGame:active?game:0})}
  left-=seg;t+=seg;
  if(t>=(active?duration:idle)-1e-9){active=!active;t=0}
  guard++;
 }
 return {segments,active,t};
}
module.exports={REAL_TICK_SECONDS,REAL_FRAME_CAP,tickPlan,splitBlackHole};
