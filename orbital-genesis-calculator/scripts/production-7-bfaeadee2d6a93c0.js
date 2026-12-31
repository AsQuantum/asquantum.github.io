/* XI reference view. No purchases or simulation state mutation. */
(function(){
'use strict';
const host=document.getElementById('cosmicWeb'),D=OGCosmicWebData,ns='http://www.w3.org/2000/svg',N=new Map(D.nodes.map(n=>[n.id,n]));
let page='map',selected=null;
const {el,label,btn,row:named,panel,tabs:tabBar,card,analysisHeading}=OGReferencePanel;
const currency=v=>Math.floor(Math.max(0,v)+1e-9).toLocaleString('en-US');
const res=(p,kind,key,v)=>{const e=el('strong','og-resource-value',p,v);e.dataset.resource=kind;e.title=t(key);e.setAttribute('aria-label',t(key)+' '+v);return e};
const consolePanel=card(host,'01','CW_MAP','cw-console-panel'),tabs=tabBar(consolePanel);
const mapBtn=btn(tabs,'CW_MAP',()=>change('map')),flowBtn=btn(tabs,'CW_FLOW',()=>change('flow'));
const tabContent=el('div','late-tab-content',consolePanel),map=el('div','late-tab-pane cw-layout cw-web-map-layout',tabContent),flow=el('div','late-tab-pane cw-layout cw-web-flow-layout',tabContent);
for(const [id,button,pane] of [['map',mapBtn,map],['flow',flowBtn,flow]]){button.id='cw-tab-'+id;button.setAttribute('role','tab');button.setAttribute('aria-controls','cw-pane-'+id);pane.id='cw-pane-'+id;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',button.id);}
const {title:routeTitle}=analysisHeading(host,'CW_ROUTE');routeTitle.id='cwRouteTitle';
OGPageRoute.section('cosmic-web','purchase-guide',()=>routeTitle.closest('.og-analysis-heading'));
const route=el('section','late-panel cw-route-layout',host);route.setAttribute('aria-labelledby',routeTitle.id);
const plot=panel(map),detail=panel(map);detail.classList.add('cw-map-detail');
const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 780 760');svg.setAttribute('role','group');svg.classList.add('cw-map');plot.append(svg);
function se(tag,attrs,p=svg){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);p.append(e);return e}
const mapMarks=[];
const circle=se('circle',{cx:360,cy:375,r:348,class:'cw-boundary'});circle.addEventListener('click',()=>choose(null));
const rangeLayer=se('g',{class:'cw-range-layer'});const surveyRanges=new Map();for(const n of D.surveys){const e=se('polygon',{points:n.polygon.map(p=>p.join(',')).join(' '),class:'cw-survey-range','data-survey-range':n.id},rangeLayer);surveyRanges.set(n.id,e)}
const defs=se('defs',{}),clip=se('clipPath',{id:'cw-map-clip'},defs);se('circle',{cx:360,cy:375,r:348},clip);rangeLayer.setAttribute('clip-path','url(#cw-map-clip)');const lines=se('g',{class:'cw-lines'}),marks=se('g',{class:'cw-marks'});const annotationMarks=[];for(const a of D.mapAnnotations||[]){const e=se('text',{class:'cw-map-annotation','text-anchor':'start'},marks);annotationMarks.push([e,a])}
function name(kind,id){return t('CW_'+kind+'_'+id)}
function mark(type,n){if(n.x==null)return;const g=se('g',{transform:'translate('+n.x+' '+n.y+')',class:'cw-mark cw-'+type,tabindex:'0',role:'button','data-cw-id':n.id},marks);
 const side=n.labelSide;const title=se('title',{},g),txt=se('text',{x:type==='NODE'?(side==='left'?-11:side==='right'?11:0):0,y:type==='NODE'?(side==='top'?-11:4):24,'text-anchor':type==='NODE'?(side==='left'?'end':side==='right'?'start':'middle'):'middle'},g);
 if(type==='NODE'){if(n.laniakea)se('circle',{r:n.dotRadius+5,class:'cw-member-ring'},g);se('circle',{r:n.dotRadius,class:'cw-knot-dot'},g)}
 else{const radius=type==='VOID'?17:14;se('circle',{r:radius,class:'cw-marker-ring'},g);se('circle',{r:radius+4,class:'cw-selection-ring'},g);se('path',{d:'M-5 0 -1 4 6 -5',fill:'none',class:'cw-check'},g)}
 g.append(txt);g.onclick=e=>{e.stopPropagation();choose({type,id:n.id})};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose({type,id:n.id})}};
 mapMarks.push({g,title,txt,type,id:n.id,data:n});
}
const linkMarks=[];
for(const edge of D.edges){if(edge.path.length<2)continue;
 const group=se('g',{class:'cw-edge-group'},lines);const path='M '+edge.path.map(p=>p.join(' ')).join(' L ');const line=se('path',{d:path,fill:'none',class:'cw-edge'+(edge.watershed?' cw-watershed':'')+(edge.ruler?' cw-ruler':''),'data-cw-edge':edge.id,tabindex:'0',role:'button'},group);const hit=se('path',{d:path,fill:'none',class:'cw-edge-hit'},group);if(edge.ruler){const length=line.getTotalLength(),m=line.getPointAtLength(length/2),n=line.getPointAtLength(Math.min(length,length/2+1)),dx=n.x-m.x,dy=n.y-m.y,norm=Math.hypot(dx,dy)||1;se('line',{x1:m.x-dy/norm*5,y1:m.y+dx/norm*5,x2:m.x+dy/norm*5,y2:m.y-dx/norm*5,class:'cw-ruler-tick'},group)}const title=se('title',{},group);const pick=()=>choose({type:'EDGE',id:edge.id});group.onclick=e=>{e.stopPropagation();pick()};line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}};linkMarks.push({line,title,edge,group})}
