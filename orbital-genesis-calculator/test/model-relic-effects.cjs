const assert=require('node:assert/strict');
require('../scripts/features/late-era-data.js');
require('../scripts/models/relic-effects.js');
const R=OGRelicEffects;
assert.equal(R.data().length,48);
for(const i of [12,14,15])assert.equal(R.data()[i][0],'allOrbit');
for(const item of R.data())for(let l=1;l<=20;l++){
 const v=R.value(item,l),[,kind,n]=item;
 if(kind==='pow10'||kind==='initial10')assert.equal(v.exponent,n*l);
 else if(kind==='pow')assert.equal(v.amount,n**l);
 else if(kind==='reduction')assert.equal(v.amount,100*(1-n**l));
 else assert.equal(v.amount,n*l);
 assert.ok(!/NaN|Infinity|undefined/.test(R.display(item,l)));
}
assert.equal(R.display(R.data()[0],20),'×1e60');
assert.equal(R.display(R.data()[0],1),'×1e3');
assert.equal(R.display(R.data()[0],99),'×1e60');
assert.equal(R.formula(R.data()[0],'20'),'10^{3\\times 20}');
assert.ok(R.formula(R.data()[8]).startsWith('-(1-'));
for(const L of [1,12,20])for(const k of new Set(R.data().map(x=>x[0]))){
 const old=R.data().filter(x=>x[0]===k).reduce((a,[_,kind,n])=>a*(kind==='pow10'?10**(n*L):kind==='pow'?n**L:1),1);
 assert.equal(R.multiplier(k,L),old);
 const log=R.data().filter(x=>x[0]===k).reduce((a,[_,kind,n])=>a+(kind==='pow10'?n*L:kind==='pow'?L*Math.log10(n):0),0);
 assert.equal(R.logMultiplier(k,L),log);
 const set=R.sets().flat().filter(x=>x[0]===k&&x[2]).reduce((a,x)=>a*x[2]**1.5,1);
 assert.equal(R.setMultiplier(k),set);
}
assert.equal(R.setLogMultiplier('orbitSpeed','allOrbitSpeed'),R.sets().flat().reduce((a,[k,_,b])=>a+(b&&['orbitSpeed','allOrbitSpeed'].includes(k)?1.5*Math.log10(b):0),0));
console.log('PASS 48 relics x 20 levels, shared displays, formulas and numerical profile');
