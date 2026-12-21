/* Directory topology is part of formula definitions, not a renderer heuristic. */
(function(){
'use strict';
const mainOutputRootIds=['energy','dust','cores','dark','origin','shards','heat','vacuum-energy','clock'];
const mainCatalogs={
 'catalog:I:orbits':['I','OF_INDEX_ORBITS'],
 'catalog:I:upgrades':['I','OF_INDEX_UPGRADES'],
 'catalog:II:stars':['II','OF_INDEX_STARS'],
 'catalog:II:constellations':['II','OF_INDEX_CONSTELLATIONS'],
 'catalog:III:elements':['III','OF_INDEX_ELEMENTS'],
 'catalog:III:anomalies':['III','OF_INDEX_ANOMALIES'],
 'catalog:III:milestones':['III','SN_MILESTONES'],
 'catalog:IV:upgrades':['IV','OF_INDEX_BH_UPGRADES'],
 'catalog:IV:research1':['IV','OF_INDEX_BH_RESEARCH1'],
 'catalog:IV:research2':['IV','OF_INDEX_BH_RESEARCH2'],
 'catalog:IV:stages':['IV','OF_INDEX_BH_STAGES'],
 'catalog:IV:trials':['IV','OF_INDEX_BH_TRIALS'],
 'catalog:V:tree':['V','LATE_ORIGIN_TREE'],
 'catalog:V:relics':['V','LATE_RELICS'],
 'catalog:VI:distortions':['VI','LATE_DISTORTION'],
 'catalog:VI:constants':['VI','LATE_SINGLE_CONSTANTS'],
 'catalog:VI:combinations':['VI','LATE_COMBINATIONS'],
 'catalog:VI:tree':['VI','LATE_MULTI_TREE'],
 'catalog:VI:nature':['VI','LATE_NATURE'],
 'catalog:VI:catalog':['VI','LATE_CATALOG'],
 'catalog:VI:probe':['VI','LATE_PROBE'],
 'catalog:VII:laws':['VII','LATE_LAWS'],
 'catalog:VIII:heavy':['VIII','LATE_SUPERHEAVY'],
 'catalog:IX:crown':['IX','LATE_CROWN_STAR'],
 'catalog:X:vacuum':['X','FV_TYPES'],
 'catalog:X:decay':['X','FV_COMPLETE_DECAY'],
 'catalog:X:research':['X','FV_RESEARCH'],
 'catalog:X:mechanism':['X','FV_MECHANISM']
};
const mainEraRows=[
 ...OGFormulaModules.rows(),
 ['I',['term:pulse','term:conj','term:well','catalog:I:orbits','catalog:I:upgrades','orbit-mechanism']],
 ['II',['catalog:II:stars','catalog:II:constellations','collapse-mechanism']],
 ['III',['catalog:III:elements','catalog:III:anomalies','catalog:III:milestones','cap']],
 ['IV',['catalog:IV:upgrades','catalog:IV:research1','catalog:IV:research2','catalog:IV:stages','catalog:IV:trials','void-mechanism']],
 ['V',['catalog:V:tree','catalog:V:relics','relic-mechanism','genesis-mechanism']],
 ['VI',['catalog:VI:distortions','catalog:VI:constants','catalog:VI:combinations','catalog:VI:tree','catalog:VI:nature','catalog:VI:catalog','catalog:VI:probe','observation-mechanism','multiverse-mechanism']],
 ['VII',['catalog:VII:laws','freeze-mechanism']],
 ['VIII',['catalog:VIII:heavy']],
 ['IX',['catalog:IX:crown']],
 ['X',['catalog:X:vacuum','catalog:X:decay','catalog:X:research','catalog:X:mechanism']]
];
const mainRootIds=[...mainOutputRootIds,...mainEraRows.flatMap(([,ids])=>ids)];
const mainRootLabels={...OGFormulaModules.labels(),...Object.fromEntries(Object.entries(mainCatalogs).map(([id,[era,key]])=>[id,key])),'relic-mechanism':'CF_RELIC_MECHANICS','observation-mechanism':'MAIN_OBSERVATION_MECHANISM','genesis-mechanism':'LATE_FORMULA_GENESIS_MECHANICS','collapse-mechanism':'MAIN_COLLAPSE_MECHANISM','void-mechanism':'MAIN_VOID_MECHANISM','multiverse-mechanism':'MAIN_MULTIVERSE_MECHANISM','freeze-mechanism':'MAIN_FREEZE_MECHANISM','orbit-mechanism':'MAIN_ORBIT_MECHANISM',requirement:'LATE_REQUIREMENT',clock:'SN_TIME_FLOW',energy:'MAIN_ENERGY_FORMULA_TITLE',dust:'STAR_DUST',cores:'MAIN_CORES',dark:'MAIN_DARK',origin:'LATE_ORIGIN',shards:'MAIN_SHARDS',heat:'LATE_HEAT','vacuum-energy':'FV_ENERGY',mass:'BH_UI_MASS',cap:'MAIN_NOVA_MECHANISM','term:total':'OR_TOTAL_MULTIPLIER','term:pulse':'OR_OVERDRIVE','term:conj':'OR_SYZYGY','term:well':'OR_GRAVITY'};

const R=OGFormulaModules,define=(id,factory)=>R.registerDefinition({key:'combined|'+id,factory});
const combined=id=>'combined|'+id;
function directory(id,inline,links=[]){
 define(id,api=>{
  const title=t(mainRootLabels[id]);
  return api.definition(combined(id),title,()=>[
   ...inline.flatMap(key=>{const target=api.ref(key);return target.get().map(b=>({...b,definitionContext:target}));}),
   ...(links.length?[api.references(title,links.map(api.ref))]:[])
  ]);
 });
}
define('mechanism:collapse',api=>{
 const title=t('OR_COLLAPSE_ACTION'),n=k=>api.tex(t(k));
 return api.definition(combined('mechanism:collapse'),title,()=>[api.equationBlock({title,lines:[n('STAR_ENERGY')+'_{'+n('OR_COLLAPSE_ACTION')+'}\\ge10^{12}']})]);
});
directory('vacuum-energy',['X|mechanic:energy']);
directory('orbit-mechanism',['combined|term:frequency','combined|term:tier','orbit-price'],['combined|orbit:rates']);
directory('collapse-mechanism',['mechanism:collapse','automation:collapse'].map(combined));
directory('relic-mechanism',['VI|nature:9'],['relic-max-level','relic-speed','relic-options','relic-luck'].map(id=>combined('collection:'+id)).concat(combined('relic:general')));
directory('observation-mechanism',[],['observation','rare-observation'].map(id=>combined('collection:'+id)));
directory('genesis-mechanism',['automation:genesis','requirement','mass:initial','genesis:initial-energy','nova-record','cap:inherit','dark:inherit'].map(combined).concat('V|genesis:bonus'));
directory('multiverse-mechanism',['dist:slots','dist:origin','dist:shards','dist:sum','constant:power','requirement:polish'].map(combined),[combined('dist:reward')]);
directory('freeze-mechanism',['automation:freeze','freeze:origin-retention'].map(combined),['heat:gain','heat:required'].map(combined));
directory('catalog:X:mechanism',['energy','base','layers'].map(id=>'X|mechanic:'+id));
define('void-mechanism',api=>{
 const title=t('MAIN_VOID_MECHANISM');
 const section=(label,id)=>{const target=api.ref(combined(id));return target.get().map((block,i)=>({...block,definitionContext:target,mainSectionLabel:i===0?t(label):undefined}));};
 return api.definition(combined('void-mechanism'),title,()=>[
  ...section('BH_F_G1','mass'),
  {...api.references(t('MAIN_BLACKHOLE_MECHANISM'),['clock:flow','phase:active','phase:dormant','term:power','horizon'].map(id=>api.ref(combined(id)))),mainSectionLabel:t('MAIN_BLACKHOLE_MECHANISM')},
  ...section('BH_F_SPIN','spin'),...section('BH_UI_RADIATION','mechanism:radiation'),
  ...['singularity','feed','burst'].flatMap(id=>{const target=api.ref(combined('automation:'+id));return target.get().map(block=>({...block,definitionContext:target}));})
 ]);
});
for(const [id,[era,category]] of Object.entries(mainCatalogs)){
 if(id==='catalog:X:mechanism')continue;
 define(id,api=>{
  const title=t(category);
  return api.definition(combined(id),title,()=>{
   const items=api.catalog(era).filter(g=>g.category===category),sections=new Map();
   for(const item of items){
    let key=item.optionGroup||category;
    if(id==='catalog:VI:catalog'){const parts=item.id.split(':');key='LATE_CAT_'+(parts.length===4?parts[1]+'_'+parts[2]:parts[1]);}
    if(id==='catalog:VI:probe')key=item.id.startsWith('probe:rank:')?'LATE_PROBE_RANKS':'LATE_PROBE_ROUTE';
    if(!sections.has(key))sections.set(key,[]);
    const target=api.resolveItem(era,item.id);if(target)sections.get(key).push(target);
   }
   const probability=id==='catalog:VI:nature'?[api.equationBlock({title:t('LATE_NATURE_PROBABILITY'),lines:[
     'P_{'+api.tex(t('LATE_NATURE_NORMAL'))+'}=86\\%,\\quad P_{'+api.tex(t('LATE_NATURE_RARE'))+'}=14\\%',
     'p_{'+api.tex(t('LATE_NATURE_NORMAL'))+',i}=\\frac{86\\%}{7}\\approx12.29\\%',
     'p_{'+api.tex(t('LATE_NATURE_RARE'))+',i}=\\frac{14\\%}{3}\\approx4.67\\%',
     'P_{'+api.tex(t('LATE_NATURE_RARE'))+',\\mathrm{total}}=\\frac{0.14}{1-0.86^{10}}\\approx17.98\\%'
    ],description:t('LATE_NATURE_PITY'),showDescription:true})]:[];
    return [...probability,...[...sections].map(([key,targets])=>api.equationBlock({title:t(key),sectionLabel:sections.size>1?t(key):undefined,mainCatalogGrid:['catalog:III:anomalies','catalog:IV:trials','catalog:VI:catalog','catalog:VI:probe','catalog:VII:laws'].includes(id),mainReferences:targets}))];
  });
 });
}
// Legacy mechanism entry points resolve to the same canonical definitions.
for(const [key,target] of [
 ['III|snRecordFormula','combined|cap'],['V|relic:mechanics','combined|relic-mechanism'],
 ['I|orbConjunctionFormula','combined|term:conj'],['I|mechanic:gravity','combined|term:well'],
 ['I|mechanic:conjunction','combined|term:conj'],['I|mechanic:overdrive','combined|term:pulse'],
 ['V|genesis:mechanics','combined|requirement'],['VII|freeze:mechanics','combined|freeze-mechanism'],
 ['VI|distortion:overview','combined|multiverse-mechanism']
])R.registerAlias({key,target});
for(let i=0;i<8;i++)R.registerAlias({key:'I|orbit:'+i,target:'orbit-chain|'+i+'|count'});
globalThis.OGFormulaDirectories=Object.freeze({mainOutputRootIds,mainEraRows,mainRootIds,mainRootLabels});
})();

