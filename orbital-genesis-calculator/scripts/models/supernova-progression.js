/* III economy, unlocks, rewards and lower-layer effect adapter. Pure game rules. */
globalThis.OGInstallSupernovaProgression=function(){
'use strict';
const W=OGWide;
const milestones=[40,45,58,78,110,174,206,270,290],gates=[50,82,114,146,178,210,242,274],unlocks=[50,66,98,130,162,194,226,258],goals=[42,61,84,162,127,257,181,210];
// Milestones are permanent settlement records, not current energy or reserve.
const milestoneEffects=(record=0)=>({
 basicAutomation:record>=40,retainStars:record>=40,novaAutomation:record>=45,
 starAutomation:record>=45,retainUpgrades:record>=58,elementAutomation:record>=78,
 passiveDustFraction:(record>=110?.01:0)+(record>=206?.1:0),
 novaRewardMultiplier:(record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1)
});
const nodes=Array.from({length:37},(_,i)=>i),retained=Array.from({length:10},(_,i)=>i);
const challengeReliefStart=180,challengeReliefPerMinute=1,challengeReliefMax=20;
// Gravity vacuum verified; other anomalies provisionally share the same relief rule.
const challengeGoalExponent=(i,gameAge=0)=>goals[i]==null?null:goals[i]-Math.min(challengeReliefMax,Math.max(0,gameAge-challengeReliefStart)*challengeReliefPerMinute/60);
const nextGate=completed=>gates.find((_,i)=>!completed.includes(i))??306;
const capAt=(t,flow,start,growth)=>Math.min(306,start+t*flow*growth/60);
const coreFactor=(record,levels={},stars=nodes)=>W.mul((stars.includes(35)?2:1)*(nodes.slice(29,37).every(i=>stars.includes(i))?2:1)*milestoneEffects(record).novaRewardMultiplier,W.pow(1.5,levels.Fe||0));
// Supernova settlement record uses energy at trigger time and actual (not reserve) ceiling.
const milestoneReached=(peak,cap,exp)=>cap>=exp&&W.cmp(peak??0,10**exp)>=0;
const milestoneProgress=(peak,cap)=>{
 const progress=Math.max(0,Math.min(W.log(W.max(1,peak??0)),cap));
 // log10 can round a value immediately below a milestone up to the integer.
 const edge=milestones.find(exp=>Math.abs(progress-exp)<1e-10);
 return edge===undefined?progress:milestoneReached(peak,cap,edge)?Math.max(progress,edge):Math.min(progress,edge-1e-10);
};
const atMovingGate=(peak,cap)=>W.cmp(peak,1e40)>=0&&W.log(peak)>=cap-1e-10;
const novaRecommended=(peak,cap,gameAge,challenge=null)=>challenge===null&&cap>=40&&W.cmp(peak,1e40)>=0&&(atMovingGate(peak,cap)||gameAge>=300-1e-7);
const challengeRecommended=(i,cap,completed=[],active=null)=>active===null&&!completed.includes(i)&&cap>=gates[i];
const rewardAt=(peak,cap,record=0,levels={},stars=nodes,rewardMultiplier=1)=>{
 if(W.cmp(peak,1e40)<0||cap<40)return 0;
 // Live gate-e146 samples support a linear 10% of cap reward per excess log decade.
 const h=W.log(peak),overCap=1+.1*Math.max(0,h-cap);
 const raw=W.mul(W.mul(coreFactor(record,levels,stars),W.pow(10,.15*(Math.min(h,cap)-40))),overCap);
 return W.floor(rewardMultiplier===1?raw:W.mul(raw,rewardMultiplier));
};
// Retain 1% of the current balance; Silicon sets a minimum, not a replacement or additive bonus.
const startingDust=(balance,levels={})=>W.max(W.floor(W.mul(balance??0,.01)),(levels.Si||0)>0?10**(2*levels.Si):0);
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
 return OGProgression.purchase({allowed:!elementLock(k,state.levels,state.completedChallenges)&&l<maxLevel(k),balance:state.cores,cost:c,compare:W.cmp,subtract:(a,b)=>W.floor(W.sub(a,W.floor(b))),commit:balance=>{state.cores=balance;state.levels[k]=l+1}});
}
// Cache unchanged candidate prices within a pass; preserve the original
// order and debit rounding. Recheck locked prerequisites after each purchase.
function buyElements(state,limit=2000){
 const keys=Object.keys(costs),entries=keys.map(k=>({k,l:-1,c:null,locked:true}));
 let bought=0;
 const refresh=e=>{const l=state.levels[e.k]||0;e.l=l;e.locked=l>=maxLevel(e.k)||!!elementLock(e.k,state.levels,state.completedChallenges);e.c=e.locked?null:costs[e.k](l)};
 for(const e of entries)refresh(e);
 while(bought<limit){let pick=null;for(const e of entries)if(!e.locked&&(!pick||W.cmp(e.c,pick.c)<0))pick=e;
  if(!pick||W.cmp(state.cores,pick.c)<0)break;
  state.cores=W.floor(W.sub(state.cores,W.floor(pick.c)));state.levels[pick.k]=pick.l+1;bought++;
  refresh(pick);for(const e of entries)if(e.locked&&e.l===0&&e!==pick)refresh(e);
 }
 return bought;
}
function initial({capStart=50,fromStart=false,startPreset=null}={}){return {cores:0,earnedCores:0,record:0,milestoneRecord:0,starNodes:fromStart?[]:[...nodes],starPrevious:fromStart?[]:[...nodes],cap:Math.min(capStart,gates[0]),capReserve:Math.min(16,Math.max(0,capStart-gates[0])),novaCount:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,levels:{H:0,C:0,O:0,He:0,N:0,Ag:0,Ar:0},completedChallenges:[],challenge:null,challengeGameAge:0,dust:0,earned:0,totalEarnedDust:0,totalPeak:0,rounds:0,totalCollapses:0,bestCollapseGameTime:null,lower:null}}
 const lowerOptions=(state,{automation,timeFlow,achievements,achievementMultiplier=1,higherEffects=null})=>{const options={automation,achievementMultiplier,nodes:state.starNodes,previous:state.starPrevious,retained:[],supernovaRecord:state.record,milestoneRecord:state.milestoneRecord,passiveFraction:.01,milestonePassiveFraction:milestoneEffects(state.milestoneRecord).passiveDustFraction,dust:state.dust,earned:state.earned,totalEarnedDust:state.totalEarnedDust,totalPeak:state.totalPeak,rounds:state.rounds,bestCollapseGameTime:state.bestCollapseGameTime??null,baseTimeFlow:timeFlow,timeFlow:timeFlow*(1+.05*(state.levels.Ar||0)),challenge:state.challenge,challengeRewards:state.completedChallenges,energyMultiplier:W.mul(coreBoost(state.cores,state.levels,state.record),W.pow(1+.02*(state.levels.Ne||0),Math.max(0,Math.floor(achievements))),state.challenge!==null?(1+(state.levels.Cl||0))**2:1),energyFactors:[['core',W.pow(W.add(1,state.cores),.3)],['elementEnergy',W.mul(W.pow(W.add(1,state.cores),.1*(state.levels.Ag||0)),W.pow(2,state.levels.H||0),Math.max(1,state.record-39)**(.5*(state.levels.Ni||0)),W.pow(1+.02*(state.levels.Ne||0),Math.max(0,Math.floor(achievements))),state.challenge!==null?(1+(state.levels.Cl||0))**2:1)]],...effects(state.levels),peakLimit:Infinity};
 // Higher layers send named factors, never overwrite lower-layer state or costs.
 if(higherEffects){
  const energy=higherEffects.energyFactors||[];
  options.energyFactors.push(...energy);
  options.energyMultiplier=W.mul(options.energyMultiplier,...energy.map(([,v])=>v));
  options.extraTimeFactors=higherEffects.timeFactors||[];
  options.extraSpeedFactors=higherEffects.speedFactors||[];
  options.dustMultiplier=W.mul(options.dustMultiplier,higherEffects.dustMultiplier??1);
  options.energyHardCap=higherEffects.energyHardCap??null;options.productionExponent=higherEffects.productionExponent??1;
   for(const k of ['allOrbitMultiplier','orbitFactors','orbitSpeeds','initialEnergy','clickMultiplier','lateBatch','unboundedLateBuy'])if(higherEffects[k]!==undefined)options[k]=higherEffects[k];
   options.priceExponent*=higherEffects.priceExponent??1;
   options.conjunctionMultiplier*=higherEffects.conjunctionMultiplier??1;
   options.conjunctionChargeMultiplier*=higherEffects.conjunctionChargeMultiplier??1;
   options.conjunctionDurationBonus+=higherEffects.conjunctionDurationBonus??0;
   options.autoTouchRate+=higherEffects.autoTouchRate??0;
   options.overdriveBonus+=higherEffects.overdriveBonus??0;
   options.milestonePassiveFraction+=higherEffects.passiveFractionBonus??0;

 }
 return options;
 };
 globalThis.OGSupernovaProgression=Object.freeze({milestones,milestoneEffects,gates,unlocks,goals,nodes,retained,challengeReliefStart,challengeReliefPerMinute,challengeReliefMax,challengeGoalExponent,nextGate,capAt,coreFactor,milestoneReached,milestoneProgress,atMovingGate,novaRecommended,challengeRecommended,rewardAt,startingDust,coreBoost,costs,effects,maxLevel,elementLock,synthesize,buyElements,initial,lowerOptions});
};
globalThis.OGInstallSupernovaProgression();
