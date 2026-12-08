/* Fixed 0.05 BASE universe-second settlement; production time multipliers scale work per tick, not tick frequency. */
globalThis.OGInstallOrbital=function(){
if(!globalThis.OGProgression&&typeof require==='function')require('./progression.js');
if(!globalThis.OG_ORBITAL_DATA&&typeof require==='function')require('./orbital-data.js');
const {base,growth,period,upgradeCosts:uc}=OG_ORBITAL_DATA,dt=OGProgression.TICK_SECONDS;
// Video-calibrated hypothesis, not the game's disclosed implementation.
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
const priceTransitions=new Map(), purchaseBlocks=new Map();let priceId=0;const purchaseResults=new Map();
function priceNode(value,factor){let cache=priceTransitions.get(factor);if(!cache){if(priceTransitions.size>=32)priceTransitions.clear();priceTransitions.set(factor,cache=new Map())}let node=cache.get(value);if(!node){node={id:++priceId,value,log:W.log(value),next:null,factor};if(cache.size>=12000)cache.clear();cache.set(value,node)}return node}
function advancePrice(node){return node.next||(node.next=priceNode(W.mul(node.value,node.factor),node.factor))}
// Monotone geometric prefix, restricted to the new late-game profile.
// Reserve the cutoff price in addition to all paid debits, so every earlier
// paid or free item is affordable. The scalar tail resolves ties and boundaries.
function purchasePrefix(wallet,streams,limit){
 const B=W.log(wallet),ln=Math.LN10;
 if(!Number.isFinite(B)||!streams.length||limit<2)return null;
 const first=streams.map(q=>q.log),r=streams.map(q=>Math.log10(q.node.factor));
 let lo=Math.min(...first)-1,hi=Math.min(B,...first.map((v,i)=>v+limit*r[i])),best=null;
 const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
 for(let j=0;j<52;j++){
  const x=lo+(hi-lo)*.5,counts=first.map((v,i)=>Math.max(0,Math.floor((x-v)/r[i])+1)),n=counts.reduce((a,b)=>a+b,0);
  let cost=-Infinity;
  if(n<=limit)for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+Math.log10(-Math.expm1(-k*g*ln)/-Math.expm1(-g*ln)))}
  if(n<=limit&&plus(cost,x)<=B-1e-9){lo=x;best={counts,n,cost}}else hi=x;
 }
 return best?.n>=32?best:null;
}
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
 function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,totalEarnedDust=null,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53,baseTimeFlow=timeFlow,untilRecommendation=false,achievementMultiplier=1,energyMultiplier=1,energyFactors=null,extraTimeFactors=[],extraSpeedFactors=[],dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,stopCondition=null,stopConditionFrame=false,sampleEveryTick=false,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,resetFrom=null,initialEnergy=null,supernovaRecord=null,milestoneRecord=supernovaRecord,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1,energyHardCap=null,productionExponent=1,allOrbitMultiplier=1,orbitFactors=null,orbitSpeeds=null,clickMultiplier=1,lateBatch=false,unboundedLateBuy=false}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),owned=Array.from({length:37},(_,i)=>+m.has(i)),has=i=>owned[i],full=(a,b)=>{for(let i=a;i<=b;i++)if(!owned[i])return false;return true};
 const constellation1=full(1,7),constellation2=full(15,21),constellation3=full(22,28),constellation4=full(29,36);
 const sourceExternal=energyFactors?energyFactors.filter(([k])=>k!=='core'):[['external',energyMultiplier]],sourceCore=energyFactors?energyFactors.filter(([k])=>k==='core'):[];
 const higherSpeed=extraSpeedFactors.reduce((v,[,x])=>v*x,1);
 const completed=new Set(challengeRewards), pricePower=priceExponent*(challenge===2?2:1)*(completed.has(2)?.95:1);
