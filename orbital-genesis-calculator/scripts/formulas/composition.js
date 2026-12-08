/* Composed formula catalogue. Paths are stable IDs; the existing era detail
 * providers remain the owners of their individual formulas. No simulation
 * state is mutated here. Late-era factors are explicitly preview-only. */
(function(){
'use strict';
const eras=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const tex=s=>'\\text{'+String(s).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
const path=(era,category,group,title)=>({era,category,group,title});
const up=(i)=>path('I','OF_INDEX_UPGRADES','upgrade:'+i,()=>upgradeName(i));
const star=i=>path('II','OF_INDEX_STARS','star'+i,()=>starName(i));
const con=k=>path('II','OF_INDEX_CONSTELLATIONS','group:'+k,()=>t(k));
const element=s=>path('III','OF_INDEX_ELEMENTS','element:'+s,()=>{const e=OG_NOVA_ELEMENTS.find(x=>x.symbol===s);return s+(e?' · '+t(e.nameKey):'')});
const anomaly=i=>path('III','OF_INDEX_ANOMALIES','anomaly:'+i,()=>t('SN_A'+i));
const research=(i,j)=>path('IV','OF_INDEX_BH_RESEARCH'+i,'research:'+i+':'+j,()=>t('BH_R'+i+'_'+j));
const trial=i=>path('IV','OF_INDEX_BH_TRIALS','item:trial:'+i,()=>t('BH_TRIAL_'+i));
const stage=i=>path('IV','OF_INDEX_BH_STAGES','item:stage:'+i,()=> 'e'+OGBlackHole.milestones[i]);
const tree=(g,i)=>path('V','LATE_ORIGIN_TREE','origin-tree:'+g+':'+i,()=>t('LATE_'+g+'_'+i));
const relic=i=>({...path('V','LATE_RELICS','relic:'+i,()=>t('LATE_RELIC_'+i)),effectId:'V|relic:'+i+'|'+(OGRelicEffects.data()[i][0]==='requirement'?'genesis-requirement':OGRelicEffects.data()[i][0])});
const constant=i=>path('VI','LATE_SINGLE_CONSTANTS','constant:'+i,()=>t('DB_CONSTANT_'+i+'_1'));
const combo=i=>path('VI','LATE_COMBINATIONS','combo:'+i,()=>t('DB_PAIR_CONSTANT_'+i+'_1'));
const distortion=i=>path('VI','LATE_DISTORTION','distortion:'+i,()=>debuffName(i));
const law=i=>path('VII','LATE_LAWS','law:'+i,()=>t('LATE_LAW_'+i));
const nature=i=>path('VI','LATE_NATURE','nature:'+i,()=>t('LATE_NATURE_'+i));
const object=(c,i)=>path('VI','LATE_CATALOG','object:'+c+':'+i,()=>t('LATE_OBJECT_'+c+'_'+i));
const catalogCategory=c=>path('VI','LATE_CATALOG','catalog:'+c,()=>t('LATE_CAT_'+c));
const set=i=>path('V','LATE_RELICS','relic-set:'+i,()=>t('LATE_RELIC_SET_'+i));
const probes=kind=>OGLateEraData.probeEffects.flatMap((v,i)=>v===kind?[path('VI','LATE_PROBE','probe:destination:'+i,()=>t('LATE_PROBE_'+i))]:[]);
const special=(era,group,title)=>path(era,'OF_MENU_COMMON',group,()=>t(title));
const veteran=()=>special('VI','primordial:veteran','CF_VETERAN_TITLE');
 const rewrite=r=>({...path('X','FV_TYPES','rewrite:'+r.id,()=>t('FV_COMPLETE_DECAY')),effectId:'X|rewrite:'+r.id+'|'+r.scope,effectScopeLabel:r.attribute,rule:'×'+r.factor});
 const rewritesFor=scope=>OGFalseVacuumData.rewrites.filter(r=>r.scope===scope).map(rewrite);
 const heatRewrites=()=>rewritesFor('heat');
const heavy=s=>path('VIII','LATE_SUPERHEAVY','heavy:'+s,()=>s+' · '+t('ELEMENT_'+s.toUpperCase()+'_NAME'));
const crown=i=>path('IX','LATE_CROWN_STAR','crown:reward:'+i,()=>t('LATE_E_REBIRTH_'+i));
const N=k=>tex(t(k));
 const vacuum=(i,scope)=>({...path('X','FV_TYPES','vacuum:'+i,()=>t('FV_'+i)),effectId:'X|vacuum:'+i+'|'+scope,
 effectScopeLabel:({'time-flow':'SN_TIME_FLOW','all-orbits':'GAME_ALL_ORBIT','heat':'LATE_HEAT','genesis-requirement':'LATE_REQUIREMENT','freeze-required-rung':'MAIN_FREEZE_REQUIRED','relic-max-level':'CF_RELIC_MAX_LEVEL','observation':'LATE_RELIC_EFFECT_observation'})[scope],
 rule:['freeze-required-rung','relic-max-level'].includes(scope)?'+0':'×1'});

const veteranRhs=()=> '1+\\frac{2}{1+\\left(\\frac{50}{'+N('CF_VETERAN_COUNT')+'}\\right)^3}';

const titleOf=s=>typeof s.title==='function'?s.title():t(s.title);
const fullPath=s=>[s.era,t(s.category),titleOf(s)].filter(Boolean).join(' - ');
const relicsFor=(...effects)=>OGRelicEffects.data().flatMap(([effect],i)=>effects.includes(effect)?[relic(i)]:[]);
const setsFor=(...effects)=>OGRelicEffects.sets().flatMap((items,i)=>items.some(([effect])=>effects.includes(effect))?[set(i)]:[]);
const milestone=x=>path('III','SN_MILESTONES','milestone-'+x,()=>t('SN_MILESTONE_PREFIX')+x);
const entries=()=>({
 output:[up(0),up(1),up(8),star(15),star(16),star(19),star(25),...['H','Ne','Ni','Cl'].map(element),anomaly(7),research(1,0),research(2,2),research(2,5),research(2,8),research(2,10),trial(0),trial(2),stage(4),stage(6)],
 allOrbit:[star(0),star(21),con('STAR_FORNAX')],
 revolution:[up(2),star(22),con('STAR_CLOCK'),element('O'),research(1,4)],
 clock:[star(28),element('Ar'),anomaly(5),research(1,3),special('IV','1','BH_F_POWER'),trial(0),veteran()],
 mass:[element('U'),research(2,4),trial(1)],
 overdrive:[up(3),star(3),star(7),element('Li'),element('K'),element('Cu'),anomaly(3)],
 well:[up(7),star(23),star(26),element('N'),anomaly(0)],
 tier:[up(4),star(18),element('Na'),anomaly(6)],
 conjunction:[up(5),star(1),star(2),star(4),star(5),star(6),con('STAR_LYRA'),element('He'),element('Mg'),element('S'),anomaly(3)],
 dust:[up(9),star(29),star(30),star(32),star(36),con('STAR_PHOENIX'),element('C')],
 dustExp:[star(20),element('Ca')],
 nova:[star(35),con('STAR_PHOENIX'),research(1,2)],
 lateOutput:[tree('ACCEL',0),...relicsFor('energy'),...setsFor('energy'),constant(1),...[[0,7],[1,4],[2,0],[3,0],[4,2]].map(([c,i])=>object(c,i))],
 lateAllOrbit:[crown(1),({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×(1+'+t('LATE_TOTAL_ORIGIN')+')^2'),effectId:'V|genesis:bonus|all-orbits'}),...[3,6,9,11].map(i=>tree('ACCEL',i)),path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:0',()=>t('LATE_REPEAT_A')),...relicsFor('allOrbit'),...setsFor('allOrbit'),...probes('orbit'),constant(0),catalogCategory(1),...[[1,0],[2,3],[4,3]].map(([c,i])=>object(c,i)),law(4),...[1,4,5].map(i=>vacuum(i,'all-orbits'))],
 lateRev:[tree('ACCEL',1),...relicsFor('orbitSpeed'),...setsFor('orbitSpeed','allOrbitSpeed'),constant(2),catalogCategory(2),...[[0,2],[2,2],[3,3],[4,1]].map(([c,i])=>object(c,i))],
 lateConj:[tree('ACCEL',8),...relicsFor('syzygy','syzygyCharge','syzygyDuration'),constant(6)],
 lateSpecific:[up(6),star(24),...relicsFor('innerSpeed','outerSpeed'),...[[1,1],[1,5],[1,6],[1,7],[2,4],[2,6]].map(([c,i])=>object(c,i))],
 lateTouch:[...relicsFor('click','autoClick','overdrive'),...setsFor('click','overdrive')],
 lateClock:[special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),relic(26),combo(1),distortion(2),nature(3),object(3,6),law(4),vacuum(0,'time-flow'),vacuum(3,'time-flow'),...rewritesFor('time-flow')],
 lateMass:[tree('ACCEL',2),relic(33),combo(5),distortion(6),nature(2),object(2,7)],
 latePower:[research(1,7),trial(3),trial(4),special('IV','item:disk','BH_UI_ACCRETION_DISK'),tree('ACCEL',10),relic(31),relic(35),set(5),object(0,3),distortion(5)],
 lateExponent:[distortion(1),distortion(4)],
});
const lateNote=()=>t('CF_LATE_NOTE');
function factorSections(kind){
 const a=entries(),roles=[];
 const add=(role,items)=>roles.push(...items.map(item=>({...item,role})));
 if(kind==='energy'){
  add('BASE',[special('I','orbEnergyFormula','OR_ENERGY_S')]);add('CLICK',[path('I','OF_INDEX_MECHANICS','mechanic:overdrive',()=>t('OR_OVERDRIVE'))]);add('WELL',[path('I','OF_INDEX_MECHANICS','mechanic:gravity',()=>t('OR_GRAVITY'))]);add('CONJ',[path('I','OF_INDEX_MECHANICS','mechanic:conjunction',()=>t('OR_SYZYGY'))]);add('CORE',[special('III','snCoreFormula','SN_CORES')]);add('MASS_EFFECT',[research(1,10),trial(1),distortion(4)]);
  add('ENERGY_ONLY',[...a.output,...a.lateOutput]);add('ALL_ORBIT',[...a.allOrbit,...a.lateAllOrbit]);add('CORE',[element('Ag')]);add('SPECIFIC',[anomaly(1)]);
  add('SPEED',[...a.revolution,...a.lateRev]);
  add('TIER',a.tier);add('DUST',a.dustExp);
  add('WELL',a.well);add('CLICK',[...a.overdrive,...a.lateTouch,object(3,5)]);
  add('CONJ',[...a.conjunction,...a.lateConj,object(1,3)]);
  add('CLOCK',[...a.clock,...a.lateClock]);
  add('MASS',[...a.mass,...a.lateMass]);
  add('POWER',a.latePower);add('EXP',[anomaly(4),trial(3),distortion(1)]);add('SPECIFIC',a.lateSpecific);
 }else if(kind==='clock'){
  add('CLOCK',[...a.clock,...a.lateClock]);
  add('POWER',a.latePower);
 }else if(kind==='mass'){
  add('CLOCK',[...a.clock,...a.lateClock]);add('MASS',[...a.mass,...a.lateMass]);add('POWER',a.latePower);
 }else if(kind==='cap'){
  add('CLOCK',[...a.clock,...a.lateClock]);add('POWER',a.latePower);add('BASE',[special('III','snRecordFormula','SN_NOVA_PROGRESS_FORMULAS')]);
 }else if(kind==='dust'){
  add('BASE',[special('I','orbRewardFormula','FORMULA_REWARD')]);
  add('REWARD',[...a.dust,...relicsFor('dust'),...setsFor('dust'),constant(3),object(0,6),object(1,2)]);add('PASSIVE',[con('STAR_PYXIS'),milestone(110),milestone(206),...relicsFor('passiveDust'),...setsFor('passiveDust')]);
 }else if(kind==='cores'){
  add('BASE',[special('III','snCoreFormula','SN_CORE_NOVA_FORMULAS'),special('III','snRecordFormula','SN_NOVA_PROGRESS_FORMULAS')]);
  add('REWARD',[...a.nova,element('Fe'),...[174,270,290].map(milestone),tree('ACCEL',4),...relicsFor('nova'),...setsFor('nova'),constant(4),catalogCategory(0),...probes('nova'),object(0,0),object(0,1),object(0,5),object(3,2),object(3,7)]);
 }else if(kind==='dark'){
  add('BASE',[special('IV','currency','BH_F_CURRENCIES')]);add('REWARD',[element('Au'),research(1,6),research(2,3),research(2,6),stage(3),trial(1),tree('ACCEL',5),...relicsFor('dark'),...setsFor('dark'),constant(5),catalogCategory(3),nature(6),...probes('dark'),object(2,1),object(4,0),object(4,6)]);
 }else if(kind==='origin'){
  add('BASE',[special('V','origin:reward','CF_ORIGIN_REWARD')]);add('REWARD',[research(1,11),research(2,7),research(2,11),stage(7),trial(4),tree('EXPLORE',9),tree('END',1),path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:1',()=>t('LATE_REPEAT_B')),...relicsFor('origin'),...setsFor('origin'),constant(7),nature(1),catalogCategory(4),object(0,4),object(4,4),object(4,7),law(1),heavy('Fl'),crown(0),special('VI','shards','CF_SHARDS')]);
 }else if(kind==='shards'){
  add('BASE',[special('VI','shards','CF_SHARDS')]);add('REWARD',[...Array.from({length:8},(_,i)=>distortion(i)),... [1,6].map(i=>path('VI','LATE_MULTI_TREE','tree:'+i,()=>t('LATE_MULTI_'+i))),path('VI','LATE_PROBE','probe:rank:0',()=>t('LATE_PROBE_RANK_0')),law(3)]);
 }else if(kind==='heat'){
  add('BASE',[special('VII','freeze:mechanics','LATE_FREEZE')]);add('REWARD',[tree('END',0),law(0),law(11),...['Nh','Mc','Ts'].map(heavy),...[0,2,5].map(i=>vacuum(i,'heat')),...heatRewrites()]);add('THRESHOLD',[law(5),law(10),vacuum(2,'freeze-required-rung')]);
 }
 const byKey=new Map();
 for(const item of roles){
  const key=item.era+'|'+item.group;
  if(!byKey.has(key))byKey.set(key,{...item,roles:[]});
  const row=byKey.get(key);if(!row.roles.includes(item.role))row.roles.push(item.role);
 }
 return eras.map(era=>({era,items:[...byKey.values()].filter(item=>item.era===era)}));
}
function factorEffect(item){
 if(item.rule!==undefined)return typeof item.rule==='function'?item.rule():item.rule;
 const g=item.group,era=item.era,L=t('CF_CURRENT_LEVEL');
 if(g==='primordial:veteran')return '1 + 2 / (1 + (50 / '+t('CF_VETERAN_COUNT')+')³)';
 if(g==='genesis:bonus')return item.roles.includes('CLOCK')?'√(1+min(1000, '+t('LATE_TOTAL_ORIGIN')+'))':t('LATE_FORMULA_GENESIS_BONUS_DESC');
 if(era==='V'&&g.startsWith('relic:')){
  const a=OGRelicEffects.data()[Number(g.split(':')[1])];if(!a)return '';
  const [effect,kind,n]=a,level=t('LATE_RELIC_LEVEL'),rule=kind==='pow10'?'×10^('+n+' × '+level+')':kind==='pow'||kind==='reduction'?'×'+n+'^'+level:kind==='addPercent'?'+'+n+'% × '+level:'+'+n+' × '+level+(kind==='seconds'?' s':'');
  return rule;
 }
 if(g==='origin-tree:END:0')return t('LATE_E_END_0');
 if(era==='V'&&g.startsWith('origin-tree:')){
  const [,kind,i]=g.split(':');return kind==='REPEAT'?'×'+OGOriginRepeat.items[Number(i)].bonus+'^'+L:t('LATE_E_'+kind+'_'+i);
 }
 if(era==='V'&&g.startsWith('relic-set:')){
  const i=Number(g.split(':')[1]),wanted=new Set(item.roles.flatMap(r=>({ENERGY:['energy','allOrbit'],ENERGY_ONLY:['energy'],ALL_ORBIT:['allOrbit'],SPEED:['orbitSpeed','allOrbitSpeed'],POWER:['power'],CLICK:['click','autoClick','overdrive'],CONJ:['syzygy','syzygyCharge','syzygyDuration'],MASS:['mass'],REWARD:['dust','nova','dark','origin'],PASSIVE:['passiveDust']})[r]||[]));
  const rules=OGRelicEffects.sets()[i]?.filter(([k])=>wanted.has(k))||[];
  return rules.length?rules.map(([k,observed])=>t('LATE_RELIC_EFFECT_'+k)+' '+observed).join(' · '):'';
 }
 if(era==='VI'&&g.startsWith('constant:')){const i=Number(g.split(':')[1]);return '×'+OGUniverseConstants.format(OGUniverseConstants.base[i])+'^'+t('GAME_CONSTANT_EXP')}
 if(era==='VI'&&g.startsWith('combo:')){const i=Number(g.split(':')[1]);return t('DB_PAIR_CONSTANT_'+i+'_2',{NUMBER_1:dbPairExtra[i]===.02?2:dbPairExtra[i]})}
 if(era==='VI'&&g.startsWith('distortion:')){const i=Number(g.split(':')[1]);return t('DB_LEVEL_RULE_'+i,{VALUE:['5% × '+L,'0.97^'+L,'0.85^'+L,'1 − 0.05 × '+L,'0.95^'+L,'2 × '+L,'0.85^'+L,'5% × '+L][i]})}
 if(era==='VI'&&g.startsWith('nature:'))return t('LATE_E_NATURE_'+g.split(':')[1]);
 if(era==='VI'&&g.startsWith('object:'))return t('LATE_E_OBJECT_'+g.split(':').slice(1).join('_'));
 if(era==='VI'&&g.startsWith('tree:'))return t('LATE_E_MULTI_'+g.split(':')[1]);
 if(era==='VI'&&g.startsWith('catalog:'))return t('LATE_CAT_EFFECT_'+g.split(':')[1]);
 if(era==='VII'&&g.startsWith('law:'))return t('LATE_E_LAW_'+g.split(':')[1]);
 if(era==='X'&&g.startsWith('vacuum:'))return t('FV_EFFECT_'+g.split(':')[1]);
 if(era==='VIII'&&g.startsWith('heavy:'))return t('LATE_ELEMENT_'+g.split(':')[1]);
 if(era==='IX'&&g.startsWith('crown:reward:'))return t('LATE_E_REBIRTH_'+g.split(':')[2]);
 const rules={
 'I|upgrade:0':'×2','I|upgrade:1':'×(1 + 0.02 × '+t('CF_PURCHASES')+')','I|upgrade:2':'×1.2','I|upgrade:3':'×3 · +0.1','I|upgrade:4':'+0.1','I|upgrade:5':'×0.75','I|upgrade:6':'×1.5','I|upgrade:7':'+0.01','I|upgrade:8':'×(1 + log₁₀('+t('STAR_ENERGY')+'))','I|upgrade:9':'×2',
 'II|star0':'×1.5','II|star1':'+2','II|star2':'×0.8','II|star3':'×10 / ×2','II|star4':'+4 s','II|star5':'+0.25','II|star6':'×2','II|star7':'+0.1 / ×0.5','II|star15':'×5','II|star16':'×min(10, 1 + '+t('SN_TIME')+'/60)','II|star18':'+0.1','II|star19':'×(1 + log₁₀(1 + '+t('CF_EARNED_DUST')+'))²','II|star20':'+0.1','II|star21':'×(1 + '+t('CF_STAR_COUNT')+'/25)','II|star22':'×1.25','II|star23':'+0.02','II|star24':'×2','II|star25':'×(1 + '+t('CF_WELL_LEVEL')+'/10)','II|star26':'+0.03','II|star28':'×1.25','II|star29':'×2','II|star30':'×min(5, 1 + '+t('CF_COLLAPSE_COUNT')+'/10)','II|star32':'×3','II|star35':'×2','II|star36':'×max(1, '+t('SN_RECORD')+' − 39)',
 'II|group:STAR_FORNAX':'×1.5','II|group:STAR_CLOCK':'×1.5','II|group:STAR_LYRA':'×1.5 / ×0.7','II|group:STAR_PHOENIX':'×2',
 'III|element:H':'×2^'+L,'III|element:He':'×(1 + 0.5 × '+L+')','III|element:Li':'+0.04 × '+L+' / ×0.85^'+L,'III|element:C':'×2^'+L,'III|element:N':'+0.01 × '+L,'III|element:O':'×(1 + 0.1 × '+L+')','III|element:Ne':'×(1 + 0.02 × '+L+')^'+t('SN_TERM_ACH'),'III|element:Na':'+0.02 × '+L,'III|element:Mg':'+2 s × '+L,'III|element:S':'×(1 − 0.08 × '+L+')','III|element:Ar':'×(1 + 0.05 × '+L+')','III|element:K':'+0.04 × '+L,'III|element:Ca':'+0.02 × '+L,'III|element:Ag':'×(1 + '+t('SN_CORES')+')^(0.1 × '+L+')','III|element:Ni':'×max(1, '+t('SN_RECORD')+' − 39)^(0.5 × '+L+')','III|element:Cl':'×(1 + '+L+')²','III|element:Cu':'+'+L+' / s','III|element:U':'×(1 + 0.1 × '+L+')','III|element:Fe':'×1.5^'+L,'III|element:Au':'×(1 + '+L+')',
 'III|anomaly:0':'+0.03','III|anomaly:1':'×2','III|anomaly:3':'×2 / 0','III|anomaly:4':'^1.05 / ^0.75','III|anomaly:5':'×1.2','III|anomaly:6':'+0.1 / ×0.5','III|anomaly:7':'×1.2^'+t('CF_STAR_COUNT'),
 'IV|research:1:2':'×5','IV|research:2:3':'×2','IV|research:2:6':'×4','IV|research:1:11':'×2','IV|research:2:7':'×1.5','IV|research:2:11':'×2','IV|item:stage:3':'×2','IV|item:stage:7':'×1.5','IV|research:1:7':'+2','IV|research:1:10':'^1.25','IV|item:trial:4':t('BH_F_POWER')+' = 1 · '+t('LATE_ORIGIN')+' ×1.5','IV|research:1:3':'×1.5','IV|research:1:4':'×(1 + log₁₀(1 + '+t('BH_UI_SINGULARITY')+'))','IV|research:2:4':'×1.25','IV|research:2:2':'×10^8','IV|research:2:5':'×10^12','IV|research:2:8':'×10^20','IV|research:2:10':'×10^(0.05 × '+t('CF_MASS_LOG')+')','IV|item:stage:4':'×10^10','IV|item:stage:6':'×10^15','IV|item:trial:0':'×0.1 / ×10^10','IV|item:trial:1':'×0 / ^0.5','IV|item:trial:2':'×10^15','IV|item:trial:3':'^0.9','IV|1':'×'+t('BH_F_POWER')
 };
 return rules[era+'|'+g]||'';
}
// Game vocabulary is the identity of a formula, rather than a generic factor letter.
const termKeys={total:'OR_TOTAL_MULTIPLIER',production:'GAME_ENERGY_PRODUCTION',all:'GAME_ALL_ORBIT',revolution:'GAME_REVOLUTION_SPEED',frequency:'OR_SOURCE_DISPLAY_FREQUENCY',tier:'ES_TIER',well:'OR_GRAVITY',conj:'GAME_SYZYGY_MULT',conjSpeed:'OR_FORMULA_TERMS_5',conjCharge:'GAME_SYZYGY_CHARGE',conjDuration:'GAME_SYZYGY_DURATION',overdrive:'OR_OVERDRIVE',overdriveLimit:'OF_OVERDRIVE_CAP',overdriveDecay:'OR_EFFECT_DECAY',pulse:'OR_CORE_PULSE_AUTO_CLICK',touch:'OR_TOUCH_ENERGY',auto:'LATE_RELIC_EFFECT_autoClick',dust:'OR_FORMULA_TERMS_10',core:'SN_CORE_BOOST',mass:'BH_F_MEF',specific:'GAME_SPECIFIC_OUTPUT',specificSpeed:'GAME_SPECIFIC_SPEED',chain:'CF_UPPER_ORBITS',exponents:'GAME_PRODUCTION_EXPONENT',power:'BH_F_POWER'};
const termName=id=>t(termKeys[id]);
const T=id=>tex(termName(id));
const row=(item,rule,condition='GAME_UNLOCKED')=>({...item,rule,condition});
const setRows=(...effects)=>OGRelicEffects.sets().flatMap((items,i)=>{
 const chosen=items.map(([effect,observed,base],j)=>({effect,observed,base,j})).filter(x=>effects.includes(x.effect));
 return chosen.map(({effect,observed,base,j})=>({...row(set(i),()=>base==null?observed:'×'+OGUniverseConstants.format(base)+'^'+t('LATE_EXPLORE_5'),()=>t('LATE_FORMULA_SET_COUNT')+' ≥ '+(2*(j+1))),...(base==null?{}:{effectId:'V|relic-set:'+i+'|set:'+j+':'+effect})}));
});
function termSections(items){
 return eras.map(era=>({era,items:items.filter(x=>x.era===era).map(x=>({...x,roles:x.roles||[]}))})).filter(x=>x.items.length);
}
function energyTerms(){
 const a=entries(),n=N,l=t('LATE_RELIC_LEVEL'),prod=n('GAME_PRODUCT'),sum=n('GAME_SUM');
 const term=(id,lines,items=[],operation='multiply',links=[])=>({id,title:termName(id),lines,factorSections:termSections(items),operation,links});
 return [
 term('total',[
 n('GAME_RAW_MULT')+'='+T('production')+'\\cdot'+T('all')+'\\cdot'+T('tier')+'\\cdot'+T('dust'),
 '\\qquad\\cdot'+T('core')+'\\cdot'+T('mass')+'\\cdot'+T('conj')+'\\cdot'+T('specific')+'_{1}',
 T('total')+'=\\frac{('+n('GAME_RAW_MULT')+'^{'+n('CF_HEAT_EXP')+'}\\cdot'+T('revolution')+')^{'+n('CF_TRIAL_EXP')+'}}{'+T('revolution')+'}'
 ],[],'definition',['production','all','tier','dust','core','mass','conj','specific','revolution','exponents']),
 term('production',[T('production')+'='+prod],[
 ...a.output.filter(x=>!['item:trial:0','item:trial:2','research:1:0'].includes(x.group)),
 row(research(1,0),'×(1 + '+t('BH_F_EARNED')+')^1.5'),
 row(trial(0),'×1e10','GAME_COMPLETED'),row(trial(2),'×1e15','GAME_COMPLETED'),
 tree('ACCEL',0),...relicsFor('energy'),...setRows('energy'),constant(1),...[[0,7],[1,4],[2,0],[3,0],[4,2]].map(([c,i])=>object(c,i))
 ]),
 term('all',[T('all')+'='+prod],[
 ...a.allOrbit,row(special('I','orbCommonFormula','ES_ACHIEVEMENT'),t('GAME_ACHIEVEMENT_INPUT'),'GAME_INPUT'),
 ({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×(1+'+t('LATE_TOTAL_ORIGIN')+')^2'),effectId:'V|genesis:bonus|all-orbits'}),...[3,6,9,11].map(i=>tree('ACCEL',i)),({...row(path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:0',()=>t('LATE_REPEAT_A')),()=> '×'+OGOriginRepeat.items[0].bonus+'^'+t('CF_CURRENT_LEVEL')),effectId:'V|origin-tree:REPEAT:0|all-orbits'}),
 ...relicsFor('allOrbit'),...setRows('allOrbit'),...probes('orbit').map(v=>row(v,'×10')),constant(0),catalogCategory(1),...[[1,0],[2,3],[4,3]].map(([c,i])=>object(c,i)),row(law(4),'×1e10'),crown(1),...[1,4,5].map(i=>vacuum(i,'all-orbits'))
 ]),
 term('revolution',[T('revolution')+'='+T('well')+'\\cdot'+T('conjSpeed')+'\\cdot'+T('overdrive')+'\\cdot'+prod],[
 ...a.revolution,tree('ACCEL',1),...relicsFor('orbitSpeed'),...setRows('orbitSpeed','allOrbitSpeed'),constant(2),catalogCategory(2),...[[0,2],[2,2],[3,3],[4,1]].map(([c,i])=>object(c,i))
 ],'multiply',['well','conjSpeed','overdrive']),
 term('frequency',[T('frequency')+'_{i}=\\frac{'+T('revolution')+'\\cdot'+T('specificSpeed')+'_{i}}{'+n('OR_FORMULA_TERMS_29')+'_{i}}\\cdot'+n('SN_TIME_FLOW'),n('OR_FORMULA_TERMS_29')+'=(1,2,3.5,5.5,8,11,15,20)\\,\\mathrm{s}'],[],'definition',['revolution','specificSpeed','clock']),
 term('tier',[n('OR_FORMULA_TERMS_8')+'=1+(1+'+sum+')\\cdot'+n('CF_TIER_CHALLENGE'),T('tier')+'_{i}='+n('OR_FORMULA_TERMS_8')+'^{\\lfloor '+n('OR_FORMULA_TERMS_27')+'_{i}/10\\rfloor}'],[...a.tier.filter(x=>x.group!=='anomaly:6'),row(anomaly(6),'+0.1','GAME_COMPLETED'),row(anomaly(6),'×0.5','GAME_ACTIVE')],'mixed'),
 term('well',[n('SN_GRAVITY_WELL_SPEED_PER_LEVEL')+'=0.06+'+sum,T('well')+'=1+'+n('SN_GRAVITY_WELL_SPEED_PER_LEVEL')+'\\cdot'+n('OR_FORMULA_TERMS_22')],[...a.well.filter(x=>x.group!=='anomaly:0'),row(anomaly(0),'+0.03','GAME_COMPLETED'),row(anomaly(0),'=1','GAME_ACTIVE')],'mixed'),
 term('conj',[T('conj')+'=1+('+n('GAME_FULL_SYZYGY')+'-1)\\cdot'+n('CF_CONJ_ACTIVE'),n('GAME_FULL_SYZYGY')+'=(3+'+sum+')\\cdot'+prod],[row(star(1),'+2'),row(star(6),'×2'),row(con('STAR_LYRA'),'×1.5'),element('He'),row(anomaly(3),'×2','GAME_COMPLETED'),row(tree('ACCEL',8),'×10'),...relicsFor('syzygy'),constant(6)],'mixed'),
 term('conjSpeed',[T('conjSpeed')+'=1+(0.25+'+sum+')\\cdot'+n('CF_CONJ_ACTIVE')],[star(5)],'add'),
 term('conjCharge',[T('conjCharge')+'=45\\,\\mathrm{s}\\cdot'+prod],[up(5),star(2),row(con('STAR_LYRA'),'×0.7'),element('S'),...relicsFor('syzygyCharge')]),
 term('conjDuration',[T('conjDuration')+'=8\\,\\mathrm{s}+'+sum],[star(4),element('Mg'),row(tree('ACCEL',8),'+10 s'),...relicsFor('syzygyDuration'),object(1,3)],'add'),
 term('overdrive',[T('overdrive')+'=1+\\min('+n('OF_OVERDRIVE_CHARGE')+','+T('overdriveLimit')+')',n('OF_OVERDRIVE_CHARGE')+'_{\\mathrm{next}}=\\min('+T('overdriveLimit')+',','\\quad\\max(0,'+n('OF_OVERDRIVE_CHARGE')+'-'+T('overdriveDecay')+'\\Delta t)+0.02\\cdot'+n('OF_TOUCH_EVENT_COUNT')+'\\cdot'+n('GAME_TOUCH_CHARGE')+')'],[row(star(3),'×2'),row(anomaly(3),'=1','GAME_ACTIVE')],'definition',['overdriveLimit','overdriveDecay','auto']),
 term('overdriveLimit',[T('overdriveLimit')+'=0.1+'+sum],[row(up(3),'+0.1'),row(star(7),'+0.1'),row(element('Li'),'+0.04 × '+t('CF_CURRENT_LEVEL')),element('K'),...relicsFor('overdrive'),...setRows('overdrive'),object(3,5)],'add'),
 term('overdriveDecay',[T('overdriveDecay')+'=0.05\\cdot'+prod],[row(star(7),'×0.5'),row(element('Li'),'×0.85^'+t('CF_CURRENT_LEVEL'))]),
 term('pulse',[T('pulse')+'=(1+'+T('auto')+'\\cdot'+T('touch')+')\\cdot'+n('SN_TIME_FLOW')],[],'definition',['auto','touch','clock']),
 term('touch',[T('touch')+'=\\max(1,0.005\\cdot'+n('OR_SOURCE_INTERNAL_SPARK_RATE')+')\\cdot'+prod],[row(up(3),'×3'),row(star(3),'×10'),...relicsFor('click'),...setRows('click')]),
 term('auto',[T('auto')+'='+sum],[row(element('Cu'),'min(5, '+t('CF_CURRENT_LEVEL')+')'),...relicsFor('autoClick')],'add'),
 term('dust',[T('dust')+'=(1+'+n('STAR_DUST')+')^{0.5+'+sum+'}'],[star(20),element('Ca')],'add'),
 term('core',[T('core')+'=(1+'+n('SN_TERM_CORES')+')^{0.3+'+sum+'}'],[row(element('Ag'),'+0.1 × '+t('CF_CURRENT_LEVEL'))],'add'),
 term('mass',[T('mass')+'=10^{'+n('BH_F_M')+'\\cdot'+prod+'}'],[research(1,10),row(trial(1),'×0.5','GAME_ACTIVE'),row(distortion(4),'×0.95^'+t('CF_CURRENT_LEVEL'))]),
 term('specific',[T('specific')+'_{i}='+prod],[row(anomaly(1),'×2 · '+t('GAME_FIRST_FOUR'),'GAME_COMPLETED'),...[[1,1],[1,6],[1,7],[2,6]].map(([c,i])=>object(c,i))]),
 term('specificSpeed',[T('specificSpeed')+'_{i}='+prod],[row(up(6),'×1.5 · '+t('GAME_ORBITS_5_8')),row(star(24),'×2 · '+t('GAME_ORBITS_7_8')),...relicsFor('innerSpeed','outerSpeed'),object(1,5),object(2,4)]),
 term('exponents',[n('CF_HEAT_EXP')+'=1+0.05\\cdot'+n('GAME_HEAT_DONE'),n('CF_TRIAL_EXP')+'='+prod],[row(anomaly(4),'×0.75','GAME_ACTIVE'),row(anomaly(4),'^1.05','GAME_COMPLETED'),row(trial(3),'×0.9','GAME_ACTIVE'),row(distortion(1),'×0.97^'+t('CF_CURRENT_LEVEL'))],'mixed'),
 term('chain',[n('CF_ORBIT_RATE')+'_{i}=\\frac{'+n('OR_FORMULA_TERMS_28')+'_{i}}{'+n('OR_FORMULA_TERMS_29')+'_{i}}\\cdot'+n('SN_TIME_FLOW'),'\\qquad\\cdot('+T('all')+'\\cdot'+T('tier')+'_{i}\\cdot'+T('revolution')+'\\cdot'+T('specificSpeed')+'_{i}\\cdot'+T('specific')+'_{i})^{'+n('CF_ORBIT_CHALLENGE_EXP')+'}',n('OF_PER_TURN')+'_{i}=\\frac{'+n('CF_ORBIT_RATE')+'_{i}}{'+T('frequency')+'_{i}}'],[],'definition',['all','tier','revolution','specificSpeed','specific','frequency','clock'])
 ];
}
const originalTime=()=>N('OR_FORMULA_TERMS_26');
const activeTermIds=()=>energyTerms().filter(v=>v.id!=='exponents').map(v=>v.id).concat('power','clock');
function formulaRows(title,base,items,refs=[]){
 return {title,base,sections:termSections(items),refs};
}
function flatten(sections){return (sections||[]).flatMap(x=>x.items)}
function termReference(id,era='I'){
 return {era,category:'',group:'term:'+id,title:()=>termName(id),term:id,rule:()=>'',roles:[]};
}
function conjunctionActiveLine(id,format=(value,item)=>value){
 const terms=energyTerms(),items=terms.find(x=>x.id===id).factorSections.flatMap(sec=>sec.items);
 const name=x=>typeof x.title==='function'?x.title():t(x.title),x=z=>format(tex(name(z)),z);
 if(id==='conjSpeed')return T('conjSpeed')+'=1.25'+items.map(z=>'+'+x(z)).join('');
 const add=items.filter(x=>factorEffect(x).startsWith('+')),mul=items.filter(x=>!add.includes(x));
 return T('conj')+'=(3'+add.map(z=>'+'+x(z)).join('')+')'+mul.map(z=>'\\times '+x(z)+(z.condition==='GAME_COMPLETED'?'_{'+N('SN_ANOMALY_REWARD')+'}':'')).join('');
}
function conjunctionActiveLines(){return ['conj','conjSpeed'].map(id=>conjunctionActiveLine(id))}
function flatTerm(v){
 const n=N,id=v.id,items=flatten(v.factorSections),find=(g)=>items.find(x=>x.group===g);
 const normal=items.filter(x=>x.condition!=='GAME_ACTIVE'),active=items.filter(x=>x.condition==='GAME_ACTIVE');
 const out={title:v.title,named:true,refs:['cf-term-'+id],lines:[],equations:[],links:[]};
 const eq=(title,base,rows)=>out.equations.push(formulaRows(title,base,rows));
 const name=T(id),L=n('CF_CURRENT_LEVEL'),nameOf=x=>tex(titleOf(x));
 const plusNames=rows=>rows.map(nameOf).join('+');
 const timesNames=rows=>rows.map(nameOf).join('\\times ');
 switch(id){
 case 'production':case 'all':case 'specific':case 'specificSpeed':
  eq(v.title,'1',items);break;
 case 'revolution':
  eq(v.title,'1',[termReference('well'),termReference('conjSpeed'),termReference('overdrive'),...items]);break;
 case 'total':{
  // Preserve the actual order: heat-death reward acts before speed, trial
  // power after it, and the display multiplier divides out revolution speed.
  const factors=['production','all','tier','dust','core','mass','conj','specific'];
  // Use a multiline fraction with the whole product in its numerator.
  out.lines=[name+'=\\frac{\\left[\\left(\\begin{gathered}'+factors.slice(0,4).map(T).join('\\times ')+'\\\\\\times '+factors.slice(4).map(x=>T(x)+(x==='specific'?'_1':'')).join('\\times ')+'\\end{gathered}\\right)^{'+n('CF_HEAT_EXP')+'}\\times'+T('revolution')+'\\right]^{'+n('CF_TRIAL_EXP')+'}}{'+T('revolution')+'}',
  n('CF_HEAT_EXP')+'=\\begin{cases}1.05&'+tex(t('SN_A4')+' · '+t('GAME_COMPLETED'))+'\\\\1&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}',
  n('CF_TRIAL_EXP')+'=\\begin{cases}0.75&'+tex(t('SN_A4')+' · '+t('GAME_ACTIVE'))+'\\\\0.9&'+tex(t('BH_TRIAL_3')+' · '+t('GAME_ACTIVE'))+'\\\\1&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'];
  out.conditions=[row(anomaly(4),'^1.05','GAME_COMPLETED'),row(anomaly(4),'^0.75','GAME_ACTIVE'),row(trial(3),'^0.9','GAME_ACTIVE'),row(distortion(1),'×0.97^'+t('CF_CURRENT_LEVEL'))];
  out.links=factors.concat('revolution');break;}
 case 'frequency':
  out.lines=[name+'_{i}=\\frac{'+T('revolution')+'\\times'+T('specificSpeed')+'_{i}}{'+n('OR_FORMULA_TERMS_29')+'_{i}}\\times'+n('SN_TIME_FLOW'),n('OR_FORMULA_TERMS_29')+'=(1,2,3.5,5.5,8,11,15,20)\\,\\mathrm{s}'];out.links=['revolution','specificSpeed','clock'];break;
 case 'tier':
  out.lines=[name+'_{i}='+n('OR_FORMULA_TERMS_8')+'^{\\lfloor '+n('OR_FORMULA_TERMS_27')+'_{i}/10\\rfloor}',
   n('OR_FORMULA_TERMS_8')+'=1+(1+'+plusNames(normal)+')'+ '\\times\\begin{cases}0.5&'+tex(t('SN_A6'))+'\\\\1&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'];
  out.conditions=items;break;
 case 'well':
  out.lines=[name+'=1+'+n('SN_GRAVITY_WELL_SPEED_PER_LEVEL')+'\\times'+n('OR_FORMULA_TERMS_22')];
  eq(t('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'0.06',normal);out.conditions=active;break;
 case 'conj':{
  const add=items.filter(x=>factorEffect(x).startsWith('+')),mul=items.filter(x=>!add.includes(x));
  out.lines=[name+'=1\\quad('+n('OR_SOURCE_OTHERWISE')+')'];
  eq(v.title,'(3 + '+add.map(x=>titleOf(x)).join(' + ')+')',mul);out.conditions=add;break;}
 case 'conjSpeed':
  out.lines=[name+'=\\begin{cases}'+conjunctionActiveLines()[1].split('=')[1]+'&'+n('CF_CONJ_ACTIVE')+'\\\\1&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'];out.conditions=items;break;
 case 'conjCharge':eq(v.title,'45 s',items);break;
 case 'conjDuration':eq(v.title,'8 s',items);break;
 case 'overdrive':
  out.lines=v.lines;out.conditions=items;out.links=['overdriveLimit','overdriveDecay','auto'];break;
 case 'overdriveLimit':eq(v.title,'0.1',items);break;
 case 'overdriveDecay':eq(v.title,'0.05',items);break;
 case 'pulse':
  out.lines=[name+'=(1+'+T('auto')+'\\times'+T('touch')+')\\times'+n('SN_TIME_FLOW')];out.links=['auto','touch','clock'];break;
 case 'touch':
  out.lines=[name+'=\\max\\left(1,0.005\\times'+n('OR_SOURCE_SPARK_COUNT')+'\\times'+T('total')+'\\times'+T('revolution')+'\\right)'];
  // Continue the same equation with the unlocked touch factors.
  eq('', '',items);out.links=['total','revolution'];break;
 case 'auto':eq(v.title,'0',items.map(x=>row(x,x.group==='element:Cu'?'+min(5, '+t('CF_CURRENT_LEVEL')+')':factorEffect(x),x.condition)));break;
 case 'dust':case 'core':
  out.lines=[name+'=(1+'+n(id==='dust'?'STAR_DUST':'SN_TERM_CORES')+')^{'+(id==='dust'?'0.5':'0.3')+'+'+plusNames(items)+'}'];out.conditions=items;break;
 case 'mass':
  out.lines=[name+'=10^{'+n('BH_F_M')+'\\times'+n('CF_MASS_EFFECT_EXP')+'}'];
  eq(t('CF_MASS_EFFECT_EXP'),'1',items.map(x=>x.group==='research:1:10'?row(x,'×1.25'):x));break;
 case 'chain':out.lines=v.lines;out.links=v.links;break;
 case 'power':eq(v.title,'3',normal);out.conditions=active;out.lines=[name+'\\ge1'];break;
 default:out.lines=v.lines;out.conditions=items;
 }
 return out;
}
function energyLine({spark=N('OR_SOURCE_SPARK_COUNT'),total=T('total'),frequency=T('frequency')+'_{1}',pulse=T('pulse')}={}){
 return N('OR_ENERGY_S')+'='+spark+'\\times'+total+'\\times'+frequency+'+'+pulse;
}
function energy(){
 const n=N;
 return {title:t('OR_ENERGY_S'),named:true,lines:[
 energyLine({pulse:''}).slice(0,-1),
 '\\qquad+'+T('pulse')
 ],refs:['cf-energy'],termIds:['total','frequency','pulse','clock'],links:['production','all','revolution','tier','well','conj','overdrive','touch','chain']};
}
function clock(){
 const n=N,a=entries();
 return {title:t('SN_TIME_FLOW'),named:true,lines:[
 n('BH_F_EFFECTIVE_TIME')+'='+n('SN_TIME_FLOW')+'\\cdot'+originalTime(),
 n('CF_PHASE_TIME')+'='+originalTime()
 ],refs:['cf-clock'],factorOperation:'multiply',factorSections:termSections([
 ...a.clock.filter(x=>!['primordial:veteran','item:trial:0','1'].includes(x.group)),
 row(special('IV','1','BH_F_POWER'),'×'+t('BH_F_POWER'),'GAME_ACTIVE_PHASE'),row(trial(0),'×0.1','GAME_ACTIVE'),
 ...a.lateClock.filter(x=>!['law:4','genesis:bonus'].includes(x.group)),({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×√(1+min(1000, '+t('LATE_TOTAL_ORIGIN')+'))'),effectId:'V|genesis:bonus|time-flow'}),row(law(4),'×1.25')
 ]),dependencies:[{id:'power',title:t('BH_F_POWER'),operation:'mixed',lines:[n('BH_F_POWER')+'=\\max(1,3+'+n('GAME_SUM')+')',n('BH_F_POWER')+'=1\\quad'+n('GAME_POWER_OVERRIDE')],factorSections:termSections([row(special('IV','item:disk','BH_F_DISK'),()=> '+'+t('CF_CURRENT_LEVEL')),row(special('IV','1','BH_F_SPIN'),()=> '+4 × '+t('BH_F_SPIN')),row(research(1,7),'+2'),row(trial(3),'+1','GAME_COMPLETED'),row(tree('ACCEL',10),'+3'),...relicsFor('power'),...setRows('power'),row(object(0,3),'+1'),row(distortion(5),'−2 × '+t('CF_CURRENT_LEVEL')),row(trial(4),'=1','GAME_ACTIVE')])}],termLinks:['power'],sourceLists:[{title:t('OR_FORMULA_TERMS_26'),operation:'definition',sections:termSections([row(veteran(),()=> '1 + 2 / (1 + (50 / '+t('CF_VETERAN_COUNT')+')³)','GAME_INPUT')])}],note:t('GAME_STATIC_SCOPE')};
}
function mass(){
 return {title:t('CF_MASS'),named:true,description:t('CF_MASS_DESC'),lines:[
 N('CF_MASS_LOG')+'=\\log_{10}('+N('BH_UI_MASS')+')',
 N('CF_MASS_GAIN')+'=\\frac{0.00021}{\\ln10}\\cdot'+N('CF_ACTIVE_FLAG')+'\\cdot'+N('BH_F_EFFECTIVE_TIME')+'\\cdot'+N('BH_F_MBONUS')+'\\cdot'+N('CF_DELTA_TIME'),
 N('CF_MASS_NEXT')+'='+N('CF_MASS_LOG')+'+'+N('CF_MASS_GAIN'),N('CF_DELTA_TIME')+'=0.05/'+originalTime()
 ],refs:['cf-mass'],sourceLists:[{title:t('BH_F_MBONUS'),operation:'multiply',sections:termSections([element('U'),research(2,4),row(trial(1),'×0','GAME_ACTIVE'),...entries().lateMass])}],related:[{ref:'cf-clock',label:t('SN_TIME_FLOW')},{ref:'bh-power',label:t('BH_F_POWER')}],note:t('CF_MASS_NOTE')};
}
function outputGroup(id,key,lines,sections,note='CF_REWARD_NOTE'){
 return {id,title:t(key),get:()=>{
 const title=t(key),all=sections(),byRole={};
 for(const {items} of all)for(const item of items)for(const role of item.roles)if(role!=='BASE')(byRole[role]??=[]).push({...item,roles:[role]});
 const name=id==='cores'?t('SN_TERM_MULT'):id==='dark'?t('BH_UI_DARK_MATTER_GAIN'):id==='origin'?t('BH_UI_ORIGIN_GAIN'):t('GAME_GAIN_MULT',{NAME:title});
 let sourceLists=Object.entries(byRole).map(([role,items])=>({title:role==='REWARD'?name:role==='PASSIVE'?t('CF_PASSIVE_FRACTION'):t('CF_FACTOR_'+role),operation:['PASSIVE','THRESHOLD','POWER'].includes(role)?'add':role==='CLOCK'?'definition':'multiply',sections:termSections(items)}));
 const rewardEffect={dust:'dust',cores:'nova',dark:'dark',origin:'origin'}[id];
 if(rewardEffect)sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.flatMap(v=>{
  if(!v.group.startsWith('relic-set:'))return [v];
  const effect=x.operation==='add'?'passiveDust':rewardEffect;
  return setRows(effect).filter(r=>r.group===v.group).map(r=>({...r,roles:v.roles}));
 })})).filter(sec=>sec.items.length)}));
 if(id==='cap')sourceLists=[];
 if(id==='shards')sourceLists=[{title:t('CF_DIST_REWARD_MULT'),operation:'multiply',sections:termSections([row(path('VI','LATE_MULTI_TREE','tree:1',()=>t('LATE_MULTI_1')),'×1.25'),row(path('VI','LATE_MULTI_TREE','tree:6',()=>t('LATE_MULTI_6')),'×1.5'),row(path('VI','LATE_PROBE','probe:rank:0',()=>t('LATE_PROBE_RANK_0')),'×1.12'),row(law(3),'×1.5')])}];
 if(id==='heat')sourceLists=sourceLists.map(x=>({...x,title:x.operation==='multiply'?t('LATE_HEAT_PER_RUNG'):t('LATE_REQUIRED_RUNG'),sections:x.operation==='add'?termSections([row(law(5),'−2'),row(law(10),'−3'),vacuum(2,'freeze-required-rung')]):termSections([row(tree('END',0),'×2'),row(law(0),'×2'),row(law(11),'×3'),...['Nh','Mc','Ts'].map(v=>row(heavy(v),'×1.1')),...[0,2,5].map(i=>vacuum(i,'heat')),...heatRewrites()])}));
 if(id==='dark')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.filter(v=>!['element:Au','research:1:6'].includes(v.group)).map(v=>v.group==='item:trial:1'?row(v,'×2','GAME_COMPLETED'):v.group.startsWith('probe:destination:')?row(v,'×1.7'):v)})).filter(sec=>sec.items.length)}));
 if(id==='cores')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group.startsWith('probe:destination:')?row(v,'×1000'):v.group.startsWith('milestone-')?row(v,({'milestone-174':'×2','milestone-270':'×3','milestone-290':'×2'})[v.group]):v)}))}));
 if(id==='origin')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group==='shards'?row(v,()=> '×(1 + 0.3 × '+t('CF_DIST_REWARD_MULT')+' × '+t('CF_DIST_LEVEL_SUM')+')'):v.group==='item:trial:4'?row(v,'×1.5','GAME_COMPLETED'):v.group==='heavy:Fl'?row(v,'×2'):v)}))}));
 if(id==='dust')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group==='group:STAR_PYXIS'?row(v,'+1%'):v.group==='milestone-110'?row(v,'+1%'):v.group==='milestone-206'?row(v,'+10%'):v)}))}));
 return [{title,named:true,lines:lines().map(x=>x.replaceAll(N('CF_REWARD_MULT'),tex(name))),refs:['cf-'+id],sourceLists,related:id==='cap'?[{ref:'cf-clock',label:t('SN_TIME_FLOW')}]:id==='shards'||id==='origin'?[{ref:'vi-shards',label:t('CF_SHARDS')}]:[],note:t(note)}];
 }};
}
function flatRoot(id,b){
 const out={...b,equations:[],links:[],conditions:[]};
 delete out.dependencies;delete out.termLinks;delete out.factorSections;delete out.sourceLists;delete out.factorOperation;
 if(id==='clock'){
  out.equations.push(formulaRows(t('SN_TIME_FLOW'),'1',flatten(b.factorSections).map(x=>x.group==='1'?{...termReference('power','IV'),condition:'GAME_ACTIVE_PHASE'}:x)));
  out.equations.push(formulaRows(t('OR_FORMULA_TERMS_26'),'',[row(veteran(),()=> '1 + 2 / (1 + (50 / '+t('CF_VETERAN_COUNT')+')³)','GAME_PRIMORDIAL')]));
  // Primordial flow is a separate clock, not a generic base variable.
  out.lines=[N('BH_F_EFFECTIVE_TIME')+'='+N('SN_TIME_FLOW')+'\\times'+originalTime()];
  out.links=['power'];out.conditions=[row(veteran(),'1','GAME_NORMAL_UNIVERSE')];
 }else{
  for(const list of b.sourceLists||[]){
   const base=list.operation==='add'?(id==='heat'?'60':'0'):'1';
   out.equations.push(formulaRows(list.title,base,flatten(list.sections)));
  }
  // The continuation equation is already rendered by its named source rows.
  out.lines=(b.lines||[]).filter(x=>!x.includes(N('GAME_PRODUCT'))&&!x.includes(N('GAME_SUM')));
  if(id==='mass')out.links=['clock','power'];if(id==='cap')out.links=['clock'];if(id==='dark')out.conditions=[row(research(1,6),'×min(3, 1 + '+t('CF_SINGULARITY_COUNT')+' / 10)')];
 }
 // Keep evidence in the research docs rather than adding boilerplate to each equation.
 delete out.note;delete out.description;
 return out;
}
function combinedGroups(){
 const n=N;
 const all=[
 {id:'energy',title:t('CF_ENERGY'),get:()=>[energy()]},
 {id:'mass',title:t('CF_MASS'),get:()=>[flatRoot('mass',mass())]},
 {id:'clock',title:t('CF_CLOCK'),get:()=>[flatRoot('clock',clock())]},
 outputGroup('cap','CF_CAP_GROWTH',()=>[
 n('CF_CAP_RAW')+'=\\min(306,'+n('CF_NEXT_GATE')+'+16,'+n('CF_CAP_START')+'+1.02\\cdot'+n('BH_F_EFFECTIVE_TIME')+'\\cdot'+n('CF_ELAPSED_MIN')+')',
 n('SN_CAP')+'=\\min('+n('CF_NEXT_GATE')+','+n('CF_CAP_RAW')+')',
 n('CF_CAP_RESERVE')+'=\\max(0,'+n('CF_CAP_RAW')+'-'+n('SN_CAP')+')',
 n('SN_RECORD')+'_{\\mathrm{next}}=\\max('+n('SN_RECORD')+',\\min(\\log_{10}'+n('CF_PEAK_ENERGY')+','+n('SN_CAP')+'))'
 ],()=>factorSections('cap'),'SN_CAP_MODEL_NOTE'),
 outputGroup('dust','CF_DUST_GAIN',()=>[
 n('CF_DUST_GAIN')+'=\\lfloor(\\frac{'+n('CF_PEAK_ENERGY')+'}{10^{12}})^{0.12}\\cdot'+n('CF_REWARD_MULT')+'\\rfloor',
 n('CF_DUST_GAIN')+'=0\\quad('+n('CF_PEAK_ENERGY')+'<10^{12})',
 n('CF_PASSIVE_DUST')+'='+n('CF_DUST_GAIN')+'\\cdot'+n('CF_PASSIVE_FRACTION')
 ],()=>factorSections('dust'),'CF_DUST_NOTE'),
 outputGroup('cores','CF_CORE_GAIN',()=>[
 n('SN_TERM_REWARD')+'=\\lfloor10^{0.15(\\min(\\log_{10}'+n('CF_PEAK_ENERGY')+','+n('SN_CAP')+')-40)}\\cdot'+n('CF_REWARD_MULT')+'\\cdot'+n('CF_CAP_EXCESS')+'\\rfloor',
 n('CF_CAP_EXCESS')+'=1+0.1\\max(0,\\log_{10}'+n('CF_PEAK_ENERGY')+'-'+n('SN_CAP')+')',
 n('SN_TERM_REWARD')+'=0\\quad('+n('CF_PEAK_ENERGY')+'<10^{40}\\lor '+n('SN_CAP')+'<40)'
 ],()=>factorSections('cores'),'SN_REWARD_MODEL_NOTE'),
 outputGroup('dark','CF_DARK_GAIN',()=>[
 n('CF_DARK_GAIN')+'=\\lfloor3\\cdot'+n('CF_HORIZON_RATIO')+'^3\\cdot(1+'+n('CF_GOLD_LEVEL')+')\\cdot'+n('CF_REWARD_MULT')+'\\cdot'+n('CF_RESIDUE_MULT')+'\\rfloor',
 n('CF_HORIZON_RATIO')+'=\\begin{cases}1&'+n('CF_BEFORE_HORIZON')+'\\\\\\frac{\\log_{10}'+n('CF_PEAK_ENERGY')+'}{\\log_{10}(1.7976931348623157\\times10^{308})}&'+n('CF_AFTER_HORIZON')+'\\end{cases}',
 n('CF_RESIDUE_MULT')+'=\\min(3,1+0.1\\cdot'+n('CF_SINGULARITY_COUNT')+')'
 ],()=>factorSections('dark'),'CF_DARK_NOTE'),
 outputGroup('origin','GAME_ORIGIN_GAIN',()=>[
 n('GAME_ORIGIN_GAIN')+'=\\lfloor(1+0.4\\cdot'+n('LATE_RUNG')+')\\cdot'+n('CF_REWARD_MULT')+'\\rfloor'
 ],()=>factorSections('origin'),'CF_ORIGIN_NOTE'),
 outputGroup('shards','CF_SHARDS_GAIN',()=>[
 n('CF_SHARDS_GAIN')+'=15\\cdot'+n('CF_ELIGIBLE_HOURS')+'\\cdot(1+0.1\\cdot'+n('CF_DIST_REWARD_MULT')+'\\cdot'+n('CF_DIST_LEVEL_SUM')+')',
 n('CF_DIST_REWARD_MULT')+'='+n('GAME_PRODUCT')
 ],()=>factorSections('shards'),'CF_SHARD_NOTE'),
 outputGroup('heat','CF_HEAT_GAIN',()=>[
 n('CF_HEAT_GAIN')+'=\\lfloor\\max(0,'+n('LATE_RUNG')+'-'+n('LATE_REQUIRED_RUNG')+'+1)\\cdot'+n('LATE_HEAT_PER_RUNG')+'\\rfloor',
 n('LATE_REQUIRED_RUNG')+'=60+'+n('GAME_SUM'),
 n('LATE_HEAT_PER_RUNG')+'=1\\times'+n('GAME_PRODUCT'),
 n('LATE_HEAT_PER_RUNG')+'_{\\mathrm{full}}=1\\times2\\times2\\times3\\times1.1^3='+Number(OGGenesisBonuses.heatMultiplier(OGGenesisBonuses.fullFreeze).toFixed(12))
 ],()=>factorSections('heat'),'CF_HEAT_NOTE')
 ];
 return all.map(g=>['energy','clock','mass'].includes(g.id)?g:{...g,get:()=>g.get().map(b=>flatRoot(g.id,b))}).sort((a,b)=>['energy','clock','cap','mass','dust','cores','dark','origin','shards','heat'].indexOf(a.id)-['energy','clock','cap','mass','dust','cores','dark','origin','shards','heat'].indexOf(b.id)).map(g=>({...g,menuCategory:['energy','clock'].includes(g.id)?'CF_MENU_BASE':['cap','mass'].includes(g.id)?'CF_MENU_PROGRESSION':'CF_MENU_CURRENCY'})).concat(energyTerms().filter(v=>v.id!=='exponents').map(v=>({id:'term:'+v.id,title:v.title,menuCategory:'GAME_EFFECT_MENU',get:()=>[flatTerm(v)]})),[{id:'term:power',title:t('BH_F_POWER'),menuCategory:'GAME_EFFECT_MENU',get:()=>[flatTerm(clock().dependencies[0])]}]);
}
const mk=(era,id,key,category,lines,description='',extra={})=>({id,title:t(key),category,get:()=>[{title:t(key),named:true,description:typeof description==='function'?description():description,lines:typeof lines==='function'?lines():lines,refs:[era.toLowerCase()+'-'+id.replaceAll(':','-')],...extra}]});
function eraGroups(p){
 if(p==='X'){
  const vacua=Array.from({length:6},(_,i)=>({...mk('X','vacuum:'+i,'FV_'+i,'FV_TYPES',()=>[],()=>t('FV_EFFECT_'+i)),locate:['vacuum',i]}));
  const research=OGFalseVacuumData.research.map(r=>({...mk('X','research:'+r.id,'FV_R_'+r.id,'FV_RESEARCH',()=>[],()=>t('FV_R_EFFECT_'+r.id)),locate:['vacuum-research',r.id]}));
  const mechanics=[['energy','FV_RULE_TITLE'],['base','FV_BASE_RULES'],['layers','FV_LAYER']].map(([id,key])=>mk('X','mechanic:'+id,key,'FV_MECHANISM',()=>[]));
  const rewrites=OGFalseVacuumData.rewrites.map(r=>({...mk('X','rewrite:'+r.id,'FV_COMPLETE_DECAY','FV_TYPES',()=>[],()=>t('FV_REWRITE_NOTE')),optionGroup:'FV_REWRITES',locate:['vacuum-rewrite',r.id]}));
  return [{id:'current',title:t('FORMULA_CURRENT'),get:vacua[0].get},...vacua,...rewrites,...research,...mechanics];
 }
 if(p==='VI'){
  const dtex=['1+0.05L','0.97^L','0.85^L','1-0.05L','0.95^L','-2L','0.85^L','1+0.05L'];
  const base=OGUniverseConstants.base;
  const objectEffects=[
   ['3','10','1.5','+1','1.25','10^3','100','10^6'],
   ['3','100','10^3','+3\\,\\mathrm{s}','10^3','2','10^3','100'],
   ['10^{20}','2','1.2','10','3','1.1','10^3','1.2'],
   ['10^{10}','1.1','100','1.5','+3\\,\\mathrm{s}','+25\\%','1.1','10^4'],
   ['3','3','100','100','1.5','1.2','10','2']
  ];
  const natureEffects=['1.2','2','1.25','1.2','2','3','10','0.95','+2','+1'];
  const groups=[
   {...mk('VI','primordial:veteran','CF_VETERAN_TITLE','OF_MENU_COMMON',()=>[originalTime()+'='+veteranRhs()],'',{}),optionGroup:'CF_PRIMORDIAL_MECHANICS'},
   mk('VI','distortion:overview','LATE_DISTORTION','OF_MENU_COMMON',['\\sum_i [L_i>0]\\le4','0\\le L_i\\le4','L_i\\ge3\\Rightarrow C_i','L_i,L_j\\ge3\\Rightarrow C_{ij}'],t('CF_DIST_NOTE')),
   mk('VI','shards','CF_SHARDS','OF_MENU_COMMON',['S=15t_{\\mathrm{hours}}(1+0.315\\sum_i L_i)','B_O=1+0.945\\sum_i L_i','\\rho=1.25\\cdot1.5\\cdot1.12\\cdot1.5=3.15'],t('CF_SHARD_NOTE')),
   ...Array.from({length:8},(_,i)=>({id:'distortion:'+i,title:debuffName(i),category:'LATE_DISTORTION',get:()=>[{title:debuffName(i),named:true,lines:['B_i='+dtex[i]],refs:['vi-distortion-'+i],sources:[constant(i)],note:t('CF_DIST_NOTE')}]})),
   ...base.map((b,i)=>mk('VI','constant:'+i,'DB_CONSTANT_'+i+'_1','LATE_SINGLE_CONSTANTS',[N('GAME_CONSTANT_MAIN')+'=('+String(b).replace(/e\+?(\d+)/,'\\cdot10^{$1}')+')^{'+N('GAME_CONSTANT_EXP')+'}',N('GAME_CONSTANT_EXP')+'=1.5^{'+N('GAME_RESONANCE_FLAG')+'}\\cdot2^{'+N('GAME_CONSTANT_LAW_FLAG')+'}','B_{\\mathrm{requirement}}=0.98'],()=>t('DB_CONSTANT_'+i+'_2',{NUMBER_1:'0.98',NUMBER_2:OGUniverseConstants.format(OGUniverseConstants.effect(i,true,true).main)}),{note:t('LATE_CONST_RULE')})),
   ...Array.from({length:8},(_,i)=>mk('VI','combo:'+i,'DB_PAIR_CONSTANT_'+i+'_1','LATE_COMBINATIONS',()=>['L_'+dbPairMembers[i][0]+'\\ge3,\\quad L_'+dbPairMembers[i][1]+'\\ge3','B='+String(dbPairExtra[i])],()=>t('DB_PAIR_CONSTANT_'+i+'_2',{NUMBER_1:dbPairExtra[i]===.02?2:dbPairExtra[i]}),{note:t('CF_COMBO_NOTE')})),
   ...Array.from({length:7},(_,i)=>mk('VI','tree:'+i,'LATE_MULTI_'+i,'LATE_MULTI_TREE',i===2?['p=1.5']:i===1?['B=1.25']:i===6?['B=1.5']:[],()=>t('LATE_E_MULTI_'+i))),
   ...natureEffects.map((v,i)=>mk('VI','nature:'+i,'LATE_NATURE_'+i,'LATE_NATURE',[v.startsWith('+')?'\\Delta x='+v.slice(1):'B='+v],()=>t('LATE_E_NATURE_'+i),{note:t('LATE_NATURE_RULE')})),
   ...['10^5','10^3','2','5','2'].map((v,c)=>mk('VI','catalog:'+c,'LATE_CAT_'+c,'LATE_CATALOG',['B='+v],()=>t('LATE_CAT_EFFECT_'+c))),
   ...objectEffects.flatMap((row,c)=>row.map((v,i)=>mk('VI','object:'+c+':'+i,'LATE_OBJECT_'+c+'_'+i,'LATE_CATALOG',[v.startsWith('+')?'\\Delta x='+v.slice(1):'B='+v],()=>t('LATE_E_OBJECT_'+c+'_'+i)))),
   ...Array.from({length:4},(_,i)=>({id:'probe:rank:'+i,title:t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),category:'LATE_PROBE',get:()=>[{title:t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),named:true,description:t('LATE_PROBE_RANK_'+i),lines:[]}]})),
   ...OGLateEraData.probeEffects.map((kind,i)=>({id:'probe:destination:'+i,title:t('LATE_PROBE_'+i),category:'LATE_PROBE',get:()=>[{title:t('LATE_PROBE_'+i),named:true,description:t('LATE_PROBE_E_'+kind),lines:[]}]})),

  ];
  return [{id:'current',title:t('FORMULA_CURRENT'),get:groups.find(g=>g.id==='distortion:overview').get},...groups];
 }
 if(p==='VII'){
  const laws=[['B_H=2'],['B_O=3'],['B_{\\mathrm{requirement}}=0.8'],['B_{\\mathrm{distortion}}=1.5'],['B_{\\mathrm{orbit}}=10^{10}','B_{\\mathrm{clock}}=1.25'],['p=2','r_{\\min}\\mapsto r_{\\min}-2'],['q=0.1'],['L_{\\max}\\mapsto L_{\\max}+1'],['B_{\\mathrm{obs}}=1.5','B_{\\mathrm{rare}}=1.5'],[],['r_{\\min}\\mapsto r_{\\min}-3'],['B_H=3']];
  const freeze={id:'freeze:mechanics',title:t('LATE_FREEZE'),category:'OF_MENU_COMMON',get:()=>[OGGenesisFormulas.freezeMechanics()]};
  return [{id:'current',title:t('FORMULA_CURRENT'),get:freeze.get},freeze,...laws.map((lines,i)=>mk('VII','law:'+i,'LATE_LAW_'+i,'LATE_LAWS',lines,()=>t('LATE_E_LAW_'+i)))];
 }
 if(p==='VIII'){
  const overview=mk('VIII','heavy:overview','CF_SUPERHEAVY_CRAFT','OF_MENU_COMMON',[
   N('LATE_HEAT')+'\\times1.1^3',N('CF_ORIGIN_REWARD')+'\\times2'
  ],t('LATE_SUPERHEAVY_DESC'));
  const symbols=['Nh','Fl','Mc','Lv','Ts','Og'];
  return [{id:'current',title:t('FORMULA_CURRENT'),get:overview.get},overview,...symbols.map(symbol=>({id:'heavy:'+symbol,title:symbol+' · '+t('ELEMENT_'+symbol.toUpperCase()+'_NAME'),category:'LATE_SUPERHEAVY',get:()=>[OGNovaFormulas.heavyDetail(symbol)]}))];
 }
 if(p==='IX'){
  const overview=mk('IX','crown:overview','LATE_CROWN_STAR','OF_MENU_COMMON',[],t('LATE_CROWN_DESC'));
  const stages=[0,1,2].map(i=>({id:i===2?'crown:stage:2':'crown:reward:'+i,title:t('LATE_CROWN_STAGE_'+i),category:'LATE_CROWN_STAR',get:()=>[{title:t('LATE_CROWN_STAGE_'+i),description:i<2?t('LATE_E_REBIRTH_'+i):'',lines:i===0?[N('CF_ORIGIN_REWARD')+'\\times3']:i===1?[N('LATE_RELIC_EFFECT_allOrbit')+'\\times10^{10}']:[],named:true,refs:[i<2?'ix-crown-'+i:'ix-crown-stage-2']}]}));
  return [{id:'current',title:t('FORMULA_CURRENT'),get:overview.get},overview,...stages];
 }
 return [];
}
function genesisExtra(){
 const max=N('CF_RELIC_MAX_LEVEL'),base=N('CF_RELIC_BASE_LEVEL');
 const sources=[tree('EXPLORE',8),path('VI','LATE_PROBE','probe:rank:2',()=>t('LATE_PROBE_RANK_2')),combo(7),law(7),heavy('Lv'),path('X','FV_TYPES','vacuum:3',()=>t('FV_3'))];
 return [
 mk('V','origin:reward','CF_ORIGIN_REWARD','LATE_COMMON_MECHANICS',[N('CF_ORIGIN_REWARD')+'=\\lfloor(1+0.4\\cdot'+N('LATE_RUNG')+')\\cdot'+N('CF_REWARD_MULT')+'\\rfloor'],t('CF_ORIGIN_NOTE'),{note:t('CF_LATE_NOTE')}),
 mk('V','relic:mechanics','CF_RELIC_MECHANICS','LATE_COMMON_MECHANICS',[
 max+'=5+'+N('LATE_EXPLORE_8')+'+'+N('CF_RELIC_PROBE_LIMIT'),
 '\\qquad+'+N('CF_RELIC_COMBO_LIMIT')+'+'+N('LATE_LAW_7')+'+'+N('CF_RELIC_LV_LIMIT'),
 '\\qquad+'+N('FV_3'),
 N('CF_RELIC_PRE_X_MAX')+'=5+1+1+1+1+1=10',
 max+'=10+2=12'
 ],t('CF_RELIC_MECHANICS_DESC'),{sources})

 ];
}
function evaluateEnergy(f){
 if(!f||!f.sourceFactors?.length)return null;
 const W=OGWide,find=(k,d)=>f.sourceFactors.find(([key])=>key===k)?.[1]??d;
 const A=W.mul(...f.sourceFactors.filter(([k])=>k!=='heat'&&k!=='challengePower').map(([,v])=>v)),h=find('heat',1),p=find('challengePower',1),F=f.sourceSpeed??1,T=f.flow??1;
 const boost=W.pow(W.mul(W.pow(A,h),F),p);
 const rate=W.mul(W.add(W.mul(f.sourceSpark??0,boost),f.sourceBase??0),T);
 return {A,h,p,F,T,boost,rate};
}
globalThis.OGCombinedFormulas=Object.freeze({eras,combinedGroups,eraGroups,genesisExtra,fullPath,entries,evaluateEnergy,factorSections,factorEffect,energyTerms,energyLine,termName,activeTermIds,veteranRhs,conjunctionActiveLines,conjunctionActiveLine});
})();