;
/* Stable source effects. This module owns formula metadata, not runtime state. */
(function(){
'use strict';
const mainTex=OGFormulaSchema.tex,mt=k=>mainTex(t(k));
function mainDistortionFactor(i){
 const L=mainTex(debuffName(i))+'_{'+mt('CF_CURRENT_LEVEL')+'}';
 return OGMultiverseSelection.effectTex(i,L);
}
function mainVeteranRhs(){return OGCombinedFormulas.veteranRhs();}
function mainConstantBase(i){
 const v=OGUniverseConstants.base[i],e=Math.log10(v);
 return v>=1000&&Number.isInteger(e)?'10^{'+e+'}':String(v);
}
// Canonical effect records use language-independent owner/scope IDs. Both the
// expanded definition and its source preview consume the same RHS.
function mainProbeEffect(kind){
 return {orbit:{key:'GAME_ALL_ORBIT',value:'10'},nova:{key:'MAIN_CORES',value:'1000'},dark:{key:'MAIN_DARK',value:'1.7'},obs:{key:'LATE_RELIC_EFFECT_observation',value:'1.05'},rare:{key:'LATE_RELIC_EFFECT_rareObservation',value:'1.1'},relic:{key:'MAIN_RELIC_SPEED',value:'1.05'}}[kind];
}
function mainCanonicalEffects(era,group){
 const owner=era+'|'+group;
 const effect=(scope,lhs,rhs)=>({id:owner+'|'+scope,owner,scope,lhs,rhs});
 const scoped=(label,key)=>mainTex(label)+'_{'+mt(key)+'}';
 if(era==='VI'&&/^constant:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),label=t('DB_CONSTANT_'+i+'_1');
  const scopes=['all-orbits','energy','revolution','dust','nova-cores','dark-matter','syzygy','origin'];
  const keys=['GAME_ALL_ORBIT','MAIN_ENERGY_OUTPUT','GAME_REVOLUTION_SPEED','CF_DUST_GAIN','MAIN_CORES','MAIN_DARK','GAME_SYZYGY_MULT','GAME_ORIGIN_GAIN'];
  return [effect(scopes[i],scoped(label,keys[i]),'('+mainConstantBase(i)+')^{'+mt('MAIN_CONSTANT_EFFECT')+'}'),effect('genesis-requirement',scoped(label,'LATE_REQUIREMENT'),'0.98')];
 }
 if(era==='X'&&group.startsWith('rewrite:')){
   const r=OGFalseVacuumData.rewrites.find(r=>r.id===group.slice(8));
   return r?[{...effect(r.scope,scoped(t('FV_COMPLETE_DECAY'),r.attribute),r.factors.length===1?String(r.factors[0]):'\\left\\{'+r.factors.join(',')+'\\right\\}'),relation:r.factors.length>1?'\\in ':'='}]:[];
  }
  if(era==='X'&&/^vacuum:[0-5]$/.test(group)){
  const i=Number(group.split(':')[1]),depth=mt('FV_LAYER_NUMBER');
  const specs=[
   [['time-flow','SN_TIME_FLOW',.2],['heat','LATE_HEAT',-.1]],
   [['all-orbits','GAME_ALL_ORBIT',.2],['genesis-requirement','LATE_REQUIREMENT',.02]],
   [['heat','LATE_HEAT',.2],['freeze-required-rung','MAIN_FREEZE_REQUIRED',2,true]],
   [['relic-max-level','CF_RELIC_MAX_LEVEL',2,true],['time-flow','SN_TIME_FLOW',-.1]],
   [['observation','LATE_RELIC_EFFECT_observation',.2],['all-orbits','GAME_ALL_ORBIT',-.1]],
   [['all-orbits','GAME_ALL_ORBIT',.1],['heat','LATE_HEAT',.1]]
  ][i];
  return specs.map(([scope,key,v,integer])=>effect(scope,scoped(t('FV_'+i),key),(integer?'\\lfloor '+v+'\\times \\frac{'+depth+'}{8}\\rfloor':'1'+(v<0?'-':'+')+Math.round(Math.abs(v)*100)+'\\%\\times \\frac{'+depth+'}{8}')+'\\quad('+depth+'\\ge\\mathrm{IV})'));
 }
 if(owner==='V|genesis:bonus')return [
  effect('all-orbits',scoped(t('LATE_GENESIS'),'GAME_ALL_ORBIT'),OGGenesisFormulas.bonusRhs('all-orbits')),
  effect('time-flow',scoped(t('LATE_GENESIS'),'LATE_FLOW'),OGGenesisFormulas.bonusRhs('time-flow'))
 ];
 if(era==='V'&&/^origin-tree:REPEAT:[01]$/.test(group)){
  return OGGenesisFormulas.repeatEffects(Number(group.split(':')[2])).map(e=>effect(e.scope,e.lhs,e.rhs));
 }
 if(era==='V'&&/^origin-tree:EXPLORE:(0|1|3|4|6|7|8|9)$/.test(group)){
  const i=Number(group.split(':')[2]),spec={
   0:['observation','LATE_RELIC_EFFECT_observation','1.25'],1:['relic-options','MAIN_RELIC_OPTIONS','+1'],
   3:['relic-luck','LATE_RELIC_EFFECT_luck','+1'],4:['observation','LATE_RELIC_EFFECT_observation','1.5'],
   6:['relic-speed','MAIN_RELIC_SPEED','1.5'],7:['rareObservation','LATE_RELIC_EFFECT_rareObservation','1.5'],
   8:['relic-max-level','CF_RELIC_MAX_LEVEL','+1'],9:['origin','LATE_RELIC_EFFECT_origin','2']
  }[i];
  return [effect(spec[0],scoped(t('LATE_EXPLORE_'+i),spec[1]),spec[2])];
 }
 if(owner==='V|origin-tree:INHERIT:3')return [effect('mass-retention',scoped(t('LATE_INHERIT_3'),'LATE_FORMULA_MASS_INHERIT'),'0.75')];
 if(owner==='V|origin-tree:ACCEL:7')return [effect('mass-retention',scoped(t('LATE_ACCEL_7'),'LATE_FORMULA_MASS_INHERIT_EXTRA'),'+0.05')];
 if(owner==='V|origin-tree:INHERIT:8')return [effect('initial-nova-record',scoped(t('LATE_INHERIT_8'),'MAIN_NOVA_RECORD_EXP'),'100')];
 if(owner==='V|origin-tree:INHERIT:6')return [effect('initial-energy',scoped(t('LATE_INHERIT_6'),'OR_FORMULA_TERMS_17'),'10^{15}')];
 if(owner==='V|origin-tree:EXPLORE:5')return [effect('set-power',mt('LATE_EXPLORE_5'),'1.5')];
 if(era==='V'&&/^relic-set:\d+$/.test(group)){
  const i=Number(group.split(':')[1]);
  return OGRelicEffects.sets()[i].map(([kind,observed,base],j)=>{
   const lhs=mt('LATE_RELIC_SET_'+i)+'_{'+mainTex((j+1)*2+t('MAIN_SET_PIECES'))+','+mt('LATE_RELIC_EFFECT_'+kind)+'}';
   const rhs=base==null?String(observed).replaceAll('%','\\%'):OGGenesisFormulas.setRhs(base);
   return effect('set:'+j+':'+kind,lhs,rhs);
  });
 }
 if(owner==='VI|primordial:veteran')return [effect('primordial-time',mt('OR_FORMULA_TERMS_26'),mainVeteranRhs())];
 if(owner==='VI|tree:2')return [effect('constant-power',mt('LATE_MULTI_2'),'1.5')];
 if(owner==='VII|law:6')return [effect('origin-retention',scoped(t('LATE_LAW_6'),'LATE_INHERIT'),'0.1')];
 if(owner==='VII|law:5')return [effect('constant-power',scoped(t('LATE_LAW_5'),'MAIN_CONSTANT_EFFECT'),'2'),effect('freeze-required-rung',scoped(t('LATE_LAW_5'),'MAIN_FREEZE_REQUIRED'),'-2')];
 if(era==='V'&&/^relic:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),item=OGRelicEffects.data()[i];if(!item)return [];
  const label=t('LATE_RELIC_'+i),kind=item[0],level=mt('LATE_RELIC_LEVEL');
  if(kind==='requirement')return [effect('genesis-requirement',scoped(label,'LATE_REQUIREMENT'),item[2]+'^{'+level+'}')];
  const rhs=item[1]==='reduction'?item[2]+'^{'+level+'}':OGRelicEffects.formula(item,level);
  return [effect(kind,scoped(label,'LATE_RELIC_EFFECT_'+kind),rhs)];
 }
 if(era==='VI'&&/^object:[0-4]:[0-7]$/.test(group)){
  const [,c,i]=group.split(':'),label=t('LATE_OBJECT_'+c+'_'+i);
  const scopes=[
   ['nova','nova','orbitSpeed','power','origin','nova','dust','energy'],
   ['allOrbit','orbit','dust','syzygyDuration','energy','orbitSpeed','orbit','orbit'],
   ['energy','dark','orbitSpeed','allOrbit','orbitSpeed','observation','orbit','mass'],
   ['energy','rareObservation','nova','orbitSpeed','active','overdrive','flow','nova'],
   ['dark','orbitSpeed','energy','allOrbit','origin','observation','dark','origin']
  ];
  const values=[['3','10','1.5','+1','1.25','10^3','100','10^6'],['3','100','10^3','+3\\,\\mathrm{s}','10^3','2','10^3','100'],['10^{20}','2','1.2','10','3','1.1','10^3','1.2'],['10^{10}','1.1','100','1.5','+'+OGLateEraData.catalogActiveSeconds+'\\,\\mathrm{s}','+25\\%','1.1','10^4'],['3','3','100','100','1.5','1.2','10','2']];
  const kind=scopes[c][i];
  const orbit={'1:1':2,'1:5':2,'1:6':2,'1:7':1,'2:4':7,'2:6':7}[c+':'+i];
  const lhs=orbit===undefined?scoped(label,'LATE_RELIC_EFFECT_'+kind):mainTex(label)+'_{'+mainTex(orbitName(orbit))+'\\,'+mt(kind==='orbitSpeed'?'GAME_REVOLUTION_SPEED':'LATE_RELIC_EFFECT_orbit')+'}';
  return [effect(kind,lhs,values[c][i])];
 }
 if(era==='VI'&&/^catalog:[0-4]$/.test(group)){
  const i=Number(group.split(':')[1]),kind=['nova','allOrbit','orbitSpeed','dark','origin'][i];
  return [effect(kind,scoped(t('LATE_CAT_'+i),'LATE_RELIC_EFFECT_'+kind),['10^5','10^3','2','5','2'][i])];
 }
 if(era==='VI'&&/^nature:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),k=['observation','origin','mass','flow','relic-speed','observation','dark','genesis-requirement','genesis-rung','extra-relic'][i];
  const keys=['LATE_RELIC_EFFECT_observation','LATE_RELIC_EFFECT_origin','LATE_RELIC_EFFECT_mass','SN_TIME_FLOW','MAIN_RELIC_SPEED','LATE_RELIC_EFFECT_observation','LATE_RELIC_EFFECT_dark','LATE_REQUIREMENT','LATE_RUNG','MAIN_EXTRA_RELIC'];
  if(i===9)return [effect('extra-relic',scoped(t('LATE_NATURE_9'),'MAIN_EXTRA_RELIC'),'\\begin{cases}1,&'+mt('MAIN_UNIVERSE_DURATION')+'\\ge60\\,\\mathrm{s}\\\\0,&'+mt('MAIN_UNIVERSE_DURATION')+'<60\\,\\mathrm{s}\\end{cases}')];
  return [effect(k,scoped(t('LATE_NATURE_'+i),keys[i]),['1.2','2','1.25','1.2','2','3','10','0.95','+2','+1'][i])];
 }
 if(era==='VI'&&/^probe:rank:[0-3]$/.test(group)){
  const i=Number(group.split(':')[2]),k=['distortion-reward','relic-speed','relic-max-level','observation'][i],key=['MAIN_DISTORTION_REWARD_MULT','MAIN_RELIC_SPEED','CF_RELIC_MAX_LEVEL','LATE_RELIC_EFFECT_observation'][i];
  return [effect(k,scoped(t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),key),['1.12','1.12','+1','1.22'][i])];
 }
 if(era==='VI'&&/^probe:destination:\d+$/.test(group)){
  const i=Number(group.split(':')[2]),kind=OGLateEraData.probeEffects[i],e=mainProbeEffect(kind);
  return e?[effect(kind,scoped(t('LATE_PROBE_'+i),e.key),e.value)]:[];
 }
 if(era==='VI'&&/^tree:[0-6]$/.test(group)){
  const i=Number(group.split(':')[1]),k=['MAIN_DISTORTION_SLOTS','MAIN_DISTORTION_REWARD_MULT','MAIN_CONSTANT_EFFECT','LATE_DISTORTION','MAIN_DISTORTION_LEVEL_MAX','MAIN_DISTORTION_LEVEL_MAX','MAIN_DISTORTION_REWARD_MULT'][i];
  // Tree:3 is an inheritance rule rather than a numeric effect.
  if(i===3)return [];
  return [effect(['slots','distortion-reward','constant-power','inheritance','slots','max-level','distortion-reward'][i],scoped(t('LATE_MULTI_'+i),i===4?'MAIN_DISTORTION_SLOTS':k),['+1','1.25','1.5','','+1','4','1.5'][i])];
 }
 if(era==='VII'&&/^law:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),records=[
   [['heat','LATE_HEAT','2']],[['origin','LATE_RELIC_EFFECT_origin','3']],[['genesis-requirement','LATE_REQUIREMENT','0.8']],[['distortion-reward','MAIN_DISTORTION_REWARD_MULT','1.5']],
   [['all-orbits','GAME_ALL_ORBIT','10^{10}'],['time-flow','SN_TIME_FLOW','1.25']],[],[],
   [['relic-max-level','CF_RELIC_MAX_LEVEL','+1']],[['observation','LATE_RELIC_EFFECT_observation','1.5'],['rare-observation','LATE_RELIC_EFFECT_rareObservation','1.5']],
   [['relic-options','MAIN_RELIC_OPTIONS','+1'],['relic-luck','LATE_RELIC_EFFECT_luck','+1']],[['freeze-required-rung','MAIN_FREEZE_REQUIRED','-3']],[['heat','LATE_HEAT','3']]
  ];
  return (records[i]||[]).map(([scope,key,rhs])=>effect(scope,scoped(t('LATE_LAW_'+i),key),rhs));
 }
 if(era==='VI'&&/^combo:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),keys=['MAIN_MASS_RETENTION','SN_TIME_FLOW','MAIN_MASS_RETENTION','LATE_REQUIREMENT','LATE_REQUIREMENT','BH_F_MBONUS','LATE_REQUIREMENT','CF_RELIC_MAX_LEVEL'],scopes=['mass-retention','time-flow','mass-retention','genesis-requirement','genesis-requirement','mass-growth','genesis-requirement','relic-max-level'];
  return [effect(scopes[i],scoped(t('DB_PAIR_CONSTANT_'+i+'_1'),keys[i]),[0,2].includes(i)?'+'+(dbPairExtra[i]*100)+'\\%':i===7?'+'+dbPairExtra[i]:String(dbPairExtra[i]))];
 }
 const requirementSources={'VI|combo:3':['DB_PAIR_CONSTANT_3_1','0.97'],'VI|combo:4':['DB_PAIR_CONSTANT_4_1','0.97'],'VI|combo:6':['DB_PAIR_CONSTANT_6_1','0.97'],'VI|nature:7':['LATE_NATURE_7','0.95'],'VII|law:2':['LATE_LAW_2','0.8'],'VI|polish':['LATE_POLISH','0.997^{'+mt('MAIN_POLISHED_COUNT')+'}']};
 const rule=requirementSources[owner];
 if(rule)return [effect('genesis-requirement',scoped(t(rule[0]),'LATE_REQUIREMENT'),rule[1])];
 if(era==='VI'&&/^distortion:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),scope=['orbit-price-growth','energy-exponent','time-flow','initial-mass-log','mass-effect-exponent','black-hole-power','mass-growth','genesis-requirement'][i];
  return [effect(scope,mainTex(debuffName(i)),mainDistortionFactor(i))];
 }
 return [];
}
globalThis.OGFormulaEffects=Object.freeze({get:mainCanonicalEffects,distortionFactor:mainDistortionFactor});
})();

;
/* Retired reference IDs: navigation only; no formula expression duplication. */
(function(){
'use strict';
const R=OGFormulaModules;
const refs={
 'total-rate':'energy','source-total':'term:total','orbit-speed':'term:revolution',
 'well-factor':'term:well','well-level-speed':'well:per-level','well-cost':'term:well','well-ratio':'well-price-growth',
 'touch-energy':'term:touch','click-gain':'term:click','overdrive-factor':'term:overdrive','overdrive-limit':'term:overdriveLimit',
 'overdrive-decay':'term:overdriveDecay','overdrive-charge':'overdrive:charge-per-touch','overdrive-auto-charge':'term:overdrive',
 'core-pulse':'term:pulse','all-output':'term:all','outer-orbit-speed':'term:specificSpeed',
 'tier-base':'tier:base','tier-boost':'term:tier','tier-level':'tier:level','orbit-limit':'orbit:limit','orbit-rate':'orbit:rates','orbit-frequency':'term:frequency',
 'energy-upgrades':'term:production','energy-stars':'term:production','energy-constellations':'term:all',
 'energy-elements':'term:production','energy-anomalies':'term:production','energy-research':'term:production',
 'energy-accretion':'term:production','energy-trials':'term:production',
 'energy-dust':'term:dust','dust-energy-exponent':'dust:exponent','energy-mass':'term:mass',
 'reward':'dust:gain','reward-upgrades':'dust:multiplier','reward-stars':'dust:multiplier','dust-boost':'dust:multiplier',
 'passive-dust':'dust','passive-fraction':'dust:passive','nova-core-boost':'term:core',
 'conj-speed':'term:conjSpeed','conj-energy':'term:conjEnergy','conj-charge':'term:conjCharge','conj-duration':'term:conjDuration',
 'time-flow':'clock:flow','simulation-flow':'clock','bh-power':'term:power','bh-mass-growth':'mass','bh-mass-effect':'term:mass',
 'nova-reward':'cores','nova-reward-factor':'cores:multiplier','nova-record':'nova-record','nova-cap':'cap:value','nova-progress-flow':'cap:flow','nova-cap-growth':'cap:rate','nova-reserve':'cap:reserve',
 'bh-dm-gain':'dark','bh-origin-gain':'origin','bh-phase-flow':'phase:flow','bh-extension':'radiation:extension',
 'bh-radiation':'mechanism:radiation','bh-horizon':'horizon','bh-spin':'spin','bh-swallowed':'spin',
 'bh-spin-speed':'spin:speed','bh-half-life':'radiation:half-life','bh-radiation-gain':'radiation:gain',
 'bh-active':'phase:active','bh-sleep':'phase:dormant','relic-general':'relic:general'
};
for(const [key,group] of Object.entries(refs))R.registerAlias({key,target:'combined|'+group});
for(const [key,target] of [
 ['genesis-bonus','V|genesis:bonus'],['origin-tree-explore-5','V|origin-tree:EXPLORE:5'],
 ['simulation-step','game-step'],['orbit-cost','orbit-price'],['cost-power','orbit-growth'],
 ['orbit-period','orbit-periods'],['V|relic:general#relic-general','combined|relic:general']
])R.registerAlias({key,target});
const oldGroups={
 orbEnergyFormula:['energy-upgrades','energy-stars','energy-constellations','energy-elements','energy-anomalies','energy-research','energy-mass','energy-accretion','energy-trials','dust-energy-exponent'],
 orbCommonFormula:['outer-orbit-speed','well-level-speed','all-output','orbit-limit','tier-level','orbit-rate'],
 orbRewardFormula:['reward-upgrades','reward','reward-stars','passive-fraction','dust-boost','passive-dust'],
 orbTouchFormula:['overdrive-limit','overdrive-charge','overdrive-auto-charge','overdrive-decay','core-pulse']
};
for(const [group,ids] of Object.entries(oldGroups))for(const ref of ids)R.registerAlias({key:'I|'+group+'#'+ref,target:'combined|'+refs[ref]});
})();

