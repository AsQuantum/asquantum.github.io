/* Shared high-rung research coefficients; independent from the I-IV simulator. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){
 require('./orbital-data.js');require('./orbital-rules.js');require('../features/late-era-data.js');require('./relic-effects.js');require('./genesis-bonuses.js');require('./universe-constants.js');require('./multiverse-selection.js');require('./late-profile.js');require('./supernova-progression.js');
}
const OP=OGOrbitProduction,Rules=OGOrbitalRules,E=OGSupernovaProgression,O=OG_ORBITAL_DATA,M=OGMultiverseSelection,G=OGGenesisBonuses,log=Math.log10,ln=Math.LN10;
const zero=M.empty(),sum=a=>a.reduce((x,y)=>x+y,0),pl=a=>sum(a.map(log));
const add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const logex=x=>x>16?x:Math.log(Math.expm1(ln*x))/ln;
const relic=OGRelicEffects.logMultiplier,set=OGRelicEffects.setLogMultiplier;
// Frozen permanent bonuses, derived from existing effect catalogue. Remaining
// dynamic modifiers explicitly passed as log multipliers, not assumed known.
function fullConfig({P=80,L=12,C=1e11,pulse=35,achievement=1,achievementEffects=null,H=0,Ar=10,U=10,Na=5,Al=5,
  energyExtraLog=0,allExtraLog=0,speedExtraLog=0,flowExtra=1,massExtra=1,crown=true, dustLog=0,earnedDustLog=dustLog,coreLog=0,dmLog=0,singularities=0,achievementCount=0,Ag=5,Ca=5,Ni=4,Ne=5,Olevel=10,Nlevel=5,He=10,Cu=5,Li=5,Klevel=5,Mg=5,Slevel=5,syzygy=true,wind=10}={}){
 const all=OP.analytical({L,C,pulse,achievement,achievementEffects,crown,allExtraLog}),allSources=all.sources,permanent=OGLateProfile.permanentSources(L);
 const ach=OP.fromOptions({achievementEffects,achievements:achievementCount,achievementMultiplier:achievement}),af=k=>OP.achievementFactor(ach,k);achievementCount=ach.count;
 const energySources={...permanent.energy,trials:25,stages:25,researchFixed:40,anomaly:37*log(1.2),hydrogen:H*log(2),upgrade:log(2),star15:log(5),star19:2*log(1+add(0,earnedDustLog)),wind:log(wind),dust:(.6+E.elementEffect('Ca',Ca))*add(0,dustLog),cores:(.3+E.elementEffect('Ag',Ag))*add(0,coreLog),nickel:E.elementEffect('Ni',Ni)*log(306-39),neon:achievementCount*log(E.elementEffect('Ne',Ne)),dark:1.5*add(0,dmLog),syzygy:syzygy?pl([5,2,1.5,2,E.elementEffect('He',He),10,af('alignment')])+relic('syzygy',L)+log(OGUniverseConstants.effect(6,true,true).main):0,other:energyExtraLog};
 const speedSources={stars:pl([1.2,Rules.starRevolution({star:true,constellation:true})]),...permanent.speed,achievement:log(af('revolution')),oxygen:log(E.elementEffect('O',Olevel)),singularities:log(1+log(1+singularities)),overdrive:log(1+.1+.1+.1+.04*(Li+Klevel)+.2*L+3+.25),syzygy:syzygy?log(Rules.conjunctionSpeed(true)):0,other:speedExtraLog};
 const c={P,L,C,pulse,achievementEffects:ach,q:.84,flow:1.25*1.2*1.5*Math.sqrt(1+Math.min(1000,C))*1.05**L*1.1*1.25*1.1*(E.elementEffect('Ar',Ar))*flowExtra,
 massBonus:1.25*2*1.1**L*1.1*1.2*(E.elementEffect('U',U))*massExtra,k:.00021/ln,step:.05,
 tier:Rules.tierBase({upgrade:1,star:true,bonus:E.elementEffect('Na',Na),anomaly:true}),Al,wellPerLevel:Rules.wellPerLevel({upgrade:1,star23:true,star26:true,bonus:E.elementEffect('N',Nlevel),anomaly:true}),heat:1.05,initialEnergyLog:Math.max(15,10*L),allLog:all.log,energyLog:sum(Object.values(energySources)),speedLog:sum(Object.values(speedSources)),
 specific:OGLateProfile.specificOutputLogs(L).map((v,i)=>v+(i<4?log(2):0)),
 specificSpeed:OGLateProfile.specificSpeedLogs(L),
 sources:{allSources,energySources,speedSources},requirement:{...G.fullRequirement,relicLevel:L}};
 c.autoClickLog=add(0,log(.005*3*10*(Cu+2*L))+relic('click',L)+set('click')+log(af('click'))-c.specificSpeed[0]);c.syzygy=syzygy;c.syzygyCharge=45*.75*.8*.7*(E.elementEffect('S',Slevel))*.9**L;c.syzygyDuration=8+4+E.elementEffect('Mg',Mg)+10+5*L+3;c.overdriveLimit=.1+.1+.1+.04*(Li+Klevel)+.2*L+3+.25;c.overdriveDecay=.05*.5*.85**Li;return c;
}
function state(D,c){
 if(!M.valid(D)||!(c.P>=1))throw Error('invalid levels/power');
 const f=M.effects(D),p=Math.max(1,c.P-f.powerReduction),dt=c.flow*f.timeMultiplier*p*c.step;
 const price=O.growth.map(x=>log(x)*.95*(E.elementEffect('Al',c.Al))*f.priceGrowthMultiplier),base=O.base.map(log),a=price.map(x=>log(c.tier)/(10*x));
 const z=c.heat*f.energyExponent,alpha=sum(a.slice(1))+z*a[0],beta=z*(1.25*f.massEffectExponent+.05),g=c.k*dt/c.step*c.massBonus*f.massGrowthMultiplier;
 const ci=O.period.map((v,i)=>c.allLog+c.specific[i]+c.speedLog+c.specificSpeed[i]+log(dt/v)-a[i]*base[i]);
 ci[0]=z*(c.allLog+c.energyLog+c.specific[0]-a[0]*base[0])+c.speedLog+c.specificSpeed[0]+log(dt);
 return {f,dt,progressDt:c.flow*f.timeMultiplier*c.step,price,base,a,z,alpha,beta,g,v:g*c.step,ci};
}
const target=(n,D,c)=>G.requirementLog(n,{...c.requirement,distortionLevel:D[7]});
function weak(e,s,c,counts=null){
 const p=counts||s.price.map((r,i)=>Math.max(0,Math.floor((e-s.base[i])/r)+1));
 const well=Math.max(0,Math.floor((e-3)/log(7))+1);
 const speed=log(1+c.wellPerLevel*well),energy=pl([1+.02*sum(p),1+well/10,1+Math.max(0,e)]);
 return {speed,energy};
}
function threshold(n,D,c){
 const s=state(D,c),e=target(n,D,c),w=s.beta*s.v/(1-s.alpha);
 if(!(w>0))throw Error('non-subcritical model');
 const u=weak(e,s,c);let B=log(Math.max(1,(e-s.base[7])/s.price[7])),ss=0;
 for(let i=7;i>=1;i--){ss+=s.a[i]*w;B+=s.ci[i]+u.speed-logex(ss)}
 B+=s.ci[0]+s.z*u.energy+u.speed+c.autoClickLog-logex(w);
 const raw=((1-s.alpha)*e-B)/s.beta;
 return {e,alpha:s.alpha,beta:s.beta,B,raw,m:Math.max(0,raw),g:s.g,w};
}
// m0 is pre-distortion initial mass logarithm, not previous final mass.
function approx(n,D,m0,c){
 const h=threshold(n,D,c),initial=m0*M.effects(D).initialMassLogMultiplier;
 return {...h,m0:initial,time:Math.max(0,h.m-initial)/h.g};
}

// Causal eight-orbit recurrence (all values in log domain). Ignores wallet
// debits, resets, dormancy and phase boundaries, but keeps floor tier and lag.
function climb(n,D,m0,c){
 const s=state(D,c),goal=target(n,D,c),tier=log(c.tier);
 let m=m0*s.f.initialMassLogMultiplier,e=c.initialEnergyLog,N=Array(8).fill(-Infinity),p=Array(8).fill(0),ticks=0;
 function buy(){for(let i=0;i<8;i++){const z=Math.max(0,Math.floor((e-s.base[i])/s.price[i])+1);if(z>p[i]){N[i]=add(N[i],log(z-p[i]));p[i]=z}}}
 buy();
 for(;ticks<2e6&&e<goal;ticks++){
  const old=N.slice(),u=weak(e,s,c,p);
  for(let i=7;i>=1;i--)N[i-1]=add(N[i-1],old[i]+s.ci[i]+u.speed+s.a[i]*s.base[i]+tier*Math.floor(p[i]/10));
  e=add(e,old[0]+s.ci[0]+s.z*u.energy+u.speed+c.autoClickLog+s.z*s.a[0]*s.base[0]+s.z*tier*Math.floor(p[0]/10)+s.beta*m);
  m+=s.v;if(e<goal)buy();
 }
 if(e<goal)throw Error('tick limit');
 return {time:ticks*c.step,m,e,ticks};
}
const single=(i,L=4)=>zero.map((_,j)=>i===j?L:0);
function compare(n,D,c,m0){
 // Reference starting mass supplied by caller; if absent use approximate
 // previous normal threshold only for an explicitly synthetic example.
 const x=m0??c.q*threshold(n-1,zero,c).m,y=c.q*threshold(n-1,D,c).m;
 const N=approx(n,zero,x,c),F=approx(n,D,x,c),S=approx(n,D,y,c);
 const nt=climb(n,zero,x,c),ft=climb(n,D,x,c),st=climb(n,D,y,c);
 return {n,D,x,y,N,F,S,nt,ft,st,first:N.time?F.time/N.time:null,same:N.time?S.time/N.time:null,tickFirst:ft.time/nt.time,tickSame:st.time/nt.time};
}
// Both initial mass inputs are before the current distortion's inheritance penalty.
function predict(n,D,m0,c,{cutoff=10}={}){
 const h=approx(n,D,m0,c);
 if(h.time<cutoff)return {...climb(n,D,m0,c),method:'causal'};
 return {...h,m:h.m,method:'affine'};
}
function ratio(n,D,P,m0,m0D=m0,options={}){
 if(n<50||!Number.isFinite(m0)||m0<0||!Number.isFinite(m0D)||m0D<0)throw Error('requires rung >=50 and nonnegative log mass');
 const c=fullConfig({...options,P}),a=predict(n,zero,m0,c),b=predict(n,D,m0D,c);
 return {normal:a,distorted:b,ratio:a.time>0?b.time/a.time:null};
}
globalThis.OGGenesisCycleEffects=Object.freeze({fullConfig,state,target,threshold,approx,climb,compare,single,predict,ratio});
if(typeof module!=='undefined')module.exports=OGGenesisCycleEffects;
})();
