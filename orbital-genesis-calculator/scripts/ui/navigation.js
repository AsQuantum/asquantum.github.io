// Stable page and tab fragments, independent of language and local preferences.
const routeViews=new Map(Object.entries({'control-panel':'simulation',achievements:'achievements',orbital:'orbital',supernova:'supernova',blackhole:'blackhole',genesis:'genesis',multiverse:'multiverse',freeze:'freeze','false-vacuum':'false-vacuum','cosmic-web':'cosmic-web',events:'events'}));
const viewFragments=new Map([...routeViews].map(([fragment,view])=>[view,fragment]));
const viewRoutes=[...routeViews.values()];
const routeGroups=new Map();
let orbitalSection=safeStorage.getItem('og-orbital-section')==='map'?'map':'orbit';
let activeView='orbital',activeRouteGroup=null,routeReady=false,restoringRoute=false,scrollFrame=0,scrollEpoch=0,scrollLocked=false;
const groupsFor=view=>routeGroups.get(view)||[];
const viewFragment=view=>view==='orbital'&&orbitalSection==='map'?'star-map':viewFragments.get(view);
function writeRoute(view,group=null,mode='push'){
 if(!routeReady||restoringRoute||!viewRoutes.includes(view))return;
 activeRouteGroup=group;
 const path=[viewFragment(view),...(group?[...group.prefix,...group.read()]:[])];
 const hash='#'+path.join('/');
 if(location.hash===hash)return;
 if(mode==='replace')history.replaceState(history.state,'',hash);
 else history.pushState(null,'',hash);
}
function registerRoute(view,prefix,options){
 const group={...options,prefix:prefix?prefix.split('/'):[]};
 if(!routeGroups.has(view))routeGroups.set(view,[]);
 routeGroups.get(view).push(group);
 return group;
}
function routeChanged(view,prefix=''){
 const group=groupsFor(view).find(g=>g.prefix.join('/')===prefix);
 if(group&&activeView===view)writeRoute(view,group);
}
// Scroll sections share the same registration and restoration path as tabs.
function registerSection(view,prefix,anchor){return registerRoute(view,prefix,{read:()=>[],apply:parts=>parts.length===0,anchor})}
globalThis.OGPageRoute=Object.freeze({register:registerRoute,section:registerSection,changed:routeChanged});
function primaryRoute(view){return groupsFor(view).find(g=>g.primary)||null}

