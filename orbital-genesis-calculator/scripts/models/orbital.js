/* Fixed 0.05 BASE universe-second settlement; production time multipliers scale work per tick, not tick frequency. */
globalThis.OGInstallOrbital=function(){
if(!globalThis.OGProgression&&typeof require==='function')require('./progression.js');
if(!globalThis.OG_ORBITAL_DATA&&typeof require==='function')require('./orbital-data.js');
const {base,growth,period,upgradeCosts:uc}=OG_ORBITAL_DATA,dt=OGProgression.TICK_SECONDS;
// Video-calibrated hypothesis, not the game's disclosed implementation.
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
if(!globalThis.OGOrbitProduction&&typeof require==='function')require('./orbit-production.js');
if(!globalThis.OGOrbitalRules&&typeof require==='function')require('./orbital-rules.js');
const W=OGWide,OP=OGOrbitProduction,Rules=OGOrbitalRules;
// Monotone geometric prefix, restricted to the new late-game profile.
// Reserve the cutoff price in addition to all paid debits, so every earlier
// paid or free item is affordable. The scalar tail resolves ties and boundaries.
const PM=OGPurchaseMath,purchasePrefix=PM.purchasePrefix,highPurchase=PM.precise;

const recommendationTarget=(earned,dust=0,spent=0)=>typeof earned==="number"&&typeof dust==="number"?Math.max(1,Math.ceil(.5*Math.max(0,earned,dust+spent))):W.max(1,W.mul(.5,W.max(earned,W.add(dust,spent))));
const isRecommended=(reward,target,gameAge)=>W.cmp(reward,0)>0&&(W.cmp(reward,target)>=0||gameAge>=300-1e-7);
 const touchCharge=doubleStar=>.1*(doubleStar?2:1);
 function touchReward(production,upgrade=false,doubleStar=false){return W.mul(W.max(1,W.mul(W.add(1,production),.005)),upgrade?3:1,doubleStar?10:1)}
// Initial preferences substitute only while the game gate is locked.
 const automationUnlocked=(kind,record,nodes,index=0,novaCount=0)=>{
  const owns=i=>nodes instanceof Set?nodes.has(i):nodes?.includes(i);
  if(kind==='stars')return record>=45;
  if(kind==='nova')return record>=45||W.cmp(novaCount,10)>=0;
  if(kind==='elements')return record>=78;
  const gate=kind==='orbit'?(index<4?8:9):({well:10,upgrade:11,conjunction:2,collapse:11})[kind];
  return gate!==undefined&&(record>=40||!!owns(gate));
 };
 const automationEnabled=(a,kind,record,nodes,index=0)=>{
  if(!a)return true;
  const unlocked=automationUnlocked(kind,record,nodes,index),group=index<4?0:1,initial=a.initial||{};
  const game=kind==='orbit'?(a.groups?.[group]??true)&&(a.orbits?.[index]??true):!!a[kind];
  const fallback=['orbit','well','upgrade'].includes(kind)&&typeof initial.buy==='boolean'?initial.buy:kind==='orbit'?(initial.groups?.[group]??a.factoryBuy)&&(initial.orbits?.[index]??true):initial[kind]??(kind==='conjunction'?a.factoryConjunction:a.factoryBuy);
  return a.linked||a.initialFallback?(unlocked?game:!!fallback):!!fallback||unlocked&&game;
 };
 function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,totalEarnedDust=null,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53,baseTimeFlow=timeFlow,elementTimeFactor=null,untilRecommendation=false,achievementMultiplier=1,achievementEffects=null,energyMultiplier=1,energyFactors=null,displayFactorGroups=null,extraTimeFactors=[],extraSpeedFactors=[],dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,dustCeiling=306,collapseHistory=null,collapseLayerTotal=0,stopCondition=null,stopConditionFrame=false,sampleEveryTick=false,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,resetFrom=null,initialEnergy=null,supernovaRecord=null,milestoneRecord=supernovaRecord,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1,energyHardCap=null,productionExponent=1,allOrbitMultiplier=1,orbitFactors=null,orbitSpeeds=null,clickMultiplier=1,lateBatch=false,unboundedLateBuy=false,purchaseRequests=[],beforePurchases=null}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),owned=Array.from({length:37},(_,i)=>+m.has(i)),has=i=>owned[i],full=(a,b)=>{for(let i=a;i<=b;i++)if(!owned[i])return false;return true};
 const constellation1=full(1,7),constellation2=full(15,21),constellation3=full(22,28),constellation4=full(29,36);
 const sourceExternal=energyFactors?energyFactors.filter(([k])=>k!=='core'):[['external',energyMultiplier]],sourceCore=energyFactors?energyFactors.filter(([k])=>k==='core'):[];
 const achievementSnapshot=OP.fromOptions({achievementMultiplier,achievementEffects});
 const {extraSpeedFactors:speedSources,conjunctionMultiplier:alignmentEffect,clickMultiplier:clickEffect,dustMultiplier:dustEffect}=OP.lowerModifiers({extraSpeedFactors,conjunctionMultiplier,clickMultiplier,dustMultiplier},achievementSnapshot);
 const higherSpeed=speedSources.reduce((v,[,x])=>W.mul(v,x),1);
 const completed=new Set(challengeRewards), pricePower=Math.max(.3,(priceExponent-(completed.has(2)?.05:0))*(challenge===2?2:1));
