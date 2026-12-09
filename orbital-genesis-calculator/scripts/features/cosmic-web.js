/* XI reference view. No purchases or simulation state mutation. */
(function(){
'use strict';
const host=document.getElementById('cosmicWeb'),D=OGCosmicWebData,ns='http://www.w3.org/2000/svg',N=new Map(D.nodes.map(n=>[n.id,n]));
let page='map',selected=null;
const el=(tag,cls,parent,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;parent?.append(e);return e};
const label=(p,key,tag='span',cls='')=>{const e=el(tag,cls,p,t(key));e.dataset.i=key;return e};
const btn=(p,key,fn,cls='')=>{const e=label(p,key,'button',cls);e.type='button';e.onclick=fn;return e};
const res=(p,kind,key,v)=>{const e=el('strong','og-resource-value',p,v);e.dataset.resource=kind;e.title=t(key);e.setAttribute('aria-label',t(key)+' '+v);return e};
const named=(p,key,v)=>{const row=el('div','cw-data-row',p);label(row,key);el('strong','',row,v);return row};
const panel=(p)=>el('section','late-detail cw-panel',p);
const tabs=el('div','late-tabs cw-tabs',host);tabs.setAttribute('role','tablist');
const mapBtn=btn(tabs,'CW_MAP',()=>change('map')),flowBtn=btn(tabs,'CW_FLOW',()=>change('flow'));mapBtn.setAttribute('role','tab');flowBtn.setAttribute('role','tab');
const counter=el('span','cw-counter',tabs);label(host,'CW_REFERENCE','span','cw-reference');
const map=el('div','cw-layout',host),flow=el('div','cw-layout',host),plot=panel(map),detail=panel(map);detail.classList.add('cw-map-detail');
const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 780 760');svg.setAttribute('role','group');svg.classList.add('cw-map');plot.append(svg);
function se(tag,attrs,p=svg){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);p.append(e);return e}
const mapMarks=[];
const circle=se('circle',{cx:360,cy:375,r:348,class:'cw-boundary'});circle.addEventListener('click',()=>choose(null));
const rangeLayer=se('g',{class:'cw-range-layer'});const surveyRanges=new Map();for(const n of D.surveys){const r=n.range;if(!r)continue;const e=se('ellipse',{cx:r.cx,cy:r.cy,rx:r.rx,ry:r.ry,transform:'rotate('+r.angle+' '+r.cx+' '+r.cy+')',class:'cw-survey-range','data-survey-range':n.id},rangeLayer);surveyRanges.set(n.id,e)}
const defs=se('defs',{}),clip=se('clipPath',{id:'cw-map-clip'},defs);se('circle',{cx:360,cy:375,r:348},clip);rangeLayer.setAttribute('clip-path','url(#cw-map-clip)');const lines=se('g',{class:'cw-lines'}),marks=se('g',{class:'cw-marks'});const annotationMarks=[];for(const a of D.mapAnnotations||[]){const e=se('text',{x:a.x,y:a.y,class:'cw-map-annotation'},marks);annotationMarks.push([e,a.id])}
function name(kind,id){return t('CW_'+kind+'_'+id)}
function mark(type,n){if(n.x==null)return;const g=se('g',{transform:'translate('+n.x+' '+n.y+')',class:'cw-mark cw-'+type,tabindex:'0',role:'button','data-cw-id':n.id},marks);
 const side=n.labelSide;const title=se('title',{},g),txt=se('text',{x:type==='NODE'?(side==='left'?-11:side==='right'?11:0):0,y:type==='NODE'?(side==='top'?-11:4):24,'text-anchor':type==='NODE'?(side==='left'?'end':side==='right'?'start':'middle'):'middle'},g);
 if(type==='NODE'){if(n.laniakea)se('circle',{r:11,class:'cw-member-ring'},g);se('circle',{r:n.id==='attractor'?9:6,class:'cw-knot-dot'},g)}
 else{const radius=type==='VOID'?17:14;se('circle',{r:radius,class:'cw-marker-ring'},g);se('circle',{r:radius+4,class:'cw-selection-ring'},g);se('path',{d:'M-5 0 -1 4 6 -5',fill:'none',class:'cw-check'},g)}
 g.append(txt);g.onclick=e=>{e.stopPropagation();choose({type,id:n.id})};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose({type,id:n.id})}};
 mapMarks.push({g,title,txt,type,id:n.id});
}
const linkMarks=[];
for(const edge of D.edges){const [a,b]=edge.ends.map(id=>N.get(id));if(!a||!b||a.x==null||b.x==null)continue;
 const group=se('g',{class:'cw-edge-group'},lines);const path='M '+a.x+' '+a.y+(edge.control?' Q '+edge.control.join(' ')+' ':' L ')+b.x+' '+b.y;const line=se('path',{d:path,fill:'none',class:'cw-edge'+(edge.watershed?' cw-watershed':'')+(edge.ruler?' cw-ruler':''),'data-cw-edge':edge.id,tabindex:'0',role:'button'},group);const hit=se('path',{d:path,fill:'none',class:'cw-edge-hit'},group);if(edge.ruler){const length=line.getTotalLength(),m=line.getPointAtLength(length/2),n=line.getPointAtLength(Math.min(length,length/2+1)),dx=n.x-m.x,dy=n.y-m.y,norm=Math.hypot(dx,dy)||1;se('line',{x1:m.x-dy/norm*5,y1:m.y+dx/norm*5,x2:m.x+dy/norm*5,y2:m.y-dx/norm*5,class:'cw-ruler-tick'},group)}const title=se('title',{},group);const pick=()=>choose({type:'EDGE',id:edge.id});group.onclick=e=>{e.stopPropagation();pick()};line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}};linkMarks.push({line,title,edge,group})}
