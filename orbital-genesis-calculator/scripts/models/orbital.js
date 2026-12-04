/* Fixed 0.1 game-second Euler reference; ported from round_kernel.py. */
globalThis.OGInstallOrbital=function(){
const base=[10,1e2,1e4,1e6,1e8,1e10,1e13,1e17],growth=[1.5,2.3,3.6,6,9,13,20,30],period=[1,2,3.5,5.5,8,11,15,20],uc=[100,3e3,1e5,1e6,1e7,1e8,1e9,1e10,1e11,5e11],dt=.1;
// Video-calibrated hypothesis, not the game's disclosed implementation.
const wideLogs=new Map();function wideLog(x){if(typeof x!=='string')return Math.log10(x);const cached=wideLogs.get(x);if(cached!==undefined)return cached;const i=x.indexOf('e'),v=Number(x.slice(i+1))+Math.log10(Number(x.slice(0,i)));if(wideLogs.size>=65536)wideLogs.clear();wideLogs.set(x,v);return v}
const W=globalThis.OGWide={
 log:wideLog,
 from:e=>e===-Infinity?0:e<300?10**e:(10**(e-Math.floor(e))).toPrecision(15)+'e'+Math.floor(e),
 cmp:(a,b)=>a===b?0:typeof a==='number'&&typeof b==='number'?Math.sign(a-b):Math.sign(W.log(a)-W.log(b)),
 add:(a,b)=>{if(a===0)return b;if(b===0)return a;if(typeof a==='number'&&typeof b==='number'&&a+b<1e300)return a+b;const x=W.log(a),y=W.log(b);return W.from(Math.max(x,y)+Math.log10(1+10**(-Math.abs(x-y))))},
 sub:(a,b)=>{if(typeof a==='number'&&typeof b==='number')return a>b?a-b:0;if(a===b)return 0;const x=W.log(a),y=W.log(b);return x<=y?0:W.from(x+Math.log10(1-10**(y-x)))},
 mul:(...a)=>a.reduce((x,y)=>x===0||y===0?0:typeof x==='number'&&typeof y==='number'&&x*y<1e300?x*y:W.from(W.log(x)+W.log(y)),1),
 pow:(a,b)=>b===0?1:typeof a==='number'&&a**b<1e300?a**b:W.from(W.log(a)*b),
 floor:a=>typeof a==='number'?Math.floor(a):a,
 max:(a,b)=>W.cmp(a,b)>=0?a:b
};
const priceTransitions=new Map();
function priceNode(value,factor){let cache=priceTransitions.get(factor);if(!cache){if(priceTransitions.size>=32)priceTransitions.clear();priceTransitions.set(factor,cache=new Map())}let node=cache.get(value);if(!node){node={value,log:W.log(value),next:null,factor};if(cache.size>=12000)cache.clear();cache.set(value,node)}return node}
function advancePrice(node){return node.next||(node.next=priceNode(W.mul(node.value,node.factor),node.factor))}
const recommendationTarget=(earned,dust,spent)=>typeof earned==="number"&&typeof dust==="number"?Math.max(1,Math.ceil(.5*Math.max(0,earned,dust+spent))):W.max(1,W.mul(.5,W.max(earned,W.add(dust,spent))));
function touchReward(production,upgrade=false,doubleStar=false){return W.mul(W.max(1,W.mul(production,.005)),upgrade?3:1,doubleStar?10:1)}
function simulate({nodes=[],previous=[],seconds=60,dust=0,earned=0,rounds=0,retained=[],timeFlow=2.53,untilRecommendation=false,energyMultiplier=1,dustMultiplier=1,orbitSpeedMultiplier=1,conjunctionMultiplier=1,conjunctionChargeMultiplier=1,conjunctionDurationBonus=0,tierBonus=0,wellBonus=0,peakLimit=1e130,stopCondition=null,passiveFraction=.01,priceExponent=1,dustExponentBonus=0,challenge=null,challengeRewards=[],automation=null,resume=null,initialEnergy=null,supernovaRecord=null,milestonePassiveFraction=0,autoTouchRate=0,overdriveBonus=0,overdriveDecay=1}={}){
const m=new Set(challenge===7?[]:nodes),p=new Set(challenge===7?[]:previous),has=i=>+m.has(i),full=(a,b)=>{for(let i=a;i<=b;i++)if(!m.has(i))return false;return true};
const completed=new Set(challengeRewards), pricePower=priceExponent*(challenge===2?2:1)*(completed.has(2)?.95:1);
const flow=Math.max(.01,Math.min(100,Number(timeFlow)||2.53))*(has(28)?1.25:1)*(completed.has(5)?1.2:1),clock=has(28)?1.25:1,steps=Math.floor(Math.max(0,Math.min(1e7,seconds))*flow/dt+1e-10);
let E=initialEnergy??(p.has(34)?1e9:p.has(33)?1e6:p.has(31)?1e3:10),H=E,S=W.floor(W.max(0,dust)),earnedTotal=W.floor(W.max(earned,S)),L=0,gp=1000,gr=has(27)?7:10,active=0,D=0,rate=0,elapsed=0,stopped=false;
const N=Array(8).fill(0),n=Array(8).fill(0),prices=base.slice(),U=Array.from({length:10},(_,i)=>+retained.includes(i));
if(p.has(12))for(let i=0;i<4;i++){N[i]=n[i]=10;prices[i]*=growth[i]**(10*pricePower)}
let buys=n.reduce((a,b)=>a+b,0);const orbitRates=Array(8).fill(0),orbitTurns=Array(8).fill(0);let sourceSpark=0,sourceBoost=0,sourceBase=0,sourceSpeed=1,sourceFactors=[],speedFactors=[],autoTouchEnergy=touchReward(1,!!U[3],!!has(3));
const allprod=(has(0)?1.5:1)*(has(21)?1+m.size/25:1)*(full(15,21)?1.5:1),speed=(has(22)?1.25:1)*(full(22,28)?1.5:1),dm=(has(29)?2:1)*(has(30)?Math.min(5,1+rounds/10):1)*(has(32)?3:1)*(full(29,36)?2:1)*(has(36)&&supernovaRecord!==null?Math.max(1,supernovaRecord-39):1),passive=full(8,14),charge=45*conjunctionChargeMultiplier*(has(2)?.8:1)*(full(1,7)?.7:1),maxorb=challenge===1?4:has(17)?8:has(0)?7:6;
// Sample on a fixed real-time cadence, independently of replay speed or length.
const spent=[...m].reduce((s,i)=>s+(OG_STAR_DATA.cost[i]||0),0);
let ct=charge*(U[5]?.75:1),sampleEvery=Math.max(1,Math.floor(.1*flow/dt)),recommended=false,threshold=recommendationTarget(earnedTotal,S,spent);
let roundGameTime=0,passiveRemainder=0,overdriveCharge=0;
if(resume){
 overdriveCharge=resume.overdriveCharge||0;autoTouchEnergy=resume.autoTouchEnergy??autoTouchEnergy;E=resume.energy;H=resume.peak;S=W.floor(resume.dust);earnedTotal=W.floor(resume.earned);passiveRemainder=resume.passiveRemainder||0;L=resume.gravity;gp=W.mul(1000,W.pow(gr,L));active=resume.active;D=resume.reward;rate=resume.gameRate;
 N.splice(0,8,...resume.orbits);n.splice(0,8,...resume.purchases);prices.splice(0,8,...(resume.pricePower!==undefined&&resume.pricePower!==pricePower?base.map((v,i)=>W.mul(v,W.pow(growth[i],n[i]*pricePower))):resume.prices));U.splice(0,10,...resume.upgrades);buys=n.reduce((a,b)=>a+b,0);
 orbitRates.splice(0,8,...resume.orbitRates);orbitTurns.splice(0,8,...resume.orbitTurns);
 ct=resume.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,resume.chargeTotal);roundGameTime=resume.roundGameTime||0;sourceSpark=resume.sourceSpark;sourceBoost=resume.sourceBoost;sourceBase=resume.sourceBase;sourceSpeed=resume.sourceSpeed;sourceFactors=resume.sourceFactors||[];speedFactors=resume.speedFactors||[];
 recommended=W.cmp(D,threshold)>=0;
}
const enabled=(kind,i)=>!automation||(automation.linked?(kind==="orbit"?((supernovaRecord>=40||has(i<4?8:9))?(automation.groups?.[i<4?0:1]??true)&&automation.orbits[i]:automation.factoryBuy):kind==="well"?((supernovaRecord>=40||has(10))?automation.well:automation.factoryBuy):kind==="upgrade"?((supernovaRecord>=40||has(11))?automation.upgrade:automation.factoryBuy):kind==="conjunction"?((supernovaRecord>=40||has(2))?automation.conjunction:automation.factoryConjunction):false):(kind==='orbit'?(automation.factoryBuy||(supernovaRecord>=40||has(i<4?8:9))&&(automation.groups?.[i<4?0:1]??true)&&automation.orbits[i]):kind==='well'?(automation.factoryBuy||(supernovaRecord>=40||has(10))&&automation.well):kind==='upgrade'?(automation.factoryBuy||(supernovaRecord>=40||has(11))&&automation.upgrade):kind==='conjunction'?(automation.factoryConjunction||(supernovaRecord>=40||has(2))&&automation.conjunction):false));
const maxOverdrive=()=>.1+.1*U[3]+.1*has(7)+overdriveBonus;
 const frame=()=>({time:elapsed,overdriveCharge,overdrive:1+Math.min(maxOverdrive(),overdriveCharge),overdriveMax:1+maxOverdrive(),challenge,roundGameTime,energy:E,peak:H,rate:W.mul(rate,flow),gameRate:rate,dust:S,earned:earnedTotal,passiveRemainder,passiveDustRate:W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,gravityPrice:gp,gravityFactor:1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L,charge:ct,active:Math.max(0,active),chargeTotal:charge*(U[5]?.75:1),duration:8+4*has(4)+conjunctionDurationBonus,conjunctionEnergy:conjunctionMultiplier*(completed.has(3)?2:1)*(3+2*has(1))*(has(6)?2:1)*(full(1,7)?1.5:1),conjunctionSpeed:1.25+.25*has(5),flow,pricePower,maxorb,orbits:N.slice(),orbitRates:orbitRates.slice(),orbitTurns:orbitTurns.slice(),sourceSpark,sourceBoost,sourceBase,sourceSpeed,sourceFactors,speedFactors,autoTouchRate,autoTouchEnergy,purchases:n.slice(),prices:prices.slice(),upgrades:U.slice(),nodes:[...m],previous:[...p],rounds,recommended,recommendationTarget:threshold});
const buyOrbit=Array.from({length:maxorb},(_,i)=>enabled("orbit",i)),buyUpgrade=enabled("upgrade"),buyWell=enabled("well")&&challenge!==0,growthFactors=growth.map(g=>g**pricePower);
function buyAll(){
 const pn=prices.map((v,i)=>priceNode(v,growthFactors[i])),saturated=Array(8).fill(false);let gn=priceNode(gp,gr),walletLog=W.log(E),normalizedWallet=false;
 const debit=(v,vl)=>{if(typeof E==="number"&&typeof v==="number"){E=E>v?E-v:0;walletLog=W.log(E);return}if(walletLog<=vl){E=0;walletLog=-Infinity;return}const next=walletLog+Math.log10(1-10**(vl-walletLog));if(next===walletLog&&normalizedWallet)return;E=W.from(next);walletLog=W.log(E);normalizedWallet=next===walletLog};
 for(let j=0;j<2000;j++){
  let v=Infinity,vl=Infinity,k=-1;
  for(let i=0;i<maxorb;i++)if(buyOrbit[i]&&(typeof prices[i]==="number"&&typeof v==="number"?prices[i]<v:pn[i].log<vl)){v=prices[i];vl=pn[i].log;k=i}
  if(buyUpgrade)for(let i=0;i<10;i++)if(!U[i]&&(typeof v==="number"?uc[i]<v:Math.log10(uc[i])<vl)){v=uc[i];vl=Math.log10(v);k=9+i}
  if(buyWell&&(typeof gp==="number"&&typeof v==="number"?gp<v:gn.log<vl)){v=gp;vl=gn.log;k=8}
  if(k<0||(typeof v==="number"&&typeof E==="number"?v>E:vl>walletLog)&&!(typeof v==="number"&&typeof E==="number"&&v-E<=1e-12*Math.max(1,v)))break;
  if(k<8){debit(v,vl);n[k]++;if(!saturated[k]){const next=W.add(N[k],1);saturated[k]=next===N[k];N[k]=next}pn[k]=advancePrice(pn[k]);prices[k]=pn[k].value;buys++}
  else if(k===8){if(!has(14))debit(v,vl);L++;gn=advancePrice(gn);gp=gn.value}
  else{debit(v,vl);U[k-9]=1;if(k===14)ct*=.75}
 }
}
const points=[frame()];
if(steps>0)buyAll();
for(let step=0;step<steps;step++){

 overdriveCharge=challenge===3?0:Math.max(0,overdriveCharge-.05*(has(7)?.5:1)*overdriveDecay*dt);
  if(challenge!==3&&active<=1e-9){ct=Math.max(0,ct-dt);if(ct<=1e-9)ct=0;if(ct<=1e-9&&enabled("conjunction")){active=8+4*has(4)+conjunctionDurationBonus;ct=charge*(U[5]?.75:1)}}
 const A=active>1e-9,G=(1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L)*(U[2]?1.2:1)*speed*orbitSpeedMultiplier*allprod*(A?1.25+.25*has(5):1)*(1+Math.min(maxOverdrive(),overdriveCharge)),tier=1+(1+.1*U[4]+.1*has(18)+tierBonus+(completed.has(6)?.1:0))*(challenge===6?.5:1);
 for(let i=0;i<maxorb;i++)if(W.cmp(N[i],0)>0)orbitTurns[i]+=dt*(G/allprod)/period[i]*(U[6]&&i>=4?1.5:1)*(has(24)&&i>=6?2:1);
 let em=W.mul(U[0]?2:1,U[1]?1+.02*buys:1,has(15)?5:1,(1+W.log(W.add(1,earnedTotal)))**(2*has(19)),W.pow(W.add(1,S),.5+.1*has(20)+dustExponentBonus),has(25)?1+L/10:1);
 em=W.mul(em,energyMultiplier,completed.has(7)?1.2**nodes.length:1);
 if(A)em=W.mul(em,completed.has(3)?2:1,conjunctionMultiplier,3+2*has(1),has(6)?2:1,full(1,7)?1.5:1);
 const w=has(16)?Math.min(10,1+roundGameTime/(60*clock)):1,logmul=U[8]?1+Math.max(0,W.log(W.max(E,1))):1;
 const exponent=challenge===4?.75:1, outputBonus=i=>completed.has(1)&&i<4?2:1;
 sourceSpark=N[0];sourceBoost=W.pow(W.mul(W.pow(tier,Math.floor(n[0]/10)),G,em,w,logmul,outputBonus(0)),exponent);
 if(completed.has(4)){const totalMultiplier=W.mul(W.pow(tier,Math.floor(n[0]/10)),allprod,em,w,logmul,outputBonus(0));sourceBoost=W.pow(W.mul(W.pow(totalMultiplier,1.05),G/allprod),exponent)}sourceBase=1;sourceSpeed=G/allprod;
 sourceFactors=[['tier',W.pow(tier,Math.floor(n[0]/10))],['star',allprod],['upgrade',W.mul(U[0]?2:1,U[1]?1+.02*buys:1,logmul)],['dust',W.pow(W.add(1,S),.5+.1*has(20)+dustExponentBonus)],['star',W.mul(has(15)?5:1,(1+W.log(W.add(1,earnedTotal)))**(2*has(19)),has(25)?1+L/10:1,w)],['external',energyMultiplier],['anomaly',W.mul(completed.has(7)?1.2**nodes.length:1,outputBonus(0))],['conjunction',A?W.mul(completed.has(3)?2:1,conjunctionMultiplier,3+2*has(1),has(6)?2:1,full(1,7)?1.5:1):1]];
  speedFactors=[['well',1+(.06+.01*U[7]+.02*has(23)+.03*has(26)+wellBonus+(completed.has(0)?.03:0))*L],['upgrade',U[2]?1.2:1],['star',speed],['element',orbitSpeedMultiplier],['conjunction',A?1.25+.25*has(5):1],['overdrive',1+Math.min(maxOverdrive(),overdriveCharge)]];
  if(completed.has(4))sourceFactors.push(['heat',1.05]);if(exponent!==1)sourceFactors.push(['challengePower',exponent]);
  const orbitProduction=W.mul(N[0],sourceBoost);orbitRates[0]=orbitProduction;
 // Video 00-19-29: 0.5% of passive game-second production, minimum one; click upgrade x3. Star x10 is explicit. Manual overdrive is modeled separately.
 autoTouchEnergy=challenge===3?0:touchReward(orbitProduction,!!U[3],!!has(3));
 // Early fixed core pulse and copper automatic touches are independent.
 sourceBase=W.add(1,W.mul(autoTouchEnergy,autoTouchRate));
 rate=W.add(orbitProduction,sourceBase);E=W.add(E,W.mul(rate,dt));
 for(let i=1;i<maxorb;i++){orbitRates[i]=W.mul(N[i],1/period[i],W.pow(W.mul(G,W.pow(tier,Math.floor(n[i]/10)),U[6]&&i>=4?1.5:1,has(24)&&i>=6?2:1,outputBonus(i)),exponent));N[i-1]=W.add(N[i-1],W.mul(orbitRates[i],dt));}
 if(challenge===5)E=W.mul(E,.9**dt);
 if(A)active-=dt;H=W.max(H,E);D=W.cmp(H,1e12)>=0?W.floor(W.mul(dustMultiplier,dm,U[9]?2:1,W.pow(W.mul(H,1e-12),.12))):0;
 if((passive||milestonePassiveFraction>0)&&W.cmp(H,1e12)>=0){const raw=W.add(passiveRemainder,W.mul(D,((passive?passiveFraction:0)+milestonePassiveFraction)*dt));const gain=W.floor(raw);passiveRemainder=W.sub(raw,gain);S=W.add(S,gain);earnedTotal=W.add(earnedTotal,gain)}
 elapsed=(step+1)*dt/flow;roundGameTime+=dt;
 buyAll();
 const wasRecommended=recommended;
 threshold=recommendationTarget(earnedTotal,S,spent);recommended=W.cmp(D,threshold)>=0;
 const hit=stopCondition&&stopCondition({time:elapsed,peak:H,energy:E,reward:D,dust:S,earned:earnedTotal});
 if((step+1)%sampleEvery===0||step===steps-1||W.cmp(H,peakLimit)>0||recommended!==wasRecommended||(untilRecommendation&&recommended)||hit)points.push(frame());
 if(hit)break;
 if(untilRecommendation&&recommended)break;
 if(W.cmp(H,peakLimit)>0||!Number.isFinite(W.log(H))&&H!==0){stopped=true;break}
}
return {elapsed,energy:E,peak:H,rate:W.mul(rate,flow),dust:S,earned:earnedTotal,passiveRemainder,passiveDustRate:W.cmp(H,1e12)>=0?W.mul(D,(passive?passiveFraction:0)+milestonePassiveFraction):0,reward:D,gravity:L,orbits:N,purchases:n,upgrades:U,points,stopped};
}
// Factory runs keep the chosen map fixed. Reset snapshots are taken before
// the next round, and retained upgrades are evaluated on the old map.
function nextStar(f){
 return OG_STAR_DATA.cost.map((cost,i)=>({cost,i})).filter(({i})=>!f.nodes.includes(i)&&(i===0||OG_STAR_DATA.edges.some(([a,b])=>a===i&&f.nodes.includes(b)||b===i&&f.nodes.includes(a)))).sort((a,b)=>a.cost-b.cost||a.i-b.i)[0];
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
 let {previous=[],dust=0,earned=0,rounds=0,retained=[],timeFlow=2.53}=options;
 earned=Math.max(earned,dust+spent);
 let offset=0,res,points=[],collapseTimes=[],resume=options.resume||null;
 while(true){
  res=simulate({...options,nodes,previous,dust,earned,rounds,retained,timeFlow,resume,seconds:Math.max(0,total-offset),untilRecommendation:true});resume=null;
  for(const f of res.points)points.push({...f,time:offset+f.time,event:f.time===0&&collapseTimes.length?'collapse':'production',...(f.time===0&&collapseTimes.length?{gain:collapseTimes.at(-1).gain}:{} )});
  offset+=res.elapsed;
  if(res.stopped||!res.points.at(-1).recommended||res.elapsed<=0)break;
  const gain=res.reward;collapseTimes.push({time:offset,gain});
  dust=res.dust+gain;earned=res.earned+gain;rounds++;previous=nodes.slice();
  retained=nodes.includes(13)?res.upgrades.flatMap((v,i)=>v?[i]:[]):[];
  // Include a reset at the exact horizon even if no additional tick fits.
  if(offset>=total-1e-9){
   res=simulate({...options,nodes,previous,dust,earned,rounds,retained,timeFlow,resume:null,seconds:0});
   points.push({...res.points[0],time:offset,event:'collapse',gain});break;
  }
 }
 return {...res,elapsed:offset,points,collapseTimes};
}
// Exact geometric cost, bounded by wallet; use incremental sums to match auto-buy.
function affordableOrbit(f,i){
 const first=f.prices[i];if(i<0||i>=f.maxorb||W.cmp(first,0)<=0)return {count:0,cost:first};
 let count=0,cost=0,next=first;
 while(count<4000&&W.cmp(next,W.sub(f.energy,cost))<=0){cost=W.add(cost,next);count++;next=W.mul(next,growth[i]**(f.pricePower??1))}
 return {count,cost:count?cost:first,next};
}
function manualAction(f,kind,i){
 const q={...f,orbits:f.orbits.slice(),purchases:f.purchases.slice(),prices:f.prices.slice(),upgrades:f.upgrades.slice(),nodes:f.nodes.slice(),previous:f.previous.slice()};
 if(kind==='touch'){if(q.challenge===3)return null;const reward=touchReward(q.orbitRates[0]||0,!!q.upgrades[3],q.nodes.includes(3));q.energy=W.add(q.energy,reward);q.peak=W.max(q.peak,q.energy);const cap=Math.max(.1,(q.overdriveMax??1.1)-1);q.overdriveCharge=Math.min(cap,(q.overdriveCharge||0)+.02*(q.nodes.includes(3)?2:1));q.overdrive=1+q.overdriveCharge;q.autoTouchEnergy=reward}
  else if(kind==='orbit'){const buy=affordableOrbit(q,i);if(!buy.count)return null;q.energy=W.sub(q.energy,buy.cost);q.orbits[i]=W.add(q.orbits[i],buy.count);q.purchases[i]+=buy.count;q.prices[i]=buy.next}
 else if(kind==='allOrbits'){let count=0;for(let j=0;j<20000;j++){let k=-1,v=Infinity;for(let i=0;i<q.maxorb;i++)if(W.cmp(q.prices[i],v)<0){v=q.prices[i];k=i}if(k<0||W.cmp(v,q.energy)>0)break;q.energy=W.sub(q.energy,v);q.orbits[k]=W.add(q.orbits[k],1);q.purchases[k]++;q.prices[k]=W.mul(q.prices[k],growth[k]**(q.pricePower??1));count++}if(!count)return null}
 else if(kind==='upgrade'){if(q.upgrades[i]||W.cmp(q.energy,uc[i])<0)return null;q.energy=W.sub(q.energy,uc[i]);q.upgrades[i]=1;if(i===5){q.charge*=.75;q.chargeTotal*=.75}}
 else if(kind==='well'){if(W.cmp(q.energy,q.gravityPrice)<0)return null;if(!q.nodes.includes(14))q.energy=W.sub(q.energy,q.gravityPrice);q.gravity++;q.gravityPrice=W.mul(q.gravityPrice,q.nodes.includes(27)?7:10)}
 else if(kind==='conjunction'){if(q.active>0||q.charge>1e-9)return null;q.active=q.duration;q.charge=q.chargeTotal}
 else if(kind==='star'){const c=OG_STAR_DATA.cost[i];if(q.nodes.includes(i)||W.cmp(q.dust,c)<0||i!==0&&!OG_STAR_DATA.edges.some(([a,b])=>a===i&&q.nodes.includes(b)||b===i&&q.nodes.includes(a)))return null;q.dust=W.sub(q.dust,c);q.nodes.push(i)}
 else if(kind==='collapse'){if(W.cmp(q.reward,0)<=0)return null;return simulate({nodes:q.nodes,previous:q.nodes,dust:W.add(q.dust,q.reward),earned:W.add(q.earned,q.reward),rounds:q.rounds+1,retained:q.nodes.includes(13)?q.upgrades.flatMap((v,i)=>v?[i]:[]):[],timeFlow:q.flow/(q.nodes.includes(28)?1.25:1),seconds:0}).points[0]}
 else return null;
 return q;
}
globalThis.OrbitalModel={touchReward,nextStar,simulate,simulateFactory,manualAction,affordableOrbit,recommendationTarget,base,growth,period,upgradeCosts:uc,dt};
};
globalThis.OGInstallOrbital();