D.nodes.forEach(n=>mark('NODE',n));D.voids.forEach(n=>mark('VOID',n));D.surveys.forEach(n=>mark('SURVEY',n));
svg.onclick=()=>choose(null);
const home=btn(plot,'CW_HOME',()=>choose({type:'NODE',id:'local'}),'cw-home');
const left=el('div','cw-stack',flow),right=el('div','cw-stack',flow);
const R=D.rules,completion=panel(left);label(completion,'CW_G_laniakea','h3');
label(completion,'CW_STAGE1','h4');named(completion,'CW_STAGE1_TARGET',String(R.F_reveal));label(completion,'CW_STAGE1_SHORT','p');
label(completion,'CW_STAGE2','h4');named(completion,'CW_STAGE2_TARGET',String(R.goalMassIncrement));label(completion,'CW_GOAL_LINK','p');const goal=el('div','cw-link-grid',completion);for(const id of R.goalNodes)btn(goal,'CW_NODE_'+id,()=>{change('map');choose({type:'NODE',id})},'cw-link');
const output=panel(left);label(output,'CW_RATE','h3');named(output,'CW_SETTLE',R.stepUniverseSeconds+' '+t('seconds'));{const row=el('div','cw-data-row',output);label(row,'CW_UNIT_FLOW');res(row,'vacuum','FV_ENERGY',R.k_f.toLocaleString('en-US'))}{const row=el('div','cw-data-row',output);label(row,'CW_VOID_INCOME');res(row,'vacuum','FV_ENERGY',R.voidPay.toLocaleString('en-US'))}named(output,'CW_VOID_SPEED','+'+R.voidTimeBonus*100+'%');label(output,'CW_INCOME_SHORT','p');
const auto=panel(left);label(auto,'CW_AUTO_THREADS','h3');label(auto,'CW_AUTO_SHORT','p');label(auto,'CW_AUTO_SURVEY','h3');label(auto,'CW_SURVEY_AUTO_SHORT','p');const reserve=el('div','cw-data-row',auto);label(reserve,'CW_RESERVE');res(reserve,'heat','FV_HEAT',R.surveyReserve);
const vd=panel(right);label(vd,'CW_VOIDS','h3');const vh=el('div','cw-data-row cw-void-heading',vd);label(vh,'CW_VOIDS');label(vh,'CW_REQUIRED');for(const v of D.voids){const b=el('button','cw-void-row',vd);b.type='button';b.onclick=()=>{change('map');choose({type:'VOID',id:v.id})};label(b,'CW_VOID_'+v.id);el('small','cw-void-count',b,String(v.required))}
const guide=panel(right);label(guide,'CW_G_surveys','h3');const cost=el('div','cw-data-row',guide);label(cost,'CW_SURVEY_COST');res(cost,'heat','FV_HEAT',R.surveyLatent0);named(guide,'CW_SURVEY_GROWTH','×'+R.surveyGrowth);named(guide,'CW_SURVEY_TIME',R.surveyDurationHours.map(x=>Math.round(x*60)).join('–')+' '+t('minutes'));named(guide,'CW_SURVEY_REVEAL',R.surveyRevealCount.join('–'));label(guide,'CW_SURVEY_SHORT','p');const survey=el('div','cw-link-grid',guide);for(const v of D.surveys)btn(survey,'CW_SURVEY_'+v.id,()=>{change('map');choose({type:'SURVEY',id:v.id})},'cw-link');
const mechanics=panel(right);label(mechanics,'CW_G_strand','h3');named(mechanics,'CW_PER_THREAD',String(R.strand.perThread));named(mechanics,'CW_TOTAL_STRAND',String(R.strand.total));named(mechanics,'CW_STRAND_CAP','+'+R.strand.capacity*R.cap0);const strandCost=el('div','cw-data-row',mechanics);label(strandCost,'CW_NEXT_STRAND');res(strandCost,'vacuum','FV_ENERGY',R.strand.ve[0].toLocaleString('en-US'));res(strandCost,'heat','FV_HEAT',R.strand.latent[0]);label(mechanics,'CW_STRAND_SHORT','p');
const enrichment=panel(left);label(enrichment,'CW_G_ash','h3');const ash=el('div','cw-data-row',enrichment);label(ash,'CW_ASH');res(ash,'ash','FV_ASH',R.enrichment.ashPrice);named(enrichment,'CW_ASH_GAIN','×'+R.enrichment.freshMatterMultiplier);label(enrichment,'CW_ENRICH_SHORT','p');
const edgeName=edge=>edge.ends.map(id=>name('NODE',id)).join(' ↔ ');
function edgeButton(p,edge,other,inferred=false){const b=el('button','cw-link cw-thread-choice',p);b.type='button';b.dataset.cwThread=edge.id;b.textContent=other?name('NODE',other):edgeName(edge);if(inferred){b.classList.add('cw-thread-inferred');b.title=t('CW_VOID_INFERRED')}b.onclick=()=>{if(route.contains(b)){navigateMap({type:'EDGE',id:edge.id})}else{if(page!=='map')change('map');choose({type:'EDGE',id:edge.id})}};return b}
function choose(next){selected=next;renderDetail()}
function navigateMap(next){change('map');choose(next);consolePanel.scrollIntoView({block:'start'});}
function renderDetail(){
 detail.replaceChildren();for(const [e,a] of annotationMarks){const p=a.labels[lang];e.textContent=p.on?t('CW_MAP_'+a.id):'';e.setAttribute('x',p.x);e.setAttribute('y',p.y)}for(const [id,e] of surveyRanges)e.classList.toggle('selected',selected?.type==='SURVEY'&&selected.id===id);
 const selectedVoid=selected?.type==='VOID'?D.voids.find(v=>v.id===selected.id):null;const inferredIds=new Set(selectedVoid?.inferredEdges||[]);
 const activeEdges=D.edges.filter(e=>selected?.type==='NODE'?e.ends.includes(selected.id):selected?.type==='EDGE'?e.id===selected.id:selected?.type==='VOID'?(e.voids?.includes(selected.id)||inferredIds.has(e.id)):false);
 const linked=new Set(activeEdges.flatMap(e=>e.ends)),activeIds=new Set(activeEdges.map(e=>e.id));
 home.setAttribute('aria-pressed',String(selected?.type==='NODE'&&selected.id==='local'));home.classList.toggle('related',linked.has('local'));
 for(const m of mapMarks){const n=name(m.type,m.id),picked=selected?.type===m.type&&selected.id===m.id;m.title.textContent=n;if(m.type==='NODE'){const p=m.data.labels[lang];m.txt.textContent=p.on||picked?n:'';if(p.on){m.txt.setAttribute('x',p.x-m.data.x);m.txt.setAttribute('y',p.y-m.data.y);m.txt.setAttribute('text-anchor','start')}else{m.txt.setAttribute('x',11);m.txt.setAttribute('y',4);m.txt.setAttribute('text-anchor','start')}}else m.txt.textContent=picked?n:'';m.g.setAttribute('aria-label',n);m.g.setAttribute('aria-pressed',String(picked));m.g.classList.toggle('selected',picked);m.g.classList.toggle('related',m.type==='NODE'&&linked.has(m.id));m.g.classList.toggle('dimmed',activeEdges.length>0&&m.type==='NODE'&&!linked.has(m.id))}
 for(const m of linkMarks){const n=edgeName(m.edge),picked=selected?.type==='EDGE'&&selected.id===m.edge.id;m.title.textContent=n;m.line.setAttribute('aria-label',n);m.line.setAttribute('aria-pressed',String(picked));m.line.classList.toggle('selected',picked);m.line.classList.toggle('related',activeIds.has(m.edge.id));m.line.classList.toggle('inferred',inferredIds.has(m.edge.id));m.line.classList.toggle('dimmed',activeEdges.length>0&&!activeIds.has(m.edge.id))}
 if(!selected){label(detail,'CW_SELECT','p');const legend=el('div','cw-legend',detail);for(const [kind,key] of [['raised','CW_LEGEND_RAISED'],['available','CW_LEGEND_AVAILABLE'],['unraised','CW_LEGEND_UNRAISED'],['ruler','CW_RULERS'],['watershed','CW_G_watershed'],['member','CW_MEMBER'],['void','CW_G_voids'],['auto','CW_LEGEND_AUTO']]){const row=el('div','cw-legend-row',legend);el('i','cw-legend-icon cw-legend-'+kind,row);label(row,key)}return}
 const {type,id}=selected;
 if(type==='EDGE'){const edge=D.edges.find(e=>e.id===id);el('h3','',detail,edgeName(edge));if(edge.laniakeaFlow)label(detail,'CW_THREAD_LANIAKEA','p');if(edge.watershed)label(detail,'CW_THREAD_WATERSHED','p');if(edge.ruler)label(detail,'CW_THREAD_RULER','p');if(edge.attractorFlow)label(detail,'CW_ATTRACTOR_FLOW','p');named(detail,'CW_LENGTH',edge.lengthMly);named(detail,'CW_CAPACITY',edge.baseCapacity);
 const picker=el('div','cw-data-row',detail);label(picker,'CW_RAISED_COUNT');const count=el('select','',picker);for(let i=0;i<D.edges.length;i++){const opt=el('option','',count,String(i));opt.value=i}
 const costs=el('div','cw-data-row',detail);label(costs,'CW_THREAD_COST');const ve=res(costs,'vacuum','FV_ENERGY','');res(costs,'crystal','FV_CRYSTALS',String(edge.crystalCost));const update=()=>{ve.textContent=currency(R.priceByCount[Number(count.value)]*edge.lengthFactor);ve.setAttribute('aria-label',t('FV_ENERGY')+' '+ve.textContent)};count.onchange=update;update();
 if(edge.strandLimit){named(detail,'CW_STRANDS',String(edge.strandLimit));label(detail,'CW_STRAND_RULE','p');const st=el('div','cw-data-row',detail);label(st,'CW_NEXT_STRAND');res(st,'vacuum','FV_ENERGY',R.strand.ve[0].toLocaleString('en-US'));res(st,'heat','FV_HEAT',R.strand.latent[0].toLocaleString('en-US'))}
 for(const v of edge.voids){const obj=D.voids.find(x=>x.id===v);const b=el('button','cw-void-row',detail);b.type='button';b.onclick=()=>choose({type:'VOID',id:v});label(b,'CW_VOID_'+v);el('small','cw-void-count',b,String(obj.required))}
 const group=el('div','cw-link-grid',detail);for(const n of edge.ends)btn(group,'CW_NODE_'+n,()=>choose({type:'NODE',id:n}),'cw-link');return}

 label(detail,type==='NODE'&&id==='local'?'CW_HOME':'CW_'+type+'_'+id,'h3');
 if(type==='NODE'){const n=N.get(id);label(detail,'CW_KIND_'+n.kind,'p');if(n.distanceMly!=null&&id!=='local')named(detail,'CW_DISTANCE',n.distanceMly);if(n.laniakea)label(detail,'CW_MEMBER','p');label(detail,'CW_G_knots_DESC','p');
 if(id==='attractor'){named(detail,'CW_STAGE2_TARGET',String(R.goalMassIncrement));named(detail,'CW_STRANDS',String(R.strand.total));label(detail,'CW_STAGE2_DESC','p')}
 label(detail,'CW_LINKS','h4');const links=el('div','cw-link-grid',detail);for(const edge of D.edges.filter(e=>e.ends.includes(id))){const other=edge.ends.find(x=>x!==id);edgeButton(links,edge,other)}
 if(id!=='local'){const cost=el('div','cw-data-row',detail);label(cost,'CW_ASH');res(cost,'ash','FV_ASH',R.enrichment.ashPrice);named(detail,'CW_ASH_GAIN','+'+Math.round((R.enrichment.freshMatterMultiplier-1)*100)+'%')}
 }else if(type==='VOID'){const v=D.voids.find(x=>x.id===id);if(v.required!=null)named(detail,'CW_REQUIRED',String(v.required));if(v.baseVacuumPerHour!=null){const r=el('div','cw-data-row',detail);label(r,'CW_BASE_RATE');res(r,'vacuum','FV_ENERGY',v.baseVacuumPerHour.toLocaleString('en-US'))}label(detail,'CW_VOID_THREADS','h4');const group=el('div','cw-link-grid cw-void-thread-grid',detail);for(const e of activeEdges)edgeButton(group,e,null,inferredIds.has(e.id));for(let i=activeEdges.length;i<v.required;i++)label(group,'CW_VOID_UNKNOWN_THREAD','div','cw-thread-unknown');if(inferredIds.size)label(detail,'CW_VOID_INFERRED','p');else if(activeEdges.length<v.required)label(detail,'CW_VOID_PARTIAL','p')}
 else{const survey=D.surveys.find(v=>v.id===id);label(detail,'CW_SURVEY_RULE','p');const list=el('div','cw-link-grid',detail);for(const n of survey.nodes)btn(list,'CW_NODE_'+n,()=>choose({type:'NODE',id:n}),'cw-link')}
}
function renderRoute(){
 route.replaceChildren();const data=OGWebImmediateRouteResult,best=data.best,economy=data.economy,base=OGWebRoute.simulateAuto(economy);
 const timeSeconds=n=>Math.floor(n/3600)+t('SOURCE_TRANSIENT_HOUR')+' '+Math.floor(n%3600/60)+t('SOURCE_TRANSIENT_MINUTE')+(n%60?' '+n%60+t('SOURCE_TRANSIENT_SECOND'):'');
 const time=n=>timeSeconds(n*60);
 const costKinds={vacuum:'FV_ENERGY',crystal:'FV_CRYSTALS',ash:'FV_ASH',heat:'FV_HEAT'};
 const costs=(parent,amount)=>{const box=el('div','cw-route-costs',parent);for(const [k,key] of Object.entries(costKinds))if(amount[k])res(box,k,key,currency(amount[k]));return box};
 const heading=panel(route);label(heading,'CW_ROUTE_FINITE_ASSUMPTIONS','p');label(heading,'CW_ROUTE_AUTO_NOTE','p');
 for(const [key,amount] of [['CW_ROUTE_INITIAL',economy.initial],['CW_ROUTE_TRUE_INCOME',economy.trueVacuum]]){const row=el('div','cw-data-row',heading);label(row,key);costs(row,amount)}
 named(heading,'CW_ROUTE_TRUE_INTERVAL',timeSeconds(economy.trueVacuum.interval));
 const stats=el('div','late-inline-stats',heading);
 for(const [key,value] of [['CW_AUTO_THREADS',time(base.steps)],['CW_ROUTE_BEST',time(best.steps)],['CW_ROUTE_BOUND',time(data.lowerBound.first+data.lowerBound.second)],['CW_ROUTE_TRIALS',data.tested.toLocaleString('en-US')]]){const p=el('div','late-status',stats);label(p,key);el('strong','',p,value)}
 if(data.proven)label(heading,'CW_ROUTE_PROVED','p');
 const totals=panel(route);label(totals,'CW_ROUTE_COST_TOTAL','h3');
 for(const [key,total] of [['CW_AUTO_THREADS',base.cost],['CW_ROUTE_BEST',best.cost],['CW_ROUTE_REMAINING',best.remaining]]){const r=el('div','cw-data-row',totals);label(r,key);costs(r,total)}
 const phases=el('div','late-two',route);
 const phase=(key,actions,mins,offset)=>{const card=panel(phases);label(card,key,'h3');named(card,'CW_ROUTE_DURATION',time(mins));const total={};for(const action of actions)for(const [k,v] of Object.entries(action.cost))total[k]=(total[k]||0)+v;const cr=el('div','cw-data-row',card);label(cr,'CW_ROUTE_COST_TOTAL');costs(cr,total);
 const details=el('details','late-transient-forecast',card),sum=label(details,'CW_ROUTE_DETAIL','summary');sum.textContent=t('CW_ROUTE_DETAIL')+' ('+actions.length+')';const list=el('ol','cw-route-list',details);let last=-1;for(const action of actions){const seconds=action.seconds;if(seconds!==last){const row=el('li','cw-route-time',list);row.textContent=timeSeconds(seconds-offset*60);last=seconds}
 const row=el('li','cw-route-action',list),b=el('button','cw-link',row);b.type='button';if(action.kind==='enrich'){b.textContent=t('CW_G_ash')+' · '+name('NODE',action.id);b.onclick=()=>navigateMap({type:'NODE',id:action.id})}else{const edge=D.edges.find(e=>e.id===action.id);b.textContent=edgeName(edge)+(action.kind==='strand'?' · '+t('CW_G_strand')+' '+action.level:'');b.onclick=()=>navigateMap({type:'EDGE',id:action.id})}costs(row,action.cost)}return card};
 phase('CW_ROUTE_BEFORE',best.actions.filter(a=>a.step<best.first),best.first,0);phase('CW_ROUTE_AFTER',best.actions.filter(a=>a.step>=best.first),best.second,best.first);
 const omitted=panel(route);route.insertBefore(omitted,phases);label(omitted,'CW_ROUTE_SKIP','h3');label(omitted,'CW_ROUTE_SKIP_NOTE','p');const skip=el('div','cw-link-grid',omitted);const bought=new Set(best.actions.filter(a=>a.kind==='thread').map(a=>a.id));for(const e of D.edges.filter(e=>!bought.has(e.id)))edgeButton(skip,e,null);
}
function change(next){page=next==='flow'?'flow':'map';map.hidden=page!=='map';flow.hidden=page!=='flow';mapBtn.setAttribute('aria-selected',String(page==='map'));flowBtn.setAttribute('aria-selected',String(page==='flow'));mapBtn.tabIndex=page==='map'?0:-1;flowBtn.tabIndex=page==='flow'?0:-1;safeStorage.setItem('og-cw-tab',page);OGPageRoute.changed('cosmic-web')}
for(const b of [mapBtn,flowBtn])b.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?'map':event.key==='End'?'flow':page==='map'?'flow':'map';change(next);(next==='map'?mapBtn:flowBtn).focus();}});
function paint(){renderDetail();renderRoute()}
OGPageRoute.register('cosmic-web','',{primary:true,read:()=>[page],apply:parts=>{if(parts.length!==1||!['map','flow'].includes(parts[0]))return false;change(parts[0]);return true}});
document.addEventListener('og:language',paint);change(safeStorage.getItem('og-cw-tab')||'map');paint();
})();