;
/* Main formula definitions. No DOM operations. Legacy providers are injected until their definitions are migrated. */
(function(){
'use strict';
function create({groups,resolveReference,locateTarget,pages}){
const mainTex=OGFormulaSchema.tex;
const mt=k=>mainTex(t(k));
function mainOrbitTarget(i,kind='count'){
 if(!Number.isInteger(i)||i<0||i>=8||kind==='rate'&&i===0)return null;
 if(kind==='frequency')return mainTermTarget('frequency');
 if(kind!=='count'&&kind!=='rate')return null;
 return resolveKey('orbit-chain|'+i+'|'+kind);
}
const {elementLevel:mainElementLevel,elementTex:mainElementTex}=OGFormulaNotation;
const {get:mainCanonicalEffects}=OGFormulaEffects;
function resolveKey(key){
 key=OGFormulaModules.canonicalKey(key);
 const registered=OGFormulaModules.resolveDefinition(key,moduleApi);if(registered)return OGFormulaModules.decorate(registered,moduleApi);
 const at=key.indexOf('|');if(at<1)throw new Error('Invalid formula reference: '+key);
 const target=mainTarget(key.slice(0,at),key.slice(at+1));
 if(!target||target.key!==key)throw new Error('Unknown canonical formula reference: '+key);
 return target;
}
const moduleApi=Object.freeze({...OGFormulaSchema,ref:resolveKey,effects:mainCanonicalEffects,elementTex:mainElementTex,elementLevel:mainElementLevel,catalog:groups,resolveItem:mainTarget});
function mainTarget(p,g){
 return OGFormulaModules.decorate(mainTargetRaw(p,g),moduleApi);
}
function mainTargetRaw(p,g){
 const registered=OGFormulaModules.resolve(p,g,moduleApi);if(registered)return registered;
 if(p==='combined')return null;
 const entry=groups(p).find(x=>x.id===g);if(!entry)return null;
 return {key:p+'|'+g,title:entry.title,era:p,group:g,category:entry.category,locate:entry.locate,get:entry.get};
}
function mainTermTarget(id){
 if(id==='conj')return mainTarget('combined','term:conjEnergy');
 if(id==='clock')return mainTarget('combined','clock:flow');
 return mainTarget('combined','term:'+id);
}
function mainRefTarget(ref,context){
 const key=OGFormulaModules.canonicalKey(ref);
 if(key!==ref)return resolveKey(key);
 if(/^cf-(energy|clock|cap|dust|mass|cores|dark|origin|shards)$/.test(ref))return mainTarget('combined',ref.slice(3));
 if(ref.startsWith('cf-term-'))return mainTarget('combined','term:'+ref.slice(8));
 const target=resolveReference(ref,context);if(!target)return null;
 const result=mainTarget(target.page,target.group);
 return mainIsGameSource(result)?result:null;
}

function canMainLocate(target){
 const {era:p,group:g}=target;
 return !!target.locatable||typeof target.locator==='function'||!!target.locate||p==='VI'&&/^(constant:|combo:|distortion:\d|object:|tree:|nature:|probe:(?:rank:|destination:)|catalog:|primordial:veteran)/.test(g)||p==='VII'&&g.startsWith('law:')||p==='VIII'&&/^heavy:[A-Z]/.test(g)||p==='IX'&&/^crown:(reward|stage):/.test(g)||p==='III'&&g.startsWith('milestone-');
}
function mainIsGameSource(target){
 if(!target)return false;
 if(target.formulaItem===1)return target.locatable===true||typeof target.locator==='function';
 if(!pages.includes(target.era))return false;
  if(target.era==='X')return canMainLocate(target);
 return canMainLocate(target)||!!target.category&&!['OF_MENU_COMMON','LATE_COMMON_MECHANICS'].includes(target.category);
}
function mainItemTarget(kind,value,context){
 if(kind==='ref')return mainRefTarget(value,context);
 if(kind==='orbit')return mainOrbitTarget(Number(value));const target=locateTarget(kind,value);return target?mainTarget(target.page,target.group):null;
}

return {mainTex,mt,mainOrbitTarget,mainTarget,mainTermTarget,mainRefTarget,mainItemTarget,canMainLocate,mainIsGameSource};
}
globalThis.OGMainFormulaDefinitions=Object.freeze({create});
})();

;
/* Locale-specific formula catalogue with stable keys and explicit dependencies. */
(function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
const labels=tex=>[...String(tex??'').matchAll(/\\text\{([^{}]*)\}/g)].map(x=>x[1]);
function create({seeds,resolveItem,resolveTerm,resolveRef,rootIds=[]}){
 const records=new Map(),errors=[],missingTargets=[],queue=[],queued=new Set(),effectIds=new Set(),roots=new Set(rootIds.map(x=>'combined|'+x));
 function add(target,record,kind='explicit'){
  if(!target?.key||typeof target.get!=='function'){if(record)missingTargets.push({from:record.key,kind});return;}
  if(record){
   if(!record.references.has(target.key))record.references.set(target.key,new Set());
   record.references.get(target.key).add(kind);
  }
  if(!queued.has(target.key)){queue.push(target);queued.add(target.key)}
 }
 for(const seed of seeds)add(seed);
 for(let cursor=0;cursor<queue.length;cursor++){
  const target=queue[cursor];if(!target?.key||records.has(target.key))continue;
  const rec={key:target.key,target,title:target.title,category:target.category,era:target.era,group:target.group,references:new Map(),aliases:new Set([target.title]),root:roots.has(target.key)};
  records.set(rec.key,rec);
  try{
   for(const [bi,b] of target.get().entries()){
    if(b.definitionContext&&b.definitionContext.key!==target.key)add(b.definitionContext,rec,'mechanism');
    if(b.formulaSchema!==1)throw new Error('Non-schema formula block: '+target.key);
    for(const {name,target:x} of b.treeTargets||[]){add(x,rec,'explicit');if(name&&x?.key===target.key)rec.aliases.add(name)}
    for(const id of b.effectIds||[])effectIds.add(id);
    for(const line of b.semanticLines||[])for(const x of line?.targets||[])add(x,rec,'semantic');
    for(const x of b.mainReferences||[])add(x,rec,'mechanism');
    for(const x of b.directRules||[])add(x.target||(x.term?resolveTerm(x.term):resolveItem(x.era,x.group)),rec,'source');
    for(const [si,sheet] of (b.equations||[]).entries()){
     if((globalThis.OGFormulaSchema?.sheetPlacement(b,sheet)??(sheet.title&&b.lines?.length?'reference':'inline'))==='reference'){
      const key=(b.definitionContext?.key||target.key)+'|sheet:'+si;
      add({key,title:sheet.title,era:'combined',group:key,get:()=>[OGFormulaSchema.equationBlock({title:sheet.title,sheets:[{...sheet,placement:'inline'}]})]},rec,'source-sheet');
     }
     for(const sec of sheet.sections||[])for(const x of sec.items||[])add(x.target||(x.term?resolveTerm(x.term):resolveItem(x.era,x.group)),rec,'source');
    }
    for(const r of b.related||[])if(r.ref)add(resolveRef(r.ref,b),rec,'related');
    // Output names aid searching; right-hand operands are indexed via their own definitions.
    for(const line of b.lines||[]){
     const lhs=line.split(/=|\\approx|\\mapsto/)[0];
     for(const name of labels(lhs).slice(0,1))rec.aliases.add(name);
    }
    if(b.title)rec.aliases.add(b.title);
   }
  }catch(error){errors.push({key:target.key,message:String(error)})}
 }
 function search(query,limit=16){
  const q=normalize(query),parts=q.split(' ').filter(Boolean);if(!q)return [];
  const score=r=>{
   const title=normalize(r.title),names=[...r.aliases].map(normalize),key=normalize(r.key);
   if(title===q)return 0;
   if(title.startsWith(q))return 1;
   if(title.includes(q))return 2;
   if(names.some(x=>x===q))return 3;
   if(names.some(x=>x.includes(q)))return 4;
   if(parts.every(x=>[title,...names,key].some(y=>y.includes(x))))return 5;
   return Infinity;
  };
  const priority=r=>r.root?0:r.key.includes('#')?4:r.key.includes('|sheet:')?3:r.era==='combined'?1:2;
  const sorted=[...records.values()].map(r=>({r,score:score(r)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score||priority(a.r)-priority(b.r)||String(a.r.title).localeCompare(String(b.r.title)));
  const hits=[],seen=new Set(),rootNames=new Set([...records.values()].filter(r=>r.root).map(r=>normalize(r.title)));
  for(const {r} of sorted){
   const name=normalize(r.title);
   // A legacy reference or mechanism copy must not compete with the canonical
   // directory title. Preserve different real game objects with equal names.
   const identity=rootNames.has(name)||r.era==='combined'||r.key.includes('|mechanic:')?'formula:'+name:r.era+'|'+r.group.split('#')[0]+'|'+name;
   if(seen.has(identity))continue;
   seen.add(identity);hits.push(r);if(hits.length>=limit)break;
  }
  return hits;
 }
 function audit(){
  const kinds={},unresolved=[],reachable=new Set(),pending=[...roots];
  for(const rec of records.values())for(const [key,types] of rec.references){
   for(const kind of types)kinds[kind]=(kinds[kind]||0)+1;
   if(!records.has(key))unresolved.push({from:rec.key,to:key});
  }
  for(let i=0;i<pending.length;i++){
   const key=pending[i];if(reachable.has(key))continue;reachable.add(key);
   const rec=records.get(key);if(!rec)continue;
   for(const [next,types] of rec.references)if([...types].some(t=>t!=='legacy-candidate')&&!reachable.has(next))pending.push(next);
  }
  return {definitions:records.size,stableEffects:effectIds.size,directoryRoots:roots.size,reachableFromDirectory:reachable.size,unreachableDefinitions:[...records.keys()].filter(k=>!reachable.has(k)),referenceKinds:kinds,missingTargets,errors:[...errors],unresolved};
 }
 return {records,errors,search,audit};
}
globalThis.OGFormulaIndex=Object.freeze({create});
})();

;
/* Interactive projection of a live panel; one controller, one simulation state. */
(function(){
'use strict';
function create(source,host,prefix){
 let sourceOf=new WeakMap(),copyOf=new WeakMap();
 let root=null,observer=null,raf=0,drag=null;
 const id=v=>prefix+v;
 const skip=n=>n.nodeType===1&&n.matches('.og-select-trigger');
 function syncAttrs(a,b){
  const wanted=new Map();
  for(const {name,value} of a.attributes){
   let v=value;
   if(name==='id'){wanted.set('data-mirror-id',v);v=id(v)}
   else if(['for','aria-controls','aria-labelledby','aria-describedby','aria-owns','list','form'].includes(name))v=v.split(/\s+/).map(id).join(' ');
   else if(name==='href'||name==='xlink:href'){if(v.startsWith('#'))v='#'+id(v.slice(1))}
   else if(v.includes('url(#'))v=v.replace(/url\(#([^)]+)\)/g,(_,x)=>'url(#'+id(x)+')');
   wanted.set(name,v);
  }
  if(a===source)wanted.set('data-shared-panel-view','');
  for(const {name} of [...b.attributes])if(!wanted.has(name))b.removeAttribute(name);
  for(const [name,v] of wanted)if(b.getAttribute(name)!==v)b.setAttribute(name,v);
 }
 function syncNode(a){
  let b=copyOf.get(a);
  if(!b){b=a.cloneNode(false);copyOf.set(a,b);sourceOf.set(b,a)}
  if(a.nodeType!==1){if(b.nodeValue!==a.nodeValue)b.nodeValue=a.nodeValue;return b}
  syncAttrs(a,b);
  let cursor=b.firstChild;
  const nextContent=n=>{while(n&&skip(n))n=n.nextSibling;return n};
  cursor=nextContent(cursor);
  for(const child of a.childNodes){
   if(skip(child))continue;
   const next=syncNode(child);
   if(next!==cursor)b.insertBefore(next,cursor);
   cursor=nextContent(next.nextSibling);
  }
  while(cursor){const next=nextContent(cursor.nextSibling);cursor.remove();cursor=next}
  if(a.matches('input,select,textarea')){
   if(b.value!==a.value)b.value=a.value;
   if(a.tagName==='INPUT'&&b.checked!==a.checked)b.checked=a.checked;
   if(a.tagName==='INPUT'&&b.indeterminate!==a.indeterminate)b.indeterminate=a.indeterminate;
   if(a.tagName==='SELECT')globalThis.syncStyledSelect?.(b);
  }
  return b;
 }
 function sync(){raf=0;if(root)syncNode(source)}
 function schedule(){if(root&&!raf)raf=requestAnimationFrame(sync)}
 function mount(){
  if(root){sync();return}
  root=syncNode(source);host.append(root);
  root.querySelectorAll('select').forEach(select=>globalThis.OGThemeSelect?.enhance(select));
  observer=new MutationObserver(schedule);observer.observe(source,{subtree:true,childList:true,attributes:true,characterData:true});
  document.addEventListener('og:simulation-frame',schedule);document.addEventListener('og:language',schedule);
 }
 function unmount(){
  if(!root)return;
  observer.disconnect();observer=null;cancelAnimationFrame(raf);raf=0;
  document.removeEventListener('og:simulation-frame',schedule);document.removeEventListener('og:language',schedule);
  root.remove();root=null;drag=null;sourceOf=new WeakMap();copyOf=new WeakMap();
 }
 function relay(e){
  if(!root?.contains(e.target))return;
  const a=sourceOf.get(e.target);if(!a||!source.contains(a))return;
  if(e.type==='input'||e.type==='change'){
   if(!a.matches('input,select,textarea'))return;
   a.value=e.target.value;if(a.tagName==='INPUT')a.checked=e.target.checked;
   a.dispatchEvent(new Event(e.type,{bubbles:true}));schedule();return;
  }
  if(e.type==='toggle'&&a.tagName==='DETAILS'){if(a.open!==e.target.open)a.open=e.target.open;schedule();return}
  if(e.type==='click'){
   const control=e.target.closest('button,[role="button"],a'),target=sourceOf.get(control);
   if(!target||!source.contains(target))return;
   e.preventDefault();e.stopPropagation();target.click();schedule();
  }else if(e.type==='keydown'&&e.target.matches('button,[role="tab"]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   const forwarded=new KeyboardEvent('keydown',{key:e.key,bubbles:true,cancelable:true});
   if(!a.dispatchEvent(forwarded))e.preventDefault();schedule();
  }
 }
 for(const type of ['click','input','change','toggle','keydown'])host.addEventListener(type,relay,true);
 function seek(e,chart){
  const original=sourceOf.get(chart),rect=chart.querySelector('svg')?.getBoundingClientRect();
  if(rect?.width&&original?.ogSeekFraction)original.ogSeekFraction(((e.clientX-rect.left)/rect.width*1000-60)/900);
  schedule();
 }
 host.addEventListener('pointerdown',e=>{
  if(e.button!==0||!root?.contains(e.target))return;
  const chart=e.target.closest('[data-mirror-id="snChart"],[data-mirror-id="starCurve"]');
  if(!chart||!sourceOf.get(chart)?.ogSeekFraction)return;
  e.preventDefault();drag={chart,id:e.pointerId};chart.setPointerCapture(e.pointerId);seek(e,chart);
 });
 host.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)seek(e,drag.chart)});
 for(const type of ['pointerup','pointercancel'])host.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;if(type==='pointerup')seek(e,drag.chart);drag=null});
 return {mount,unmount,sync:schedule};
}
globalThis.OGSharedPanelView=Object.freeze({create});
})();

