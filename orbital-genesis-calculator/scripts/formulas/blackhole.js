/* IV pure reference catalog: canonical mechanisms and item-specific effects.
   No simulation frames, current balances, ownership or calibrated inputs. */
(function(){
'use strict';
const T=k=>'\\text{'+t('BH_F_'+k)+'}',tx=k=>'\\text{'+t(k)+'}',P=(...v)=>v.join('\\times '),A=(...v)=>v.join('+'),frac=(a,b)=>'\\frac{'+a+'}{'+b+'}',pow=(a,b)=>a+'^{'+b+'}';
const O=()=>OGOrbitalFormulas,scope=(name,tail)=>name+'_{'+tail+'}',R=(i,j,k)=>scope(tx('BH_R'+i+'_'+j),T(k)),rule=(i,k)=>scope(tx('BH_TRIAL_'+i),k?T(k):tx('SN_CHALLENGE_PARAMETER')),reward=i=>scope(tx('BH_TRIAL_'+i),tx('SN_ANOMALY_REWARD'));
const stage=(i,k)=>scope('\\text{'+t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[i]+'}',T(k));
const effect=(symbol,v,target,op='\\times')=>[symbol+'='+v,target+op+symbol];
const related=(...ids)=>O().related(...ids);
const m=()=>T('M'),mass=()=>T('MASS'),power=()=>T('POWER'),spin=()=>T('SPIN'),total=()=>T('TOTAL'),sb=()=>T('SB'),rad=()=>T('RAD');
const up=(i,k)=>scope(tx(['BH_UI_ACCRETION_DISK','BH_UI_PHOTON_SPHERE','BH_UI_TIDAL_DISRUPTION'][i]),T(k));
const gold=()=>scope(tx('ELEMENT_AU_NAME'),T('DMGAIN')),uranium=()=>scope(tx('ELEMENT_U_NAME'),T('MBONUS'));
const item=(title,lines=[],refs=[],description='',note='')=>({title,description,note,lines,named:true,related:related(refs)});
const block=(title,rows,note='')=>({title,description:'',note,lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),named:true});
function references(i){
 const p=power(),q=spin(),n=total(),r=rad(),M=mass();
 const groups=[
 [block(t('BH_F_G1'),[
  ['bh-power',p+'=\\begin{cases}1,&'+rule(4)+'\\\\\\max(1,3+'+A(up(0,'POWER'),T('SPINPOWER'),R(1,7,'POWER'),reward(3),tx('MAIN_BH_OTHER_POWER'))+'),&'+tx('OF_OUTSIDE_CHALLENGE')+'\\end{cases}'],
  ['bh-phase-flow',O().flowBlackhole()+'=\\begin{cases}'+p+',&'+tx('BH_UI_ACTIVE')+'\\\\1,&'+tx('BH_UI_DORMANT')+'\\end{cases}'],
  ['bh-active',T('ACTIVE')+'=10+'+A(up(1,'ACTIVE'),R(1,9,'ACTIVE'),tx('LATE_RELIC_32'),tx('LATE_OBJECT_3_4'))],
  ['bh-sleep',T('SLEEP')+'=90\\times '+up(2,'SLEEP')],
  ['bh-mass-growth',frac('d\\log_{10}('+M+')','d'+T('GAME'))+'\\approx '+P(frac('0.00021','\\ln 10'),p,uranium(),R(2,4,'MBONUS'),rule(1,'MBONUS'))],
  ['bh-mass-effect',T('MEF')+'='+pow('('+P(M,O().researchEnergy(1,10))+')',rule(1,'MEF'))]
 ],[t('BH_F_D1'),t('BH_F_D3'),t('BH_F_D13'),t('BH_F_KNOWN_COMPONENTS')].join(' '))],
 [block(t('BH_F_G2'),[
  ['bh-swallowed',n+'=\\sum \\log_{10}('+T('CORES')+')'],
  ['bh-spin-speed',sb()+'='+P(R(2,0,'SB'),stage(5,'SB'),R(2,9,'SB'))],
  ['bh-spin',q+'='+frac(P(sb(),n),'300+'+P(sb(),n))],
  ['bh-spin-power',T('SPINPOWER')+'=4\\times '+q],
  ['bh-extension',T('EXTENSION')+'='+frac(r,'4')],
  ['bh-radiation-gain',T('RADGAIN')+'='+R(2,5,'RADGAIN')],
  ['bh-half-life',T('HALF')+'=120\\times '+R(2,1,'HALF')],
  ['bh-radiation',frac('d'+r,'d'+T('GAME'))+'\\approx '+P(T('DORMANT'),T('RADGAIN'))+'-'+frac('\\ln 2',T('HALF'))+'\\times '+r]
 ],[t('BH_F_D5'),t('BH_F_D6'),t('BH_F_D7')].join(' '))],
 [block(t('BH_F_CURRENCIES'),[
  ['bh-horizon',T('HORIZON_CAP')+'=\\begin{cases}1.80\\times10^{308},&'+T('HORIZON_LOCKED')+'\\\\\\infty,&'+T('HORIZON_UNLOCKED')+'\\end{cases}'],
  ['bh-dm-gain',T('DMGAIN')+'='+('\\lfloor '+P('3',pow('('+frac('\\log_{10}E_{max}','\\log_{10}D_{max}')+')','3'),gold(),stage(3,'DMGAIN'),reward(1),R(2,3,'DMGAIN'),R(2,6,'DMGAIN'),R(1,6,'DMGAIN'))+'\\rfloor')],

 ],t('BH_F_D15')),block(t('BH_F_ORIGIN'),[
  ['bh-origin-gain',T('ORIGIN')+'='+P(T('ORIGIN_BASE'),stage(7,'ORIGIN'),reward(4),R(1,11,'ORIGIN'),R(2,7,'ORIGIN'),R(2,11,'ORIGIN'))]
 ],t('BH_F_D4'))]
 ];
 return groups[({1:0,2:1,3:2})[i]??0];
}
const researchRefs=[
 [['energy-research'],['nova-reward','bh-dm-gain'],['nova-reward-factor'],['time-flow'],['orbit-speed'],['bh-dm-gain'],['bh-dm-gain'],['bh-power'],['bh-horizon'],['bh-active'],['energy-mass','bh-mass-effect'],['bh-origin-gain']],
 [['bh-spin-speed','bh-spin'],['bh-half-life','bh-radiation'],['energy-research'],['bh-dm-gain'],['bh-mass-growth'],['energy-research','bh-radiation-gain','bh-radiation'],['bh-dm-gain'],['bh-origin-gain'],['energy-research'],['bh-spin-speed','bh-spin'],['energy-research'],['bh-origin-gain']]
];
function researchBlock(i,j){
 const M=mass(),E=O().energyGroup('RESEARCH'),e=O().researchEnergy(i,j),a=T('SINGULARITY_COUNT'),en=x=>effect(e,x,E);
 const r1=[en(pow('(1+'+T('EARNED')+')','1.5')),[],effect(R(1,2,'NOVAGAIN'),'5',tx('SN_TERM_MULT')),effect(O().flowResearch(),'1.5',tx('SN_TIME_FLOW')),effect(R(1,4,'ORBIT_SPEED'),'1+\\log_{10}(1+'+a+')',tx('OR_FORMULA_TERMS_2')),[],effect(R(1,6,'DMGAIN'),'\\min(3,1+'+frac(a,'10')+')',T('DMGAIN')),effect(R(1,7,'POWER'),'2',power(),'+'),[],effect(R(1,9,'ACTIVE'),'20',T('ACTIVE'),'+'),[R(1,10,'MEF')+'=1.25',T('MEF')+'^{'+R(1,10,'MEF')+'}',tx('MAIN_ENERGY_OUTPUT')+'\\times '+pow(M,'0.25')],effect(R(1,11,'ORIGIN'),'2',T('ORIGIN'))];
 const r2=[effect(R(2,0,'SB'),'2',sb()),effect(R(2,1,'HALF'),'2',T('HALF')),en('10^8'),effect(R(2,3,'DMGAIN'),'2',T('DMGAIN')),effect(R(2,4,'MBONUS'),'1.25',T('MBONUS')),[...en('10^{12}'),...effect(R(2,5,'RADGAIN'),'3',T('RADGAIN'))],effect(R(2,6,'DMGAIN'),'4',T('DMGAIN')),effect(R(2,7,'ORIGIN'),'1.5',T('ORIGIN')),en('10^{20}'),effect(R(2,9,'SB'),'2',sb()),en(pow(M,'0.05')),effect(R(2,11,'ORIGIN'),'2',T('ORIGIN'))];
 const lines=[...(i===1?r1:r2)[j]],cost=OGBlackHoleData.costs[i-1][j],gate=OGBlackHoleData.gates[i-1][j];
 if(cost!=null)lines.push(tx('SN_TERM_COST')+'='+cost+'\\;'+T('DM'));
 if(gate!=null&&gate>0)lines.push(M+'\\ge10^{'+gate+'}');
 return item(t('BH_R'+i+'_'+j),lines,researchRefs[i-1][j],hasTranslation('BH_R'+i+'_E'+j)?t('BH_R'+i+'_E'+j):'',!hasTranslation('BH_R'+i+'_E'+j)?t('BH_UI_UNVERIFIED_EFFECT_NOT_APPLIED_TO_CALCULATIONS'):i===1&&[4,6].includes(j)?t('BH_F_COUNT_SCOPE_NOTE'):i===1&&j===10?t('BH_F_MASS_EXP_NOTE'):'');
}

const stageKeys=['BH_UI_UPGRADE_MILESTONE','BH_UI_RESEARCH_MILESTONE','BH_UI_RADIATION_MILESTONE','BH_UI_DARK_MATTER_2','BH_UI_ENERGY_1E10','BH_UI_SPIN_SPEED_2','BH_UI_ENERGY_1E15','BH_UI_ORIGIN_1_5'];
const stageTitle=i=>t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[i];
function stageBlock(i){
 const effects=[[],[],[],effect(stage(3,'DMGAIN'),'2',T('DMGAIN')),effect(O().stageEnergy(30),'10^{10}',O().energyGroup('ACCRETION')),effect(stage(5,'SB'),'2',sb()),effect(O().stageEnergy(65),'10^{15}',O().energyGroup('ACCRETION')),effect(stage(7,'ORIGIN'),'1.5',T('ORIGIN'))];
 const refs=[['bh-power','bh-swallowed'],['bh-dm-gain'],['bh-extension'],['bh-dm-gain'],['energy-accretion'],['bh-spin-speed'],['energy-accretion'],['bh-origin-gain']];
 return item(stageTitle(i),effects[i],refs[i],t(stageKeys[i])+' · '+t('BH_STAGE_UNLOCK_NOTE',{VALUE:'e'+OGBlackHole.milestones[i]}));
}
function trialRecommendation(i){
  const trial=OGBlackHoleData.trials[i],target=tx('BH_UI_ENERGY_TARGET'),recommended=tx('BH_TRIAL_RECOMMENDED_ENERGY'),peak=scope(tx('MAIN_MAX_ENERGY'),tx('BH_UI_SINGULARITY'));
  const conditions=[tx('BH_TRIAL_AVAILABLE_CONDITION'),peak+'\\ge '+recommended];
  if(trial.recommendationMass!=null)conditions.push(tx('BH_UI_PEAK_MASS')+'\\ge10^{'+trial.recommendationMass+'}');
  return {title:t('RESET_RECOMMENDED'),mainSectionLabel:t('RESET_RECOMMENDED'),named:true,mainStrict:true,mainAllLines:true,showDescription:false,
   lines:[recommended+'=10^{\\left\\lceil1.15\\times\\log_{10}('+target+')\\right\\rceil}=10^{'+trial.recommendationEnergy+'}',tx('RESET_RECOMMENDED')+':\\quad '+conditions.join('\\quad\\land\\quad ')]};
 }
 function trialEquations(i){
 const trial=OGBlackHoleData.trials[i],challenge=rule(i),bonus=reward(i);
 const attr=(link,label,key)=>link(tx(label),'combined|'+key),constant=value=>()=>value;
 const energy=link=>attr(link,'MAIN_ENERGY_OUTPUT','term:production'),p=link=>attr(link,'BH_F_POWER','term:power');
 const outside='\\quad('+tx('OF_OUTSIDE_CHALLENGE')+')';
 const rules=[
  [constant(challenge+'=0.1'),link=>attr(link,'SN_TIME_FLOW','clock:flow')+'\\times '+challenge,constant(challenge+'=1'+outside)],
  [constant(rule(1,'MBONUS')+'=0'),link=>attr(link,'BH_F_MBONUS','mass:growth-factor')+'\\times '+rule(1,'MBONUS'),constant(rule(1,'MEF')+'=0.5'),link=>attr(link,'BH_F_MEF','term:mass')+'^{'+rule(1,'MEF')+'}',constant(rule(1,'MBONUS')+'=1'+outside),constant(rule(1,'MEF')+'=1'+outside)],
  [constant(challenge+'=0'),link=>link(tx('ES_RESEARCH')+'_{'+tx('MAIN_ENERGY_OUTPUT')+'}','combined|term:research-energy')+'^{'+challenge+'}',constant(challenge+'=1'+outside)],
  [constant(challenge+'=0.9'),link=>scope(attr(link,'OR_TOTAL_MULTIPLIER','term:total'),'\\text{'+orbitName(0)+'}')+'^{'+challenge+'}',constant(challenge+'=1'+outside)],
  [constant(challenge+'=1'),link=>p(link)+'='+challenge+'\\quad('+tx('GAME_ACTIVE')+')']
 ];
 const rewards=[
  [constant(bonus+'=10^{10}'),link=>energy(link)+'\\times '+bonus],
  [constant(bonus+'=2'),link=>attr(link,'BH_F_DMGAIN','dark:multiplier')+'\\times '+bonus],
  [constant(bonus+'=10^{15}'),link=>energy(link)+'\\times '+bonus],
  [constant(bonus+'=1'),link=>p(link)+'+'+bonus],
  [constant(bonus+'=1.5'),link=>attr(link,'BH_F_ORIGIN','origin:multiplier')+'\\times '+bonus]
 ];
 return [constant(tx('BH_UI_ENERGY_TARGET')+'=10^{'+trial.goal+'}'),...rules[i],...rewards[i]];
}
function trialBlock(i){
 const trial=OGBlackHoleData.trials[i];
 return item(t(trial.name),trialEquations(i).map(build=>build(value=>value)),[],undefined);
}

const itemTitles={phase:'BH_F_G1','phase-flow':'BH_F_ACTIVE_FLOW',power:'BH_F_POWER',mass:'BH_UI_MASS','mass-effect':'BH_UI_MASS_ENERGY_MULTIPLIER',disk:'BH_UI_ACCRETION_DISK',photon:'BH_UI_PHOTON_SPHERE',tidal:'BH_UI_TIDAL_DISRUPTION',singularity:'BH_UI_SINGULARITY',horizon:'BH_UI_EVENT_HORIZON',spin:'BH_F_SPIN',extension:'BH_F_EXTENSION',radiation:'BH_UI_RADIATION',redefine:'BH_UI_REDEFINE'};
function itemBlocks(key){
 if(key.startsWith('stage:'))return [stageBlock(Number(key.split(':')[1]))];
 if(key.startsWith('trial:'))return [trialBlock(Number(key.split(':')[1])),trialRecommendation(Number(key.split(':')[1]))];
 const title=t(itemTitles[key]||'BH_F_G1'),p=power();
 const info={
  phase:[[],['bh-active','bh-sleep','bh-phase-flow'],t('BH_F_D1')],
  'phase-flow':[[],['bh-phase-flow','time-flow','bh-power'],t('BH_F_D1')],
  power:[[],['bh-power','bh-phase-flow','time-flow'],t('BH_F_D1')],
  mass:[[],['bh-mass-growth','bh-mass-effect','bh-power'],t('BH_F_D3')],
  'mass-effect':[[],['bh-mass-effect','energy-mass'],t('BH_F_D13')],
  singularity:[[],['bh-dm-gain','bh-horizon'],t('BH_F_D12')],
  horizon:[[],['bh-horizon'],t('BH_F_D14')],
  spin:[[],['bh-swallowed','bh-spin-speed','bh-spin','bh-spin-power','bh-power'],t('BH_F_D5')],
  extension:[[T('RADAFTER')+'=0'],['bh-extension','bh-active'],t('BH_F_D6')],
  radiation:[[],['bh-radiation','bh-radiation-gain','bh-half-life','bh-extension'],t('BH_F_D7')],
  redefine:[[T('REDEFINE')+'=10^3\\;'+T('DM')],[],t('BH_F_D8')]
 };
 const i=['disk','photon','tidal'].indexOf(key);
 if(i>=0){
  const lv=T(['DISK','PHOTON','TIDAL'][i]),symbol=up(i,['POWER','ACTIVE','SLEEP'][i]),v=[lv,'3\\times '+lv,pow('0.85',lv)][i],target=[p,T('ACTIVE'),T('SLEEP')][i];
  if(i===0)return [item(title,[tx('BH_UI_ACCRETION_DISK')+'_{'+tx('BH_F_POWER')+'}='+lv,tx('SN_TERM_COST')+'=2\\times '+pow('4',lv)+'\\;'+T('DM')],[],'',t('BH_F_D2'))];
  return [item(title,[...effect(symbol,v,target,i===2?'\\times':'+'),tx('SN_TERM_COST')+'='+['2','2','3'][i]+'\\times '+pow(i===0?'4':'3',lv)+'\\;'+T('DM')],[[ 'bh-power','bh-phase-flow'],['bh-active','bh-extension'],['bh-sleep']][i],'',t('BH_F_D2'))];
 }
 const x=info[key];return x?[item(title,x[0],x[1],'',x[2])]:references(1);
}
let selected=null,selectedGroup=1,selectedItem=safeStorage.getItem('og-bh-formula-item')||null;
try{const g=Number(safeStorage.getItem('og-bh-formula-group'));if(Number.isInteger(g)&&g>=0&&g<5)selectedGroup=g;const v=JSON.parse(safeStorage.getItem('og-bh-formula-selection')||'null');if(Array.isArray(v)&&[1,2].includes(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<12)selected=v}catch{}
globalThis.ogSelectBlackholeFormula=(i,j)=>{selected=[i,j];selectedItem=null;safeStorage.setItem('og-bh-formula-item','');safeStorage.setItem('og-bh-formula-selection',JSON.stringify(selected))};
globalThis.ogSelectBlackholeItem=key=>{selected=null;selectedItem=key;safeStorage.setItem('og-bh-formula-selection','null');safeStorage.setItem('og-bh-formula-item',key)};
globalThis.ogSelectBlackholeGroup=i=>{
 selectedGroup=i;safeStorage.setItem('og-bh-formula-group',String(i));
 if(i===3){globalThis.ogSelectBlackholeFormula(2,0);return}
 if(i===4){globalThis.ogSelectBlackholeItem('trial:0');return}
 selected=null;selectedItem=null;safeStorage.setItem('og-bh-formula-item','');safeStorage.setItem('og-bh-formula-selection','null');
};
globalThis.ogBlackholeSelectedItem=()=>selectedItem;
globalThis.ogCurrentBlackholeFormulaId=()=>selected?'IV|research:'+selected.join(':'):selectedItem?'IV|item:'+selectedItem:selectedGroup===0?null:selectedGroup===2?'combined|void-mechanism':'combined|mass';
const indexItem=(key,category,title)=>({id:'item:'+key,title,category,locate:['bh','item:'+key],get:()=>itemBlocks(key)});
globalThis.ogBlackholeFormulaGroups=()=>[
 {id:'current',title:t('FORMULA_CURRENT'),get:()=>selected?[researchBlock(...selected)]:selectedItem?itemBlocks(selectedItem):selectedGroup===0?[item(t('BH_F_G0'),[],[],t('BH_F_D0'))]:selectedGroup===3?[researchBlock(2,0)]:selectedGroup===4?[trialBlock(0),trialRecommendation(0)]:itemBlocks(selectedGroup===2?'spin':'mass')},
 ...['1','2','currency'].map((id,i)=>({id,title:t(i===2?'BH_F_CURRENCIES':'BH_F_G'+(i+1)),get:()=>references(i+1)})),
 ...['disk','photon','tidal'].map(k=>indexItem(k,'OF_INDEX_BH_UPGRADES',t(itemTitles[k]))),
 ...[1,2].flatMap(i=>Array.from({length:12},(_,j)=>({id:'research:'+i+':'+j,title:t('BH_R'+i+'_'+j),category:i===1?'OF_INDEX_BH_RESEARCH1':'OF_INDEX_BH_RESEARCH2',locate:['bh','node:'+i+':'+j],get:()=>[researchBlock(i,j)]}))),
 ...Array.from({length:8},(_,i)=>indexItem('stage:'+i,'OF_INDEX_BH_STAGES',stageTitle(i))),
 ...OGBlackHoleData.trials.map((trial,i)=>indexItem('trial:'+i,'OF_INDEX_BH_TRIALS',t(trial.name))),
 indexItem('redefine','OF_INDEX_BH_RESEARCH2',t('BH_UI_REDEFINE'))
];
const targets={POWER:'bh-power',ACTIVE:'bh-active',SLEEP:'bh-sleep',MEF:'bh-mass-effect',DMGAIN:'bh-dm-gain',ORIGIN:'bh-origin-gain',TOTAL:'bh-swallowed',SPIN:'bh-spin',SPINPOWER:'bh-spin-power',SB:'bh-spin-speed',RAD:'bh-radiation',EXTENSION:'bh-extension',RADGAIN:'bh-radiation-gain',HALF:'bh-half-life',HORIZON_CAP:'bh-horizon'};
const cardTargets={DISK:'item:disk',PHOTON:'item:photon',TIDAL:'item:tidal',MASS:'item:mass',DM:'item:singularity',CORES:'bhFeedCores',REDEFINE:'item:redefine'};
globalThis.ogBlackholeFormulaLinks=()=>Object.fromEntries([
 ...Object.entries(targets).map(([k,id])=>[t('BH_F_'+k),['ref',id]]),
 ...Object.entries(cardTargets).map(([k,v])=>[t('BH_F_'+k),['bh',v]]),
 ...['disk','photon','tidal'].map(k=>[t(itemTitles[k]),['bh','item:'+k]]),
 ...[1,2].flatMap(i=>Array.from({length:12},(_,j)=>[t('BH_R'+i+'_'+j),['bh','node:'+i+':'+j]])),
 ...OGBlackHoleData.trials.map((trial,i)=>[t(trial.name),['bh','item:trial:'+i]]),
 ...Array.from({length:8},(_,i)=>[stageTitle(i),['bh','item:stage:'+i]])
]);
globalThis.OGBlackholeFormulas=Object.freeze({references,researchBlock,itemBlocks,stageBlock,trialBlock,trialEquations,trialRecommendation});
})();