;
/* Winter event reference. Chart coordinates are the game's RA/Dec, not a live save. */
(function(){
'use strict';
const root=document.getElementById('winterEvents'),D=OGEventsData,L=D.lights,NS='http://www.w3.org/2000/svg';let host=root;
const {el,label,btn,row,panel,tabs:tabBar,card}=OGReferencePanel;
const fmt=n=>n>=1e6?Number(n.toPrecision(4)).toExponential().replace('e+','e'):Number(n.toPrecision(6)).toLocaleString('en-US');
const read=(key,allowed,fallback)=>{const val=safeStorage.getItem('og-events-'+key);return allowed.includes(val)?val:fallback};
const remember=(key,value)=>safeStorage.setItem('og-events-'+key,String(value));
function nearestSeason(date=new Date()){
 const today=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime(), specs=[['halloween',D.halloween],['christmas',D.winterBoard]];
 let best='halloween',distance=Infinity;
 for(const [id,w] of specs){for(const year of [date.getFullYear()-1,date.getFullYear(),date.getFullYear()+1]){
  const start=new Date(year,w.fromM-1,w.fromD).getTime(),end=new Date(year+(w.toM<w.fromM?1:0),w.toM-1,w.toD,23,59,59,999).getTime();
  const gap=today<start?start-today:today>end?today-end:0;if(gap<distance){distance=gap;best=id}
 }}return best;
}
let tab=read('winter-tab',['lights','santa','ornaments'],'lights'),idx=0,light=0,level=0;
let winterPanel=read('winter-panel',['board','scope'],'board'),ornament=0,calendarDay=0,snowCount=0,santaTimer=null;
let season=read('season',['halloween','christmas'],nearestSeason()),halloweenTab=read('halloween-tab',['board','sky','farm','daily','parade','road','shop'],'board'),halloweenDay=0;
if(!['board','sky','farm'].includes(halloweenTab))halloweenTab='board';
let skyPage=read('sky-page',D.pages.map(p=>p.id),'WIN');
function setSkyPage(id){skyPage=id;remember('sky-page',id)}
const pageCenter={AUT:0,WIN:90,SPR:180,SUM:270};
const wrapAngle=a=>((a+180)%360+360)%360-180;
const onPage=(page,ra,dec)=>page.kind==='strip'?Math.abs(wrapAngle(ra-pageCenter[page.id]))<=57&&Math.abs(dec)<=50:page.id==='N'?90-dec<=50:90+dec<=50;
const project=(page,ra,dec)=>{const scale=6.5;if(page.kind==='strip')return [390-wrapAngle(ra-pageCenter[page.id])*scale,345-dec*scale];const r=(page.id==='N'?90-dec:90+dec)*scale,a=ra*Math.PI/180;return [390-r*Math.sin(a),345+(page.id==='N'?1:-1)*r*Math.cos(a)]};
const stars=new Map(D.stars.map(s=>[s[0],s]));
const txt=(key,fallback)=>{const v=t(key);return v===key||!v?fallback:v};
function renderSky(){
 const layout=el('div','cw-layout',host),plot=panel(layout),detail=panel(layout);
 const page=D.pages.find(p=>p.id===skyPage);label(plot,'EV_CHART','h3');
 const pages=tabBar(plot);D.pages.forEach(p=>{const b=btn(pages,'EV_PAGE_'+p.id,()=>{setSkyPage(p.id);render()});b.dataset.skyPage=p.id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(p.id===skyPage))});
 label(plot,'EV_PAGE_RANGE_'+skyPage,'small');
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 780 690');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('EV_PAGE_'+skyPage));svg.classList.add('cw-map','ev-chart');plot.append(svg);
 const se=(tag,attrs,p=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);p.append(e);return e};
 const xy=(ra,dec)=>project(page,ra,dec),pos=s=>xy(s[2],s[3]),visible=s=>onPage(page,s[2],s[3]),current=D.objects[idx],active=new Set(current.from);
 if(page.kind==='cap')se('circle',{cx:390,cy:345,r:325,class:'ev-page-boundary',fill:'none'});
 for(const c of D.cons){
  for(const pair of c[4].split(' ')){const [a,b]=pair.split('-').map(k=>stars.get(k));if(!a||!b||!visible(a)||!visible(b))continue;const [x1,y1]=pos(a),[x2,y2]=pos(b);se('line',{x1,y1,x2,y2,class:'ev-constellation'+(c[0]===current.con?' ev-constellation-active':'')})}
  if(onPage(page,c[2],c[3])){const [x,y]=xy(c[2],c[3]);se('text',{x,y,class:'ev-constellation-label','text-anchor':'middle'}).textContent=txt('EV_CON_'+c[0],c[1])}
 }
 for(const s of D.stars){if(!visible(s))continue;const [x,y]=pos(s);const color={w:'#e9e6dd',b:'#a4c5ff',r:'#f1a689',y:'#f8df99',o:'#f8ba81'}[s[5]]||'#c7d5ea';se('circle',{cx:x,cy:y,r:Math.max(.7,3.5-s[4]*.55),fill:color,opacity:active.has(s[0])?1:.8,'data-sky-star':s[0]});if(active.has(s[0]))se('text',{x:x+6,y:y-6,class:'ev-star-label'}).textContent=txt('EV_STAR_'+s[0],s[1]||s[0]);}
 for(const s of D.bodies){if(!visible(s))continue;const [x,y]=pos(s);se('circle',{cx:x,cy:y,r:Math.max(2,s[4]*5),class:'ev-sky-body'});se('text',{x:x+6,y:y-6,class:'ev-constellation-label'}).textContent=txt('EV_STAR_'+s[0],s[1]);}
 const santaLayer=se('g',{'data-santa-chart':''});
 const updateSanta=()=>{
  const x=santaSchedule();santaLayer.replaceChildren();if(!x)return;
  const route=D.winterBoard.santa.routes[x.route];if(!route||!route.ra.every((ra,i)=>onPage(page,ra,route.dec[i])))return;
  se('polyline',{points:route.ra.map((ra,i)=>xy(ra,route.dec[i]).join(',')).join(' '),class:'ev-santa-route',fill:'none','data-santa-route':x.route},santaLayer);
  if(x.active){const [cx,cy]=xy(x.ra,x.dec),m=se('g',{'data-santa-marker':'','transform':'translate('+cx+' '+cy+')'},santaLayer);se('circle',{r:5,class:'ev-santa-marker'},m);se('text',{x:9,y:-8,class:'ev-star-label'},m).textContent=t('EV_SANTA')}
 };
 updateSanta();santaTimer=setInterval(()=>{if(!host.closest('[hidden]'))updateSanta()},1000);
 const points=current.places.map((p,i)=>({i,p,xy:xy(p[0],p[1])})).filter(x=>onPage(page,x.p[0],x.p[1]));
 if(points.length===current.places.length&&points.length>1)se('polyline',{points:(current.join===2?[...points,points[0]]:points).map(p=>p.xy.join(',')).join(' '),class:'ev-target-line',fill:'none'});
 points.forEach(({xy:[x,y],i})=>{const g=se('g',{'data-event-point':i});se('circle',{cx:x,cy:y,r:9,class:'ev-target'},g);se('circle',{cx:x,cy:y,r:2.4,class:'ev-target-core'},g);se('text',{x:x+12,y:y+5,class:'ev-star-label'},g).textContent=current.places.length>1?String(i+1):t('EV_NAME_'+idx)});
 if(page.kind==='strip'){for(let delta=-45;delta<=45;delta+=15){const h=((pageCenter[page.id]+delta)/15+24)%24,[x]=xy(h*15,0);se('text',{x,y:685,class:'ev-constellation-label','text-anchor':'middle'}).textContent=h+'h'}}
 else for(let h=0;h<24;h+=6){const [x,y]=xy(h*15,page.id==='N'?41:-41);se('text',{x,y,class:'ev-constellation-label','text-anchor':'middle'}).textContent=h+'h'}
 el('p','',plot,fill('EV_PAGE_WINTER_HINT',t('EV_PAGE_WIN')));
 label(plot,'EV_HELP','p');label(plot,'EV_SCOPE_HELP','p');
 const grid=el('div','cw-link-grid',detail);D.objects.forEach((o,i)=>{const b=btn(grid,'EV_NAME_'+i,()=>{idx=i;setSkyPage('WIN');render()},'cw-link');b.dataset.winterObject=o.id;b.setAttribute('aria-pressed',String(i===idx))});
 label(detail,'EV_NAME_'+idx,'h3');label(detail,'EV_CAT_'+idx,'small');label(detail,'EV_DESC_'+idx,'p');label(detail,'EV_CLUE_'+idx,'p');
 const ways=[...new Set(current.places.flatMap(p=>p[2].split(' ').filter(Boolean)))];if(current.join>0)ways.push('J');
 const names={p1:'EV_HIGH',Ln:'EV_FILTER',J:'EV_JOIN'};
 row(detail,'EV_NEED',ways.length?ways.map(w=>t(names[w])).join(' + '):t('EV_LOW')+' · '+t('EV_VISIBLE'));
 const required=Math.max(0,...ways.map(w=>D.ways[w]||0));row(detail,'EV_FOUND_REQ',required?String(required):t('EV_1ST'));
 label(detail,'EV_POSITION','h4');current.places.forEach(([ra,dec],i)=>{const p=el('div','cw-data-row',detail);el('span','',p,(i+1)+'.');const h=Math.floor(ra/15),m=Math.floor((ra/15-h)*60),s=Math.round(((ra/15-h)*60-m)*60);el('strong','',p,h+'h '+m+'m '+s+'s · '+(dec>=0?'+':'')+dec.toFixed(4)+'°')});
 if(current.join>0){label(detail,'EV_JOIN_HINT','p');label(detail,current.join===1?'EV_ORDER_SEQ':'EV_ORDER_FREE','p')}else label(detail,'EV_FIND','p');
 label(detail,'EV_CHART_REWARD','p');const tools=panel(layout);label(tools,'EV_SCOPE_TOOLS','h3');for(const [key,w] of [['EV_HIGH','p1'],['EV_FILTER','Ln'],['EV_JOIN','J']])row(tools,key,D.ways[w]);label(tools,'EV_SCOPE_BONUS','p').textContent=fill('EV_SCOPE_BONUS',t('EV_CHART'));
}
function renderLights(){
 const layout=el('div','cw-layout ev-winter-lights',host),left=el('div','ev-hw-column',layout),right=panel(layout),intro=panel(left);
 label(intro,'EV_LIGHTS','h3');label(intro,'EV_LIGHT_INTRO','p');label(intro,'EV_LIGHT_TIME','p');row(intro,'EV_LIGHT_INITIAL',fmt(L.start));row(intro,'EV_LIGHT_ALL_LEVELS',L.ids.length*L.top);label(intro,'EV_LIGHT_MAX_RULE','p');
 row(intro,'EV_LIGHT_REWARD',t('EV_TITLE_LAMP'));label(intro,'EV_SIGHT_BONUS','p');label(intro,'EV_SKY_RULE','p');label(intro,'EV_LIGHT_MILESTONE','p');label(intro,'EV_AREA_BONUS','p');
 const extras=panel(left);label(extras,'EV_ELF','h3');L.elfCost.forEach((c,i)=>{const r=el('div','cw-data-row',extras);el('span','',r,'Lv '+(i+1));el('strong','',r,fmt(c)+' · '+L.elfEvery[i]+'s')});label(extras,'EV_ELF_DESC','p').textContent=fill('EV_ELF_DESC',L.elfEvery.join('/'));
 const snow=panel(left);label(snow,'EV_SNOW','h3');label(snow,'EV_SNOW_REQ','p');row(snow,'EV_BASE_COST',fmt(L.snowC));row(snow,'EV_SNOW_LIMIT',64);const sr=el('div','cw-data-row',snow);label(sr,'EV_SNOW_NEXT');const sn=el('select','',sr);for(let i=0;i<=64;i++){const op=el('option','',sn,String(i));op.value=i;op.selected=i===snowCount}sn.onchange=()=>{snowCount=Number(sn.value);render()};if(snowCount<64)row(snow,'EV_SNOW_PRICE',fmt(Math.floor(L.snowC*Math.pow(L.snowGrowth,snowCount)+.5)));
 label(right,'EV_LIGHTS','h3');
 const list=el('div','ev-winter-light-list',right);
 L.ids.forEach((id,i)=>{
  const b=btn(list,'EV_STRING_'+i,()=>{light=i;level=0;render()},'cw-link ev-winter-light-row');b.dataset.lightString=id;b.setAttribute('aria-pressed',String(i===light));delete b.dataset.i;b.replaceChildren();
  const info=el('span','',b);label(info,'EV_STRING_'+i,'b');label(info,'EV_AREA_'+L.area[i],'small');el('span','',b,'Lv 0–'+L.top);el('strong','',b,'+'+fmt(L.p[i])+'/s');el('strong','',b,fmt(L.c[i]));
  if(i!==light)return;
  const detail=el('div','late-detail ev-winter-light-detail',list);label(detail,i?'EV_PREVIOUS':'EV_1ST','p');
  const picker=el('div','cw-data-row',detail);label(picker,'EV_LEVEL');const select=el('select','',picker);select.setAttribute('aria-label',t('EV_LEVEL'));for(let j=0;j<=L.top;j++){const option=el('option','',select,String(j));option.value=j;option.selected=j===level}select.onchange=()=>{level=Number(select.value);render()};
  if(level<L.top)row(detail,'EV_PRICE',fmt(Math.floor(L.c[i]*Math.pow(L.growth,level)+.5)));
  const rate=L.p[i]*level*L.msAt.reduce((n,m,j)=>n*(level>=m?L.msMul[j]:1),1);row(detail,'EV_LIGHT',fmt(rate)+'/s');
 });
}
function fill(key,...args){return t(key).replace(/\{(\d+)\}/g,(_,i)=>args[i]??'')}
function renderOrnaments(){
 const W=D.winterBoard,layout=el('div','cw-layout',host),left=panel(layout),right=panel(layout);
 label(left,'EV_HUNT','h3');label(left,'EV_HUNT_12','p');label(left,'EV_HUNT_TOUCH','p');label(left,'EV_HUNT_LINK','p');label(left,'EV_HUNT_TIER','p');label(left,'EV_SKY_RULE','p');label(left,'EV_TREE_STAR','p');if(!W.daysOn)label(left,'EV_HUNT_ALL','p');
 const rewards=['EV_TREE_MORE','EV_TITLE_SEEK','EV_SNOW_GLOBE','EV_TITLE_GUIDE'];W.tierAt.forEach((n,i)=>{const r=el('div','cw-data-row',left);el('span','',r,n+' / 12');el('strong','',r,i===3?fill('EV_TREE_TIER4',t(rewards[i])):t(rewards[i]))});
 label(right,'EV_ORN_HINTS','h3');label(right,'EV_HUNT_HINT','p');
 const grid=el('div','cw-link-grid',right);D.objects.forEach((o,i)=>{const b=btn(grid,'EV_NAME_'+i,()=>{ornament=i;render()},'cw-link');b.dataset.ornamentId=o.id;b.setAttribute('aria-pressed',String(i===ornament))});
 label(right,'EV_NAME_'+ornament,'h3');label(right,'EV_ORN_HINT_'+ornament,'p');label(right,'EV_CAT_'+ornament,'small');
 const scope=btn(right,'EV_TELESCOPE',()=>{winterPanel='scope';remember('winter-panel',winterPanel);idx=ornament;setSkyPage('WIN');render()},'cw-link');scope.dataset.ornamentScope='';
}
function santaSchedule(now=Date.now()){
 const S=D.winterBoard.santa,epoch=Date.UTC(2026,S.epoch[0]-1,S.epoch[1],S.epoch[2]-9),seconds=(now-epoch)/1000,pass=Math.floor(seconds/S.period),phase=seconds-pass*S.period;
 if(pass<0)return {active:false,next:epoch,route:0};
 const jst=new Date(now+9*3600000),m=jst.getUTCMonth()+1,d=jst.getUTCDate(),w=D.winterBoard,inSeason=m===w.fromM&&d>=w.fromD||m===w.toM&&d<=w.toD;
 if(!inSeason)return null;
 const active=phase<S.dur,route=pass%4,next=epoch+(pass+1)*S.period*1000,end=epoch+(pass*S.period+S.dur)*1000;
 if(!active)return {active:false,route:(pass+1)%4,next,end};
 const R=S.routes[route];let remaining=Math.min(1,phase/S.dur)*R.total,i=0;while(i<R.seg.length-1&&remaining>R.seg[i]){remaining-=R.seg[i];i++}
 const u=Math.min(1,remaining/R.seg[i]);return {active,route,next,end,near:R.cons[i],ra:R.ra[i]+(R.ra[i+1]-R.ra[i])*u,dec:R.dec[i]+(R.dec[i+1]-R.dec[i])*u};
}
function renderSanta(){
 const W=D.winterBoard,S=W.santa,C=W.cal,layout=el('div','ev-winter-calendar',host),santa=panel(layout),calendar=panel(layout);
 label(santa,'EV_SANTA','h3');label(santa,'EV_SANTA_RULE','p');
 const live=el('div','late-detail',santa);live.dataset.santaSchedule='';
 const routes=[[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
 const routeName=r=>routes[r].map(i=>t('EV_SANTA_ROUTE_'+i)).join(' → ');
 const update=()=>{live.replaceChildren();const x=santaSchedule();if(!x){label(live,'EV_SANTA_OFFSEASON','p');return}const local=ms=>new Date(ms).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});if(x.active){el('p','',live,fill('EV_SANTA_ACTIVE',local(x.end)));el('p','',live,fill('EV_SANTA_NEAR',t('EV_SANTA_ROUTE_'+routes[x.route][x.near])));row(live,'EV_SLEIGH_ROUTE',routeName(x.route))}row(live,'EV_TIMER_NEXT',local(x.next))};
 update();santaTimer=setInterval(update,1000);
 row(santa,'EV_TITLE_REWARD',S.titleAt+' · '+t('EV_TITLE_SANTA'));row(santa,'EV_TITLE_REWARD',S.keepAt+' · '+t('EV_SANTA_MODEL'));
 label(calendar,'EV_CAL','h3');el('p','',calendar,fill('EV_CAL_RULE','1/3'));row(calendar,'EV_CAL_KEEP',t('EV_CAL'));label(calendar,'EV_CAL_REWARD','p');
 const grid=el('div','cw-link-grid ev-calendar-grid',calendar);
 const date=i=>{const d=new Date(Date.UTC(2026,C.fromM-1,C.fromD+i));return (d.getUTCMonth()+1)+'/'+d.getUTCDate()};
 C.kind.forEach((kind,i)=>{const b=btn(grid,'EV_CAL_PIC_'+i,()=>{calendarDay=i;render()},'cw-link');delete b.dataset.i;b.replaceChildren();el('small','',b,date(i));label(b,'EV_CAL_PIC_'+i,'b');const n=C.n[i];el('span','',b,fill('EV_CAL_REQ_'+kind,kind===5?t('EV_AREA_'+n):kind===6?n/(L.top*L.ids.length)*100:n));b.dataset.calendarDay=i;b.setAttribute('aria-pressed',String(i===calendarDay))});
}