;
/* Pure source presentation. All formula blocks use FormulaSchema. */
(function(root){
'use strict';
function create(defs){
const {mainTex,mainTarget}=defs;
function mainPreviewTex(value){
 const raw=String(value).trim().replace(/log₁₀/g,'log10').replace(/²/g,'^2').replace(/³/g,'^3');
 const tokens=raw.match(/(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?|log10|min(?=\s*\()|max(?=\s*\()|[()+\-−×*/^√=,%·]|[^0-9()+\-−×*/^√=,%·\s]+(?:\s+(?!min\s*\(|max\s*\(|log10)[^0-9()+\-−×*/^√=,%·\s]+)*/gi)||[];
 let i=0;
 const atom=()=>{
  const tok=tokens[i++];if(tok===undefined)return '';
  if(tok==='('){const v=seq(')');if(tokens[i]===')')i++;return '('+v+')'}
  if(tok==='√'){return '\\sqrt{'+atom()+'}'}
  if(tok==='min'||tok==='max')return '\\'+tok+' ';
  if(tok==='log10')return '\\log_{10} ';
  if(/^(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(tok)){
   const v=tok.split(/e/i);return v.length===2?v[0]+'\\times10^{'+v[1]+'}':tok;
  }
  const op={'×':'\\times ','*':'\\times ','−':'-','·':'\\cdot ','%':'\\%','/':'/','+':'+','-':'-','=':'=',',':','};
  if(Object.hasOwn(op,tok))return op[tok];
  return tok.trim()?mainTex(tok.trim()):'';
 };
 function seq(stop){
  let out='';
  while(i<tokens.length&&tokens[i]!==stop){
   if(tokens[i]==='^'){
    i++;let exp=atom();if(exp.startsWith('(')&&exp.endsWith(')'))exp=exp.slice(1,-1);
    out+='^{'+exp+'}';
   }else out+=atom();
  }
  return out;
 }
 return seq();
}
function sourcePresentation(item,sheet,context,conditions){
 if(item.formulaSource!==1)throw new Error('Source is not a FormulaSchema record: '+item.era+'|'+item.group);
 const rule=String(typeof item.rule==='function'?item.rule():item.rule??'');
 const m=rule.match(/^\s*([×+−-])\s*(.*)$/s),op=m?.[1]||'',rhs=m?.[2]??rule;
 const label=typeof item.title==='function'?item.title():t(item.title);
 const target=item.target||mainTarget(item.era,item.group);
 const scope=item.orbitScope??null,preview=typeof item.previewTex==='function'?item.previewTex():item.previewTex;
 return {rule,op,rhs,scope,label,target,effectId:item.effectId,preview,scopeLabel:item.effectScopeLabel,fallback:conditions?rule:op==='+'||op==='−'||op==='-'?op+rhs:rhs};
}
return Object.freeze({sourcePresentation,mainPreviewTex});
}
root.OGFormulaLayout=Object.freeze({create});
})(globalThis);

;
/* One tree renderer for main and pocket formula hosts. No game-specific rule
 * calculations: source/legacy projection is injected by the definition layer. */
(function(root){
'use strict';
function create({defs,layout,groups,el,button,locateFormulaTarget}){
const {mainTex,canMainLocate,mainIsGameSource,mainRefTarget}=defs;
const {sourcePresentation,mainPreviewTex}=layout;
function template(id,parent){
 const node=document.getElementById('ogFormulaTemplate-'+id)?.content.firstElementChild?.cloneNode(true);
 if(!node)throw new Error('Missing formula template: '+id);
 parent.append(node);return node;
}
function clearTreeBranch(slot){
 const owner=slot.parentElement?.closest('.og-tree-branch,.og-tree-root');
 if(owner){
  for(const link of owner.querySelectorAll('[aria-expanded=true]'))if(link.closest('.og-tree-branch,.og-tree-root')===owner)link.setAttribute('aria-expanded','false');
  for(const row of owner.querySelectorAll('.og-named-equation'))if(row.closest('.og-tree-branch,.og-tree-root')===owner)delete row.ogSelectedLink;
 }
 releaseOrbitalEquations(slot);slot.remove();
}
// Item provenance belongs to the opened item, not a duplicate list
// below every equation in which the item happens to be referenced.
function renderMainItemProvenance(head,target){
 if(!mainIsGameSource(target))return;
 const category=target.category||groups(target.era).find(x=>x.id===target.group)?.category;
 const label=[t('CF_MECHANISM_'+target.era),category?t(category):''].filter(Boolean).join(' · ');
 const meta=el('small','og-tree-item-provenance',label,head);
 meta.dataset.provenanceEra=target.era;meta.dataset.provenanceGroup=target.group;
 if(category)meta.dataset.provenanceCategory=category;
}
function mainToggle(anchor,target,ancestors,host){
 if(!target||!host||ancestors.has(target.key))return false;
 const owner=host.closest('.og-tree-branch,.og-tree-root');if(!owner)return false;
 const existing=[...host.children].find(x=>x.dataset.treeKey===target.key);
 // Only one direct child is open at each depth. Never open siblings or descendants.
 for(const slot of [...owner.querySelectorAll('.og-tree-branch')])if(slot.parentElement.closest('.og-tree-branch,.og-tree-root')===owner)clearTreeBranch(slot);
 if(existing)return true;
 const slot=template('branch',host);slot.dataset.treeKey=target.key;
 const head=slot.querySelector('.og-tree-branch-head');
 const title=button(head,target.title,'og-tree-branch-title',()=>clearTreeBranch(slot));
 title.setAttribute('aria-label',target.title+' · '+t('MAIN_COLLAPSE'));
 renderMainItemProvenance(head,target);
 if(canMainLocate(target))button(head,t('OF_LOCATE_ITEM'),'og-tree-locate',()=>{
  if(!locateFormulaTarget(target))buttonNotice(head,t('MAIN_NO_LOCATION'));
 });
 const next=new Set(ancestors);next.add(target.key);
 for(const block of target.get())renderMainBlock(slot,block,next,target);
 anchor?.setAttribute('aria-expanded','true');
 const row=anchor?.closest('.og-named-equation');
 if(row){
  const label=anchor.textContent.replace(/\s/g,'');
  const peers=[...row.querySelectorAll('.og-formula-link')].filter(x=>x.textContent.replace(/\s/g,'')===label);
  row.ogSelectedLink=anchor.dataset.formulaTargetKey?{key:anchor.dataset.formulaTargetKey,semanticId:[...anchor.classList].find(c=>c.startsWith('og-semantic-ref-'))}:{label,index:peers.indexOf(anchor)};
 }
 return true;
}
function buttonNotice(head,label){if(!head.querySelector('.og-tree-cycle'))el('small','og-tree-cycle',label,head)}
function lineExpansion(line){
 let host=line.nextElementSibling;
 if(!host?.classList.contains('og-tree-line-children')){host=el('div','og-tree-line-children',null);line.after(host)}
 return host;
}
function treeButton(parent,label,target,ancestors,host,cls='og-tree-link og-formula-link'){
 let b;
 const activate=()=>mainToggle(b,target,ancestors,host);
 if(canMainLocate(target))b=button(parent,label,cls,activate);
 else{
  b=el('span',cls+' og-math-source-link',null,parent);
  globalThis.katex.render(mainTex(label),b,{throwOnError:true,displayMode:false,strict:'ignore'});
  b.tabIndex=0;b.setAttribute('role','link');b.setAttribute('aria-label',label);
  b.addEventListener('click',activate);
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}});
 }
 b.dataset.formulaTargetKey=target.key;b.setAttribute('aria-expanded','false');return b;
}
function renderMainPreview(parent,rule){
 const value=el('span','og-equation-value',null,parent);
 try{const tex=mainPreviewTex(rule);globalThis.katex.render(tex,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=tex;}
 catch{value.textContent=rule;}
}
function renderMainSheet(parent,sheet,ancestors,context,conditions=false){
 if(!sheet.sections?.some(x=>x.items.length))return;
 const root=template('sheet',parent);if(sheet.direct)root.classList.add('og-tree-direct-sources');
 if(sheet.formulaTex){
  const start=el('div','og-equation-start',null,root);
  globalThis.katex.render(sheet.formulaTex,start,{throwOnError:true,displayMode:false,strict:'ignore'});start.dataset.tex=sheet.formulaTex;
 }else if(sheet.title||sheet.base){
  const start=el('div','og-equation-start',null,root);
  if(sheet.title)el('strong','',sheet.title,start);
  if(sheet.base){const base=el('span','og-equation-base',null,start);const ops=sheet.sections.flatMap(x=>x.items).map(x=>String(OGCombinedFormulas.factorEffect(x)||'').trim());const additive=ops.some(x=>/^[+−-]/.test(x))&&!ops.some(x=>/^×/.test(x));base.textContent=(sheet.title?'= ':'')+sheet.base+(conditions?'':additive?' + …':' × …');}
 }
 for(const {era,items} of OGFormulaSchema.sections(sheet.sections,OGCombinedFormulas.eras)){
  if(!items.length)continue;
  const group=template('era',root);group.dataset.factorEra=era;
  group.querySelector('.og-equation-era-title').textContent=t('CF_MECHANISM_'+era);
  for(const item of items){
   const r=template('source',group);
   const {scope,label,target,effectId,preview,scopeLabel,fallback}=sourcePresentation(item,sheet,context,conditions);
   const source=r.querySelector('.og-equation-source');
   const children=el('div','og-tree-source-children',null,group);
   if(target&&!ancestors.has(target.key)){
    const b=treeButton(source,label,target,ancestors,children,'og-factor-link og-tree-link og-formula-link');
    if(scopeLabel){const sub=el('sub','og-effect-scope',t(scopeLabel),b);sub.setAttribute('aria-hidden','true');}
    if(item.term)b.dataset.termLink=item.term;else{b.dataset.sourceEra=item.era;b.dataset.sourceGroup=item.group;b.title=OGCombinedFormulas.fullPath(item)}
   }else el('span','',label,source);
   const meta=el('div','og-main-source-meta',null,source);
   if(item.category)el('small','og-factor-category',t(item.category),meta);
   if(item.condition&&item.condition!=='GAME_UNLOCKED'){
    const condition=item.condition==='GAME_COMPLETED'?t('SN_ANOMALY_REWARD'):item.condition==='GAME_ACTIVE'?t('SN_CHALLENGE_PARAMETER'):typeof item.condition==='function'?item.condition():t(item.condition);
    el('small','og-equation-condition',condition,meta);
   }
   if(scope){
    const tag=el('small','og-orbit-scope',scope.label,meta);
    tag.dataset.orbitScope=scope.ids?scope.ids.join(','):'unspecified';
    if(!scope.ids)tag.classList.add('og-orbit-scope-unspecified');
   }
   if(!meta.childElementCount)meta.remove();
   if(effectId)r.dataset.effectId=effectId;
   if(preview){
    const value=el('span','og-equation-value',null,r);try{globalThis.katex.render(preview,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=preview}catch{value.remove()}
   }else if(fallback)renderMainPreview(r,fallback);
  }
 }
}
function renderMainBlock(parent,b,ancestors,context){
 if(b.definitionContext){context=b.definitionContext;ancestors=new Set([...ancestors,context.key]);}

 if(b.formulaSchema!==1)throw new Error("Non-schema formula block: "+context.key);
 const sheets=b.equations||[];
 if(b.mainSectionLabel)el('h4','og-main-formula-subheading',b.mainSectionLabel,parent);
 if(b.showDescription&&b.description&&b.lines?.length)el('p','og-main-formula-subheading',b.description,parent);
 const fallback=new Map(),ownSheets=[];
 const addTarget=(name,target,offer=true)=>{
  if(!name||!target||ancestors.has(target.key))return;
  if(offer)fallback.set(target.key,{...target,title:name});
 };
 for(const {name,target} of b.treeTargets||[])addTarget(name,target,false);
 for(const [i,sheet] of sheets.entries()){
  // A sheet is the direct expansion of a product term only when that term has
  // no explicit equation, or it is an untitled continuation of that equation.
  if(OGFormulaSchema.sheetPlacement(b,sheet)==='inline'){ownSheets.push(sheet);continue}
  const key=context.key+'|sheet:'+i;
  const target={key,title:sheet.title,era:'combined',group:key,get:()=>[OGFormulaSchema.equationBlock({title:sheet.title,sheets:[{...sheet,placement:'inline'}]})]};
  addTarget(sheet.title,target);
 }
 const visibleLines=b.lines||[],visibleRefs=b.refs||[],visibleSemantics=b.semanticLines||[];
 for(const target of b.mainReferences||[])addTarget(target.title,target);
 for(const r of b.related||[]){const x=mainRefTarget(r.ref,b);if(x)addTarget(r.label,x)}
 if(visibleLines.length){
  const eq=el('div','og-formula'+(b.mainSingleLine?' og-main-single-line':''),null,parent);
  eq.ogTreeNavigate={
   explicit:true,
   canSemantic:target=>!ancestors.has(target.key),
   semantic:(target,line,anchor)=>mainToggle(anchor,target,ancestors,lineExpansion(line)),

  };
  renderOrbitalEquations(eq,visibleLines,b.orbit??null,visibleRefs,b.named!==false,[],visibleSemantics);
  // Links actually present in the equation need no duplicate shortcut below.
  const linked=new Set([...eq.querySelectorAll('.katex-html [data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey));
  for(const key of linked)fallback.delete(key);

 }
 for(const sheet of ownSheets)renderMainSheet(parent,sheet,ancestors,context,!!sheet.conditions);
 if(fallback.size){
  const links=template('references',parent);
  const buttons=links.querySelector('.og-tree-reference-buttons');if(b.mainCatalogGrid)buttons.classList.add('og-catalog-grid');
  const children=links.querySelector('.og-tree-reference-children');
  for(const x of fallback.values()){
   const wrap=el('div','og-tree-reference',null,buttons);
   treeButton(wrap,x.title,x,ancestors,children);
  }
 }
 if(!visibleLines.length&&!sheets.length&&!fallback.size)el('p','og-popup-description',b.description||t('FORMULA_NO_EQUATION'),parent);
}
function renderFormulaRoot(root,context,{locator=false,back=null}={}){
 const heading=template('heading',root);
 heading.querySelector('h3').textContent=context.title;renderMainItemProvenance(heading,context);
 if(back)button(heading,t('MAIN_FORMULA_BACK'),'og-tree-link',back);
 if(locator&&canMainLocate(context))button(heading,t('OF_LOCATE_ITEM'),'og-tree-locate',()=>locateFormulaTarget(context));
 for(const b of context.get())renderMainBlock(root,b,new Set([context.key]),context);
}

return Object.freeze({renderFormulaRoot});
}
root.OGFormulaRenderer=Object.freeze({create});
})(globalThis);

;
/* Shared formula inspector: source expressions remain owned by their original feature. */
(function(){
'use strict';
const $=id=>document.getElementById(id), pages=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const pageKeys=['NAV_ORBIT_I','NAV_STAR_II','NAV_SUPERNOVA','NAV_BLACKHOLE','NAV_GENESIS','NAV_MULTIVERSE','NAV_FREEZE','NAV_ETERNITY','NAV_REBIRTH','NAV_FALSE_VACUUM'];
const modules=OGFormulaModules,modulePages=modules.all().map(m=>m.page),allPages=[...modulePages,...pages];
const viewPage=()=>{const x=document.querySelector('.app-nav .active');return modules.pageForView(x?.dataset.viewTarget)||(x?.dataset.viewTarget==='orbital'?(orbitalSection==='map'?'II':'I'):x?.dataset.viewTarget==='supernova'?'III':x?.dataset.viewTarget==='blackhole'?'IV':x?.dataset.viewTarget==='genesis'?'V':x?.dataset.viewTarget==='multiverse'?'VI':x?.dataset.viewTarget==='freeze'?'VII':x?.dataset.viewTarget==='false-vacuum'?'X':null)};
const current=()=>{const p=viewPage();return ['I','II'].includes(p)&&['I','II'].includes(currentPage)||p==='VII'&&['VII','VIII','IX'].includes(currentPage)?currentPage:p};
const el=(tag,cls,txt,parent)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt)x.textContent=txt;if(parent)parent.append(x);return x};
const button=(parent,txt,cls,fn)=>{const b=el('button',cls,txt,parent);b.type='button';b.addEventListener('click',fn);return b};
const group=(id,key,get)=>({id,title:t(key),get:()=>[get()]});
// Index entries reuse the very same detail generators as Current.
function orbitalIndex(){
 const make=(kind,index,title,category)=>({id:kind+':'+index,title,category,locate:[kind,index],get:()=>[OGOrbitalFormulas.current({kind,index})]});
 return [...Array.from({length:8},(_,i)=>make('orbit',i,orbitName(i),'OF_INDEX_ORBITS')),
 ...Array.from({length:10},(_,i)=>make('upgrade',i,upgradeName(i),'OF_INDEX_UPGRADES')),
 ...[['overdrive','OR_OVERDRIVE'],['gravity','OR_GRAVITY'],['conjunction','OR_SYZYGY']].map(([id,k])=>make('mechanic',id,t(k),'OF_INDEX_MECHANICS'))];
}
function groups(p){
 if(p==='combined'){
  const ids=[...new Set([...mainRootIds,'mass','requirement',...modules.definitionSpecs().map(x=>x.key).filter(k=>k.startsWith('combined|term:')).map(k=>k.slice(9))])];
  return ids.map(id=>({id,title:mainRootLabels[id]?t(mainRootLabels[id]):OGCombinedFormulas.termName(id.slice(5)),menuCategory:'CF_MENU_PROGRESSION',get:()=>mainTarget('combined',id).get()}));
 }
 if(['VI','VII','VIII','IX','X'].includes(p))return globalThis.OGCombinedFormulas?.eraGroups(p)||[];
 if(p==='I')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentOrbitalFormula?.()||{title:t('FORMULA_CURRENT'),lines:[]}),...OGOrbitalFormulas.references().map(b=>({id:b.id,title:b.title,get:()=>[b]})),...orbitalIndex()];
 if(p==='II')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentStarFormula?.()||OGOrbitalFormulas.star(0)),...Array.from({length:37},(_,i)=>({id:'star'+i,title:starName(i),category:'OF_INDEX_STARS',optionGroup:OG_STAR_GROUPS.find(([,a,b])=>i>=a&&i<=b)?.[0]||'OF_STAR_ROOT',locate:['star',i],get:()=>[OGOrbitalFormulas.star(i)]})),...OGOrbitalFormulas.constellationKeys.map(k=>({id:'group:'+k,title:t(k),category:'OF_INDEX_CONSTELLATIONS',locate:['group',k],get:()=>[OGOrbitalFormulas.constellation(k)]}))];
 if(p==='III')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentNovaFormula?.()||OGNovaFormulas.detail('element','H')),
 ...OGNovaFormulas.references().map(b=>({id:b.id,title:b.title,get:()=>[b]})),
 ...SupernovaModel.milestones.map((exp,i)=>({id:'milestone-'+exp,title:t('SN_MILESTONE_PREFIX')+exp,category:'SN_MILESTONES',get:()=>{const b=OGNovaFormulas.milestoneReferences();return [{title:t('SN_MILESTONE_PREFIX')+exp,description:t('SN_M'+i,{NUMBER_1:({110:1,174:2,206:10,270:3,290:2})[exp]}),lines:[b.lines[i]],refs:[b.refs[i]],named:true,note:b.note}]}})),
 ...OG_NOVA_ELEMENTS.map(e=>({id:'element:'+e.symbol,title:e.symbol+' · '+t(e.nameKey),category:'OF_INDEX_ELEMENTS',locate:['element',e.symbol],get:()=>[OGNovaFormulas.detail('element',e.symbol)]})),
 ...Array.from({length:8},(_,i)=>({id:'anomaly:'+i,title:t('SN_A'+i),category:'OF_INDEX_ANOMALIES',locate:['anomaly',i],get:()=>[OGNovaFormulas.detail('anomaly',i)]}))];
 if(p==='V')return [...(globalThis.OGGenesisFormulas?.groups()||[]).filter(g=>g.id!=='freeze:mechanics'),...(globalThis.OGCombinedFormulas?.genesisExtra()||[])];
 return globalThis.ogBlackholeFormulaGroups?.()||[];
}

// A single reference resolver supplies both the visible breadcrumb and the
// actual navigation destination. General definitions take precedence.
let refCatalogLang=null,refCatalog=null;
function canonicalReferences(){
 if(refCatalog&&refCatalogLang===lang)return refCatalog;
 const index=new Map();
 for(const p of pages)for(const g of groups(p)){
  if(g.id==='current'||(g.category&&g.category!=='SN_MILESTONES'&&!['V','VI','VII','VIII','IX','X'].includes(p)))continue;
  for(const b of g.get())for(const ref of b.refs||[]){
   if(!ref)continue;
   if(index.has(ref))throw Error('Duplicate canonical formula: '+ref);
   index.set(ref,{page:p,group:g.id,title:g.title,category:g.category?t(g.category):undefined,block:b.title,ref});
  }
 }
 refCatalogLang=lang;refCatalog=index;return index;
}
function resolveReference(ref,context=null){
 if(typeof ref!=='string')return null;
 const canonical=canonicalReferences().get(ref);if(canonical)return canonical;
 if(['well-cost','well-ratio'].includes(ref))return {page:'I',group:'mechanic:gravity',title:t('OR_GRAVITY'),category:t('OF_INDEX_MECHANICS'),ref,local:true};
 if(['orbit-cost','cost-power','orbit-period'].includes(ref)){
  const selected=globalThis.ogCurrentOrbitalFormula?.();
  const i=Number.isInteger(context?.orbit)?context.orbit:Number.isInteger(selected?.orbit)?selected.orbit:0;
  return {page:'I',group:'orbit:'+i,title:orbitName(i),category:t('OF_INDEX_ORBITS'),ref,local:true};
 }
 return null;
}
const mobile=matchMedia('(max-width: 750px)');
const popup=el('section','og-formula-popup',null,document.body);popup.id='ogFormulaPopup';popup.hidden=true;popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','false');
const float=button(document.body,'','og-formula-trigger og-formula-float',()=>popup.hidden?openSection(mode):close());
let page='combined',id='energy',currentPage='I',last='',body,head,nav,sub,search,searchResults,sections,automationHost,simulationHost,formulaHost,mode='formula',pocketSearchTarget=null;
const currentIds=Object.fromEntries(allPages.map(p=>[p,'current']));
let lastGroups={...Object.fromEntries(modules.rows().map(([p,ids])=>[p,ids[0]])),I:'term:pulse',II:'catalog:II:stars',III:'catalog:III:elements',IV:'catalog:IV:upgrades',V:'catalog:V:tree',VI:'catalog:VI:distortions',VII:'catalog:VII:laws',VIII:'catalog:VIII:heavy',IX:'catalog:IX:crown',X:'catalog:X:vacuum',combined:'energy'};
let saved={};try{saved=JSON.parse(safeStorage.getItem('og-control-state')||'{}')||{}}catch{}
if(['automation','simulation','formula'].includes(saved.mode))mode=saved.mode;
if(['current','combined',...allPages].includes(saved.page))page=saved.page;
if(allPages.includes(saved.currentPage))currentPage=saved.currentPage;
if(saved.groups&&typeof saved.groups==='object')for(const p of [...allPages,'combined'])if(typeof saved.groups[p]==='string')lastGroups[p]=saved.groups[p];
const legacyMechanics={'mechanic:sources':'orbEnergyFormula','mechanic:collapse':'orbRewardFormula'};
if(lastGroups.I==='orbGravityFormula')lastGroups.I='orbCommonFormula';
if(legacyMechanics[lastGroups.I])lastGroups.I=legacyMechanics[lastGroups.I];
if(lastGroups.III==='snMilestoneFormula')lastGroups.III='milestone-40';
if(['snLowerFormula','snCapFormula','snResearchTex','snResetFormula'].includes(lastGroups.III))lastGroups.III='snRecordFormula';
if(lastGroups.IV==='0')lastGroups.IV='1';if(lastGroups.IV==='3')lastGroups.IV='research:2:0';if(lastGroups.IV==='4')lastGroups.IV='item:trial:0';
id=page==='current'?'current':modules.get(page)?.rootIds[0]??lastGroups[page];
// The floating inspector owns its selection independently of the main tree.
if(saved.currentIds&&typeof saved.currentIds==='object')for(const p of allPages)if(typeof saved.currentIds[p]==='string')currentIds[p]=saved.currentIds[p];
let restoring=true;
function persist(){if(restoring)return;
 safeStorage.setItem('og-control-state',JSON.stringify({open:!popup.hidden,mode,page,currentPage,groups:lastGroups,currentIds,searchTarget:pocketSearchTarget?.key||null}))
}

const auto=document.querySelector('.og-unified-automation'),marker=document.createComment('automation-home');auto.before(marker);
const sim=document.querySelector('.og-unified-simulator'),simMarker=document.createComment('simulation-home');sim.before(simMarker);
let geometry={};try{geometry=JSON.parse(safeStorage.getItem('og-control-window')||'{}')||{}}catch{}
function saveGeometry(){if(mobile.matches||popup.hidden)return;const r=popup.getBoundingClientRect();geometry={x:r.left,y:r.top,w:r.width,h:r.height};safeStorage.setItem('og-control-window',JSON.stringify(geometry))}
function locate(){if(popup.hidden||mobile.matches)return;const w=Math.min(innerWidth-20,Math.max(340,geometry.w||Math.min(710,innerWidth-40))),h=Math.min(innerHeight-20,Math.max(300,geometry.h||Math.min(700,innerHeight*.8)));popup.style.width=w+'px';popup.style.height=h+'px';popup.style.left=Math.max(10,Math.min(innerWidth-w-10,geometry.x??innerWidth-w-20))+'px';popup.style.top=Math.max(10,Math.min(innerHeight-h-10,geometry.y??innerHeight-h-65))+'px';popup.style.maxWidth=(innerWidth-parseFloat(popup.style.left)-10)+'px';popup.style.maxHeight=(innerHeight-parseFloat(popup.style.top)-10)+'px'}
function restoreAuto(){if(formulaHost?.parentNode===$('ogFullFormula'))content.append(formulaHost);for(const view of Object.values(sharedViews))view.unmount();if(auto.parentNode===automationHost)marker.after(auto);if(sim.parentNode===simulationHost)simMarker.after(sim)}
function mount(){if(mobile.matches){document.querySelector('.app-shell').append(popup);popup.classList.add('og-control-mobile');popup.classList.remove('og-compact');document.body.classList.toggle('og-mobile-formulas',!popup.hidden);popup.removeAttribute('style')}else{document.body.append(popup);popup.classList.remove('og-control-mobile');document.body.classList.remove('og-mobile-formulas');locate()}}
function close(){if(popup.hidden)return;saveGeometry();restoreAuto();releaseOrbitalEquations(body);popup.hidden=true;document.body.classList.remove('og-mobile-formulas');document.dispatchEvent(new CustomEvent('og:control-mode',{detail:fullSimulationView()?fullMode:null}));last='';float.setAttribute('aria-expanded','false');if(fullSimulationView()&&fullMode==='simulation')refreshSimulation();persist()}
const fullSimulationView=()=>!$('view-simulation').hidden;
let fullMode=safeStorage.getItem('og-full-control-section')||'simulation';
if(!['automation','simulation','formula'].includes(fullMode))fullMode='simulation';
function refreshSimulation(){requestAnimationFrame(()=>{if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls?.refresh();else globalThis.ogNovaControls?.refreshView()})}
// The main workbench owns its visible section. The pocket may borrow only
 // a section that is not currently displayed there; otherwise project a second view.
 function syncSharedPanels(){
  const main=fullSimulationView(),open=!popup.hidden;
  if(open&&mobile.matches&&main&&mode===fullMode&&mode!=='formula'){close();return}
  for(const [kind,component,home,host] of [['automation',auto,marker,automationHost],['simulation',sim,simMarker,simulationHost]]){
   const conflict=open&&main&&fullMode===kind&&mode===kind;
   const borrow=open&&mode===kind&&!conflict;
   if(borrow&&component.parentNode!==host)host.append(component);
   else if(!borrow&&component.parentNode===host)home.after(component);
   if(conflict)sharedViews[kind].mount();else sharedViews[kind].unmount();
  }
 }
 function setFullMode(next){
 if(!['automation','simulation','formula'].includes(next))return;
 fullMode=next;safeStorage.setItem('og-full-control-section',next);
 if(fullSimulationView()&&popup.hidden)document.dispatchEvent(new CustomEvent('og:control-mode',{detail:next}));
 if(popup.hidden)restoreAuto();
 $('ogFullAuto').hidden=next!=='automation';$('ogFullSim').hidden=next!=='simulation';$('ogFullFormula').hidden=next!=='formula';
 for(const b of $('ogFullControlTabs').querySelectorAll('button')){const active=b.dataset.fullSection===next;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1}
 syncSharedPanels();
  if(next==='formula'){renderMain()}else mainHost.remove()
 if(next==='simulation')refreshSimulation();persist();
}
function formulaVisible(){return !popup.hidden&&mode==='formula'}
function setMode(next){
 mode=next;document.dispatchEvent(new CustomEvent('og:control-mode',{detail:next}));
 formulaHost.hidden=next!=='formula';automationHost.hidden=next!=='automation';simulationHost.hidden=next!=='simulation';
  syncSharedPanels();
  if(next==='simulation'||fullSimulationView()&&fullMode==='simulation')refreshSimulation();
 sections.querySelectorAll('button').forEach(b=>{const active=b.dataset.section===mode;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
 if(next==='formula'){tabs();update(true)}persist()
}
// Only one root is visible; the others are opened by the top navigation.
const {mainOutputRootIds,mainEraRows,mainRootIds,mainRootLabels}=OGFormulaDirectories;
const mainRootMap={requirement:['V','genesis:mechanics'],clock:['I','main:clock'],energy:['I','orbEnergyFormula'],dust:['I','orbRewardFormula'],cores:['III','snCoreFormula'],dark:['IV','main:dark'],origin:['V','origin:reward'],shards:['VI','shards'],heat:['VII','main:heat'],mass:['IV','main:mass'],cap:['III','snRecordFormula'],'term:total':['I','main:term:total']};
const mainHost=el('div','og-control-pane og-control-formulas og-main-formulas',null);
const mainNav=el('nav','og-main-root-nav',null,mainHost);
mainNav.setAttribute('aria-label',t('CONTROL_FORMULAS'));
const mainSearchBox=el('div','og-formula-search',null,mainHost);
const mainSearchRow=el('div','og-formula-search-row',null,mainSearchBox);
const mainSearchInput=el('input','og-formula-search-input',null,mainSearchRow);mainSearchInput.type='search';mainSearchInput.autocomplete='off';
const mainSearchClear=button(mainSearchRow,'','og-formula-search-clear',()=>{mainSearchInput.value='';clearMainSearchPanel();renderMainSearch();renderMain()});
const mainSearchResults=el('div','og-formula-search-results',null,mainSearchBox);mainSearchResults.setAttribute('aria-live','polite');
const mainBody=el('div','og-popup-body og-tree-body',null,mainHost);
let mainSearchTarget=null,mainSearchPanel=null,mainIndex=null,mainIndexLang=null;
function clearMainSearchPanel(){if(mainSearchPanel)releaseOrbitalEquations(mainSearchPanel);mainSearchPanel=null;mainSearchTarget=null;}
mainSearchInput.addEventListener('input',()=>renderMainSearch());
mainSearchInput.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();mainSearchClear.click()}
 if(e.key==='Enter'){e.preventDefault();mainSearchResults.querySelector('button')?.click()}
});
const oldPocketAliases={
 'combined|term:chain':'orbit-mechanism',
 'I|orbEnergyFormula':'energy','I|orbCommonFormula':'orbit-mechanism','I|orbTouchFormula':'term:pulse',
 'I|orbTimeFormula':'clock','I|orbRewardFormula':'dust','I|orbPurchaseFormula':'orbit-mechanism',
 'III|snCoreFormula':'cores','IV|1':'void-mechanism','IV|2':'void-mechanism','IV|currency':'dark',
 'V|relic:general':'relic-mechanism','V|origin:reward':'origin','VI|shards':'shards',
 'VIII|heavy:overview':'catalog:VIII:heavy','IX|crown:overview':'catalog:IX:crown'
};
function mainFormulaIndex(){
 if(mainIndex&&mainIndexLang===lang)return mainIndex;
 const seeds=[...mainRootIds.map(g=>mainTarget('combined',g)),...['mass','requirement','term:total'].map(g=>mainTarget('combined',g)),...groups('combined').filter(g=>g.id.startsWith('term:')).map(g=>oldPocketAliases['combined|'+g.id]?pocketTarget('combined',g.id):mainTermTarget(g.id.slice(5))),
  ...Array.from({length:8},(_,i)=>[mainOrbitTarget(i),i?mainOrbitTarget(i,'rate'):null]).flat(),
  ...pages.flatMap(p=>groups(p).filter(g=>g.id!=='current').map(g=>pocketTarget(p,g.id)))];
 mainIndex=OGFormulaIndex.create({seeds,rootIds:mainRootIds,resolveItem:mainTarget,resolveTerm:mainTermTarget,resolveRef:mainRefTarget});mainIndexLang=lang;
 return mainIndex;
}
function renderMainSearch(){
 mainSearchResults.replaceChildren();
 const q=mainSearchInput.value.trim();mainSearchClear.hidden=!q&&!mainSearchTarget;
 if(!q)return;
 const hits=mainFormulaIndex().search(q);
 if(!hits.length){el('small','og-formula-search-empty',t('MAIN_FORMULA_NO_MATCH'),mainSearchResults);return}
 for(const r of hits){
  const b=button(mainSearchResults,'','og-formula-search-hit',()=>{clearMainSearchPanel();mainSearchTarget=r.target;mainSearchResults.replaceChildren();renderMain()});
  b.dataset.formulaSearchKey=r.key;el('span','',r.title,b);
  if(r.era&&r.era!=='combined')el('small','',t('CF_MECHANISM_'+r.era)+(r.category?' · '+t(r.category):''),b);
 }
}

let mainRenderKey='',mainRoot= safeStorage.getItem('og-main-formula-root')||'energy';
if(!mainRootIds.includes(mainRoot)&&modules.owner('combined',mainRoot))mainRoot=modules.owner('combined',mainRoot).rootIds[0];
if(!mainRootIds.includes(mainRoot))mainRoot=({mass:'void-mechanism',requirement:'genesis-mechanism','term:total':'energy'})[mainRoot]||'energy';
const mainPanels=new Map();
function mainSelect(p,g){
 const rootId=p==='combined'&&mainRootIds.includes(g)?g:Object.keys(mainRootMap).find(k=>mainRootMap[k][0]===p&&mainRootMap[k][1]===g);
 if(!rootId)return false;
 clearMainSearchPanel();mainSearchInput.value='';renderMainSearch();mainRoot=rootId;safeStorage.setItem('og-main-formula-root',rootId);renderMain();return true;
}
const defs=OGMainFormulaDefinitions.create({groups,resolveReference,locateTarget,pages});
const {mainTex,mt,mainOrbitTarget,mainTarget,mainTermTarget,mainRefTarget,mainItemTarget,canMainLocate}=defs;
const layout=OGFormulaLayout.create(defs);
let locatingFormula=false;
function locateFormulaTarget(target){locatingFormula=true;try{return mainLocate(target.era,target.group,target)}finally{locatingFormula=false}}
function mainLocate(p,g,entry){
 if(typeof entry?.locator==='function')return entry.locator()===true;
 if(modules.get(p))return modules.locate({era:p,group:g});
 if(entry?.locate){inspectItem(...entry.locate);return true}
 const view={I:'orbital',II:'orbital',III:'supernova',IV:'blackhole',V:'genesis',VI:'multiverse',VII:'freeze',VIII:'freeze',IX:'freeze'}[p];
 if(!view)return false;
 let selector=null,click=true;
 if(p==='VI'){
  if(g.startsWith('constant:'))selector='[data-item="CONST'+g.split(':')[1]+'"]';
  else if(g.startsWith('combo:'))selector='[data-item="COMBO'+g.split(':')[1]+'"]';
  else if(g.startsWith('distortion:')&&g!=='distortion:overview')selector='[data-distortion="'+g.split(':')[1]+'"] .late-dist-button';
  else if(g.startsWith('object:')){const ids=g.split(':').slice(1);const vol=ids.length===3?Number(ids.shift()):0;const root=$('view-multiverse');root?.querySelectorAll('.late-volume')[vol]?.click();selector='[data-object-index="'+ids.join(':')+'"]';}
  else if(g.startsWith('tree:'))selector='.late-node [data-i="LATE_MULTI_'+g.split(':')[1]+'"]';
  else if(g.startsWith('nature:'))selector='[data-i="LATE_NATURE_'+g.split(':')[1]+'"]';
  else if(g.startsWith('probe:rank:')){selector='.late-probe-ranks .late-detail:nth-child('+(Number(g.split(':')[2])+1)+')';click=false}
  else if(g.startsWith('probe:destination:'))selector='.late-route-node[data-probe-index="'+g.split(':')[2]+'"]';
  else if(g.startsWith('catalog:')){ $('view-multiverse')?.querySelectorAll('.late-volume')[0]?.click();selector='[data-catalog-category="'+g.split(':')[1]+'"]';click=true}
  else if(g==='primordial:veteran'){selector='.late-veteran';click=false}
 }else if(p==='VII'&&g.startsWith('law:'))selector='[data-law-index="'+g.split(':')[1]+'"]';
 else if(p==='VIII'&&g.startsWith('heavy:')&&g!=='heavy:overview')selector='[data-superheavy="'+g.split(':')[1]+'"]';
 else if(p==='IX'&&g.startsWith('crown:')&&g!=='crown:overview')selector='[data-crown-stage="'+(Number(g.split(':')[2])+1)+'"]';
 else if(p==='III'&&g.startsWith('milestone-')){selector='.sn-milestone[data-exp="'+g.split('-')[1]+'"]';click=false}
 const root=$('view-'+view),target=selector&&root?.querySelector(selector);
 // Never pretend to locate a game item when there is no known concrete anchor.
 if(!target)return false;
 document.querySelector('[data-view-target="'+view+'"]')?.click();
 for(let pane=target.closest('.late-tab-pane');pane;pane=pane.parentElement?.closest('.late-tab-pane')){
  if(pane.hidden)document.querySelector('[aria-controls="'+pane.id+'"]')?.click();
 }
 const actual=target.closest('button')||target;
 if(click&&actual.tagName==='BUTTON')actual.click();
 requestAnimationFrame(()=>{actual.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(actual)});
 return true;
}
const {renderFormulaRoot}=OGFormulaRenderer.create({defs,layout,groups,el,button,locateFormulaTarget});
function renderMain(){
 if(!fullSimulationView()||fullMode!=='formula')return;
 if(!mainHost.isConnected)$('ogFullFormula').append(mainHost);
 if(mainRenderKey!==lang){
  mainRenderKey=lang;
  for(const panel of mainPanels.values())releaseOrbitalEquations(panel);
  mainPanels.clear();mainBody.replaceChildren();mainNav.replaceChildren();
  clearMainSearchPanel();mainIndex=null;mainSearchInput.value='';
  mainSearchInput.placeholder=t('MAIN_FORMULA_SEARCH');mainSearchInput.setAttribute('aria-label',t('MAIN_FORMULA_SEARCH'));
  mainSearchClear.textContent=t('MAIN_FORMULA_CLEAR_SEARCH');renderMainSearch();

  for(const [key,ids] of [['MAIN_FORMULA_OUTPUTS',mainOutputRootIds],...mainEraRows.map(([era,ids])=>['CF_MECHANISM_'+era,ids])]){
   const group=el('div','og-main-nav-group',null,mainNav);
   el('small','og-main-nav-label',t(key),group);if(key.startsWith('CF_MECHANISM_'))group.dataset.formulaEra=key.slice(-key.split('_').at(-1).length);
   const buttons=el('div','og-main-nav-buttons',null,group);
   for(const id of ids){
    const b=button(buttons,t(mainRootLabels[id]),'og-main-root-button',()=>mainSelect('combined',id));b.dataset.mainRoot=id;
    b.setAttribute('aria-pressed','false');
   }
  }
 }
 for(const b of mainNav.querySelectorAll('[data-main-root]')){
  const active=!mainSearchTarget&&b.dataset.mainRoot===mainRoot;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 }
 if(mainSearchTarget){
  const context=mainSearchTarget;
  if(!mainSearchPanel){
   mainSearchPanel=el('article','og-tree-root og-popup-block');mainSearchPanel.dataset.rootFormula='search';mainSearchPanel.dataset.searchTarget=context.key;
   renderFormulaRoot(mainSearchPanel,context,{locator:true,back:()=>{clearMainSearchPanel();mainSearchInput.value='';renderMainSearch();renderMain()}});
  }
  if(mainSearchPanel.parentElement!==mainBody)mainBody.replaceChildren(mainSearchPanel);
  return;
 }
 let root=mainPanels.get(mainRoot);
 if(!root){
  const context=mainTarget('combined',mainRoot);if(!context)return;
  mainBody.replaceChildren();root=el('article','og-tree-root og-popup-block',null,mainBody);root.dataset.rootFormula=mainRoot;
  renderFormulaRoot(root,context);
  mainPanels.set(mainRoot,root);
 }
 if(root.parentElement!==mainBody)mainBody.replaceChildren(root);
}
function showGroup(p,g){
 if(!['combined',...allPages].includes(p)||g==='current'||!pocketTarget(p,g))return false;
 const module=modules.owner(p,g);
 if(module&&!mainRootIds.includes(g)){page=module.page;id=module.rootIds[0];lastGroups[page]=id;pocketSearchTarget=pocketTarget(p,g);tabs();update(true);persist();body.scrollTop=0;return true;}
 const target=pocketTarget(p,g),root=target.key.startsWith('combined|')?target.key.slice(9):null,owner=root&&rootOwner(root);
 pocketSearchTarget=null;page=owner||p;id=owner?root:g;lastGroups[page]=id;tabs();update(true);persist();body.scrollTop=0;return true
}
function inspectItem(kind,value){
 if(kind==='element')globalThis.ogInspectElement?.(value);
 else if(kind==='anomaly')globalThis.ogInspectAnomaly?.(value);
 else if(kind==='bh')globalThis.ogInspectBlackhole?.(value);
 else if(kind==='relic')globalThis.ogInspectRelic?.(value);
 else if(kind==='relic-set')globalThis.ogInspectRelicSet?.(value);
 else if(kind==='origin-tree')globalThis.ogInspectOriginTree?.(value);
 else if(kind==='vacuum')globalThis.ogInspectVacuum?.(value);
 else if(kind==='vacuum-rewrite')globalThis.ogInspectVacuumRewrite?.(value);
 else if(kind==='vacuum-research')globalThis.ogInspectVacuumResearch?.(value);
 else globalThis.ogInspectOrbital?.(kind,value);
}
function locateTarget(kind,value){
 for(const p of pages)for(const g of groups(p)){
  if(g.locate&&g.locate[0]===kind&&String(g.locate[1])===String(value))return {page:p,group:g.id};
 }
 return null;
}
function navigateItem(kind,value){
 if(kind==='ref')return showReference(value);
 const target=locateTarget(kind,value);
 if(target)return followGroup(target.page,target.group);
 inspectItem(kind,value);return true;
}
function followGroup(p,g){
 if(p==='combined')return showGroup(p,g);
 const entry=groups(p).find(x=>x.id===g);if(!entry)return false;
 const targetSelector={I:'[data-orbital-section=orbit]',II:'[data-orbital-section=map]',III:'[data-view-target=supernova]',IV:'[data-view-target=blackhole]',V:'[data-view-target=genesis]',VI:'[data-view-target=multiverse]',VII:'[data-view-target=freeze]',VIII:'[data-view-target=freeze]',IX:'[data-view-target=freeze]'}[p];
 const canonical=mainTarget(p,g);
 if(canonical&&canMainLocate(canonical))locateFormulaTarget(canonical);
 else {
  if(viewPage()!==p)document.querySelector(targetSelector)?.click();
  if(p==='VIII'||p==='IX')document.getElementById(p==='VIII'?'heavyElementSection':'crownStarSection')?.scrollIntoView({block:'start'});
 }
 currentPage=p;currentIds[p]=g;page='current';id='current';show();setMode('formula');tabs();update(true);persist();return true;
}
function jumpTerm(id){
 return showGroup('combined',id==='clock'?'clock':'term:'+id);
}
function searchPaths(){
 const q=search.value.trim();searchResults.replaceChildren();searchResults.hidden=!q;
 if(!q)return;
 const hits=mainFormulaIndex().search(q,60);
 for(const r of hits){
  const label=[r.era==='combined'?t('CF_COMBINED'):r.era,r.category?t(r.category):'',r.title].filter(Boolean).join(' · ');
  const b=button(searchResults,label,'og-formula-search-hit',()=>{
   search.value='';searchResults.hidden=true;
   if(r.era==='combined'&&mainRootIds.includes(r.group)){showGroup('combined',r.group);return}
   pocketSearchTarget=r.target;update(true);body.scrollTop=0;persist();
  });
  b.dataset.formulaSearchKey=r.key;
 }
 if(!hits.length)el('p','og-popup-description',t('CF_NO_MATCH'),searchResults);
}
function currentFormulaTarget(p){
 if(modules.get(p)){const selected=modules.get(p).current();return selected?mainTarget(p,selected):null;}
 const selected=currentIds[p];if(selected&&selected!=='current'){const target=pocketTarget(p,selected);if(target)return target;}
 const ref=p==='I'?globalThis.ogCurrentOrbitalFormulaId?.():p==='II'?globalThis.ogCurrentStarFormulaId?.():p==='III'?globalThis.ogCurrentNovaFormulaId?.():p==='IV'?globalThis.ogCurrentBlackholeFormulaId?.():p==='V'?'V|'+OGGenesisFormulas.currentId():p==='VI'?'combined|multiverse-mechanism':p==='VII'?'combined|freeze-mechanism':p==='VIII'?'VIII|heavy:overview':p==='IX'?'IX|crown:overview':p==='X'?'X|vacuum:3':null;
 if(!ref)return p==='IV'?mainTarget('combined','void-mechanism'):null;
 const at=ref.indexOf('|'),era=ref.slice(0,at),group=ref.slice(at+1);
 if(p==='IV'&&group.startsWith('item:')){
  const alias={phase:'void-mechanism','phase-flow':'term:power',power:'term:power',mass:'mass','mass-effect':'term:mass',singularity:'dark',spin:'void-mechanism'};
  if(alias[group.slice(5)])return mainTarget('combined',alias[group.slice(5)]);
 }
 return pocketTarget(era,group);
}
function rootOwner(id){
 if(mainOutputRootIds.includes(id))return 'combined';
 return mainEraRows.find(([,ids])=>ids.includes(id))?.[0]||null;
}
function pocketRoots(p){
 return p==='combined'?mainOutputRootIds:mainEraRows.find(([era])=>era===p)?.[1]||[];
}
// Compatibility calls from old game buttons resolve into the shared directory,
// never into a second, competing formula catalogue.
function pocketTarget(p,g){
 const canonical=oldPocketAliases[p+'|'+g]||g;
 return mainRootIds.includes(canonical)?mainTarget('combined',canonical):mainTarget(p,canonical);
}
function update(force=false){
 if(!formulaVisible()||!force)return;
 const canonical=pocketSearchTarget||(page==='current'?currentFormulaTarget(currentPage):pocketTarget(page,id));
 const key='canonical|'+lang+'|'+(canonical?.key||page+'|'+id);
 if(key===last)return;
 last=key;releaseOrbitalEquations(body);body.replaceChildren();body.classList.add('og-pocket-canonical');
 if(!canonical){el('p','og-popup-description',t('FORMULA_NO_EQUATION'),body);return;}
 const root=el('article','og-tree-root og-popup-block',null,body);root.dataset.pocketFormula=canonical.key;
 renderFormulaRoot(root,canonical,{locator:true,back:pocketSearchTarget?()=>{pocketSearchTarget=null;last='';update(true);persist()}:null});
}
let tabsKey='';
function choose(g){
 if(!pocketRoots(page).includes(g))return;
 pocketSearchTarget=null;page=rootOwner(g)||page;id=g;lastGroups[page]=g;tabs();update(true);persist();body.scrollTop=0;
}
function tabs(){
 const roots=pocketRoots(page);
 if(page!=='current'&&!modules.get(page)&&!pocketTarget(page,id)){id=mainEraRows.find(([era])=>era===page)?.[1][0]??roots[0];lastGroups[page]=id;}
 const canonical=page==='current'||!!modules.get(page)?null:pocketTarget(page,id);const activeRoot=canonical?.key.startsWith('combined|')?canonical.key.slice(9):id;
 search.hidden=false;
 const key=JSON.stringify([lang,page,!!modules.get(page)?id:null]);
 if(tabsKey!==key){
  tabsKey=key;nav.replaceChildren();sub.replaceChildren();
  search.placeholder=t('MAIN_FORMULA_SEARCH');search.setAttribute('aria-label',t('MAIN_FORMULA_SEARCH'));if(search.value)searchPaths();
  const cur=button(nav,t('FORMULA_CURRENT'),page==='current'?'active':'',()=>{pocketSearchTarget=null;currentPage=current()||currentPage;page='current';tabs();update(true);persist()});cur.dataset.formulaGroup='current';cur.dataset.formulaPage='current';
  for(const p of ['combined',...allPages]){
   const b=button(nav,p==='combined'?t('MAIN_FORMULA_OUTPUTS'):modules.get(p)?t(modules.get(p).label):p,p===page?'active':'',()=>{pocketSearchTarget=null;page=p;const available=pocketRoots(p);id=modules.get(p)?modules.get(p).rootIds[0]:pocketTarget(p,lastGroups[p])?lastGroups[p]:available[0];lastGroups[p]=id;tabs();update(true);persist();body.scrollTop=0});b.dataset.formulaPage=p;
   if(p!=='combined'){b.title=modules.get(p)?t(modules.get(p).label):t(pageKeys[pages.indexOf(p)]);b.setAttribute('aria-label',b.title)}
  }
  sub.hidden=page==='current'||!!modules.get(page);
  sub.className='og-popup-groups og-main-root-nav og-pocket-root-nav';
  for(const g of !!modules.get(page)?[]:roots){const b=button(sub,t(mainRootLabels[g]),'og-main-root-button',()=>choose(g));b.dataset.formulaGroup=g;b.dataset.pocketRoot=g;}
 }
 for(const b of sub.querySelectorAll('[data-pocket-root]')){const active=!pocketSearchTarget&&b.dataset.pocketRoot===activeRoot;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}
}
function controlsText(){float.textContent=t('CONTROL_PANEL');head.textContent=t('CONTROL_PANEL');popup.setAttribute('aria-label',head.textContent);popup.querySelector('.og-popup-close').textContent=t('FORMULA_CLOSE');for(const b of popup.querySelectorAll('[data-control-key]'))b.textContent=t(b.dataset.controlKey)}
function createHud(){
 const hud=el('section','og-control-hud',null,popup);
 const energy=el('div','og-hud-energy',null,hud),label=el('span','og-hud-label',null,energy);label.dataset.hudLabel='STAR_ENERGY';
 const line=el('div','og-hud-energy-line',null,energy);
 const value=el('strong','og-resource-value',null,line);value.dataset.resource='energy';value.id='ogHudEnergy';
 const rate=el('span','og-hud-rate',null,line);rate.id='ogHudRate';
 const wallet=el('div','og-hud-wallet',null,hud);
 for(const [kind,key] of [['dust','STAR_DUST'],['nova','SN_CORES'],['dark','OR_DARK_MATTER'],['origin','OR_ORIGIN']]){
 const cell=el('div','og-hud-currency',null,wallet),v=el('strong','og-resource-value',null,cell);v.dataset.resource=kind;v.dataset.hudLabel=key;v.id='ogHud-'+kind;
 }
 return hud;
}
const hudFmt=value=>OGWide.formatSimulationValue(value,lang);
function updateHud(){
 const f=globalThis.OGSimulationSession?.frame(),bh=f?.blackhole,source=f&&globalThis.OrbitalModel?.productionDisplay(f);
 const values={ogHudEnergy:f?.energy,ogHudRate:source?.total??f?.rate,'ogHud-dust':f?.dust,'ogHud-nova':f?.cores,'ogHud-dark':f?.darkMatter??bh?.dm,'ogHud-origin':f?.genesis?.origin??f?.origin??bh?.origin};
 for(const [key,value] of Object.entries(values)){const e=$(key);e.textContent=key==='ogHudRate'?(value==null?'—':'+'+hudFmt(value)+' / '+t('OR_S')):hudFmt(value);if(key==='ogHudRate')e.title=t('HUD_RATE_GAME')+' | '+t('HUD_RATE_REAL')+': '+hudFmt(f?.rate);}
 for(const e of hud.querySelectorAll('[data-hud-label]')){const label=t(e.dataset.hudLabel);if(e.classList.contains('og-hud-label'))e.textContent=label;else{e.title=label;e.setAttribute('aria-label',label+': '+e.textContent)}}
}
const top=el('header','og-popup-head',null,popup);head=el('h2','',null,top);button(top,'','og-popup-close',close);
top.addEventListener('pointerdown',e=>{if(mobile.matches||e.target.closest('button'))return;const r=popup.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;top.setPointerCapture(e.pointerId);
 const move=v=>{geometry={x:Math.max(0,Math.min(innerWidth-r.width,r.left+v.clientX-sx)),y:Math.max(0,Math.min(innerHeight-r.height,r.top+v.clientY-sy)),w:r.width,h:r.height};locate()};
 const end=()=>{top.removeEventListener('pointermove',move);top.removeEventListener('pointerup',end);top.removeEventListener('pointercancel',end);saveGeometry()};top.addEventListener('pointermove',move);top.addEventListener('pointerup',end);top.addEventListener('pointercancel',end)});
const hud=createHud();
const quick=el('nav','og-control-quick-nav',null,popup);
// Game-page shortcuts mirror the actual main dropdown; formula eras remain separate.
 const quickNumbers={orbital:'I & II',supernova:'III',blackhole:'IV',genesis:'V',multiverse:'VI',freeze:'VII & VIII & IX','false-vacuum':'X','cosmic-web':'XI'};
 for(const target of document.querySelectorAll('.app-nav [data-view-target]')){
  const view=target.dataset.viewTarget,number=quickNumbers[view];
  if(!number)continue;
  const b=button(quick,number,'',()=>{target.click();if(mobile.matches)close()});
  b.dataset.quickView=view;b.dataset.quickKey=target.dataset.i;
 }
 function syncQuick(){
 quick.setAttribute('aria-label',t('CONTROL_NAV'));
 for(const b of quick.children){
 const active=!document.querySelector('[data-view="'+b.dataset.quickView+'"]')?.hidden;
 b.title=t(b.dataset.quickKey);b.setAttribute('aria-label',b.title);
 b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false');
 }
}

const control=(parent,key,fn)=>{const b=button(parent,'','',fn);b.dataset.controlKey=key;b.setAttribute('role','tab');return b};
sections=el('nav','og-control-sections',null,popup);sections.setAttribute('role','tablist');
control(sections,'CONTROL_AUTO',()=>setMode('automation')).dataset.section='automation';
control(sections,'CONTROL_SIM',()=>setMode('simulation')).dataset.section='simulation';
control(sections,'CONTROL_FORMULAS',()=>setMode('formula')).dataset.section='formula';
const content=el('div','og-control-content',null,popup);
automationHost=el('div','og-control-pane og-control-automation',null,content);
simulationHost=el('div','og-control-pane og-control-simulation',null,content);
 const sharedViews={
  automation:OGSharedPanelView.create(auto,automationHost,'og-pocket-'),
  simulation:OGSharedPanelView.create(sim,simulationHost,'og-pocket-')
 };
 formulaHost=el('div','og-control-pane og-control-formulas',null,content);nav=el('nav','og-popup-pages',null,formulaHost);search=el('input','og-formula-search',null,formulaHost);search.type='search';search.addEventListener('input',searchPaths);search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchResults.querySelector('button')?.click()}if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';searchPaths()}});searchResults=el('div','og-formula-search-results',null,formulaHost);searchResults.hidden=true;sub=el('nav','og-popup-groups',null,formulaHost);body=el('div','og-popup-body',null,formulaHost);
