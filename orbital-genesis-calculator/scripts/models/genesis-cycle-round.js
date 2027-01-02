/* Shared active-only numerical research engine, 50ms base clock. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){
 require('./genesis-cycle-effects.js');require('./wide.js');require('./progression.js');require('./supernova-progression.js');require('./blackhole.js');require('./orbit-chain-integral.js');
}
const R=OGGenesisCycleEffects,Chain=OGOrbitChainIntegral;
const W=OGWide,E=OGSupernovaProgression;
const O=OG_ORBITAL_DATA,M=OGMultiverseSelection,log=Math.log10,ln=Math.LN10;
const zero=M.empty(),add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const sub=(a,b)=>b===-Infinity?a:b>=a?-Infinity:a+Math.log(-Math.expm1((b-a)*ln))/ln;
const sum=a=>a.reduce(add,-Infinity);
const relic=OGRelicEffects.logMultiplier,set=OGRelicEffects.setLogMultiplier;
function series(first,r,n){
 if(n<=0)return -Infinity;
 return first+(n-1)*r+Math.log(-Math.expm1(-n*r*ln)/-Math.expm1(-r*ln))/ln;
}
// All items cheaper than a conservative common threshold are affordable.
// Remaining individual purchases are settled in ascending order.
function buyWallet(wallet,N,p,s,well=0){
 const counts=Array(8).fill(0);
 if(!Number.isFinite(wallet))return {wallet,counts,well};
 const firsts=s.base.map((v,i)=>({i,v})).filter(x=>p[x.i]===0);if(well===0)firsts.push({i:8,v:3});
 for(const {i,v} of firsts.sort((a,b)=>a.v-b.v||a.i-b.i)){if(v>wallet)break;if(i===8)well++;else{wallet=sub(wallet,v);p[i]++;counts[i]++}}
 const limit=wallet-log(s.price.reduce((a,r)=>a+1/(-Math.expm1(-r*ln)),0))-1e-8;
 const costs=[],prefix=Array(8).fill(0);
 for(let i=0;i<8;i++){
  const first=s.base[i]+p[i]*s.price[i],n=Math.max(0,Math.floor((limit-first)/s.price[i])+1);
  prefix[i]=n;counts[i]+=n;costs.push(series(first,s.price[i],n));
 }
 wallet=sub(wallet,sum(costs));
 for(let i=0;i<8;i++)p[i]+=prefix[i];
 const wr=log(7);well=Math.max(well,Math.floor((limit-3)/wr)+1);
 for(let k=0;k<256;k++){
  const prices=s.price.map((r,i)=>s.base[i]+p[i]*r);
  let i=0;for(let j=1;j<8;j++)if(prices[j]<prices[i])i=j;
  well=Math.max(well,Math.floor((Math.min(wallet,prices[i])-3)/wr)+1);
  if(prices[i]>wallet)break;
  wallet=sub(wallet,prices[i]);p[i]++;counts[i]++;
  if(k===255)throw Error('purchase tail bound exceeded');
 }
 for(let i=0;i<8;i++)if(counts[i])N[i]=add(N[i],log(counts[i]));
 return {wallet,counts,well};
}
// The actual Windbox timer restarts at every lower-layer reset. The fixed
// option is only for the agreed late-rung research simplification.
function windMultiplier(gameAge,c){return c.input.windFixed?1:OGOrbitalRules.windEnergy(gameAge)}
function config(options={}){
 const input={...options},levels=options.elementLevels;
 if(levels)options={...options,H:levels.H||0,Clevel:levels.C||0,He:levels.He||0,Li:levels.Li||0,Nlevel:levels.N||0,Olevel:levels.O||0,Ne:levels.Ne||0,Na:levels.Na||0,Mg:levels.Mg||0,Al:levels.Al||0,Si:levels.Si||0,Slevel:levels.S||0,Ar:levels.Ar||0,Klevel:levels.K||0,Ca:levels.Ca||0,Fe:levels.Fe||0,Ni:levels.Ni||0,Cu:levels.Cu||0,Ag:levels.Ag||0,U:levels.U||0};
 const c=R.fullConfig(options),L=c.L;
 const Clevel=options.Clevel??50,Fe=options.Fe??0,af=k=>OGOrbitProduction.achievementFactor(c.achievementEffects,k);
 const initialDustLog=options.initialDustLog??Math.max(3*L,E.elementEffect('Si',options.Si??5));
 const dustRewardLog=log(2*3*2*2*Math.max(1,100-39))+Clevel*log(2)+relic('dust',L)+set('dust')+30+2+3+log(af('dust'));
 // Fixed Nova reward sources, excluding milestone-dependent x12.
 const novaRewardLog=log(2*2*5)+Fe*log(1.5)+3+relic('nova',L)+set('nova')+18+5+3*OGLateEraData.probeEffects.filter(x=>x==='nova').length+log(3*10*1e3*100*1e4)+log(af('novaCore'));
 return {...c,input,elementLevels:levels?{...levels}:null,autoElements:!!options.autoElements,feedFraction:0,resetEnergyLog:options.resetEnergyLog??c.initialEnergyLog,initialDarkLog:options.initialDarkLog??-Infinity,initialEarnedDarkLog:options.initialEarnedDarkLog??-Infinity,initialSingularities:options.initialSingularities??0,initialDustLog,recordStart:options.recordStart??100,capStart:options.capStart??100,capGrowth:options.capGrowth??1.02,
  dustRewardLog:options.dustRewardLog??dustRewardLog,novaRewardLog:options.novaRewardLog??novaRewardLog,
  dustExp:.6+E.elementEffect('Ca',options.Ca??5),coreExp:.3+E.elementEffect('Ag',options.Ag??5),Ni:options.Ni??4,Si:options.Si??5,
  Cu:options.Cu??5,autoClick:(options.Cu??5)+2*L,novaPolicy:options.novaPolicy??'none',capMax:306,
  // Unknown carry-in balances and late XI bonuses are explicit override inputs.
  energyStart:options.energyStart??c.initialEnergyLog,coreStart:options.coreStart??-Infinity,
  activeOnly:true,overdriveMode:options.overdriveMode??'full',productionMode:options.productionMode??'tick',massFloor:options.massFloor??0,dynamicStages:options.dynamicStages??false};
}
function simulate(n,D,m0,c,{trace=false,maxTicks=2e6,probeTicks=null,pendingNovaAtStart=false,stopAtTarget=false}={}){
 if(probeTicks!==null&&(!Number.isInteger(probeTicks)||probeTicks<1||probeTicks>maxTicks))throw Error("invalid research probe length");
 if(probeTicks!==null)maxTicks=probeTicks;
 if(!Number.isFinite(m0)||m0<0)throw Error('invalid starting mass exponent');
 if(!['tick','integral'].includes(c.productionMode))throw Error('invalid production mode');
 if(!['full','dynamic'].includes(c.overdriveMode))throw Error('invalid overdrive mode');
 let s=R.state(D,c),target=probeTicks===null||stopAtTarget?R.target(n,D,c):Infinity,z=s.z,dt=s.dt,tier=log(c.tier),decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;
 const initialConfig=c,levels=c.elementLevels?{...c.elementLevels}:null;let dm=c.initialDarkLog,dmEarned=c.initialEarnedDarkLog,singularities=c.initialSingularities,pendingNova=pendingNovaAtStart,singAge=0,elementPurchases=0,totalGrowth=0,autoFed=-Infinity,singularityFed=-Infinity;
 let segmentProductionTime=0,segmentDustGain=-Infinity;
 const stockReducer=c.input.stockReducer;let purchaseHistory=[],transferHistory=[];
 const ledger=()=>c.input.ledgerDetail?{productionTime:segmentProductionTime,dustGain:segmentDustGain,dmBefore:dm}:undefined;
 const clearLedger=()=>{segmentProductionTime=0;segmentDustGain=-Infinity;};
 let e=c.energyStart,peak=e,m=m0*s.f.initialMassLogMultiplier,cap=c.capStart,record=c.recordStart,
  dust=c.initialDustLog,earned=dust,core=c.coreStart,N=Array(8).fill(-Infinity),p=Array(8).fill(0),well=0,
  phases=Array(8).fill(0),touchPhase=c.input.initialTouchPhase??0,charge=c.syzygyCharge,active=0,overdrive=0,age=0,gameAge=0,novaAge=0,novas=0,events=[],rows=[],tangent=[],ticks=0,collapseChecks=0,collapseRecommended=0,maxCollapseRatio=0,lastCollapseRatio=0,maxPurchasesPerTick=0,purchaseTicksOver2000=0;
 function buy(){
  // Research-only approximation: total budget ≈ latest pre-buy peak.
  // Reconstruct all paid purchases from the reset seed, not from old wallet.
  if(c.input.peakPurchase){
   const seed=[10,10,10,10,0,0,0,0],p0=seed.slice(),scratch=Array(8).fill(-Infinity);
   const b=buyWallet(peak,scratch,p0,s,0);
   if(p0.some((v,i)=>v<p[i]))throw Error('peak purchase decreased count');
   const count=p0.reduce((v,n,i)=>v+n-p[i],0)+Math.max(0,b.well-well);
   for(let i=0;i<8;i++)if(p0[i]>p[i])N[i]=add(N[i],log(p0[i]-p[i]));
   p=p0;well=Math.max(well,b.well);e=b.wallet;
   maxPurchasesPerTick=Math.max(maxPurchasesPerTick,count);if(count>2000)purchaseTicksOver2000++;
   return;
  }
  // Full star map includes free wells, still gated by the sorted affordable-price stream.
  const previousWell=well,b=buyWallet(e,N,p,s,well);e=b.wallet;well=b.well;
  const count=b.counts.reduce((a,v)=>a+v,0)+well-previousWell;maxPurchasesPerTick=Math.max(maxPurchasesPerTick,count);if(count>2000)purchaseTicksOver2000++;
 }
 function reset(first=false){
  e=first?c.energyStart:c.resetEnergyLog;peak=e;N=Array(8).fill(-Infinity);p=Array(8).fill(0);
  // Existing I model: full previously unlocked star map grants 10 of first four orbits.
  for(let i=0;i<4;i++){N[i]=1;p[i]=10}
  well=0;purchaseHistory=[];transferHistory=[];phases=Array(8).fill(0);age=0;gameAge=0;charge=c.syzygyCharge;active=0;overdrive=c.overdriveMode==='full'?c.overdriveLimit:0;
 }
 function refresh(){c=config({...initialConfig.input,elementLevels:levels??undefined,dmLog:dmEarned,singularities});s=R.state(D,c);z=s.z;dt=s.dt;tier=log(c.tier);decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;}
 function buyElements(){if(!levels||!c.autoElements)return;const st={levels,cores:W.from(core),completedChallenges:[0,1,2,3,4,5,6,7],lifeSingularities:1};const count=E.buyElements(st);if(typeof count!=='number'||!Number.isSafeInteger(count)||Object.values(levels).some(l=>!Number.isSafeInteger(l)))throw new RangeError('Reduced research model exceeds safe integer levels; use full runtime');core=W.log(st.cores);elementPurchases+=count;refresh();}
 reset(true);
 const snap=()=>({t:ticks*c.step,productionAge:age,windMultiplier:windMultiplier(gameAge,c),m,energy:e,peak,cap,capProgress:(cap-c.capStart)/Math.max(1,c.capMax-c.capStart),record,dust,core,purchases:p.slice(),stocks:N.slice(),well,active,charge,overdrive,overdriveLimit:c.overdriveLimit,novas,singularities,dm,dmEarned,elementLevels:levels?{...levels}:null,elementPurchases,totalGrowth,autoFed,singularityFed,pendingNova,collapseChecks,collapseRecommended,maxCollapseRatio,lastCollapseRatio,maxPurchasesPerTick,purchaseTicksOver2000,collapses:0});
 if(trace)rows.push(snap());
 for(;ticks<maxTicks;){
  const pause=c.input.automationPause,paused=!!pause&&ticks>=pause[0]&&ticks<pause[1];
  if(stockReducer){purchaseHistory.push(p.slice());if(purchaseHistory.length>8){purchaseHistory.shift();transferHistory.shift();}N=stockReducer(purchaseHistory,transferHistory);}
  const diag=c.input.tangentDetail?{productionAge:age,windMultiplier:windMultiplier(gameAge,c),energy:e,peak,dust,earned,core,m,stocks:N.slice(),p:p.slice(),well}:null;
  const touches=Math.floor(touchPhase+c.autoClick*dt);touchPhase+=c.autoClick*dt-touches;
  // Research simplification: full overdrive even immediately after a reset.
   // Copper/relic automatic touches still produce discrete energy rewards.
   overdrive=c.overdriveMode==='full'?c.overdriveLimit:Math.min(c.overdriveLimit,Math.max(0,overdrive-c.overdriveDecay*c.step)+.04*touches);
  if(c.syzygy&&active<=0){charge-=dt;if(charge<=0){active=c.syzygyDuration;charge=c.syzygyCharge}}
  const old=N.slice(),speed=c.speedLog-c.sources.speedSources.overdrive+log(1+overdrive)-(active>0?0:c.sources.speedSources.syzygy)+log(OGOrbitalRules.wellFromCoefficient(well,c.wellPerLevel)),
   other=c.energyLog-decay+2*log(1+add(0,earned))+c.dustExp*add(0,dust)+c.coreExp*add(0,core)+.5*c.Ni*log(Math.max(1,record-39))-c.sources.energySources.wind+log(windMultiplier(gameAge,c))-(active>0?0:c.sources.energySources.syzygy)
    +log(OGOrbitalRules.purchaseEnergy(p.reduce((a,b)=>a+b,0)))+log(OGOrbitalRules.wellEnergy(well))+log(1+Math.max(0,e));
  const freq=O.period.map((v,i)=>speed+c.specificSpeed[i]-log(v));
  const cycles=freq.map((f,i)=>{
   const x=10**(f+log(dt))+phases[i],whole=Math.floor(x);
   phases[i]=x-whole;return whole>0?log(whole):-Infinity;
  });
  if(stockReducer)transferHistory.push(cycles.slice(1).map((v,j)=>c.allLog+c.specific[j+1]+tier*Math.floor(p[j+1]/10)+v));
  let next=old.slice();
  for(let i=7;i>=1;i--)next[i-1]=add(next[i-1],old[i]+c.allLog+c.specific[i]+tier*Math.floor(p[i]/10)+cycles[i]);
  const stageCorrection=c.dynamicStages?((m>=30?10:0)+(m>=65?15:0)-25):0;
  const rate=old[0]+z*(c.allLog+other+stageCorrection+c.specific[0]+tier*Math.floor(p[0]/10))+speed+c.specificSpeed[0]+s.beta*m;
  let gain=rate+cycles[0]-freq[0];
  if(touches>0){
   const touch= Math.max(0,rate-c.specificSpeed[0]+log(.005))+log(3*10)+relic('click',c.L)+set('click')+log(OGOrbitProduction.achievementFactor(c.achievementEffects,'click'));
   gain=add(gain,touch+log(touches));
  }
  if(c.productionMode==='integral'){
   const unitRate=z*(c.allLog+other+stageCorrection+c.specific[0]+tier*Math.floor(p[0]/10))+speed+c.specificSpeed[0]+s.beta*m;
   // Use the actual completed turns per tick as the average frequency, so
   // the comparison isolates within-step propagation instead of orbit rounding.
   const k=[unitRate+cycles[0]-freq[0]-log(dt),...Array.from({length:7},(_,j)=>{const i=j+1;return c.allLog+c.specific[i]+tier*Math.floor(p[i]/10)+cycles[i]-log(dt)})];
   const result=Chain.propagate([-Infinity,...old],k,dt);
   let touchGain=-Infinity;
   if(touches>0){const touch=Math.max(0,rate-c.specificSpeed[0]+log(.005))+log(3*10)+relic('click',c.L)+set('click')+log(OGOrbitProduction.achievementFactor(c.achievementEffects,'click'));touchGain=touch+log(touches);}
   gain=add(result[0],touchGain);next=result.slice(1);
  }
  e=add(e,add(log(dt),gain));N=next;peak=Math.max(peak,e);active=Math.max(0,active-dt);
  // Cap grows independently of whether the challenge gates are already cleared.
  cap=Math.min(c.capMax,cap+c.capGrowth*s.progressDt/60);
  if(c.input.ledgerDetail)segmentProductionTime+=dt;
  const passive=.01+.02*c.L+.30+(record>=110?.01:0)+(record>=206?.1:0);
  if(peak>=12){
   const rewardDust=W.log(OGOrbitalRules.dustReward(W.fromLogValue(peak),cap,W.fromLogValue(c.dustRewardLog+log(Math.max(1,record-39)/61))));
   const gainDust=rewardDust+log(passive*dt);
   dust=add(dust,gainDust);earned=add(earned,gainDust);
   if(c.input.ledgerDetail)segmentDustGain=add(segmentDustGain,gainDust);
   lastCollapseRatio=10**(rewardDust-Math.max(dust,earned));maxCollapseRatio=Math.max(maxCollapseRatio,lastCollapseRatio);collapseChecks++;
   if(lastCollapseRatio>=.5||novaAge+c.step>=300)collapseRecommended++;
  }
  if(diag)tangent.push({...diag,producedEnergy:e,producedPeak:peak,producedStocks:N.slice(),producedDust:dust,rate,gain,cycles:cycles.slice(),dt,record,cap,speed});
  ticks++;m+=s.v;totalGrowth+=s.v;age+=dt;gameAge+=c.step;novaAge+=c.step;singAge+=c.step;
  if(peak>=target&&m>=c.massFloor){if(trace)rows.push(snap());break}
  // During the final climb no auto reset. Optional first Nova is a separate
  // scenario for testing the effect of a rising cap, not assumed game policy.
  if(!paused&&c.novaPolicy==='cycle'&&!pendingNova&&e>=Math.log10(Number.MAX_VALUE)){
   const gold=levels?.Au??0,dmBonus=log((!c.dynamicStages||m>=20?2:1)*2*2*4*3*5*2*3*10)+relic('dark',c.L)+set('dark')+log(OGUniverseConstants.effect(5,true,true).main)+OGLateEraData.probeEffects.filter(x=>x==='dark').length*log(1.7);
   const reward=log(3)+3*log(peak/Math.log10(Number.MAX_VALUE))+log(1+gold)+dmBonus+log(Math.min(3,1+singularities/10));
   const dueTime=singAge>=2-1e-9,dueReward=reward>=dm+log(.3)-1e-12;
   if(c.input.singularityTimerOnly?dueTime:OGBlackHole.singularityRecommended({research1:[8],lifeSingularities:Math.max(1,singularities),lifeGeneses:50,dm:OGBlackHole.storeLog(dm),singularityLayerTotal:OGBlackHole.storeLog(dmEarned)},OGBlackHole.storeLog(reward),dueTime?Math.max(2,singAge):singAge)){
    const detail=ledger();dm=add(dm,reward);dmEarned=add(dmEarned,reward);singularities++;core=-Infinity;dust-=2;earned=dust;pendingNova=true;events.push({type:'singularity',t:ticks*c.step,age:singAge,reason:dueTime?'time':'reward',dueReward,reward,dm,dmEarned,m,ledger:detail,...(c.input.eventDetail?{peak,dust,cap,record,touchPhase,levels:levels?{...levels}:null}: {})});singAge=0;novaAge=0;clearLedger();refresh();reset();
    if(trace&&ticks<=200)rows.push(snap());continue;
   }
  }
  if(!paused&&(c.novaPolicy==='one'&&novas===0||c.novaPolicy==='cycle'&&pendingNova)&&E.novaRecommended(W.from(peak),cap,novaAge)){
   const reward=c.novaRewardLog+log((record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1))+.15*(Math.min(peak,cap)-40)+log(1+.1*Math.max(0,peak-cap));
   const detail=ledger();core=add(core,reward);record=Math.max(record,Math.min(e,cap));
   buyElements();dust=Math.max(dust-2,2*c.Si);earned=dust;novas++;pendingNova=false;events.push({type:'nova',t:ticks*c.step,cap,record,reward,m,elementPurchases,ledger:detail,...(c.input.eventDetail?{peak,core,dust,levels:levels?{...levels}:null}: {})});novaAge=0;clearLedger();reset();
  }else if(!paused)buy();
  if(trace&&ticks<=200)rows.push(snap());
 }
 if(probeTicks===null&&(peak<target||m<c.massFloor))throw Error('causal tick limit');
 return {...snap(),time:ticks*c.step,target,events,ledger:ledger(),tangent:c.input.tangentDetail?tangent:undefined,rows:trace?rows:undefined};
}
// Mass-limited diagnostic asymptote. Stardust is capped and contributes
// only a subleading term. Estimate its balance from the capped reward at
// the endpoint over the approximate climb duration; the numerical
// recurrence remains authoritative for this reduced model.
function threshold(n,D,c,m0=0,{record=c.recordStart,core=c.coreStart}={}){
 const s=R.state(D,c),e=R.target(n,D,c),z=s.z,dt=s.dt;
 const a=s.a,alpha=s.alpha;
 const beta=s.beta,w=beta*s.v/(1-alpha);
 if(!(w>0))throw Error('non-subcritical energy feedback');
 const logex=x=>x>16?x:Math.log(Math.expm1(ln*x))/ln;
 const well=Math.max(0,Math.floor((e-3)/log(7))+1),speed=log(OGOrbitalRules.wellFromCoefficient(well,c.wellPerLevel));
 const p=s.price.map((r,i)=>Math.max(1,(e-s.base[i])/r));
 const passive=.01+.02*c.L+.30+(record>=110?.01:0)+(record>=206?.1:0);
 const rewardDust=W.log(OGOrbitalRules.dustReward(W.fromLogValue(e),c.capMax,W.fromLogValue(c.dustRewardLog+log(Math.max(1,record-39)/61))));
 const dustAt=add(c.initialDustLog,rewardDust+log(passive*dt*Math.max(1,e/w)));
 const decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;
 const other=-decay+2*log(1+add(0,dustAt))+c.dustExp*add(0,dustAt)+c.coreExp*add(0,core)+.5*c.Ni*log(Math.max(1,record-39))
  +log(OGOrbitalRules.purchaseEnergy(p.reduce((a,b)=>a+b,0)))+log(OGOrbitalRules.wellEnergy(well))+log(1+e);
 let B=log(p[7]),ss=0;
 for(let i=7;i>=1;i--){ss+=a[i]*w;B+=s.ci[i]+speed-logex(ss)}
 B+=s.ci[0]+z*other+speed+c.autoClickLog-logex(w);
 const m=(e*(1-alpha)-B)/beta;
 return {e,alpha,beta,w,B,m,g:s.g,time:Math.max(0,m-m0*s.f.initialMassLogMultiplier)/s.g};
}
function predict(n,D,m0,c,{cutoff=10}={}){
 const h=threshold(n,D,c,m0);
 // A Nova changes the state used by the closed form; don't silently ignore it.
 if(h.time<cutoff||c.novaPolicy!=='none')return {...simulate(n,D,m0,c),method:'causal'};
 return {...h,method:'affine'};
}
function ratio(n,D,P,m0,m0D=m0,options={}){
 if(n<50||!M.valid(D)||![m0,m0D].every(x=>Number.isFinite(x)&&x>=0))throw Error('invalid high-rung scenario');
 const c=config({...options,P}),normal=predict(n,zero,m0,c),distorted=predict(n,D,m0D,c);
 return {normal,distorted,ratio:normal.time>0?distorted.time/normal.time:null};
}
globalThis.OGGenesisCycleRound=Object.freeze({config,simulate,windMultiplier,buyWallet,series,add,sub,threshold,predict,ratio});
if(typeof module!=='undefined')module.exports=OGGenesisCycleRound;
})();
