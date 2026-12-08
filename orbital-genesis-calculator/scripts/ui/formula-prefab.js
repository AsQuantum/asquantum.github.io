/* Shared formula inspector: source expressions remain owned by their original feature. */
(function(){
'use strict';
const $=id=>document.getElementById(id), pages=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const pageKeys=['NAV_ORBIT_I','NAV_STAR_II','NAV_SUPERNOVA','NAV_BLACKHOLE','NAV_GENESIS','NAV_MULTIVERSE','NAV_FREEZE','NAV_ETERNITY','NAV_REBIRTH','NAV_FALSE_VACUUM'];
const viewPage=()=>{const x=document.querySelector('.app-nav .active');return x?.dataset.viewTarget==='orbital'?(orbitalSection==='map'?'II':'I'):x?.dataset.viewTarget==='supernova'?'III':x?.dataset.viewTarget==='blackhole'?'IV':x?.dataset.viewTarget==='genesis'?'V':x?.dataset.viewTarget==='multiverse'?'VI':x?.dataset.viewTarget==='freeze'?'VII':x?.dataset.viewTarget==='false-vacuum'?'X':null};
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
  const entries=globalThis.OGCombinedFormulas?.combinedGroups()||[];
  const additional=mainRootIds.filter(id=>!entries.some(g=>g.id===id)).map(id=>({id,title:t(mainRootLabels[id]),menuCategory:'CF_MENU_PROGRESSION',get:()=>mainTarget('combined',id).get()}));
  return [...entries,...additional];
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
 for(const p of [...pages,'combined'])for(const g of groups(p)){
  if(g.id==='current'||p==='combined'&&!OGCombinedFormulas.combinedGroups().some(x=>x.id===g.id)||(g.category&&g.category!=='SN_MILESTONES'&&!['V','VI','VII','VIII','IX','X'].includes(p)))continue;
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
const currentIds=Object.fromEntries(pages.map(p=>[p,'current']));
let lastGroups={I:'term:pulse',II:'catalog:II:stars',III:'catalog:III:elements',IV:'catalog:IV:upgrades',V:'catalog:V:tree',VI:'catalog:VI:distortions',VII:'catalog:VII:laws',VIII:'catalog:VIII:heavy',IX:'catalog:IX:crown',X:'catalog:X:vacuum',combined:'energy'};
let saved={};try{saved=JSON.parse(safeStorage.getItem('og-control-state')||'{}')||{}}catch{}
if(['automation','simulation','formula'].includes(saved.mode))mode=saved.mode;
if(['current','combined',...pages].includes(saved.page))page=saved.page;
if(pages.includes(saved.currentPage))currentPage=saved.currentPage;
if(saved.groups&&typeof saved.groups==='object')for(const p of [...pages,'combined'])if(typeof saved.groups[p]==='string')lastGroups[p]=saved.groups[p];
const legacyMechanics={'mechanic:sources':'orbEnergyFormula','mechanic:collapse':'orbRewardFormula'};
if(lastGroups.I==='orbGravityFormula')lastGroups.I='orbCommonFormula';
if(legacyMechanics[lastGroups.I])lastGroups.I=legacyMechanics[lastGroups.I];
if(lastGroups.III==='snMilestoneFormula')lastGroups.III='milestone-40';
if(['snLowerFormula','snCapFormula','snResearchTex','snResetFormula'].includes(lastGroups.III))lastGroups.III='snRecordFormula';
if(lastGroups.IV==='0')lastGroups.IV='1';if(lastGroups.IV==='3')lastGroups.IV='research:2:0';if(lastGroups.IV==='4')lastGroups.IV='item:trial:0';
id=page==='current'?'current':lastGroups[page];
// The floating inspector owns its selection independently of the main tree.
if(saved.currentIds&&typeof saved.currentIds==='object')for(const p of pages)if(typeof saved.currentIds[p]==='string')currentIds[p]=saved.currentIds[p];
let restoring=true;
function persist(){if(restoring)return;
 safeStorage.setItem('og-control-state',JSON.stringify({open:!popup.hidden,mode,page,currentPage,groups:lastGroups,currentIds,searchTarget:pocketSearchTarget?.key||null}))
}

const auto=document.querySelector('.og-unified-automation'),marker=document.createComment('automation-home');auto.before(marker);
const sim=document.querySelector('.og-unified-simulator'),simMarker=document.createComment('simulation-home');sim.before(simMarker);
let geometry={};try{geometry=JSON.parse(safeStorage.getItem('og-control-window')||'{}')||{}}catch{}
function saveGeometry(){if(mobile.matches||popup.hidden)return;const r=popup.getBoundingClientRect();geometry={x:r.left,y:r.top,w:r.width,h:r.height};safeStorage.setItem('og-control-window',JSON.stringify(geometry))}
function locate(){if(popup.hidden||mobile.matches)return;const w=Math.min(innerWidth-20,Math.max(340,geometry.w||Math.min(710,innerWidth-40))),h=Math.min(innerHeight-20,Math.max(300,geometry.h||Math.min(700,innerHeight*.8)));popup.style.width=w+'px';popup.style.height=h+'px';popup.style.left=Math.max(10,Math.min(innerWidth-w-10,geometry.x??innerWidth-w-20))+'px';popup.style.top=Math.max(10,Math.min(innerHeight-h-10,geometry.y??innerHeight-h-65))+'px';popup.style.maxWidth=(innerWidth-parseFloat(popup.style.left)-10)+'px';popup.style.maxHeight=(innerHeight-parseFloat(popup.style.top)-10)+'px'}
function restoreAuto(){if(formulaHost?.parentNode===$('ogFullFormula'))content.append(formulaHost);if(auto.parentNode===automationHost)marker.after(auto);if(sim.parentNode===simulationHost)simMarker.after(sim)}
function mount(){if(mobile.matches){document.querySelector('.app-shell').append(popup);popup.classList.add('og-control-mobile');popup.classList.remove('og-compact');document.body.classList.toggle('og-mobile-formulas',!popup.hidden);popup.removeAttribute('style')}else{document.body.append(popup);popup.classList.remove('og-control-mobile');document.body.classList.remove('og-mobile-formulas');locate()}}
function close(){if(popup.hidden)return;saveGeometry();restoreAuto();releaseOrbitalEquations(body);popup.hidden=true;document.body.classList.remove('og-mobile-formulas');last='';float.setAttribute('aria-expanded','false');if(fullSimulationView()&&fullMode==='simulation')refreshSimulation();persist()}
const fullSimulationView=()=>!$('view-simulation').hidden;
let fullMode=safeStorage.getItem('og-full-control-section')||'simulation';
if(!['automation','simulation','formula'].includes(fullMode))fullMode='simulation';
function refreshSimulation(){requestAnimationFrame(()=>{if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls?.refresh();else globalThis.ogNovaControls?.refreshView()})}
// The main workbench owns its visible section. The pocket may borrow only
 // a section that is not currently displayed there; never leave a blank main pane.
 function syncSharedPanels(){
  const main=fullSimulationView(),open=!popup.hidden;
  if(open&&mobile.matches&&main&&mode===fullMode&&mode!=='formula'){close();return}
  for(const [kind,component,home,host] of [['automation',auto,marker,automationHost],['simulation',sim,simMarker,simulationHost]]){
   const conflict=open&&main&&fullMode===kind&&mode===kind;
   const borrow=open&&mode===kind&&!conflict;
   if(borrow&&component.parentNode!==host)host.append(component);
   else if(!borrow&&component.parentNode===host)home.after(component);
   host.querySelector('.og-shared-main-notice').hidden=!conflict;
  }
 }
 function setFullMode(next){
 if(!['automation','simulation','formula'].includes(next))return;
 fullMode=next;safeStorage.setItem('og-full-control-section',next);
 if(popup.hidden)restoreAuto();
 $('ogFullAuto').hidden=next!=='automation';$('ogFullSim').hidden=next!=='simulation';$('ogFullFormula').hidden=next!=='formula';
 for(const b of $('ogFullControlTabs').querySelectorAll('button')){const active=b.dataset.fullSection===next;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1}
 syncSharedPanels();
  if(next==='formula'){renderMain()}else mainHost.remove()
 if(next==='simulation')refreshSimulation();persist();
}
function formulaVisible(){return !popup.hidden&&mode==='formula'}
function setMode(next){
 mode=next;
 formulaHost.hidden=next!=='formula';automationHost.hidden=next!=='automation';simulationHost.hidden=next!=='simulation';
  syncSharedPanels();
  if(next==='simulation'||fullSimulationView()&&fullMode==='simulation')refreshSimulation();
 sections.querySelectorAll('button').forEach(b=>{const active=b.dataset.section===mode;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
 if(next==='formula'){tabs();update(true)}persist()
}
// Only one root is visible; the others are opened by the top navigation.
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
 'catalog:X:research':['X','FV_RESEARCH'],
 'catalog:X:mechanism':['X','FV_MECHANISM']
};
const mainEraRows=[
 ['I',['term:pulse','term:conj','term:well','catalog:I:orbits','catalog:I:upgrades','orbit-mechanism']],
 ['II',['catalog:II:stars','catalog:II:constellations','collapse-mechanism']],
 ['III',['catalog:III:elements','catalog:III:anomalies','catalog:III:milestones','cap']],
 ['IV',['catalog:IV:upgrades','catalog:IV:research1','catalog:IV:research2','catalog:IV:stages','catalog:IV:trials','void-mechanism']],
 ['V',['catalog:V:tree','catalog:V:relics','relic-mechanism','genesis-mechanism']],
 ['VI',['catalog:VI:distortions','catalog:VI:constants','catalog:VI:combinations','catalog:VI:tree','catalog:VI:nature','catalog:VI:catalog','catalog:VI:probe','observation-mechanism','multiverse-mechanism']],
 ['VII',['catalog:VII:laws','freeze-mechanism']],
 ['VIII',['catalog:VIII:heavy']],
 ['IX',['catalog:IX:crown']],
 ['X',['catalog:X:vacuum','catalog:X:research','catalog:X:mechanism']]
];
const mainRootIds=[...mainOutputRootIds,...mainEraRows.flatMap(([,ids])=>ids)];
const mainRootMap={requirement:['V','genesis:mechanics'],clock:['I','main:clock'],energy:['I','orbEnergyFormula'],dust:['I','orbRewardFormula'],cores:['III','snCoreFormula'],dark:['IV','main:dark'],origin:['V','origin:reward'],shards:['VI','shards'],heat:['VII','main:heat'],mass:['IV','main:mass'],cap:['III','snRecordFormula'],'term:total':['I','main:term:total']};
const mainRootLabels={...Object.fromEntries(Object.entries(mainCatalogs).map(([id,[era,key]])=>[id,key])),'relic-mechanism':'CF_RELIC_MECHANICS','observation-mechanism':'MAIN_OBSERVATION_MECHANISM','genesis-mechanism':'LATE_FORMULA_GENESIS_MECHANICS','collapse-mechanism':'MAIN_COLLAPSE_MECHANISM','void-mechanism':'MAIN_VOID_MECHANISM','multiverse-mechanism':'MAIN_MULTIVERSE_MECHANISM','freeze-mechanism':'MAIN_FREEZE_MECHANISM','orbit-mechanism':'MAIN_ORBIT_MECHANISM',requirement:'LATE_REQUIREMENT',clock:'SN_TIME_FLOW',energy:'OR_ENERGY_S',dust:'STAR_DUST',cores:'MAIN_CORES',dark:'MAIN_DARK',origin:'LATE_ORIGIN',shards:'MAIN_SHARDS',heat:'LATE_HEAT','vacuum-energy':'FV_ENERGY',mass:'BH_UI_MASS',cap:'MAIN_NOVA_MECHANISM','term:total':'OR_TOTAL_MULTIPLIER','term:pulse':'OR_OVERDRIVE','term:conj':'OR_SYZYGY','term:well':'OR_GRAVITY'};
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
 mainIndex=OGFormulaIndex.create({seeds,rootIds:mainRootIds,resolveItem:mainTarget,resolveTerm:mainTermTarget,resolveRef:mainRefTarget,deriveBlock:mainBlockDerived});mainIndexLang=lang;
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
if(!mainRootIds.includes(mainRoot))mainRoot=({mass:'void-mechanism',requirement:'genesis-mechanism','term:total':'energy'})[mainRoot]||'energy';
const mainPanels=new Map();
const combinedEntry=id=>OGCombinedFormulas.combinedGroups().find(g=>g.id===id);
function mainSelect(p,g){
 const rootId=p==='combined'&&mainRootIds.includes(g)?g:Object.keys(mainRootMap).find(k=>mainRootMap[k][0]===p&&mainRootMap[k][1]===g);
 if(!rootId)return false;
 clearMainSearchPanel();mainSearchInput.value='';renderMainSearch();mainRoot=rootId;safeStorage.setItem('og-main-formula-root',rootId);renderMain();return true;
}
const {mainTex,mt,orbitText,countName,rateName,frequencyName,settlementName,turnName,turnsName,mainDefinition,mainGameStep,mainChallenge,mainHeatReward,mainHeatChallenge,mainTwilight,mainEffects,mainChallengeTargets,mainOrbitPriceTable,mainOrbitPriceTarget,mainOrbitPeriodsTarget,mainTierBaseTarget,mainOrbitTierTarget,mainOrbitTarget,mainCapRate,mainCapAccumulated,mainCapReserve,mainCapValue,mainElementLevel,mainElementTex,mainMaxEnergy,mainDiskPower,mainDistortionFactor,mainDistortionDetail,mainDistortionSum,mainDistortionReward,mainShardReward,mainDistortionRewardSheet,mainDistortionRewardTarget,mainOriginDistortionTarget,mainNovaRecord,mainWellPriceGrowth,mainVeteranRhs,mainConstantBase,mainCanonicalEffects,mainResolveEffect,mainConstantEffect,mainPolishTarget,mainGenesisRequirement,mainTarget,mainTermTarget,mainRefTarget,mainItemTarget,canMainLocate,mainIsGameSource,mainSourcePreview}=OGMainFormulaDefinitions.create({groups,combinedEntry,mainRootLabels,mainCatalogs,resolveReference,locateTarget,pages});
let locatingFormula=false;
function locateFormulaTarget(target){locatingFormula=true;try{return mainLocate(target.era,target.group,target)}finally{locatingFormula=false}}
function mainLocate(p,g,entry){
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
  else if(g==='probe:effects'||g.startsWith('probe:effect:')){selector='.late-probe-route';click=false}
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
 const slot=el('section','og-tree-branch',null,host);slot.dataset.treeKey=target.key;
 const head=el('div','og-tree-branch-head',null,slot);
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
const mainOrbitScopes=Object.freeze({
 'III|anomaly:1':[0,1,2,3],
 'I|upgrade:6':[4,5,6,7],
 'II|star24':[6,7],
 'V|relic:7':[0,1,2,3],
 'V|relic:9':[4,5,6,7],
 'VI|object:1:1':[2],
 'VI|object:1:6':[2],
 'VI|object:1:7':[1],
 'VI|object:2:6':[7],
 'VI|object:1:5':[2],
 'VI|object:2:4':[7]
});
function mainOrbitScope(item){
 const key=item.era+'|'+item.group;
 if(Object.hasOwn(mainOrbitScopes,key))return {ids:mainOrbitScopes[key],label:mainOrbitScopes[key].map(orbitName).join(' · ')};
 return null;
}
// Render source rules as math, with localized labels retained as text atoms.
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
function renderMainPreview(parent,rule){
 const value=el('span','og-equation-value',null,parent);
 try{const tex=mainPreviewTex(rule);globalThis.katex.render(tex,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=tex;}
 catch{value.textContent=rule;}
}
const mainElementSourceContexts={
 H:['term:production'],He:['term:conj'],Li:['term:overdriveLimit','term:overdriveDecay'],
 C:['dust'],N:['term:well'],O:['term:revolution'],Ne:['term:production','term:all'],
 Na:['term:tier','tier:base'],Mg:['term:conjDuration'],S:['term:conjCharge'],Ar:['clock:flow','clock'],
 Al:['orbit-price'],K:['term:overdriveLimit'],Ca:['term:dust'],Ni:['term:production'],
 Cl:['term:production'],Cu:['term:auto'],Ag:['term:production'],Au:['dark'],U:['mass'],Fe:['cores']
};
function mainElementSourcePreview(target,context){
 if(!target||target.era!=='III'||!target.group.startsWith('element:'))return '';
 const symbol=target.group.split(':')[1],contexts=mainElementSourceContexts[symbol]||[];
 if(!contexts.some(x=>context.key==='combined|'+x||context.key.startsWith('combined|'+x+'|')||context.key.startsWith(x+'|')))return '';
 const name=mainTex(t('ELEMENT_'+symbol.toUpperCase()+'_NAME'));
 const lines=target.get().flatMap(b=>b.lines||[]).filter(l=>l.includes('=')&&(l.startsWith(name+'_{')||l.startsWith('{'+name+'_{')));
 const selected=symbol==='Li'?lines.filter(l=>l.split('=')[0].includes(mt(context.key.includes('overdriveDecay')?'OR_EFFECT_DECAY':'OF_OVERDRIVE_CAP'))):lines;
 if(selected.length!==1)return '';
 return selected[0].slice(selected[0].indexOf('=')+1);
}
function renderMainSheet(parent,sheet,ancestors,context,conditions=false){
 if(!sheet.sections?.some(x=>x.items.length))return;
 const root=el('section','og-equation-sheet og-tree-sheet'+(sheet.direct?' og-tree-direct-sources':''),null,parent);
 if(sheet.formulaTex){
  const start=el('div','og-equation-start',null,root);
  globalThis.katex.render(sheet.formulaTex,start,{throwOnError:true,displayMode:false,strict:'ignore'});
 }else if(sheet.title||sheet.base){
  const start=el('div','og-equation-start',null,root);
  if(sheet.title)el('strong','',sheet.title,start);
  if(sheet.base){const base=el('span','og-equation-base',null,start);const ops=sheet.sections.flatMap(x=>x.items).map(x=>String(OGCombinedFormulas.factorEffect(x)||'').trim());const additive=ops.some(x=>/^[+−-]/.test(x))&&!ops.some(x=>/^×/.test(x));base.textContent=(sheet.title?'= ':'')+sheet.base+(conditions?'':additive?' + …':' × …');}
 }
 for(const {era,items} of sheet.sections){
  if(!items.length)continue;
  const group=el('section','og-equation-era',null,root);group.dataset.factorEra=era;
  el('h4','og-equation-era-title',t('CF_MECHANISM_'+era),group);
  for(const item of items){
   const r=el('div','og-equation-row',null,group);
   let rule=OGCombinedFormulas.factorEffect(item)||'';if(context.key==='combined|term:overdriveLimit'&&item.group==='element:Li')rule='+0.04 × '+t('CF_CURRENT_LEVEL');if(context.key==='combined|term:overdriveLimit'&&item.group==='star7')rule='+0.1';if(context.key==='combined|term:overdriveDecay'&&item.group==='star7')rule='×0.5';if(item.group==='element:Cu'&&sheet.title===OGCombinedFormulas.termName('auto'))rule='+'+t('CF_CURRENT_LEVEL');const scope=mainOrbitScope(item);if(scope?.ids)rule=rule.split(' · ')[0];if(item.group==='group:STAR_LYRA'&&sheet.title===OGCombinedFormulas.termName('conjCharge'))rule='×0.7';const m=rule.match(/^\s*([×+−-])\s*(.*)$/s);
   let op=item.term?'×':m?.[1]||'',rhs=m?.[2]??rule;
   if(!op&&!conditions){const z=rule.match(/(?:^|\s)(×|\+|−)([^；;]+)$/s);if(z){op=z[1];rhs=z[2].trim()}}
   const source=el('div','og-equation-source',null,r);
   const label=item.term==='production'?t('MAIN_ENERGY_OUTPUT'):typeof item.title==='function'?item.title():t(item.title),
    target=item.target||(item.term==='overdrive'?mainTermTarget('pulse'):item.term?mainTermTarget(item.term):mainTarget(item.era,item.group));
   const mechanismPreview=item.term==='well'||item.term==='conjSpeed'||item.term==='overdrive'?
    mainTermTarget(item.term).get()[0].lines.find(l=>l.startsWith(mainTex(item.term==='overdrive'?t('OR_FORMULA_OVERDRIVE'):OGCombinedFormulas.termName(item.term))))?.split('=').slice(1).join('='):undefined;
   const children=el('div','og-tree-source-children',null,group);
   if(target&&!ancestors.has(target.key)){
    const b=treeButton(source,label,target,ancestors,children,'og-factor-link og-tree-link og-formula-link');
    if(item.effectScopeLabel||context.key==='combined|requirement:factor'&&/^constant:[0-7]$/.test(item.group)){const sub=el('sub','og-effect-scope',t(item.effectScopeLabel||'LATE_REQUIREMENT'),b);sub.setAttribute('aria-hidden','true');}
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
   const canonical=mainElementSourcePreview(target,context);
   const distortionIndex=item.era==='VI'&&/^distortion:[0-7]$/.test(item.group)?Number(item.group.split(':')[1]):-1;
   const effect=mainResolveEffect(item,context);
   if(effect)r.dataset.effectId=effect.id;
   const preview=effect?.rhs||mechanismPreview|| (distortionIndex>=0?mainDistortionFactor(distortionIndex):canonical?((op==='+'||op==='−'||op==='-')?op+canonical:canonical):item.previewTex);
   if(preview){
    const value=el('span','og-equation-value',null,r);try{globalThis.katex.render(preview,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=preview}catch{value.remove()}
   }else if(item.era==='II'&&item.group==='star16'&&!sheet.direct){
    const tex='\\min(10,1+'+mt('MAIN_WIND_MINUTES')+')',value=el('span','og-equation-value',null,r);globalThis.katex.render(tex,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=tex;
   }else if(rhs)renderMainPreview(r,conditions?rule:op==='+'||op==='−'||op==='-'?op+rhs:rhs);
  }
 }
}
function mainVisibleEquations(b,context,knownLabels){
 const labelMap=new Map(knownLabels),isLeaf=canMainLocate(context),children=[];
 const displayed=(b.lines||[]).map((line,i)=>({line,ref:b.refs?.[i],semantic:b.semanticLines?.[i]}))
  .filter(x=>!x.line.includes(mt('OF_OUTSIDE_CHALLENGE'))&&!(x.line.includes(mt('OR_SOURCE_OTHERWISE'))&&!x.line.includes('\\begin{cases}'))&&!x.line.includes('\\mathrm{full}'))
  .map(x=>({...x,line:x.line.replaceAll(mt('OR_SOURCE_SPARK_COUNT'),mainTex(countName(0))).replaceAll(mt('GAME_ENERGY_PRODUCTION'),mt('MAIN_ENERGY_OUTPUT')).replaceAll(mt('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),mt('MAIN_WELL_PER_LEVEL')).replaceAll(mt('OR_FORMULA_TERMS_27'),mt('MAIN_ORBIT_PURCHASE_COUNT')).replaceAll(mt('OF_OVERDRIVE_CAP'),mt('MAIN_OVERDRIVE_LIMIT'))}));
 const lines=displayed.map(x=>x.line),refs=displayed.map(x=>x.ref),semantics=displayed.map(x=>x.semantic);
 // Keep the primary equation on screen. Named secondary equations become
 // independent child definitions, never pre-expanded next to their parent.
 let visibleLines=lines,visibleRefs=refs,visibleSemantics=semantics;
 if(!isLeaf&&!b.mainAllLines&&lines.length>1){
  visibleLines=[lines[0]];visibleRefs=[refs[0]];visibleSemantics=[semantics[0]];
  for(let i=1;i<lines.length;i++){
   const line=lines[i];
   if(/^\\qquad/.test(line)){visibleLines.push(line);visibleRefs.push(refs[i]);visibleSemantics.push(semantics[i]);continue}
   const m=line.match(/^\\text\{([^}]+)\}(?:_\{[^}]+\}|_\w+)?(?:=|\\approx|\\ge|\\le)/);
   // Alternative conditions for the same output are part of its immediate equation.
   const first=lines[0].match(/^\\text\{([^}]+)\}/)?.[1];
   if(!m||m[1]===first){visibleLines.push(line);visibleRefs.push(refs[i]);visibleSemantics.push(semantics[i]);continue}
   if(labelMap.has(m[1]))continue;
   const key=context.key+'|line:'+i;
    const child={key,title:m[1],era:'combined',group:key,get:()=>[{title:m[1],named:b.named,lines:[line],refs:[refs[i]],semanticLines:[semantics[i]],termIds:b.termIds}]};
    children.push(child);labelMap.set(m[1],child);
  }
 }
 return {visibleLines,visibleRefs,visibleSemantics,children};
}
function mainBlockDerived(b,context,owner){
 const ancestors=new Set([owner.key,context.key]),known=new Map();
 const add=(name,target)=>{if(name&&target&&!ancestors.has(target.key))known.set(name,target)};
 add(t('BH_F_EFFECTIVE_TIME'),mainTarget('combined','clock'));add(t('MAIN_CAP_VALUE'),mainCapValue());
 add(t('BH_UI_MASS'),mainTarget('combined','mass'));add(t('SN_TIME_FLOW'),mainTermTarget('clock'));
 add(t('MAIN_CAP_GROWTH'),mainCapRate());add(t('MAIN_ENERGY_OUTPUT'),mainTermTarget('production'));
 for(const {name,target} of b.treeTargets||[])add(name,target);
 for(const [i,sheet] of (b.equations||[]).entries())if(b.lines?.length&&sheet.title)add(sheet.title,{key:context.key+'|sheet:'+i});
 const {visibleLines,children}=mainVisibleEquations(b,context,known);
 if(b.conditions?.length&&visibleLines.length){
  const sections=OGCombinedFormulas.eras.map(era=>({era,items:b.conditions.filter(x=>x.era===era)}));
  const key=context.key+'|conditions',title=t('MAIN_CONDITIONS');
  children.push({key,title,era:'combined',group:key,get:()=>[{title,equations:[{sections,conditions:true}]}]});
 }
 return children;
}
function renderMainBlock(parent,b,ancestors,context){
 if(b.definitionContext){context=b.definitionContext;ancestors=new Set([...ancestors,context.key]);}

 const isLeaf=canMainLocate(context),sheets=b.equations||[];
 if(b.mainSectionLabel)el('h4','og-main-formula-subheading',b.mainSectionLabel,parent);
 if(b.showDescription&&b.description&&b.lines?.length)el('p','og-main-formula-subheading',b.description,parent);
 const labelMap=new Map(),fallback=new Map(),ownSheets=[];
 const addTarget=(name,target,offer=true)=>{
  if(!name||!target||ancestors.has(target.key))return;
  labelMap.set(name,target);if(offer)fallback.set(target.key,{...target,title:name});
 };
 const direct=(id,title)=>{const x=mainTarget('combined',id);if(x)addTarget(title,x,false)};
 // Real time flow, upper limit and mass have their own formulas, not root cards.
 direct('clock',t('BH_F_EFFECTIVE_TIME'));addTarget(t('MAIN_CAP_VALUE'),mainCapValue(),false);
 direct('mass',t('BH_UI_MASS'));
 const flow=mainTermTarget('clock');if(flow)addTarget(t('SN_TIME_FLOW'),flow,false);
 addTarget(t('MAIN_CAP_GROWTH'),mainCapRate(),false);
 addTarget(t('MAIN_ENERGY_OUTPUT'),mainTermTarget('production'),false);
 for(const {name,target} of b.treeTargets||[])addTarget(name,target,false);
 for(const [i,sheet] of sheets.entries()){
  // A sheet is the direct expansion of a product term only when that term has
  // no explicit equation, or it is an untitled continuation of that equation.
  if(!b.lines?.length||!sheet.title){ownSheets.push(sheet);continue}
  const key=context.key+'|sheet:'+i;
  const target={key,title:sheet.title,era:'combined',group:key,get:()=>[{title:sheet.title,equations:[sheet]}]};
  addTarget(sheet.title,target);
 }
 // A challenge-labelled formula defines the active effect; its neutral
 // value is a simulation rule, not an extra equation in the main reader.
 const {visibleLines,visibleRefs,visibleSemantics,children:secondary}=mainVisibleEquations(b,context,labelMap);
 for(const child of secondary)addTarget(child.title,child);
 for(const target of b.mainReferences||[])addTarget(target.title,target);
 for(const id of context.key==='combined|energy'?[]:b.links||[]){const x=mainTermTarget(id);if(x)addTarget(x.title,x)}
 for(const r of b.related||[]){const x=mainRefTarget(r.ref,b);if(x)addTarget(r.label,x)}
 for(const item of [...(b.sources||[]),...(b.lateSources||[])]){const x=mainTarget(item.era,item.group);if(x)addTarget(x.title,x)}
 for(const {name,target} of b.treeTargets||[])addTarget(name,target,false);
 if(visibleLines.length){
  const eq=el('div','og-formula'+(b.mainSingleLine?' og-main-single-line':''),null,parent);
  eq.ogTreeNavigate={
   labels:labelMap,
   canSemantic:target=>!ancestors.has(target.key),
   semantic:(target,line,anchor)=>mainToggle(anchor,target,ancestors,lineExpansion(line)),
   leftLabels:new Map((b.leftLinkTargets||[]).filter(x=>x.target&&!ancestors.has(x.target.key)).map(x=>[x.name,x.target])),
   leftLabel:(name,line,anchor)=>mainToggle(anchor,(b.leftLinkTargets||[]).find(x=>x.name===name)?.target,ancestors,lineExpansion(line)),
   canTerm:id=>{const x=mainTermTarget(id);return !!x&&!ancestors.has(x.key)},
   canItem:(kind,value)=>{if(b.mainStrict)return false;if(kind==='orbit'&&context.key==='orbit-chain|'+value+'|count')return false;const x=mainItemTarget(kind,value,b);return !!x&&!ancestors.has(x.key)},
   canSource:item=>{if(b.mainStrict)return false;const x=mainTarget(item.era,item.group);return !!x&&!ancestors.has(x.key)},
   term:(id,line,anchor)=>mainToggle(anchor,mainTermTarget(id),ancestors,lineExpansion(line)),
   label:(name,line,anchor)=>mainToggle(anchor,labelMap.get(name),ancestors,lineExpansion(line)),
   item:(kind,value,line,anchor)=>mainToggle(anchor,mainItemTarget(kind,value,b),ancestors,lineExpansion(line)),
   source:(item,line,anchor)=>mainToggle(anchor,mainTarget(item.era,item.group),ancestors,lineExpansion(line))
  };
  if(b.termIds)eq.ogTermNavigate={ids:b.termIds};
  renderOrbitalEquations(eq,visibleLines,b.orbit??null,visibleRefs,b.named!==false,[...(b.sources||[]),...(b.lateSources||[])],visibleSemantics);
  // Links actually present in the equation need no duplicate shortcut below.
  const atoms=[...eq.querySelectorAll('.katex-html .og-formula-link')].map(x=>x.textContent.replace(/\s/g,''));
  for(const [key,x] of fallback)if(atoms.includes(x.title.replace(/\s/g,''))||(b.treeTargets||[]).some(t=>t.target?.key===key&&atoms.includes(t.name.replace(/\s/g,''))))fallback.delete(key);

 }
 for(const sheet of ownSheets)renderMainSheet(parent,sheet,ancestors,context,!!sheet.conditions);
 // Conditions are direct formula sources, but must be opened separately if
 // there is already a displayed equation.
 if(b.conditions?.length){
  const sections=OGCombinedFormulas.eras.map(era=>({era,items:b.conditions.filter(x=>x.era===era)}));
  if(!visibleLines.length)renderMainSheet(parent,{sections},ancestors,context,true);
  else{
   const key=context.key+'|conditions',title=t('MAIN_CONDITIONS');
   fallback.set(key,{key,title,era:'combined',group:key,get:()=>[{title,equations:[{sections,conditions:true}]}]});
  }
 }
 if(fallback.size){
  const links=el('div','og-tree-references',null,parent);
  const buttons=el('div','og-tree-reference-buttons'+(b.mainCatalogGrid?' og-catalog-grid':''),null,links);
  const children=el('div','og-tree-reference-children',null,links);
  for(const x of fallback.values()){
   const wrap=el('div','og-tree-reference',null,buttons);
   treeButton(wrap,x.title,x,ancestors,children);
  }
 }
 if(!visibleLines.length&&!sheets.length&&!fallback.size)el('p','og-popup-description',b.description||t('FORMULA_NO_EQUATION'),parent);
}
function renderFormulaRoot(root,context,{locator=false,back=null}={}){
 const heading=el('div','og-formula-detail-heading',null,root);
 el('h3','',context.title,heading);renderMainItemProvenance(heading,context);
 if(back)button(heading,t('MAIN_FORMULA_BACK'),'og-tree-link',back);
 if(locator&&canMainLocate(context))button(heading,t('OF_LOCATE_ITEM'),'og-tree-locate',()=>locateFormulaTarget(context));
 for(const b of context.get())renderMainBlock(root,b,new Set([context.key]),context);
}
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
 if(!['combined',...pages].includes(p)||g==='current'||!pocketTarget(p,g))return false;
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
 if(page!=='current'&&!pocketTarget(page,id)){id=mainEraRows.find(([era])=>era===page)?.[1][0]??roots[0];lastGroups[page]=id;}
 const canonical=page==='current'?null:pocketTarget(page,id);const activeRoot=canonical?.key.startsWith('combined|')?canonical.key.slice(9):id;
 const key=JSON.stringify([lang,page]);
 if(tabsKey!==key){
  tabsKey=key;nav.replaceChildren();sub.replaceChildren();
  search.placeholder=t('MAIN_FORMULA_SEARCH');search.setAttribute('aria-label',t('MAIN_FORMULA_SEARCH'));if(search.value)searchPaths();
  const cur=button(nav,t('FORMULA_CURRENT'),page==='current'?'active':'',()=>{pocketSearchTarget=null;currentPage=current()||currentPage;page='current';tabs();update(true);persist()});cur.dataset.formulaGroup='current';cur.dataset.formulaPage='current';
  for(const p of ['combined',...pages]){
   const b=button(nav,p==='combined'?t('MAIN_FORMULA_OUTPUTS'):p,p===page?'active':'',()=>{pocketSearchTarget=null;page=p;const available=pocketRoots(p);id=pocketTarget(p,lastGroups[p])?lastGroups[p]:available[0];lastGroups[p]=id;tabs();update(true);persist();body.scrollTop=0});b.dataset.formulaPage=p;
   if(p!=='combined'){b.title=t(pageKeys[pages.indexOf(p)]);b.setAttribute('aria-label',b.title)}
  }
  sub.hidden=page==='current';
  sub.className='og-popup-groups og-main-root-nav og-pocket-root-nav';
  for(const g of roots){const b=button(sub,t(mainRootLabels[g]),'og-main-root-button',()=>choose(g));b.dataset.formulaGroup=g;b.dataset.pocketRoot=g;}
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
const hudFmt=value=>{if(value==null)return '—';const v=typeof value==='string'&&Number.isFinite(Number(value))?Number(value):value;if(typeof v==='string'){const m=v.match(/^([0-9.]+)e([+-]?\d+)$/i);return m?Number(m[1]).toFixed(2)+'e'+Number(m[2]):'—'}return !Number.isFinite(v)?'—':Math.abs(v)>=1e5?v.toExponential(2).replace('e+','e'):v.toLocaleString(lang,{maximumFractionDigits:2})};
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
 const quickNumbers={orbital:'I & II',supernova:'III',blackhole:'IV',genesis:'V',multiverse:'VI',freeze:'VII & VIII & IX','false-vacuum':'X'};
 for(const target of document.querySelectorAll('.app-nav [data-view-target]')){
  const view=target.dataset.viewTarget,number=quickNumbers[view];
  if(!number)continue;
  const b=button(quick,number,'',()=>target.click());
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
 for(const host of [automationHost,simulationHost]){
  const notice=el('div','og-shared-main-notice',null,host);notice.hidden=true;
  const message=el('p','',null,notice);message.dataset.controlKey='CONTROL_SHARED_IN_MAIN';
  const action=button(notice,'','',()=>close());action.dataset.controlKey='CONTROL_RETURN_MAIN';
 }
formulaHost=el('div','og-control-pane og-control-formulas',null,content);nav=el('nav','og-popup-pages',null,formulaHost);search=el('input','og-formula-search',null,formulaHost);search.type='search';search.addEventListener('input',searchPaths);search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchResults.querySelector('button')?.click()}if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';searchPaths()}});searchResults=el('div','og-formula-search-results',null,formulaHost);searchResults.hidden=true;sub=el('nav','og-popup-groups',null,formulaHost);body=el('div','og-popup-body',null,formulaHost);
function show(){popup.hidden=false;float.setAttribute('aria-expanded','true');mount();controlsText();syncQuick();tabs();updateHud()}
function open(p=current()||currentPage,g=null){pocketSearchTarget=null;if(p==='V'&&g==='freeze:mechanics'){p='VII'}if(p==='combined'){show();setMode('formula');showGroup(p,g||lastGroups.combined);return}if(p==='I'&&g==='orbGravityFormula')g='orbCommonFormula';if(p==='IV'&&g==='0')g='1';if(p==='IV'&&g==='3')g='research:2:0';if(p==='IV'&&g==='4')g='item:trial:0';if(pages.includes(p)){if(!g||g==='current'){currentPage=p;page='current'}else{const target=pocketTarget(p,g),root=target?.key.startsWith('combined|')?target.key.slice(9):null,owner=root&&rootOwner(root);page=owner||p;id=owner?root:g;lastGroups[page]=id}}show();setMode('formula');if(mobile.matches)window.scrollTo(0,0)}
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

globalThis.OGFormulaPrefab={inspectMainFormula:key=>{const target=mainFormulaIndex().records.get(key)?.target;if(!target)return false;clearMainSearchPanel();mainSearchTarget=target;mainSearchInput.value='';renderMainSearch();renderMain();return true},mainFormulaKeys:()=>[...mainFormulaIndex().records.keys()],mainFormulaLocatableKeys:()=>[...mainFormulaIndex().records.values()].filter(r=>canMainLocate(r.target)).map(r=>r.key),mainFormulaAudit:()=>({...mainFormulaIndex().audit(),pocketMissing:[...pages,'combined'].flatMap(p=>groups(p).filter(g=>g.id!=='current'&&!mainTarget(p,g.id)).map(g=>p+'|'+g.id)),currentMissing:pages.filter(p=>!currentFormulaTarget(p))}),open,openSection,close,showReference,resolveReference,showGroup,followGroup,navigateItem,jumpTerm,selectCurrent:(p,g)=>{if(locatingFormula)return;pocketSearchTarget=null;currentPage=p;currentIds[p]=g||'current';page='current';id='current';if(formulaVisible()){tabs();update(true)}persist()},refresh:()=>{renderMain();if(formulaVisible()){tabs();update(true)}},isMobile:()=>mobile.matches};
$('simVeteranJump').addEventListener('click',()=>{close();mainLocate('VI','primordial:veteran')});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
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