function renderHalloween(){
 const H=D.halloween,format=(k,...args)=>t(k).replace(/\{(\d+)\}/g,(_,i)=>args[i]??'');
 const textRow=(p,name,value)=>{const r=el('div','cw-data-row',p);el('span','',r,name);el('strong','',r,value);return r};
 const candy=n=>'🍬'+fmt(n),date=(i)=>{const d=new Date(2026,H.fromM-1,H.fromD+i);return new Intl.DateTimeFormat({zh:'zh-CN',en:'en-GB',ja:'ja-JP',ko:'ko-KR'}[lang]??'en-GB',{month:'numeric',day:'numeric'}).format(d)};
 if(halloweenTab==='board'){
  // Recovered UI_EventBoard: missions/daily, road, parade/candy shop;
  // the blessing and haunted-universe lines span the full board.
  const board=el('div','late-three ev-hw-board',host);
  const [left,center,right]=[0,1,2].map(()=>el('div','ev-hw-column',board));
  const missions=panel(left);label(missions,'HW_MISSIONS','h3');
  const day=el('div','cw-data-row',missions);label(day,'HW_DAILY_DAY');const select=el('select','',day);select.setAttribute('aria-label',t('HW_DAILY_DAY'));
  H.misDays.forEach((_,i)=>{const op=el('option','',select,date(i));op.value=i;op.selected=i===halloweenDay});
  select.onchange=()=>{halloweenDay=Number(select.value);render()};
  H.misDays[halloweenDay].forEach(([kind,num,alt,altNum],i)=>{
   const r=el('div','cw-data-row',missions),p=el('span','',r,format('HW_MISSION_'+kind,num));if(alt>=0)el('small','ev-hw-alt',p,t('HW_MISSION_OR')+' '+format('HW_MISSION_'+alt,altNum));el('strong','',r,candy(H.misCandy[i]))
  });el('p','late-note',missions,format('HW_DAILY_TOTAL',H.misAll));
  const daily=panel(left);label(daily,'HW_DAILY','h3');label(daily,'HW_DAILY_CLOCK','p');
  const tiles=el('div','cw-link-grid ev-hw-daily-grid',daily);H.dailyBonus.forEach((n,i)=>{const tile=el('div','late-status',tiles);el('span','',tile,(i+1)+' '+t('HW_DAYS'));el('strong','',tile,candy(H.dailyBase+n))});
  const road=panel(center);label(road,'HW_ROAD','h3');label(road,'HW_ROAD_EXCLUDE','p');
  H.roadAt.forEach((n,i)=>{const kind=H.roadKind[i],arg=H.roadArg[i],r=textRow(road,candy(n),kind===1?candy(arg):kind===2?t('HW_TITLE_'+(arg-1001)):t('HW_MEMENTO'));r.dataset.halloweenRoad=i;});
  const parade=panel(right);label(parade,'HW_PARADE','h3');label(parade,'HW_PARADE_DESC','p');
  row(parade,'HW_PARADE_INTERVAL',H.paradeEvery/60+' '+t('minutes'));row(parade,'HW_PARADE_DURATION',H.paradeDur/60+' '+t('minutes'));row(parade,'HW_PAR_N',H.paradeN);row(parade,'HW_REWARD',candy(H.paradeCandy));row(parade,'HW_PAR_CAP',H.paradeDayCap);
  const shop=panel(right);label(shop,'HW_SHOP','h3');
  function shopItem(parent,i){const o=H.shop[i],line=el('div','cw-data-row',parent);line.dataset.halloweenShop=o.id;const text=el('span','',line);el('b','',text,t('HW_SHOP_'+i));el('small','ev-hw-alt',text,format('HW_SHOP_DESC_'+i,o.mul,o.sec/60));if(!o.sale)el('small','ev-hw-alt',text,t('HW_NOT_SOLD'));el('strong','',line,candy(o.cost))}
  // Actual OGEventBoard.shopIdx in the scene: 5, 4, 2, 3.
  [5,4,2,3].forEach(i=>shopItem(shop,i));
  const previous=el('details','late-transient-forecast',shop);label(previous,'HW_SHOP_LEGACY','summary');[0,1].forEach(i=>shopItem(previous,i));
  const effects=el('div','late-two ev-hw-footer',host),bless=panel(effects),haunt=panel(effects);
  label(bless,'HW_BLESS','h3');el('p','',bless,format('HW_BLESS_DESC',H.blessing));
  label(haunt,'HW_HAUNT','h3');el('p','',haunt,format('HW_HAUNT_DESC',H.hauntProd,H.hauntMinSec/60,H.hauntCandy,H.hauntPerDay));
 }else if(halloweenTab==='sky'){
  // Actual OGSeasonPanel groups: Hunt, Sky, Mementos.
  const layout=el('div','late-three ev-hw-board',host),hunt=panel(layout),sky=panel(layout),mem=panel(layout);
  label(hunt,'HW_HUNT','h3');row(hunt,'HW_HUNT',String(H.huntN));row(hunt,'HW_HUNT_CANDY',candy(H.candyHunt));row(hunt,'HW_REWARD',t('HW_LANTERN'));
  label(hunt,'HW_COMET','h3');row(hunt,'HW_COMET_CANDY',candy(H.candyComet));row(hunt,'HW_REWARD',t('HW_TITLE_0'));
  label(sky,'HW_SKY','h3');label(sky,'HW_SKY_RULE','p');
  H.page.forEach((o,i)=>{const r=textRow(sky,t('HW_OBJ_'+i),o.cat||'—');r.dataset.halloweenObject=o.id});
  row(sky,'HW_REWARD',t('HW_TITLE_1'));
  label(mem,'HW_MEMENTOS','h3');for(const [i,o] of H.titles.entries())textRow(mem,t('HW_TITLE_'+i),'');label(mem,'HW_MEMENTO','p');
 }else{
  // Recovered UI_FarmBoard: left cultivation/level path, right milestones/extra harvest.
  const layout=el('div','cw-layout ev-hw-board',host),left=el('div','ev-hw-column',layout),right=el('div','ev-hw-column',layout);
  const farm=panel(left);label(farm,'HW_FARM','h3');label(farm,'HW_FARM_PASSIVE','p');row(farm,'HW_PLOTS',H.farmPlots);label(farm,'HW_FIELD_LEVEL','h3');
  const grid=el('div','late-two ev-hw-farm-grid',farm);
  H.farmNames.forEach((_,i)=>{const r=el('div','cw-data-row',grid);r.dataset.halloweenCrop=i;const info=el('span','',r);el('b','',info,'Lv '+i+' · '+t('HW_CROP_'+i));el('small','ev-hw-alt',info,t('HW_CROP_RATE')+' '+fmt(H.farmRate*Math.pow(H.farmMul,i))+'/s');el('strong','',r,i?'🎃'+fmt(H.farmCost[i-1]):'—')});
  const milestone=panel(right);label(milestone,'HW_REWARD','h3');label(milestone,'HW_FARM_MILESTONE_NOTE','p');
  H.farmMsAt.forEach((n,i)=>textRow(milestone,'🎃'+fmt(n),[H.farmMsCandy[i]?candy(H.farmMsCandy[i]):'',H.farmMsTitle[i]?t('HW_TITLE_'+(H.farmMsTitle[i]-1001)):'',H.farmMsMemento[i]?t('HW_MEMENTO'):''].filter(Boolean).join(' · ')));
  const extra=panel(right);label(extra,'HW_FARM_EXTRA','h3');
  for(const [key,value] of [['HW_FARM_GHOST',H.farmWarpGhost],['HW_FARM_MISSION',H.farmWarpMission],['HW_FARM_ALL',H.farmWarpAll]])el('p','',extra,format(key,value/60));
  label(extra,'HW_ROAD_EXCLUDE','p');
 }
}

