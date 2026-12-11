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
const priceTransitions=new Map(), purchaseBlocks=new Map();let priceId=0;const purchaseResults=new Map();
function priceNode(value,factor){let cache=priceTransitions.get(factor);if(!cache){if(priceTransitions.size>=32)priceTransitions.clear();priceTransitions.set(factor,cache=new Map())}let node=cache.get(value);if(!node){node={id:++priceId,value,log:W.log(value),next:null,factor};if(cache.size>=12000)cache.clear();cache.set(value,node)}return node}
function advancePrice(node){return node.next||(node.next=priceNode(W.mul(node.value,node.factor),node.factor))}
// Monotone geometric prefix, restricted to the new late-game profile.
// Reserve the cutoff price in addition to all paid debits, so every earlier
// paid or free item is affordable. The scalar tail resolves ties and boundaries.
const PM=OGPurchaseMath,purchasePrefix=PM.purchasePrefix,highPurchase=PM.precise;

const recommendationTarget=(earned,dust=0,spent=0)=>typeof earned==="number"&&typeof dust==="number"?Math.max(1,Math.ceil(.5*Math.max(0,earned,dust+spent))):W.max(1,W.mul(.5,W.max(earned,W.add(dust,spent))));
const isRecommended=(reward,target,gameAge)=>W.cmp(reward,0)>0&&(W.cmp(reward,target)>=0||gameAge>=300-1e-7);
 const touchCharge=doubleStar=>.02*(doubleStar?2:1);
 function touchReward(production,upgrade=false,doubleStar=false){return W.mul(W.max(1,W.mul(production,.005)),upgrade?3:1,doubleStar?10:1)}
// Initial preferences substitute only while the game gate is locked.
 const automationUnlocked=(kind,record,nodes,index=0)=>{
  const owns=i=>nodes instanceof Set?nodes.has(i):nodes?.includes(i);
  if(kind==='stars'||kind==='nova')return record>=45;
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
 function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,totalEarnedDust=null,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53,baseTimeFlow=timeFlow,untilRecommendation=false,achievementMultiplier=1,achievementEffects=null,energyMultiplier=1,energyFactors=null,displayFactorGroups=null,extraTimeFactors=[],extraSpeedFactors=[],dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,dustCeiling=306,stopCondition=null,stopConditionFrame=false,sampleEveryTick=false,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,resetFrom=null,initialEnergy=null,supernovaRecord=null,milestoneRecord=supernovaRecord,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1,energyHardCap=null,productionExponent=1,allOrbitMultiplier=1,orbitFactors=null,orbitSpeeds=null,clickMultiplier=1,lateBatch=false,unboundedLateBuy=false,purchaseRequests=[],beforePurchases=null}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),owned=Array.from({length:37},(_,i)=>+m.has(i)),has=i=>owned[i],full=(a,b)=>{for(let i=a;i<=b;i++)if(!owned[i])return false;return true};
 const constellation1=full(1,7),constellation2=full(15,21),constellation3=full(22,28),constellation4=full(29,36);
 const sourceExternal=energyFactors?energyFactors.filter(([k])=>k!=='core'):[['external',energyMultiplier]],sourceCore=energyFactors?energyFactors.filter(([k])=>k==='core'):[];
 const achievementSnapshot=OP.fromOptions({achievementMultiplier,achievementEffects});
 const {extraSpeedFactors:speedSources,conjunctionMultiplier:alignmentEffect,clickMultiplier:clickEffect,dustMultiplier:dustEffect}=OP.lowerModifiers({extraSpeedFactors,conjunctionMultiplier,clickMultiplier,dustMultiplier},achievementSnapshot);
 const higherSpeed=speedSources.reduce((v,[,x])=>W.mul(v,x),1);
 const completed=new Set(challengeRewards), pricePower=priceExponent*(challenge===2?2:1)*(completed.has(2)?.95:1);
