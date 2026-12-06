/* Standalone legacy V/VII/VIII calculator math. Not a continuous I–IV simulation layer.
 * All inputs are explicit; no DOM, storage, translation or wall-clock dependency. */
(function(root){
'use strict';
const debuffBase=Object.freeze([1.05,.97,.85,.95,.95,2,.85,1.05]);
function target(n,k,bonus){return n<1?0:1000*bonus*(n<=20?1:Math.pow(k,n-20))}
function elapsed(reachedLevel,priorReachedLevel,g,{k,bonus,q,massEffect:e}){
 if(reachedLevel<0)return 0;
 if(!(q>=0&&q<=1&&e>0&&g>0&&priorReachedLevel>=0))return NaN;
 // Reached/current levels: inherit from Genesis P-1, then inherit into Lv0.
 let massExp=target(priorReachedLevel-1,k,bonus)/e*q,elapsed=0;
 for(let level=1;level<=reachedLevel;level++){
  massExp*=q;const required=target(level,k,bonus)/e,dt=Math.max(0,(required-massExp)/g);
  elapsed+=dt;massExp+=g*dt;
 }
 return elapsed;
}
function debuffFactor(i,lv){const L=Math.max(1,Math.min(4,Number(lv)||4)),x=debuffBase[i];switch(i){case 0:case 7:return 1+(x-1)*L;case 1:case 2:case 4:case 6:return Math.pow(x,L);case 3:return 1-(1-x)*L;case 5:return x*L;default:return NaN}}
function comboFactors(levels,{power:p,spark:rs}){
 const on=i=>levels[i]>0,x=i=>on(i)?debuffFactor(i,levels[i]):(i===5?0:1);
 const a=x(1)*x(4)*(1-(on(0)?rs*(1-Math.pow(x(0),-8)):0));
 return {a,h:x(7)/a,s:x(3),v:x(2)*x(6)*(p-x(5))/p,target:x(7)};
}
function comboRatio(levels,{k,q,power:p,spark:rs},same){
 const {a,s,v,target}=comboFactors(levels,{power:p,spark:rs}),d=k-q;
 if(!(a>0&&v>0&&d>0&&p>0&&q>=0&&k>0&&rs>=0&&rs<=1))return NaN;
 const distance=same?target*(k-q*s)/a:(k*target/a-q*s);
 return distance>0?distance/d/v:0;
}
function comboElapsed(reachedLevel,priorReachedLevel,g,levels,previousSame,params){
 if(reachedLevel<0)return 0;
 const {k,bonus,q,massEffect:e}=params,{h,s,v}=comboFactors(levels,params);
 if(!(q>=0&&q<1&&e>0&&g>0&&priorReachedLevel>=0&&h>0&&s>0&&v>0))return NaN;
 let massExp=target(priorReachedLevel-1,k,bonus)/e*q*(previousSame?h:1),elapsed=0;
 for(let level=1;level<=reachedLevel;level++){
  massExp*=q*s;const required=h*target(level,k,bonus)/e,dt=Math.max(0,(required-massExp)/(g*v));
  elapsed+=dt;massExp+=dt*g*v;
 }
 return elapsed;
}
const api=Object.freeze({debuffBase,target,elapsed,debuffFactor,comboFactors,comboRatio,comboElapsed});
root.OGLegacyGenesis=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
