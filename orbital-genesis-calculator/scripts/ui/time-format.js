/* Shared display of durations, local calendar times and simulation playback. */
(function(){
 'use strict';
 // An elapsed year is 365 days, matching the high-rung prediction chart.
 const yearSeconds=365*86400;
 const units=[[yearSeconds,'HIGH_RUNG_YEAR','HIGH_RUNG_YEAR'],[86400,'HIGH_RUNG_DAY','HIGH_RUNG_DAY'],[3600,'HIGH_RUNG_HOUR','SOURCE_TRANSIENT_HOUR'],[60,'minutes','SOURCE_TRANSIENT_MINUTE'],[1,'seconds','SOURCE_TRANSIENT_SECOND']];
 const pad=n=>String(n).padStart(2,'0');
 /** Durations omit zero components; countdowns keep every component after the first non-zero unit. */
 function formatSpan(seconds,countdown=false){
  if(seconds==null||!Number.isFinite(Number(seconds)))return '—';
  const n=Math.max(0,Number(seconds));
  // Extreme forecasts have no meaningful sub-day precision.
  if(!Number.isSafeInteger(Math.round(n)))return (n/yearSeconds).toExponential(2)+t('HIGH_RUNG_YEAR');
  let ticks=countdown?Math.ceil(n):Math.round(n),parts=[];
  for(const [size,durationKey,countdownKey] of units){
   const value=Math.floor(ticks/size);
   ticks%=size;
   if(value||size===1&&!parts.length||countdown&&(parts.length||size===1))parts.push({value,durationKey,countdownKey});
  }
  return parts.map(({value,durationKey,countdownKey})=>String(value)+t(!countdown&&parts.length===1?durationKey:countdownKey)).join(lang==='zh'||lang==='ja'?'':' ');
 }
 /** Format any duration or accumulated time: full unit for a single component, short units for multiple components. */
 function duration(seconds){return formatSpan(seconds)}
 /** Format remaining time, preserving the seconds field even when it is zero. */
 function countdown(seconds){return formatSpan(seconds,true)}
 /** Calendar dates use the browser's local timezone, with a stable year-first order. */
 function localDateTime(value,{dateOnly=false}={}){
  if(value==null)return '—';
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return '—';
  const date=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  return dateOnly?date:date+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
 }
 /** Compact millisecond stopwatch for the simulation timeline and its chart axes. */
 function playback(seconds){
  const ms=Math.round(Math.max(0,Number(seconds)||0)*1000);
  const days=Math.floor(ms/86400000),hours=Math.floor(ms/3600000)%24,mins=Math.floor(ms/60000)%60;
  return (days?days+t('HIGH_RUNG_DAY')+' ':'')+(days||hours?pad(hours)+':':'')+pad(mins)+':'+pad(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0');
 }
 const timeZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone;
 globalThis.OGTime=Object.freeze({duration,countdown,localDateTime,playback,timeZone});
})();
