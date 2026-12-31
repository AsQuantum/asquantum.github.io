(function(){
'use strict';
const data=()=>OGLateEraData.relics;
const level=v=>Math.max(1,Math.min(20,Math.round(Number(v)||1)));
function value(item,l){
 const [,kind,n]=item;const lv=level(l);
 switch(kind){
 case 'pow10':case 'initial10':return {kind,exponent:n*lv};
 case 'pow':return {kind,amount:n**lv};
 case 'reduction':return {kind,amount:100*(1-n**lv)};
 default:return {kind,amount:n*lv};
 }
}
function display(item,l,places=null){const v=value(item,l),x=v.amount;
 const decimal=n=>Number(places===null?n.toPrecision(12):n.toFixed(places)).toString();
 switch(v.kind){
 case 'pow10':return '×1e'+v.exponent;
 case 'initial10':return '1e'+v.exponent;
 case 'pow':return '×'+(x>=1e5?x.toExponential(places===null?8:places).replace(/\.?0+e/,'e').replace('e+','e'):decimal(x));
 case 'reduction':return '−'+decimal(x)+'%';
 case 'addPercent':return '+'+decimal(x)+'%';
 case 'seconds':return '+'+decimal(x)+'s';
 default:return '+'+decimal(x);
 }
}
function formula(item,L='L'){const [,kind,n]=item;const product=L==='L'?n+L:n+'\\times '+L;
 switch(kind){
 case 'pow10':case 'initial10':return '10^{'+product+'}';
 case 'pow':return n+'^{'+L+'}';
 case 'reduction':return '-(1-'+n+'^{'+L+'})\\times100\\%';
 case 'addPercent':return '+'+product+'\\%';
 case 'seconds':return '+'+product+'\\,\\mathrm{s}';
 default:return '+'+product;
 }
}
const sets=()=>OGLateEraData.relicSetRewards;
const setValue=(set,index,resonance=true)=>{const [effect,observed,base]=sets()[set][index];return {effect,observed,base,amount:base==null?null:base**(resonance?1.5:1)}};
// Full-profile helpers are pure. Use the caller's level unchanged: analytical
// experiments may use non-UI levels. Log-domain consumers avoid overflow.
const orbitScope=i=>OGLateEraData.relicOrbitScopes[i]??null;
const orbitLogMultiplier=(i,L)=>Object.entries(OGLateEraData.relicOrbitScopes).reduce((a,[k,ids])=>a+(ids.includes(i)?data()[k][2]*L:0),0);
const multiplierItems=k=>data().filter(x=>x[0]===k);
const multiplier=(k,L)=>multiplierItems(k).reduce((a,[_,kind,n])=>a*(kind==='pow10'?10**(n*L):kind==='pow'?n**L:1),1);
const logMultiplier=(k,L)=>multiplierItems(k).reduce((a,[_,kind,n])=>a+(kind==='pow10'?n*L:kind==='pow'?L*Math.log10(n):0),0);
const setItems=(...ks)=>sets().flat().filter(([k,_,base])=>base&&ks.includes(k));
const setMultiplier=(...ks)=>setItems(...ks).reduce((a,[_,__,base])=>a*base**1.5,1);
const setLogMultiplier=(...ks)=>setItems(...ks).reduce((a,[_,__,base])=>a+1.5*Math.log10(base),0);
globalThis.OGRelicEffects=Object.freeze({data,level,value,display,formula,sets,setValue,orbitScope,orbitLogMultiplier,multiplier,logMultiplier,setMultiplier,setLogMultiplier});
})();
