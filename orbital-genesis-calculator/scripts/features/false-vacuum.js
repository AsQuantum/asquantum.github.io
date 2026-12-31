/* X: read-only game reference. No production or random outcomes. */
(function(){
'use strict';
const host=document.getElementById('falseVacuum');
const types=['#46e0e8','#ffd060','#ffa064','#7c84ff','#c6e6ff','#f2ecff'].map(color=>({color}));
function el(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e}
function label(parent,k,tag='span',cls=''){const e=el(tag,cls,parent,t(k));e.dataset.i=k;return e}
function resource(p,kind,key,v){const e=el('b','og-resource-value',p,v.toLocaleString('en-US'));e.dataset.resource=kind;e.dataset.resourceLabel=key;e.title=t(key);e.setAttribute('aria-label',t(key)+' '+e.textContent);return e}
function panel(p,key){const c=el('section','fv-panel',p);label(c,key,'h3');return c}
function note(p,key){return label(p,key,'p','late-note')}
// OGVacuumBoard._XTab0..3: bubbles, research, landscape, shop.
const consolePanel=OGReferencePanel.card(host,'01','FV_CONSOLE','fv-console-panel'),tabBar=OGReferencePanel.tabs(consolePanel),tabContent=el('div','late-tab-content',consolePanel),tabs=new Map();
const tabSpecs=[['bubbles','FV_TAB_BUBBLES'],['research','FV_RESEARCH_PANEL'],['landscape','FV_TERRAIN'],['shop','SOURCE_VACUUM_SHOP']];
function selectTab(id){if(!tabs.has(id))id='bubbles';for(const [key,{button,pane}] of tabs){const selected=key===id;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;pane.hidden=!selected;}safeStorage.setItem('og-fv-tab',id);OGPageRoute.changed('false-vacuum');}
for(const [i,[id,key]] of tabSpecs.entries()){
 const button=label(tabBar,key,'button');button.type='button';button.id='fv-tab-'+id;button.setAttribute('role','tab');button.dataset.fvTab=id;
 const pane=el('div','late-tab-pane',tabContent);pane.id='fv-pane-'+id;pane.dataset.fvPane=id;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',button.id);button.setAttribute('aria-controls',pane.id);
 button.addEventListener('click',()=>selectTab(id));button.addEventListener('keydown',event=>{const k=event.key,j=k==='ArrowLeft'?(i+3)%4:k==='ArrowRight'?(i+1)%4:k==='Home'?0:k==='End'?3:null;if(j!==null){event.preventDefault();const next=tabSpecs[j][0];selectTab(next);tabs.get(next).button.focus();}});
 tabs.set(id,{button,pane});
}
OGPageRoute.register('false-vacuum','',{primary:true,read:()=>[[...tabs].find(([,x])=>!x.pane.hidden)?.[0]||'bubbles'],apply:parts=>{if(parts.length!==1||!tabs.has(parts[0]))return false;selectTab(parts[0]);return true}});
selectTab(safeStorage.getItem('og-fv-tab')||'bubbles');
const bubbles=panel(tabs.get('bubbles').pane,'FV_TYPES'),research=panel(tabs.get('research').pane,'FV_RESEARCH_PANEL'),terrain=panel(tabs.get('landscape').pane,'FV_TERRAIN');
const left=el('section','fv-type-section',bubbles);const bubbleGrid=el('div','fv-bubble-grid',bubbles),right=el('section','fv-mechanic-card fv-right',bubbleGrid);
const slots=el('div','fv-slot-display',left);for(let i=0;i<OGFalseVacuumData.base.slots;i++)el('i','fv-slot',slots);note(left,'FV_SLOT_NOTE');
const typesGrid=el('div','fv-type-grid',left),cards=[];
const info=el('div','late-detail fv-type-detail',left),name=el('strong','',info),effect=el('p','',info);
let chosen=0;
function pick(i){chosen=i;cards.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));name.textContent=t('FV_'+i);effect.textContent=t('FV_EFFECT_'+i);info.style.setProperty('--fv-color',types[i].color)}
types.forEach((x,i)=>{const b=el('button','fv-type',typesGrid);b.type='button';b.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',b);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',b,'×'+3**i);cards.push(b);b.onclick=()=>pick(i)});
function selectType(i){pick(i);globalThis.OGFormulaPrefab?.selectCurrent('X','vacuum:'+i)}
cards.forEach((b,i)=>b.onclick=()=>selectType(i));
globalThis.ogInspectVacuum=i=>{document.querySelector('[data-view-target=false-vacuum]').click();selectTab('bubbles');selectType(Number(i));requestAnimationFrame(()=>{const c=cards[Number(i)];c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
pick(0);
const modes=el('div','fv-mode-row',left);label(modes,'FV_GENERATION','div');label(modes,'FV_COLLISION','div');
label(right,'FV_LAYER','h3');const layers=el('div','fv-layers',right);
OGFalseVacuumData.depths.forEach((x,i)=>{const layer=el('div','fv-layer'+(i>=3?' fv-risk':''),layers,x);layer.title=i>=3?t('FV_RISK'):''});note(right,'FV_LAYER_NOTE');
 const rewardRows=el('div','fv-layer-rewards',right);
 for(const k of ['FV_LAYER_II_REWARD','FV_LAYER_III_REWARD','FV_LAYER_IV_REWARD'])note(rewardRows,k);
const collision=el('section','fv-mechanic-card fv-collision-card',bubbleGrid);
label(collision,'FV_COMBOS','h3');
const matrix=el('div','fv-combos',collision);matrix.setAttribute('role','grid');
function dot(parent,i){const d=el('i','fv-dot',parent);d.style.setProperty('--fv-color',types[i].color);d.title=t('FV_'+i);return d}
const comboLabels=[],headerDots=[];
const corner=el('div','fv-combo-heading',matrix);corner.setAttribute('aria-hidden','true');
for(let i=1;i<6;i++)headerDots.push([dot(el('div','fv-combo-heading',matrix),i),i]);
for(let i=0;i<5;i++){
 headerDots.push([dot(el('div','fv-combo-heading',matrix),i),i]);
 for(let j=1;j<6;j++){
  const cell=el('div',j>i?'fv-combo-cell':'fv-combo-blank',matrix,j>i?'◇':'');
  if(j>i){cell.setAttribute('role','gridcell');cell.title=t('FV_'+i)+' × '+t('FV_'+j);cell.setAttribute('aria-label',cell.title);comboLabels.push([cell,i,j])}
  else cell.setAttribute('aria-hidden','true');
 }
}
note(collision,'FV_COMBO_NOTE');
const rewrites=el('section','fv-mechanic-card',bubbles);label(rewrites,'FV_REWRITES','h3');
const rewriteCards=el('div','fv-rewrite-list',rewrites);
note(rewrites,'FV_REWRITE_NOTE');
for(const r of OGFalseVacuumData.rewrites){
 const b=el('button','late-detail fv-rewrite-card',rewriteCards);b.type='button';b.dataset.fvRewrite=r.id;b.setAttribute('aria-pressed','false');
 label(b,r.attribute,'strong','fv-item-name');
 const row=el('div','fv-rewrite-effect',b);el('span','fv-rewrite-factor',row,r.factors.map(v=>'×'+v).join(' / '));
 b.onclick=()=>{for(const c of rewriteCards.children)c.setAttribute('aria-pressed',String(c===b));globalThis.OGFormulaPrefab?.selectCurrent('X','rewrite:'+r.id)};
}
globalThis.ogInspectVacuumRewrite=id=>{
 document.querySelector('[data-view-target=false-vacuum]').click();selectTab('bubbles');
 const b=[...rewriteCards.children].find(c=>c.dataset.fvRewrite===id);
 b?.click();requestAnimationFrame(()=>{b?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(b)});
};
const researchScroll=el('div','fv-research-scroll',research),researchGrid=el('div','fv-research-grid',researchScroll),researchCards=[];
OGFalseVacuumData.researchLayout.forEach((ids,i)=>{
 const col=el('div','fv-research-valley',researchGrid);col.dataset.valley=String(i+1);col.style.setProperty('--fv-color',types[i].color);
 const head=el('div','fv-research-heading',col);el('i','fv-dot',head);const title=el('span','fv-research-heading-title',head);const number=el('span','fv-research-valley-number',title,t('FV_VALLEY_NUMBER',{NUMBER:i+1}));number.dataset.valleyNumber=String(i+1);label(title,'FV_'+i,'strong');
 for(const [j,id] of ids.entries()){
  if(id===null){const blank=el('div','fv-research-blank',col);blank.setAttribute('aria-hidden','true');blank.dataset.researchRow=String(j+1);continue;}
  const r=OGFalseVacuumData.research.find(x=>x.id===id);
  const c=el('button','late-detail fv-research-card',col);c.type='button';c.dataset.fvResearch=r.id;c.dataset.researchRow=String(j+1);c.setAttribute('aria-pressed','false');
  label(c,'FV_R_'+r.id,'strong','fv-item-name');label(c,'FV_R_EFFECT_'+r.id,'span','fv-research-effect');
  const cost=el('div','fv-research-cost',c);resource(cost,'vacuum','FV_ENERGY',r.energy);resource(cost,'heat','FV_HEAT',r.heat);
  researchCards.push(c);c.onclick=()=>{researchCards.forEach(x=>x.setAttribute('aria-pressed',String(x===c)));globalThis.OGFormulaPrefab?.selectCurrent('X','research:'+r.id)};
 }
});
globalThis.ogInspectVacuumResearch=id=>{document.querySelector('[data-view-target=false-vacuum]').click();selectTab('research');const c=researchCards.find(x=>x.dataset.fvResearch===id);c?.click();requestAnimationFrame(()=>{c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
const totals=el('div','fv-research-total',research);label(totals,'FV_RESEARCH_TOTAL','strong');
const sums=OGFalseVacuumData.research.reduce((a,r)=>[a[0]+r.energy,a[1]+r.heat],[0,0]);
resource(totals,'vacuum','FV_ENERGY',sums[0]);resource(totals,'heat','FV_HEAT',sums[1]);
label(terrain,'FV_VALLEYS','h3');note(terrain,'FV_VALLEY_NOTE');
const chart=el('div','fv-terrain-chart',terrain),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 1100 244');svg.setAttribute('role','img');chart.append(svg);
function svgEl(tag,attrs,parent=svg){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e}
// OGVacuumBoard.Potential; the original scene uses 47 segments between x=.02 and .98.
const landscape=OGFalseVacuumData.terrain,xy=x=>[landscape.plotX+landscape.plotWidth*x,16+landscape.plotHeight*(1-OGFalseVacuumData.potential(x))];
const terrainPoints=Array.from({length:landscape.points},(_,i)=>xy(landscape.first+(landscape.last-landscape.first)*i/(landscape.points-1)));
svgEl('polyline',{points:terrainPoints.map(p=>p.map(v=>v.toFixed(4)).join(',')).join(' '),fill:'none',stroke:'#edf2ff','stroke-opacity':.8,'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round','data-fv-landscape':''});
types.forEach((x,i)=>{
 const [cx,cy]=xy(landscape.centers[i]);const g=svgEl('g',{'data-fv-valley-marker':i+1});
 svgEl('circle',{cx,cy,r:14,fill:x.color,'fill-opacity':.9,stroke:'#0c1527','stroke-width':2},g);
 const tx=svgEl('text',{x:cx,y:cy+5,'text-anchor':'middle',fill:'#101827','font-size':14,'font-weight':'700'},g);tx.textContent=i+1;
 const title=svgEl('title',{},g);title.textContent=t('FV_'+i);
});
document.addEventListener('og:language',()=>{svg.setAttribute('aria-label',t('FV_TERRAIN'));for(const g of svg.querySelectorAll('[data-fv-valley-marker]'))g.querySelector('title').textContent=t('FV_'+(Number(g.dataset.fvValleyMarker)-1));});svg.setAttribute('aria-label',t('FV_TERRAIN'));
const valleys=el('div','fv-valleys',terrain);types.forEach((x,i)=>{const c=el('div','late-detail fv-valley',valleys);c.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',c);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',c,'×'+3**i);if(i>0){const req=OGFalseVacuumData.digCosts[i-1],line=el('div','fv-research-cost',c);resource(line,'vacuum','FV_ENERGY',req.energy);resource(line,'heat','FV_HEAT',req.heat);const count=el('div','late-rule-line',c);label(count,'SOURCE_VACUUM_DIG_COUNT');el('b','',count,String(req.count))}});
note(terrain,'FV_TERRAIN_NOTE');
const shop=panel(tabs.get('shop').pane,'SOURCE_VACUUM_SHOP'),shopCards=el('div','fv-rewrite-list',shop),D=OGFalseVacuumData;
const params=el('div','late-detail',shop);shop.insertBefore(params,shopCards);
function field(parent,key,tag='select'){
 const row=el('label','late-rule-line',parent);label(row,key);const input=el(tag,'',row);input.style.maxWidth='55%';input.addEventListener('change',updateShop);return input;
}
function options(input,values,formatter=String){const old=input.value;input.replaceChildren();for(const v of values){const o=el('option','',input,formatter(v));o.value=v;}if(values.some(v=>String(v)===old))input.value=old;}
const valley=field(params,'FV_VALLEYS'),wall=field(params,'FV_WALL_ENERGY'),gap=field(params,'FV_SHOP_RUNG_GAP','input'),pairs=field(params,'FV_COMBO_COUNT');
valley.dataset.fvShopValley='';gap.type='number';gap.min='0';gap.max='25';gap.step='1';gap.value='25';
options(valley,[0,1,2,3,4,5],v=>t('FV_VALLEY_NUMBER',{NUMBER:v+1}));valley.value='4';
function available(){const v=+valley.value;const maxWall=v>=4?3:v>=2?2:1,maxPairs=v>=2?v*(v+1)/2:0;options(wall,Array.from({length:maxWall+1},(_,i)=>i),i=>'×'+D.wallMultiplier(i).toFixed(3).replace(/0+$/,'').replace(/\.$/,''));options(pairs,Array.from({length:maxPairs+1},(_,i)=>i));wall.value=String(maxWall);pairs.value=String(maxPairs);}
available();
const fullRow=el('div','late-rule-line',params);label(fullRow,'SOURCE_VACUUM_FULL_NEWEST');const full=resource(fullRow,'vacuum','FV_ENERGY',0);
const cardsShop=[];
for(const [title,desc,key,max] of [['SOURCE_VACUUM_BRACE','SOURCE_VACUUM_BRACE_NOTE','SOURCE_VACUUM_BRACE_COUNT',null],['SOURCE_VACUUM_RIPE','SOURCE_VACUUM_RIPE_NOTE','SOURCE_VACUUM_RIPE_COUNT',4]]){
 const card=el('div','late-detail fv-rewrite-card',shopCards);card.style.cursor='default';label(card,title,'strong');note(card,desc);
 const count=field(card,key,max==null?'input':'select');if(max==null){count.type='number';count.min='0';count.max='2147483647';count.step='1';count.value='0';}else options(count,[0,1,2,3,4]);
 const cost=el('div','late-rule-line',card);label(cost,'SN_TERM_COST');const value=resource(cost,'vacuum','FV_ENERGY',0);value.dataset.fvShopPrice=max==null?'hold':'ripe';count.dataset.fvShopCount=max==null?'hold':'ripe';cardsShop.push({count,value,ripe:max!=null});
}
function setPrice(e,v){e.textContent=v==null?'—':Math.ceil(v).toLocaleString('en-US');e.title=t('FV_ENERGY');e.setAttribute('aria-label',e.title+' '+e.textContent);}
function updateShop(){const v=+valley.value,d=D.fullDecayNewest({valley:v,wallLevel:+wall.value,rungGap:Math.max(0,Math.min(25,Math.floor(Number(gap.value)||0))),pairs:+pairs.value});setPrice(full,Math.floor(d+1e-9));
 for(const c of cardsShop){const n=Math.max(0,Math.floor(Number(c.count.value)||0));setPrice(c.value,c.ripe?D.ripePrice(d,n,v):D.holdPrice(d,n));}}
valley.addEventListener('change',()=>{available();updateShop()});updateShop();
document.addEventListener('og:language',()=>{options(valley,[0,1,2,3,4,5],v=>t('FV_VALLEY_NUMBER',{NUMBER:v+1}));updateShop()});


// A short comparison, separate from the in-game console; no operation-by-operation guide.
const estimateData=OGFalseVacuumEstimateResult;
const {title:estimateTitle}=OGReferencePanel.analysisHeading(host,'FV_CLEAR_ESTIMATE');estimateTitle.id='fvEstimateTitle';
OGPageRoute.section('false-vacuum','clear-estimate',()=>estimateTitle.closest('.og-analysis-heading'));
const estimatePanel=el('section','late-panel fv-estimate-panel',host);estimatePanel.setAttribute('aria-labelledby',estimateTitle.id);
note(estimatePanel,'FV_ESTIMATE_ASSUMPTIONS');
const required=el('div','late-rule-line',estimatePanel);label(required,'SOURCE_VACUUM_DIG_COUNT');el('b','',required,String(D.digCosts.at(-1).count));
const costTotal=items=>items.reduce((sum,item)=>({vacuum:sum.vacuum+item.energy,heat:sum.heat+item.heat}),{vacuum:0,heat:0});
const digCost=costTotal(D.digCosts),researchCost=costTotal(D.research),totalCost={vacuum:estimateData.rows[0].spentVacuum,heat:estimateData.rows[0].spentHeat};
for(const [key,cost] of [['FV_ESTIMATE_DIG_COST',digCost],['FV_ESTIMATE_RESEARCH_COST',researchCost],['FV_ESTIMATE_TOTAL_COST',totalCost]]){
 const row=el('div','late-rule-line',estimatePanel);label(row,key);const amount=el('span','cw-route-costs',row);resource(amount,'vacuum','FV_ENERGY',Math.round(cost.vacuum));resource(amount,'heat','FV_HEAT',Math.round(cost.heat));
}
const estimateScroll=el('div','late-history-scroll',estimatePanel),estimateTable=el('table','late-history-table',estimateScroll);estimateTable.dataset.fvEstimate='';
const estimateHead=el('tr','',el('thead','',estimateTable));for(const key of ['FV_ESTIMATE_POLICY','FV_COMBO_COUNT','FV_ESTIMATE_BUBBLES','FV_ESTIMATE_TIME','FV_ESTIMATE_VE_GAIN','FV_ESTIMATE_VE_REMAIN','FV_CRYSTALS','FV_ASH'])label(estimateHead,key,'th');
const estimateBody=el('tbody','',estimateTable),estimateTimes=[];
function formatEstimateTime(seconds){const n=Math.round(seconds);return Math.floor(n/3600)+t('SOURCE_TRANSIENT_HOUR')+' '+Math.floor(n%3600/60)+t('SOURCE_TRANSIENT_MINUTE')+' '+n%60+t('SOURCE_TRANSIENT_SECOND');}
for(const row of estimateData.rows){
 const tr=el('tr','',estimateBody);tr.dataset.fvEstimatePolicy=row.policy;const title=label(tr,'FV_ESTIMATE_'+row.policy,'td');title.style.textAlign='left';
 el('td','',tr,String(Math.round(row.pairs)));el('td','',tr,String(Math.round(row.bubbles)));const time=el('td','',tr,formatEstimateTime(row.seconds));estimateTimes.push([time,row.seconds]);
 for(const [kind,key,value] of [['vacuum','FV_ESTIMATE_VE_GAIN',row.earnedVacuum],['vacuum','FV_ESTIMATE_VE_REMAIN',row.vacuum],['crystal','FV_CRYSTALS',row.crystals],['ash','FV_ASH',row.ash]])resource(el('td','',tr),kind,key,Math.round(value));
}
document.addEventListener('og:language',()=>{for(const [e,seconds] of estimateTimes)e.textContent=formatEstimateTime(seconds)});
document.addEventListener('og:language',()=>{pick(chosen);for(const e of host.querySelectorAll('[data-resource-label]')){e.title=t(e.dataset.resourceLabel);e.setAttribute('aria-label',e.title+' '+e.textContent)}for(const e of researchGrid.querySelectorAll('[data-valley-number]'))e.textContent=t('FV_VALLEY_NUMBER',{NUMBER:e.dataset.valleyNumber});for(const [i,e] of [...layers.children].entries())e.title=i>=3?t('FV_RISK'):'';for(const [e,i] of headerDots)e.title=t('FV_'+i);for(const [e,i,j] of comboLabels){e.title=t('FV_'+i)+' × '+t('FV_'+j);e.setAttribute('aria-label',e.title)}});
})();
