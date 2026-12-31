/* Shared formula inspector: source expressions remain owned by their original feature. */
(function(){
'use strict';
const $=id=>document.getElementById(id), pages=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
const pageKeys=['NAV_ORBIT_I','NAV_STAR_II','NAV_SUPERNOVA','NAV_BLACKHOLE','NAV_GENESIS','NAV_MULTIVERSE','NAV_FREEZE','NAV_ETERNITY','NAV_REBIRTH','NAV_FALSE_VACUUM','NAV_COSMIC_WEB'];
const modules=OGFormulaModules,modulePages=modules.all().map(m=>m.page),allPages=[...modulePages,...pages];
const viewPage=()=>{const x=document.querySelector('.app-nav .active');return modules.pageForView(x?.dataset.viewTarget)||(x?.dataset.viewTarget==='orbital'?(orbitalSection==='map'?'II':'I'):x?.dataset.viewTarget==='supernova'?'III':x?.dataset.viewTarget==='blackhole'?'IV':x?.dataset.viewTarget==='genesis'?'V':x?.dataset.viewTarget==='multiverse'?'VI':x?.dataset.viewTarget==='freeze'?'VII':x?.dataset.viewTarget==='false-vacuum'?'X':x?.dataset.viewTarget==='cosmic-web'?'XI':null)};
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
 if(['VI','VII','VIII','IX','X','XI'].includes(p))return globalThis.OGCombinedFormulas?.eraGroups(p)||[];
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
  if(g.id==='current'||(g.category&&g.category!=='SN_MILESTONES'&&!['V','VI','VII','VIII','IX','X','XI'].includes(p)))continue;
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
let lastGroups={...Object.fromEntries(modules.rows().map(([p,ids])=>[p,ids[0]])),I:'term:pulse',II:'catalog:II:stars',III:'catalog:III:elements',IV:'catalog:IV:upgrades',V:'catalog:V:tree',VI:'catalog:VI:distortions',VII:'catalog:VII:laws',VIII:'catalog:VIII:heavy',IX:'catalog:IX:crown',X:'catalog:X:vacuum',XI:'catalog:XI:mechanism',combined:'energy'};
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
 if(next==='simulation')refreshSimulation();persist();OGPageRoute.changed('simulation');
}
function formulaVisible(){return !popup.hidden&&mode==='formula'}
function setMode(next){
 mode=next;popup.scrollTop=0;document.dispatchEvent(new CustomEvent('og:control-mode',{detail:next}));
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
 clearMainSearchPanel();mainSearchInput.value='';renderMainSearch();mainRoot=rootId;safeStorage.setItem('og-main-formula-root',rootId);renderMain();OGPageRoute.changed('simulation');return true;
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
 if(module&&!mainRootIds.includes(g)){page=module.page;id=module.rootIds[0];lastGroups[page]=id;pocketSearchTarget=pocketTarget(p,g);tabs();update(true);persist();formulaHost.scrollTop=0;popup.scrollTop=0;return true;}
 const target=pocketTarget(p,g),root=target.key.startsWith('combined|')?target.key.slice(9):null,owner=root&&rootOwner(root);
 pocketSearchTarget=null;page=owner||p;id=owner?root:g;lastGroups[page]=id;tabs();update(true);persist();formulaHost.scrollTop=0;popup.scrollTop=0;return true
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
   pocketSearchTarget=r.target;update(true);formulaHost.scrollTop=0;popup.scrollTop=0;persist();
  });
  b.dataset.formulaSearchKey=r.key;
 }
 if(!hits.length)el('p','og-popup-description',t('CF_NO_MATCH'),searchResults);
}
function currentFormulaTarget(p){
 if(modules.get(p)){const selected=modules.get(p).current();return selected?mainTarget(p,selected):null;}
 const selected=currentIds[p];if(selected&&selected!=='current'){const target=pocketTarget(p,selected);if(target)return target;}
 const ref=p==='I'?globalThis.ogCurrentOrbitalFormulaId?.():p==='II'?globalThis.ogCurrentStarFormulaId?.():p==='III'?globalThis.ogCurrentNovaFormulaId?.():p==='IV'?globalThis.ogCurrentBlackholeFormulaId?.():p==='V'?'V|'+OGGenesisFormulas.currentId():p==='VI'?'combined|multiverse-mechanism':p==='VII'?'combined|freeze-mechanism':p==='VIII'?'VIII|heavy:overview':p==='IX'?'IX|crown:overview':p==='X'?'X|vacuum:3':p==='XI'?'combined|catalog:XI:mechanism':null;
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
 pocketSearchTarget=null;page=rootOwner(g)||page;id=g;lastGroups[page]=g;tabs();update(true);persist();formulaHost.scrollTop=0;popup.scrollTop=0;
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
   const b=button(nav,p==='combined'?t('MAIN_FORMULA_OUTPUTS'):modules.get(p)?t(modules.get(p).label):p,p===page?'active':'',()=>{pocketSearchTarget=null;page=p;const available=pocketRoots(p);id=modules.get(p)?modules.get(p).rootIds[0]:pocketTarget(p,lastGroups[p])?lastGroups[p]:available[0];lastGroups[p]=id;tabs();update(true);persist();formulaHost.scrollTop=0;popup.scrollTop=0});b.dataset.formulaPage=p;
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
 show();setMode('formula');update(true);formulaHost.scrollTop=0;popup.scrollTop=0;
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
  show();setMode('formula');update(true);formulaHost.scrollTop=0;popup.scrollTop=0;persist();return true;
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
OGPageRoute.register('simulation','',{primary:true,
 read:()=>fullMode==='formula'?['formula',...OGFormulaDirectories.formulaRoute.path(mainRoot)]:fullMode==='automation'?
  ($('simAutoInitialTab').getAttribute('aria-selected')==='true'?['automation','initial']:['automation','game',['basic','void','genesis'].find(k=>$({basic:'simAutoBasicTab',void:'simAutoVoidTab',genesis:'simAutoGenesisTab'}[k]).getAttribute('aria-selected')==='true')||'basic']):
  ['simulation',globalThis.ogSimulationMode==='case'?'case':'sim'],
 apply:parts=>{
  const [section,sub,category]=parts;
  if(section==='formula'){
   const root=parts.length===1?'energy':OGFormulaDirectories.formulaRoute.root(parts.slice(1));
   if(!root)return false;
   setFullMode(section);mainSelect('combined',root);return true;
  }
  if(section==='simulation'&&parts.length<=2&&(!sub||['sim','case'].includes(sub))){
   setFullMode(section);$(sub==='case'?'orbModeRoute':'orbModeCustom').click();return true;
  }
  if(section==='automation'&&parts.length<=3&&(!sub||['initial','game'].includes(sub))&&(!category||sub==='game'&&['basic','void','genesis'].includes(category))){
   setFullMode(section);$(sub==='initial'?'simAutoInitialTab':'simAutoGameTab').click();
   if(sub!=='initial')$({basic:'simAutoBasicTab',void:'simAutoVoidTab',genesis:'simAutoGenesisTab'}[category||'basic']).click();
   return true;
  }
  return false;
 }});
for(const b of $('ogFullControlTabs').querySelectorAll('button')){
 b.addEventListener('click',()=>setFullMode(b.dataset.fullSection));
 b.addEventListener('keydown',e=>{const list=[...$('ogFullControlTabs').querySelectorAll('button')],i=list.indexOf(b),n=e.key==='Home'?0:e.key==='End'?list.length-1:e.key==='ArrowLeft'?(i+list.length-1)%list.length:e.key==='ArrowRight'?(i+1)%list.length:-1;if(n>=0){e.preventDefault();list[n].click();list[n].focus()}});
}
document.addEventListener('DOMContentLoaded',()=>{controlsText();syncQuick();if(fullSimulationView())setFullMode(fullMode);if(saved.searchTarget)pocketSearchTarget=mainFormulaIndex().records.get(saved.searchTarget)?.target||null;if(saved.open){show();setMode(mode)}else setMode(mode);restoring=false;persist()});
})();
