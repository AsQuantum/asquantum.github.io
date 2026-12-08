/* V–VII coordinator; all production uses the existing I–IV engine. */
globalThis.OGInstallGenesisRuntime=function(){
'use strict';
const W=OGWide,B=OGBlackHole,G=OGGenesisBonuses,M=OGMultiverseSelection,R=OGOriginRepeat,q=.84,range=n=>Array.from({length:n},(_,i)=>i);
const sum=(o,keys)=>keys.reduce((v,k)=>v+(o[k]||0),0);
// UI builds the full-unlock profile once; workers receive plain data.
function profile(L=12){
 const c=OGGenesisCycleEffects.fullConfig({L,C:0,pulse:0,crown:false}),a=c.sources;
 const relic=k=>OGRelicEffects.data().filter(x=>x[0]===k).reduce((v,x)=>v*(x[1]==='pow10'?10**(x[2]*L):x[1]==='pow'?x[2]**L:1),1);
 const set=k=>OGRelicEffects.sets().flat().filter(x=>x[0]===k&&x[2]).reduce((v,x)=>v*x[2]**1.5,1);
 return {L,allLog:sum(a.allSources,['tree','relic','set','probe','G','catalog','objects','law']),energyLog:sum(a.energySources,['tree','relic','set','h','objects']),speed:10**sum(a.speedSources,['tree','relic','set','c','catalog','objects']),
 orbitFactors:[1,100,1e5,1,1,1,1,1e3],orbitSpeeds:c.specificSpeed.map((x,i)=>10**x/(i>=4?1.5*(i>=6?2:1):1)),flow:1.05**L*1.1*1.25*1.1,massBonus:2*1.1**L*1.1*1.2,power:3+1+.3*L+L+3,activeBonus:L,initialEnergy:W.from(Math.max(15,10*L)),initialDust:W.from(3*L),
 dustMultiplier:W.from(Math.log10(relic('dust'))+Math.log10(set('dust'))+35),novaMultiplier:W.from(3+Math.log10(relic('nova'))+Math.log10(set('nova'))+23+3*OGLateEraData.probeEffects.filter(x=>x==='nova').length+Math.log10(3*10*1e3*100*1e4)),darkMultiplier:relic('dark')*set('dark')*1000*10*100,originBase:OGGenesisCycleSeries.originBase(L)/9,
 syzygyMultiplier:10*relic('syzygy')*OGUniverseConstants.effect(6,true,true).main,syzygyCharge:.9**L*.8,syzygyDuration:10+5*L+3,autoTouch:2*L,clickMultiplier:relic('click')*set('click'),overdrive:.2*L+3+.25,passive:.02*L+.30,requirement:{...G.fullRequirement,relicLevel:L},freeze:{...G.fullFreeze},K40:OGDistortionAnalytic.calculate(M.empty(),100).K};
}
function target(s,p){return G.requirementLog(s.rung,{...p.requirement,distortionLevel:s.distortions[7]})}
function initial(p,o={}){
 const minimum=G.freezeRequiredRung(p.freeze),inherited=o.startPreset==='normal-inherited',n=Math.max(minimum,Math.min(150,Math.floor(Number(o.priorRung)||minimum))),explicit=Number.isFinite(o.priorMassLog)&&o.priorMassLog>=0,before=explicit?o.priorMassLog:G.requirementLog(n-1,p.requirement)/p.K40;
 return {rung:0,totalOrigin:0,origin:0,repeat:[0,0],distortions:M.empty(),totalGenesis:0,totalFreezes:0,freezeHistory:[],deepestFreeze:0,fastestFreeze:null,largestFreeze:0,lastFreezeHourly:0,simulationAge:0,shards:0,totalShards:0,heat:0,totalHeat:0,cycleAge:0,roundAge:0,peakGenesis:0,freezeOpportunity:false,freezeOpportunitySeen:false,lastEligibleHourly:null,lastGenesisTime:null,manualGenesisRemaining:0,seedMassLog:inherited?q*before:0,seedEstimated:inherited&&!explicit,priorRung:inherited?n:null,previousMass:inherited?before:null};
}
function effects(s,p,external){
 const d=M.effects(s.distortions);
 return {...external,lateBatch:p.batch!==false,unboundedLateBuy:p.batch!==false&&p.unboundedLateBuy!==false,energyFactors:[...(external?.energyFactors||[]),['lateEnergy',W.from(p.energyLog)]],timeFactors:[...(external?.timeFactors||[]),['genesisTime',G.timeFlowFromOrigin(s.totalOrigin)],['lateTime',p.flow],['distortionTime',d.timeMultiplier]],speedFactors:[...(external?.speedFactors||[]),['lateOrbitSpeed',p.speed]],allOrbitMultiplier:W.from(p.allLog+2*Math.log10(1+s.totalOrigin)+2*s.repeat[0]),orbitFactors:p.orbitFactors,orbitSpeeds:p.orbitSpeeds,priceExponent:d.priceGrowthMultiplier,productionExponent:(external?.productionExponent??1)*d.energyExponent,dustMultiplier:W.mul(external?.dustMultiplier??1,p.dustMultiplier),novaRewardMultiplier:W.mul(external?.novaRewardMultiplier??1,p.novaMultiplier),initialEnergy:p.initialEnergy,initialDust:p.initialDust,conjunctionMultiplier:p.syzygyMultiplier,conjunctionChargeMultiplier:p.syzygyCharge,conjunctionDurationBonus:p.syzygyDuration,autoTouchRate:p.autoTouch,clickMultiplier:p.clickMultiplier,overdriveBonus:p.overdrive,passiveFractionBonus:p.passive};
}
function bhSeed(s,p,old=null,preferences=null){
 const d=M.effects(s.distortions),mass=old?.mass??s.seedMassLog,choices=B.normalizeResearchChoices(preferences??old?.researchChoices),research2=[...(old?.research2??[0,1,2,3,8,9,10,11]).filter(i=>i<4||i>7),...Object.values(choices)].sort((a,b)=>a-b);
 return {...B.defaults(),...old,born:true,mass,peak:mass,dm:'0',earned:'0',cores:'0',energyPeak:0,singularities:0,swallowed:old?.swallowed??0,feeds:old?.feeds??0,levels:old?.levels?.slice()??[0,10,10],research1:old?.research1?.slice()??range(12),research2,researchChoices:choices,trials:old?.trials?.slice()??range(5),trial:-1,active:old?.active??true,remaining:old?.remaining??(60+p.activeBonus),phaseDuration:old?.phaseDuration??(60+p.activeBonus),radiation:old?.radiation??0,baseMassBonus:p.massBonus*d.massGrowthMultiplier,massBonus:p.massBonus*d.massGrowthMultiplier,extraPower:p.power-d.powerReduction,activeBonus:p.activeBonus,massEffectMultiplier:d.massEffectExponent,burstThreshold:1,originAutoSingularity:true,fixedPower:p.fixedPower??null,darkMultiplier:p.darkMultiplier,followNovaCycle:true,novaSinceSingularity:1,firstAutoNovaPending:false,singularityGameAge:0,bestSingularityGameTime:null};
}
function lowerSeed(s,p,old=null,preferences=null){
 const half=old?Object.fromEntries(Object.entries(old.levels||{}).map(([k,v])=>[k,Math.floor(v/2)])):{};
 return {...SupernovaModel.initial({capStart:100}),record:100,milestoneRecord:100,cap:100,capReserve:0,starNodes:range(37),starPrevious:range(37),completedChallenges:range(8),levels:half,dust:p.initialDust,earned:p.initialDust,totalEarnedDust:old?.totalEarnedDust??p.initialDust,totalPeak:old?.totalPeak??0,earnedCores:old?.earnedCores??0,totalCollapses:old?.totalCollapses??0,totalSingularities:old?.totalSingularities??0,novaCount:old?.novaCount??0,blackhole:bhSeed(s,p,old?.blackhole?{...old.blackhole,mass:old.blackhole.mass*q*M.effects(s.distortions).initialMassLogMultiplier}:null,preferences)};
}
// Genesis owns its own wide-number peak; lower resets do not clear it.
const peakGenesis=(f,s)=>W.max(W.max(s.peakGenesis??0,f?.peak??0),f?.prePurchaseEnergy??0);
const ready=(f,s,p)=>f?.challenge===null&&!(f?.blackhole?.trial>=0)&&W.log(W.max(1,peakGenesis(f,s)))>=target(s,p);
function reward(f,s,p){return Math.floor(p.originBase*(1+.4*s.rung)*B.derive(f.blackhole).originMultiplier*1.2**s.repeat[1]*M.rewardMultipliers(s.distortions).origin)}
// Candidate based on observed 55-rung fast cycles and 58-rung delayed cycle.
function freezeHourly(heat,seconds){return Math.floor(3600*heat/Math.max(60,seconds))}
function freezeDecision({rung,minimum,heat,seconds,perRung,seen=false,previous=null}){
 const hourly=freezeHourly(heat,seconds),baseHourly=3600*Math.max(0,rung-minimum+1)/Math.max(60,seconds),threshold=50;
 const opportunity=rung>=minimum&&!seen&&baseHourly>=threshold;
 return {opportunity,seen:seen||opportunity,hourly,baseHourly,threshold,previous:rung>=minimum?baseHourly:null};
}
function heatReward(s,p){return Math.floor(G.freezeReward(s.rung,G.freezeRequiredRung(p.freeze),G.heatMultiplier(p.freeze)))}
function shardGain(s,p,age=s.roundAge){return s.rung+1>=(p.shardUnlockGenesis??50)?Math.floor(M.shardReward(age,s.distortions)+1e-10):0}
function view(f,s,p,cycleAge,roundAge){
 const need=target(s,p),gain=reward(f,s,p),heat=heatReward(s,p),minimum=G.freezeRequiredRung(p.freeze),freezeStage=s.freezeOpportunity?2:s.freezeOpportunitySeen?1:0;
 return {...f,genesis:{...s,repeat:s.repeat.slice(),distortions:s.distortions.slice(),cycleAge,roundAge,simulationAge:(s.simulationAge??0)+cycleAge-s.cycleAge,requirementConfig:{...p.requirement,distortionLevel:s.distortions[7]},requirementLog:need,peakGenesis:peakGenesis(f,s),progress:Math.max(0,Math.min(1,W.log(W.max(1,peakGenesis(f,s)))/need)),ready:ready(f,s,p),reward:gain,production:G.productionFromOrigin(s.totalOrigin),timeFlow:G.timeFlowFromOrigin(s.totalOrigin),nextProduction:G.productionFromOrigin(s.totalOrigin+gain),nextTimeFlow:G.timeFlowFromOrigin(s.totalOrigin+gain)},freeze:{config:p.freeze,heat:s.heat,requiredRung:G.freezeRequiredRung(p.freeze),heatPerRung:G.heatMultiplier(p.freeze),reward:heat,ready:heat>0,stage:freezeStage,opportunity:freezeStage===2,previousHourly:s.lastFreezeHourly??0,currentHourly:freezeHourly(heat,cycleAge),history:s.freezeHistory??[],deepest:s.deepestFreeze??0,fastest:s.fastestFreeze??null,largest:s.largestFreeze??0,resetRequirementLog:G.requirementLog(0,p.requirement)},multiverse:{shards:s.shards??0,distortions:s.distortions.slice(),reward:shardGain(s,p,roundAge),eligible:s.rung+1>=(p.shardUnlockGenesis??50)},totalShards:s.totalShards??0,totalOrigin:s.totalOrigin,totalGenesis:s.totalGenesis,totalHeat:s.totalHeat,totalFreezes:s.totalFreezes};
}
function simulate(options,child){
 const p=options.lateProfile,prev=options.resume,s=prev?.genesis?{...prev.genesis,repeat:prev.genesis.repeat.slice(),distortions:M.normalize(prev.genesis.distortions)}:initial(p,options);
 const auto=options.automation?.genesis??{},draft=M.normalize(options.nextDistortions),base=OGProgression.TICK_SECONDS/(options.timeFlow??1),ticks=Math.floor(Math.max(0,options.seconds??300)/base+1e-10);
 const points=[],events=[];let preferences=B.normalizeResearchChoices(options.researchChoices??prev?.blackhole?.researchChoices),used=0,frame=prev??null,seed=frame?null:lowerSeed(s,p,null,preferences),limit=false,halt='';
 const put=(f,event)=>{s.peakGenesis=peakGenesis(f,s);points.push({...view(f,s,p,s.cycleAge,s.roundAge),time:used*base,...(event?{event}:{})})};
 const record=(kind,extra)=>events.push({time:used*base,kind,...extra});
 const buy=()=>{const b=R.buyCheapest(s.origin,s.repeat);s.origin=b.balance;s.repeat=b.levels;return b.purchases.length};
 function freeze(){
  const gain=heatReward(s,p);if(!(gain>0))return false;
  const before=s.rung,keep=frame?.blackhole?.mass??seed?.blackhole?.mass??0;
  const duration=s.cycleAge,hourly=freezeHourly(gain,duration),entry={number:s.totalFreezes+1,rung:before,gain,duration,hourly,at:s.simulationAge??0};
  // Immutable bounded record list shared by snapshots; totals cover every completed cycle.
  s.freezeHistory=[...(s.freezeHistory??[]),entry].slice(-8);
  s.deepestFreeze=Math.max(s.deepestFreeze??0,before);
  s.fastestFreeze=s.fastestFreeze==null?duration:Math.min(s.fastestFreeze,duration);
  s.largestFreeze=Math.max(s.largestFreeze??0,gain);
  s.lastFreezeHourly=hourly;
  s.heat+=gain;s.totalHeat+=gain;s.totalFreezes++;s.rung=0;s.totalOrigin=G.retainOrigin(s.totalOrigin,true);s.origin=0;s.repeat=[0,0];s.distortions=M.empty();s.cycleAge=0;s.roundAge=0;s.peakGenesis=0;s.freezeOpportunity=false;s.freezeOpportunitySeen=false;s.lastEligibleHourly=null;s.lastGenesisTime=null;s.manualGenesisRemaining=0;
  // If Freeze directly follows Genesis, its seed is already inherited.
  if(frame)seed=lowerSeed(s,p,frame,preferences);
  seed.blackhole=bhSeed(s,p,{...seed.blackhole,mass:keep},preferences);seed.levels={};frame=null;
  record('freeze',{gain,rung:before,mass:keep,duration,hourly});return true;
 }
 function genesis(){
  if(!frame||!ready(frame,s,p))return false;
  const previousRung=s.rung,gain=reward(frame,s,p),mass=frame.blackhole.mass,roundAge=s.roundAge,shards=shardGain(s,p),applied=s.distortions.slice();
  s.shards=(s.shards??0)+shards;s.totalShards=(s.totalShards??0)+shards;
  s.totalOrigin=G.creditOrigin(s.totalOrigin,gain);s.origin+=gain;s.rung++;s.totalGenesis++;s.manualGenesisRemaining=Math.max(0,(s.manualGenesisRemaining??0)-1);s.lastGenesisTime=roundAge;s.roundAge=0;s.peakGenesis=0;
  s.distortions=M.nextUniverse(draft,s.rung+1);
  if(auto.repeat)buy();
  seed=lowerSeed(s,p,frame,preferences);frame=null;
  record('genesis',{gain,shards,appliedDistortions:applied,rung:s.rung,mass,initialMass:seed.blackhole.mass,nextDistortions:s.distortions.slice(),roundAge});
  // Evaluate only on Genesis boundaries, with a one-shot per-cycle latch.
  const decision=freezeDecision({rung:s.rung,minimum:G.freezeRequiredRung(p.freeze),heat:heatReward(s,p),seconds:s.cycleAge,perRung:G.heatMultiplier(p.freeze),seen:s.freezeOpportunitySeen,previous:s.lastEligibleHourly??null});
  s.freezeOpportunity=decision.opportunity;s.freezeOpportunitySeen=decision.seen;s.lastEligibleHourly=decision.previous;
  if(auto.freeze&&s.freezeOpportunity)freeze();
  return true;
 }
 function run(count,manual=null){
  const r=child({...options,lateProfile:null,seconds:count*base,resume:frame,initialState:seed,blackholeEnabled:true,blackholeInitial:seed?.blackhole??options.blackholeInitial,fromStart:false,researchChoices:preferences,higherEffects:effects(s,p,options.higherEffects),stopEnergyLog:auto.genesis||s.manualGenesisRemaining>0?target(s,p):null,manual});
  const offset=used*base,age=s.cycleAge,round=s.roundAge;
  for(const f of r.points){s.peakGenesis=peakGenesis(f,s);if(points.length&&f.time===0&&count>0)continue;points.push({...view(f,s,p,age+f.time*(options.timeFlow??1),round+f.time*(options.timeFlow??1)),time:offset+f.time})}
  for(const e of r.events)events.push({...e,time:offset+e.time});
  const n=Math.round(r.elapsed/base);used+=n;s.cycleAge+=n*OGProgression.TICK_SECONDS;s.simulationAge=(s.simulationAge??0)+n*OGProgression.TICK_SECONDS;s.roundAge+=n*OGProgression.TICK_SECONDS;frame=r.points.at(-1);preferences=B.normalizeResearchChoices(frame?.blackhole?.researchChoices??preferences);seed=null;limit=r.limit;halt=r.halt;return n;
 }
 const manual=options.manual,high=manual&&['genesis','freeze','originRepeat','removeDistortion'].includes(manual.kind);
 if(!frame||manual&&!high)run(0,high?null:manual);else put(frame);
 if(manual?.kind==='genesis'&&frame&&ready(frame,s,p)){s.manualGenesisRemaining=10;if(genesis()){run(0);points.at(-1).event=events.at(-1)?.kind}}
 if(manual?.kind==='freeze'&&freeze()){run(0);points.at(-1).event='freeze'}
 if(manual?.kind==='removeDistortion'&&frame&&s.distortions.some(Boolean)){
  const old=M.effects(s.distortions),before=s.distortions.slice();
  if(Number.isInteger(manual.index)&&manual.index>=0&&manual.index<8)s.distortions[manual.index]=0;
  else s.distortions=M.empty();
  if(before.some((v,i)=>v!==s.distortions[i])){
   const next=M.effects(s.distortions),bh={...frame.blackhole};
   bh.extraPower+=(old.powerReduction-next.powerReduction);
   bh.baseMassBonus=(bh.baseMassBonus??p.massBonus*old.massGrowthMultiplier)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massBonus=(bh.massBonus??bh.baseMassBonus)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massEffectMultiplier=next.massEffectExponent;
   frame={...frame,blackhole:bh};
   record('removeDistortion',{before,after:s.distortions.slice()});run(0);points.at(-1).event='removeDistortion';
  }
 }
 if(manual?.kind==='originRepeat'&&buy()){record('originRepeat',{});put(frame,'originRepeat')}
 if(auto.repeat&&buy())put(frame,'originRepeat');
 const reachedLimit=()=>Number.isInteger(options.stopRung)&&s.rung>=options.stopRung;
 const manualActive=()=>s.manualGenesisRemaining>0&&s.roundAge<=1+1e-9;
 while(used<ticks&&!limit&&!reachedLimit()){
  if(auto.freeze&&s.roundAge===0&&s.freezeOpportunity&&freeze()){run(0);points.at(-1).event='freeze';halt='';continue}
  if((auto.genesis||manualActive())&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>=1-1e-9){s.manualGenesisRemaining=0;put(frame);}
  const count=manualActive()&&!auto.genesis?Math.min(ticks-used,Math.max(1,Math.round((1-s.roundAge)/OGProgression.TICK_SECONDS))):ticks-used;
  const n=run(count);
  if((auto.genesis||manualActive())&&ready(frame,s,p)&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>=1-1e-9){s.manualGenesisRemaining=0;put(frame)}
  if(n<=0||halt&&halt!=='external')break;
 }
 return {points,events,elapsed:used*base,limit,halt:halt==='external'?'':halt};
}
// Evaluate every reached rung, not only the first local maximum.
function optimizeFreeze(options){
 const p={...options.lateProfile,fixedPower:options.power},minimum=G.freezeRequiredRung(p.freeze),max=Math.max(minimum,Math.min(100,Math.floor(options.maxRung)||70)),per=G.heatMultiplier(p.freeze);
 const cfg={...options,lateProfile:p,universeMode:'normal',startPreset:'normal-full',timeFlow:1,seconds:0,resume:null,manual:null,nextDistortions:M.empty(),gameNova:true,autoElements:true,autoCollapse:false,autoStars:true,autoChallenges:false,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,burst:true,feed:true,trials:false},initial:{fastBurst:false},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true}};
 let f=null,simulated=0,rows=[],reason=null;
 // Maximum bounded work: report partial range if a long-tail candidate stalls.
 const maxSeconds=21600;
 function cycle(goal,collect){
  let elapsed=0;
  while((f?.genesis?.rung??0)<goal&&simulated<maxSeconds){
   const r=SupernovaModel.simulate({...cfg,resume:f,seconds:Math.min(120,maxSeconds-simulated),stopRung:goal});
   if(collect)for(const e of r.events)if(e.kind==='genesis'&&e.rung>=minimum){
    const time=elapsed+e.time,heat=G.freezeReward(e.rung,minimum,per);
    rows.push({rung:e.rung,time,heat,hourly:3600*heat/Math.max(.05,time)});
   }
   f=r.points.at(-1);elapsed+=r.elapsed;simulated+=r.elapsed;
   if(r.limit||r.elapsed<=0){reason=r.halt||'numeric';break}
  }
  return (f?.genesis?.rung??0)>=goal;
 }
 if(!cycle(minimum,false))return {rows,best:null,max,minimum,complete:false,reason:reason||'budget',simulated};
 const freeze=SupernovaModel.simulate({...cfg,resume:f,manual:{kind:'freeze'},seconds:0});
 f=freeze.points.at(-1);const inheritedMass=f.blackhole.mass,inheritedOrigin=f.genesis.totalOrigin;
 const complete=cycle(max,true),best=rows.reduce((a,b)=>!a||b.hourly>a.hourly?b:a,null);
 return {rows,best,max,minimum,complete,reason:complete?null:reason||'budget',simulated,inheritedMass,inheritedOrigin,power:options.power};
}
OGProgression.registerForecast('freeze-optimal',optimizeFreeze);
globalThis.OGGenesisRuntime=Object.freeze({profile,initial,effects,lowerSeed,target,simulate,ready,reward,heatReward,shardGain,freezeDecision,freezeHourly,optimizeFreeze,q});
};
globalThis.OGInstallGenesisRuntime();
