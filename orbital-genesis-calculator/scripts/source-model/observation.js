/* Observation and transient time slots: OGEngine TxSlotEvent, TxNextStartFn, Cx2RateFn; source data og_data.json. */
(function(){
'use strict';
const data={"transients":{"slotMin":30,"chance":0.3333333333333333,"windowSec":180,"boostMin":3,"boostMax":6,"boostSec":600,"burstFind":0.25,"quickSec":10,"fadeSec":20,"salt":7919,"scanSlots":48,"types":[29,25,30,24,26,27,28,31]},"season":{"on":true,"enabled":true,"tzMin":540,"fromM":10,"fromD":26,"fromH":0,"toM":11,"toD":3,"share":0.5},"codex":{"rollSec":10,"rate":[0.08,0.02,0.003,0.0007],"stageLog":[0,20,45,0,500],"first":34,"v2On":true,"v2Rate":[0.0045,0.0032,0.00022,0.00012],"v2Need":24,"v2Aim":3,"v2First":48},"types":["LATE_OBJECT_3_5","LATE_OBJECT_3_1","LATE_OBJECT_3_6","LATE_OBJECT_3_0","LATE_OBJECT_3_2","LATE_OBJECT_3_3","LATE_OBJECT_3_4","LATE_OBJECT_3_7"]};
const c=data.transients,b=data.codex,season=data.season,slotMs=c.slotMin*60000;
function seasonYear(ms){
 if(!season.on||!season.enabled)return 0;
 const d=new Date(ms+season.tzMin*60000),md=(d.getUTCMonth()+1)*100+d.getUTCDate(),a=season.fromM*100+season.fromD,z=season.toM*100+season.toD,early=md===a&&d.getUTCHours()<season.fromH;
 if(a<=z)return md>=a&&md<=z&&!early?d.getUTCFullYear():0;
 return md>=a&&!early?d.getUTCFullYear():md<=z?d.getUTCFullYear()-1:0;
}
function transientAtSlot(slot){
 const h=(slot+c.salt)*.6180339887498949;
 let seed=(Math.floor((h-Math.floor(h))*2147483646)+1)|0,u=[];
 for(let i=0;i<7;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;if(i>=2)u.push((seed>>>0)%1000000/1000000);}
 if(u[0]>=c.chance||!c.types.length)return null;
 const start=slot*slotMs+Math.floor(u[1]*Math.max(0,c.slotMin*60-c.windowSec))*1000;
 let type=Math.min(c.types.length-1,Math.floor(u[2]*c.types.length));
 if(u[4]<season.share&&seasonYear(start)>0)type=8;
 const boost=Math.floor((c.boostMin+(c.boostMax-c.boostMin)*u[3])*10+.5)/10;
 return {slot,start,end:start+c.windowSec*1000,type,nameKey:type===8?'SOURCE_TRANSIENT_SEASON':data.types[type],boost};
}
function transientSchedule(now=Date.now(),count=6){
 const startSlot=Math.floor(now/slotMs),current=transientAtSlot(startSlot),active=current&&current.start<=now&&now<current.end?current:null,upcoming=[];
 for(let i=0;i<=c.scanSlots&&upcoming.length<count;i++){const e=transientAtSlot(startSlot+i);if(e&&e.start>now)upcoming.push(e);}
 return {active,upcoming};
}
function observationChance({volume=1,tier=0,observation=1,rareObservation=1,boost=1,aim=false}={}){
 const rate=(volume===1?b.rate:b.v2Rate)[tier];
 if(rate==null)return 0;
 return Math.min(1,Math.max(0,rate*observation*(tier>=2?rareObservation*boost:1)*(volume>1&&aim?b.v2Aim:1)*b.rollSec/3600));
}
const api=Object.freeze({data,slotMs,seasonYear,transientAtSlot,transientSchedule,observationChance});
globalThis.OGSourceObservation=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