function show(){popup.hidden=false;float.setAttribute('aria-expanded','true');mount();controlsText();syncQuick();tabs();updateHud()}
function open(p=current()||currentPage,g=null){pocketSearchTarget=null;if(modules.get(p)){const m=modules.get(p);currentPage=p;page=g==='current'||g&&!Object.hasOwn(m.labels,g)?'current':p;id=page==='current'?'current':m.rootIds[0];show();setMode('formula');if(g&&Object.hasOwn(m.labels,g)&&!m.rootIds.includes(g))showGroup(p,g);return;}if(p==='V'&&g==='freeze:mechanics'){p='VII'}if(p==='combined'){show();setMode('formula');showGroup(p,g||lastGroups.combined);return}if(p==='I'&&g==='orbGravityFormula')g='orbCommonFormula';if(p==='IV'&&g==='0')g='1';if(p==='IV'&&g==='3')g='research:2:0';if(p==='IV'&&g==='4')g='item:trial:0';if(pages.includes(p)){if(!g||g==='current'){currentPage=p;page='current'}else{const target=pocketTarget(p,g),root=target?.key.startsWith('combined|')?target.key.slice(9):null,owner=root&&rootOwner(root);page=owner||p;id=owner?root:g;lastGroups[page]=id}}show();setMode('formula');if(mobile.matches)window.scrollTo(0,0)}
function openSection(section){show();setMode(section);if(mobile.matches)window.scrollTo(0,0)}
function navigateReference(target,sourceContext=null){
 if(!target)return false;
 const canonical=mainRefTarget(target.ref,sourceContext)||mainTarget(target.page,target.group);
 if(!canonical)return false;
 pocketSearchTarget=canonical;
 show();setMode('formula');update(true);body.scrollTop=0;
 requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.(body.querySelector('[data-pocket-formula]')));
 return true;
}
function showReference(ref){
 const activePage=page==='current'?currentPage:page,activeId=page==='current'?'current':id;
 const context=(page==='current'?currentFormulaTarget(activePage):mainTarget(activePage,activeId))?.get()[0];
 const direct=mainRefTarget(ref,context||{});if(direct){pocketSearchTarget=direct;show();setMode('formula');update(true);persist();return true;}
 const target=resolveReference(ref,context);
 return navigateReference(target,context);
}

