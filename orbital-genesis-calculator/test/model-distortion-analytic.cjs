const assert=require('node:assert/strict');
const A=require('../scripts/models/distortion-analytic.js'),M=OGMultiverseSelection;
require('../scripts/features/late-era-data.js');

const close=(a,b)=>assert(Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(b)),a+' != '+b);
// Independent generating-function evaluation using truncated polynomial
// products. No recurrence from the production UI is reused.
function coefficient(D){
 const f=M.effects(D),z=1.05*f.energyExponent,p=f.priceGrowthMultiplier;
 const b=A.r.map((r,i)=>Math.log10(2.4)/(10*.95**2*Math.log10(r))* (i===0?z:1)/p);
 let power=[1,...Array(38).fill(0)],H=1;
 for(let k=1;k<=38;k++){
  const next=Array(39).fill(0);
  for(let i=k-1;i<=38;i++)if(power[i])for(let j=1;j<=8&&i+j<=38;j++)next[i+j]+=power[i]*b[j-1];
  power=next;H+=power.reduce((s,x)=>s+x,0);
 }
 return z*(1.25*f.massEffectExponent+.05)*H;
}
const K0=coefficient(M.empty());
let singles=0,combinations=0,cycleCases=0,maxCycleError=0;
for(const P of [1,8,30,100]){
 for(let i=0;i<8;i++)for(let l=0;l<=4;l++){
  const D=M.empty();D[i]=l;
  const a=A.calculate(D,P),f=M.effects(D),r=f.genesisRequirementMultiplier*K0/coefficient(D),g=f.timeMultiplier*f.massGrowthMultiplier*Math.max(1,P-f.powerReduction)/P;
  close(a.first,(1.11*r-.84*f.initialMassLogMultiplier)/(.27*g));
  close(a.same,r*(1.11-.84*f.initialMassLogMultiplier)/(.27*g));singles++;
 }
 const plans=[M.empty(),...Array.from({length:8},(_,i)=>[i]),...OGLateEraData.comboPairs,[0,2,6,7],[1,3,4,5]].slice(1);
 for(const ids of plans)for(const l of [1,2,3,4]){
  const D=M.empty();ids.forEach(i=>D[i]=l);
  const a=A.calculate(D,P),b=coefficient(D);
  maxCycleError=Math.max(maxCycleError,Math.abs(a.K-b));close(a.K,b);cycleCases++;
 }
 // For every legal mixed-level draft, independently reconstruct the
 // 39-step max-plus production cycle with capped dust (no leading dust term).
 const walk=(D,i,used)=>{
  if(i===8){
   const a=A.calculate(D,P),f=M.effects(D),z=1.05*f.energyExponent;
   const coeff=A.r.map(r=>Math.log10(2.4)/(10*.95**2*Math.log10(r)*f.priceGrowthMultiplier));
   const beta=z*(1.25*f.massEffectExponent+.05);
   let h=0,x=Array(8).fill(0);
   for(let t=0;t<39;t++){
    const next=Math.max(h,x[0]+z*coeff[0]*h+beta);
    x=x.map((v,i)=>i===7?0:Math.max(v,x[i+1]+coeff[i+1]*h));h=next;
   }
   close(h,a.K);
   const prev=1e8,next=prev*1.11,normalPrev=prev/K0,normalNext=next/K0,distPrev=prev*f.genesisRequirementMultiplier/a.K,distNext=next*f.genesisRequirementMultiplier/a.K;
   const g=f.timeMultiplier*f.massGrowthMultiplier*Math.max(1,P-f.powerReduction)/P;
   const normalTime=normalNext-.84*normalPrev;
   close(a.first,(distNext-.84*f.initialMassLogMultiplier*normalPrev)/g/normalTime);
   close(a.same,(distNext-.84*f.initialMassLogMultiplier*distPrev)/g/normalTime);
   combinations++;return;
  }
  for(let l=0;l<=4;l++){if(l&&used===4)break;D[i]=l;walk(D,i+1,used+(l>0));}
 };
 walk(M.empty(),0,0);
}
assert.equal(A.calculate([4,4,4,4,4,0,0,0],100),null);
assert.equal(A.calculate(M.empty(),0),null);
console.log({singles,combinations,cycleCases,maxCycleError});