D.nodes.forEach(n=>mark('NODE',n));D.voids.forEach(n=>mark('VOID',n));D.surveys.forEach(n=>mark('SURVEY',n));
svg.onclick=()=>choose(null);
const home=btn(plot,'CW_HOME',()=>choose({type:'NODE',id:'local'}),'cw-home');
const left=el('div','cw-stack',flow),right=el('div','cw-stack',flow);
const completion=panel(left);label(completion,'CW_G_laniakea','h3');label(completion,'CW_COMPLETE','p');
const output=panel(left);const row=el('div','cw-data-row',output);label(row,'CW_RATE');res(row,'vacuum','FV_ENERGY','+1.59e7');named(output,'CW_SPEED','+49%');
const auto=panel(left);for(const [k,d] of [['CW_AUTO_THREADS','CW_AUTO_THREADS_DESC'],['CW_AUTO_SURVEY','CW_AUTO_SURVEY_DESC']]){const r=el('div','cw-auto',auto);const toggle=el('input','',r);toggle.type='checkbox';toggle.checked=true;toggle.disabled=true;toggle.setAttribute('aria-labelledby',k);const name=label(r,k,'strong');name.id=k;const desc=el('p','',auto);label(desc,d);if(k==='CW_AUTO_SURVEY'){desc.append(' ');res(desc,'heat','FV_HEAT',D.observed.surveyReserveHeat)}}
const vd=panel(right);label(vd,'CW_VOIDS','h3');for(const v of D.voids){const b=el('button','cw-void-row',vd);b.type='button';b.onclick=()=>{change('map');choose({type:'VOID',id:v.id})};label(b,'CW_VOID_'+v.id);el('small','cw-void-count',b,v.required+' / '+v.required);el('i','cw-progress',b)}
const guide=panel(right);label(guide,'CW_G_surveys','h3');label(guide,'CW_SURVEY_DONE','p');
const edgeName=edge=>edge.ends.map(id=>name('NODE',id)).join(' ↔ ');
function edgeButton(p,edge,other,inferred=false){const b=el('button','cw-link cw-thread-choice',p);b.type='button';b.dataset.cwThread=edge.id;b.textContent=other?name('NODE',other):edgeName(edge);if(inferred){b.classList.add('cw-thread-inferred');b.title=t('CW_VOID_INFERRED')}b.onclick=()=>choose({type:'EDGE',id:edge.id});return b}
function choose(next){selected=next;renderDetail()}
function renderDetail(){
 detail.replaceChildren();for(const [e,id] of annotationMarks)e.textContent=t('CW_MAP_'+id);for(const [id,e] of surveyRanges)e.classList.toggle('selected',selected?.type==='SURVEY'&&selected.id===id);
 const selectedVoid=selected?.type==='VOID'?D.voids.find(v=>v.id===selected.id):null;const inferredIds=new Set(selectedVoid?.inferredEdges||[]);
 const activeEdges=D.edges.filter(e=>selected?.type==='NODE'?e.ends.includes(selected.id):selected?.type==='EDGE'?e.id===selected.id:selected?.type==='VOID'?(e.voids?.includes(selected.id)||inferredIds.has(e.id)):false);
 const linked=new Set(activeEdges.flatMap(e=>e.ends)),activeIds=new Set(activeEdges.map(e=>e.id));
 home.setAttribute('aria-pressed',String(selected?.type==='NODE'&&selected.id==='local'));home.classList.toggle('related',linked.has('local'));
 for(const m of mapMarks){const n=name(m.type,m.id),picked=selected?.type===m.type&&selected.id===m.id;m.title.textContent=n;m.txt.textContent=m.type==='NODE'||((m.type==='VOID'||m.type==='SURVEY')&&picked)?n:'';m.g.setAttribute('aria-label',n);m.g.setAttribute('aria-pressed',String(picked));m.g.classList.toggle('selected',picked);m.g.classList.toggle('related',m.type==='NODE'&&linked.has(m.id));m.g.classList.toggle('dimmed',activeEdges.length>0&&m.type==='NODE'&&!linked.has(m.id))}
 for(const m of linkMarks){const n=edgeName(m.edge),picked=selected?.type==='EDGE'&&selected.id===m.edge.id;m.title.textContent=n;m.line.setAttribute('aria-label',n);m.line.setAttribute('aria-pressed',String(picked));m.line.classList.toggle('selected',picked);m.line.classList.toggle('related',activeIds.has(m.edge.id));m.line.classList.toggle('inferred',inferredIds.has(m.edge.id));m.line.classList.toggle('dimmed',activeEdges.length>0&&!activeIds.has(m.edge.id))}
 if(!selected){label(detail,'CW_SELECT','p');label(detail,'CW_LEGEND_HINT','p');const legend=el('div','cw-legend',detail);for(const [kind,key] of [['raised','CW_LEGEND_RAISED'],['available','CW_LEGEND_AVAILABLE'],['unraised','CW_LEGEND_UNRAISED'],['ruler','CW_RULERS'],['watershed','CW_G_watershed'],['member','CW_MEMBER'],['void','CW_G_voids'],['auto','CW_LEGEND_AUTO']]){const row=el('div','cw-legend-row',legend);el('i','cw-legend-icon cw-legend-'+kind,row);label(row,key)}return}
 const {type,id}=selected;
 if(type==='EDGE'){const edge=D.edges.find(e=>e.id===id);el('h3','',detail,edgeName(edge));if(edge.laniakeaFlow)label(detail,'CW_THREAD_LANIAKEA','p');if(edge.watershed)label(detail,'CW_THREAD_WATERSHED','p');if(edge.ruler)label(detail,'CW_THREAD_RULER','p');if(edge.attractorFlow)label(detail,'CW_ATTRACTOR_FLOW','p');if(edge.lengthMly!=null)named(detail,'CW_LENGTH',edge.lengthMly);label(detail,'CW_THREAD_RAISED','p');if(edge.strandLimit!=null){named(detail,'CW_STRANDS',edge.observedStrands+' / '+edge.strandLimit);const costs=el('div','cw-data-row',detail);label(costs,'CW_NEXT_STRAND');res(costs,'vacuum','FV_ENERGY',Number(edge.nextVacuum).toExponential(2).replace('+',''));res(costs,'heat','FV_HEAT',Number(edge.nextHeat).toExponential(2).replace('+',''))}for(const v of [...new Set([...(edge.voids||[]),...D.voids.filter(v=>v.inferredEdges?.includes(edge.id)).map(v=>v.id)])]){const obj=D.voids.find(x=>x.id===v);const b=el('button','cw-void-row',detail);b.type='button';b.onclick=()=>choose({type:'VOID',id:v});label(b,'CW_VOID_'+v);if(!edge.voids?.includes(v)){b.classList.add('cw-thread-inferred');b.title=t('CW_VOID_INFERRED')}if(obj.required!=null)el('small','cw-void-count',b,obj.required+' / '+obj.required)}const group=el('div','cw-link-grid',detail);for(const n of edge.ends)btn(group,'CW_NODE_'+n,()=>choose({type:'NODE',id:n}),'cw-link');return}
 label(detail,type==='NODE'&&id==='local'?'CW_HOME':'CW_'+type+'_'+id,'h3');
 if(type==='NODE'){const n=N.get(id);label(detail,'CW_KIND_'+n.kind,'p');if(n.distanceMly!=null&&id!=='local')named(detail,'CW_DISTANCE',n.distanceMly);if(n.laniakea)label(detail,'CW_MEMBER','p');label(detail,'CW_CONNECTED','p');
 if(id==='attractor'){named(detail,'CW_MASS',D.observed.massPercent+'%');named(detail,'CW_STRANDS',D.observed.strands+' / '+D.observed.strandLimit)}
 label(detail,'CW_LINKS','h4');const links=el('div','cw-link-grid',detail);for(const edge of D.edges.filter(e=>e.ends.includes(id))){const other=edge.ends.find(x=>x!==id);edgeButton(links,edge,other)}
 if(id!=='local'){const cost=el('div','cw-data-row',detail);label(cost,'CW_ASH');res(cost,'ash','FV_ASH',D.observed.ashCost);named(detail,'CW_ASH_GAIN','+'+D.observed.ashGatherPercent+'%')}
 }else if(type==='VOID'){const v=D.voids.find(x=>x.id===id);label(detail,'CW_CLOSED','p');if(v.required!=null)named(detail,'CW_REQUIRED',v.required+' / '+v.required);if(v.baseVacuumPerHour!=null){const r=el('div','cw-data-row',detail);label(r,'CW_BASE_RATE');res(r,'vacuum','FV_ENERGY','+1.75e5')}label(detail,'CW_VOID_THREADS','h4');const group=el('div','cw-link-grid cw-void-thread-grid',detail);for(const e of activeEdges)edgeButton(group,e,null,inferredIds.has(e.id));for(let i=activeEdges.length;i<v.required;i++)label(group,'CW_VOID_UNKNOWN_THREAD','div','cw-thread-unknown');if(inferredIds.size)label(detail,'CW_VOID_INFERRED','p');else if(activeEdges.length<v.required)label(detail,'CW_VOID_PARTIAL','p')}
 else{label(detail,'CW_SURVEY_DONE','p');const b=btn(detail,'CW_SURVEY',()=>{});b.disabled=true}
}
function change(next){page=next;map.hidden=page!=='map';flow.hidden=page!=='flow';mapBtn.setAttribute('aria-selected',String(page==='map'));flowBtn.setAttribute('aria-selected',String(page==='flow'))}
function paint(){counter.textContent=t('CW_THREADS')+' 55 / 55 · '+t('CW_RULERS')+' 8 / 8 · '+t('CW_VOIDS')+' 7 / 7';renderDetail()}
document.addEventListener('og:language',paint);change('map');paint();
})();
