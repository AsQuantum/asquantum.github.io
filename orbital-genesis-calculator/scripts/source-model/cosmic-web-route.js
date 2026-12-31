/* XI route simulation. Fixed 60-game-second settlement from OGFateWeb.
   Optional explicit finite-resource scenario with ongoing X harvesting; no surveys, external boost or save mutation. */
(function(){
'use strict';
if(typeof require==='function'&&!globalThis.OGCosmicWebData)require('../features/cosmic-web-data.js');
const D=OGCosmicWebData,R=D.rules,idx=new Map(D.nodes.map((n,i)=>[n.id,i])),ga=idx.get(R.gaNode),n=D.nodes.length,E=D.edges.map((e,i)=>({...e,i,a:idx.get(e.sourceId),b:idx.get(e.targetId)})),goals=R.goalNodes.map(id=>idx.get(id)),starts=R.startNodes.map(id=>idx.get(id)),faces=D.voids.map(v=>E.filter(e=>e.voids.includes(v.id)).map(e=>e.i));
const LAN=E.filter(e=>e.laniakeaFlow&&e.a!==ga&&e.b!==ga);
const gaEdges=E.filter(e=>e.strandLimit&&e.b===ga);
const maxFactor=1+R.voidTimeBonus*faces.length;
const lowerBound=Object.freeze({first:Math.ceil(R.F_reveal*3600/(LAN.reduce((s,e)=>s+e.baseCapacity,0)*maxFactor*R.stepUniverseSeconds)),second:Math.ceil(R.goalMassIncrement*3600/((gaEdges.reduce((s,e)=>s+e.baseCapacity+R.strand.capacity*R.cap0*e.strandLimit,0)+D.nodes[ga].accretion*R.enrichment.freshMatterMultiplier)*maxFactor*R.stepUniverseSeconds))});
const ORDER=[...E].sort((a,b)=>b.lengthFactor-a.lengthFactor||a.i-b.i);
const beforeTiming=k=>k>=100&&k<1000?k-100:({3:60,4:120,5:180})[k];
const afterTiming=k=>k>=1000?k-1000:({6:30,7:60})[k];
const elapsedSteps=(remaining,rate)=>remaining<=1e-9?0:rate>0?Math.max(0,Math.ceil(remaining/rate-1e-9)):Infinity;
function simulate(plan,limit=2000,record=false,economy=null,auto=false){
 if(economy?.purchasePolicy==='immediate-or-skip'&&plan?.some(k=>k!==0&&k!==2))throw new RangeError('Finite immediate routes permit only purchase or skip');
 const wallet=economy?{...economy.initial}:null,X=economy?.trueVacuum, income=wallet?{web:0,vacuum:0,crystal:0,ash:0}:null,next=X?{vacuum:X.firstVacuum,crystal:X.firstCrystal,ash:X.firstAsh}:null;
 let atSeconds=0;
 const bought=new Uint8Array(E.length),woven=new Uint8Array(n),seen=new Uint8Array(n),degree=new Uint8Array(n),strands=new Uint8Array(E.length),mass=Float64Array.from(R.initialMass),delta=new Float64Array(n),q=new Float64Array(E.length);
 const actions=[],cost={vacuum:0,crystal:0,ash:0,heat:0},enriched=new Uint8Array(n),needed=new Uint8Array(n),scheduled=new Set(),afterScheduled=new Set();needed[ga]=1;for(const e of E){const k=plan?.[e.i]??0;if(k!==2&&!e.watershed)needed[e.a]=1;if(beforeTiming(k)!=null)scheduled.add(beforeTiming(k));if(afterTiming(k)!=null)afterScheduled.add(afterTiming(k))}
 // Heat is unlimited in the finite scenario. Avoid allocating temporary
 // currency objects and callback arrays in the hot affordability loop.
 const canAfford=(vacuum=0,crystal=0,ash=0)=>!wallet||
  wallet.vacuum+1e-8>=vacuum&&wallet.crystal+1e-8>=crystal&&wallet.ash+1e-8>=ash;
 const add=(action,amount)=>{for(const [k,v] of Object.entries(amount)){cost[k]+=v;if(wallet&&k!=='heat')wallet[k]-=v;}if(record)actions.push(wallet?{...action,seconds:atSeconds,cost:amount}:{...action,cost:amount})};let reveal=false,first=0,lan=0,voids=0,steps=0,goalConnected=false,count=0,strandCount=0;
 // Admissible bounds: assume every allowed future thread is instantly bought and
 // runs at full capacity, every attainable void closes, and GA receives maximum accretion.
 const allowed=i=>(plan?.[i]??0)!==2;
 const preAllowed=i=>{const k=plan?.[i]??0;const e=E[i];return k!==2&&k!==1&&afterTiming(k)==null&&e.a!==ga&&e.b!==ga};
 const preFactor=1+R.voidTimeBonus*faces.filter(f=>f.every(preAllowed)).length,postFactor=1+R.voidTimeBonus*faces.filter(f=>f.every(allowed)).length;
 const preRate=LAN.filter(e=>preAllowed(e.i)).reduce((sum,e)=>sum+e.baseCapacity,0)*preFactor*R.stepUniverseSeconds/3600;
 const gaRate=(gaEdges.filter(e=>allowed(e.i)).reduce((sum,e)=>sum+e.baseCapacity+R.strand.capacity*R.cap0*e.strandLimit,0)+D.nodes[ga].accretion*R.enrichment.freshMatterMultiplier)*postFactor*R.stepUniverseSeconds/3600;
 const reachable=new Set([goals[0]]);let expanded=true;while(expanded){expanded=false;for(const e of E)if(allowed(e.i)){if(reachable.has(e.a)&&!reachable.has(e.b)){reachable.add(e.b);expanded=true}else if(reachable.has(e.b)&&!reachable.has(e.a)){reachable.add(e.a);expanded=true}}}
 const impossible=!goals.every(i=>reachable.has(i));
 const cannotFinish=()=>impossible||steps+(reveal?0:elapsedSteps(R.F_reveal-lan,preRate))+elapsedSteps(R.M_goal-mass[ga],gaRate)>limit;
 const balance=()=>wallet?{remaining:{...wallet},income:{...income}}:{};
 const failure=()=>({complete:false,steps,first,count,voids,lan,mass:mass[ga],cost,actions,...balance()});
 for(const i of starts)seen[i]=1;
 function refresh(){
  degree.fill(0);woven.fill(0);for(const e of E)if(bought[e.i]){woven[e.a]=woven[e.b]=1;degree[e.a]++}
  for(const e of E){if(woven[e.a]&&e.b!==ga)seen[e.b]=1;if(woven[e.b]&&e.a!==ga)seen[e.a]=1}
  if(reveal)seen[ga]=1;
  voids=faces.reduce((s,face)=>s+Number(face.every(i=>bought[i])),0);
  const reached=new Uint8Array(n),queue=[goals[0]];reached[goals[0]]=1;
  for(let k=0;k<queue.length;k++)for(const e of E)if(bought[e.i]){const dest=e.a===queue[k]?e.b:e.b===queue[k]?e.a:-1;if(dest>=0&&!reached[dest]){reached[dest]=1;queue.push(dest)}}
  goalConnected=goals.every(i=>reached[i]);
 }
 const capacity=e=>e.watershed?0:e.baseCapacity+strands[e.i]*R.strand.capacity*R.cap0;
 const flow=e=>Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]));
 const eligible=e=>!bought[e.i]&&seen[e.a]&&seen[e.b]&&(reveal||(e.a!==ga&&e.b!==ga));
 const threadPrice=e=>({vacuum:R.priceByCount[count]*e.lengthFactor,crystal:e.crystalCost});
 function buyThread(e){add({step:steps,kind:'thread',id:e.id},threadPrice(e));bought[e.i]=1;count++;refresh()}
 function enrich(i){enriched[i]=1;add({step:steps,kind:'enrich',id:D.nodes[i].id},{ash:R.enrichment.ashPrice})}
 function buyStrands(){
  if(reveal)for(const e of gaEdges)if(bought[e.i])while(strands[e.i]<e.strandLimit&&strandCount<R.strand.total){const price={vacuum:R.strand.ve[strandCount],heat:R.strand.latent[strandCount]};if(!canAfford(price.vacuum))break;add({step:steps,kind:'strand',id:e.id,level:strands[e.i]+1},price);strands[e.i]++;strandCount++}
 }
 // OGFateWeb._BuyBestThread: marginal flow less displaced flow; bonus for closing a void and ruler.
 function autoPurchase(){
  for(let pass=0;pass<E.length;pass++){
   const loss=new Float64Array(n),bonus=new Uint8Array(E.length);
   for(const e of E)if(bought[e.i])loss[e.a]+=flow(e)-Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]+1));
   for(const face of faces){const missing=face.filter(i=>!bought[i]);if(missing.length===1)bonus[missing[0]]++}
   let best=null,bestScore=-1;
   for(const e of E)if(eligible(e)&&canAfford(R.priceByCount[count]*e.lengthFactor,e.crystalCost)){
    const gain=Math.max(0,Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]+1))-loss[e.a]);
    const score=(R.k_f*gain+2*R.voidPay*bonus[e.i])*(e.ruler?1.15:1)/e.lengthFactor;
    if(score>bestScore){best=e;bestScore=score}
   }
   if(!best)break;
   buyThread(best);
  }
  // OGFateWeb auto ash: Great Attractor first, then draining knots with <=12h runway,
  // prioritizing Laniakea and reserving a second ash purchase until GA is enriched.
  if(woven[ga]&&!enriched[ga]&&canAfford(0,0,R.enrichment.ashPrice))enrich(ga);
  const net=new Float64Array(n);
  for(const e of E)if(bought[e.i]){const f=flow(e);net[e.a]+=f;net[e.b]-=f}
  const candidates=[];
  for(let i=0;i<n;i++)if(woven[i]&&!enriched[i]){
   const drain=Math.max(0,net[i]-D.nodes[i].accretion);
   if(drain>0&&mass[i]/drain<=12)candidates.push({i,runway:mass[i]/drain});
  }
  candidates.sort((a,b)=>Number(D.nodes[b.i].laniakea)-Number(D.nodes[a.i].laniakea)||a.runway-b.runway||a.i-b.i);
  for(const {i} of candidates)if(canAfford(0,0,R.enrichment.ashPrice*(enriched[ga]?1:2)))enrich(i);
  buyStrands(); // Like the route guide, manually buy available additional strands; this is not an auto toggle.
 }
 function purchase(){
  // A bought connection reveals its neighbouring knots immediately (except GA before the flow gate).
  while(true){let changed=false;
   for(const e of ORDER){if(bought[e.i]||!seen[e.a]||!seen[e.b]||(!reveal&&(e.a===ga||e.b===ga)))continue;
    const policy=plan?.[e.i]??0;if(policy===2||(!reveal&&policy===1)||(!reveal&&beforeTiming(policy)!=null&&steps<beforeTiming(policy))||(afterTiming(policy)!=null&&(!reveal||steps-first<afterTiming(policy))))continue;
    if(!canAfford(R.priceByCount[count]*e.lengthFactor,e.crystalCost))continue;buyThread(e);changed=true;break;
   }if(!changed)break;
  }
  for(let i=0;i<n;i++)if(woven[i]&&needed[i]&&!enriched[i]&&canAfford(0,0,R.enrichment.ashPrice))enrich(i);
  buyStrands();
 }
 // Harvests before the next web settlement may finance purchases immediately.
 // At an identical timestamp, settle the previously woven web first, then credit/act.
 function harvestUntil(to,inclusive,act){
  if(!wallet)return;
  while(true){
   const when=Math.min(next.vacuum,next.crystal,next.ash);
   if(when>to||(!inclusive&&when===to))break;
   atSeconds=when;
   for(const k of ['vacuum','crystal','ash'])if(next[k]===when){wallet[k]+=X[k];income[k]+=X[k];next[k]+=X.interval;}
   if(act&&!auto)purchase();
  }
 }
 if(cannotFinish())return failure();
 if(!auto)purchase();
 for(;steps<limit;){
  if((steps&7)===0&&cannotFinish())return failure();
  const endpoint=(steps+1)*R.stepUniverseSeconds;
  harvestUntil(endpoint,auto,true);
  if(auto){atSeconds=endpoint;autoPurchase()}
  const dt=R.stepUniverseSeconds/3600*(1+R.voidTimeBonus*voids);
  let lf=0,totalFlow=0;delta.fill(0);
  for(const e of E){const capacity=e.watershed?0:e.baseCapacity+strands[e.i]*R.strand.capacity*R.cap0;const v=bought[e.i]?Math.min(capacity,R.kappa*mass[e.a]/Math.max(1,degree[e.a])):0;q[e.i]=v;totalFlow+=v;delta[e.a]-=v;delta[e.b]+=v;if(e.laniakeaFlow&&e.a!==ga&&e.b!==ga)lf+=v}
  for(let i=0;i<n;i++)mass[i]+=(delta[i]+(woven[i]?D.nodes[i].accretion*(enriched[i]?R.enrichment.freshMatterMultiplier:1):0))*dt;
  lan+=lf*dt;steps++;atSeconds=endpoint;
  if(wallet){const payment=(R.k_f*totalFlow+R.voidPay*voids)*dt;wallet.vacuum+=payment;income.web+=payment;harvestUntil(endpoint,true,false);atSeconds=endpoint;}
  if(!reveal&&lan>=R.F_reveal){first=steps;reveal=true;seen[ga]=1;if(!auto)purchase()}
  if(reveal&&goalConnected&&mass[ga]>=R.M_goal)return {complete:true,steps,first,second:steps-first,count,voids,lan,mass:mass[ga],cost,actions,...balance()};
  if(!auto&&(wallet||scheduled.has(steps)||reveal&&afterScheduled.has(steps-first)))purchase();
 }
 return failure();
}
function compare(a,b){return Number(b.complete)-Number(a.complete)||a.steps-b.steps||a.cost.vacuum-b.cost.vacuum||a.cost.crystal-b.cost.crystal||a.cost.ash-b.cost.ash||a.cost.heat-b.cost.heat}
function search({rounds=5,beamWidth=8,seeds=[],states=[0,1,2]}={}){
 const base=Array(E.length).fill(0),baseline=simulate(base),free=E.filter(e=>e.a!==ga&&e.b!==ga).map(e=>e.i),visited=new Set(),rank=(a,b)=>compare(a.result,b.result);
 let beam=[{plan:base,result:baseline}],tested=1;visited.add(base.join(''));
 for(const p of seeds){const k=p.join('');if(visited.has(k))continue;visited.add(k);tested++;beam.push({plan:p,result:simulate(p)})}
 beam.sort(rank);beam=beam.slice(0,beamWidth);
 for(let r=0;r<rounds;r++){
  const next=[...beam];for(const entry of beam)for(const i of free)for(const state of states){if(entry.plan[i]===state)continue;const p=entry.plan.slice();p[i]=state;const key=p.join('');if(visited.has(key))continue;visited.add(key);tested++;const result=simulate(p,Math.min(2000,beam[0].result.steps+100));if(result.complete)next.push({plan:p,result})}
  next.sort(rank);beam=next.slice(0,beamWidth);
 }
 const winner=beam[0];return {tested,baseline:simulate(base,2000,true),best:simulate(winner.plan,2000,true),plan:winner.plan,lowerBound,proven:winner.result.steps===lowerBound.first+lowerBound.second};
}
globalThis.OGWebRoute=Object.freeze({simulate,simulateAuto:(economy,limit=2000,record=false)=>simulate(null,limit,record,economy,true),search,compare,lowerBound});
if(typeof module!=='undefined'&&module.exports)module.exports=OGWebRoute;
})();
