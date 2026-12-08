/* Readable, localized mathematical labels; underlying equations remain unchanged. */
(function(){
const terms=()=>localeList("OR_FORMULA_TERMS",38);
const keys=['M_{\\mathrm{all}}','M_E','G','G_{\\mathrm{well}}','M_{\\mathrm{conj}}','M_{\\mathrm{conj,speed}}','T_{\\mathrm{charge}}','T_{\\mathrm{active}}','B_{\\mathrm{base}}','B_i','M_{\\mathrm{dust}}','C_{\\mathrm{well}}','b_{\\mathrm{well}}','i_{\\max}','N_{\\mathrm{stars}}','S_{\\mathrm{cycle}}','S','E_0','E','H','D','r','L','t','c','\\tau','\\tau_{\\mathrm{base}}','n_i','N_i','P_i','R_i','C_i','\\sum n_i','U_{\\mathrm{initial}}','U_{\\mathrm{previous}}','i','K_i','\\Delta t'];
const groups={Lyra:'STAR_LYRA',Pyxis:'STAR_PYXIS',Fornax:'STAR_FORNAX',Clock:'STAR_CLOCK',Phoenix:'STAR_PHOENIX'};
const txt=s=>'\\text{'+s+'}';
function localize(tex,orbit=null){
 const words=terms(),d=new Map(keys.map((k,i)=>[k,txt(words[i])]));
 for(let n=0;n<37;n++){d.set('I_'+n,txt(starName(n)));d.set('I_{'+n+'}',txt(starName(n)))}
 for(let n=0;n<10;n++){d.set('U_'+n,txt(upgradeName(n)));d.set('U_{'+n+'}',txt(upgradeName(n)))}
 for(const [a,b] of Object.entries(groups))d.set('I_{\\mathrm{'+a+'}}',txt(t(b)));
 const amount=t("OR_COUNT"),rate=t("OR_S_2");
 d.set('f_i',txt(t('OR_SOURCE_INTERNAL_FREQUENCY')));d.set('f_0',txt(t('OR_SOURCE_INTERNAL_FREQUENCY')));
 d.set('\\Delta k_i',txt(t("OR_FORMULA_COMPLETED_TURNS")));d.set('\\Delta k_0',txt(t("OR_FORMULA_COMPLETED_TURNS")));
 d.set('\\phi_i',txt(t("OR_FORMULA_ORBIT_PHASE")));d.set('R_{\\mathrm{core}}',txt(t("OR_SOURCE_INTERNAL_CORE_RATE")));
 d.set('M_{\\mathrm{overdrive}}',txt(t("OR_FORMULA_OVERDRIVE")));
 d.set('B_0',txt(t('OR_FORMULA_TERMS_9')));d.set('P_0',txt(t('OR_FORMULA_TERMS_29')));d.set('N_0',txt(orbitName(0)+amount));d.set('R_0',txt(t('OR_SOURCE_INTERNAL_SPARK_RATE')));d.set('R_{\\mathrm{total}}',txt(t('OR_ENERGY_S')));
 d.set('M_{\\mathrm{speed}}',txt(words[5]));d.set('C(L)',txt(words[11]));d.set('b',txt(words[12]));
 d.set('\\Delta E',txt(t("OR_ENERGY_GAIN")));
 d.set('\\Delta N_{i-1}',txt(orbit>0?orbitName(orbit-1)+(t("OR_GAIN")):t("OR_LOWER_ORBIT_GAIN")));
 d.set('\\frac{dS}{dt}',txt(t("OR_DUST_S")));
 if(orbit!==null){d.set('N_i',txt(orbitName(orbit)+amount));d.set('R_i',txt((orbit===0?words[18]:orbitName(orbit-1))+rate))}
 // Match complete symbols, not letters inside LaTeX commands or text groups.
 const sorted=[...d.keys()].sort((a,b)=>b.length-a.length);
 let result='',pos=0,priorNamed=false;
 while(pos<tex.length){
  if(tex.startsWith('\\text{',pos)||tex.startsWith('\\mathrm{',pos)||tex.startsWith('\\begin{',pos)||tex.startsWith('\\end{',pos)){
   const end=tex.indexOf('}',pos);result+=tex.slice(pos,end+1);pos=end+1;priorNamed=false;continue
  }
  let k=sorted.find(x=>tex.startsWith(x,pos));
  if(k){if(priorNamed)result+='\\cdot ';result+=d.get(k);pos+=k.length;priorNamed=true;continue}
  if(tex[pos]==='\\'){const c=tex.slice(pos).match(/^\\[A-Za-z]+|^\\./)?.[0]||'\\';result+=c;pos+=c.length;priorNamed=false;continue}
  result+=tex[pos++];priorNamed=false
 }
 return result
}
function chunks(tex){
 let result=[],start=0,depth=0;
 for(let i=0;i<tex.length;i++){
  const c=tex[i];if(c==='{')depth++;else if(c==='}')depth--;
  if(depth!==0||i===start)continue;
  const operator=c==='='||c==='+'||c===';'||c==='('||c===','||tex.startsWith('\\times',i)||tex.startsWith('\\cdot',i);
  if(operator){result.push(tex.slice(start,i));start=i}
 }
 result.push(tex.slice(start));return result.filter(x=>x.trim())
}
function attachSemanticLinks(root){
 const line=root.ogSemantic,context=root.closest('.og-formula')?.ogTreeNavigate;
 if(!line||!context)return false;
 const nodes=[...root.querySelectorAll('.katex-html [class*="og-semantic-ref-"]')];
 for(const span of nodes){
  const id=[...span.classList].find(c=>/^og-semantic-ref-\d+$/.test(c));
  const target=id&&line.targets[Number(id.slice('og-semantic-ref-'.length))];
  if(!target||!context.canSemantic(target))continue;
  span.dataset.formulaTargetKey=target.key;
  span.classList.add('og-formula-link');span.setAttribute('role','button');span.tabIndex=0;
  span.setAttribute('aria-label',span.textContent);
  span.setAttribute('aria-expanded',String(root.ogSelectedLink?.key===target.key&&root.ogSelectedLink?.semanticId===id));
  const go=e=>{e.preventDefault();e.stopPropagation();context.semantic(target,root,span)};
  span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
 }
 return true;
}
function attachLinks(root){
 if(attachSemanticLinks(root))return;

 const links=new Map(),words=terms();
 localeList("STAR_NAME",37).forEach((v,i)=>links.set(v,['star',i]));
 localeList("UPGRADE_NAME",10).forEach((v,i)=>links.set(v,['upgrade',i]));
 localeList("ORBIT_NAME",8).forEach((v,i)=>{links.set(v,['orbit',i]);links.set(v+(t("OR_COUNT")),['orbit',i]);});
 for(const [i,id] of [[3,'gravity'],[4,'conjunction'],[5,'conjunction'],[6,'conjunction'],[7,'conjunction'],[11,'gravity'],[12,'gravity'],[20,'collapse'],[21,'collapse'],[22,'gravity']])links.set(words[i],['mechanic',id]);
 for(const k of Object.values(groups))links.set(t(k),['group',k]);
 for(const e of globalThis.OG_NOVA_ELEMENTS||[]){const name=t(e.nameKey);links.set(name,['element',e.symbol]);links.set(name+t('SN_LEVEL_2'),['element',e.symbol])}
 for(let i=0;i<8;i++)links.set(t('SN_A'+i),['anomaly',i]);
 for(const [name,target] of Object.entries(globalThis.ogExtraFormulaLinks?.()||{}))links.set(name,target);
 for(const [key,id] of [['SN_CORE_BOOST','nova-core-boost'],['OR_ELEMENT_ENERGY_BOOST','element-energy'],['OR_ANOMALY_ENERGY_BOOST','anomaly-energy'],['OR_ANOMALY_ORBIT_BOOST','anomaly-orbit'],['OR_HEAT_POWER','heat-power'],['OR_CHALLENGE_POWER','challenge-power'],['OR_COST_POWER','cost-power'],['OR_PASSIVE_DUST_FRACTION','passive-fraction'],['OR_TOTAL_MULTIPLIER','source-total'],['OR_SOURCE_DISPLAY_FREQUENCY','orbit-frequency'],['OR_SOURCE_TIME_FACTORS','time-flow'],['SN_TIME_FLOW','time-flow'],['OF_SIM_FLOW','simulation-flow'],['OF_SIM_STEP','simulation-step'],['OR_ENERGY_S','total-rate'],['OR_CORE_PULSE_AUTO_CLICK','core-pulse'],['OR_TOUCH_ENERGY','touch-energy'],['OF_OVERDRIVE_CAP','overdrive-limit'],['OF_TIDAL_CAP','tidal-cap'],['OF_GRADUAL_CAP','gradual-cap'],['OF_DOUBLE_CHARGE','double-charge'],['OF_GRADUAL_DECAY','gradual-decay'],['OF_LYRA_ENERGY','lyra-energy'],['SN_GRAVITY_WELL_SPEED_PER_LEVEL','well-level-speed']])links.set(t(key),['ref',id]);
 links.set(t('OR_EFFECT_DECAY'),['ref','overdrive-decay']);links.set(t('OF_TIER_LEVEL'),['ref','tier-level']);links.set(t('OF_PER_TURN'),['ref','orbit-per-turn']);links.set(words[30],['ref','orbit-rate']);
 const refs={0:'all-output',1:'source-total',2:'orbit-speed',8:'tier-base',9:'tier-boost',10:'dust-boost',13:'orbit-limit',25:'time-flow',36:'outer-orbit-speed'};
 for(const [i,id] of Object.entries(refs))links.set(words[i],['ref',id]);
 for(const [key,id] of [["OR_UPGRADE_BOOST","source-total"],["OR_STAR_BOOST","source-total"],["OR_STARDUST_BOOST","source-total"],["OR_WELL_ENERGY_BOOST","source-total"],["OR_STAR_REWARD_BOOST","reward-stars"],["OR_UPGRADE_REWARD_BOOST","reward-upgrades"],["OR_FORMULA_FREQUENCY","orbit-frequency"],["OR_FORMULA_COMPLETED_TURNS","turns"],["OR_FORMULA_ORBIT_PHASE","phase"]])links.set(t(key),['ref',id]);
 for(const [label,id] of [[t('SN_TERM_CORES'),'snCoreBalance'],[t('SN_RECORD'),'snBarRecord'],[words[16],'orbDust'],[words[18],'orbEnergy'],[t("OR_FORMULA_OVERDRIVE"),'orbOverdriveValue']])links.set(label,['card',id]);
 for(const [name,target] of Object.entries(globalThis.ogBlackholeFormulaLinks?.()||{}))links.set(name,target);
 links.set(t('OR_CORE_PULSE_AUTO_CLICK'),['ref','core-pulse']);links.set(t('OR_FORMULA_OVERDRIVE'),['ref','overdrive-factor']);links.set(t('OR_FORMULA_TERMS_3'),['ref','well-factor']);links.set(t('OR_FORMULA_TERMS_11'),['ref','well-cost']);links.set(t('OR_FORMULA_TERMS_12'),['ref','well-ratio']);for(const [i,id] of [[4,'conj-energy'],[5,'conj-speed'],[6,'conj-charge'],[7,'conj-duration']])links.set(words[i],['ref',id]);
 for(const [key,kind,id] of [
 ['OF_BASE_WELL_SPEED','mechanic','gravity'],
 ...['OF_BASE_CONJ_CHARGE','OF_BASE_CONJ_DURATION','OF_BASE_CONJ_ENERGY','OF_BASE_CONJ_SPEED'].map(k=>[k,'mechanic','conjunction']),
 ...['OF_BASE_CORE_RATE','OF_MIN_TOUCH','OF_TOUCH_COEFFICIENT','OF_BASE_OVERDRIVE_CAP','OF_BASE_TOUCH_CHARGE','OF_BASE_DECAY'].map(k=>[k,'mechanic','overdrive']),
 ...['OF_COLLAPSE_THRESHOLD','OF_COLLAPSE_EXP','OF_E110_DUST','OF_E206_DUST'].map(k=>[k,'mechanic','collapse'])
 ])links.set(t(key),[kind,id]);

 // Official Energy Sources group names map to their definitions.
 for(const [key,id] of Object.entries({STAR:'energy-stars',CONSTELLATION:'energy-constellations',UPGRADE:'energy-upgrades',ELEMENT:'energy-elements',ANOMALY:'energy-anomalies',RESEARCH:'energy-research',ACCRETION:'energy-accretion',TRIAL:'energy-trials',DUST:'energy-dust',TIER:'tier-boost'}))links.set(t('ES_'+key),['ref',id]);
 links.set(t('SN_STARDUST_EXPONENT'),['ref','dust-energy-exponent']);
 links.set(t('ES_STAGE_30'),['bh','item:stage:4']);
 links.set(t('ES_STAGE_65'),['bh','item:stage:6']);
 for(const [key,id] of [['SN_TERM_REWARD','nova-reward'],['SN_TERM_MULT','nova-reward-factor'],['SN_TERM_CAP','nova-cap'],['SN_RESERVE_TERM','nova-reserve'],['SN_CAP_EXPONENT_GROWTH_MIN','nova-cap-growth']])links.set(t(key),['ref',id]);
 // Retired III aliases resolve to the I-owned canonical expressions.
 for(const [key,id] of [['OR_ELEMENT_ENERGY_BOOST','energy-elements'],['OR_ANOMALY_ENERGY_BOOST','energy-anomalies'],['OR_ANOMALY_ORBIT_BOOST','energy-anomalies'],['OR_HEAT_POWER','source-total']])links.set(t(key),['ref',id]);
 for(const e of [40,45,58,78,110,174,206,270,290])links.set(t('SN_MILESTONE_PREFIX')+e,['ref','milestone-'+e]);
 links.set(t('OF_E110_DUST'),['ref','milestone-110']);links.set(t('OF_E206_DUST'),['ref','milestone-206']);
 const orbit=Number(root.closest('.og-named-equation')?.dataset.orbit??root.dataset.orbit);
 if(Number.isInteger(orbit)&&orbit>=0&&orbit<8){
  for(const i of [27,29,31])links.set(words[i],['orbit',orbit]);
  const rate=t("OR_S_2");
  links.set((orbit===0?words[18]:orbitName(orbit-1))+rate,['orbit',orbit]);
 }
 const normalizeLabel=x=>x.replace(/[‘’ʼ′]/g,"'").replace(/[“”]/g,'"').replace(/[·⋅∙・]/g,'·').replace(/[\u200b\u200c\u200d\ufeff]/g,'').replace(/\s+/g,' ').trim();
 const normalizedLinks=new Map([...links].map(([k,v])=>[normalizeLabel(k),v]));
 const labels=[...root.querySelectorAll('.katex-html .mord.text')];
 const equationHost=root.closest('.og-formula');
 const treeContext=equationHost?.ogTreeNavigate;
 const termContext=equationHost?.ogTermNavigate;
 const equal=treeContext&&[...root.querySelectorAll('.katex-html .mrel')].find(x=>['=','≈'].includes(x.textContent.trim()));
 const onLeft=span=>!!equal&&!!(span.compareDocumentPosition(equal)&Node.DOCUMENT_POSITION_FOLLOWING);

 if(treeContext?.leftLabels?.size){
  const names=new Map([...treeContext.leftLabels.keys()].map(k=>[normalizeLabel(k),k]));
  for(const span of labels){
   const name=names.get(normalizeLabel(span.textContent));
   if(!name||!onLeft(span))continue;
   span.classList.add('og-formula-link');span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-expanded','false');
   const go=e=>{e.preventDefault();e.stopPropagation();treeContext.leftLabel(name,root,span)};
   span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
  }
 }
 if(treeContext?.labels?.size){const labelsByName=new Map([...treeContext.labels.keys()].map(k=>[normalizeLabel(k),k]));for(const span of labels){const name=labelsByName.get(normalizeLabel(span.textContent));if(!name||onLeft(span))continue;span.classList.add('og-formula-link');span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-expanded','false');treeContext.trackLabel?.(name,span);const go=e=>{e.preventDefault();e.stopPropagation();treeContext.label(name,root,span)};span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)})}}
 if(termContext){
  const terms=new Map(termContext.ids.map(id=>[normalizeLabel(id==='clock'?t('SN_TIME_FLOW'):OGCombinedFormulas.termName(id)),id]));
  for(const span of labels){
   const id=terms.get(normalizeLabel(span.textContent));if(!id||span.closest('.og-formula-link')||treeContext&&(onLeft(span)||!treeContext.canTerm(id)))continue;
   span.classList.add('og-formula-link');span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-label',span.textContent);
   const go=e=>{e.preventDefault();e.stopPropagation();treeContext?treeContext.term(id,root,span):globalThis.OGFormulaPrefab?.jumpTerm(id,termContext.root)};
   span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
  }
 }

 const composed=new Map((root.ogComposedPaths||[]).map(x=>[normalizeLabel(globalThis.OGCombinedFormulas.fullPath(x)),x]));
 for(const span of labels){
  const item=composed.get(normalizeLabel(span.textContent));if(!item||span.closest('.og-formula-link')||treeContext&&(onLeft(span)||!treeContext.canSource(item)))continue;
  span.classList.add('og-formula-link');span.setAttribute('role','button');span.tabIndex=0;span.setAttribute('aria-label',globalThis.OGCombinedFormulas.fullPath(item));treeContext?.trackSource?.(item,span);
  const go=e=>{e.preventDefault();e.stopPropagation();treeContext?treeContext.source(item,root,span):globalThis.OGFormulaPrefab?.followGroup(item.era,item.group)};
  span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
 }

 for(const span of labels){
  let target=normalizedLinks.get(normalizeLabel(span.textContent));if(normalizeLabel(span.textContent)===normalizeLabel(t('ES_MASS'))&&span.parentElement?.querySelector('.msupsub')?.textContent.includes(t('OR_TOTAL_MULTIPLIER')))target=['ref','energy-mass'];if(!target||span.closest('.og-formula-link')||target[0]==='ref'&&root.dataset.formulaRef===target[1]||treeContext&&(onLeft(span)||!treeContext.canItem(...target)))continue;
  // KaTeX superscript/subscript lists must retain their native inline layout.
  // If an element has a level suffix, outline the entire atom including the subscript.
  let atom=span;
  const scopedTarget=['group','star','upgrade','element','anomaly','bh'].includes(target[0])||target[0]==='ref'&&/^energy-(stars|constellations|upgrades|elements|anomalies|research|accretion|trials|dust|mass)$/.test(target[1]);
  if(scopedTarget){
   const parent=span.parentElement;
   if(parent?.classList.contains('mord')&&[...parent.children].some(c=>c.classList.contains('msupsub'))&&parent.firstElementChild===span)atom=parent;
  }
  if(atom.closest('.og-formula-link'))continue;
  atom.classList.add('og-formula-link');atom.setAttribute('role','button');atom.tabIndex=0;atom.setAttribute('aria-label',normalizeLabel(atom.textContent));treeContext?.trackItem?.(...target,atom);
  const go=e=>{e.preventDefault();e.stopPropagation();if(treeContext){treeContext.item(...target,root,atom);return}const F=globalThis.OGFormulaPrefab;if(root.closest('.og-control-formulas')&&F){F.navigateItem(...target);return}if(target[0]==='bh')globalThis.ogInspectBlackhole?.(target[1]);else if(target[0]==='element')globalThis.ogInspectElement?.(target[1]);else if(target[0]==='anomaly')globalThis.ogInspectAnomaly?.(target[1]);else globalThis.ogInspectOrbital?.(...target)};
  atom.addEventListener('click',go);atom.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
 }
 if(treeContext){
  const selection=root.ogSelectedLink;
  const atoms=[...root.querySelectorAll('.katex-html .og-formula-link')];
  for(const atom of atoms)atom.setAttribute('aria-expanded','false');
  if(selection){
   const peers=atoms.filter(x=>x.textContent.replace(/\s/g,'')===selection.label);
   peers[selection.index]?.setAttribute('aria-expanded','true');
  }
 }
}
globalThis.ogLinkFormulaTerms=attachLinks;
function applyEquation(row,tex){
 row.replaceChildren();
 const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=row.ogSemantic?renderSemanticTex(row.ogSemantic.linkedTex):renderTex(tex);row.append(piece);attachLinks(row);
}
function fitEquation(row){
 const tex=row.dataset.tex;
 if(!tex||!row.isConnected||row.clientWidth===0)return;
 applyEquation(row,tex);
 if(tex.includes('\\begin{cases}')){row.classList.add('og-piecewise');return}
 if(row.closest('.og-main-single-line')||row.scrollWidth<=row.clientWidth+2||/\\(?:left|right)\b/.test(tex))return;
 row.replaceChildren();
 for(const c of chunks(row.ogSemantic?.linkedTex||tex)){
  const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=row.ogSemantic?renderSemanticTex(c):renderTex(c);row.append(piece);
 }
 if(row.querySelector('.katex-error')){applyEquation(row,tex);return}
 row.classList.add('og-equation-fragmented');attachLinks(row);
}
const equationObserver=new ResizeObserver(entries=>{for(const {target} of entries){const width=target.clientWidth;if(width&&Number(target.dataset.fitWidth)!==width){target.dataset.fitWidth=width;target.classList.remove('og-equation-fragmented');fitEquation(target)}}});
globalThis.releaseOrbitalEquations=function(root){root.querySelectorAll('.og-named-equation').forEach(row=>equationObserver.unobserve(row));delete root.dataset.equationsKey};
globalThis.renderOrbitalEquations=function(root,lines,orbit=null,refs=null,named=false,paths=[],semantics=[]){
 const key=JSON.stringify([lang,orbit,lines,refs,named,semantics.map(x=>x?.linkedTex)]);if(root.dataset.equationsKey===key&&root.querySelector('.og-named-equation'))return;
 releaseOrbitalEquations(root);root.dataset.equationsKey=key;
 root.replaceChildren();root.classList.add('og-readable-formula');
 for(const [i,line] of lines.entries()){if(!line)continue;
  const row=document.createElement('div');row.className='og-named-equation';if(refs?.[i])row.dataset.formulaRef=refs[i];row.dataset.tex=named?line:localize(line,orbit);if(orbit!==null)row.dataset.orbit=orbit;
  row.ogComposedPaths=paths;row.ogSemantic=semantics[i];row.setAttribute('aria-label',row.dataset.tex.replace(/\\text\{([^}]+)\}/g,'$1'));
  applyEquation(row,row.dataset.tex);root.append(row);
  fitEquation(row);row.dataset.fitWidth=row.clientWidth;equationObserver.observe(row);
 }
};
})();