const externalFlow=Math.max(.01,Math.min(100,Number(baseTimeFlow)||2.53)),elementTime=Math.max(.01,Number(timeFlow)||2.53)/externalFlow,timeFactors=[['timeStar',has(28)?1.25:1],['timeElement',elementTime],['timeAnomaly',completed.has(5)?1.2:1],...extraTimeFactors],displayFlow=timeFactors.reduce((v,[,x])=>v*x,1),flow=externalFlow*displayFlow,clock=has(28)?1.25:1,baseTick=OGProgression.TICK_SECONDS,dt=baseTick*displayFlow,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*externalFlow/baseTick+1e-10);
let E=initialEnergy??10,H=E,S=W.floor(W.max(0,dust)),earnedTotal=W.floor(W.max(earned,S)),lifetimeDust=W.max(totalEarnedDust??earnedTotal,earnedTotal),lifetimePeak=W.max(totalPeak,H),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce((a,b)=>a+b,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0),orbitPhase=Array(8).fill(0);let sourceSpark=0,sourceBoost=0,sourceBase=0,sourceSpeed=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=touchReward(1,!!U[3],!!has(3));
const allprod=achievementMultiplier*(has(0)?1.5:1)*(has(21)?1+m.size/25:1)*(constellation2?1.5:1),speed=(has(22)?1.25:1)*(constellation3?1.5:1),dm=(has(29)?2:1)*(has(30)?Math.min(5,1+rounds/10):1)*(has(32)?3:1)*(constellation4?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(constellation1?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
// III explicitly tracks dust earned in this nova cycle; inherited nodes are not income.
const spent=0; // Recommendation is based on earned dust, not inherited star cost.
let ct=charge*(U[5]?.75:1),sampleEvery=sampleEveryTick?1:Math.max(1,Math.floor(.1*externalFlow/baseTick)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
let prePurchaseEnergy=E;
let roundGameTime=0,roundProductionTime=0,passiveRemainder=0,overdriveCharge=resetFrom?.overdriveCharge||0,autoTouchPhase=resetFrom?.autoTouchPhase||0,autoTouchCount=resetFrom?.autoTouchCount||0;
if(resume){
 overdriveCharge=resume.overdriveCharge||0;autoTouchPhase=resume.autoTouchPhase||0;autoTouchCount=resume.autoTouchCount||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;prePurchaseEnergy=resume.prePurchaseEnergy??E;H=resume.peak;S=W.floor(resume.dust);earnedTotal=W.floor(resume.earned);lifetimeDust=W.max(resume.totalEarnedDust??totalEarnedDust??earnedTotal,earnedTotal);lifetimePeak=W.max(W.max(resume.totalPeak??0,totalPeak),H);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce((a,b)=>a+b,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);orbitPhase.splice(0,8,...(resume.orbitPhase??resume.orbitTurns.map(v=>v%1)));
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;roundProductionTime=resume.roundProductionTime??roundGameTime*displayFlow;bestCollapseGameTime=resume.bestCollapseGameTime??bestCollapseGameTime;sourceSpark=resume.sourceSpark;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceSpeed=resume.sourceSpeed;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
}
const enabled=(kind,i)=>automationEnabled(automation,kind,milestoneRecord,m,i);
 const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 if(challenge===3){overdriveCharge=0;active=0}else overdriveCharge=Math.min(maxOverdrive(),Math.max(0,overdriveCharge));
 const frame=()=>({time:elapsed,autoTouchPhase,autoTouchCount,overdriveBonus,overdriveDecay,overdriveCharge,overdrive:1+Math.min(maxOverdrive(),overdriveCharge),overdriveMax:1+maxOverdrive(),challenge,roundGameTime,roundProductionTime,bestCollapseGameTime,energy:E,prePurchaseEnergy,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L,charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:conjunctionMultiplier*(completed.has(3)?2:1)*(3+2*has(1))*(has(6)?2:1)*(constellation1?1.5:1),conjunctionSpeed:1.25+.25*has(5),flow,externalFlow,displayFlow,timeFactors,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),orbitPhase:orbitPhase.slice(),sourceSpark,sourceBoost,sourceBase,sourceSpeed,sourceFactors,speedFactors,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0,growthFactors=growth.map(g=>g**pricePower);
// Price transitions persist for this production round.
const pn=prices.map((v,i)=>priceNode(v,growthFactors[i])),upgradeLogs=uc.map(Math.log10),freeWell=!!has(14);
let gn=priceNode(gp,gr);
// Keep a sorted stream of currently enabled prices. Stable rank reproduces
// the original scan order (orbits, upgrades, well), including equal prices.
const candidates=[];
const less=(a,b)=>typeof a.value==='number'&&typeof b.value==='number'?a.value<b.value||a.value===b.value&&a.rank<b.rank:a.log<b.log||a.log===b.log&&a.rank<b.rank;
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
  if(q.node){q.node=advancePrice(q.node);q.value=q.node.value;q.log=q.node.log;insertCandidate(q,list)}
 }
 block={list,counts,max,maxLog,count};
 if(purchaseBlocks.size>=4096)purchaseBlocks.clear();
 purchaseBlocks.set(key,block);return block;
}
function moveFirst(q){let i=1;while(i<candidates.length&&less(candidates[i],q)){candidates[i-1]=candidates[i];i++}candidates[i-1]=q}
function buyAll(){
 if(!candidates.length)return;
 const head=candidates[0],numeric=typeof E==="number"&&typeof head.value==="number";
 if((numeric?head.value>E:head.log>W.log(E))&&!(numeric&&head.value-E<=1e-12*Math.max(1,head.value)))return;
 // Only large purchase bursts justify building cache keys.
 const key=!lateBatch&&(typeof E==="number"?numeric&&E>=1e20&&E/head.value>=1e8:W.log(E)-head.log>=8)?typeof E+":"+String(E)+"|"+candidates.map(q=>q.rank+":"+(q.node?.id??0)).join(",")+"|"+freeWell:null;
 const counts=Array(8).fill(0);let walletLog=typeof E==='number'?null:W.log(E),normalizedWallet=false,dirtyWallet=false;
 const getLog=()=>walletLog??(walletLog=W.log(E));
 const debit=(v,vl)=>{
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
 const bulk=()=>{if(lateBatch&&candidates.length&&candidates.every(q=>q.k<=8)){
  const batch=purchasePrefix(E,candidates.map(q=>({...q,paid:q.k!==8||!freeWell})),unboundedLateBuy?Number.MAX_SAFE_INTEGER:2000-j);
  if(batch){
   if(batch.cost!==-Infinity)debit(W.from(batch.cost),batch.cost);
   const list=candidates.slice();candidates.length=0;
   for(let i=0;i<list.length;i++){
    const q=list[i],n=batch.counts[i];
    if(n){const value=W.from(q.log+n*Math.log10(q.node.factor));q.node=priceNode(value,q.node.factor);q.value=value;q.log=q.node.log;
     if(q.k<8){counts[q.k]+=n;pn[q.k]=q.node;prices[q.k]=value}else{L+=n;gn=q.node;gp=value}
    }
    insertCandidate(q);
   }
   if(!unboundedLateBuy)j+=batch.n;
  }
 }};
 bulk();
 for(;j<2000;j++){
  const q=candidates[0];if(!q)break;const {k,value:v,log:vl}=q;
  if((typeof v==='number'&&typeof E==='number'?v>E:vl>getLog())&&!(typeof v==='number'&&typeof E==='number'&&v-E<=1e-12*Math.max(1,v)))break;
  if(k<8){debit(v,vl);counts[k]++;pn[k]=advancePrice(pn[k]);prices[k]=pn[k].value;q.value=prices[k];q.log=pn[k].log;q.node=pn[k];moveFirst(q)}
  else if(k===8){if(!freeWell)debit(v,vl);L++;gn=advancePrice(gn);gp=gn.value;q.value=gp;q.log=gn.log;q.node=gn;moveFirst(q)}
  else{candidates.shift();debit(v,vl);U[k-9]=1;if(k===14)ct*=.75;if(unboundedLateBuy)bulk()}
 }

 if(dirtyWallet)E=W.from(walletLog);
 if(key!==null&&j>=128){if(purchaseResults.size>=4096)purchaseResults.clear();purchaseResults.set(key,{energy:E,counts:counts.slice(),wells:L-oldL,upgrades:U.flatMap((v,i)=>v&&!oldU[i]?[i]:[]),list:candidates.map(q=>({...q})),j})}
 }
 for(let k=0;k<8;k++){
  const c=counts[k];if(!c)continue;n[k]+=c;buys+=c;
  if(Number.isSafeInteger(N[k])&&N[k]<=Number.MAX_SAFE_INTEGER-c)N[k]+=c;
  else for(let i=0;i<c;i++){const next=W.add(N[k],1);if(next===N[k])break;N[k]=next}
 }

}
const anyPurchase=buyWell||buyUpgrade||buyOrbit.some(Boolean);
 const turnSpeed=Array(8).fill(0),completedTurns=Array(8).fill(0);
const points=[frame()];
// Automatic purchases are settled at the end of each production tick, including the first tick after a reset or resume.
for(let step=0;step<steps;step++){

 // Copper schedules discrete touches per game second, independent of rendering.
 // Keep the fractional phase when resuming the same round.
 autoTouchPhase+=Math.max(0,autoTouchRate)*dt;
 const touches=Math.floor(autoTouchPhase+1e-10);
 autoTouchPhase=Math.max(0,autoTouchPhase-touches);autoTouchCount+=touches;
 overdriveCharge=challenge===3?0:Math.min(maxOverdrive(),Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*dt)+touches*touchCharge(!!has(3)));
  if(challenge!==3&&active<=1e-9){ct=Math.max(0,ct-dt);if(ct<=1e-9)ct=0;if(ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1)}}
 const A=active>1e-9,G=(1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L)*(U[2]?1.2:1)*speed*orbitSpeedMultiplier*allprod*(A?1.25+.25*has(5):1)*(1+Math.min(maxOverdrive(),overdriveCharge))*higherSpeed,tier=1+(1+.1*U[4]+.1*has(18)+tierBonus+(completed.has(6)?.1:0))*(challenge===6?.5:1);
 for(let i=0;i<maxorb;i++){turnSpeed[i]=(G/allprod)/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1)*(orbitSpeeds?.[i]??1);completedTurns[i]=0;}
 for(let i=0;i<maxorb;i++){if(W.cmp(N[i],0)<=0)continue;const advance=dt*turnSpeed[i],total=orbitPhase[i]+advance;const cycles=Math.floor(total+1e-10);completedTurns[i]=cycles;orbitPhase[i]=Math.max(0,total-cycles);orbitTurns[i]+=advance;}
 const earnedFactor=(1+W.log(W.add(1,earnedTotal)))**(2*has(19)),dustFactor=W.pow(W.add(1,S),.5+.1*has(20)+dustExponentBonus),tier0=W.pow(tier,Math.floor(n[0]/10));
 let em=W.mul(U[0]?2:1,U[1]?1+.02*buys:1,has(15)?5:1,earnedFactor,dustFactor,has(25)?1+L/10:1);
 em=W.mul(em,energyMultiplier,completed.has(7)?1.2**nodes.length:1);
 if(A)em=W.mul(em,completed.has(3)?2:1,conjunctionMultiplier,3+2*has(1),has(6)?2:1,constellation1?1.5:1);
 const w=has(16)?Math.min(10,1+roundProductionTime/(60*clock)):1,logmul=U[8]?1+Math.max(0,W.log(W.max(E,1))):1;
 const orbitExponent=challenge===4?.75:1,exponent=orbitExponent*productionExponent, outputBonus=i=>completed.has(1)&&i<4?2:1;
 sourceSpark=N[0];sourceBoost=W.pow(W.mul(tier0,G,em,w,logmul,outputBonus(0)),exponent);
 if(completed.has(4)){let totalMultiplier=W.mul(tier0,allprod,em,w,logmul,outputBonus(0));if(allOrbitMultiplier!==1||orbitFactors)totalMultiplier=W.mul(totalMultiplier,allOrbitMultiplier,orbitFactors?.[0]??1);sourceBoost=W.pow(W.mul(W.pow(totalMultiplier,1.05),G/allprod),exponent)}sourceBase=1;sourceSpeed=G/allprod;if(!completed.has(4)&&(allOrbitMultiplier!==1||orbitFactors))sourceBoost=W.mul(sourceBoost,W.pow(W.mul(allOrbitMultiplier,orbitFactors?.[0]??1),exponent));if(orbitSpeeds)sourceBoost=W.mul(sourceBoost,orbitSpeeds[0]??1);
 sourceFactors=[['tier',tier0],['star',W.mul(has(0)?1.5:1,has(21)?1+m.size/25:1,has(15)?5:1,earnedFactor,has(25)?1+L/10:1,w)],['constellation',constellation2?1.5:1],['upgrade',W.mul(U[0]?2:1,U[1]?1+.02*buys:1,logmul)],...sourceExternal,['achievement',achievementMultiplier],['anomaly',W.mul(completed.has(7)?1.2**nodes.length:1,outputBonus(0))],['dust',dustFactor],...sourceCore,['conjunction',A?W.mul(completed.has(3)?2:1,conjunctionMultiplier,3+2*has(1),has(6)?2:1,constellation1?1.5:1):1]];
  speedFactors=[['well',1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L],['upgrade',U[2]?1.2:1],['star',has(22)?1.25:1],['constellation',constellation3?1.5:1],['element',orbitSpeedMultiplier],['conjunction',A?1.25+.25*has(5):1],['overdrive',1+Math.min(maxOverdrive(),overdriveCharge)],...extraSpeedFactors];
  if(completed.has(4))sourceFactors.push(['heat',1.05]);if(exponent!==1)sourceFactors.push(['challengePower',exponent]);
  const orbitProduction=W.mul(N[0],sourceBoost);orbitRates[0]=orbitProduction;
 // Video 00-19-29: 0.5% of passive game-second production, minimum one; click upgrade x3. Star x10 is explicit. Manual overdrive is modeled separately.
 autoTouchEnergy=touchReward(orbitProduction,!!U[3],!!has(3));if(clickMultiplier!==1)autoTouchEnergy=W.mul(autoTouchEnergy,clickMultiplier);
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 rate=W.add(orbitProduction,sourceBase);E=W.add(E,W.add(dt,W.mul(autoTouchEnergy,touches)));if(completedTurns[0]>0)E=W.add(E,W.mul(orbitProduction,completedTurns[0]/turnSpeed[0]));
 for(let i=1;i<maxorb;i++){orbitRates[i]=W.mul(N[i],1/period[i],W.pow(W.mul(G,W.pow(tier,Math.floor(n[i]/10)),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonus(i)),orbitExponent));if(allOrbitMultiplier!==1||orbitFactors)orbitRates[i]=W.mul(orbitRates[i],W.pow(W.mul(allOrbitMultiplier,orbitFactors?.[i]??1),orbitExponent));if(orbitSpeeds)orbitRates[i]=W.mul(orbitRates[i],orbitSpeeds[i]??1);if(completedTurns[i]>0)N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],completedTurns[i]/turnSpeed[i]));}
 if(challenge===5)E=W.mul(E,.9**dt);
 if(energyHardCap!==null&&W.cmp(E,energyHardCap)>0)E=energyHardCap;
 if(A)active-=dt;H=W.max(H,E);lifetimePeak=W.max(lifetimePeak,H);D=W.cmp(H,1e12)>=0?W.floor(W.mul(dustMultiplier,dm,U[9]?2:1,W.pow(W.mul(H,1e-12),.12))):0;
 if(challenge===null&&(passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0){const raw=W.add(passiveRemainder,W.mul(D,((passive?passiveFraction:0)+milestonePassiveFraction)*dt));const gain=W.floor(raw);passiveRemainder=W.sub(raw,gain);S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain);lifetimeDust=W.add(lifetimeDust,gain)}
 elapsed=(step+1)*baseTick/externalFlow;roundGameTime+=baseTick;roundProductionTime+=dt;
 prePurchaseEnergy=E; // snapshot this tick before automatic debits
 if(anyPurchase)buyAll();
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=isRecommended(D,threshold,roundGameTime);
 const boundaryFrame=stopCondition&&stopConditionFrame?frame():null;
 const hit=stopCondition&&stopCondition(boundaryFrame||{time:elapsed,peak:H,totalPeak:lifetimePeak,energy:E,prePurchaseEnergy,reward:D,dust:S,earned:earnedTotal,recommended,recommendationTarget:threshold});
 if((step+1)%sampleEvery===0||step===steps-1||W.cmp(H,peakLimit)>0||recommended!==wasRecommended||(untilRecommendation&&recommended)||hit)points.push(boundaryFrame||frame());
 if(hit)break;
 if(untilRecommendation&&recommended)break;
 if(W.cmp(H,peakLimit)>0||!Number.isFinite(W.log(H))&&H!==0){stopped=true;break}
}
return {elapsed,energy:E,peak:H,totalPeak:lifetimePeak,rate:W.mul(rate,flow),dust:S,earned:earnedTotal,totalEarnedDust:lifetimeDust,passiveRemainder,passiveDustRate:challenge===null&&W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,orbits:N,purchases:n,upgrades:U,points,stopped};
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
   while(pick&&pick.cost<=state.dust){state=manualAction(state,'star',pick.i);points.push({...state,time:offset,event:'star',star:pick.i});pick=nextStar(state)}
   const collapse=options.automation?.initialFallback?(state.nodes.includes(11)||state.record>=40?options.automation.collapse:options.autoCollapse):options.automation?.linked?options.autoCollapse:options.autoCollapse||state.nodes.includes(11)&&options.automation?.collapse;
   if(collapse&&state.recommended&&state.reward>0){const gain=state.reward;state=manualAction(state,'collapse');collapseTimes.push({time:offset,gain});points.push({...state,time:offset,event:'collapse',gain});continue}
   res=simulate({...options,nodes:state.nodes,previous:state.previous,resume:state,rounds:state.rounds,seconds:Math.max(0,total-offset),untilRecommendation:collapse,stopCondition:f=>!!pick&&f.dust>=pick.cost});
   points.push(...res.points.map(f=>({...f,time:offset+f.time})));offset+=res.elapsed;state=res.points.at(-1);
   if(res.stopped||res.elapsed<=0||offset>=total-1e-9)break;
  }
  return {...res,points,elapsed:offset,collapseTimes};
 }

 if(!options.autoCollapse)return simulate(options);
 const total=Math.max(0,options.seconds??60),nodes=options.nodes.slice(),spent=nodes.reduce((s,i)=>s+OG_STAR_DATA.cost[i],0);
 let {previous=[],dust=0,earned=0,totalPeak=0,rounds=0,bestCollapseGameTime=null,retained=[],timeFlow=2.53}=options;
 earned=Math.max(earned,dust+spent);
 let offset=0,res,points=[],collapseTimes=[],resume=options.resume||null,resetFrom=options.resetFrom||null;
 while(true){
  res=simulate({...options,nodes,previous,dust,earned,totalPeak,rounds,bestCollapseGameTime,retained,timeFlow,resume,resetFrom,seconds:Math.max(0,total-offset),untilRecommendation:true});resume=null;
  for(const f of res.points)points.push({...f,time:offset+f.time,event:f.time===0&&collapseTimes.length?'collapse':'production',...(f.time===0&&collapseTimes.length?{gain:collapseTimes.at(-1).gain}:{} )});
  offset+=res.elapsed;
  if(res.stopped||!res.points.at(-1).recommended||res.elapsed<=0)break;
  const gain=res.reward;resetFrom=res.points.at(-1);collapseTimes.push({time:offset,gain});bestCollapseGameTime=bestCollapseTime(res.points.at(-1));
  dust=W.add(res.dust,gain);earned=W.add(res.earned,gain);totalPeak=res.totalPeak;rounds++;previous=nodes.slice();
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
 const active=Number(f.flow)>0,clock=active?Number(f.displayFlow??1):1,external=Number(f.externalFlow??1);
 const internalSpeed=Math.max(1e-12,Number(f.sourceSpeed)||1),multiplier=W.cmp(f.sourceBoost??0,0)>0?W.from(W.log(f.sourceBoost)-Math.log10(internalSpeed)):0;
 const speed=internalSpeed*clock,core=W.mul(f.sourceBase??0,clock),spark=W.mul(f.sourceSpark??0,multiplier,speed);
 return {clock,external,multiplier,speed,core,spark,total:W.mul(f.gameRate??0,clock),rates:(f.orbitRates||[]).map(x=>W.mul(x,clock)),timeFactors:active?f.timeFactors||[]:[],realRate:f.rate??0};
}
function affordableOrbit(f,i){
 const first=f.prices[i];if(i<0||i>=f.maxorb||W.cmp(first,0)<=0)return {count:0,cost:first};
 let count=0,cost=0,next=first;
 while(count<4000&&W.cmp(next,W.sub(f.energy,cost))<=0){cost=W.add(cost,next);count++;next=W.mul(next,growth[i]**(f.pricePower??1))}
 return {count,cost:count?cost:first,next};
}
function bestCollapseTime(f){const age=Math.max(0,f.roundGameTime||0);return f.bestCollapseGameTime==null?age:Math.min(f.bestCollapseGameTime,age)}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){const reward=touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);q.totalPeak=W.max(q.totalPeak??0,q.peak);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=q.challenge===3?0:Math.min(cap,(q.overdriveCharge||0)+touchCharge(q.nodes.includes(3)));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=W.sub(q.energy,buy.cost);q.orbits[i]=W.add(q.orbits[i],buy.count);q.purchases[i]+=buy.count;q.prices[i]=buy.next}
 else if(kind==='allOrbits'){let count=0;for(let j=0;j<20000;j++){let k=-1,v=Infinity;for(let i=0;i<q.maxorb;i++)if(W.cmp(q.prices[i],v)<0){v=q.prices[i];k=i}if(k<0||W.cmp(v,q.energy)>0)break;q.energy=W.sub(q.energy,v);q.orbits[k]=W.add(q.orbits[k],1);q.purchases[k]++;q.prices[k]=W.mul(q.prices[k],growth[k]**(q.pricePower??1));count++}if(!count)return null}
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='well'){if(W.cmp(q.energy,q.gravityPrice)<0)return null;if(!q.nodes.includes(14))q.energy=W.sub(q.energy,q.gravityPrice);q.gravity++;q.gravityPrice=W.mul(q.gravityPrice,q.nodes.includes(27)?7:10)}
 else if(kind==='conjunction'){if(q.challenge===3||q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(q.challenge!=null||W.cmp(q.reward,0)<=0)return null;return simulate({nodes:q.nodes,previous:q.nodes,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),totalEarnedDust:W.add(q.totalEarnedDust??q.earned,q.reward),totalPeak:W.max(q.totalPeak??0,q.peak),rounds:q.rounds+1,bestCollapseGameTime:bestCollapseTime(q),retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],baseTimeFlow:q.externalFlow??1,timeFlow:(q.externalFlow??1)*(q.timeFactors?.find(([k])=>k==="timeElement")?.[1]??1),extraTimeFactors:(q.timeFactors||[]).filter(([k])=>!["timeStar","timeElement","timeAnomaly"].includes(k)),autoTouchRate:q.autoTouchRate,overdriveBonus:q.overdriveBonus,overdriveDecay:q.overdriveDecay,resetFrom:q,seconds:0}).points[0]}
 else return null;
 q.prePurchaseEnergy=q.energy;
 return q;
}
globalThis.OrbitalModel={purchasePrefix,productionDisplay,touchReward,nextStar,simulate,simulateFactory,manualAction,bestCollapseTime,affordableOrbit,recommendationTarget,isRecommended,automationUnlocked,automationEnabled,base,growth,period,upgradeCosts:uc,dt};
 OGProgression.registerForecast('orbital',simulateFactory);
};
globalThis.OGInstallOrbital();
