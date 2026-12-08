(function(){
'use strict';
const base=Object.freeze([1e15,1e30,3,1e10,1e6,10,100,2]);
const exponent=(resonance=false,law=false)=>(resonance?1.5:1)*(law?2:1);
function effect(i,resonance=false,law=false){return {requirement:.98,main:base[i]**exponent(resonance,law)}}
function format(n){return n>=1000?n.toExponential(2).replace('e+','e'):Number(n.toFixed(2)).toString()}
globalThis.OGUniverseConstants=Object.freeze({base,exponent,effect,format});
})();