// Public navigation operates on indexed keys, not translated names.
function byKey(key){return mainFormulaIndex().records.get(modules.canonicalKey(key))?.target??null;}
// Resolve the owning directory using the existing formula dependency graph.
 // Prefer an inline mechanism definition over an incidental cross-era reference.
 function pocketDirectory(target){
  const records=mainFormulaIndex().records;
  const rootKeys=mainRootIds.map(id=>'combined|'+id);
  if(rootKeys.includes(target.key))return target.key.slice(9);
  const candidates=[];
  for(const key of rootKeys){
   const root=records.get(key);if(!root)continue;
   const rid=key.slice(9),owner=rootOwner(rid);
   const refs=root.references.get(target.key);
   if(refs?.has('mechanism')){
    candidates.push({rid,rank:0,distance:1,era:owner===target.era?0:1});continue;
   }
   const pending=[{key,depth:0}],seen=new Set([key]);
   for(let i=0;i<pending.length;i++){
    const item=pending[i],rec=records.get(item.key);
    if(!rec)continue;
    if(item.key===target.key){
     candidates.push({rid,rank:1,distance:item.depth,era:owner===target.era?0:1});break;
    }
    for(const [next,kinds] of rec.references){
     if(seen.has(next)||![...kinds].some(k=>k!=='legacy-candidate'))continue;
     // Do not follow another directory merely because it is referenced.
     if(rootKeys.includes(next)&&next!==target.key)continue;
     seen.add(next);pending.push({key:next,depth:item.depth+1});
    }
   }
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.era-b.era||a.distance-b.distance);
  return candidates[0]?.rid??null;
 }
 function jumpFormula(key,{host='pocket'}={}){
 const target=byKey(key);if(!target)return false;
 if(host==='main'){
  document.querySelector('[data-view-target=simulation]')?.click();setFullMode('formula');
  clearMainSearchPanel();mainSearchTarget=target;mainSearchInput.value='';renderMainSearch();renderMain();return true;
 }
 if(host!=='pocket')throw new RangeError('Unknown formula host: '+host);
 const root=pocketDirectory(target),owner=root&&rootOwner(root);
  if(owner){page=owner;id=root;lastGroups[page]=root;}
  pocketSearchTarget=target.key==='combined|'+root?null:target;
  search.value='';searchResults.hidden=true;searchResults.replaceChildren();
  show();setMode('formula');update(true);body.scrollTop=0;persist();return true;
}
function locateByKey(key){const target=byKey(key);return !!target&&canMainLocate(target)&&locateFormulaTarget(target);}
globalThis.OGFormulaNavigation=Object.freeze({jump:jumpFormula,locate:locateByKey,resolve:byKey,list:()=>[...mainFormulaIndex().records.values()].map(r=>({key:r.key,title:r.title,era:r.era,group:r.group,root:r.root}))});
globalThis.OGFormulaPrefab={inspectMainFormula:key=>{const target=byKey(key);if(!target)return false;clearMainSearchPanel();mainSearchTarget=target;mainSearchInput.value='';renderMainSearch();renderMain();return true},mainFormulaKeys:()=>[...mainFormulaIndex().records.keys()],mainFormulaLocatableKeys:()=>[...mainFormulaIndex().records.values()].filter(r=>canMainLocate(r.target)).map(r=>r.key),mainFormulaAudit:()=>({...mainFormulaIndex().audit(),unregisteredAttachments:modules.variableSpecs().filter(v=>!mainFormulaIndex().records.has(v.key)||!mainFormulaIndex().records.has(v.attachTo)).map(v=>v.key),unresolvedAliases:modules.aliasSpecs().filter(x=>!byKey(x.target)).map(x=>x.key),unreachableRegisteredDefinitions:modules.definitionSpecs().filter(v=>!mainFormulaIndex().records.has(v.key)).map(v=>v.key),pocketMissing:[...pages,'combined'].flatMap(p=>groups(p).filter(g=>g.id!=='current'&&!mainTarget(p,g.id)).map(g=>p+'|'+g.id)),currentMissing:pages.filter(p=>!currentFormulaTarget(p))}),open,openSection,close,showReference,resolveReference,showGroup,followGroup,navigateItem,jumpTerm,selectCurrent:(p,g)=>{if(locatingFormula)return;pocketSearchTarget=null;currentPage=p;currentIds[p]=g||'current';page='current';id='current';if(formulaVisible()){tabs();update(true)}persist()},refresh:()=>{renderMain();if(formulaVisible()){tabs();update(true)}},isMobile:()=>mobile.matches};
$('simVeteranJump').addEventListener('click',()=>{close();mainLocate('VI','primordial:veteran')});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.addEventListener('og:formula-module-selection',e=>{if(page==='current'&&current()===e.detail.page){currentPage=e.detail.page;pocketSearchTarget=null;if(formulaVisible()){tabs();update(true)}persist()}});
document.addEventListener('og:view',()=>{syncQuick();if(fullSimulationView()){if(mobile.matches&&!popup.hidden)close();setFullMode(fullMode)}else{mainHost.remove();syncSharedPanels()}if(restoring)return;const p=viewPage();if(p&&page==='current'){currentPage=p;if(formulaVisible()){tabs();update(true)}}persist()});
document.addEventListener('og:language',()=>{controlsText();syncQuick();renderMain();if(pocketSearchTarget)pocketSearchTarget=mainFormulaIndex().records.get(pocketSearchTarget.key)?.target||null;if(formulaVisible()){tabs();update(true)}if(!popup.hidden)updateHud()});
window.addEventListener('resize',()=>{if(!popup.hidden)locate()});
mobile.addEventListener('change',()=>{if(!popup.hidden){mount();syncSharedPanels()}});
for(const edge of ['nw','ne','sw','se']){
 const handle=el('div','og-resize-handle og-resize-'+edge,null,popup);handle.setAttribute('aria-hidden','true');
 handle.addEventListener('pointerdown',e=>{if(mobile.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const r=popup.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;handle.setPointerCapture(e.pointerId);
 const move=v=>{const dx=v.clientX-sx,dy=v.clientY-sy,left=edge.includes('w')?Math.min(r.right-340,Math.max(10,r.left+dx)):r.left,right=edge.includes('e')?Math.max(r.left+340,Math.min(innerWidth-10,r.right+dx)):r.right,top=edge.includes('n')?Math.min(r.bottom-300,Math.max(10,r.top+dy)):r.top,bottom=edge.includes('s')?Math.max(r.top+300,Math.min(innerHeight-10,r.bottom+dy)):r.bottom;geometry={x:left,y:top,w:right-left,h:bottom-top};locate()};
 const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);saveGeometry()};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end)
 })
}
popup.addEventListener('pointerup',saveGeometry);
new ResizeObserver(()=>{if(!popup.hidden&&!mobile.matches){const r=popup.getBoundingClientRect();popup.classList.toggle('og-compact',r.height<=440);geometry.w=r.width;geometry.h=r.height;safeStorage.setItem('og-control-window',JSON.stringify({...geometry,x:r.left,y:r.top}))}}).observe(popup);
document.addEventListener('og:simulation-frame',()=>{if(!popup.hidden)updateHud()});
for(const b of $('ogFullControlTabs').querySelectorAll('button')){
 b.addEventListener('click',()=>setFullMode(b.dataset.fullSection));
 b.addEventListener('keydown',e=>{const list=[...$('ogFullControlTabs').querySelectorAll('button')],i=list.indexOf(b),n=e.key==='Home'?0:e.key==='End'?list.length-1:e.key==='ArrowLeft'?(i+list.length-1)%list.length:e.key==='ArrowRight'?(i+1)%list.length:-1;if(n>=0){e.preventDefault();list[n].click();list[n].focus()}});
}
document.addEventListener('DOMContentLoaded',()=>{controlsText();syncQuick();if(fullSimulationView())setFullMode(fullMode);if(saved.searchTarget)pocketSearchTarget=mainFormulaIndex().records.get(saved.searchTarget)?.target||null;if(saved.open){show();setMode(mode)}else setMode(mode);restoring=false;persist()});
})();