function setView(view,{section=orbitalSection,historyMode='push'}={}){
 if(!viewRoutes.includes(view)&&view!=='navigation')view='orbital';
 activeView=view;
 if(view==='orbital'){
  orbitalSection=section==='map'?'map':'orbit';
  safeStorage.setItem('og-orbital-section',orbitalSection);
 }
 document.querySelectorAll('[data-view]').forEach(el=>{el.hidden=el.dataset.view!==view});
 document.querySelectorAll('[data-view-target]').forEach(el=>{const active=el.dataset.viewTarget===view&&(!el.dataset.orbitalSection||el.dataset.orbitalSection===orbitalSection);el.classList.toggle('active',active);el.setAttribute('aria-current',active?'page':'false')});
 if(view!=='navigation')safeStorage.setItem('og-view',view);
 const wasRestoring=restoringRoute;restoringRoute=true;
 try{document.dispatchEvent(new CustomEvent('og:view',{detail:view}))}finally{restoringRoute=wasRestoring}
 writeRoute(view,primaryRoute(view),historyMode);
}
function scrollToView(view,section,anchor=null){
 const target=anchor||(view==='orbital'&&section==='map'?$('starSection'):null);
 if(target){
  const epoch=++scrollEpoch;scrollLocked=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(epoch===scrollEpoch)scrollLocked=false}));
  const y=target.getBoundingClientRect().top+window.scrollY-document.querySelector('.app-header').getBoundingClientRect().height-12;
  window.scrollTo({top:Math.max(0,y),behavior:'instant'});
 }else window.scrollTo({top:0,behavior:'instant'});
}
// On startup, wait until all feature modules register their tab routes.
function restoreView({scroll=false,initial=false}={}){
 const parts=location.hash.slice(1).split('/');
 const [fragment,...rest]=parts,stored=safeStorage.getItem('og-view');
 const view=fragment==='star-map'?'orbital':routeViews.has(fragment)?routeViews.get(fragment):!fragment&&viewRoutes.includes(stored)?stored:'orbital';
 const section=fragment==='star-map'?'map':!fragment?orbitalSection:'orbit';
 if(!scroll){restoringRoute=true;try{setView(view,{section})}finally{restoringRoute=false}return}
 routeReady=true;restoringRoute=true;
 let group=null;
 try{
  if(!initial||activeView!==view||view==='orbital'&&orbitalSection!==section)setView(view,{section});
  if(rest.length){
   const candidates=groupsFor(view).filter(g=>g.prefix.every((s,i)=>rest[i]===s)).sort((a,b)=>b.prefix.length-a.prefix.length);
   for(const candidate of candidates){if(candidate.apply(rest.slice(candidate.prefix.length))){group=candidate;break}}
  }
  group=group||primaryRoute(view);
  scrollToView(view,section,group?.anchor?.()||null);
 }finally{restoringRoute=false}
 writeRoute(view,group,'replace');
}
function setTab(tab){setView(tab==='debuff'?'multiverse':tab)}
document.querySelectorAll('[data-view-target]').forEach(el=>el.addEventListener('click',()=>{
 const view=el.dataset.viewTarget,section=el.dataset.orbitalSection||'orbit';
 setView(view,{section});
 scrollToView(view,section);
}));
// Scroll-spy replaces the current history entry. Side-by-side panels at the
// same height keep the explicitly selected route instead of jumping randomly.
function scrollRoute(){
 if(restoringRoute||scrollLocked||!routeReady)return;
 const headerBottom=document.querySelector('.app-header').getBoundingClientRect().bottom;
 const threshold=headerBottom+Math.max(32,(innerHeight-headerBottom)*0.30);
 const atBottom=scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-2;
 if(activeView==='orbital'){
  const top=$('starSection').getBoundingClientRect().top;
  const section=top<=threshold||atBottom&&top<innerHeight?'map':'orbit';
  if(section!==orbitalSection)setView('orbital',{section,historyMode:'replace'});
  return;
 }
 const sections=groupsFor(activeView).filter(g=>g.anchor).map(g=>{
  const el=g.anchor();if(!el||!el.getClientRects().length)return null;
  return {group:g,top:el.getBoundingClientRect().top};
 }).filter(Boolean);
 if(!sections.length)return;
 const passed=sections.filter(x=>x.top<=threshold||atBottom&&x.top<innerHeight);
 let group=primaryRoute(activeView);
 if(passed.length){
  const top=Math.max(...passed.map(x=>x.top));
  const row=passed.filter(x=>Math.abs(x.top-top)<4);
  group=row.find(x=>x.group===activeRouteGroup)?.group||row[0].group;
 }
 if(group!==activeRouteGroup)writeRoute(activeView,group,'replace');
}
window.addEventListener('scroll',()=>{
 if(scrollFrame||!routeReady||activeView!=='orbital'&&!groupsFor(activeView).some(g=>g.anchor))return;
 scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;scrollRoute()});
},{passive:true});
// History may change the language and section together. Suppress tab writes
// during translation so hashchange can restore the destination section.
window.addEventListener('popstate',()=>{
 const prior=restoringRoute;restoringRoute=true;
 try{restoreLanguageFromUrl()}finally{restoringRoute=prior}
});
window.addEventListener('hashchange',()=>restoreView({scroll:true}));
history.scrollRestoration='manual';
// Static/dynamically rendered level panels use stable semantic anchors.
for(const [view,sections] of [
 ['supernova',[['core-production','.sn-core'],['milestones','.sn-milestones-panel'],['elements','.sn-elements'],['anomalies','.sn-anomalies']]],
 ['blackhole',[['accretion-milestones','#bhProgressPanel'],['singularity','#bhMainPanel'],['feeding-radiation','#bhFeedingPanel'],['dark-research','#bhResearch2Panel'],['horizon-trials','#bhTrialsPanel']]]
])for(const [prefix,selector] of sections)registerSection(view,prefix,()=>document.querySelector(selector));
translate();restoreView();
