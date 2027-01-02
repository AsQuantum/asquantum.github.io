/* III element prices, effects, anomaly equations and research formulas. */
(function(){
'use strict';
const els=OG_NOVA_ELEMENTS,name=e=>t(e.nameKey),tx=k=>'\\text{'+t(k)+'}',nf=(e,tail='')=>tail?'{\\text{'+name(e)+'}_{\\text{'+tail.trim()+'}}}':'\\text{'+name(e)+'}',levelTail=()=>t('SN_LEVEL_2');
const scoped=(symbol,key)=>nf(els.find(e=>e.symbol===symbol),t(key));
const rewardEffect=()=>scoped('Fe','SN_TERM_MULT');
function unlockCondition(e){
 const {anomalies,prerequisite,requiresSingularity,known}=OGSupernovaProgression.elementRequirements(e.symbol);
 if(!known)return null;
 const parts=[];
 if(requiresSingularity)parts.push(tx('BH_TOTAL_SINGULARITIES')+'\\ge 1');
 if(anomalies)parts.push(tx('SN_COMPLETED_ANOMALY_COUNT')+'\\ge '+anomalies);
 if(prerequisite){const parent=els.find(x=>x.symbol===prerequisite);parts.push('\\text{'+name(parent)+' ('+prerequisite+') Lv}\\ge 1');}
 return tx('SN_ELEMENT_UNLOCK_CONDITION')+'='+ (parts.length?parts.join('\\;\\land\\;'):tx('SN_NO_EXTRA_UNLOCK_CONDITION'));
}
function element(e){
  if(!e.formula)return [];
  const expr=(e.symbol==='Ni'?'\\max(1,R-39)^{0.5L}':e.symbol==='Si'?'\\begin{cases}10^{2L},&L>0\\\\0,&L=0\\end{cases}':e.formula).replace(/L/g,nf(e,levelTail())).replace(/Q/g,tx('SN_TERM_CORES')).replace(/A/g,tx('SN_TERM_ACH')).replace(/R/g,tx('SN_RECORD'));
  const effects=OGOrbitalFormulas.elementEffects(e.symbol),lines=effects.length?OGOrbitalFormulas.effectLines(effects):e.symbol==='Au'?[scoped('Au','BH_F_DMGAIN')+'='+expr,tx('BH_F_DMGAIN')+'\\times '+scoped('Au','BH_F_DMGAIN')]:e.symbol==='U'?[scoped('U','BH_F_MBONUS')+'='+expr,tx('BH_F_MBONUS')+'\\times '+scoped('U','BH_F_MBONUS')]:e.symbol==='Si'?[tx('SN_SILICON_START_DUST')+'='+expr]:e.symbol==='Fe'?[rewardEffect()+'='+expr,tx('SN_TERM_MULT')+'\\times '+rewardEffect()]:[expr];if(e.cost){const level=nf(e,levelTail()),price={He:'\\lfloor2\\times2.5^{'+level+'}\\rfloor',H:'5^{'+level+'}',C:'3\\times5^{'+level+'}',O:'\\lfloor10\\times2.5^{'+level+'}\\rfloor',K:'3\\times10^{22}\\times3^{'+level+'}',Ni:'10^{29}\\times4^{'+level+'}',Ar:'250\\times4^{'+level+'}',Li:'5\\times3^{'+level+'}',N:'8\\times3^{'+level+'}',Ne:'25\\times3^{'+level+'}',Na:'30\\times3^{'+level+'}',Mg:'40\\times3^{'+level+'}',Si:'80\\times4^{'+level+'}',S:'120\\times3^{'+level+'}',Cl:'4\\times10^{16}\\times3^{'+level+'}',Al:'5\\times10^8\\times4^{'+level+'}',Ca:'8\\times10^{34}\\times4^{'+level+'}',Fe:'20\\times8^{'+level+'}',Cu:'3\\times10^{38}\\times5^{'+level+'}',Ag:'10^4\\times5^{'+level+'}',Au:'10^5\\times6^{'+level+'}',U:'10^6\\times5^{'+level+'}'}[e.cost];if(price)lines.push(tx('SN_TERM_COST')+'='+price)}
 const {elementTex,elementLevel}=OGFormulaNotation,symbol=e.symbol;
 const unlock=unlockCondition(e);if(unlock)lines.push(unlock);
 if(symbol==='Au'||symbol==='Al'){
  const gold=symbol==='Au',key=gold?'MAIN_DARK_MULT':'SN_ORBIT_COST_GROWTH';
  return [tx(e.nameKey)+'_{'+tx(key)+'}='+(gold?'1+':'1-0.01\\times ')+elementLevel(symbol),...lines.filter(l=>l.startsWith(tx('SN_TERM_COST')+'=')||l.startsWith(tx('SN_ELEMENT_UNLOCK_CONDITION')+'=')).map(l=>elementTex(symbol,l))];
 }
 return lines.map(l=>elementTex(symbol,(symbol==='Cu'?l.replace(/\\min\(5,([^)]*)\)/g,'$1'):l).replaceAll(tx('SN_RECORD'),tx('MAIN_NOVA_RECORD_EXP'))));
}
// Model and display use the same relief constants. The elapsed challenge
// clock already contains the primordial time-flow multiplier.
function challengeGoalLine(initial=tx('MAIN_CHALLENGE_INITIAL_EXP'),age=tx('MAIN_CHALLENGE_MINUTES')+'_{'+tx('MAIN_CHALLENGE_SCOPE')+'}'){
 const m=SupernovaModel;
 return tx('SN_CHALLENGE_TARGET_ENERGY')+'='+initial+'\\times10^{-\\min('+m.challengeReliefMax+',\\max(0,'+age+'-'+(m.challengeReliefStart/60)+')'+(m.challengeReliefPerMinute===1?'':'\\times'+m.challengeReliefPerMinute)+')}';
}
function anomaly(i){
 const title=tx('SN_A'+i),rule=title+'_{'+tx('SN_CHALLENGE_PARAMETER')+'}',reward=title+'_{'+tx('SN_ANOMALY_REWARD')+'}';
 const well=tx('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),prod=tx('SN_ORBIT_PRODUCTION_MULTIPLIER'),cost=tx('SN_ORBIT_COST_GROWTH'),conj=tx('SN_SYZYGY_MULTIPLIER'),energy=tx('SN_ENERGY_PRODUCTION_MULTIPLIER'),flow=tx('SN_TIME_FLOW'),tier=tx('SN_TIER_BONUS_MULTIPLIER'),stars=tx('SN_OWNED_STARS');
 const rules=[
 [rule+'=0'],
 [rule+'=4'],
 [cost+'^{'+rule+'}',rule+'=2'],
 [rule+'=0'],
 [prod+'^{'+rule+'}',rule+'=0.75'],
 ['E\\cdot(1-'+rule+')^{\\Delta t}',rule+'=0.1'],
 ['1+(B_{\\mathrm{base}}-1)\\cdot'+rule,rule+'=0.5'],
 [rule+'=0']
 ];
 const rewards=[
 [well+'+'+reward,reward+'=0.03'],
 [prod+'\\cdot'+reward+'\\quad(1\\le i\\le4)',reward+'=2'],
 [cost+'^{'+reward+'}',reward+'=0.95'],
 [conj+'\\cdot'+reward,reward+'=2'],
 [energy+'^{'+reward+'}',reward+'=1.05'],
 [flow+'\\cdot'+reward,reward+'=1.2'],
 [tier+'+'+reward,reward+'=0.1'],
 [energy+'\\cdot'+reward,reward+'=1.2^{'+stars+'}']
 ];


 // The neutral state is part of the rule provider; item presentation
 // explicitly selects the active and reward equations.
 const normal=['1','\\infty','1','1','1','0','1','1'][i];
 return [...rules[i],rule+'='+normal+'\\quad('+tx('OF_OUTSIDE_CHALLENGE')+')',...rewards[i],tx('MAIN_CHALLENGE_INITIAL_EXP')+'=10^{'+SupernovaModel.goals[i]+'}'];
}
// A single III reference group, with only III-owned equations. Cross-era
// quantities (including time flow) are references to their canonical definitions.
function milestoneReferences(){
 const old=tx('SN_MILESTONE_PRE_RECORD'),now=tx('SN_MILESTONE_POST_RECORD');
 const m=e=>'\\text{'+t('SN_MILESTONE_PREFIX')+e+'}';
 const rows=[
  ['milestone-40',m(40)+'=['+now+'\\ge40]\\quad '+tx('SN_MILESTONE_BASIC_AUTO')+'='+m(40)+'\\quad '+tx('SN_MILESTONE_RETAIN_STARS')+'=['+old+'\\ge40]'],
  ['milestone-45',m(45)+'=['+now+'\\ge45]\\quad '+tx('SN_MILESTONE_NOVA_AUTO')+'='+m(45)],
  ['milestone-58',m(58)+'=['+now+'\\ge58]\\quad '+tx('SN_MILESTONE_KEEP_UPGRADES')+'='+m(58)],
  ['milestone-78',m(78)+'=['+now+'\\ge78]\\quad '+tx('SN_MILESTONE_ELEMENT_AUTO')+'='+m(78)],
  ['milestone-110',m(110)+'=['+now+'\\ge110]\\quad '+tx('OF_E110_DUST')+'=0.01'+m(110)],
  ['milestone-174',m(174)+'=['+now+'\\ge174]\\quad 2^{'+m(174)+'}'],
  ['milestone-206',m(206)+'=['+now+'\\ge206]\\quad '+tx('OF_E206_DUST')+'=0.1'+m(206)],
  ['milestone-270',m(270)+'=['+now+'\\ge270]\\quad 3^{'+m(270)+'}'],
  ['milestone-290',m(290)+'=['+now+'\\ge290]\\quad 2^{'+m(290)+'}']
 ];
 return {id:'snMilestoneFormula',title:t('SN_MILESTONES'),lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),named:true,note:t('SN_MILESTONE_ORDER_NOTE')};
}
function references(){
 const exp=tx('SN_TERM_CAP'),reward=tx('SN_TERM_REWARD'),factor=tx('SN_TERM_MULT'),record=tx('SN_RECORD');
 const flame=OGOrbitalFormulas.starEffects(35)[0].symbol;
 const phoenix=OGOrbitalFormulas.constellationFactor('Phoenix','OF_NOVA_CORES');
 const rows=[
  ['nova-reward',OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('cores','SN_MANUAL_NOVA'),h:OGFormulaNotation.effectiveRewardEnergy(),coefficient:'\\frac{1}{10}',cap:exp,multiplier:factor,exponent:'0.15',threshold:40})],
  ['nova-reward-factor',factor+'='+rewardEffect()+'\\times '+flame+'\\times '+phoenix+'\\times 2^{\\text{'+t('SN_MILESTONE_PREFIX')+'174}}\\times3^{\\text{'+t('SN_MILESTONE_PREFIX')+'270}}\\times2^{\\text{'+t('SN_MILESTONE_PREFIX')+'290}}\\times '+tx('BH_R1_2')+'_{'+tx('BH_F_NOVAGAIN')+'}'],
  ['nova-record',record+'_{\\text{'+t('SN_RECORD_NEW')+'}}=\\max('+record+'_{\\text{'+t('SN_RECORD_OLD')+'}},\\min(\\log_{10}'+tx('OR_FORMULA_TERMS_18')+'_{'+tx('SN_MANUAL_NOVA')+'}'+','+exp+'))'],
  ['nova-start-dust',tx('SN_RESET_DUST_AFTER')+'=\\max\\left(0.01\\times '+tx('SN_RESET_DUST_BEFORE')+','+tx('LATE_RELIC_EFFECT_initialDust')+' ,\\begin{cases}0,&'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'=0\\\\10^{2'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'},&'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'>0\\end{cases}\\right)'],
  ['nova-cap-growth',tx('SN_CAP_EXPONENT_GROWTH_MIN')+'=1.02\\times'+tx('OF_SIM_FLOW')],
  ['nova-cap',exp+'=\\max(50,\\min('+tx('SOURCE_GATE')+'_{'+tx('SOURCE_NEXT')+'},'+tx('SN_RAW_CAP_TERM')+'))'],
  ['nova-reserve',tx('SN_RESERVE_TERM')+'=\\min(16,\\max(0,'+tx('SN_RAW_CAP_TERM')+'-'+exp+'))']
 ];
 const rewardIds=new Set(['nova-reward','nova-reward-factor']),coreRows=rows.filter(r=>rewardIds.has(r[0])),progressRows=rows.filter(r=>!rewardIds.has(r[0]));
 return [{id:'snCoreFormula',title:t('SN_CORE_NOVA_FORMULAS'),lines:coreRows.map(r=>r[1]),refs:coreRows.map(r=>r[0]),named:false,note:t('SN_REWARD_MODEL_NOTE')},
 {id:'snRecordFormula',title:t('SN_NOVA_PROGRESS_FORMULAS'),lines:progressRows.map(r=>r[1]),refs:progressRows.map(r=>r[0]),named:false,note:t('SN_CAP_MODEL_NOTE')+' '+t('SN_RESET_DUST_NOTE')+' '+t('SN_NOVA_REFERENCE_NOTE')}];
}
function heavyDetail(symbol){
 const e=els.find(e=>e.symbol===symbol),title=name(e),n=tx(e.nameKey);
 const scoped=key=>n+'_{'+tx(key)+'}';
 const heat=()=>scoped('LATE_HEAT')+'=1.1';
 const lines={
  Nh:[heat(),tx('MAIN_AUTO_BURST')+':\\quad '+tx('BH_UI_RADIATION')+'\\ge1'],
  Fl:[scoped('LATE_ORIGIN')+'=2'],
  Mc:[heat()],
  Lv:[scoped('CF_RELIC_MAX_LEVEL')+'=+1',scoped('CF_RELIC_DISCOVERY_CAP')+'=12'],
  Ts:[heat(),scoped('MAIN_HEAVY_REROLL_COST')+'=50\\, '+tx('LATE_HEAT')],
  Og:[]
 }[symbol]||[];
 return {title,description:t('LATE_ELEMENT_'+symbol),lines,named:true,refs:lines.map((_,i)=>i===0?'viii-heavy-'+symbol:null)};
}
function detail(kind,id){
 if(kind==='element'&&els.some(e=>e.symbol===id&&e.category==='late'))return heavyDetail(id);
 if(kind==='anomaly'){
  const i=id;
  return {title:t('SN_A'+i),description:t('SN_ANOMALY_RULE')+' · '+t('SN_A'+i+'_RULE')+' / '+t('SN_ANOMALY_REWARD')+' · '+t('SN_A'+i+'_REWARD'),note:(i===7?t('OF_STARLESS_NEUTRAL_NOTE')+' ':'')+t('SN_CHALLENGE_CLOCK_NOTE'),lines:anomaly(i),related:OGOrbitalFormulas.related(OGOrbitalFormulas.anomalyRefs[i]||[]),named:false};
 }
 const e=els.find(e=>e.symbol===id);
 if(!e)return {title:t('FORMULA_CURRENT'),lines:[],named:false};
 const lines=element(e);
 return {title:name(e),description:e.effectKey?t(e.effectKey,e.effectParams):t('SN_PENDING_FORMULAS'),lines,related:OGOrbitalFormulas.related(OGOrbitalFormulas.elementRefs[e.symbol]||[]),named:['Au','Al'].includes(e.symbol)};
}

globalThis.OGNovaFormulas=Object.freeze({element,heavyDetail,anomaly,challengeGoalLine,references,detail,milestoneReferences});
})();