const externalFlow=Math.max(.01,Math.min(100,Number(baseTimeFlow)||2.53)),elementTime=Math.max(.01,Number(timeFlow)||2.53)/externalFlow,timeFactors=[['timeStar',has(28)?1.25:1],['timeElement',elementTime],['timeAnomaly',completed.has(5)?1.2:1],...extraTimeFactors],displayFlow=timeFactors.reduce((v,[,x])=>W.mul(v,x),1),flow=W.mul(externalFlow,displayFlow),baseTick=OGProgression.TICK_SECONDS,dt=W.mul(baseTick,displayFlow),wideTime=typeof dt!=='number'||dt>1e15,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*externalFlow/baseTick+1e-10);
let E=initialEnergy??10,H=E,S=W.floor(W.max(0,dust)),earnedTotal=W.floor(W.max(earned,S)),lifetimeDust=W.max(totalEarnedDust??earnedTotal,earnedTotal),lifetimePeak=W.max(totalPeak,H),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce(W.intAdd,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0),orbitPhase=Array(8).fill(0);let sourceSpark=0,sourceOrbitBase=1,sourceBoost=0,sourceBase=0,sourceSpeed=1,sourceStarEnergy=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=W.mul(touchReward(1,!!U[3],!!has(3)),clickEffect);
const orbitOutput=OP.evaluate({nodes:[...m],achievementEffects:achievementSnapshot,lateMultiplier:allOrbitMultiplier}),allprod=orbitOutput.early,dm=(has(29)?2:1)*(has(30)?(W.cmp(rounds,40)>=0?5:1+Number(rounds)/10):1)*(has(32)?3:1)*(constellation4?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(constellation1?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
// III explicitly tracks dust earned in this nova cycle; inherited nodes are not income.
const spent=0; // Recommendation is based on earned dust, not inherited star cost.
let ct=charge*(U[5]?.75:1),sampleEvery=sampleEveryTick?1:Math.max(1,Math.floor(.1*externalFlow/baseTick)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
let prePurchaseEnergy=E;
let roundGameTime=0,roundProductionTime=0,passiveRemainder=0,overdriveCharge=resetFrom?.overdriveCharge||0,autoTouchPhase=resetFrom?.autoTouchPhase||0,autoTouchCount=resetFrom?.autoTouchCount||0;
if(resume){
 overdriveCharge=resume.overdriveCharge||0;autoTouchPhase=resume.autoTouchPhase||0;autoTouchCount=resume.autoTouchCount||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;prePurchaseEnergy=resume.prePurchaseEnergy??E;H=resume.peak;S=W.floor(resume.dust);earnedTotal=W.floor(resume.earned);lifetimeDust=W.max(resume.totalEarnedDust??totalEarnedDust??earnedTotal,earnedTotal);lifetimePeak=W.max(W.max(resume.totalPeak??0,totalPeak),H);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=typeof L==='string'||W.high(resume.gravityPrice)?resume.gravityPrice:W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>typeof n[i]==='string'&&!/^\d+$/.test(n[i])?W.mul(v,W.pow(growth[i],W.mul(n[i],pricePower))):typeof n[i]==='string'?W.fromExact(new W.Dec(v).log(10).plus(Rules.priceGrowthLog(i,pricePower).times(n[i]))):W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce(W.intAdd,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);orbitPhase.splice(0,8,...(resume.orbitPhase??resume.orbitTurns.map(v=>typeof v==='number'?v%1:0)));
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;roundProductionTime=resume.roundProductionTime??W.mul(roundGameTime,displayFlow);bestCollapseGameTime=resume.bestCollapseGameTime??bestCollapseGameTime;sourceSpark=resume.sourceSpark;sourceOrbitBase=resume.sourceOrbitBase??1;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceSpeed=resume.sourceSpeed;sourceStarEnergy=resume.sourceStarEnergy;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
}
const enabled=(kind,i)=>automationEnabled(automation,kind,milestoneRecord,m,i);
 const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 if(challenge===3){overdriveCharge=0;active=0}else overdriveCharge=Math.min(maxOverdrive(),Math.max(0,overdriveCharge));
 const frame=()=>({time:elapsed,autoTouchPhase,autoTouchCount,overdriveBonus,overdriveDecay,overdriveCharge,overdrive:1+Math.min(maxOverdrive(),overdriveCharge),overdriveMax:1+maxOverdrive(),challenge,roundGameTime,roundProductionTime,bestCollapseGameTime,energy:E,prePurchaseEnergy,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)}),charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:Rules.conjunctionEnergy({anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1}).value,conjunctionSpeed:Rules.conjunctionSpeed(has(5)),flow,externalFlow,displayFlow,timeFactors,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),orbitPhase:orbitPhase.slice(),sourceSpark,sourceOrbitBase,sourceBoost,sourceBase,sourceSpeed,sourceStarEnergy,sourceFactors,speedFactors,displayFactorGroups,allOrbitProduction:orbitOutput.value,orbitProductionContext:{achievementEffects:achievementSnapshot,lateMultiplier:orbitOutput.late},lowerEffectContext:{clickMultiplier,conjunctionMultiplier,dustMultiplier,orbitSpeedMultiplier,extraSpeedFactors},sourceSparkSpeed:orbitSpeeds?.[0]??1,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0,growthFactors=growth.map((g,i)=>Rules.priceGrowth(i,pricePower));
// Price transitions persist for this production round.
// In unbounded late batching the scalar block and purchase-result caches
// are disabled. Transient nodes need only their actual price and factor.
const makePrice=lateBatch?(value,factor)=>({value,log:W.log(value),factor}):priceNode;
const nextPrice=lateBatch?node=>makePrice(W.mul(node.value,node.factor),node.factor):advancePrice;
const pn=prices.map((v,i)=>makePrice(v,growthFactors[i])),upgradeLogs=uc.map(Math.log10),freeWell=!!has(14);
let gn=makePrice(gp,gr);
// Keep a sorted stream of currently enabled prices. Stable rank reproduces
// the original scan order (orbits, upgrades, well), including equal prices.
const candidates=[];
const less=(a,b)=>W.high(a.value)||W.high(b.value)?W.cmp(a.value,b.value)<0||W.cmp(a.value,b.value)===0&&a.rank<b.rank:typeof a.value==='number'&&typeof b.value==='number'?a.value<b.value||a.value===b.value&&a.rank<b.rank:a.log<b.log||a.log===b.log&&a.rank<b.rank;
function insertCandidate(q,list=candidates){let l=0,h=list.length;while(l<h){const m=(l+h)>>1;if(less(q,list[m]))h=m;else l=m+1}list.splice(l,0,q)}
for(let i=0;i<maxorb;i++)if(buyOrbit[i])insertCandidate({k:i,rank:i,value:prices[i],log:pn[i].log,node:pn[i]});
if(buyUpgrade)for(let i=0;i<10;i++)if(!U[i])insertCandidate({k:9+i,rank:8+i,value:uc[i],log:upgradeLogs[i]});
if(buyWell)insertCandidate({k:8,rank:18,value:gp,log:gn.log,node:gn});
// Cache deterministic 128-purchase price-only transitions. A block can
// execute only when every debit would round to the exact same wallet.
// Otherwise replay the unchanged scalar purchase loop.
const blockSize=128;
function purchaseBlock(){
 const key=candidates.map(q=>q.rank+':'+(q.node?.id??0)).join(',');
 let block=purchaseBlocks.get(key);if(block)return block;
 const list=candidates.map(q=>({...q})),counts=Array(19).fill(0);
 let max=0,maxLog=-Infinity,count=0;
 for(;count<blockSize&&list.length;count++){
  const q=list.shift();counts[q.k]++;maxLog=Math.max(maxLog,q.log);max=typeof q.value==='number'&&typeof max==='number'?Math.max(max,q.value):Infinity;
  if(q.node){q.node=nextPrice(q.node);q.value=q.node.value;q.log=q.node.log;insertCandidate(q,list)}
 }
 block={list,counts,max,maxLog,count};
 if(purchaseBlocks.size>=4096)purchaseBlocks.clear();
 purchaseBlocks.set(key,block);return block;
}
function moveFirst(q){let i=1;while(i<candidates.length&&less(candidates[i],q)){candidates[i-1]=candidates[i];i++}candidates[i-1]=q}
function buyAll(){
 if(!candidates.length)return;
 const head=candidates[0],numeric=typeof E==="number"&&typeof head.value==="number";
 if((W.high(E)||W.high(head.value)?W.cmp(head.value,E)>0:numeric?head.value>E:head.log>W.log(E))&&!(numeric&&head.value-E<=1e-12*Math.max(1,head.value)))return;
 // Only large purchase bursts justify building cache keys.
 const key=!lateBatch&&!W.layered(E)&&(typeof E==="number"?numeric&&E>=1e20&&E/head.value>=1e8:W.log(E)-head.log>=8)?typeof E+":"+String(E)+"|"+candidates.map(q=>q.rank+":"+(q.node?.id??0)).join(",")+"|"+freeWell:null;
 const counts=Array(8).fill(0);let walletLog=typeof E==='number'?null:W.log(E),normalizedWallet=false,dirtyWallet=false;
 const getLog=()=>walletLog??(walletLog=W.log(E));
 const debit=(v,vl)=>{
  if(W.high(E)||W.high(v)){E=W.sub(E,v);walletLog=null;normalizedWallet=false;dirtyWallet=false;return}
  if(typeof E==='number'&&typeof v==='number'){E=E>v?E-v:0;walletLog=null;return}
  const wl=getLog();if(wl<=vl){E=0;walletLog=-Infinity;dirtyWallet=false;return}
  const next=vl-wl<=-17?wl:wl+Math.log10(1-10**(vl-wl));
  if(next===wl&&normalizedWallet)return;
  // Wide.from formats a mantissa to 15 significant digits. If the
  // entire conservative rounding interval maps to the same binary64
  // logarithm, materialize the string only at the end of this tick.
  if(typeof E==='string'&&next>=300&&Number.isFinite(next)){
   const exp=Math.floor(next),center=Math.log10(10**(next-exp));
   if(exp+(center-1e-14)===next&&exp+(center+1e-14)===next){walletLog=next;normalizedWallet=true;dirtyWallet=true;return}
  }
  E=W.from(next);walletLog=W.parseLog(E);normalizedWallet=next===walletLog;dirtyWallet=false;
 };
 let j=0;const memo=key===null?null:purchaseResults.get(key);if(memo){E=memo.energy;for(let k=0;k<8;k++)counts[k]=memo.counts[k];L+=memo.wells;for(const k of memo.upgrades){U[k]=1;if(k===5)ct*=.75}
 candidates.length=0;for(const q of memo.list){const copy={...q};candidates.push(copy);if(q.k<8){pn[q.k]=q.node;prices[q.k]=q.value}else if(q.k===8){gn=q.node;gp=q.value}}
 }else{const oldL=L,oldU=key===null?null:U.slice();
 // First purchases use purchased levels, never generated inventory.
 // Candidates are already price sorted, so first buys have stable
 // cheapest-first order without sorting the normal hot path again.
 const firstPending=q=>q.k<8?PM.first(n[q.k]):q.k===8?PM.first(L):true;
 if(candidates.some(firstPending)){
  for(const q of candidates.filter(firstPending)){
   if(j>=2000)break;
   const {k,value:v,log:vl}=q;
   if((W.high(E)||W.high(v)?W.cmp(v,E)>0:typeof v==='number'&&typeof E==='number'?v>E:vl>getLog())&&!(typeof v==='number'&&typeof E==='number'&&v-E<=1e-12*Math.max(1,v)))break;
   candidates.splice(candidates.indexOf(q),1);
   if(k<8){debit(v,vl);counts[k]=1;pn[k]=nextPrice(pn[k]);prices[k]=pn[k].value;q.value=prices[k];q.log=pn[k].log;q.node=pn[k];insertCandidate(q)}
   else if(k===8){if(!freeWell)debit(v,vl);L=W.intAdd(L,1);gn=nextPrice(gn);gp=gn.value;q.value=gp;q.log=gn.log;q.node=gn;insertCandidate(q)}
   else{debit(v,vl);U[k-9]=1;if(k===14)ct*=.75}
   j++;
  }
  if(dirtyWallet){E=W.from(walletLog);dirtyWallet=false}
 }


 // Fast-forward blocks only when affordability and unchanged debit are proven.
 if(key!==null&&candidates.length&&(typeof E==='number'?typeof candidates[0].value==='number'&&E-candidates[0].value===E:walletLog-candidates[0].log>=17&&W.from(walletLog)===E)){
  while(j+blockSize<=2000&&candidates.length){
   const block=purchaseBlock();
   if(!block.count||(typeof E==='number'?!Number.isFinite(block.max)||E-block.max!==E:block.maxLog-walletLog>-17))break;
   for(let k=0;k<8;k++)counts[k]+=block.counts[k];
   L+=block.counts[8];for(let k=9;k<19;k++)if(block.counts[k]){U[k-9]=1;if(k===14)ct*=.75}
   candidates.length=0;for(const q of block.list){const copy={...q};candidates.push(copy);if(q.k<8){pn[q.k]=q.node;prices[q.k]=q.value}else if(q.k===8){gn=q.node;gp=q.value}}
   j+=block.count;
  }
 }
 let layeredSettled=false;
 const bulk=()=>{if((lateBatch||W.layered(E))&&candidates.length&&candidates.every(q=>q.k<=8)){
  if((unboundedLateBuy||W.layered(E))&&(W.log(E)>=1e14||W.high(E)||candidates.some(q=>W.high(q.value)))){
   const list=candidates.slice(),batch=highPurchase(E,list.map(q=>({...q,ratioLog:q.k===8?new W.Dec(gr).log(10):Rules.priceGrowthLog(q.k,pricePower),paid:q.k!==8||!freeWell})));
   if(batch){
    layeredSettled=!!batch.approximate;
    E=batch.energy;walletLog=null;normalizedWallet=false;dirtyWallet=false;candidates.length=0;
    for(let i=0;i<list.length;i++){
     const q=list[i],c=batch.counts[i],value=batch.next[i];
     q.node=makePrice(value,q.node.factor);q.value=value;q.log=q.node.log;
     if(q.k<8){counts[q.k]=W.intAdd(counts[q.k],c);pn[q.k]=q.node;prices[q.k]=value}else{L=W.intAdd(L,c);gn=q.node;gp=value}
     insertCandidate(q);
    }
    return;
   }
  }

  const batch=purchasePrefix(E,candidates.map(q=>({...q,paid:q.k!==8||!freeWell})),unboundedLateBuy?Number.MAX_SAFE_INTEGER:2000-j);
  if(batch){
   if(batch.cost!==-Infinity)debit(W.from(batch.cost),batch.cost);
   const list=candidates.slice();candidates.length=0;
   for(let i=0;i<list.length;i++){
    const q=list[i],n=batch.counts[i];
    if(n){const value=W.from(q.log+n*Math.log10(q.node.factor));q.node=makePrice(value,q.node.factor);q.value=value;q.log=q.node.log;
     if(q.k<8){counts[q.k]+=n;pn[q.k]=q.node;prices[q.k]=value}else{L+=n;gn=q.node;gp=value}
    }
    insertCandidate(q);
   }
   if(!unboundedLateBuy)j+=batch.n;
  }
 }};
 bulk();
 for(;j<2000&&!layeredSettled;j++){
  const q=candidates[0];if(!q)break;const {k,value:v,log:vl}=q;
  if((W.high(E)||W.high(v)?W.cmp(v,E)>0:typeof v==='number'&&typeof E==='number'?v>E:vl>getLog())&&!(typeof v==='number'&&typeof E==='number'&&v-E<=1e-12*Math.max(1,v)))break;
  if(k<8){debit(v,vl);counts[k]=W.intAdd(counts[k],1);pn[k]=nextPrice(pn[k]);prices[k]=pn[k].value;q.value=prices[k];q.log=pn[k].log;q.node=pn[k];moveFirst(q)}
  else if(k===8){if(!freeWell)debit(v,vl);L=W.intAdd(L,1);gn=nextPrice(gn);gp=gn.value;q.value=gp;q.log=gn.log;q.node=gn;moveFirst(q)}
  else{candidates.shift();debit(v,vl);U[k-9]=1;if(k===14)ct*=.75;if(unboundedLateBuy||W.layered(E))bulk()}
 }

 if(dirtyWallet)E=W.from(walletLog);
 if(key!==null&&j>=128){if(purchaseResults.size>=4096)purchaseResults.clear();purchaseResults.set(key,{energy:E,counts:counts.slice(),wells:L-oldL,upgrades:U.flatMap((v,i)=>v&&!oldU[i]?[i]:[]),list:candidates.map(q=>({...q})),j})}
 }
 for(let k=0;k<8;k++){
  const c=counts[k];if(!c)continue;n[k]=W.intAdd(n[k],c);buys=W.intAdd(buys,c);
  if(typeof c==='string'){N[k]=Number.isSafeInteger(N[k])||typeof N[k]==='string'&&/^\d+$/.test(N[k])?W.intAdd(N[k],c):W.add(N[k],c)}
  else if(Number.isSafeInteger(N[k])&&N[k]<=Number.MAX_SAFE_INTEGER-c)N[k]+=c;
  else if(typeof N[k]==='string'&&!N[k].includes('e'))N[k]=W.intAdd(N[k],c);
  else for(let i=0;i<c;i++){const next=W.add(N[k],1);if(next===N[k])break;N[k]=next}
 }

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

 const turnSpeed=Array(8).fill(0),completedTurns=Array(8).fill(0);
const points=[frame()],manualPurchaseResults=[];
// Automatic purchases are settled at the end of each production tick, including the first tick after a reset or resume.
for(let step=0;step<steps;step++){

 // Copper schedules discrete touches per game second, independent of rendering.
 // Keep the fractional phase when resuming the same round.
 let touches;
 if(wideTime){
  touches=W.floor(W.add(autoTouchPhase,W.mul(Math.max(0,autoTouchRate),dt)));
  autoTouchPhase=0;autoTouchCount=W.add(autoTouchCount,touches);
  // Production work may be huge, but overdrive decay advances on the base clock.
  // A positive integral automatic touch rate saturates the bounded charge here.
  overdriveCharge=challenge===3?0:W.cmp(touches,0)>0?maxOverdrive():Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*baseTick);
 }else{
  autoTouchPhase+=Math.max(0,autoTouchRate)*dt;
  touches=Math.floor(autoTouchPhase+1e-10);
  autoTouchPhase=Math.max(0,autoTouchPhase-touches);autoTouchCount=W.add(autoTouchCount,touches);
  overdriveCharge=challenge===3?0:Math.min(maxOverdrive(),Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*baseTick)+touches*touchCharge(!!has(3)));
 }
 if(challenge!==3&&active<=1e-9){ct=wideTime?0:Math.max(0,ct-dt);if(ct<=1e-9)ct=0;if(ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1)}}
 const A=active>1e-9,well=Rules.wellFactor({level:L,upgrade:U[7],star23:has(23),star26:has(26),bonus:wellBonus,anomaly:completed.has(0)});let large=typeof allprod!=='number'||wideTime||typeof higherSpeed!=='number'||typeof well!=='number'||typeof buys==='string'&&!/^\d+$/.test(buys)||W.layered(E)||W.layered(S)||W.layered(earnedTotal);
 const rev=Rules.revolution({well,upgrade:U[2],star:has(22),constellation:constellation3,element:orbitSpeedMultiplier,active:A,conjunctionStar:has(5),overdrive:1+Math.min(maxOverdrive(),overdriveCharge),higher:higherSpeed,extra:speedSources,allOrbit:allprod,wide:large});large=rev.wide;const revolution=rev.value,G=rev.combined,tier=Rules.tierBase({upgrade:U[4],star:has(18),bonus:tierBonus,anomaly:completed.has(6),challenge:challenge===6});
 for(let i=0;i<maxorb;i++){turnSpeed[i]=large?W.mul(revolution,1/period[i],U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,orbitSpeeds?.[i]??1):revolution/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1)*(orbitSpeeds?.[i]??1);completedTurns[i]=0;}
 for(let i=0;i<maxorb;i++){if(W.cmp(N[i],0)<=0)continue;if(wideTime||typeof turnSpeed[i]==='string'||dt*turnSpeed[i]>1e15){const advance=W.mul(dt,turnSpeed[i]);completedTurns[i]=W.floor(advance);orbitPhase[i]=0;orbitTurns[i]=W.add(orbitTurns[i],advance);continue}const advance=dt*turnSpeed[i],total=orbitPhase[i]+advance;const cycles=Math.floor(total+1e-10);completedTurns[i]=cycles;orbitPhase[i]=Math.max(0,total-cycles);orbitTurns[i]=W.add(orbitTurns[i],advance);}
 const energyRule=Rules.energyProduction({upgrades:U,buys,well:L,earned:earnedTotal,dust:S,dustExponentBonus,star15:has(15),star19:has(19),star20:has(20),star25:has(25),external:energyMultiplier,anomaly:anomalyEnergy,conjunction:{active:A,anomaly:completed.has(3),multiplier:alignmentEffect,star1:has(1),star6:has(6),constellation:constellation1},wide:large});
 const {value:em,earnedFactor,dustFactor}=energyRule,tier0=Rules.tierMultiplier(tier,n[0]),w=Rules.windEnergy(roundGameTime,has(16)),logmul=Rules.logEnergy(E,U[8],large);
 sourceSpark=N[0];
 // Orbit output and energy-only output are distinct. Heat Death's active
 // rule applies to the former; its completed reward applies to their product.
 const orbitBase=W.mul(tier0,allprod,outputBonuses[0],combinedOrbit?.[0]??1);
 const energyOnly=W.mul(em,w,logmul);
 sourceOrbitBase=orbitBase;
 if(challenge===4){
  const adjusted=W.mul(W.pow(orbitBase,orbitExponent),energyOnly);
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
 // Video 00-19-29: 0.5% of passive game-second production, minimum one; click upgrade x3. Star x10 is explicit. Manual overdrive is modeled separately.
 autoTouchEnergy=touchReward(orbitProduction,!!U[3],!!has(3));if(clickEffect!==1)autoTouchEnergy=W.mul(autoTouchEnergy,clickEffect);
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 rate=W.add(orbitProduction,sourceBase);E=W.add(E,W.add(dt,W.mul(autoTouchEnergy,touches)));if(W.cmp(completedTurns[0],0)>0)E=W.add(E,W.mul(orbitProduction,wideTime||typeof turnSpeed[0]==='string'||dt*turnSpeed[0]>1e15?dt:completedTurns[0]/turnSpeed[0]));
 for(let i=1;i<maxorb;i++){orbitRates[i]=challenge===4?W.mul(N[i],1/period[i],W.pow(W.mul(allprod,Rules.tierMultiplier(tier,n[i]),outputBonuses[i]),orbitExponent),revolution,U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1):W.mul(N[i],1/period[i],W.pow(W.mul(G,Rules.tierMultiplier(tier,n[i]),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonuses[i]),orbitExponent));if(hasOrbitMultiplier)orbitRates[i]=W.mul(orbitRates[i],scaledOrbit[i]);if(orbitSpeeds)orbitRates[i]=W.mul(orbitRates[i],orbitSpeeds[i]??1);if(W.cmp(completedTurns[i],0)>0)N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],wideTime||typeof turnSpeed[i]==='string'||dt*turnSpeed[i]>1e15?dt:completedTurns[i]/turnSpeed[i]));}
 if(challenge===5)E=W.mul(E,W.pow(.9,dt));
 if(energyHardCap!==null&&W.cmp(E,energyHardCap)>0)E=energyHardCap;
 if(A)active=wideTime?0:active-dt;H=W.max(H,E);lifetimePeak=W.max(lifetimePeak,H);D=Rules.dustReward(H,typeof dustCeiling==='function'?dustCeiling((step+1)*baseTick/externalFlow):dustCeiling,W.mul(dustEffect,dm,U[9]?2:1));
 if(challenge===null&&(passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0){const raw=W.add(passiveRemainder,W.mul(D,W.mul((passive?passiveFraction:0)+milestonePassiveFraction,dt)));const gain=W.floor(raw);passiveRemainder=W.sub(raw,gain);S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain);lifetimeDust=W.add(lifetimeDust,gain)}
 elapsed=(step+1)*baseTick/externalFlow;roundGameTime+=baseTick;roundProductionTime=W.add(roundProductionTime,dt);
 prePurchaseEnergy=E; // snapshot this tick before any purchase debit
 if(beforePurchases)beforePurchases(elapsed);
 // Manual lower-layer purchases are FIFO and are evaluated against this
 // tick's produced resources, before automatic buying.
 if(step===0)for(const request of purchaseRequests){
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
 if(step===0&&manualPurchaseResults.length){
  candidates.length=0;
  for(let i=0;i<8;i++)pn[i]=makePrice(prices[i],growthFactors[i]);
  gn=makePrice(gp,gr);
  for(let i=0;i<maxorb;i++)if(buyOrbit[i])insertCandidate({k:i,rank:i,value:prices[i],log:pn[i].log,node:pn[i]});
  if(buyUpgrade)for(let i=0;i<10;i++)if(!U[i])insertCandidate({k:9+i,rank:8+i,value:uc[i],log:upgradeLogs[i]});
  if(buyWell)insertCandidate({k:8,rank:18,value:gp,log:gn.log,node:gn});
 }
 if(anyPurchase)buyAll();
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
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
 return {clock,external,multiplier,allOrbitProduction:f.allOrbitProduction??1,speed,core,spark,total:W.mul(f.gameRate??0,clock),rates:(f.orbitRates||[]).map(x=>W.mul(x,clock)),sourceFactors:expand(f.sourceFactors),speedFactors:expand(f.speedFactors),timeFactors:active?expand(f.timeFactors):[],internalSpeed,postSparkSpeed:f.sourceSparkSpeed??1,realRate:f.rate??0};
}
function affordableOrbit(f,i){
 const first=f.prices[i];if(i<0||i>=f.maxorb||W.cmp(first,0)<=0||W.cmp(first,f.energy)>0)return {count:0,cost:first,next:first};
 if(W.high(f.energy)||W.high(first)||W.log(f.energy)-W.log(first)>4000*Math.log10(Rules.priceGrowth(i,f.pricePower??1))){
  const b=W.geometricPurchase(f.energy,[{value:first,node:{factor:Rules.priceGrowth(i,f.pricePower??1)},ratioLog:Rules.priceGrowthLog(i,f.pricePower??1),paid:true}]);
  return b?{count:b.counts[0],cost:b.counts[0]?b.cost:first,next:b.next[0],energy:b.energy}:{count:0,cost:first,next:first};
 }
 let count=0,cost=0,next=first;
 while(count<4000&&W.cmp(next,W.sub(f.energy,cost))<=0){cost=W.add(cost,next);count++;next=W.mul(next,growth[i]**(f.pricePower??1))}
 return {count,cost:count?cost:first,next};
}
function affordableWell(f){
 const first=f.gravityPrice,ratio=f.nodes.includes(27)?7:10,paid=!f.nodes.includes(14);
 if(f.challenge===0||W.cmp(first,0)<=0||W.cmp(f.energy,first)<0)return {count:0,cost:first,next:first,energy:f.energy};
 if(W.high(f.energy)||W.high(first)||W.log(f.energy)-W.log(first)>4000*Math.log10(ratio)){
  const b=W.geometricPurchase(f.energy,[{value:first,node:{factor:ratio},paid}]);
  if(b)return {count:b.counts[0],cost:paid?b.cost:W.div(b.next[0],ratio),next:b.next[0],energy:b.energy};
 }
 const g=Math.log10(ratio),h=W.log(f.energy)-W.log(first);
 const raw=paid?Math.log1p((ratio-1)*10**Math.min(300,h))/Math.log(ratio):1+h/g;
 let count=Math.max(1,Math.floor(paid&&h>300?(h+Math.log10(ratio-1))/g:raw));
 if(!Number.isSafeInteger(count))return {count:0,cost:first,next:first,energy:f.energy};
 const total=k=>k<=0?0:paid?W.mul(first,W.div(W.sub(W.pow(ratio,k),1),ratio-1)):W.mul(first,W.pow(ratio,k-1));
 // Correct integer boundary with the actual wide arithmetic.
 for(let k=0;k<3&&count>0&&W.cmp(total(count),f.energy)>0;k++)count--;
 for(let k=0;k<3&&W.cmp(total(count+1),f.energy)<=0;k++)count++;
 const cost=count?total(count):first,next=W.mul(first,W.pow(ratio,count));
 return {count,cost,next,energy:paid&&count?W.sub(f.energy,cost):f.energy};
}
function bestCollapseTime(f){const age=Math.max(0,f.roundGameTime||0);return f.bestCollapseGameTime==null?age:Math.min(f.bestCollapseGameTime,age)}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){const reward=W.mul(touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3)),q.lowerEffectContext?.clickMultiplier??1,OP.achievementFactor(q.orbitProductionContext?.achievementEffects,'click'));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);q.totalPeak=W.max(q.totalPeak??0,q.peak);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=q.challenge===3?0:Math.min(cap,(q.overdriveCharge||0)+touchCharge(q.nodes.includes(3)));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=buy.energy??W.sub(q.energy,buy.cost);q.orbits[i]=typeof buy.count==='string'&&Number.isSafeInteger(q.orbits[i])?W.intAdd(q.orbits[i],buy.count):W.add(q.orbits[i],buy.count);q.purchases[i]=W.intAdd(q.purchases[i],buy.count);q.prices[i]=buy.next}
 else if(kind==='allOrbits'){
  const freeWell=q.nodes.includes(14),gr=q.nodes.includes(27)?7:10;
  const list=Array.from({length:q.maxorb},(_,i)=>({i,rank:i,value:q.prices[i],level:q.purchases[i],node:{factor:Rules.priceGrowth(i,q.pricePower??1)},paid:true}));
  if(q.challenge!==0)list.push({i:8,rank:18,value:q.gravityPrice,level:q.gravity,node:{factor:gr},paid:!freeWell});
  let count=0;
  function apply(x,k,next){if(W.cmp(k,0)<=0)return;count++;x.level=W.intAdd(x.level,k);x.value=next;
   if(x.i===8){q.gravity=x.level;q.gravityPrice=next}
   else{q.purchases[x.i]=x.level;q.orbits[x.i]=typeof k==='string'&&Number.isSafeInteger(q.orbits[x.i])?W.intAdd(q.orbits[x.i],k):W.add(q.orbits[x.i],k);q.prices[x.i]=next}
  }
  function one(x){if(W.cmp(x.value,q.energy)>0)return false;if(x.paid)q.energy=W.sub(q.energy,x.value);apply(x,1,W.mul(x.value,x.node.factor));return true}
  for(const x of list.filter(x=>PM.first(x.level)).sort((a,b)=>W.cmp(a.value,b.value)||a.rank-b.rank))if(!one(x))break;
  if(W.high(q.energy)||list.reduce((v,x)=>v+Math.max(0,(W.log(q.energy)-W.log(x.value))/Math.log10(x.node.factor)),0)>20000){
   const b=highPurchase(q.energy,list.map(x=>({...x,ratioLog:x.i===8?new W.Dec(gr).log(10):Rules.priceGrowthLog(x.i,q.pricePower??1)})));
   if(b){q.energy=b.energy;for(let i=0;i<list.length;i++)apply(list[i],b.counts[i],b.next[i])}
  }else for(let j=0;j<20000;j++){let best=null;for(const x of list)if(!best||W.cmp(x.value,best.value)<0)best=x;if(!best||!one(best))break}
  if(!count)return null;
 }
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='wellMax'){const buy=affordableWell(q);if(!buy.count)return null;q.energy=buy.energy;q.gravity=W.intAdd(q.gravity,buy.count);q.gravityPrice=buy.next}
 else if(kind==='well'){if(W.cmp(q.energy,q.gravityPrice)<0)return null;if(!q.nodes.includes(14))q.energy=W.sub(q.energy,q.gravityPrice);q.gravity=W.intAdd(q.gravity,1);q.gravityPrice=W.mul(q.gravityPrice,q.nodes.includes(27)?7:10)}
 else if(kind==='conjunction'){if(q.challenge===3||q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(q.challenge!=null||W.cmp(q.reward,0)<=0)return null;return simulate({...q.lowerEffectContext,nodes:q.nodes,previous:q.nodes,achievementEffects:q.orbitProductionContext?.achievementEffects,allOrbitMultiplier:q.orbitProductionContext?.lateMultiplier??1,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),totalEarnedDust:W.add(q.totalEarnedDust??q.earned,q.reward),totalPeak:W.max(q.totalPeak??0,q.peak),rounds:W.intAdd(q.rounds,1),bestCollapseGameTime:bestCollapseTime(q),retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],baseTimeFlow:q.externalFlow??1,timeFlow:(q.externalFlow??1)*(q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1),extraTimeFactors:(q.timeFactors||[]).filter(([k])=>!["timeStar","timeElement","timeAnomaly"].includes(k)),autoTouchRate:q.autoTouchRate,overdriveBonus:q.overdriveBonus,overdriveDecay:q.overdriveDecay,resetFrom:q,seconds:0}).points[0]}
 else return null;
 q.prePurchaseEnergy=q.energy;
 if(kind==='star'&&q.orbitProductionContext)q.allOrbitProduction=OP.fromFrame(q).value;
 return q;
}
globalThis.OrbitalModel={purchasePrefix,highPurchase,rules:Rules,productionDisplay,touchReward,nextStar,simulate,simulateFactory,manualAction,bestCollapseTime,affordableOrbit,affordableWell,recommendationTarget,isRecommended,automationUnlocked,automationEnabled,base,growth,period,upgradeCosts:uc,dt};
 OGProgression.registerForecast('orbital',simulateFactory);
};
globalThis.OGInstallOrbital();