function render(){
 OGPageRoute.changed('events');
 if(santaTimer!==null){clearInterval(santaTimer);santaTimer=null}
 root.closest('#view-events').dataset.season=season;root.replaceChildren();const events=tabBar(root);
 for(const [id,key] of [['halloween','HW_TITLE'],['christmas','EV_CHRISTMAS']]){const b=btn(events,key,()=>{season=id;remember('season',id);render()});b.dataset.eventSeason=id;b.textContent='2026 '+t(key);delete b.dataset.i;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(season===id))}
 host=card(root,'01',season==='christmas'?'EV_CHRISTMAS':'HW_TITLE','event-console-panel');
 if(season==='christmas'){
  const panels=tabBar(host);
  for(const [id,key] of [['board','EV_BOARD'],['scope','EV_TELESCOPE']]){const b=btn(panels,key,()=>{winterPanel=id;remember('winter-panel',id);render()});b.dataset.winterPanel=id;b.setAttribute('aria-selected',String(winterPanel===id))}
  label(host,'EV_TIME','span','cw-reference');
  if(winterPanel==='scope'){renderSky();return}
  const tabs=tabBar(host);
  for(const [id,key] of [['lights','EV_LIGHTS'],['santa','EV_SANTA_CAL'],['ornaments','EV_ORNAMENTS']]){const b=btn(tabs,key,()=>{tab=id;remember('winter-tab',id);render()});b.dataset.eventTab=id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(id===tab))}
  label(host,'EV_LOCATION','span','cw-reference');
  if(tab==='ornaments')renderOrnaments();else if(tab==='santa')renderSanta();else renderLights();
 }else{
  const tabs=tabBar(host);
  for(const [id,key] of [['board','HW_BOARD'],['sky','HW_SKY'],['farm','HW_FARM']]){const b=btn(tabs,key,()=>{halloweenTab=id;remember('halloween-tab',id);render()});b.dataset.eventTab=id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(id===halloweenTab))}
  label(host,'HW_TIME','span','cw-reference');renderHalloween();
 }
}
const skyRouteNames={N:'northern-sky',AUT:'autumn',WIN:'winter',SPR:'spring',SUM:'summer',S:'southern-sky'};
const skyRouteIds=new Map(Object.entries(skyRouteNames).map(([id,name])=>[name,id]));
OGPageRoute.register('events','',{primary:true,
 read:()=>season==='halloween'?[season,halloweenTab]:winterPanel==='scope'?[season,'telescope',skyRouteNames[skyPage]]:[season,'board',tab],
 apply:parts=>{
  const [s,p,q]=parts;
  if(s==='halloween'&&parts.length<=2&&(!p||['board','sky','farm'].includes(p))){
   season=s;halloweenTab=p||'board';remember('halloween-tab',halloweenTab);
  }else if(s==='christmas'&&parts.length<=3&&(!p||['board','telescope'].includes(p))){
   if(p==='telescope'){if(q&&!skyRouteIds.has(q))return false;skyPage=q?skyRouteIds.get(q):'WIN';remember('sky-page',skyPage)}
   else{if(q&&!['lights','santa','ornaments'].includes(q))return false;tab=q||'lights';remember('winter-tab',tab)}
   season=s;winterPanel=p==='telescope'?'scope':'board';remember('winter-panel',winterPanel);
  }else return false;
  remember('season',season);render();return true;
 }});
