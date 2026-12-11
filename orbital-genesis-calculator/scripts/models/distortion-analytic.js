/* Fixed-period high-rung asymptotic model: continuous mass clock, 40 settlement phases. No fitted coefficients. */
(function(root){
'use strict';
if(typeof module!=='undefined'&&typeof require==='function'){require('./orbital-data.js');require('./multiverse-selection.js');require('./genesis-bonuses.js');require('./orbit-chain-integral.js')}
const M=root.OGMultiverseSelection;
const G=root.OGGenesisBonuses,k=G.requirementGrowth,q=G.massRetention(),r=root.OG_ORBITAL_DATA.growth,a=r.map(x=>Math.log10(2.4)/(10*.95**2*Math.log10(x))),rest=a.slice(1).reduce((x,y)=>x+y,0),dust=.084;
const cycleSteps=40;
// At the late timer cycle's dust fixed point the dust coefficient is constant.
// H_j = [x^(j-1)] 1 / ((1-x)*(1-sum_i b_i*x^i)).
// The first tick is nova recovery, leaving 39 causal production steps.
function feedback(p,u){
 const z=1.05*u,b=a.map((v,i)=>v*(i===0?z:1)/p),H=[0];
 for(let j=1;j<cycleSteps;j++)H[j]=1+b.reduce((v,c,i)=>v+c*(H[j-i-1]??0),0);
 const h=H[cycleSteps-1],rho=z*dust*h;
 return {H:h,A:1-1/h+z*dust,rho,b};
}
const normal=feedback(1,1),A0=normal.A,B0=1.05*1.3,K0=B0*normal.H/(1-normal.rho);
function calculate(L,P=100){
 if(!M.valid(L)||!Number.isFinite(P)||P<1)return null;
 const f=M.effects(L),p=f.priceGrowthMultiplier,u=f.energyExponent,w=f.massEffectExponent,d=f.genesisRequirementMultiplier,s=f.initialMassLogMultiplier,v=f.timeMultiplier*f.massGrowthMultiplier*Math.max(1,P-f.powerReduction)/P;
 const f40=feedback(p,u),A=f40.A,B=1.05*u*(1.25*w+.05),K=B*f40.H/(1-f40.rho),h=d*K0/K;
 return {p,u,w,d,s,v,A,B,h,K,K0,H:f40.H,H0:normal.H,rho:f40.rho,cycleSteps,first:(k*h-q*s)/((k-q)*v),same:h*(k-q*s)/((k-q)*v),A0,B0,k,q,a:a.slice(),rest};
}
function conditions(L,P=100){
 if(!M.valid(L)||!Number.isFinite(P)||P<1)return null;
 const f=M.effects(L),power=Math.max(1,P-f.powerReduction);
 return Object.freeze({power,normalPower:P,minimumRung:50,active:true,initialMassRetention:q*f.initialMassLogMultiplier,
  massGrowthRatio:f.timeMultiplier*f.massGrowthMultiplier*power/P,capFlowRatio:f.timeMultiplier,
  priceGrowthMultiplier:f.priceGrowthMultiplier,energyExponent:f.energyExponent,massEffectExponent:f.massEffectExponent,
  requirementMultiplier:f.genesisRequirementMultiplier,diskPurchases:false,autoFeed:false,conditional:true});
}
// Conditional energy projection: explicit purchase impulses and actual
// transfer coefficients are required; no fitted energy/mass ratio.
function projectKnownSchedule({initial,transfer,transfers,ticks,orders=[],prices=[]}){
 const C=root.OGOrbitChainIntegral;
 const result=transfers?C.ledger(initial,transfers,orders):C.fixedLedger(initial,transfer,ticks,orders);
 const cost=prices.reduce((sum,p)=>p.paid===false?sum:C.add(sum,C.purchaseCostLog(p.base,p.ratio,p.start,p.end)),-Infinity);
 const debit=C.add(result.debit,cost),energy=C.subtractLog(result.grossEnergy,debit);
 return {...result,stocks:[energy,...result.stocks.slice(1)],debit,conditional:true};
}
const api=Object.freeze({calculate,conditions,projectKnownSchedule,purchaseThreshold:(...args)=>root.OGOrbitChainIntegral.purchaseThreshold(...args),feedback,cycleSteps,r:Object.freeze(r),a:Object.freeze(a),k,q});
root.OGDistortionAnalytic=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
