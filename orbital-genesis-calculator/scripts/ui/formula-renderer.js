/* One tree renderer for main and pocket formula hosts. No game-specific rule
 * calculations: source/legacy projection is injected by the definition layer. */
(function(root){
'use strict';
function create({defs,layout,groups,el,button,locateFormulaTarget}){
const {mainTex,canMainLocate,mainIsGameSource,mainRefTarget}=defs;
const {sourcePresentation,mainPreviewTex}=layout;
function template(id,parent){
 const node=document.getElementById('ogFormulaTemplate-'+id)?.content.firstElementChild?.cloneNode(true);
 if(!node)throw new Error('Missing formula template: '+id);
 parent.append(node);return node;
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
 const slot=template('branch',host);slot.dataset.treeKey=target.key;
 const head=slot.querySelector('.og-tree-branch-head');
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
function renderMainPreview(parent,rule){
 const value=el('span','og-equation-value',null,parent);
 try{const tex=mainPreviewTex(rule);globalThis.katex.render(tex,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=tex;}
 catch{value.textContent=rule;}
}
function renderMainSheet(parent,sheet,ancestors,context,conditions=false){
 if(!sheet.sections?.some(x=>x.items.length))return;
 const root=template('sheet',parent);if(sheet.direct)root.classList.add('og-tree-direct-sources');
 if(sheet.formulaTex){
  const start=el('div','og-equation-start',null,root);
  globalThis.katex.render(sheet.formulaTex,start,{throwOnError:true,displayMode:false,strict:'ignore'});start.dataset.tex=sheet.formulaTex;
 }else if(sheet.title||sheet.base){
  const start=el('div','og-equation-start',null,root);
  if(sheet.title)el('strong','',sheet.title,start);
  if(sheet.base){const base=el('span','og-equation-base',null,start);const ops=sheet.sections.flatMap(x=>x.items).map(x=>String(OGCombinedFormulas.factorEffect(x)||'').trim());const additive=ops.some(x=>/^[+−-]/.test(x))&&!ops.some(x=>/^×/.test(x));base.textContent=(sheet.title?'= ':'')+sheet.base+(conditions?'':additive?' + …':' × …');}
 }
 for(const {era,items} of OGFormulaSchema.sections(sheet.sections,OGCombinedFormulas.eras)){
  if(!items.length)continue;
  const group=template('era',root);group.dataset.factorEra=era;
  group.querySelector('.og-equation-era-title').textContent=t('CF_MECHANISM_'+era);
  for(const item of items){
   const r=template('source',group);
   const {scope,label,target,effectId,preview,scopeLabel,fallback}=sourcePresentation(item,sheet,context,conditions);
   const source=r.querySelector('.og-equation-source');
   const children=el('div','og-tree-source-children',null,group);
   if(target&&!ancestors.has(target.key)){
    const b=treeButton(source,label,target,ancestors,children,'og-factor-link og-tree-link og-formula-link');
    if(scopeLabel){const sub=el('sub','og-effect-scope',t(scopeLabel),b);sub.setAttribute('aria-hidden','true');}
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
   if(effectId)r.dataset.effectId=effectId;
   if(preview){
    const value=el('span','og-equation-value',null,r);try{globalThis.katex.render(preview,value,{throwOnError:true,displayMode:false,strict:'ignore'});value.dataset.previewTex=preview}catch{value.remove()}
   }else if(fallback)renderMainPreview(r,fallback);
  }
 }
}
function renderMainBlock(parent,b,ancestors,context){
 if(b.definitionContext){context=b.definitionContext;ancestors=new Set([...ancestors,context.key]);}

 if(b.formulaSchema!==1)throw new Error("Non-schema formula block: "+context.key);
 const sheets=b.equations||[];
 if(b.mainSectionLabel)el('h4','og-main-formula-subheading',b.mainSectionLabel,parent);
 if(b.showDescription&&b.description&&b.lines?.length)el('p','og-main-formula-subheading',b.description,parent);
 const fallback=new Map(),ownSheets=[];
 const addTarget=(name,target,offer=true)=>{
  if(!name||!target||ancestors.has(target.key))return;
  if(offer)fallback.set(target.key,{...target,title:name});
 };
 for(const {name,target} of b.treeTargets||[])addTarget(name,target,false);
 for(const [i,sheet] of sheets.entries()){
  // A sheet is the direct expansion of a product term only when that term has
  // no explicit equation, or it is an untitled continuation of that equation.
  if(OGFormulaSchema.sheetPlacement(b,sheet)==='inline'){ownSheets.push(sheet);continue}
  const key=context.key+'|sheet:'+i;
  const target={key,title:sheet.title,era:'combined',group:key,get:()=>[OGFormulaSchema.equationBlock({title:sheet.title,sheets:[{...sheet,placement:'inline'}]})]};
  addTarget(sheet.title,target);
 }
 const visibleLines=b.lines||[],visibleRefs=b.refs||[],visibleSemantics=b.semanticLines||[];
 for(const target of b.mainReferences||[])addTarget(target.title,target);
 for(const r of b.related||[]){const x=mainRefTarget(r.ref,b);if(x)addTarget(r.label,x)}
 if(visibleLines.length){
  const eq=el('div','og-formula'+(b.mainSingleLine?' og-main-single-line':''),null,parent);
  eq.ogTreeNavigate={
   explicit:true,
   canSemantic:target=>!ancestors.has(target.key),
   semantic:(target,line,anchor)=>mainToggle(anchor,target,ancestors,lineExpansion(line)),

  };
  renderOrbitalEquations(eq,visibleLines,b.orbit??null,visibleRefs,b.named!==false,[],visibleSemantics);
  // Links actually present in the equation need no duplicate shortcut below.
  const linked=new Set([...eq.querySelectorAll('.katex-html [data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey));
  for(const key of linked)fallback.delete(key);

 }
 for(const sheet of ownSheets)renderMainSheet(parent,sheet,ancestors,context,!!sheet.conditions);
 if(fallback.size){
  const links=template('references',parent);
  const buttons=links.querySelector('.og-tree-reference-buttons');if(b.mainCatalogGrid)buttons.classList.add('og-catalog-grid');
  const children=links.querySelector('.og-tree-reference-children');
  for(const x of fallback.values()){
   const wrap=el('div','og-tree-reference',null,buttons);
   treeButton(wrap,x.title,x,ancestors,children);
  }
 }
 if(!visibleLines.length&&!sheets.length&&!fallback.size)el('p','og-popup-description',b.description||t('FORMULA_NO_EQUATION'),parent);
}
function renderFormulaRoot(root,context,{locator=false,back=null}={}){
 const heading=template('heading',root);
 heading.querySelector('h3').textContent=context.title;renderMainItemProvenance(heading,context);
 if(back)button(heading,t('MAIN_FORMULA_BACK'),'og-tree-link',back);
 if(locator&&canMainLocate(context))button(heading,t('OF_LOCATE_ITEM'),'og-tree-locate',()=>locateFormulaTarget(context));
 for(const b of context.get())renderMainBlock(root,b,new Set([context.key]),context);
}

return Object.freeze({renderFormulaRoot});
}
root.OGFormulaRenderer=Object.freeze({create});
})(globalThis);