const externalFlow=Math.max(.01,Math.min(100,Number(baseTimeFlow)||2.53)),elementTime=elementTimeFactor??Math.max(.01,Number(timeFlow)||2.53)/externalFlow,timeFactors=[['timeStar',has(28)?1.25:1],['timeElement',elementTime],['timeAnomaly',completed.has(5)?1.2:1],...extraTimeFactors],displayFlow=timeFactors.reduce((v,[,x])=>W.mul(v,x),1),flow=W.mul(externalFlow,displayFlow),baseTick=OGProgression.TICK_SECONDS,dt=W.mul(baseTick,displayFlow),wideTime=typeof dt!=='number'||dt>1e15,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*externalFlow/baseTick+1e-10);
const starStartEnergy=Math.max(10,p.has(31)?1e3:0,p.has(33)?1e6:0,p.has(34)?1e9:0);
let E=initialEnergy??starStartEnergy,H=E,S=W.max(0,dust),earnedTotal=W.max(earned,S),lifetimeDust=W.max(0,totalEarnedDust??earnedTotal),lifetimePeak=W.max(totalPeak,H),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce(W.intAdd,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0),orbitPhase=Array(8).fill(0);let sourceSpark=0,sourceOrbitBase=1,sourceBoost=0,sourceBase=0,sourceDrain=0,sourceSpeed=1,sourceStarEnergy=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=W.mul(touchReward(1,!!U[3],!!has(3)),clickEffect);
const orbitOutput=OP.evaluate({nodes:[...m],achievementEffects:achievementSnapshot,lateMultiplier:allOrbitMultiplier}),allprod=orbitOutput.early,dm=(has(29)?2:1)*(has(30)?(W.cmp(rounds,40)>=0?5:1+Number(rounds)/10):1)*(has(32)?3:1)*(constellation4?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(constellation1?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
// III explicitly tracks dust earned in this nova cycle; inherited nodes are not income.
let layerTotal=collapseLayerTotal;
const spent=0; // Recommendation is based on earned dust, not inherited star cost.
let ct=charge*(U[5]?.75:1),sampleEvery=sampleEveryTick?1:Math.max(1,Math.floor(.1*externalFlow/baseTick)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
const ceilingAt=t=>typeof dustCeiling==='function'?dustCeiling(t):dustCeiling;
 const collapseHint=()=>collapseHistory?OGSourcePrestige.collapseRecommended({canCollapse:W.cmp(D,0)>0&&challenge===null,canNova:!!collapseHistory.novaUnlocked&&W.log(H)>=40,lifeCollapses:collapseHistory.lifeCollapses,age:roundGameTime,gainLog:W.cmp(D,0)>0?W.log(D):OGSourcePrestige.ZERO,layerTotalLog:W.cmp(layerTotal,0)>0?W.log(layerTotal):OGSourcePrestige.ZERO,logEff:OGSourcePrestige.effectiveLog(W.log(H)),knee:Rules.dustKnee(ceilingAt(elapsed),collapseHistory)}):isRecommended(D,threshold,roundGameTime);
let prePurchaseEnergy=E;
let roundGameTime=0,roundProductionTime=0,passiveRemainder=0,overdriveFraction=0,autoTouchPhase=resetFrom?.autoTouchPhase||0,autoTouchCount=resetFrom?.autoTouchCount||0;
if(resume){
 layerTotal=resume.collapseLayerTotal??layerTotal;
 overdriveFraction=(resume.overdriveCharge||0)/Math.max(.1,(resume.overdriveMax??1.1)-1);autoTouchPhase=resume.autoTouchPhase||0;autoTouchCount=resume.autoTouchCount||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;prePurchaseEnergy=resume.prePurchaseEnergy??E;H=resume.peak;S=W.max(0,resume.dust);earnedTotal=W.max(0,resume.earned);lifetimeDust=W.max(0,resume.totalEarnedDust??totalEarnedDust??earnedTotal);lifetimePeak=W.max(W.max(resume.totalPeak??0,totalPeak),H);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=typeof L==='string'||W.high(resume.gravityPrice)?resume.gravityPrice:W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>typeof n[i]==='string'&&!/^\d+$/.test(n[i])?W.mul(v,W.pow(growth[i],W.mul(n[i],pricePower))):typeof n[i]==='string'?W.fromExact(new W.Dec(v).log(10).plus(Rules.priceGrowthLog(i,pricePower).times(n[i]))):W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce(W.intAdd,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);orbitPhase.splice(0,8,...(resume.orbitPhase??resume.orbitTurns.map(v=>typeof v==='number'?v%1:0)));
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;roundProductionTime=resume.roundProductionTime??W.mul(roundGameTime,displayFlow);bestCollapseGameTime=resume.bestCollapseGameTime??bestCollapseGameTime;sourceSpark=resume.sourceSpark;sourceOrbitBase=resume.sourceOrbitBase??1;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceDrain=resume.sourceDrain??0;sourceSpeed=resume.sourceSpeed;sourceStarEnergy=resume.sourceStarEnergy;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=collapseHint();
}
const enabled=(kind,i)=>automationEnabled(automation,kind,milestoneRecord,m,i);
 const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 if(challenge===3){overdriveFraction=0;active=0}else overdriveFraction=Math.min(1,Math.max(0,overdriveFraction));
 const frame=()=>({time:elapsed,autoTouchPhase,autoTouchCount,overdriveBonus,overdriveDecay,overdriveCharge:maxOverdrive()*overdriveFraction,overdrive:1+maxOverdrive()*overdriveFraction,overdriveMax:1+maxOverdrive(),challenge,roundGameTime,roundProductionTime,bestCollapseGameTime,energy:E,prePurchaseEnergy,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)}),charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:Rules.conjunctionEnergy({anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1}).value,conjunctionSpeed:Rules.conjunctionSpeed(has(5)),flow,externalFlow,displayFlow,timeFactors,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),orbitPhase:orbitPhase.slice(),sourceSpark,sourceOrbitBase,sourceBoost,sourceBase,sourceDrain,sourceSpeed,sourceStarEnergy,sourceFactors,speedFactors,displayFactorGroups,allOrbitProduction:orbitOutput.value,orbitProductionContext:{achievementEffects:achievementSnapshot,lateMultiplier:orbitOutput.late},lowerEffectContext:{clickMultiplier,conjunctionMultiplier,dustMultiplier,orbitSpeedMultiplier,extraSpeedFactors,collapseHistory},sourceSparkSpeed:orbitSpeeds?.[0]??1,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,collapseLayerTotal:layerTotal,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0;
const baseLogs=base.map(Math.log10),ratioLogs=growth.map(g=>Math.log10(g)*pricePower),upgradeLogs=uc.map(Math.log10),freeWell=!!has(14),gravRatioLog=Math.log10(gr);
function buyAll(){
 const B=W.log(E),total=Number(buys),streams=[];
 for(let i=0;i<maxorb;i++)if(buyOrbit[i]&&total<PM.PURCHASE_CAP&&Number(n[i])<PM.PURCHASE_CAP)streams.push({id:i,baseLog:baseLogs[i],ratioLog:ratioLogs[i],owned:n[i]});
 if(buyWell&&Number(L)<PM.PURCHASE_CAP)streams.push({id:8,baseLog:3,ratioLog:gravRatioLog,owned:L});
 const upgrades=buyUpgrade?uc.flatMap((v,i)=>!U[i]&&B>=upgradeLogs[i]-1e-12?[{id:i,costLog:upgradeLogs[i]}]:[]):[];
 if(!upgrades.length&&!streams.some(x=>B>=x.baseLog+Number(x.owned)*x.ratioLog-1e-12))return;
 const result=PM.nativeBuy({energy:E,streams,upgrades,freeGravity:freeWell,totalOwned:buys});
 if(!result.changed)return;
 E=result.energy;
 for(const k of result.upgradeIds){U[k]=1;if(k===5)ct*=.75;}
 for(let k=0;k<8;k++){const c=result.bought[k];if(!c)continue;n[k]=W.intAdd(n[k],c);buys=W.intAdd(buys,c);N[k]=W.add(N[k],c);prices[k]=W.from(baseLogs[k]+Number(n[k])*ratioLogs[k]);}
 if(result.bought[8]){L=W.intAdd(L,result.bought[8]);gp=W.from(3+Number(L)*gravRatioLog);}
}
const anyPurchase=buyWell||buyUpgrade||buyOrbit.some(Boolean);
// Constant throughout this child segment. Preserve the original grouping
// and rounding of each wide operation, merely evaluate it once.
const orbitExponent=challenge===4?.75:1,exponent=orbitExponent*productionExponent;
const heatAnomaly=completed.has(4),hasOrbitMultiplier=orbitOutput.late!==1||!!orbitFactors;
const outputBonuses=Array.from({length:maxorb},(_,i)=>completed.has(1)&&i<4?2:1);
const combinedOrbit=hasOrbitMultiplier?Array.from({length:maxorb},(_,i)=>W.mul(orbitOutput.late,orbitFactors?.[i]??1)):null;
const scaledOrbit=combinedOrbit?.map(v=>W.pow(v,orbitExponent));
const sparkOrbit=combinedOrbit&&!heatAnomaly?W.pow(combinedOrbit[0],exponent):null;
const anomalyEnergy=completed.has(7)?1.2**nodes.length:1;

 const turnSpeed=Array(8).fill(0),completedTurns=Array(8).fill(0),continuousTurns=Array(8).fill(false);
const points=[frame()],manualPurchaseResults=[];
// Automatic purchases are settled at the end of each production tick, including the first tick after a reset or resume.
for(let step=0;step<steps;step++){
 // Keep externally visible 50ms ticks; the source splits a production
 // segment only when an active Syzygy ends inside it (maximum six splits).
 let remainingGame=dt,remainingBase=baseTick;
 for(let segment=0;segment<7&&W.cmp(remainingGame,1e-12)>0;segment++){
 const split=segment<6&&active>1e-9&&W.cmp(remainingGame,active)>0;
 const gameDelta=split?active:remainingGame,realDelta=split?remainingBase*Number(W.div(gameDelta,remainingGame)):remainingBase;
 const dt=gameDelta,wideTime=typeof dt!=='number'||dt>1e15;
 remainingGame=split?W.sub(remainingGame,gameDelta):0;remainingBase-=realDelta;
 const finalSegment=W.cmp(remainingGame,1e-12)<=0;
 // Source integrates auto-click earnings and normalized overdrive over the
 // base clock, not the accelerated production clock. Keep integer/phase
 // counters only as diagnostics; they do not gate payouts.
 const touches=Math.max(0,autoTouchRate)*realDelta;
 autoTouchPhase+=touches;
 const wholeTouches=Math.floor(autoTouchPhase+1e-10);
 autoTouchPhase=Math.max(0,autoTouchPhase-wholeTouches);autoTouchCount=W.add(autoTouchCount,wholeTouches);
 const passiveBefore=challenge===null&&(passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0?Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling(elapsed):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1),collapseHistory):0;
 const A=active>1e-9,well=Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)});let large=typeof allprod!=='number'||wideTime||typeof higherSpeed!=='number'||typeof well!=='number'||typeof buys==='string'&&!/^\d+$/.test(buys)||W.layered(E)||W.layered(S)||W.layered(earnedTotal);
 const rev=Rules.revolution({well,upgrade:U[2],star:has(22),constellation:constellation3,element:orbitSpeedMultiplier,active:A,conjunctionStar:has(5),overdrive:1+maxOverdrive()*overdriveFraction,higher:higherSpeed,extra:speedSources,allOrbit:allprod,wide:large});large=rev.wide;const revolution=rev.value,G=rev.combined,tier=Rules.tierBase({upgrade:U[4],star:has(18),bonus:tierBonus,anomaly:completed.has(6),challenge:challenge===6});
 for(let i=0;i<8;i++){turnSpeed[i]=large?W.mul(revolution,1/period[i],U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,orbitSpeeds?.[i]??1):revolution/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1)*(orbitSpeeds?.[i]??1);completedTurns[i]=0;}
 for(let i=0;i<8;i++){const advance=W.mul(dt,turnSpeed[i]);const total=W.add(orbitPhase[i],advance);continuousTurns[i]=W.cmp(total,1e15)>=0;if(continuousTurns[i]){completedTurns[i]=advance;orbitPhase[i]=(orbitPhase[i]+.137)%1;}else{const x=Number(total),cycles=Math.floor(x);completedTurns[i]=cycles;orbitPhase[i]=x-cycles;}orbitTurns[i]=W.add(orbitTurns[i],advance);}
 const energyRule=Rules.energyProduction({upgrades:U,buys,well:L,earned:earnedTotal,dust:S,dustExponentBonus,star15:has(15),star19:has(19),star20:has(20),star25:has(25),external:energyMultiplier,anomaly:anomalyEnergy,conjunction:{active:A,anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1},wide:large});
 const {value:em,earnedFactor,dustFactor}=energyRule,tier0=Rules.tierMultiplier(tier,n[0]),w=Rules.windEnergy(roundGameTime,has(16)),logmul=Rules.logEnergy(E,U[8],large);
 sourceSpark=N[0];
 // OGEngine applies the active anomaly exponent after adding all Spark energy rows.
 const orbitBase=W.mul(tier0,allprod,outputBonuses[0],combinedOrbit?.[0]??1);
 const energyOnly=W.mul(em,w,logmul);
 sourceOrbitBase=orbitBase;
 if(challenge===4){
  const adjusted=W.pow(W.mul(orbitBase,energyOnly),orbitExponent);
  sourceBoost=W.mul(W.pow(W.pow(adjusted,heatAnomaly?1.05:1),productionExponent),revolution);
 }else if(heatAnomaly){
  let totalMultiplier=W.mul(tier0,allprod,em,w,logmul,outputBonuses[0]);if(hasOrbitMultiplier)totalMultiplier=W.mul(totalMultiplier,orbitOutput.late,orbitFactors?.[0]??1);
  sourceBoost=W.mul(W.pow(W.pow(totalMultiplier,1.05),productionExponent),revolution);
 }else{
  sourceBoost=productionExponent===1?W.mul(tier0,G,em,w,logmul,outputBonuses[0]):W.mul(W.pow(W.mul(tier0,allprod,em,w,logmul,outputBonuses[0]),productionExponent),revolution);
  if(hasOrbitMultiplier)sourceBoost=W.mul(sourceBoost,sparkOrbit);
 }
 sourceBase=1;sourceSpeed=revolution;if(orbitSpeeds)sourceBoost=W.mul(sourceBoost,orbitSpeeds[0]??1);
 const starEnergyFactors=[energyRule.star,earnedFactor,energyRule.wellFactor,w];sourceStarEnergy=W.mul(...starEnergyFactors);
 sourceFactors=[['tier',tier0],['star',W.mul(orbitOutput.starFactors[0],orbitOutput.starFactors[1],...starEnergyFactors)],['constellation',orbitOutput.constellation],['upgrade',W.mul(energyRule.fixed,energyRule.purchase,logmul)],...sourceExternal,['achievement',orbitOutput.achievement],['lateAllOrbit',orbitOutput.late],['specificOrbit',orbitFactors?.[0]??1],['anomaly',W.mul(anomalyEnergy,outputBonuses[0])],['dust',dustFactor],...sourceCore,['conjunction',energyRule.conjunction]];
  speedFactors=rev.factors;
  if(completed.has(4))sourceFactors.push(['heat',1.05]);if(orbitExponent!==1)sourceFactors.push(['orbitPower',orbitExponent]);if(productionExponent!==1)sourceFactors.push(['challengePower',productionExponent]);
  const orbitProduction=W.mul(N[0],sourceBoost);orbitRates[0]=orbitProduction;
 // OGEngine cClickGain uses passive production including core pulse; then applies separate click multipliers.
 autoTouchEnergy=touchReward(orbitProduction,!!U[3],!!has(3));if(clickEffect!==1)autoTouchEnergy=W.mul(autoTouchEnergy,clickEffect);
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 sourceDrain=challenge===5?W.mul(E,.1):0;rate=W.max(0,W.sub(W.add(orbitProduction,sourceBase),sourceDrain));E=W.add(E,W.add(dt,W.mul(autoTouchEnergy,touches)));if(W.cmp(completedTurns[0],0)>0)E=W.add(E,W.mul(orbitProduction,continuousTurns[0]?dt:completedTurns[0]/turnSpeed[0]));
 for(let i=1;i<maxorb;i++){orbitRates[i]=challenge===4?W.mul(N[i],1/period[i],W.pow(W.mul(allprod,Rules.tierMultiplier(tier,n[i]),outputBonuses[i]),orbitExponent),revolution,U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1):W.mul(N[i],1/period[i],W.pow(W.mul(G,Rules.tierMultiplier(tier,n[i]),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonuses[i]),orbitExponent));if(hasOrbitMultiplier)orbitRates[i]=W.mul(orbitRates[i],scaledOrbit[i]);if(orbitSpeeds)orbitRates[i]=W.mul(orbitRates[i],orbitSpeeds[i]??1);if(W.cmp(completedTurns[i],0)>0)N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],continuousTurns[i]?dt:completedTurns[i]/turnSpeed[i]));}
 // Production uses the previous charge. Apply this tick's charge, then decay.
 overdriveFraction=challenge===3?0:Math.max(0,Math.min(1,overdriveFraction+touches*touchCharge(!!has(3)))-.25*(has(7)?.5:1)*overdriveDecay*realDelta);
 if(challenge===5)E=W.mul(E,W.pow(.9,dt));
 if(energyHardCap!==null&&W.cmp(E,energyHardCap)>0)E=energyHardCap;
 if(A){active=wideTime?0:Math.max(0,active-dt);if(active<=1e-9){active=0;ct=charge*(U[5]?.75:1);}}else if(challenge!==3){ct=wideTime?0:Math.max(0,ct-dt);}
 H=W.max(H,E);lifetimePeak=W.max(lifetimePeak,H);D=Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling((step+1)*baseTick/externalFlow):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1),collapseHistory);
 if(W.cmp(passiveBefore,0)>0){const raw=W.add(passiveRemainder,W.mul(passiveBefore,W.mul((passive?passiveFraction:0)+milestonePassiveFraction,dt)));const gain=raw;passiveRemainder=0;S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain);lifetimeDust=W.add(lifetimeDust,gain);layerTotal=W.add(layerTotal,gain)}
 elapsed=finalSegment?(step+1)*baseTick/externalFlow:elapsed+realDelta/externalFlow;roundGameTime+=realDelta;roundProductionTime=W.add(roundProductionTime,dt);
 prePurchaseEnergy=E; // snapshot this tick before any purchase debit
 if(finalSegment&&beforePurchases)beforePurchases(elapsed);
 // Manual lower-layer purchases are FIFO and are evaluated against this
 // tick's produced resources, before automatic buying.
 if(finalSegment&&step===0)for(const request of purchaseRequests){
  const k=request.action,i=request.index;
  if(!['orbit','allOrbits','upgrade','well','wellMax'].includes(k))continue;
  if((k==='well'||k==='wellMax')&&challenge===0)continue;
  if(k==='orbit'&&(!Number.isInteger(i)||i<0||i>=maxorb)||k==='upgrade'&&(!Number.isInteger(i)||i<0||i>=U.length))continue;
  const q=manualAction(frame(),k,i);if(!q)continue;
  E=q.energy;L=q.gravity;gp=q.gravityPrice;ct=q.charge;
  for(let j=0;j<8;j++){N[j]=q.orbits[j];n[j]=q.purchases[j];prices[j]=q.prices[j]}
  for(let j=0;j<U.length;j++)U[j]=q.upgrades[j];
  buys=n.reduce(W.intAdd,0);
  manualPurchaseResults.push(request);
 }
 // Auto Syzygy start is evaluated after production/charging. An expired
 // active phase cannot start again until the following segment charges it.
 if(!A&&challenge!==3&&ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1);}
 if(anyPurchase)buyAll();
 }
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=collapseHint();
 const boundaryFrame=stopCondition&&stopConditionFrame?frame():null;
 const hit=stopCondition&&stopCondition(boundaryFrame||{time:elapsed,peak:H,totalPeak:lifetimePeak,energy:E,prePurchaseEnergy,reward:D,dust:S,earned:earnedTotal,recommended,recommendationTarget:threshold});
 if((step+1)%sampleEvery===0||step===steps-1||W.cmp(H,peakLimit)>0||recommended!==wasRecommended||(untilRecommendation&&recommended)||hit)points.push(boundaryFrame||frame());
 if(hit)break;
 if(untilRecommendation&&recommended)break;
 if(W.cmp(H,peakLimit)>0||!W.finite(H)){stopped=true;break}
}
return {elapsed,energy:E,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,orbits:N,purchases:n,upgrades:U,points,stopped,purchaseResults:manualPurchaseResults};
}
// Factory runs keep the chosen map fixed. Reset snapshots are taken before
// the next round, and retained upgrades are evaluated on the old map.
let starOrder,starNeighbors;
function nextStar(f){
 const owned=f.nodes;if(owned.length===OG_STAR_DATA.cost.length&&new Set(owned).size===owned.length)return undefined;
 if(!starOrder){starOrder=OG_STAR_DATA.cost.map((cost,i)=>({cost,i})).sort((a,b)=>a.cost-b.cost||a.i-b.i);starNeighbors=OG_STAR_DATA.cost.map(()=>[]);for(const [a,b] of OG_STAR_DATA.edges){starNeighbors[a].push(b);starNeighbors[b].push(a)}}
 for(const {cost,i} of starOrder)if(!owned.includes(i)&&(i===0||starNeighbors[i].some(j=>owned.includes(j))))return {cost,i};
}
function simulateFactory(options={}){
 if(options.autoStars||options.automation?.initialFallback){
  let state=options.resume||simulate({...options,seconds:0}).points[0],offset=0,points=[],collapseTimes=[],res;
  const total=options.seconds??60;
  for(let guard=0;guard<100000;guard++){
   const stars=options.automation?.initialFallback?(state.record>=45?options.automation.stars:options.autoStars):options.autoStars;let pick=stars?nextStar(state):null;
   while(pick&&W.cmp(state.dust,pick.cost)>=0){state=manualAction(state,'star',pick.i);points.push({...state,time:offset,event:'star',star:pick.i});pick=nextStar(state)}
   const collapse=options.automation?.initialFallback?(state.nodes.includes(11)||state.record>=40?options.automation.collapse:options.autoCollapse):options.automation?.linked?options.autoCollapse:options.autoCollapse||state.nodes.includes(11)&&options.automation?.collapse;
   if(collapse&&state.recommended&&W.cmp(state.reward,0)>0){const gain=state.reward;state=manualAction(state,'collapse');collapseTimes.push({time:offset,gain});points.push({...state,time:offset,event:'collapse',gain});continue}
   res=simulate({...options,nodes:state.nodes,previous:state.previous,resume:state,rounds:state.rounds,seconds:Math.max(0,total-offset),untilRecommendation:collapse,stopCondition:f=>!!pick&&W.cmp(f.dust,pick.cost)>=0});
   points.push(...res.points.map(f=>({...f,time:offset+f.time})));offset+=res.elapsed;state=res.points.at(-1);
   if(res.stopped||res.elapsed<=0||offset>=total-1e-9)break;
  }
  return {...res,points,elapsed:offset,collapseTimes};
 }

 if(!options.autoCollapse)return simulate(options);
 const total=Math.max(0,options.seconds??60),nodes=options.nodes.slice(),spent=nodes.reduce((s,i)=>s+OG_STAR_DATA.cost[i],0);
 let {previous=[],dust=0,earned=0,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53}=options;
 earned=W.max(earned,W.add(dust,spent));
 let offset=0,res,points=[],collapseTimes=[],resume=options.resume||null,resetFrom=options.resetFrom||null;
 while(true){
  res=simulate({...options,nodes,previous,dust,earned,totalPeak,rounds,bestCollapseGameTime,retained,timeFlow,resume,resetFrom,seconds:Math.max(0,total-offset),untilRecommendation:true});resume=null;
  for(const f of res.points)points.push({...f,time:offset+f.time,event:f.time===0&&collapseTimes.length?'collapse':'production',...(f.time===0&&collapseTimes.length?{gain:collapseTimes.at(-1).gain}:{} )});
  offset+=res.elapsed;
  if(res.stopped||!res.points.at(-1).recommended||res.elapsed<=0)break;
  const gain=res.reward;resetFrom=res.points.at(-1);collapseTimes.push({time:offset,gain});bestCollapseGameTime=bestCollapseTime(res.points.at(-1));
  dust=W.add(res.dust,gain);earned=W.add(res.earned,gain);totalPeak=res.totalPeak;rounds=W.intAdd(rounds,1);previous=nodes.slice();
  retained=nodes.includes(13)?res.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  // Include a reset at the exact horizon even if no additional tick fits.
  if(offset>=total-1e-9){
   res=simulate({...options,nodes,previous,dust,earned,totalPeak,rounds,bestCollapseGameTime,retained,timeFlow,resume:null,resetFrom,seconds:0});
   points.push({...res.points[0],time:offset,event:'collapse',gain});break;
  }
 }
 return {...res,elapsed:offset,points,collapseTimes};
}
// Exact geometric cost, bounded by wallet; use incremental sums to match auto-buy.
function productionDisplay(f){
 const active=W.cmp(f.flow??0,0)>0,clock=active?(f.displayFlow??1):1,external=Number(f.externalFlow??1);
 const internalSpeed=W.max(1e-12,f.sourceSpeed||1),wide=typeof internalSpeed==='string'||typeof clock==='string'||W.layered(f.sourceBoost);
 const multiplier=W.cmp(f.sourceBoost??0,0)>0?(wide?W.div(f.sourceBoost,internalSpeed):W.from(W.log(f.sourceBoost)-Math.log10(internalSpeed))):0;
 const speed=W.mul(internalSpeed,clock),core=W.mul(f.sourceBase??0,clock),spark=W.mul(f.sourceSpark??0,multiplier,speed);
 const expand=items=>(items||[]).flatMap(([k,v])=>{
   const detail=f.displayFactorGroups?.[k];if(!detail?.length)return [[k,v]];
   if(W.layered(v)||detail.some(([,x])=>W.layered(x)))return W.cmp(W.mul(...detail.map(([,x])=>x)),v)===0?detail:[[k,v]];
   const actual=detail.reduce((n,[,x])=>n+W.log(x),0);
   return Math.abs(actual-W.log(v))<=1e-9*Math.max(1,Math.abs(actual))?detail:[[k,v]];
 });
 return {clock,external,multiplier,allOrbitProduction:f.allOrbitProduction??1,speed,core,spark,drain:W.mul(f.sourceDrain??0,clock),total:W.mul(f.gameRate??0,clock),rates:(f.orbitRates||[]).map(x=>W.mul(x,clock)),sourceFactors:expand(f.sourceFactors),speedFactors:expand(f.speedFactors),timeFactors:active?expand(f.timeFactors):[],internalSpeed,postSparkSpeed:f.sourceSparkSpeed??1,realRate:f.rate??0};
}
function orbitStream(f,i){return {id:i,baseLog:Math.log10(base[i]),ratioLog:Math.log10(growth[i])*(f.pricePower??1),owned:Number(f.purchases[i])};}
function gravityStream(f){return {id:8,baseLog:3,ratioLog:Math.log10(f.nodes.includes(27)?7:10),owned:Number(f.gravity)};}
function affordableOrbit(f,i){
 if(i<0||i>=f.maxorb)return {count:0,cost:0,next:0,energy:f.energy};
 const x=orbitStream(f,i);return PM.nativeSingle(f.energy,x,Math.max(0,Math.min(PM.PURCHASE_CAP-x.owned,PM.PURCHASE_CAP-f.purchases.reduce((a,b)=>a+Number(b),0))));
}
function affordableWell(f,requested=null){
 if(f.challenge===0)return {count:0,cost:f.gravityPrice,next:f.gravityPrice,energy:f.energy};
 const x=gravityStream(f);return PM.nativeSingle(f.energy,x,Math.max(0,PM.PURCHASE_CAP-x.owned),f.nodes.includes(14),requested);
}
function bestCollapseTime(f){const age=Math.max(0,f.roundGameTime||0);return f.bestCollapseGameTime==null?age:Math.min(f.bestCollapseGameTime,age)}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){const reward=W.mul(touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3)),q.lowerEffectContext?.clickMultiplier??1,OP.achievementFactor(q.orbitProductionContext?.achievementEffects,'click'));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);q.totalPeak=W.max(q.totalPeak??0,q.peak);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=q.challenge===3?0:Math.min(cap,(q.overdriveCharge||0)+cap*touchCharge(q.nodes.includes(3)));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=buy.energy??W.sub(q.energy,buy.cost);q.orbits[i]=typeof buy.count==='string'&&Number.isSafeInteger(q.orbits[i])?W.intAdd(q.orbits[i],buy.count):W.add(q.orbits[i],buy.count);q.purchases[i]=W.intAdd(q.purchases[i],buy.count);q.prices[i]=buy.next}
 else if(kind==='allOrbits'){
  const list=Array.from({length:q.maxorb},(_,i)=>orbitStream(q,i));if(q.challenge!==0)list.push(gravityStream(q));
  const r=PM.nativeBuy({energy:q.energy,streams:list,freeGravity:q.nodes.includes(14),totalOwned:q.purchases.reduce((a,b)=>a+Number(b),0)});
  if(!r.changed)return null;q.energy=r.energy;
  for(let k=0;k<8;k++)if(r.bought[k]){q.purchases[k]=W.intAdd(q.purchases[k],r.bought[k]);q.orbits[k]=W.add(q.orbits[k],r.bought[k]);const x=orbitStream(q,k);q.prices[k]=W.from(x.baseLog+x.owned*x.ratioLog);}
  if(r.bought[8]){q.gravity=W.intAdd(q.gravity,r.bought[8]);const x=gravityStream(q);q.gravityPrice=W.from(x.baseLog+x.owned*x.ratioLog);}
 }
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='wellMax'){const buy=affordableWell(q);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='well'){const buy=affordableWell(q,1);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='conjunction'){if(q.challenge===3||q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(q.challenge!=null||W.cmp(q.reward,0)<=0)return null;return simulate({...q.lowerEffectContext,nodes:q.nodes,previous:q.nodes,achievementEffects:q.orbitProductionContext?.achievementEffects,allOrbitMultiplier:q.orbitProductionContext?.lateMultiplier??1,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),totalEarnedDust:W.add(q.totalEarnedDust??q.earned,q.reward),totalPeak:W.max(q.totalPeak??0,q.peak),rounds:W.intAdd(q.rounds,1),bestCollapseGameTime:bestCollapseTime(q),retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],baseTimeFlow:q.externalFlow??1,elementTimeFactor:q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1,timeFlow:(q.externalFlow??1)*(q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1),extraTimeFactors:(q.timeFactors||[]).filter(([k])=>!["timeStar","timeElement","timeAnomaly"].includes(k)),autoTouchRate:q.autoTouchRate,overdriveBonus:q.overdriveBonus,overdriveDecay:q.overdriveDecay,resetFrom:q,seconds:0}).points[0]}
 else return null;
 q.prePurchaseEnergy=q.energy;
 if(kind==='star'&&q.orbitProductionContext)q.allOrbitProduction=OP.fromFrame(q).value;
 return q;
}
globalThis.OrbitalModel={purchasePrefix,highPurchase,rules:Rules,productionDisplay,touchReward,nextStar,simulate,simulateFactory,manualAction,bestCollapseTime,affordableOrbit,affordableWell,recommendationTarget,isRecommended,automationUnlocked,automationEnabled,base,growth,period,upgradeCosts:uc,dt};
 OGProgression.registerForecast('orbital',simulateFactory);
};
globalThis.OGInstallOrbital();
