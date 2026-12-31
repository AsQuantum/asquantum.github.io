/* Shared achievement catalogue: display and local inspection only. */
(function(){
'use strict';
const D=OGAchievementData, colors=['#b8c4da','#72dcb0','#e3c674','#e38e72','#c7a0e9'];
const views=new Map(), roman=['I','II','III','IV','V'];
let state={filter:'all',tier:0,page:0,q:'',selected:D.items[0].id};
const el=(p,tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;p.append(e);return e};
const btn=(p,txt,fn,active=false)=>{const b=el(p,'button','ach-button',txt);b.type='button';b.setAttribute('aria-pressed',String(active));b.onclick=fn;return b};
const title=a=>D.localizedNames[lang][a.id]||t('ACH_UNKNOWN');
const conditionText=a=>D.localizedConditions[lang][a.id]||t('ACH_UNKNOWN');
let emblemId=0;
function badge(parent,a){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 48 48');svg.setAttribute('aria-hidden','true');svg.classList.add('ach-emblem');svg.dataset.icon=a.icon||'unverified';svg.dataset.iconReview=String(!!a.iconReview);parent.append(svg);
 const add=(tag,attrs,host=svg)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);host.append(n);return n};
 const kind=a.icon,complex=a.iconStyle==='gradient';svg.dataset.iconStyle=a.iconStyle||'tier';if(a.iconStyle==='mono')svg.style.color='#c078e5';
 const rim=complex?'#cbbbe4':'currentColor';
 add('circle',{cx:24,cy:24,r:21,fill:'none',stroke:rim,'stroke-width':1.2});
 const tickCount=a.tier===5?32:8;
 for(let i=0;i<tickCount;i++){const t=i*Math.PI*2/tickCount;add('line',{x1:24+Math.cos(t)*18.7,y1:24+Math.sin(t)*18.7,x2:24+Math.cos(t)*21,y2:24+Math.sin(t)*21,stroke:rim,'stroke-width':.8,opacity:.8})}
 if(!kind){svg.classList.add('ach-emblem-unverified');return svg}
 let stroke='currentColor';
 if(complex){
  const id='ach-icon-gradient-'+(++emblemId),defs=add('defs',{}),g=add('linearGradient',{id,x1:'10%',y1:'5%',x2:'90%',y2:'95%'},defs);
  add('stop',{offset:'0%','stop-color':'#efd18b'},g);add('stop',{offset:'100%','stop-color':'#de87c7'},g);stroke='url(#'+id+')';
 }
 const attrs={fill:'none',stroke,'stroke-width':1.55,'stroke-linejoin':'round'};
 const ring=(rx,ry,angle)=>add('ellipse',{cx:24,cy:24,rx,ry,transform:'rotate('+angle+' 24 24)',...attrs});
 const polygon=(n,r,rotation=-90,inner=null)=>{
  const count=inner===null?n:n*2,pts=Array.from({length:count},(_,i)=>{const t=(rotation+i*360/count)*Math.PI/180,rr=inner!==null&&i%2?inner:r;return (24+Math.cos(t)*rr).toFixed(2)+','+(24+Math.sin(t)*rr).toFixed(2)}).join(' ');
  add('polygon',{points:pts,...attrs});
 };
 if(kind.startsWith('eye')){ring(14,7,Number(kind.slice(3))||0)}
 else if(kind==='orbit'||kind==='orbits2'){ring(13,7,-35);ring(13,7,35)}
 else if(kind==='orbits2h'){ring(14,7,-12);ring(11,5,12)}
 else if(kind==='orbits2v'){ring(14,7,65);ring(11,5,110)}
 else if(kind==='orbits3'){for(const angle of [-38,0,38])ring(13,6,angle)}
 else if(kind==='orbits3v'){for(const angle of [50,90,130])ring(13,6,angle)}

 else if(kind==='orbitsCross'){ring(14,8,0);ring(8,11,0)}
 else if(kind==='bubble'){add('circle',{cx:24,cy:24,r:9,...attrs});add('circle',{cx:21,cy:20,r:1.6,fill:stroke})}
 else if(kind==='arcs7'){for(let i=0;i<7;i++){let r=6+i*1.3;add('path',{d:'M '+(24-r)+' 24 A '+r+' '+r+' 0 1 0 24 '+(24-r),...attrs,'stroke-width':1.05})}}
 else if(kind==='burstCircle'){add('circle',{cx:24,cy:24,r:14,...attrs});for(let i=0;i<8;i++){let t=i*Math.PI/4;add('line',{x1:24+4*Math.cos(t),y1:24+4*Math.sin(t),x2:24+11*Math.cos(t),y2:24+11*Math.sin(t),stroke,'stroke-width':1.2})}}
 else if(kind==='collision'){add('circle',{cx:19,cy:27,r:9,...attrs});add('circle',{cx:29,cy:20,r:9,...attrs})}
 else if(kind==='brokenBubble'){add('path',{d:'M 17 13 A 13 13 0 0 1 35 20 L 32 24 M 29 36 A 13 13 0 0 1 12 25 L 15 20',...attrs})}
 else if(kind==='valley'||kind==='deepValley'){add('path',{d:kind==='valley'?'M 10 18 Q 14 13 17 20 T 22 31 Q 24 38 28 28 T 38 17':'M 10 15 C 24 10 15 36 24 36 S 27 12 38 15',...attrs});if(kind==='deepValley')for(let i=0;i<4;i++)add('line',{x1:13,y1:20+i*3,x2:17,y2:20+i*3,stroke,'stroke-width':1})}
 else if(kind==='network6'||kind==='web'||kind==='branches'){
  const pts=kind==='network6'?Array.from({length:6},(_,i)=>[24+13*Math.cos(i*Math.PI/3),24+13*Math.sin(i*Math.PI/3)]):[[12,30],[17,15],[25,10],[32,18],[36,31],[24,37],[23,24]];
  const edges=kind==='network6'?pts.flatMap((_,i)=>pts.slice(i+1).map((_,j)=>[i,i+1+j])):kind==='branches'?[[0,6],[1,6],[2,6],[3,6],[4,6],[5,6]]:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,6],[1,6],[3,6],[4,6],[5,6]];
  for(const [i,j] of edges)add('line',{x1:pts[i][0],y1:pts[i][1],x2:pts[j][0],y2:pts[j][1],stroke,'stroke-width':.9});
  for(const [cx,cy] of pts)add('circle',{cx,cy,r:1.6,fill:stroke})
 }
 else if(kind==='filament'){add('path',{d:'M 11 33 Q 25 32 34 15 M 34 15 L 24 10 M 34 15 L 36 30',...attrs});for(const [cx,cy] of [[11,33],[34,15],[24,10],[36,30]])add('circle',{cx,cy,r:1.7,fill:stroke})}
 else if(kind==='void'){polygon(5,14,-108);add('circle',{cx:24,cy:24,r:6,...attrs,'stroke-dasharray':'1 2'})}
 else if(kind==='ruler'){add('path',{d:'M 9 26 L 39 26 M 13 21 L 13 26 M 20 18 L 20 26 M 28 21 L 28 26 M 35 18 L 35 26',...attrs,transform:'rotate(15 24 24)'})}
 else if(kind==='attractor'){add('circle',{cx:24,cy:24,r:5,...attrs});for(const t of [0,120,240])add('path',{d:'M 34 20 L 29 24 L 34 28 M 39 20 L 34 24 L 39 28',...attrs,transform:'rotate('+t+' 24 24)'})}
 else if(kind==='cells'){for(const [cx,cy] of [[18,16],[27,16],[14,24],[23,24],[32,24],[18,32],[27,32]]){const pts=Array.from({length:6},(_,i)=>{const t=i*Math.PI/3-Math.PI/2;return (cx+5.5*Math.cos(t))+','+(cy+5.5*Math.sin(t))}).join(' ');add('polygon',{points:pts,...attrs,'stroke-width':1.05})}}
 else if(kind==='hex'){polygon(6,13)}
 else if(kind.startsWith('star')){const n=Number(kind.match(/\d+/)?.[0])||5;polygon(n,14,-90,n===4?5.5:7);if(kind.endsWith('ring'))add('circle',{cx:24,cy:24,r:5,...attrs});if(kind.endsWith('rim'))add('circle',{cx:24,cy:24,r:16.5,...attrs,'stroke-width':.9,opacity:.7})}
 else if(kind.startsWith('nested')||kind.startsWith('poly')){
  const n=Number(kind.match(/\d+/)?.[0]);polygon(n,14,n===4?-45:-90);
  if(kind.startsWith('nested'))polygon(n,6.5,n===4?-45:-90);
 }
 if(/^(eye|orbit|star|nested|poly|hex)/.test(kind))add('circle',{cx:24,cy:24,r:1.8,fill:complex?'#de87c7':'currentColor'});
 return svg;
}
function rewardText(a){
 const r=a.reward;if(!r)return t('ACH_UNKNOWN');
 if(r.kind==='allOrbit')return t('ACH_ALL_ORBIT')+' ×'+r.value+(r.gate==='afterGenesis'?' · '+t('ACH_AFTER_GENESIS'):'');
 if(['alignment','click','dust','novaCore','revolution'].includes(r.kind))return t({alignment:'ACH_ALIGNMENT',click:'ACH_CLICK',dust:'ACH_DUST',novaCore:'ACH_NOVA_CORE',revolution:'ACH_REVOLUTION'}[r.kind])+' ×'+r.value;
 if(r.kind==='record')return t('ACH_RECORD');
 if(r.kind==='none')return t('ACH_NO_MULTIPLIER');
 const linked=D.titles.find(x=>x.sourceId===a.id);return t('ACH_TITLE')+' · '+(linked?title(linked):r.title||t('ACH_UNKNOWN'));
}
function jumpTo(target){
 const filter=target.kind==='title'?'title':target.kind==='memento'?'memento':'all';
 const collection=filter==='title'?D.titles:filter==='memento'?D.mementos:D.items;
 const index=collection.findIndex(x=>x.id===target.id);
 change({filter,tier:0,page:index<0?0:Math.floor(index/36),q:'',selected:target.id});
}
function change(patch){const previous=state.selected;Object.assign(state,patch);for(const host of views.keys()){if(host.isConnected)render(host);else views.delete(host)}if(previous!==state.selected)globalThis.OGFormulaModules?.notify('A')}
function render(host){
 // Keep the search input attached across list/detail updates, including IME composition.
 if(host.querySelector('.ach-search')?.achComposing)return;
 host.classList.add('ach-catalog');
 let summary=host.querySelector(':scope > .ach-summary'),controls=host.querySelector(':scope > .ach-controls'),results=host.querySelector(':scope > .ach-results');
 if(!summary||!controls||!results)throw new Error('Missing achievement catalogue HTML shell');
 for(const b of controls.querySelectorAll('[data-ach-category]'))if(!b.dataset.catalogBound){b.dataset.catalogBound='true';b.addEventListener('click',()=>change({filter:b.dataset.achCategory,tier:0,page:0,q:'',selected:null}));}
 OGCatalogView.bindSearch(controls.querySelector('.ach-search'),q=>{if(state.q!==q)change({q,page:0,selected:null})});
 summary.replaceChildren();
 const total=btn(summary,'',()=>change({filter:'all',tier:0,page:0,q:'',selected:null}),state.filter==='all'&&!state.tier);total.classList.add('ach-summary-total');total.dataset.achTier='0';
 el(total,'span','ach-summary-label',t('NAV_ACHIEVEMENTS'));el(total,'strong','ach-summary-value',String(D.items.length));
 const tiers=el(summary,'div','ach-summary-tiers');
 D.totals.forEach((n,i)=>{
  const b=btn(tiers,'',()=>change({filter:'all',tier:state.filter==='all'&&state.tier===i+1?0:i+1,page:0,q:'',selected:null}),state.filter==='all'&&state.tier===i+1);
  b.classList.add('ach-summary-tier');b.dataset.achTier=String(i+1);b.style.setProperty('--ach-tier',colors[i]);
  el(b,'span','ach-summary-label','TIER '+roman[i]);el(b,'strong','ach-summary-value',String(n));
 });
 const multiplier=el(summary,'div','ach-summary-multiplier');multiplier.title=t('ACH_MAX_BONUS_HINT');
 el(multiplier,'span','ach-summary-label',t('ACH_ALL_ORBIT'));el(multiplier,'strong','ach-summary-value','×'+D.maxOrbitMultiplier.toFixed(2));
 for(const b of controls.querySelectorAll('[data-ach-category]')){b.textContent=t(b.dataset.achLabel);b.setAttribute('aria-pressed',String(b.dataset.achCategory===state.filter))}
 const input=controls.querySelector('.ach-search');input.placeholder=t('ACH_SEARCH');input.setAttribute('aria-label',t('ACH_SEARCH'));
 if(input.value!==state.q)input.value=state.q;
 results.replaceChildren();
 const collection=state.filter==='memento'?D.mementos:state.filter==='title'?D.titles:D.items;
 const filtered=collection.filter(a=>(state.filter!=='all'||!state.tier||a.tier===state.tier)&&(!state.q||[title(a),a.name,a.id,a.sourceName,conditionText(a),...Object.values(D.localizedNames).map(m=>m[a.id]),D.localizedNames[lang]?.[a.sourceId]].some(x=>x&&x.toLowerCase().includes(state.q.toLowerCase()))));
 const seasonal=state.filter==='title'?D.seasonalTitles.filter(a=>!state.q||[title(a),a.name,...Object.values(D.localizedNames).map(m=>m[a.id])].some(n=>n&&n.toLowerCase().includes(state.q.toLowerCase()))):[];
 const count=Math.max(1,Math.ceil(filtered.length/36));state.page=Math.min(state.page,count-1);
 const pager=controls.querySelector('.ach-pager');pager.replaceChildren();
 const prev=btn(pager,'‹',()=>change({page:Math.max(0,state.page-1)}));prev.disabled=state.page===0;
 el(pager,'span','',String(state.page+1)+' / '+count+' · '+filtered.length);
 const next=btn(pager,'›',()=>change({page:Math.min(count-1,state.page+1)}));next.disabled=state.page>=count-1;
 const grid=el(results,'div','ach-grid');
 const visible=filtered.slice(state.page*36,state.page*36+36);
 const shownSeasonal=state.filter==='title'&&state.page===count-1?seasonal:[];
 const shown=[...visible,...shownSeasonal];
 if(shown.length&&!shown.some(x=>x.id===state.selected))state.selected=shown[0].id;
 if(!shown.length){state.selected=null;el(grid,'p','',t('ACH_NO_MATCH'));}
 const card=(container,a)=>{
  const b=OGCatalogView.card(document.getElementById('ogCatalogCardTemplate'),container,{selected:a.id===state.selected,onSelect:()=>change({selected:a.id})});b.dataset.achievementId=a.id;b.title=title(a);b.style.setProperty('--ach-tier',colors[a.tier-1]);
  if(a.ex)b.classList.add('ach-ex-card');
  if(a.kind==='title'){b.classList.add('ach-title-card');b.dataset.titleStyle=a.titleStyle;const glyph=el(b,'span','ach-title-glyph',a.titleGlyph==='clock'?'':'★');if(a.titleGlyph==='clock')glyph.classList.add('ach-title-clock')}else badge(b,a);
  const copy=b.querySelector('.ach-card-copy');b.append(copy);
  if(a.ex)el(b,'span','ach-ex-mark','EX');
  else if(a.kind!=='title')el(copy,'span','ach-card-meta','TIER '+roman[a.tier-1]);
  el(copy,'strong','ach-name',title(a));
 };
 for(const a of visible)card(grid,a);
 if(shownSeasonal.length){
  const group=el(results,'div','ach-season-group');el(group,'div','ach-season-label','🎃 '+t('ACH_SEASON'));
  const seasonalGrid=el(group,'div','ach-grid ach-season-grid');for(const a of shownSeasonal)card(seasonalGrid,a);
 }
 if(state.filter==='memento'){
  const intro=el(results,'div','ach-memento-intro');el(intro,'strong','',t('ACH_MEMENTO_GROUP')+' · '+D.mementos.length);el(intro,'small','',t('ACH_MEMENTO_NOTE'));
 }
 const a=shown.find(x=>x.id===state.selected)||shown[0];if(!a)return;
 const d=el(results,'div','ach-detail');d.style.setProperty('--ach-tier',colors[a.tier-1]);
 const content=el(d,'div','ach-detail-content');
 const head=el(content,'div','ach-detail-heading');if(a.kind==='title'){const glyph=el(head,'span','ach-title-glyph ach-season-detail-glyph',a.titleGlyph==='clock'?'':'★');glyph.dataset.titleStyle=a.titleStyle;if(a.titleGlyph==='clock')glyph.classList.add('ach-title-clock','ach-title-detail-clock')}else badge(head,a);
 const copy=el(head,'div','ach-card-copy');el(copy,'small','ach-card-meta',(a.kind==='title'?'TITLE':'TIER '+roman[a.tier-1])+(a.ex?' · EX':'')+(a.kind==='memento'?' · MEMENTO':a.seasonal?' · SEASON':a.kind==='title'?'':''));el(copy,'h3','',title(a));
 const condition=el(copy,'div','ach-detail-condition');condition.dataset.field='ACH_CONDITION';
 el(condition,'span','ach-detail-label',t(a.seasonal?'ACH_SEASON':a.kind==='title'?'ACH_SOURCE_ACHIEVEMENT':'ACH_CONDITION'));if(a.kind==='title'&&!a.seasonal){const original=[...D.items,...D.mementos].find(x=>x.id===a.sourceId);el(condition,'strong','ach-source-name',original?title(original):a.sourceName);}el(condition,'div','ach-condition-text',a.seasonal?t('ACH_SEASON_NOTE'):conditionText(a));
 const fields=el(content,'div','ach-detail-fields');
 if(a.kind==='title'){
  const row=el(fields,'div','ach-detail-row');row.dataset.field='ACH_TITLE';el(row,'span','ach-detail-label',t('ACH_TITLE'));el(row,'strong','ach-title-reward',title(a));
 }else{
  const reward=el(fields,'div','ach-detail-row');reward.dataset.field='ACH_REWARD';el(reward,'span','ach-detail-label',t('ACH_REWARD'));el(reward,'strong',a.reward?'ach-done':'',rewardText(a));
  if(a.reward?.title&&a.reward.kind!=='title'){
   const row=el(fields,'div','ach-detail-row');row.dataset.field='ACH_TITLE';el(row,'span','ach-detail-label',t('ACH_TITLE'));el(row,'strong','ach-title-reward',title(D.titles.find(x=>x.sourceId===a.id)||{name:a.reward.title}));
  }
 }

 const linked=a.kind==='title'?[...D.items,...D.mementos].find(x=>x.id===a.sourceId):D.titles.find(x=>x.sourceId===a.id);
 if(linked){const link=btn(fields,t(a.kind==='title'?'ACH_GO_ACHIEVEMENT':'ACH_GO_TITLE')+' →',()=>jumpTo(linked));link.classList.add('ach-detail-link');link.dataset.achLink=linked.id;}
}
function mount(host){if(!host)return;for(const old of views.keys())if(!old.isConnected)views.delete(old);views.set(host,true);render(host)}
globalThis.OGAchievementView={mount,selectedId:()=>state.selected,locate:id=>{const a=[...D.items,...D.mementos,...D.titles,...(D.seasonalTitles||[])].find(x=>x.id===id);if(!a)return false;document.querySelector('[data-view-target=achievements]')?.click();jumpTo(a);requestAnimationFrame(()=>{const b=document.querySelector('#achievementCatalog [data-achievement-id="'+id+'"]');b?.scrollIntoView({block:'center'});if(b)globalThis.ogFlashFormulaTarget?.(b)});return true},refresh:()=>{for(const host of views.keys())if(host.isConnected)render(host)}};
document.addEventListener('og:language',()=>OGAchievementView.refresh());
mount(document.getElementById('achievementCatalog'));
})();
