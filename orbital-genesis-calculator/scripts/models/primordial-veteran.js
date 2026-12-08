/* Official sample fit; not source-code verified. */
(function(){
'use strict';
const multiplier=n=>1+2/(1+(50/n)**3);
const display=n=>Math.round(multiplier(n)*100);
function infer(raw){
 const v=typeof raw==='string'&&raw.trim()===''?NaN:Number(raw),target=Math.round(v*100);
 if(!Number.isFinite(v)||v<1||v>3||Math.abs(v*100-target)>1e-8)return {valid:false,count:null,flow:1};
 let lo=0,hi=1;while(display(hi)<target)hi*=2;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(display(mid)<target)lo=mid+1;else hi=mid}
 if(display(lo)!==target)return {valid:false,count:null,flow:1};
 return {valid:true,count:lo,flow:multiplier(lo)};
}
const api=Object.freeze({multiplier,infer});
globalThis.OGPrimordialVeteran=api;if(typeof module!=='undefined')module.exports=api;
})();
