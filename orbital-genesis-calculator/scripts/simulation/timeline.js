/* Sorted sampled timeline operations, used by the single live simulation and route replay. */
(function(root){
'use strict';
function upperBound(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<=time)lo=mid+1;else hi=mid}return lo}
function prefixEnd(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<time-1e-9)lo=mid+1;else hi=mid}return lo}
function indexAt(points,time){return Math.max(0,upperBound(points,time)-1)}
function sample(points,time){return points[indexAt(points,time)]}
function replaceLiveSegment(result,segment,at){
 const end=at+segment.elapsed,points=result.points,begin=prefixEnd(points,at+1e-8),cut=prefixEnd(points,end+1e-8);
 const actual=segment.points.slice(1).map(f=>({...f,time:at+f.time}));
 if(cut-begin===actual.length){for(let i=0;i<actual.length;i++)points[begin+i]=actual[i]}
 else points.splice(begin,cut-begin,...actual);
 const eb=prefixEnd(result.events,at+1e-8),ee=prefixEnd(result.events,end+1e-8);
 result.events.splice(eb,ee-eb,...segment.events.filter(e=>e.time>1e-8).map(e=>({...e,time:at+e.time})));
 return {end,frame:actual.at(-1)};
}
function appendForecast(result,segment,at,cursor){
 if(!result||(at>cursor+1e-8&&result.elapsed!==at)||at+segment.elapsed<=cursor+1e-8)return false;
 if(segment.limit){result.limit=true;result.halt=segment.halt}
 if(segment.elapsed<=0)return false;
 if(at>cursor+1e-9)result.points[result.points.length-1]={...segment.points[0],time:at};
 for(const f of segment.points.slice(1))if(at+f.time>cursor+1e-8)result.points.push({...f,time:at+f.time});
 for(const e of segment.events)if(at+e.time>cursor+1e-8)result.events.push({...e,time:at+e.time});
 result.elapsed=at+segment.elapsed;return true
}
// Keep the last hour plus a one-minute anchor buffer for rolling forecasts.
function trimHistory(result,cursor){
 if(!result?.points.length||cursor-result.points[0].time<=3600)return false;
 const n=Math.min(result.points.length-1,prefixEnd(result.points,cursor-3540));
 if(!n)return false;
 result.points=result.points.slice(n);
 result.events=result.events.filter(e=>e.time>=result.points[0].time);
 return true;
}
root.OGTimeline=Object.freeze({upperBound,prefixEnd,indexAt,sample,replaceLiveSegment,appendForecast,trimHistory});
})(globalThis);
