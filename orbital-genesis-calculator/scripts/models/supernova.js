/* III: research model; cap gates and independently resumable lower production. */
globalThis.OGInstallSupernova=function(){
'use strict';
const W=OGWide;
const milestones=[40,45,58,78,110,174,206,270,290],gates=[50,82,114,146,178,210,242,274],unlocks=[40,66,98,130,162,194,226,258],goals=[42,61,84,162,127,257,181,210];
const nodes=Array.from({length:37},(_,i)=>i),retained=Array.from({length:10},(_,i)=>i);
const spent=(stars=nodes)=>stars.reduce((a,i)=>a+OG_STAR_DATA.cost[i],0);
const nextGate=completed=>gates.find((_,i)=>!completed.includes(i))??306;
const capAt=(t,flow,start,growth)=>Math.min(306,start+t*flow*growth/60);
const coreFactor=(record,levels={},stars=nodes)=>W.mul((stars.includes(35)?2:1)*(nodes.slice(29,37).every(i=>stars.includes(i))?2:1)*(record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1),W.pow(1.5,levels.Fe||0));
const rewardAt=(peak,cap,record=0,levels={},stars=nodes)=>W.cmp(peak,1e40)<0||cap<40?0:W.floor(W.mul(coreFactor(record,levels,stars),W.pow(10,.15*(Math.min(W.log(peak),cap)-40))));
// Silicon replaces the experimental no-silicon starting dust with its stated fixed amount.
const startingDust=(gain,levels={})=>(levels.Si||0)>0?10**(2*levels.Si):0;
const coreBoost=(cores,levels={},record=40)=>W.mul(W.pow(W.add(1,cores),.3+.1*(levels.Ag||0)),W.pow(2,levels.H||0),Math.max(1,record-39)**(.5*(levels.Ni||0)));
const costs={Al:l=>W.mul(5e8,W.pow(4,l)),Ca:l=>W.mul(8e34,W.pow(4,l)),Cu:l=>W.mul(3e38,W.pow(5,l)),Au:l=>W.mul(1e5,W.pow(6,l)),Na:l=>W.mul(30,W.pow(3,l)),Mg:l=>W.mul(40,W.pow(3,l)),Si:l=>W.mul(80,W.pow(4,l)),S:l=>W.mul(120,W.pow(3,l)),Cl:l=>W.mul(4e16,W.pow(3,l)),Fe:l=>W.mul(20,W.pow(8,l)),He:l=>W.floor(W.mul(2,W.pow(2.5,l))),H:l=>W.pow(5,l),C:l=>W.mul(3,W.pow(5,l)),O:l=>W.floor(W.mul(10,W.pow(2.5,l))),Ar:l=>W.mul(250,W.pow(4,l)),K:l=>W.mul(3e22,W.pow(3,l)),Ni:l=>W.mul(1e29,W.pow(4,l)),Li:l=>W.mul(5,W.pow(3,l)),N:l=>W.mul(8,W.pow(3,l)),Ne:l=>W.mul(25,W.pow(3,l)),Ag:l=>W.mul(1e4,W.pow(5,l)),U:l=>W.mul(1e6,W.pow(5,l))};
const effects=levels=>({priceExponent:1-.01*(levels.Al||0),dustExponentBonus:.02*(levels.Ca||0),dustMultiplier:W.pow(2,levels.C||0),orbitSpeedMultiplier:1+.1*(levels.O||0),conjunctionMultiplier:1+.5*(levels.He||0),wellBonus:.01*(levels.N||0),conjunctionChargeMultiplier:1-.08*(levels.S||0),conjunctionDurationBonus:2*(levels.Mg||0),tierBonus:.02*(levels.Na||0),overdriveBonus:.04*((levels.Li||0)+(levels.K||0)),overdriveDecay:.85**(levels.Li||0),autoTouchRate:Math.min(5,Math.max(0,levels.Cu||0))});
const maxLevel=k=>['K','Li','N','Ne','Ag','Na','Mg','Si','S','Al','Ca','Cu'].includes(k)?5:k==='Ni'?4:['He','O','Ar','U','Cl'].includes(k)?10:Infinity;
// Recorded progression: Li requires He Lv1; S requires Si Lv1. Other links provisional. Row gates count completed anomalies.
const elementPrerequisites={He:'H',Li:'He',C:'He',N:'C',O:'C',Ne:'O',Na:'Ne',Mg:'Ne',Al:'Mg',Si:'Mg',S:'Si',Cl:'S',Ar:'S',K:'Ar',Ca:'Ar',Fe:'Si',Ni:'Fe',Cu:'Fe'};
const elementChallenge={Na:2,Mg:2,Al:2,Si:2,S:2,Cl:2,Ar:2,K:4,Ca:4,Fe:4,Ni:4,Cu:4};
function elementLock(k,levels={},completed=[]){
 if((levels[k]||0)>0)return null;
 const challenge=elementChallenge[k];if(challenge!==undefined&&new Set(completed).size<challenge)return {kind:'challenge',required:challenge,remaining:challenge-new Set(completed).size,certain:true};
 const prior=elementPrerequisites[k];if(prior&&!(levels[prior]>=1))return {kind:'element',symbol:prior,certain:k==='Li'||k==='S'};
 if(!costs[k])return {kind:'unknown',certain:false};
 return null;
}
function synthesize(state,k){
 const l=state.levels[k]||0,c=costs[k]?.(l);
 if(elementLock(k,state.levels,state.completedChallenges)||c==null||l>=maxLevel(k)||W.cmp(state.cores,c)<0)return false;
 state.cores=W.floor(W.sub(state.cores,W.floor(c)));state.levels[k]=l+1;return true;
}
function initial({capStart=40,fromStart=false}={}){return {cores:0,earnedCores:0,record:fromStart?0:40,starNodes:fromStart?[]:[...nodes],starPrevious:fromStart?[]:[...nodes],cap:Math.min(capStart,gates[0]),capReserve:Math.min(16,Math.max(0,capStart-gates[0])),novaCount:0,novaAge:0,bestNovaTime:null,levels:{H:0,C:0,O:0,He:0,N:0,Ag:0,Ar:0},completedChallenges:[],challenge:null,dust:0,earned:fromStart?0:spent(),rounds:0,lower:null}}
function simulate({seconds=300,timeFlow=2.53,capStart=40,growth=1.02,achievements=0,policy='cap',autoElements=true,factoryElements=false,autoChallenges=true,gameNova=true,automation=null,autoCollapse=true,autoStars=true,fromStart=false,resume=null,manual=null}={}){
 const points=[],events=[],prev=resume||initial({capStart,fromStart}),state={...prev,levels:{...prev.levels},completedChallenges:[...prev.completedChallenges],starNodes:[...(prev.starNodes??prev.nodes??nodes)],starPrevious:[...(prev.starPrevious??prev.previous??nodes)]};
 let novaStart=-(prev.novaAge||0);let lower=resume?{...resume}:null,time=0,limit=false,halt='';let capBase=state.cap+(state.capReserve||0),capTime=0,waiting=resume?.waiting||false;
 const flow=()=>timeFlow*(state.challenge!==7&&state.starNodes.includes(28)?1.25:1)*(1+.05*(state.levels.Ar||0))*(state.completedChallenges.includes(5)?1.2:1);
 const rawCap=t=>state.record<40?40:Math.min(306,nextGate(state.completedChallenges)+16,capAt(t-capTime,flow(),capBase,growth));
 const cap=t=>Math.min(nextGate(state.completedChallenges),rawCap(t));
 const reserve=t=>Math.max(0,rawCap(t)-cap(t));
 const advanceCap=()=>{capBase=rawCap(time);capTime=time;state.cap=cap(time);state.capReserve=reserve(time)};
 const lowerOpts=()=>({automation,nodes:state.starNodes,previous:state.starPrevious,retained:[],supernovaRecord:state.record,passiveFraction:.01,milestonePassiveFraction:(state.record>=110?.01:0)+(state.record>=206?.1:0),dust:state.dust,earned:state.earned,rounds:state.rounds,timeFlow:timeFlow*(1+.05*(state.levels.Ar||0)),challenge:state.challenge,challengeRewards:state.completedChallenges,energyMultiplier:W.mul(coreBoost(state.cores,state.levels,state.record),W.pow(1+.02*(state.levels.Ne||0),Math.max(0,Math.floor(achievements))),state.challenge!==null?(1+(state.levels.Cl||0))**2:1),...effects(state.levels),peakLimit:Infinity});
 const reset=()=>OrbitalModel.simulate({...lowerOpts(),initialEnergy:fromStart?null:10,seconds:0}).points[0];
 const enrich=(f,offset)=>({...f,time:offset+f.time,starNodes:[...state.starNodes],starPrevious:[...state.starPrevious],cores:state.cores,earnedCores:state.earnedCores??0,record:state.record,cap:cap(offset+f.time),capReserve:reserve(offset+f.time),nextGate:nextGate(state.completedChallenges),novaReward:rewardAt(f.peak,cap(offset+f.time),state.record,state.levels,state.starNodes),capReward:rewardAt(10**cap(offset+f.time),cap(offset+f.time),state.record,state.levels,state.starNodes),novaCount:state.novaCount,novaAge:Math.max(0,offset+f.time-novaStart),bestNovaTime:state.bestNovaTime??null,atCap:W.cmp(f.peak,1e40)>=0&&W.log(f.peak)>=cap(offset+f.time)-1e-10,waiting,challenge:state.challenge,completedChallenges:[...state.completedChallenges],levels:{...state.levels},coreBoost:coreBoost(state.cores,state.levels,state.record)});
 const event=(kind,extra={})=>events.push({time,kind,...extra});
 const useInitialFallback=automation?.initialFallback;const autoNova=()=>useInitialFallback?(state.record>=45?gameNova:policy==='cap'):policy==='cap'||gameNova&&state.record>=45;const collapseEnabled=()=>useInitialFallback?(state.record>=40||state.starNodes.includes(11)?automation.collapse:autoCollapse):autoCollapse;const starsEnabled=()=>useInitialFallback?(state.record>=45?automation.stars:autoStars):autoStars;const elementsEnabled=()=>useInitialFallback?(state.record>=78?autoElements:factoryElements):factoryElements||(autoElements&&state.record>=78);const waitForNova=()=>useInitialFallback?autoNova()&&state.record>=40:state.record>=45||(autoNova()&&state.record>=40);
 if(!waitForNova()||!collapseEnabled())waiting=false;
 const buyStars=()=>{if(!starsEnabled()||state.challenge===7)return false;let changed=false,pick;while((pick=OrbitalModel.nextStar({nodes:state.starNodes}))&&W.cmp(state.dust,pick.cost)>=0){state.dust=W.sub(state.dust,pick.cost);state.starNodes.push(pick.i);changed=true}if(changed&&lower)lower={...lower,nodes:[...state.starNodes],dust:state.dust};return changed;};
 const autoBuy=()=>{if(elementsEnabled())for(let j=0;j<2000;j++){const k=Object.keys(costs).filter(k=>!elementLock(k,state.levels,state.completedChallenges)&&(state.levels[k]||0)<maxLevel(k)).sort((a,b)=>W.cmp(costs[a](state.levels[a]||0),costs[b](state.levels[b]||0)))[0];if(!k||!synthesize(state,k))break}};
 const nova=(settleCollapse=false)=>{if(!lower||state.challenge!==null)return false;const gain=rewardAt(lower.peak,cap(time),state.record,state.levels,state.starNodes);if(!gain)return false;const peak=lower.peak;advanceCap();if(collapseEnabled()&&settleCollapse&&W.cmp(lower.reward,0)>0){const collapseGain=lower.reward;state.dust=W.add(lower.dust,collapseGain);state.earned=W.add(lower.earned,collapseGain);state.rounds=lower.rounds+1;event('collapse',{gain:collapseGain,beforeSupernova:true});points.push({...enrich({...lower,time:0,dust:state.dust,earned:state.earned,rounds:state.rounds},time),event:'collapse'});}buyStars();state.starPrevious=[...state.starNodes];state.record=Math.max(state.record,Math.min(W.log(peak),cap(time)));state.cores=W.floor(W.add(state.cores,gain));state.earnedCores=W.floor(W.add(state.earnedCores??0,gain));state.novaCount++;const age=Math.max(0,time-novaStart);state.bestNovaTime=state.bestNovaTime==null?age:Math.min(state.bestNovaTime,age);novaStart=time;waiting=false;autoBuy();state.dust=startingDust(gain,state.levels);state.earned=W.add(state.dust,spent(state.starNodes));state.rounds=0;lower=reset();buyStars();event('supernova',{gain});return true};
 const canChallenge=(i,at=time,retry=false)=>Number.isInteger(i)&&i>=0&&i<gates.length&&goals[i]!==null&&(retry||!state.completedChallenges.includes(i))&&state.challenge===null&&cap(at)>=unlocks[i]&&state.record>=40;
 const enter=(i,retry=false)=>{if(!canChallenge(i,time,retry))return false;advanceCap();waiting=false;state.challenge=i;state.dust=lower?.dust??state.dust;state.earned=lower?.earned??state.earned;lower=reset();event('challengeStart',{challenge:i});return true};
 if(!lower)lower=reset();
 if(elementsEnabled())autoBuy();
 if(manual){advanceCap();if(manual.kind==='element'){if(synthesize(state,manual.symbol))event('element',{symbol:manual.symbol})}
 else if(manual.kind==='lower'){const k=manual.action;if(k==='collapse'&&state.challenge===null&&W.cmp(lower.reward,0)>0){const gain=lower.reward;state.dust=W.add(lower.dust,gain);state.earned=W.add(lower.earned,gain);state.rounds=lower.rounds+1;buyStars();state.starPrevious=[...state.starNodes];lower=OrbitalModel.simulate({...lowerOpts(),retained:(state.record>=58||state.starNodes.includes(13))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[],seconds:0}).points[0];waiting=false;event('collapse',{gain})}else if(k!=='collapse'&&!(k==='star'&&state.challenge===7)&&!(k==='well'&&state.challenge===0)&&!(k==='conjunction'&&state.challenge===3)){const q=OrbitalModel.manualAction(lower,k,manual.index);if(q){lower=q;if(k==='star')state.starNodes=[...q.nodes];state.dust=q.dust;state.earned=q.earned;event('lower',{action:k})}}}else if(manual.kind==='supernova')nova();else if(manual.kind==='challenge')enter(manual.index,true);else if(manual.kind==='exit'&&state.challenge!==null){state.challenge=null;lower=reset();event('challengeExit')}}
 points.push({...enrich({...lower,time:0},0),event:events.at(-1)?.kind});
 while(time<seconds-1e-8){
  if(state.challenge===null&&autoNova()&&W.cmp(lower.peak,1e40)>=0&&W.log(lower.peak)>=cap(time)-1e-10){if(nova(true)){points.push({...enrich({...lower,time:0},time),event:'supernova'});continue}}
  const i=gates.findIndex((_,i)=>!state.completedChallenges.includes(i));
  if(autoChallenges&&canChallenge(i)){enter(i);points.push({...enrich({...lower,time:0},time),event:'challengeStart'})}
  const goal=state.challenge===null?null:goals[state.challenge],offset=time;
  const r=OrbitalModel.simulate({...lowerOpts(),resume:lower,seconds:Math.max(0,seconds-time),stopCondition:f=>{
   if(starsEnabled()&&state.challenge!==7){const pick=OrbitalModel.nextStar({nodes:state.starNodes});if(pick&&W.cmp(f.dust,pick.cost)>=0)return true}if(goal!==null)return W.log(f.peak)>=goal;
   if(autoChallenges&&canChallenge(i,offset+f.time))return true;
   return (autoNova()&&W.cmp(f.peak,1e40)>=0&&W.log(f.peak)>=cap(offset+f.time)-1e-10)||(collapseEnabled()&&!waiting&&W.cmp(f.reward,0)>0&&(waitForNova()||W.cmp(f.reward,OrbitalModel.recommendationTarget(f.earned,f.dust,spent(state.starNodes)))>=0))
  }});
  for(const f of r.points.slice(1))points.push(enrich(f,offset));time+=r.elapsed;lower=r.points.at(-1);
  state.dust=lower.dust;state.earned=lower.earned;state.rounds=lower.rounds;
  if(r.stopped||!Number.isFinite(W.log(r.peak))){limit=true;halt='numeric';break}
  if(goal!==null&&W.log(r.peak)>=goal){advanceCap();const done=state.challenge;if(!state.completedChallenges.includes(done))state.completedChallenges.push(done);state.challenge=null;event('challenge',{challenge:done});lower=reset();points.push({...enrich({...lower,time:0},time),event:'challenge'});continue}
  if(buyStars()){advanceCap();points.push({...enrich({...lower,time:0},time),event:'star'});continue}if(autoChallenges&&canChallenge(i))continue;
  if(state.challenge===null&&autoNova()&&W.cmp(r.peak,1e40)>=0&&W.log(r.peak)>=cap(time)-1e-10 ){if(nova(true)){points.push({...enrich({...lower,time:0},time),event:'supernova'});continue}}
  if(collapseEnabled()&&state.challenge===null&&!waiting&&W.cmp(lower.reward,0)>0&&(waitForNova()||lower.recommended)){
   if(waitForNova()){waiting=true;event('wait');points.push({...enrich({...lower,time:0},time),event:'wait'});continue}
   const gain=lower.reward;state.dust=W.add(state.dust,gain);state.earned=W.add(state.earned,gain);state.rounds++;buyStars();state.starPrevious=[...state.starNodes];
   lower=OrbitalModel.simulate({...lowerOpts(),retained:(state.record>=58||(state.challenge!==7&&state.starNodes.includes(13)))?lower.upgrades.flatMap((v,i)=>v?[i]:[]):[],seconds:0}).points[0];event('collapse',{gain});points.push({...enrich({...lower,time:0},time),event:'collapse'});continue;
  }
  if(r.elapsed<=0||time>=seconds-1e-8)break;
  // Less than one fixed game tick fits in the requested forecast window.
  break;
 }
 return {points,events,elapsed:time,limit,halt};
}
globalThis.SupernovaModel={milestones,gates,unlocks,goals,nextGate,capAt,coreFactor,rewardAt,coreBoost,startingDust,costs,effects,simulate,maxLevel,elementLock};
};
globalThis.OGInstallSupernova();