;
(function(){
'use strict';
const base=Object.freeze([1e15,1e30,3,1e10,1e6,10,100,2]);
const exponent=(resonance=false,law=false)=>(resonance?1.5:1)*(law?2:1);
function effect(i,resonance=false,law=false){return {requirement:.98,main:base[i]**exponent(resonance,law)}}
function format(n){return n>=1000?n.toExponential(2).replace('e+','e'):Number(n.toFixed(2)).toString()}
globalThis.OGUniverseConstants=Object.freeze({base,exponent,effect,format});
})();

;
/* Current VI display helpers shared by formulas, selection and analytic view. */
function dbLevelRule(i,unusedLocale,lv=4){
 const l=OGMultiverseSelection.empty();l[i]=lv;
 const x=OGMultiverseSelection.effects(l),f=n=>Number(n).toFixed(2),pct=n=>Math.round(n*100)+'%';
 return t('DB_LEVEL_RULE_'+i,{VALUE:[pct(x.priceGrowthMultiplier-1),f(x.energyExponent),f(x.timeMultiplier),f(x.initialMassLogMultiplier),f(x.massEffectExponent),x.powerReduction,f(x.massGrowthMultiplier),pct(x.genesisRequirementMultiplier-1)][i]});
}
const dbPairMembers=[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]];
const dbPairExtra=[.02,1.10,.02,.97,.97,1.10,.97,1];
const dbConstant=(prefix,i,resonance=true,law=false)=>[0,1,2].map(j=>prefix==="DB_CONSTANT"&&j===2?t(prefix+"_"+i+"_"+j,{NUMBER_1:"0.98",NUMBER_2:OGUniverseConstants.format(OGUniverseConstants.effect(i,resonance,law).main)}):t(prefix+"_"+i+"_"+j));
// Color samples from the eight in-game distortion identity dots.
const dbColors=['#eca842','#c9a2e6','#e4d56d','#c8d5e3','#9edfb1','#78a3e9','#9ddfe2','#ec84d5'];
const dbPairColors=dbPairMembers.map(([a,b])=>'color-mix(in srgb,'+dbColors[a]+' 50%,'+dbColors[b]+')');
const dbGlyphs=['◉','◈','◷','✧','⬡','☾','❄','◎'];
function dbBadge(i,level){const c=dbColors[i];return `<span class="db-badge" style="--db-accent:${c}"><span class="db-glyph">${dbGlyphs[i]}</span><span class="db-badge-name">${debuffName(i)}${level===undefined?'':` <small>Lv${level}</small>`}</span></span>`}

