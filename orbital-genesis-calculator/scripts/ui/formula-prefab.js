/* Shared formula inspector: source expressions remain owned by their original feature. */
(function(){
'use strict';
const $=id=>document.getElementById(id), pages=['I','II','III','IV'];
const pageKeys=['NAV_ORBIT_I','NAV_STAR_II','NAV_SUPERNOVA','NAV_BLACKHOLE'];
const viewPage=()=>{const x=document.querySelector('.app-nav .active');return x?.dataset.viewTarget==='orbital'?(orbitalSection==='map'?'II':'I'):x?.dataset.viewTarget==='supernova'?'III':x?.dataset.viewTarget==='blackhole'?'IV':null};
const current=()=>{const p=viewPage();return ['I','II'].includes(p)&&['I','II'].includes(currentPage)?currentPage:p};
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
 if(p==='I')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentOrbitalFormula?.()||{title:t('FORMULA_CURRENT'),lines:[]}),...OGOrbitalFormulas.references().map(b=>({id:b.id,title:b.title,get:()=>[b]})),...orbitalIndex()];
 if(p==='II')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentStarFormula?.()||OGOrbitalFormulas.star(0)),...Array.from({length:37},(_,i)=>({id:'star'+i,title:starName(i),category:'OF_INDEX_STARS',optionGroup:OG_STAR_GROUPS.find(([,a,b])=>i>=a&&i<=b)?.[0]||'OF_STAR_ROOT',locate:['star',i],get:()=>[OGOrbitalFormulas.star(i)]})),...OGOrbitalFormulas.constellationKeys.map(k=>({id:'group:'+k,title:t(k),category:'OF_INDEX_CONSTELLATIONS',locate:['group',k],get:()=>[OGOrbitalFormulas.constellation(k)]}))];
 if(p==='III')return [group('current','FORMULA_CURRENT',()=>globalThis.ogCurrentNovaFormula?.()||OGNovaFormulas.detail('element','H')),
 ...OGNovaFormulas.references().map(b=>({id:b.id,title:b.title,get:()=>[b]})),
 ...SupernovaModel.milestones.map((exp,i)=>({id:'milestone-'+exp,title:t('SN_MILESTONE_PREFIX')+exp,category:'SN_MILESTONES',get:()=>{const b=OGNovaFormulas.milestoneReferences();return [{title:t('SN_MILESTONE_PREFIX')+exp,description:t('SN_M'+i,{NUMBER_1:({110:1,174:2,206:10,270:3,290:2})[exp]}),lines:[b.lines[i]],refs:[b.refs[i]],named:true,note:b.note}]}})),
 ...OG_NOVA_ELEMENTS.map(e=>({id:'element:'+e.symbol,title:e.symbol+' · '+t(e.nameKey),category:'OF_INDEX_ELEMENTS',locate:['element',e.symbol],get:()=>[OGNovaFormulas.detail('element',e.symbol)]})),
 ...Array.from({length:8},(_,i)=>({id:'anomaly:'+i,title:t('SN_A'+i),category:'OF_INDEX_ANOMALIES',locate:['anomaly',i],get:()=>[OGNovaFormulas.detail('anomaly',i)]}))];
 return globalThis.ogBlackholeFormulaGroups?.()||[];
}

