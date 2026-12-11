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
