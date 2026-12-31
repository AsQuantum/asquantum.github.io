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