document.addEventListener('og:language',render);render();
})();

;
translate();restoreView();
document.addEventListener('DOMContentLoaded',()=>restoreView({scroll:true,initial:true}),{once:true});

// v69: fixed two-section navigation and body-level tooltips that cannot be clipped by cards or sticky header.
(function(){
 const popup=document.createElement('div');popup.className='global-tooltip';popup.setAttribute('role','tooltip');popup.hidden=true;document.body.appendChild(popup);let anchor=null;
 function position(){if(!anchor||popup.hidden)return;const r=anchor.getBoundingClientRect();const w=popup.offsetWidth,h=popup.offsetHeight;const left=Math.min(Math.max(12,r.left+r.width/2-w/2),innerWidth-w-12);let top=r.top-h-10;if(top<12)top=Math.min(innerHeight-h-12,r.bottom+10);popup.style.left=left+'px';popup.style.top=Math.max(12,top)+'px';}
 function show(el){const message=el.dataset.tooltip||el.getAttribute('title')||el.getAttribute('aria-label');if(!message)return;anchor=el;popup.textContent=message;popup.hidden=false;position();}
 function hide(){popup.hidden=true;anchor=null;if(document.activeElement?.classList?.contains('hint'))document.activeElement.blur();}
 document.addEventListener('pointerover',e=>{const el=e.target.closest?.('.hint');if(el)show(el);});
 document.addEventListener('pointerout',e=>{if(anchor&&(e.target===anchor||anchor.contains(e.target))&&!anchor.contains(e.relatedTarget))hide();});
 document.addEventListener('focusin',e=>{const el=e.target.closest?.('.hint');if(el)show(el);});
 document.addEventListener('focusout',e=>{if(anchor&&(e.target===anchor||anchor.contains(e.target)))hide();});
 document.addEventListener('scroll',()=>{if(anchor)hide();},true);
 document.addEventListener('touchmove',()=>{if(anchor)hide();},{passive:true});
 document.addEventListener('pointerdown',e=>{if(anchor&&!e.target.closest?.('.hint'))hide();});
 document.addEventListener('click',e=>{const el=e.target.closest?.('.hint');if(!el)return;if(anchor===el&&!popup.hidden)hide();else show(el);});
 window.addEventListener('resize',()=>{if(anchor)position();});
 document.addEventListener('og:language',()=>{if(anchor)show(anchor);});

})();

/* v124: portal level menus to document.body so table overflow cannot clip them. */

/* v133: Auto-Genesis mode uses a styled popup rather than OS-painted native options. */


;
// v135: user-controlled reset (two clicks within the confirmation window).
(function(){
 const button=$('resetData'),label=$('resetDataText');let timer=null,armed=false;
 function disarm(){armed=false;button.classList.remove('armed');label.textContent=t('RESET_DATA');clearTimeout(timer);}
 button.addEventListener('click',()=>{
  if(armed){clearTimeout(timer);for(const key of Object.keys(localStorage))if(key.startsWith('og-'))safeStorage.removeItem(key);location.reload();return;}
  armed=true;button.classList.add('armed');label.textContent=t('CONFIRM_RESET');
  // One-second right-to-left countdown, then confirmation expires.
  timer=setTimeout(disarm,1000);
 });
})();