// A single reference resolver supplies both the visible breadcrumb and the
// actual navigation destination. General definitions take precedence.
let refCatalogLang=null,refCatalog=null;
function canonicalReferences(){
 if(refCatalog&&refCatalogLang===lang)return refCatalog;
 const index=new Map();
 for(const p of pages)for(const g of groups(p)){
  if(g.id==='current'||(g.category&&g.category!=='SN_MILESTONES'))continue;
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
function referencePath(target){
 const era=t(pageKeys[pages.indexOf(target.page)]);
 return [era,target.category,target.title].filter(Boolean).join(' · ');
}
function renderRelated(row,related,context){
 const links=el('div','og-related-formulas',null,row);
 el('div','og-related-label',t('OF_RELATED_FORMULAS'),links);
 const sections=new Map();
 for(const r of related){
  const target=resolveReference(r.ref,context);if(!target)continue;
  const key=target.page+'|'+target.group;
  if(!sections.has(key)){
   const section=el('div','og-related-section',null,links);
   const path=el('div','og-related-path',referencePath(target),section);
   path.dataset.relatedPage=target.page;path.dataset.relatedGroup=target.group;
   sections.set(key,el('div','og-related-items',null,section));
  }
  const a=button(sections.get(key),r.label,'og-related-formula og-formula-link',e=>{e.stopPropagation();navigateReference(target)});
  a.dataset.relatedRef=r.ref;a.dataset.relatedPage=target.page;a.dataset.relatedGroup=target.group;
  a.setAttribute('aria-label',r.label);a.title=referencePath(target)+' · '+r.label;
 }
 if(!sections.size)links.remove();
}

const mobile=matchMedia('(max-width: 750px)');
const popup=el('section','og-formula-popup',null,document.body);popup.id='ogFormulaPopup';popup.hidden=true;popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','false');
const float=button(document.body,'','og-formula-trigger og-formula-float',()=>popup.hidden?openSection(mode):close());
let page='current',id='current',currentPage='I',last='',body,stats=[],head,nav,sub,sections,automationHost,simulationHost,formulaHost,mode='formula';
const currentIds={I:'current',II:'current',III:'current',IV:'current'};
const lastGroups={I:'orbEnergyFormula',II:'star0',III:'snCoreFormula',IV:'1'};
let saved={};try{saved=JSON.parse(safeStorage.getItem('og-control-state')||'{}')||{}}catch{}
if(['automation','simulation','formula'].includes(saved.mode))mode=saved.mode;
if(['current',...pages].includes(saved.page))page=saved.page;
if(pages.includes(saved.currentPage))currentPage=saved.currentPage;
if(saved.groups&&typeof saved.groups==='object')for(const p of pages)if(typeof saved.groups[p]==='string')lastGroups[p]=saved.groups[p];
const legacyMechanics={'mechanic:sources':'orbEnergyFormula','mechanic:collapse':'orbRewardFormula'};
if(lastGroups.I==='orbGravityFormula')lastGroups.I='orbCommonFormula';
if(legacyMechanics[lastGroups.I])lastGroups.I=legacyMechanics[lastGroups.I];
if(lastGroups.III==='snMilestoneFormula')lastGroups.III='milestone-40';
if(['snLowerFormula','snCapFormula','snResearchTex','snResetFormula'].includes(lastGroups.III))lastGroups.III='snRecordFormula';
if(lastGroups.IV==='0')lastGroups.IV='1';if(lastGroups.IV==='3')lastGroups.IV='research:2:0';if(lastGroups.IV==='4')lastGroups.IV='item:trial:0';
id=page==='current'?'current':lastGroups[page];
let restoring=true;
function persist(){if(!restoring)safeStorage.setItem('og-control-state',JSON.stringify({open:!popup.hidden,mode,page,currentPage,groups:lastGroups}))}

const auto=document.querySelector('.og-unified-automation'),marker=document.createComment('automation-home');auto.before(marker);
const sim=document.querySelector('.og-unified-simulator'),simMarker=document.createComment('simulation-home');sim.before(simMarker);
let geometry={};try{geometry=JSON.parse(safeStorage.getItem('og-control-window')||'{}')||{}}catch{}
function saveGeometry(){if(mobile.matches||popup.hidden)return;const r=popup.getBoundingClientRect();geometry={x:r.left,y:r.top,w:r.width,h:r.height};safeStorage.setItem('og-control-window',JSON.stringify(geometry))}
function locate(){if(popup.hidden||mobile.matches)return;const w=Math.min(innerWidth-20,Math.max(340,geometry.w||Math.min(710,innerWidth-40))),h=Math.min(innerHeight-20,Math.max(300,geometry.h||Math.min(700,innerHeight*.8)));popup.style.width=w+'px';popup.style.height=h+'px';popup.style.left=Math.max(10,Math.min(innerWidth-w-10,geometry.x??innerWidth-w-20))+'px';popup.style.top=Math.max(10,Math.min(innerHeight-h-10,geometry.y??innerHeight-h-65))+'px';popup.style.maxWidth=(innerWidth-parseFloat(popup.style.left)-10)+'px';popup.style.maxHeight=(innerHeight-parseFloat(popup.style.top)-10)+'px'}
function restoreAuto(){if(auto.parentNode===automationHost)marker.after(auto);if(sim.parentNode===simulationHost)simMarker.after(sim)}
function mount(){if(mobile.matches){document.querySelector('.app-shell').append(popup);popup.classList.add('og-control-mobile');popup.classList.remove('og-compact');document.body.classList.toggle('og-mobile-formulas',!popup.hidden);popup.removeAttribute('style')}else{document.body.append(popup);popup.classList.remove('og-control-mobile');document.body.classList.remove('og-mobile-formulas');locate()}}
function close(){if(popup.hidden)return;saveGeometry();restoreAuto();releaseOrbitalEquations(body);popup.hidden=true;document.body.classList.remove('og-mobile-formulas');last='';float.setAttribute('aria-expanded','false');persist()}
function setMode(next){
 mode=next;restoreAuto();formulaHost.hidden=next!=='formula';automationHost.hidden=next!=='automation';simulationHost.hidden=next!=='simulation';
 if(next==='automation'&&!popup.hidden)automationHost.append(auto);
 if(next==='simulation'&&!popup.hidden){simulationHost.append(sim);requestAnimationFrame(()=>{if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls?.refresh();else globalThis.ogNovaControls?.refreshView()})}
 sections.querySelectorAll('button').forEach(b=>{const active=b.dataset.section===mode;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
 if(next==='formula')update(true);persist()
}
function update(force=false){if(popup.hidden||mode!=='formula')return;const activePage=page==='current'?currentPage:page,activeId=page==='current'?currentIds[currentPage]:id;if(!force)return;const gs=groups(activePage),g=gs.find(x=>x.id===activeId)||gs[0];if(!g)return;if(page!=='current')id=g.id;
 const blocks=g.get(),key=JSON.stringify([lang,activePage,activeId,blocks.map(({stats,...x})=>x)]);
 if(key!==last){last=key;releaseOrbitalEquations(body);body.replaceChildren();stats=[];
 blocks.forEach(b=>{
  const row=el('article','og-popup-block',null,body);
  const heading=el('div','og-formula-detail-heading',null,row);el('h3','',b.title,heading);
  if(g.locate)button(heading,t('OF_LOCATE_ITEM'),'og-formula-locate',()=>{const [kind,id]=g.locate;if(kind==='element')globalThis.ogInspectElement?.(id);else if(kind==='anomaly')globalThis.ogInspectAnomaly?.(id);else if(kind==='bh')globalThis.ogInspectBlackhole?.(id);else globalThis.ogInspectOrbital?.(kind,id)});
  el('p','og-popup-description',b.description,row);
  if(b.production){
   const flow=el('div','og-orbit-formula-flow',null,row);
   el('span','og-orbit-flow-label',t('OF_PRODUCES'),flow);
   el('strong','og-orbit-flow-source',b.production.from,flow);
   el('span','og-orbit-flow-arrow','→',flow).setAttribute('aria-hidden','true');
   const dest=button(flow,b.production.to,'og-orbit-flow-target og-formula-link',()=>b.production.index<0?showReference('total-rate'):globalThis.ogInspectOrbital?.('orbit',b.production.index));
   dest.dataset.productionTarget=String(b.production.index);
  }
  if(b.related?.length)renderRelated(row,b.related,b);
  if(b.lines?.length){
   if(b.production)el('h4','og-orbit-param-heading',t('OF_ORBIT_PARAMETERS'),row);
   const eq=el('div','og-formula',null,row);renderOrbitalEquations(eq,b.lines,b.orbit??null,b.refs??null,b.named!==false)
  }else if(!b.related?.length)el('p','og-popup-description',t('FORMULA_NO_EQUATION'),row);
  if(b.note)el('p','og-formula-evidence',b.note,row);
  stats.push(b.stats==null?null:el('div','og-popup-value',b.stats,row))
 });
 }else blocks.forEach((b,i)=>{if(stats[i]&&stats[i].textContent!==(b.stats||''))stats[i].textContent=b.stats||''});
}
// Same-page selections update existing controls rather than replacing them.
let tabsKey='';
function choose(g){
 if(!groups(page).some(x=>x.id===g&&x.id!=='current'))return;
 id=g;lastGroups[page]=g;tabs();update(true);persist()
}
function syncFormulaMenus(){
 for(const select of sub.querySelectorAll('select[data-formula-menu]')){
  const value=[...select.options].some(o=>o.value===id)?id:'';
  if(select.value!==value)select.value=value;
  select.closest('.og-formula-menu')?.classList.toggle('active',!!value);
  globalThis.OGThemeSelect?.sync(select);
 }
}
function tabs(){
 const gs=page==='current'?[]:groups(page).filter(g=>g.id!=='current');
 if(page!=='current'&&!gs.some(g=>g.id===id))id=gs[0]?.id;
 const key=JSON.stringify([lang,page,gs.map(g=>[g.id,g.title,g.category,g.optionGroup])]);
 if(tabsKey===key){syncFormulaMenus();return}
 tabsKey=key;
 nav.replaceChildren();sub.replaceChildren();
 const cur=button(nav,t('FORMULA_CURRENT'),page==='current'?'active':'',()=>{currentPage=current()||currentPage;page='current';tabs();update(true);persist()});cur.dataset.formulaGroup='current';cur.dataset.formulaPage='current';
 pages.forEach((p,i)=>{const b=button(nav,t(pageKeys[i]),p===page?'active':'',()=>{page=p;id=lastGroups[p];tabs();update(true);persist()});b.dataset.formulaPage=p});
 sub.hidden=page==='current';if(page==='current')return;

 sub.classList.add('og-formula-menu-row');
 if(pages.includes(page)){
  const categories=page==='I'?[
   ['OF_MENU_COMMON',g=>!g.category],
   ['OF_INDEX_ORBITS',g=>g.category==='OF_INDEX_ORBITS'],
   ['OF_INDEX_UPGRADES',g=>g.category==='OF_INDEX_UPGRADES'],
   ['OF_INDEX_MECHANICS',g=>g.category==='OF_INDEX_MECHANICS']
  ]:page==='II'?[
   ['OF_INDEX_STARS',g=>g.category==='OF_INDEX_STARS'],
   ['OF_INDEX_CONSTELLATIONS',g=>g.category==='OF_INDEX_CONSTELLATIONS']
  ]:page==='III'?[
   ['OF_MENU_COMMON',g=>!g.category],
   ['OF_INDEX_ELEMENTS',g=>g.category==='OF_INDEX_ELEMENTS'],
   ['OF_INDEX_ANOMALIES',g=>g.category==='OF_INDEX_ANOMALIES'],
   ['SN_MILESTONES',g=>g.category==='SN_MILESTONES']
  ]:[['OF_MENU_COMMON',g=>!g.category],...['OF_INDEX_BH_UPGRADES','OF_INDEX_BH_RESEARCH1','OF_INDEX_BH_RESEARCH2','OF_INDEX_BH_STAGES','OF_INDEX_BH_TRIALS'].map(k=>[k,g=>g.category===k])];
  for(const [key,filter] of categories){
   const entries=gs.filter(filter);if(!entries.length)continue;
   const active=entries.some(g=>g.id===id),wrap=el('label','og-formula-menu'+(active?' active':''),null,sub);
   el('span','og-formula-menu-caption',t(key),wrap);
   const select=el('select','og-formula-index',null,wrap);select.dataset.formulaMenu=key;select.setAttribute('aria-label',t(key));
   const placeholder=el('option','',t('OF_MENU_SELECT'),select);placeholder.value='';placeholder.disabled=true;
   const groupKey=g=>g.optionGroup||g.category;
   const keys=[...new Set(entries.map(groupKey))];
   for(const cat of keys){
    const host=keys.length>1&&cat?el('optgroup','',null,select):select;if(host!==select)host.label=t(cat);
    entries.filter(g=>groupKey(g)===cat).forEach(g=>{const o=el('option','',g.title,host);o.value=g.id});
   }
   select.value=active?id:'';
   select.addEventListener('change',()=>{if(select.isConnected&&select.value)choose(select.value)});
   globalThis.OGThemeSelect?.enhance(select);
  }
 }else gs.forEach(g=>{const b=button(sub,g.title,g.id===id?'active':'',()=>choose(g.id));b.dataset.formulaGroup=g.id});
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
 const values={ogHudEnergy:f?.energy,ogHudRate:source?.total??f?.rate,'ogHud-dust':f?.dust,'ogHud-nova':f?.cores,'ogHud-dark':f?.darkMatter??bh?.dm,'ogHud-origin':f?.origin??bh?.origin};
 for(const [key,value] of Object.entries(values)){const e=$(key);e.textContent=key==='ogHudRate'?(value==null?'—':'+'+hudFmt(value)+' / '+t('OR_S')):hudFmt(value);if(key==='ogHudRate')e.title=t('HUD_RATE_GAME')+' | '+t('HUD_RATE_REAL')+': '+hudFmt(f?.rate);}
 for(const e of hud.querySelectorAll('[data-hud-label]')){const label=t(e.dataset.hudLabel);if(e.classList.contains('og-hud-label'))e.textContent=label;else{e.title=label;e.setAttribute('aria-label',label+': '+e.textContent)}}
}
const top=el('header','og-popup-head',null,popup);head=el('h2','',null,top);button(top,'','og-popup-close',close);
top.addEventListener('pointerdown',e=>{if(mobile.matches||e.target.closest('button'))return;const r=popup.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;top.setPointerCapture(e.pointerId);
 const move=v=>{geometry={x:Math.max(0,Math.min(innerWidth-r.width,r.left+v.clientX-sx)),y:Math.max(0,Math.min(innerHeight-r.height,r.top+v.clientY-sy)),w:r.width,h:r.height};locate()};
 const end=()=>{top.removeEventListener('pointermove',move);top.removeEventListener('pointerup',end);top.removeEventListener('pointercancel',end);saveGeometry()};top.addEventListener('pointermove',move);top.addEventListener('pointerup',end);top.addEventListener('pointercancel',end)});
const hud=createHud();
const quick=el('nav','og-control-quick-nav',null,popup);
const quickViews=[['orbital','I&II'],['supernova','III'],['blackhole','IV'],['multiverse','VII'],['freeze','VIII']];
for(const [view,number] of quickViews){
 const target=document.querySelector('.app-nav [data-view-target="'+view+'"]');
 if(!target)continue;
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
formulaHost=el('div','og-control-pane og-control-formulas',null,content);nav=el('nav','og-popup-pages',null,formulaHost);sub=el('nav','og-popup-groups',null,formulaHost);body=el('div','og-popup-body',null,formulaHost);
function show(){popup.hidden=false;float.setAttribute('aria-expanded','true');mount();controlsText();syncQuick();tabs();updateHud()}
function open(p=current()||currentPage,g=null){if(p==='I'&&g==='orbGravityFormula')g='orbCommonFormula';if(p==='IV'&&g==='0')g='1';if(p==='IV'&&g==='3')g='research:2:0';if(p==='IV'&&g==='4')g='item:trial:0';if(pages.includes(p)){if(!g||g==='current'){currentPage=p;page='current'}else{page=p;id=g;lastGroups[p]=g}}show();setMode('formula');if(mobile.matches)window.scrollTo(0,0)}
function openSection(section){show();setMode(section);if(mobile.matches)window.scrollTo(0,0)}
function navigateReference(target){
 if(!target)return false;
 const {page:p,group,ref}=target;
 const targetSelector={I:'[data-orbital-section=orbit]',II:'[data-orbital-section=map]',III:'[data-view-target=supernova]',IV:'[data-view-target=blackhole]'}[p];
 if(current()!==p){if(p==='I'||p==='II')document.querySelector('[data-view-target=orbital]')?.click();document.querySelector(targetSelector)?.click()}
 // Keep an already displayed local definition in place. Otherwise open its
 // specific index entry rather than silently changing the selected game card.
 const activePage=page==='current'?currentPage:page,activeId=page==='current'?'current':id;
 const shown=activePage===p&&body.querySelector('[data-formula-ref="'+ref+'"]');
 const matchingLocal=activeId===group||activeId==='current'&&groups(p).find(g=>g.id==='current')?.get().some(b=>b.refs?.includes(ref)&&(group==='mechanic:gravity'||group==='orbit:'+b.orbit));
 if(!target.local||!shown||!matchingLocal)open(p,group);
 requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.(body.querySelector('[data-formula-ref="'+ref+'"]')));
 return true;
}
function showReference(ref){
 const activePage=page==='current'?currentPage:page,activeId=page==='current'?'current':id;
 const context=groups(activePage).find(g=>g.id===activeId)?.get()[0];
 const target=resolveReference(ref,context);
 return navigateReference(target);
}

globalThis.OGFormulaPrefab={open,openSection,close,showReference,resolveReference,selectCurrent:(p,g)=>{currentPage=p;if(p==='IV'&&g&&g!=='current')currentIds.IV=g;page='current';if(!popup.hidden&&mode==='formula'){tabs();update(true)}persist()},refresh:()=>{if(!popup.hidden){tabs();update(true)}},isMobile:()=>mobile.matches};
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
document.addEventListener('og:view',()=>{syncQuick();if(restoring)return;if(mobile.matches)close();const p=viewPage();if(p){currentPage=p;if(!popup.hidden&&mode==='formula'&&page==='current'){tabs();update(true)}persist()}});
document.addEventListener('og:language',()=>{controlsText();syncQuick();if(!popup.hidden){tabs();update(true);updateHud()}});
window.addEventListener('resize',()=>{if(!popup.hidden)locate()});
mobile.addEventListener('change',()=>{if(!popup.hidden)mount()});
for(const edge of ['nw','ne','sw','se']){
 const handle=el('div','og-resize-handle og-resize-'+edge,null,popup);handle.setAttribute('aria-hidden','true');
 handle.addEventListener('pointerdown',e=>{if(mobile.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const r=popup.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;handle.setPointerCapture(e.pointerId);
 const move=v=>{const dx=v.clientX-sx,dy=v.clientY-sy,left=edge.includes('w')?Math.min(r.right-340,Math.max(10,r.left+dx)):r.left,right=edge.includes('e')?Math.max(r.left+340,Math.min(innerWidth-10,r.right+dx)):r.right,top=edge.includes('n')?Math.min(r.bottom-300,Math.max(10,r.top+dy)):r.top,bottom=edge.includes('s')?Math.max(r.top+300,Math.min(innerHeight-10,r.bottom+dy)):r.bottom;geometry={x:left,y:top,w:right-left,h:bottom-top};locate()};
 const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);saveGeometry()};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end)
 })
}
popup.addEventListener('pointerup',saveGeometry);
new ResizeObserver(()=>{if(!popup.hidden&&!mobile.matches){const r=popup.getBoundingClientRect();popup.classList.toggle('og-compact',r.height<=440);geometry.w=r.width;geometry.h=r.height;safeStorage.setItem('og-control-window',JSON.stringify({...geometry,x:r.left,y:r.top}))}}).observe(popup);
document.addEventListener('og:simulation-frame',()=>{if(!popup.hidden){update();updateHud()}});
document.addEventListener('DOMContentLoaded',()=>{controlsText();syncQuick();if(saved.open){show();setMode(mode)}else setMode(mode);restoring=false;persist()});
})();
