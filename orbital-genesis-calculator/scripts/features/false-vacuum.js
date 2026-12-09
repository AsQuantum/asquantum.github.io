/* X: read-only game reference. No production or random outcomes. */
(function(){
'use strict';
const host=document.getElementById('falseVacuum');
const types=['#60d5da','#e8cb68','#f1b76d','#a49ae9','#a9ccd9','#d5d7df'].map(color=>({color}));
function el(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e}
function label(parent,k,tag='span',cls=''){const e=el(tag,cls,parent,t(k));e.dataset.i=k;return e}
function resource(p,kind,key,v){const e=el('b','og-resource-value',p,v.toLocaleString('en-US'));e.dataset.resource=kind;e.dataset.resourceLabel=key;e.title=t(key);e.setAttribute('aria-label',t(key)+' '+e.textContent);return e}
function panel(p,key){const c=el('section','late-panel fv-panel',p),h=el('header','late-panel-head',c);el('span','late-kicker',h,String(p.children.length).padStart(2,'0')+' / X');label(h,key,'h2');return c}
function note(p,key){return label(p,key,'p','late-note')}
const bubbles=panel(host,'FV_TYPES'),rewrites=panel(host,'FV_REWRITES'),research=panel(host,'FV_RESEARCH_PANEL'),terrain=panel(host,'FV_TERRAIN');
const left=el('section','fv-type-section',bubbles);const bubbleGrid=el('div','fv-bubble-grid',bubbles),right=el('section','fv-mechanic-card fv-right',bubbleGrid);
const slots=el('div','fv-slot-display',left);for(let i=0;i<OGFalseVacuumData.base.slots;i++)el('i','fv-slot',slots);note(left,'FV_SLOT_NOTE');
const typesGrid=el('div','fv-type-grid',left),cards=[];
const info=el('div','late-detail fv-type-detail',left),name=el('strong','',info),effect=el('p','',info);
let chosen=0;
function pick(i){chosen=i;cards.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));name.textContent=t('FV_'+i);effect.textContent=t('FV_EFFECT_'+i);info.style.setProperty('--fv-color',types[i].color)}
types.forEach((x,i)=>{const b=el('button','fv-type',typesGrid);b.type='button';b.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',b);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',b,'×'+3**i);cards.push(b);b.onclick=()=>pick(i)});
function selectType(i){pick(i);globalThis.OGFormulaPrefab?.selectCurrent('X','vacuum:'+i)}
cards.forEach((b,i)=>b.onclick=()=>selectType(i));
globalThis.ogInspectVacuum=i=>{document.querySelector('[data-view-target=false-vacuum]').click();selectType(Number(i));requestAnimationFrame(()=>{const c=cards[Number(i)];c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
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
const rewriteCards=el('div','fv-rewrite-list',rewrites);
note(rewrites,'FV_REWRITE_NOTE');
for(const r of OGFalseVacuumData.rewrites){
 const b=el('button','late-detail fv-rewrite-card',rewriteCards);b.type='button';b.dataset.fvRewrite=r.id;b.setAttribute('aria-pressed','false');
 label(b,r.attribute,'strong','fv-item-name');
 const row=el('div','fv-rewrite-effect',b);el('span','fv-rewrite-factor',row,r.factors.map(v=>'×'+v).join(' / '));
 b.onclick=()=>{for(const c of rewriteCards.children)c.setAttribute('aria-pressed',String(c===b));globalThis.OGFormulaPrefab?.selectCurrent('X','rewrite:'+r.id)};
}
globalThis.ogInspectVacuumRewrite=id=>{
 document.querySelector('[data-view-target=false-vacuum]').click();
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
globalThis.ogInspectVacuumResearch=id=>{document.querySelector('[data-view-target=false-vacuum]').click();const c=researchCards.find(x=>x.dataset.fvResearch===id);c?.click();requestAnimationFrame(()=>{c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
const totals=el('div','fv-research-total',research);label(totals,'FV_RESEARCH_TOTAL','strong');
const sums=OGFalseVacuumData.research.reduce((a,r)=>[a[0]+r.energy,a[1]+r.heat],[0,0]);
resource(totals,'vacuum','FV_ENERGY',sums[0]);resource(totals,'heat','FV_HEAT',sums[1]);
label(terrain,'FV_VALLEYS','h3');note(terrain,'FV_VALLEY_NOTE');
const chart=el('div','fv-terrain-chart',terrain),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 660 160');svg.setAttribute('role','img');chart.append(svg);
function svgEl(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e}
svgEl('path',{d:'M0 12 Q30 13 55 38 T165 60 T275 82 T385 104 T495 125 T605 147 L660 30',fill:'none',stroke:'var(--late)','stroke-width':3,'stroke-linecap':'round'});
types.forEach((x,i)=>{const cx=55+i*110,cy=[38,60,82,104,125,147][i];svgEl('circle',{cx,cy,r:13,fill:x.color});const tx=svgEl('text',{x:cx,y:cy+4,'text-anchor':'middle',fill:'#17222c','font-size':12,'font-weight':'700'});tx.textContent=i+1});
const valleys=el('div','fv-valleys',terrain);types.forEach((x,i)=>{const c=el('div','late-detail fv-valley',valleys);c.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',c);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',c,'×'+3**i);});
note(terrain,'FV_TERRAIN_NOTE');

document.addEventListener('og:language',()=>{pick(chosen);for(const e of host.querySelectorAll('[data-resource-label]')){e.title=t(e.dataset.resourceLabel);e.setAttribute('aria-label',e.title+' '+e.textContent)}for(const e of researchGrid.querySelectorAll('[data-valley-number]'))e.textContent=t('FV_VALLEY_NUMBER',{NUMBER:e.dataset.valleyNumber});for(const [i,e] of [...layers.children].entries())e.title=i>=3?t('FV_RISK'):'';for(const [e,i] of headerDots)e.title=t('FV_'+i);for(const [e,i,j] of comboLabels){e.title=t('FV_'+i)+' × '+t('FV_'+j);e.setAttribute('aria-label',e.title)}});
})();