;
globalThis.OG_STAR_DATA = {"edges": [[0, 1], [1, 2], [2, 3], [2, 4], [3, 4], [4, 5], [4, 7], [5, 6], [6, 7], [0, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [0, 15], [15, 16], [15, 17], [17, 18], [17, 19], [19, 20], [19, 21], [19, 7], [0, 22], [22, 23], [23, 24], [24, 25], [25, 26], [25, 27], [26, 28], [14, 23], [0, 29], [29, 30], [29, 31], [30, 36], [30, 22], [31, 33], [33, 32], [32, 16], [32, 34], [34, 35], [33, 35], [35, 36]], "cost": [1, 2, 5, 12, 25, 60, 150, 400, 3, 6, 12, 30, 80, 250, 800, 2, 6, 15, 40, 100, 300, 1000, 2, 6, 15, 40, 300, 100, 1000, 2, 12, 5, 80, 30, 250, 800, 2500], "positions": [[510, 320], [365, 230], [270, 159], [230, 113], [226, 185], [173, 209], [145, 310], [200, 287], [660, 210], [672, 151], [725, 149], [762, 176], [802, 188], [828, 270], [841, 310], [391, 422], [367, 442], [252, 478], [284, 512], [168, 418], [198, 394], [98, 458], [678, 373], [819, 431], [858, 469], [833, 507], [793, 555], [878, 557], [805, 605], [548, 418], [583, 458], [523, 468], [442, 443], [482, 485], [436, 511], [479, 566], [530, 600]], "colors": ["#f1f4ff", "#b7a1ff", "#b7a1ff", "#b7a1ff", "#b7a1ff", "#b7a1ff", "#b7a1ff", "#b7a1ff", "#64e6ed", "#64e6ed", "#64e6ed", "#64e6ed", "#64e6ed", "#64e6ed", "#64e6ed", "#f8ae60", "#f8ae60", "#f8ae60", "#f8ae60", "#f8ae60", "#f8ae60", "#f8ae60", "#f4d36e", "#f4d36e", "#f4d36e", "#f4d36e", "#f4d36e", "#f4d36e", "#f4d36e", "#f986c4", "#f986c4", "#f986c4", "#f986c4", "#f986c4", "#f986c4", "#f986c4", "#f986c4"], "designations": ["α UMi", "κ Lyr", "α Lyr", "ε Lyr", "ζ Lyr", "δ Lyr", "γ Lyr", "β Lyr", "λ Pyx", "θ Pyx", "κ Pyx", "δ Pyx", "γ Pyx", "α Pyx", "β Pyx", "ν For", "μ For", "β For", "λ For", "α For", "ε For", "δ For", "α Hor", "ι Hor", "η Hor", "ζ Hor", "μ Hor", "λ Hor", "β Hor", "α Phe", "ε Phe", "μ Phe", "γ Phe", "β Phe", "δ Phe", "ζ Phe", "η Phe"]};

// Shared game constellation membership; Polaris is the separate root node.
globalThis.OG_STAR_GROUPS=Object.freeze([['STAR_LYRA',1,7],['STAR_PYXIS',8,14],['STAR_FORNAX',15,21],['STAR_CLOCK',22,28],['STAR_PHOENIX',29,36]].map(Object.freeze));

;
/* Static game parameters shared by the formula catalog and numerical engine. */
globalThis.OG_ORBITAL_DATA=Object.freeze({
 base:Object.freeze([10,1e2,1e4,1e6,1e8,1e10,1e13,1e17]),
 growth:Object.freeze([1.5,2.3,3.6,6,9,13,20,30]),
 period:Object.freeze([1,2,3.5,5.5,8,11,15,20]),
 upgradeCosts:Object.freeze([100,3e3,1e5,1e6,1e7,1e8,1e9,1e10,1e11,5e11])
});

;
/* Shared layer lifecycle. No DOM, wall clock, currency representation or game rules. */
globalThis.OGInstallProgression=function(){
'use strict';
const TICK_SECONDS=0.05;
const LEGACY_CYCLE_ENABLED=false; // old segment maps are not compatible with global ticks
const forecasts=new Map();
// Purchase is atomic: validate before touching balance or levels. Each layer
// supplies its own resource math (wide values or logarithmic balances).
function purchase({allowed=true,balance,cost,compare,subtract,commit}){
 if(!allowed||cost==null||!(compare(balance,cost)>=0))return false;
 commit(subtract(balance,cost));return true;
}
// Child layers own reset rules. Never resume production with a reset snapshot:
// resetFrom is transient inheritance only; resume preserves the whole state.
function childDriver(simulate,options){
 const run=overrides=>simulate({...options(),...overrides});
 return Object.freeze({
  advance:(snapshot,seconds,stopCondition,overrides={})=>run({...overrides,resume:snapshot,seconds,stopCondition}),
  resume:(snapshot,overrides={})=>run({...overrides,resume:snapshot,seconds:0}).points[0],
  reset:(snapshot,overrides={})=>run({...overrides,resume:null,resetFrom:snapshot,seconds:0}).points[0]
 });
}
// A command is dispatched by its owning layer, not by UI or forecast worker.
function isManualReset(q){
 return !!q&&(['supernova','singularity','genesis','freeze','bhBurst'].includes(q.kind)||q.kind==='lower'&&q.action==='collapse');
}
// All layers share a single manual big-reset slot per game tick.
function isBigReset(q){return isManualReset(q)&&q.kind!=='bhBurst';}
function selectManualResets(requests){
 let bigResetSeen=false;
 return uniquePurchases(requests).filter(q=>{
  if(!isManualReset(q))return false;
  if(!isBigReset(q))return true;
  if(bigResetSeen)return false;
  bigResetSeen=true;return true;
 });
}
function commandKey(q){
 if(isManualReset(q))return JSON.stringify([q.kind,q.kind==='lower'?q.action:null,null,null,null]);
 return JSON.stringify([q.kind,q.action??null,q.index??null,q.symbol??null,q.tier??null]);
}
function uniquePurchases(requests){
 const seen=new Set();
 return (Array.isArray(requests)?requests:[]).filter(q=>{
  if(!q||typeof q.kind!=='string')return false;
  const key=commandKey(q);
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
}
function dispatch(handlers,command){
 const handler=command&&Object.hasOwn(handlers,command.kind)?handlers[command.kind]:null;
 return handler?handler(command):false;
}
// The shared forecast entry point is used by local execution and both worker modes.
function registerForecast(kind,simulate){
 if(typeof simulate!=='function')throw TypeError('Invalid layer forecast: '+kind);
 forecasts.set(kind,simulate);
}
function forecast(kind,options){
 const run=forecasts.get(kind);if(!run)throw Error('Unknown forecast layer: '+kind);
 return run(options);
}
function handleForecast({data},post){
 try{post({result:forecast(data.kind,data.options)})}
 catch(e){post({error:String(e)})}
}
globalThis.OGProgression=Object.freeze({TICK_SECONDS,LEGACY_CYCLE_ENABLED,purchase,childDriver,dispatch,uniquePurchases,isManualReset,isBigReset,selectManualResets,commandKey,registerForecast,forecast,handleForecast});
};
globalThis.OGInstallProgression();
