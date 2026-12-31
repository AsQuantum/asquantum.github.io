/* KaTeX 0.19.1, self-hosted. All static and live equations use this single renderer. */
(function(){
 'use strict';
 const options={displayMode:false,output:'htmlAndMathml',strict:false,throwOnError:false,trust:false};
 const normalize=source=>String(source).replace(/\\mathrm\{([^{}]*[\u3000-\u9fff\u3040-\u30ff][^{}]*)\}/g,'\\text{$1}');
 globalThis.renderTex=function(source,large=true){
   const tex=normalize(source);
   return katex.renderToString((large?'\\displaystyle ':'')+tex,options);
 };
 globalThis.renderSemanticTex=function(source){
   return katex.renderToString('\\displaystyle '+normalize(source),{...options,trust:ctx=>ctx.command==='\\htmlClass'&&/^og-semantic-ref-\d+$/.test(ctx.class)});
 };
 globalThis.dbMath=formula=>'<span class="equation-render">'+renderTex(formula)+'</span>';
 globalThis.renderEquationLines=function(root,lines){
   root.replaceChildren();
   for(const line of (Array.isArray(lines)?lines:String(lines).split('\n')).filter(Boolean)){
     const row=document.createElement('div');row.className='static-tex';row.innerHTML=renderTex(line);root.append(row);
   }
 };
 function staticMath(){document.querySelectorAll('[data-tex]').forEach(el=>{el.innerHTML=renderTex(el.dataset.tex)})}
 staticMath();
})();

;
/* Public, DOM-free formula definition contract. Legacy definitions remain readable. */
(function(root){
'use strict';
const eraOrder=Object.freeze(['A','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']);
const tex=x=>'\\text{'+String(x).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
function requireString(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError('Missing '+label);return value;}
function definition(key,title,get){
 requireString(key,'formula key');requireString(title,'formula title');
 if(typeof get!=='function')throw new TypeError('Formula get must be a function: '+key);
 return {key,title,era:'combined',group:key,get};
}
function semantic(build){
 const targets=[],plain=build(value=>value),linkedTex=build((value,target)=>{
  if(!target)return value;
  requireString(target.key,'reference key');
  const index=targets.push(target)-1;
  return '\\htmlClass{og-semantic-ref-'+index+'}{'+value+'}';
 });
 return {tex:plain,linkedTex,targets};
}
function references(title,targets){
 const entries=targets.filter(Boolean),lines=entries.map(target=>semantic(ref=>ref(target.referenceTex||tex(target.title),target)));
 return {title,named:true,mainStrict:true,mainAllLines:true,formulaSchema:1,lines:lines.map(x=>x.tex),semanticLines:lines,treeTargets:entries.map(target=>({name:target.title,target}))};
}
// All source groups use the same stable order. Do not deduplicate rows:
// one item can have several distinct effects or activation conditions.
function sections(groups,order=eraOrder){
 const byEra=new Map();
 for(const {era,items} of groups||[]){if(!byEra.has(era))byEra.set(era,[]);byEra.get(era).push(...items);}
 const rank=era=>order.includes(era)?order.indexOf(era):order.length;
 return [...byEra].sort(([a],[b])=>rank(a)-rank(b)).filter(([,items])=>items.length).map(([era,items])=>({era,items}));
}
function source(spec){
 const {era,group,category,title,rule,previewTex}=spec;
 requireString(era,'source era');requireString(group,'source group');
 if(category!=null&&typeof category!=='string')throw new TypeError('Invalid source category');
 if(typeof title!=='string'&&typeof title!=='function')throw new TypeError('Invalid source title: '+group);
 if(rule==null&&previewTex==null)throw new TypeError('Missing source rule: '+group);
 if(spec.target&&typeof spec.target.get!=='function')throw new TypeError('Invalid source target: '+group);
 if(spec.formulaSource!==undefined&&spec.formulaSource!==1)throw new TypeError('Legacy source records are no longer supported');
 return {...spec,formulaSource:1};
}
function sourceSheet({title='',formulaTex,base,items,sections:groups,placement='inline',...rest}){
 if(!['inline','reference'].includes(placement))throw new TypeError('Invalid source sheet placement');
 if(placement==='reference')requireString(title,'referenced source sheet title');
 if(items&&groups)throw new TypeError('Use either items or sections');
 const rows=items?items.map(x=>({era:x.era,items:[source(x)]})):(groups||[]).map(x=>({era:x.era,items:x.items.map(source)}));
 return {title,formulaTex,base,sections:sections(rows),placement,...rest};
}
function sheetPlacement(block,sheet){return sheet.placement??(block.lines?.length&&sheet.title?'reference':'inline');}
function equationBlock({title,lines=[],sheets=[],description,sectionLabel,links=[],...rest}){
 requireString(title,'block title');
 const normalized=lines.map(line=>typeof line==='string'?{tex:line}:line);
 return {title,named:true,mainStrict:true,mainAllLines:true,formulaSchema:1,
  lines:normalized.map(x=>x.tex),semanticLines:normalized.map(x=>x.targets?x:undefined),
  equations:sheets,treeTargets:links,description,showDescription:!!description,mainSectionLabel:sectionLabel,...rest};
}
function aggregate({key,title,base='1',operation='multiply',result,items,sections:groups,formulaTex,description}){
 if(!['multiply','add','custom'].includes(operation))throw new TypeError('Unknown aggregate operation');
 if(operation==='custom'&&!formulaTex)throw new TypeError('Custom aggregate needs formulaTex');
 const expression=formulaTex??(tex(title)+'='+base+(operation==='add'?'+\\cdots':'\\times\\cdots')+(result==null?'':'='+result));
 return definition(key,title,()=>[equationBlock({title,description,sheets:[sourceSheet({title,formulaTex:expression,items,sections:groups})]})]);
}
function item({era,group,title,category,locatable=true,locator,get}){
 requireString(era,'item era');requireString(group,'item group');requireString(title,'item title');
 if(typeof get!=='function')throw new TypeError('Item get must be a function');
 if(locator!==undefined&&typeof locator!=='function')throw new TypeError('Item locator must be a function');
 return {key:era+'|'+group,era,group,title,category,locatable,locator,formulaItem:1,get};
}
root.OGFormulaSchema=Object.freeze({eraOrder,tex,definition,semantic,references,sections,source,sourceSheet,sheetPlacement,equationBlock,aggregate,item});
if(typeof module!=='undefined'&&module.exports)module.exports=root.OGFormulaSchema;
})(globalThis);

;
/* Pure mathematical notation. It is shared with original providers. */
(function(){
'use strict';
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
const mainTex=OGFormulaSchema.tex;
function mainElementLevel(symbol){
 return mainTex(t('ELEMENT_'+symbol.toUpperCase()+'_NAME'))+'_{'+mainTex(t('CF_CURRENT_LEVEL'))+'}';
}
function mainElementTex(symbol,tex){
 const name=t('ELEMENT_'+symbol.toUpperCase()+'_NAME'),old=mainTex(name+t('SN_LEVEL_2'));
 return tex.replaceAll(old,mainElementLevel(symbol))
  .replaceAll(mainTex(name)+'_{'+mainTex(t('SN_LEVEL_2').trim())+'}',mainElementLevel(symbol))
  .replaceAll('\\text{'+name+'}_{\\text{'+t('SN_LEVEL_2').trim()+'}}',mainElementLevel(symbol))
  .replaceAll(/(0\.\d+|(?<![0-9])2)(?=\\text\{[^}]+\}_\{\\text\{[^}]+\}\})/g,'$1\\times ');
}

function prepare(line,named=true,orbit=null){
 const mt=k=>mainTex(t(k));
 if(line.includes(mt('OF_OUTSIDE_CHALLENGE'))||(line.includes(mt('OR_SOURCE_OTHERWISE'))&&!line.includes('\\begin{cases}'))||line.includes('\\mathrm{full}'))return null;
 const text=line.replaceAll(mt('OR_SOURCE_SPARK_COUNT'),mainTex(orbitName(0))).replaceAll(mt('GAME_ENERGY_PRODUCTION'),mt('MAIN_ENERGY_OUTPUT')).replaceAll(mt('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),mt('MAIN_WELL_PER_LEVEL')).replaceAll(mt('OR_FORMULA_TERMS_27'),mt('MAIN_ORBIT_PURCHASE_COUNT')).replaceAll(mt('OF_OVERDRIVE_CAP'),mt('MAIN_OVERDRIVE_LIMIT'));
 return named?text:localize(text,orbit);
}
// The common energy peak resets with any energy-reset transaction.
function effectiveRewardEnergy(ref=(value,key)=>value){
 return ref(mainTex(t('CF_REWARD_ENERGY_LOG'))+'_{'+mainTex(t('MAIN_BEFORE_RESET'))+'}','combined|reward:effective-energy');
}
function ceilingRewardLine({lhs,h,cap,multiplier,exponent,threshold,coefficient}){
 // The game computes in log10 space. Avoid repeating min(E,10^cap) inside a ratio.
 const logEnergy='\\log_{10}\\left('+h+'\\right)';
 const base='10^{'+exponent+'\\left(\\min('+logEnergy+','+cap+')-'+threshold+'\\right)}';
 const excess='1+'+coefficient+'\\cdot\\max(0,'+logEnergy+'-'+cap+')';
 return lhs+'=\\left\\lfloor '+multiplier+'\\cdot '+base+'\\cdot('+excess+')\\right\\rfloor';
}
// A bare resource denotes the current wallet; subscripts denote a distinct flow or accumulation.
function resourceAmount(kind,scope=null){
 const key={dust:'STAR_DUST',cores:'MAIN_CORES',dark:'MAIN_DARK',origin:'LATE_ORIGIN',heat:'LATE_HEAT',shards:'MAIN_SHARDS'}[kind];
 if(!key)throw Error('Unknown resource '+kind);
 return mainTex(t(key))+(scope?'_{'+mainTex(t(scope))+'}':'');
}

// Item effect display: preserve named calculations, but link the affected
// attribute directly in the equation rather than adding navigation shortcuts.
const itemAttributes={
 energy:['MAIN_ENERGY_OUTPUT','combined|term:production'],
 'all-orbits':['GAME_ALL_ORBIT','combined|term:all'],allOrbit:['GAME_ALL_ORBIT','combined|term:all'],
 orbit:['LATE_RELIC_EFFECT_orbit','combined|term:specific'],
 revolution:['GAME_REVOLUTION_SPEED','combined|term:revolution'],orbitSpeed:['LATE_RELIC_EFFECT_orbitSpeed','combined|term:revolution'],
 innerSpeed:['LATE_RELIC_EFFECT_innerSpeed','combined|term:specificSpeed'],outerSpeed:['LATE_RELIC_EFFECT_outerSpeed','combined|term:specificSpeed'],
 dust:['STAR_DUST','combined|dust:multiplier'],passiveDust:['LATE_RELIC_EFFECT_passiveDust','combined|dust:passive'],
 nova:['MAIN_CORES','combined|cores:multiplier'],'nova-cores':['MAIN_CORES','combined|cores:multiplier'],
 dark:['MAIN_DARK','combined|dark:multiplier'],'dark-matter':['MAIN_DARK','combined|dark:multiplier'],
 origin:['LATE_RELIC_EFFECT_origin','combined|origin:multiplier'],
 flow:['SN_TIME_FLOW','combined|clock:flow'],'time-flow':['SN_TIME_FLOW','combined|clock:flow'],
 power:['BH_F_POWER','combined|term:power'],'black-hole-power':['BH_F_POWER','combined|term:power'],
 mass:['BH_F_MBONUS','combined|mass:growth-factor'],'mass-growth':['BH_F_MBONUS','combined|mass:growth-factor'],
 click:['LATE_RELIC_EFFECT_click','combined|term:click'],autoClick:['OF_AUTO_TOUCH_RATE','combined|term:auto'],
 overdrive:['MAIN_OVERDRIVE_LIMIT','combined|term:overdriveLimit'],
 active:['BH_F_ACTIVE','combined|phase:active'],
 syzygy:['GAME_SYZYGY_MULT','combined|term:conjEnergy'],
 syzygyCharge:['OR_FORMULA_TERMS_6','combined|term:conjCharge'],syzygyDuration:['OR_FORMULA_TERMS_7','combined|term:conjDuration'],
 observation:['LATE_RELIC_EFFECT_observation','combined|collection:observation'],obs:['LATE_RELIC_EFFECT_observation','combined|collection:observation'],
 rareObservation:['LATE_RELIC_EFFECT_rareObservation','combined|collection:rare-observation'],'rare-observation':['LATE_RELIC_EFFECT_rareObservation','combined|collection:rare-observation'],rare:['LATE_RELIC_EFFECT_rareObservation','combined|collection:rare-observation'],
 relic:['MAIN_RELIC_SPEED','combined|collection:relic-speed'],'relic-speed':['MAIN_RELIC_SPEED','combined|collection:relic-speed'],
 'relic-max-level':['CF_RELIC_MAX_LEVEL','combined|collection:relic-max-level'],'relic-options':['MAIN_RELIC_OPTIONS','combined|collection:relic-options'],
 'relic-luck':['LATE_RELIC_EFFECT_luck','combined|collection:relic-luck'],luck:['LATE_RELIC_EFFECT_luck','combined|collection:relic-luck'],
 'genesis-requirement':['LATE_REQUIREMENT','combined|requirement:factor'],
 heat:['LATE_HEAT','combined|heat:gain'],
 'freeze-required-rung':['MAIN_FREEZE_REQUIRED','combined|heat:required'],
 'constant-power':['MAIN_CONSTANT_EFFECT','combined|constant:power'],
 'distortion-reward':['MAIN_DISTORTION_REWARD_MULT','combined|dist:reward']
};
const attributeAliases={
 'orbit-speed':['LATE_RELIC_EFFECT_orbitSpeed','GAME_REVOLUTION_SPEED','OR_REVOLUTION'],
 'all-output':['LATE_RELIC_EFFECT_allOrbit','GAME_ALL_ORBIT'],
 'total-rate':['LATE_RELIC_EFFECT_energy','MAIN_ENERGY_OUTPUT'],
 'energy-upgrades':['GAME_ENERGY_PRODUCTION','MAIN_ENERGY_OUTPUT'],
 'bh-mass-growth':['LATE_RELIC_EFFECT_mass','BH_F_MBONUS'],
 'bh-power':['LATE_RELIC_EFFECT_power','BH_F_POWER'],
 'bh-active':['LATE_RELIC_EFFECT_active','BH_F_ACTIVE'],
 'nova-reward':['LATE_RELIC_EFFECT_nova','MAIN_CORES'],
 'nova-reward-factor':['LATE_RELIC_EFFECT_nova','MAIN_CORES'],
 'bh-dm-gain':['LATE_RELIC_EFFECT_dark','MAIN_DARK'],
 'bh-origin-gain':['LATE_RELIC_EFFECT_origin','LATE_ORIGIN'],
 'time-flow':['LATE_RELIC_EFFECT_flow','SN_TIME_FLOW'],
 'reward':['LATE_RELIC_EFFECT_dust','STAR_DUST'],
 'passive-fraction':['LATE_RELIC_EFFECT_passiveDust'],
 'conj-energy':['LATE_RELIC_EFFECT_syzygy','GAME_SYZYGY_MULT'],
 'conj-charge':['LATE_RELIC_EFFECT_syzygyCharge'],
 'conj-duration':['LATE_RELIC_EFFECT_syzygyDuration'],
 'click-gain':['LATE_RELIC_EFFECT_click'],
 'overdrive-limit':['LATE_RELIC_EFFECT_overdrive','MAIN_OVERDRIVE_LIMIT'],
 'outer-orbit-speed':['LATE_RELIC_EFFECT_outerSpeed'],
 'core-pulse':['LATE_RELIC_EFFECT_autoClick','OF_AUTO_TOUCH_RATE']
};
function effectAttribute(api,e){
 const pieces=e.scope.startsWith('set:')?(Number(e.scope.split(':')[1])+1)*2:0;
 const scope=pieces?e.scope.split(':').at(-1):e.scope,attr=itemAttributes[scope];
 if(!attr||e.relation&&e.relation!=='=')return null;
 const [label,key]=attr;
 const token=api.tex(t(label));
 const orbit=globalThis.OGFormulaCatalogSource?.orbitScope({era:e.owner.split('|')[0],group:e.owner.split('|')[1]});
 const target=api.ref(orbit&&['orbitSpeed','revolution'].includes(scope)?'combined|term:specificSpeed':key);
 const qualifiers=[orbit?api.tex(orbit.label):null,pieces?api.tex(pieces+t('MAIN_SET_PIECES')):null].filter(Boolean);
 const lhs=token+(qualifiers.length?'_{'+qualifiers.join(',')+'}':'');
 const rhs=e.rhs,additive=['relic-max-level','relic-options','relic-luck','luck','active','syzygyDuration','overdrive','autoClick','power','black-hole-power','freeze-required-rung'].includes(scope);
 const op=/^[+-]/.test(rhs)?'':additive?'+':'\\times ';
 // Parenthesize compound factors to preserve their exact meaning.
 const condition=rhs.indexOf('\\quad('),body=condition<0?rhs:rhs.slice(0,condition),suffix=condition<0?'':rhs.slice(condition);
 const factor=op==='\\times '&&/[+-]/.test(body)&&!body.startsWith('(')?'\\left('+body+'\\right)'+suffix:rhs;
 return {lhs,rhs:factor,op,target};
}
function itemInline(api,line,related=[],owner='',explicit=[]){
 if(typeof line!=='string')return line;
 const tokens=new Map(explicit.filter(([token,key])=>line.includes(token)&&key!==owner).map(([token,key])=>[token,api.ref(key)]));
 for(const r of related){
  const key=OGFormulaModules.canonicalKey(r.ref);
  if(key===r.ref||key===owner)continue;
  for(const label of [r.label,...(attributeAliases[r.ref]||[]).map(k=>t(k))]){
   const token=api.tex(label);
   if(line.includes(token)&&!tokens.has(token))tokens.set(token,api.ref(key));
  }
 }
 const lhs=line.split('=')[0];
 for(const [label,key] of Object.values(itemAttributes)){
  const token=api.tex(t(label));
  if(key!==owner&&lhs.includes(token)&&!tokens.has(token))tokens.set(token,api.ref(key));
 }
 if(!tokens.size)return line;
 const ordered=[...tokens].sort((a,b)=>b[0].length-a[0].length);
 return api.semantic(ref=>{
  let parts=[{text:line}];
  for(const [token,target] of ordered){
   parts=parts.flatMap(p=>p.target?[p]:p.text.split(token).flatMap((text,i)=>i?[{text:token,target},{text}]:[{text}]));
  }
  return parts.map(p=>p.target?ref(p.text,p.target):p.text).join('');
 });
}
globalThis.OGFormulaNotation=Object.freeze({itemInline,effectAttribute,resourceAmount,effectiveRewardEnergy,ceilingRewardLine,terms,groups,localize,elementLevel:mainElementLevel,elementTex:mainElementTex,prepare});
})();

;
/* Readable, localized mathematical labels; underlying equations remain unchanged. */
(function(){
const {localize}=OGFormulaNotation;
function chunks(tex){
 let result=[],start=0,depth=0;
 for(let i=0;i<tex.length;i++){
  const c=tex[i];if(c==='{')depth++;else if(c==='}')depth--;
  if(depth!==0||i===start)continue;
  const operator=c==='='||c==='+'||c===';'||c==='('||c===')'&&tex[i+1]==='^'||c===','||tex.startsWith('\\times',i)||tex.startsWith('\\cdot',i);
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
function applyEquation(row,tex){
 row.replaceChildren();
 const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=row.ogSemantic?renderSemanticTex(row.ogSemantic.linkedTex):renderTex(tex);row.append(piece);attachSemanticLinks(row);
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
 row.classList.add('og-equation-fragmented');attachSemanticLinks(row);
}
const equationObserver=new ResizeObserver(entries=>{for(const {target} of entries){const width=target.clientWidth;if(width&&Number(target.dataset.fitWidth)!==width){target.dataset.fitWidth=width;target.classList.remove('og-equation-fragmented');fitEquation(target)}}});
globalThis.releaseOrbitalEquations=function(root){root.querySelectorAll('.og-named-equation').forEach(row=>equationObserver.unobserve(row));delete root.dataset.equationsKey};
globalThis.renderOrbitalEquations=function(root,lines,orbit=null,refs=null,named=false,paths=[],semantics=[]){
 const key=JSON.stringify([lang,orbit,lines,refs,named,semantics.map(x=>x?.linkedTex)]);if(root.dataset.equationsKey===key&&root.querySelector('.og-named-equation'))return;
 releaseOrbitalEquations(root);root.dataset.equationsKey=key;
 root.replaceChildren();root.classList.add('og-readable-formula');
 for(const [i,line] of lines.entries()){if(!line)continue;
  const row=document.createElement('div');row.className='og-named-equation';if(refs?.[i])row.dataset.formulaRef=refs[i];row.dataset.tex=named?line:localize(line,orbit);if(orbit!==null)row.dataset.orbit=orbit;
  row.ogSemantic=semantics[i];row.setAttribute('aria-label',row.dataset.tex.replace(/\\text\{([^}]+)\}/g,'$1'));
  root.append(row);applyEquation(row,row.dataset.tex);
  fitEquation(row);row.dataset.fitWidth=row.clientWidth;equationObserver.observe(row);
 }
};
})();

;
/* Shared feature registration contract. Register before formula-prefab initialization.
 * Module factories are lazy: definitions never inspect DOM or simulation state. */
(function(root){
'use strict';
const modules=new Map(),roots=new Map(),views=new Map(),variables=new Map(),attachments=new Map(),aliases=new Map();
const validKey=k=>typeof k==='string'&&/^[A-Za-z0-9_:.-]+(?:\|[A-Za-z0-9_:.-]+)*$/.test(k);
function register(spec){
 const {page,view,label,rootIds,labels,resolve,current,locate}=spec;
 if(!page||!view||!label||!labels||!Array.isArray(rootIds)||!rootIds.length||new Set(rootIds).size!==rootIds.length||typeof resolve!=='function'||typeof current!=='function'||typeof locate!=='function')throw new TypeError('Invalid formula module');
 if(modules.has(page)||views.has(view)||rootIds.some(id=>roots.has(id)||!labels[id]))throw new Error('Duplicate or unlabelled formula module: '+page);
 const entry=Object.freeze({...spec,rootIds:Object.freeze([...rootIds]),labels:Object.freeze({...labels})});
 modules.set(page,entry);views.set(view,page);for(const id of rootIds)roots.set(id,page);return entry;
}
const all=()=>[...modules.values()];
const get=p=>modules.get(p);
// A variable extends an existing directory or formula. It does not create
// another page or root tab. Factories resolve lazily for the active locale.
function registerDefinition({key,factory}){
 if(!validKey(key)||typeof factory!=='function')throw new TypeError('Invalid formula definition registration');
 if(variables.has(key)||aliases.has(key))throw new Error('Duplicate formula definition: '+key);
 const spec=Object.freeze({key,factory});variables.set(key,spec);return spec;
}
function registerVariable({key,attachTo,factory}){
 if(!validKey(key)||!validKey(attachTo)||key===attachTo||typeof factory!=='function')throw new TypeError('Invalid formula variable registration');
 if(variables.has(key)||aliases.has(key))throw new Error('Duplicate formula variable: '+key);
 const next=new Map([...variables,[key,{attachTo}]]);
 for(let k=attachTo;k&&next.has(k);k=next.get(k).attachTo)if(k===key)throw new Error('Formula directory cycle: '+key);
 const spec=Object.freeze({key,attachTo,factory});variables.set(key,spec);
 if(!attachments.has(attachTo))attachments.set(attachTo,[]);
 attachments.get(attachTo).push(spec);return spec;
}
// Old derived IDs are redirects, not additional formula definitions.
function canonicalKey(key){
 const seen=new Set();
 while(aliases.has(key)){
  if(seen.has(key))throw new Error('Formula alias cycle: '+key);
  seen.add(key);key=aliases.get(key);
 }
 return key;
}
function registerAlias({key,target}){
 if(typeof key!=='string'||!key.trim()||!validKey(target)||key===target)throw new TypeError('Invalid formula alias');
 if(aliases.has(key)||variables.has(key))throw new Error('Duplicate formula alias: '+key);
 if(canonicalKey(target)===key)throw new Error('Formula alias cycle: '+key);
 aliases.set(key,target);return key;
}
const aliasSpecs=()=>[...aliases].map(([key,target])=>({key,target}));
function resolveDefinition(key,api){
 const canonical=canonicalKey(key),spec=variables.get(canonical);
 if(!spec)return null;
 const target=spec.factory(api);
 if(target?.key!==spec.key||typeof target.get!=='function')throw new Error('Invalid definition factory: '+spec.key);
 return target;
}
function resolve(p,g,api){
 if(typeof g!=='string')return null;
 const target=resolveDefinition(p+'|'+g,api);if(target)return target;
 if(p==='combined'){for(const m of all()){const target=m.resolve(g,api,{directory:true});if(target)return target;}return null;}
 return get(p)?.resolve(g,api,{directory:false})??null;
}
function decorate(target,api){
 if(!target||!attachments.has(target.key))return target;
 const entries=attachments.get(target.key);
 return {...target,get:()=>[...target.get(),api.references(target.title,entries.map(x=>api.ref(x.key)))]};
}
const variableSpecs=()=>[...variables.values()].filter(x=>x.attachTo);
const definitionSpecs=()=>[...variables.values()];
function current(p,api){const m=get(p);return m?m.resolve(m.current()??'current',api,{directory:false}):null;}
function locate(target){return get(target.era)?.locate(target.group)??false;}
const labels=()=>Object.assign({},...all().map(m=>m.labels));
const rows=()=>all().map(m=>[m.page,m.rootIds]);
const owner=(p,g)=>get(p)||all().find(m=>Object.hasOwn(m.labels,g));
function notify(page){if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('og:formula-module-selection',{detail:{page}}));}
root.OGFormulaModules=Object.freeze({register,registerDefinition,registerVariable,registerAlias,canonicalKey,aliasSpecs,decorate,variableSpecs,definitionSpecs,all,get,resolve,resolveDefinition,current,locate,labels,rows,owner,notify,pageForView:v=>views.get(v),rootOwner:id=>roots.get(id)});
if(typeof module!=='undefined'&&module.exports)module.exports=root.OGFormulaModules;
})(globalThis);

;
/* Achievement definitions are registered once and shared by both formula hosts. */
(function(){
'use strict';
const labels=Object.freeze({'achievement-mechanism':'NAV_ACHIEVEMENTS','achievement:allOrbit':'ACH_FORMULA_ALL_ORBIT','achievement:alignment':'ACH_FORMULA_ALIGNMENT','achievement:click':'ACH_FORMULA_CLICK','achievement:dust':'ACH_FORMULA_DUST','achievement:novaCore':'ACH_FORMULA_NOVA_CORE','achievement:revolution':'ACH_FORMULA_REVOLUTION','achievement:count':'SN_TERM_ACH'});
const formulaKey=k=>'achievement:'+k;
function name(a){return OGAchievementData.localizedNames[lang][a.id]||t('ACH_UNKNOWN')}
function item(id){const d=OGAchievementData;return [...d.items,...d.mementos,...d.titles,...d.seasonalTitles].find(a=>a.id===id)}
function aggregate(kind,api){
 const A=OGAchievementEffects,key=formulaKey(kind);
 if(!A.keys[kind])return null;
 const title=t(labels[key]),value=A.value(kind);
 if(kind==='count')return api.definition('combined|'+key,title,()=>[api.equationBlock({title,lines:[api.tex(title)+'='+OGAchievementData.totals.join('+')+'='+value]})]);
 return api.aggregate({key:'combined|'+key,title,result:value,items:A.byKind[kind].map(a=>api.source({era:'A',group:a.id,category:'NAV_ACHIEVEMENTS',title:()=>name(a),rule:'×'+a.reward.value,condition:a.reward.gate==='afterGenesis'?'ACH_AFTER_GENESIS':'GAME_UNLOCKED'}))});
}
function resolve(g,api,{directory}){
 if(g==='achievement-mechanism'){const title=t(labels[g]);return api.definition('combined|'+g,title,()=>[api.references(title,[...OGOrbitProduction.achievementKinds,'count'].map(k=>aggregate(k,api)))]);}
 if(g.startsWith('achievement:'))return aggregate(g.slice(12),api);
 if(directory)return null;
 const a=item(g);if(!a)return null;
 const title=name(a);
 return api.item({era:'A',group:g,title,category:'NAV_ACHIEVEMENTS',get:()=>[api.equationBlock({title,lines:a.kind==='title'||a.reward?.value==null?[]:[api.tex(title)+'='+a.reward.value],description:OGAchievementData.localizedConditions[lang][a.id]||title})]});
}
OGFormulaModules.register({page:'A',view:'achievements',label:'NAV_ACHIEVEMENTS',rootIds:['achievement-mechanism'],labels,resolve,current:()=>globalThis.OGAchievementView?.selectedId(),locate:id=>globalThis.OGAchievementView?.locate(id)??false});
})();

;
/* Canonical IV mechanism definitions. Stable IDs, no DOM. */
(function(){
'use strict';
const R=OGFormulaModules;
const define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const T=(api,key)=>api.tex(t(key));
const source=(api,group,category,title,rule,previewTex)=>api.source({era:'IV',group,category,title,rule,previewTex});
const research=(api,branch,index,rule,previewTex)=>source(api,'research:'+branch+':'+index,'OF_INDEX_BH_RESEARCH'+branch,()=>t('BH_R'+branch+'_'+index),rule,previewTex);
define('spin:speed',api=>{
 const title=t('BH_F_SB');
 return api.aggregate({key:'combined|spin:speed',title,items:[
  research(api,2,0,'×2'),source(api,'item:stage:5','OF_INDEX_BH_STAGES',()=>t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[5],'×2'),research(api,2,9,'×2')
 ]});
});
define('spin',api=>{
 const title=t('BH_F_SPIN'),n=k=>T(api,k),speed=n('BH_F_SB');
 const sum='\\sum_{k=1}^{'+n('BH_UI_FEEDS')+'_{'+n('MAIN_GENESIS_CURRENT')+'}}\\log_{10}\\left(1+'+n('MAIN_CORES')+'_{'+n('BH_UI_FEED')+',k}\\right)';
 return api.definition('combined|spin',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>{
  const s=()=>ref(speed,api.ref('combined|spin:speed'));
  return n('BH_F_SPIN')+'=\\frac{'+s()+'\\times '+sum+'}{300+'+s()+'\\times '+sum+'}';
 })]})]);
});
for(const active of [true,false]){
 const group='phase:'+(active?'active':'dormant');
 define(group,api=>{
  const key=active?'BH_F_ACTIVE':'BH_F_SLEEP',title=t(key),n=k=>T(api,k);
  const items=active?[
   source(api,'item:photon','OF_INDEX_BH_UPGRADES',()=>t('BH_UI_PHOTON_SPHERE'),'+3','+3\\times '+n('BH_F_PHOTON')+'\\,\\mathrm{s}'),
   research(api,1,9,'+20','+20\\,\\mathrm{s}'),
   {era:'V',group:'relic:32',category:'LATE_RELICS',title:()=>t('LATE_RELIC_32'),rule:'+1'},
   {era:'VI',group:'object:3:4',category:'LATE_CAT_3',title:()=>t('LATE_OBJECT_3_4'),rule:'+'+OGLateEraData.catalogActiveSeconds}
  ]:[source(api,'item:tidal','OF_INDEX_BH_UPGRADES',()=>t('BH_UI_TIDAL_DISRUPTION'),'×0.85','0.85^{'+n('BH_F_TIDAL')+'}')];
  return api.aggregate({key:'combined|'+group,title,formulaTex:n(key)+(active?'=10\\,\\mathrm{s}+\\cdots':'=90\\,\\mathrm{s}\\times\\cdots'),operation:'custom',items:items.map(x=>{
   const effects=api.effects(x.era,x.group),e=effects.length===1?effects[0]:null;
   return api.source({...x,previewTex:e?.rhs??x.previewTex,effectId:e?.id});
  })});
 });
}
for(const half of [true,false]){
 const group='radiation:'+(half?'half-life':'gain');
 define(group,api=>api.aggregate({key:'combined|'+group,title:t(half?'BH_F_HALF':'BH_F_RADGAIN'),base:half?'120\\,\\mathrm{s}':'1',items:[research(api,2,half?1:5,half?'×2':'×3')]}));
}
define('mechanism:radiation',api=>{
 const title=t('BH_UI_RADIATION'),n=k=>T(api,k),rad=n('BH_F_RAD'),age=n('BH_F_GAME');
 return api.definition('combined|mechanism:radiation',title,()=>{
  const half=api.ref('combined|radiation:half-life'),gain=api.ref('combined|radiation:gain');
  return [api.equationBlock({title,lines:[
   api.semantic(ref=>'\\frac{d'+rad+'}{d'+age+'}='+ref(n('BH_F_RADGAIN'),gain)+'_{'+n('BH_UI_DORMANT')+'}-\\frac{\\ln 2}{'+ref(n('BH_F_HALF'),half)+'}\\times '+rad),
   api.semantic(ref=>ref(n('BH_F_RADGAIN'),gain)),api.semantic(ref=>ref(n('BH_F_HALF'),half)),
   api.semantic(ref=>ref(n('BH_F_EXTENSION'),api.ref('combined|radiation:extension'))),rad+'_{'+n('MAIN_AFTER_BURST')+'}=0'
  ],description:t('MAIN_RADIATION_NOTE'),showDescription:false})];
 });
});
define('term:power',api=>{
 const title=t('BH_F_POWER'),n=k=>T(api,k);
 const items=OGCombinedFormulas.powerSources().map(item=>{
  const effects=api.effects(item.era,item.group),effect=item.effectId?effects.find(e=>e.id===item.effectId):effects.length===1?effects[0]:null;
  const rule=()=>OGCombinedFormulas.factorEffect(item);
  const target=item.group==='1'&&item.era==='IV'?api.ref('combined|spin'):undefined;
  const disk=item.era==='IV'&&item.group==='item:disk';
  return api.source({...item,rule,target,title:disk?()=>t('BH_UI_ACCRETION_DISK'):item.title,category:disk?'OF_INDEX_BH_UPGRADES':item.category,
   previewTex:disk?n('BH_F_DISK'):target?'+4\\times '+n('BH_F_SPIN'):effect?.rhs,effectId:effect?.id??item.effectId});
 });
 return api.aggregate({key:'combined|term:power',title,operation:'custom',
  formulaTex:n('BH_F_POWER')+'=\\max(1,3+\\cdots)',items});
});
define('phase:flow',api=>{
 const title=t('BH_F_ACTIVE_FLOW'),n=k=>T(api,k);
 return api.definition('combined|phase:flow',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('BH_F_ACTIVE_FLOW')+'='+ref(n('BH_F_POWER'),api.ref('combined|term:power')))
 ],description:t('MAIN_APPLIED_POWER_NOTE'),showDescription:true})]);
});
define('radiation:extension',api=>{
 const title=t('BH_F_EXTENSION'),n=k=>T(api,k);
 return api.definition('combined|radiation:extension',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('BH_F_EXTENSION')+'=\\frac{'+ref(n('BH_F_RAD'),api.ref('combined|mechanism:radiation'))+'}{4}')
 ]})]);
});
define('horizon',api=>{
 const title=t('BH_F_HORIZON_CAP'),n=k=>T(api,k);
 return api.definition('combined|horizon',title,()=>[api.equationBlock({title,lines:[
  n('BH_F_HORIZON_CAP')+'=\\begin{cases}1.80\\times10^{308},&'+n('BH_F_HORIZON_LOCKED')+'\\\\\\infty,&'+n('BH_F_HORIZON_UNLOCKED')+'\\end{cases}'
 ]})]);
});
for(const [key,target] of [
 ['IV|1#bh-phase-flow','combined|phase:flow'],
 ['IV|2#bh-extension','combined|radiation:extension'],
 ['IV|2#bh-radiation','combined|mechanism:radiation'],
 ['IV|currency#bh-horizon','combined|horizon']
])R.registerAlias({key,target});
})();

;
/* Canonical observation and relic aggregates. Every row has a stable source. */
(function(){
'use strict';
function aggregate(api,id,label,base,sources,additive=false){
 const title=t(label),key='combined|collection:'+id;
 const items=sources.map(([era,group,name,scope,effectId,previewTex])=>{
  const target=api.ref(era+'|'+group),effects=api.effects(era,group);
  const selected=effectId?effects.find(e=>e.id===effectId):group.startsWith('probe:destination:')?effects[0]:effects.find(e=>e.scope===id||(id==='rare-observation'&&e.scope==='rareObservation')||(id==='relic-luck'&&e.scope==='luck'));
  const effect=selected??(!effectId&&effects.length===1?effects[0]:null);
  return api.source({era,group,target,category:target.category,title:()=> (name?t(name):target.title)+(scope?' · '+scope:''),
   effectId:effect?.id,rule:effect?.rhs??previewTex??'',previewTex:effect?.rhs??previewTex});
 });
 return api.aggregate({key,title,base,operation:additive?'add':'multiply',items});
}
function collection(id,api){
 const mt=k=>api.tex(t(k)),mainCollectionFormula=(...args)=>aggregate(api,...args);
 const tree=i=>['V','origin-tree:EXPLORE:'+i],relic=i=>['V','relic:'+i],
 obj=(c,i)=>['VI','object:'+c+':'+i],nature=i=>['VI','nature:'+i],rank=i=>['VI','probe:rank:'+i],
 law=i=>['VII','law:'+i],probe=kind=>OGLateEraData.probeEffects.flatMap((v,i)=>v===kind?[['VI','probe:destination:'+i]]:[]),
 set=(i,j,kind)=>['V','relic-set:'+i,'LATE_RELIC_SET_'+i,(2*(j+1))+t('MAIN_SET_PIECES'),'V|relic-set:'+i+'|set:'+j+':'+kind];
 if(id==='observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_observation','1',[
 tree(0),tree(4),relic(42),relic(45),set(7,0,'observation'),set(7,2,'observation'),nature(0),nature(5),obj(2,5),obj(4,5),...probe('obs'),rank(3),law(8),['X','vacuum:4'],['X','rewrite:observation']]);
 if(id==='rare-observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_rareObservation','1',[
 tree(7),relic(44),relic(47),set(7,1,'rareObservation'),obj(3,1),...probe('rare'),law(8)]);
 if(id==='relic-speed')return mainCollectionFormula(id,'MAIN_RELIC_SPEED','1',[tree(6),nature(4),...probe('relic'),rank(1)]);
 if(id==='relic-max-level')return mainCollectionFormula(id,'CF_RELIC_MAX_LEVEL','5',[tree(8),rank(2),['VI','combo:7'],law(7),['VIII','heavy:Lv',null,null,null,'+1'],['X','vacuum:3']],true);
 if(id==='relic-options')return mainCollectionFormula(id,'MAIN_RELIC_OPTIONS','3',[tree(1),law(9)],true);
 if(id==='relic-luck')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_luck','0',[tree(3),relic(37),set(6,1,'luck'),law(9)],true);
 return null;
}

OGFormulaModules.registerDefinition({key:'combined|observation:chance',factory:api=>{
 const title=t('SOURCE_OBSERVATION_CHANCE'),n=k=>api.tex(t(k)),data=OGSourceObservation.data.codex;
 const observation=ref=>ref(n('LATE_RELIC_EFFECT_observation'),api.ref('combined|collection:observation'));
 const rare=ref=>ref(n('LATE_RELIC_EFFECT_rareObservation'),api.ref('combined|collection:rare-observation'));
 const base=n('MAIN_BASE_OBSERVATION'),hour=api.tex('('+t('HIGH_RUNG_HOUR')+')'),k=n('SOURCE_OBSERVATION_RARITY'),vol=n('LATE_CATALOG_BOOK'),rate=base+'_{'+vol+','+k+'}'+hour;
 const row=(v,values)=>base+'_{'+v+','+k+'}'+hour+'=\\begin{cases}'+values.map((x,i)=>x+ ',&'+n('LATE_RARITY_'+i)).join('\\\\')+'\\end{cases}';
 return api.definition('combined|observation:chance',title,()=>[api.equationBlock({title,lines:[
  row('I',data.rate),row('II-V',data.v2Rate),
  api.semantic(ref=>'P_{'+n('SOURCE_OBSERVATION_SINGLE')+'}='+ '\\min\\left(1,\\frac{1}{'+(3600/data.rollSec)+'}\\times '+rate+'\\times '+observation(ref)+'\\times\\begin{cases}'+rare(ref)+'\\times '+n('SOURCE_TRANSIENT_BOOST_FACTOR')+ ',&'+n('LATE_RARITY_2')+'\\lor '+n('LATE_RARITY_3')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}\\times\\begin{cases}'+data.v2Aim+',&'+n('SOURCE_OBSERVATION_AIM')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}\\right)'),
  api.semantic(ref=>n('SOURCE_TRANSIENT_BOOST_FACTOR')+'=\\begin{cases}'+n('SOURCE_TRANSIENT_BOOST')+',&'+n('SOURCE_TRANSIENT_ACTIVE_BOOST')+'\\\\1,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:discovery-cap',factory:api=>{
 const title=t('CF_RELIC_DISCOVERY_CAP'),n=k=>api.tex(t(k));
 return api.definition('combined|relic:discovery-cap',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('CF_RELIC_DISCOVERY_CAP')+'=\\max(6,\\begin{cases}12,&'+ref(n('ELEMENT_LV_NAME'),api.ref('VIII|heavy:Lv'))+'\\;'+n('MAIN_HEAVY_COMPLETED')+'\\land\\neg '+n('LATE_PRIMORDIAL')+'\\\\0,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases})')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:interval',factory:api=>{
 const title=t('SOURCE_RELIC_INTERVAL'),n=k=>api.tex(t(k));
 return api.definition('combined|relic:interval',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('SOURCE_RELIC_INTERVAL')+'=\\frac{3600\\,s}{'+ref(n('MAIN_RELIC_SPEED'),api.ref('combined|collection:relic-speed'))+'}')
 ],showDescription:false})]);
}});
OGFormulaModules.registerDefinition({key:'combined|relic:offers',factory:api=>{
 const title=t('CF_RELIC_MECHANICS'),n=k=>api.tex(t(k)),b=OGSourceRelicOffers.data.balance;
 const game=n('OR_FORMULA_TERMS_23'),found=n('LATE_RELIC_FOUND'),next=n('SOURCE_RELIC_NEXT_TIME'),wait=n('SOURCE_RELIC_WAITING'),weight=n('SOURCE_RELIC_WEIGHT'),r=n('SOURCE_OBSERVATION_RARITY'),level=n('LATE_RELIC_LEVEL'),pool=n('SOURCE_RELIC_POOL'),delivered=n('SOURCE_RELIC_DELIVERED'),candidate=n('SOURCE_RELIC_CANDIDATES'),selected=n('SOURCE_RELIC_SELECTED'),score=n('SOURCE_RELIC_SCORE'),before=n('SOURCE_RELIC_BEFORE'),after=n('SOURCE_RELIC_AFTER'),mode=n('SOURCE_RELIC_AUTO_MODE');
 const interval=ref=>ref(n('SOURCE_RELIC_INTERVAL'),api.ref('combined|relic:interval')),speed=ref=>ref(n('MAIN_RELIC_SPEED'),api.ref('combined|collection:relic-speed')),luck=ref=>ref(n('LATE_RELIC_EFFECT_luck'),api.ref('combined|collection:relic-luck')),choices=ref=>ref(n('MAIN_RELIC_OPTIONS'),api.ref('combined|collection:relic-options')),cap=ref=>ref(n('CF_RELIC_DISCOVERY_CAP'),api.ref('combined|relic:discovery-cap')),maxLevel=ref=>ref(n('CF_RELIC_MAX_LEVEL'),api.ref('combined|collection:relic-max-level')),intuition=ref=>ref(n('LATE_INHERIT_11'),api.ref('V|origin-tree:INHERIT:11')),gift=ref=>ref(n('LATE_NATURE_9'),api.ref('VI|nature:9')),fl=ref=>ref(n('ELEMENT_FL_NAME'),api.ref('VIII|heavy:Fl'));
 const sub=(v,k)=>v+'_{'+k+'}',old=v=>sub(v,before),now=v=>sub(v,after);
 const block=(label,lines)=>api.equationBlock({title:t(label),sectionLabel:t(label),lines,showDescription:false});
 return api.definition('combined|relic:offers',title,()=>[
  block('LATE_RELIC_FOUND',[
   api.semantic(ref=>interval(ref)+'=\\frac{3600\\,s}{'+speed(ref)+'}'),
   sub(found,n('SOURCE_RELIC_FIRST_GENESIS'))+'=1',
   api.semantic(ref=>now(found)+'=\\begin{cases}\\min\\left('+cap(ref)+','+old(found)+'+\\left\\lfloor\\frac{\\Delta '+game+'+'+interval(ref)+'-'+old(next)+'}{'+interval(ref)+'}\\right\\rfloor\\right),&'+old(found)+'<'+cap(ref)+'\\land '+n('LATE_GENESIS_COUNT')+'>0\\\\'+old(found)+',&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'),
   api.semantic(ref=>now(next)+'=\\begin{cases}'+interval(ref)+'-\\operatorname{mod}(\\Delta '+game+'+'+interval(ref)+'-'+old(next)+','+interval(ref)+'),&'+now(found)+'<'+cap(ref)+'\\\\\\text{'+t('SOURCE_RELIC_STOP')+'},&'+now(found)+'\\ge'+cap(ref)+'\\end{cases}'),
   api.semantic(ref=>sub(found,n('SOURCE_RELIC_TRANSIENT_OBSERVED'))+'=\\min('+cap(ref)+','+old(found)+'+1),\\quad '+fl(ref)+'\\;'+n('MAIN_HEAVY_COMPLETED')),
   api.semantic(ref=>sub(found,n('SOURCE_RELIC_PATROL_COMPLETE'))+'=\\min('+cap(ref)+','+old(found)+'+1),\\quad '+ref(n('SOURCE_RELIC_PATROL_COMPLETE'),api.ref('combined|catalog:VI:probe')))
  ]),
  block('LATE_GENESIS',[
   api.semantic(ref=>sub(found,n('LATE_GENESIS'))+'='+old(found)+'+\\begin{cases}1,&'+gift(ref)+'\\land '+game+'_{'+n('LATE_GENESIS')+'}\\ge60\\,s\\\\0,&'+n('OR_SOURCE_OTHERWISE')+'\\end{cases}'),
   delivered+'\\le\\min('+sub(found,n('LATE_GENESIS'))+','+b.maxWaiting+'-'+old(wait)+')',
   now(found)+'='+sub(found,n('LATE_GENESIS'))+'-'+delivered,
   now(wait)+'='+old(wait)+'+'+delivered
  ]),
  block('LATE_RELIC_ALTAR',[
   api.semantic(ref=>pool+'=\\{i\\in '+n('SOURCE_RELIC_VISIBLE_POOL')+'\\mid '+level+'_i<'+maxLevel(ref)+'\\}'),
   api.semantic(ref=>n('SOURCE_RELIC_DRAW_COUNT')+'=\\min(5,'+choices(ref)+',|'+pool+'|)'),
   api.semantic(ref=>weight+'=\\begin{cases}60,&'+n('LATE_RARITY_0')+'\\\\30\\times1.5^{'+luck(ref)+'},&'+n('LATE_RARITY_2')+'\\\\10\\times1.5^{2\\times'+luck(ref)+'},&'+n('LATE_RARITY_3')+'\\end{cases}'),
   'P_{i}=\\frac{'+weight+'_i}{\\sum_{j\\in'+pool+'}'+weight+'_j}',
   now(pool)+'='+old(pool)+'\\setminus\\{i\\}',
   api.semantic(ref=>selected+'=\\begin{cases}'+n('SOURCE_RELIC_MANUAL_PICK')+',&'+mode+'='+n('SOURCE_RELIC_OFF')+'\\\\i\\sim\\mathrm{Uniform}('+candidate+'),&'+mode+'='+n('SOURCE_RELIC_ON')+'\\land\\neg '+intuition(ref)+'\\\\\\operatorname*{argmax}_{i\\in'+candidate+'}'+score+'_i,&'+mode+'='+n('SOURCE_RELIC_ON')+'\\land '+intuition(ref)+'\\end{cases}'),
   api.semantic(ref=>ref(score,api.ref('V|origin-tree:INHERIT:11'))+'=\\begin{cases}10,&'+level+'=0\\\\0,&'+level+'>0\\end{cases}+2\\times '+n('SOURCE_RELIC_SET_OWNED')+'+5\\times '+r+'-'+level),
   r+'=\\begin{cases}0,&'+n('LATE_RARITY_0')+'\\\\1,&'+n('LATE_RARITY_2')+'\\\\2,&'+n('LATE_RARITY_3')+'\\end{cases}',
   sub(level,selected+','+after)+'='+sub(level,selected+','+before)+'+1',
   now(wait)+'='+old(wait)+'-1'
  ])
 ]);
}});
for(const id of ['observation','rare-observation','relic-speed','relic-max-level','relic-options','relic-luck']){
 OGFormulaModules.registerDefinition({key:'combined|collection:'+id,factory:api=>collection(id,api)});
}
})();

;
/* VII heat and threshold: stable named dependencies, explicit source sheets. */
(function(){
'use strict';
for(const [key,target] of [['combined|heat|sheet:0','combined|heat:gain'],['combined|heat|sheet:1','combined|heat:required']])OGFormulaModules.registerAlias({key,target});
for(const kind of ['gain','required']){
 OGFormulaModules.registerDefinition({key:'combined|heat:'+kind,factory:api=>{
  const threshold=kind==='required',title=t(threshold?'MAIN_FREEZE_REQUIRED':'LATE_HEAT_PER_RUNG');
  const items=OGCombinedFormulas.freezeSources()[kind].map(item=>{
   const effects=api.effects(item.era,item.group);
   const effect=item.effectId?effects.find(e=>e.id===item.effectId):threshold&&item.era==='VII'&&item.group==='law:5'?effects.find(e=>e.scope==='freeze-required-rung'):effects.length===1?effects[0]:null;
   return api.source({...item,rule:()=>OGCombinedFormulas.factorEffect(item),previewTex:effect?.rhs,effectId:effect?.id??item.effectId});
  });
  return api.aggregate({key:'combined|heat:'+kind,title,operation:threshold?'add':'multiply',base:threshold?'60':'1',formulaTex:threshold?api.tex(title)+'=\\max(1,60+\\cdots)':undefined,items});
 }});
}
OGFormulaModules.registerDefinition({key:'combined|heat',factory:api=>{
 const n=k=>api.tex(t(k)),title=t('CF_HEAT_GAIN');
 return api.definition('combined|heat',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('LATE_HEAT')+'_{'+n('LATE_FREEZE')+'}=\\begin{cases}0,&'+n('LATE_RUNG')+'<'+ref(n('MAIN_FREEZE_REQUIRED'),api.ref('combined|heat:required'))+'\\\\30,&'+n('LATE_FREEZE_COUNT')+'=0\\\\\\left\\lfloor('+n('LATE_RUNG')+'-'+ref(n('MAIN_FREEZE_REQUIRED'),api.ref('combined|heat:required'))+'+1)\\times '+ref(n('LATE_HEAT_PER_RUNG'),api.ref('combined|heat:gain'))+'\\right\\rfloor,&'+n('LATE_FREEZE_COUNT')+'>0\\end{cases}')
 ]})]);
}});
})();

;
/* X research and harvest data: og_data.fates.x; OGFateVacuum.VacHarvestParcel / CurrentReading. */
globalThis.OGFalseVacuumData=Object.freeze({
 valleys:Object.freeze([["wall1"],["nucleation1","voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"],[]].map(Object.freeze)),
 researchLayout:Object.freeze([[null,"wall1",null],["nucleation1",null,"voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"]].map(Object.freeze)),
 rewrites:Object.freeze([{"id":"all-orbits","scope":"all-orbits","attribute":"GAME_ALL_ORBIT","factors":[0.8,1.25]},{"id":"time-flow","scope":"time-flow","attribute":"SN_TIME_FLOW","factors":[0.8,1.25]},{"id":"heat","scope":"heat","attribute":"CF_HEAT_GAIN","factors":[0.8,1.25]},{"id":"observation","scope":"observation","attribute":"LATE_RELIC_EFFECT_observation","factors":[0.8,1.25]}].map(Object.freeze)),
 depths:Object.freeze(['I','II','III','IV','V','VI','VII','VIII']),
 base:Object.freeze({minutes:3,slots:3,warningSeconds:6.0,effectMinutes:30,wallEnergy:1,layerSeconds:10,initialCharges:1}),
 digCosts:Object.freeze([{"count":12,"energy":1800,"heat":38},{"count":30,"energy":6500,"heat":75},{"count":56,"energy":24000,"heat":113},{"count":96,"energy":130000,"heat":150},{"count":150,"energy":2900000,"heat":225}].map(Object.freeze)),
 terrain:Object.freeze({centers:Object.freeze([.1,.26,.42,.58,.74,.9]),depths:Object.freeze([.15,.3,.45,.6,.75,.9]),width:.045,baseline:.95,plotWidth:1004,plotHeight:200,plotX:48,points:48,first:.02,last:.98}),
 potential:x=>OGFalseVacuumData.terrain.centers.reduce((v,c,i)=>v-OGFalseVacuumData.terrain.depths[i]*Math.exp(-(((x-c)/OGFalseVacuumData.terrain.width)**2)),OGFalseVacuumData.terrain.baseline),
 wallRisk:Object.freeze({minimumLayer:4,spread:Object.freeze([5,6]),warningSeconds:Object.freeze([6,10]),fullLayer:8}),
 shop:Object.freeze({"holdVE":30000,"holdGrowth":1.5,"holdCapFullDecays":0.5,"chargeFullDecays":2,"chargeGrowth":1.5,"chargesPerValley":4}),
 research:Object.freeze([{"id":"nucleation1","energy":550,"heat":63,"minimumValley":2},{"id":"nucleation2","energy":2400,"heat":113,"minimumValley":3},{"id":"nucleation3","energy":10000,"heat":175,"minimumValley":4},{"id":"memory","energy":50000,"heat":125,"minimumValley":5},{"id":"wall1","energy":350,"heat":38,"minimumValley":1},{"id":"wall2","energy":2800,"heat":88,"minimumValley":3},{"id":"reserve","energy":6000,"heat":63,"minimumValley":4},{"id":"wall3","energy":90000,"heat":225,"minimumValley":5},{"id":"voice","energy":400,"heat":38,"minimumValley":2},{"id":"collision","energy":2200,"heat":75,"minimumValley":3},{"id":"stability","energy":8000,"heat":88,"minimumValley":4},{"id":"foreknowledge","energy":30000,"heat":50,"minimumValley":5}].map(Object.freeze)),
 crystalReward:Object.freeze({base:1,thresholds:Object.freeze([1,100,250,330])}),
 ashThresholds:Object.freeze([1,4,10,30]),
 crystalRewardAtLog10:log10Dust=>1+OGFalseVacuumData.crystalReward.thresholds.filter(x=>log10Dust>=x).length,
 ashReward:count=>1+OGFalseVacuumData.ashThresholds.filter(x=>count>=x).length,
 fullDecayNewest:({valley,wallLevel,rungGap,pairs})=>100*3**valley*1.2**8*1.25**wallLevel*(1+Math.min(25,Math.max(0,rungGap))*.02)*(1+.02*pairs),
 holdPrice:(fullDecay,count)=>Math.min(30000*1.5**count,.5*fullDecay),
 ripePrice:(fullDecay,count,valley)=>valley>=5||count>=4?null:2*fullDecay*1.5**count,
 wallMultiplier:level=>1.25**Math.max(0,Math.min(3,level)),
 collapseSeconds:(u,stableResearch=false,protectedWall=false)=>protectedWall?Infinity:10*(4+(stableResearch?6:5)*u),
 collapseProbability:(seconds,stableResearch=false,protectedWall=false)=>protectedWall?0:Math.max(0,Math.min(1,(seconds/10-4)/(stableResearch?6:5))),
 optimalStopLayer:(u,stableResearch=false,protectedWall=false)=>protectedWall?8:Math.max(4,Math.min(8,Math.ceil(4+(stableResearch?6:5)*u-1)))
});

;
/* XI reference: original game graph and board geometry (OGWebBoard serialized fields / fates.xi). */
globalThis.OGCosmicWebData=Object.freeze({
  "nodes": [
    {
      "id": "local",
      "x": null,
      "y": null,
      "distanceMly": 0.0,
      "kind": "group",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 0,
      "accretion": 1.8070710678118653,
      "goal": false,
      "dotRadius": 0.0,
      "labels": {
        "ja": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "en": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "zh": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "ko": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        }
      }
    },
    {
      "id": "virgo",
      "x": 407.4144,
      "y": 143.4981,
      "distanceMly": 53.82,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 1,
      "accretion": 2.5224744871391587,
      "goal": true,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 426.206,
          "y": 148.791,
          "on": true
        },
        "en": {
          "x": 426.206,
          "y": 148.791,
          "on": true
        },
        "zh": {
          "x": 426.206,
          "y": 148.791,
          "on": true
        },
        "ko": {
          "x": 426.206,
          "y": 148.791,
          "on": true
        }
      }
    },
    {
      "id": "fornax",
      "x": 493.8395,
      "y": 563.8373,
      "distanceMly": 65.23,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "left",
      "sourceIndex": 2,
      "accretion": 2.4418330013267036,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 411.002,
          "y": 568.375,
          "on": true
        },
        "en": {
          "x": 392.822,
          "y": 568.375,
          "on": true
        },
        "zh": {
          "x": 398.474,
          "y": 568.375,
          "on": true
        },
        "ko": {
          "x": 389.467,
          "y": 568.375,
          "on": true
        }
      }
    },
    {
      "id": "centaurus",
      "x": 428.3044,
      "y": 289.9903,
      "distanceMly": 146.77,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "top",
      "sourceIndex": 3,
      "accretion": 1.3118033988749895,
      "goal": true,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 264.73,
          "y": 295.283,
          "on": true
        },
        "en": {
          "x": 295.118,
          "y": 295.283,
          "on": true
        },
        "zh": {
          "x": 308.578,
          "y": 295.283,
          "on": true
        },
        "ko": {
          "x": 272.345,
          "y": 295.283,
          "on": true
        }
      }
    },
    {
      "id": "hydra",
      "x": 513.7579,
      "y": 274.9997,
      "distanceMly": 163.08,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 4,
      "accretion": 2.4866025403784437,
      "goal": true,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 529.766,
          "y": 280.293,
          "on": true
        },
        "en": {
          "x": 529.766,
          "y": 280.293,
          "on": true
        },
        "zh": {
          "x": 529.766,
          "y": 280.293,
          "on": true
        },
        "ko": {
          "x": 529.766,
          "y": 280.293,
          "on": true
        }
      }
    },
    {
      "id": "attractor",
      "x": 360.0,
      "y": 375.0,
      "distanceMly": 221.79,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 5,
      "accretion": 0.2738612787525831,
      "goal": true,
      "dotRadius": 10.44,
      "labels": {
        "ja": {
          "x": 378.792,
          "y": 380.293,
          "on": true
        },
        "en": {
          "x": 378.792,
          "y": 380.293,
          "on": true
        },
        "zh": {
          "x": 378.792,
          "y": 380.293,
          "on": true
        },
        "ko": {
          "x": 378.792,
          "y": 380.293,
          "on": true
        }
      }
    },
    {
      "id": "pavo",
      "x": 340.0313,
      "y": 425.6008,
      "distanceMly": 212.0,
      "kind": "supercluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 6,
      "accretion": 0.823606797749979,
      "goal": true,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 357.431,
          "y": 430.894,
          "on": true
        },
        "en": {
          "x": 357.431,
          "y": 430.894,
          "on": true
        },
        "zh": {
          "x": 357.431,
          "y": 430.894,
          "on": true
        },
        "ko": {
          "x": 357.431,
          "y": 430.894,
          "on": true
        }
      }
    },
    {
      "id": "perseus",
      "x": 437.1731,
      "y": 708.2861,
      "distanceMly": 244.62,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 7,
      "accretion": 0.5,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 240.191,
          "y": 712.824,
          "on": true
        },
        "en": {
          "x": 257.327,
          "y": 712.824,
          "on": true
        },
        "zh": {
          "x": 310.083,
          "y": 712.824,
          "on": true
        },
        "ko": {
          "x": 228.313,
          "y": 689.476,
          "on": true
        }
      }
    },
    {
      "id": "coma",
      "x": 356.9453,
      "y": 113.792,
      "distanceMly": 326.16,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "top",
      "sourceIndex": 8,
      "accretion": 0.758113883008419,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 370.169,
          "y": 118.33,
          "on": true
        },
        "en": {
          "x": 370.169,
          "y": 118.33,
          "on": true
        },
        "zh": {
          "x": 370.169,
          "y": 118.33,
          "on": true
        },
        "ko": {
          "x": 370.169,
          "y": 118.33,
          "on": true
        }
      }
    },
    {
      "id": "hercules",
      "x": 213.3531,
      "y": 207.905,
      "distanceMly": 521.86,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "top",
      "sourceIndex": 9,
      "accretion": 1.7035533905932736,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 227.969,
          "y": 212.443,
          "on": true
        },
        "en": {
          "x": 227.969,
          "y": 212.443,
          "on": true
        },
        "zh": {
          "x": 227.969,
          "y": 212.443,
          "on": true
        },
        "ko": {
          "x": 227.969,
          "y": 212.443,
          "on": true
        }
      }
    },
    {
      "id": "shapley",
      "x": 399.2648,
      "y": 262.5983,
      "distanceMly": 684.94,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "top",
      "sourceIndex": 10,
      "accretion": 1.118033988749895,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 270.491,
          "y": 267.136,
          "on": true
        },
        "en": {
          "x": 266.997,
          "y": 267.136,
          "on": true
        },
        "zh": {
          "x": 295.547,
          "y": 267.136,
          "on": true
        },
        "ko": {
          "x": 299.069,
          "y": 267.136,
          "on": true
        }
      }
    },
    {
      "id": "horologium",
      "x": 464.2159,
      "y": 522.9682,
      "distanceMly": 848.02,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 11,
      "accretion": 1.4142135623730951,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 347.97,
          "y": 527.506,
          "on": true
        },
        "en": {
          "x": 312.669,
          "y": 527.506,
          "on": true
        },
        "zh": {
          "x": 360.498,
          "y": 527.506,
          "on": true
        },
        "ko": {
          "x": 352.494,
          "y": 527.506,
          "on": true
        }
      }
    },
    {
      "id": "borealis",
      "x": 233.4886,
      "y": 165.8677,
      "distanceMly": 978.48,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "top",
      "sourceIndex": 12,
      "accretion": 0.7071067811865476,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 243.824,
          "y": 150.995,
          "on": true
        },
        "en": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "zh": {
          "x": 248.105,
          "y": 170.406,
          "on": true
        },
        "ko": {
          "x": 243.824,
          "y": 150.995,
          "on": true
        }
      }
    },
    {
      "id": "ursa",
      "x": 350.9893,
      "y": 62.4423,
      "distanceMly": 880.63,
      "kind": "supercluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 13,
      "accretion": 1.1,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 365.605,
          "y": 66.98,
          "on": true
        },
        "en": {
          "x": 361.324,
          "y": 86.391,
          "on": true
        },
        "zh": {
          "x": 365.605,
          "y": 66.98,
          "on": true
        },
        "ko": {
          "x": 365.605,
          "y": 66.98,
          "on": true
        }
      }
    },
    {
      "id": "sloan",
      "x": 447.6721,
      "y": 173.0935,
      "distanceMly": 1011.1,
      "kind": "wall",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 14,
      "accretion": 2.1811388300841896,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 462.288,
          "y": 177.631,
          "on": true
        },
        "en": {
          "x": 462.288,
          "y": 177.631,
          "on": true
        },
        "zh": {
          "x": 462.288,
          "y": 177.631,
          "on": true
        },
        "ko": {
          "x": 462.288,
          "y": 177.631,
          "on": true
        }
      }
    },
    {
      "id": "cfa",
      "x": 302.4823,
      "y": 106.1545,
      "distanceMly": 391.39,
      "kind": "wall",
      "laniakea": false,
      "labelSide": "top",
      "sourceIndex": 15,
      "accretion": 0.7071067811865476,
      "goal": false,
      "dotRadius": 9.048,
      "labels": {
        "ja": {
          "x": 312.817,
          "y": 91.282,
          "on": true
        },
        "en": {
          "x": 258.105,
          "y": 134.384,
          "on": true
        },
        "zh": {
          "x": 274.169,
          "y": 87.001,
          "on": true
        },
        "ko": {
          "x": 275.171,
          "y": 87.001,
          "on": true
        }
      }
    },
    {
      "id": "a2399",
      "x": 193.9291,
      "y": 528.5527,
      "distanceMly": 815.4,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 16,
      "accretion": 0.1,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 207.153,
          "y": 533.091,
          "on": true
        },
        "en": {
          "x": 207.153,
          "y": 533.091,
          "on": true
        },
        "zh": {
          "x": 207.153,
          "y": 533.091,
          "on": true
        },
        "ko": {
          "x": 207.153,
          "y": 533.091,
          "on": true
        }
      }
    },
    {
      "id": "ophiuchus",
      "x": 255.9453,
      "y": 324.3402,
      "distanceMly": 391.39,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 17,
      "accretion": 1.358113883008419,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 271.953,
          "y": 328.878,
          "on": true
        },
        "en": {
          "x": 271.953,
          "y": 328.878,
          "on": true
        },
        "zh": {
          "x": 271.953,
          "y": 328.878,
          "on": true
        },
        "ko": {
          "x": 271.953,
          "y": 328.878,
          "on": true
        }
      }
    },
    {
      "id": "a400",
      "x": 461.4861,
      "y": 663.927,
      "distanceMly": 326.16,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 18,
      "accretion": 1.2866025403784438,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 374.444,
          "y": 668.465,
          "on": true
        },
        "en": {
          "x": 397.426,
          "y": 668.465,
          "on": true
        },
        "zh": {
          "x": 386.972,
          "y": 668.465,
          "on": true
        },
        "ko": {
          "x": 389.979,
          "y": 668.465,
          "on": true
        }
      }
    },
    {
      "id": "a2199",
      "x": 169.4416,
      "y": 187.3117,
      "distanceMly": 424.01,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 19,
      "accretion": 1.3,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 78.92,
          "y": 191.85,
          "on": true
        },
        "en": {
          "x": 101.916,
          "y": 191.85,
          "on": true
        },
        "zh": {
          "x": 91.448,
          "y": 191.85,
          "on": true
        },
        "ko": {
          "x": 94.469,
          "y": 191.85,
          "on": true
        }
      }
    },
    {
      "id": "a3376",
      "x": 553.3877,
      "y": 471.6218,
      "distanceMly": 636.01,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 20,
      "accretion": 0.85,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 566.612,
          "y": 476.16,
          "on": true
        },
        "en": {
          "x": 566.612,
          "y": 476.16,
          "on": true
        },
        "zh": {
          "x": 566.612,
          "y": 476.16,
          "on": true
        },
        "ko": {
          "x": 566.612,
          "y": 476.16,
          "on": true
        }
      }
    },
    {
      "id": "ngc5044",
      "x": 396.6955,
      "y": 219.2189,
      "distanceMly": 114.16,
      "kind": "group",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 21,
      "accretion": 0.6273861278752583,
      "goal": false,
      "dotRadius": 6.264,
      "labels": {
        "ja": {
          "x": 408.999,
          "y": 202.377,
          "on": true
        },
        "en": {
          "x": 408.999,
          "y": 202.377,
          "on": true
        },
        "zh": {
          "x": 408.999,
          "y": 202.377,
          "on": true
        },
        "ko": {
          "x": 408.999,
          "y": 202.377,
          "on": true
        }
      }
    },
    {
      "id": "eridanus",
      "x": 510.8272,
      "y": 595.3322,
      "distanceMly": 68.49,
      "kind": "group",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 22,
      "accretion": 2.427386127875258,
      "goal": false,
      "dotRadius": 6.264,
      "labels": {
        "ja": {
          "x": 379.269,
          "y": 599.87,
          "on": true
        },
        "en": {
          "x": 528.227,
          "y": 599.87,
          "on": true
        },
        "zh": {
          "x": 528.227,
          "y": 599.87,
          "on": true
        },
        "ko": {
          "x": 373.27,
          "y": 599.87,
          "on": true
        }
      }
    },
    {
      "id": "antlia",
      "x": 510.1198,
      "y": 299.2382,
      "distanceMly": 130.46,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right",
      "sourceIndex": 23,
      "accretion": 1.2316227766016838,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 465.569,
          "y": 331.644,
          "on": true
        },
        "en": {
          "x": 472.097,
          "y": 331.644,
          "on": true
        },
        "zh": {
          "x": 528.912,
          "y": 303.776,
          "on": true
        },
        "ko": {
          "x": 455.804,
          "y": 331.644,
          "on": true
        }
      }
    },
    {
      "id": "a2319",
      "x": 79.9081,
      "y": 309.9733,
      "distanceMly": 776.26,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 24,
      "accretion": 0.758113883008419,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 41.204,
          "y": 292.211,
          "on": true
        },
        "en": {
          "x": 52.701,
          "y": 292.211,
          "on": true
        },
        "zh": {
          "x": 47.468,
          "y": 292.211,
          "on": true
        },
        "ko": {
          "x": 48.971,
          "y": 292.211,
          "on": true
        }
      }
    },
    {
      "id": "a539",
      "x": 630.1992,
      "y": 522.3128,
      "distanceMly": 397.92,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 25,
      "accretion": 1.4366025403784437,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 544.076,
          "y": 526.851,
          "on": true
        },
        "en": {
          "x": 567.072,
          "y": 526.851,
          "on": true
        },
        "zh": {
          "x": 556.604,
          "y": 526.851,
          "on": true
        },
        "ko": {
          "x": 559.611,
          "y": 526.851,
          "on": true
        }
      }
    },
    {
      "id": "a2589",
      "x": 171.4432,
      "y": 595.4751,
      "distanceMly": 580.56,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 26,
      "accretion": 2.036602540378444,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 184.667,
          "y": 600.013,
          "on": true
        },
        "en": {
          "x": 184.667,
          "y": 600.013,
          "on": true
        },
        "zh": {
          "x": 184.667,
          "y": 600.013,
          "on": true
        },
        "ko": {
          "x": 184.667,
          "y": 600.013,
          "on": true
        }
      }
    },
    {
      "id": "a2256",
      "x": 123.1775,
      "y": 149.8584,
      "distanceMly": 815.4,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 27,
      "accretion": 1.6414213562373094,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "en": {
          "x": 132.528,
          "y": 135.97,
          "on": true
        },
        "zh": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        },
        "ko": {
          "x": -32.544,
          "y": -140.04,
          "on": false
        }
      }
    },
    {
      "id": "a2634",
      "x": 149.5344,
      "y": 597.8087,
      "distanceMly": 437.05,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "left",
      "sourceIndex": 28,
      "accretion": 1.2866025403784438,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 110.029,
          "y": 580.047,
          "on": true
        },
        "en": {
          "x": 121.527,
          "y": 580.047,
          "on": true
        },
        "zh": {
          "x": 116.293,
          "y": 580.047,
          "on": true
        },
        "ko": {
          "x": 117.804,
          "y": 580.047,
          "on": true
        }
      }
    },
    {
      "id": "a3744",
      "x": 229.9669,
      "y": 489.6046,
      "distanceMly": 531.64,
      "kind": "cluster",
      "laniakea": false,
      "labelSide": "right",
      "sourceIndex": 29,
      "accretion": 0.6866025403784438,
      "goal": false,
      "dotRadius": 7.656,
      "labels": {
        "ja": {
          "x": 243.191,
          "y": 494.143,
          "on": true
        },
        "en": {
          "x": 243.191,
          "y": 494.143,
          "on": true
        },
        "zh": {
          "x": 243.191,
          "y": 494.143,
          "on": true
        },
        "ko": {
          "x": 243.191,
          "y": 494.143,
          "on": true
        }
      }
    }
  ],
  "edges": [
    {
      "id": "a2199|a2256",
      "ends": [
        "a2199",
        "a2256"
      ],
      "sourceId": "a2199",
      "targetId": "a2256",
      "sourceIndex": 0,
      "lengthMly": 556.49,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.0481992842455852,
      "crystalCost": 3,
      "baseCapacity": 2,
      "path": [
        [
          169.4416,
          187.3117
        ],
        [
          161.5428,
          180.2488
        ],
        [
          154.0733,
          173.7032
        ],
        [
          147.0401,
          167.7019
        ],
        [
          140.4455,
          162.2754
        ],
        [
          134.284,
          157.4596
        ],
        [
          128.5394,
          153.2996
        ],
        [
          123.1775,
          149.8584
        ]
      ],
      "voids": [
        "bootes"
      ]
    },
    {
      "id": "a2199|hercules",
      "ends": [
        "a2199",
        "hercules"
      ],
      "sourceId": "a2199",
      "targetId": "hercules",
      "sourceIndex": 1,
      "lengthMly": 200.53,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8254759650140171,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          169.4416,
          187.3117
        ],
        [
          180.2534,
          191.3547
        ],
        [
          191.1703,
          196.176
        ],
        [
          202.2024,
          201.711
        ],
        [
          213.3531,
          207.905
        ]
      ],
      "voids": [
        "bootes"
      ]
    },
    {
      "id": "a2256|a2319",
      "ends": [
        "a2256",
        "a2319"
      ],
      "sourceId": "a2256",
      "targetId": "a2319",
      "sourceIndex": 2,
      "lengthMly": 508.24,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.0180088074324192,
      "crystalCost": 3,
      "baseCapacity": 2.5,
      "path": [
        [
          123.1775,
          149.8584
        ],
        [
          105.4258,
          175.6073
        ],
        [
          91.5777,
          202.6706
        ],
        [
          82.6398,
          227.9846
        ],
        [
          77.713,
          251.2506
        ],
        [
          75.9943,
          272.5646
        ],
        [
          76.878,
          292.0822
        ],
        [
          79.9081,
          309.9733
        ]
      ],
      "voids": [
        "dipole"
      ]
    },
    {
      "id": "a2256|a2634",
      "ends": [
        "a2256",
        "a2634"
      ],
      "sourceId": "a2634",
      "targetId": "a2256",
      "sourceIndex": 3,
      "lengthMly": 746.41,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.1670380985647872,
      "crystalCost": 4,
      "baseCapacity": 2,
      "path": [
        [
          149.5344,
          597.8087
        ],
        [
          125.323,
          580.8797
        ],
        [
          101.1467,
          558.2206
        ],
        [
          79.4561,
          531.1393
        ],
        [
          61.627,
          501.3694
        ],
        [
          47.7499,
          469.5621
        ],
        [
          37.8741,
          436.2921
        ],
        [
          32.0193,
          402.0832
        ],
        [
          30.178,
          367.4257
        ],
        [
          32.316,
          332.7846
        ],
        [
          38.3711,
          298.6096
        ],
        [
          48.253,
          265.3387
        ],
        [
          61.8411,
          233.4024
        ],
        [
          78.9852,
          203.2255
        ],
        [
          99.5031,
          175.2333
        ],
        [
          123.1775,
          149.8584
        ]
      ],
      "voids": [
        "dipole"
      ]
    },
    {
      "id": "a2256|ursa",
      "ends": [
        "a2256",
        "ursa"
      ],
      "sourceId": "a2256",
      "targetId": "ursa",
      "sourceIndex": 4,
      "lengthMly": 497.25,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.0111315985757108,
      "crystalCost": 3,
      "baseCapacity": 2.5,
      "path": [
        [
          123.1775,
          149.8584
        ],
        [
          146.2317,
          128.3176
        ],
        [
          171.436,
          109.3383
        ],
        [
          198.5255,
          93.1639
        ],
        [
          227.2118,
          80.0297
        ],
        [
          257.1791,
          70.1652
        ],
        [
          288.0775,
          63.7966
        ],
        [
          319.5123,
          61.1492
        ],
        [
          350.9893,
          62.4423
        ]
      ],
      "voids": [
        "bootes"
      ]
    },
    {
      "id": "a2319|a2589",
      "ends": [
        "a2319",
        "a2589"
      ],
      "sourceId": "a2589",
      "targetId": "a2319",
      "sourceIndex": 5,
      "lengthMly": 674.42,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.1219930579480886,
      "crystalCost": 3,
      "baseCapacity": 2,
      "path": [
        [
          171.4432,
          595.4751
        ],
        [
          147.6116,
          575.1381
        ],
        [
          126.0562,
          551.6018
        ],
        [
          107.3172,
          525.2271
        ],
        [
          91.8688,
          496.4964
        ],
        [
          80.0849,
          465.9937
        ],
        [
          72.2123,
          434.3724
        ],
        [
          68.3565,
          402.3157
        ],
        [
          68.481,
          370.4949
        ],
        [
          72.4214,
          339.5326
        ],
        [
          79.9081,
          309.9733
        ]
      ],
      "voids": [
        "local-void",
        "microscopium",
        "dipole"
      ]
    },
    {
      "id": "a2319|hercules",
      "ends": [
        "a2319",
        "hercules"
      ],
      "sourceId": "a2319",
      "targetId": "hercules",
      "sourceIndex": 6,
      "lengthMly": 571.83,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.0578013609238073,
      "crystalCost": 3,
      "baseCapacity": 2,
      "path": [
        [
          79.9081,
          309.9733
        ],
        [
          92.7152,
          288.625
        ],
        [
          107.189,
          270.053
        ],
        [
          122.9762,
          254.0928
        ],
        [
          139.7933,
          240.5763
        ],
        [
          157.4115,
          229.3423
        ],
        [
          175.6437,
          220.2411
        ],
        [
          194.3347,
          213.1363
        ],
        [
          213.3531,
          207.905
        ]
      ],
      "voids": [
        "local-void",
        "microscopium"
      ]
    },
    {
      "id": "a2399|a2589",
      "ends": [
        "a2399",
        "a2589"
      ],
      "sourceId": "a2589",
      "targetId": "a2399",
      "sourceIndex": 7,
      "lengthMly": 451.45,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9824794453753001,
      "crystalCost": 2,
      "baseCapacity": 2.5,
      "path": [
        [
          171.4432,
          595.4751
        ],
        [
          172.9242,
          584.5515
        ],
        [
          175.443,
          573.5694
        ],
        [
          178.8851,
          562.4954
        ],
        [
          183.1603,
          551.308
        ],
        [
          188.1953,
          539.9954
        ],
        [
          193.9291,
          528.5527
        ]
      ],
      "voids": [
        "local-void",
        "sculptor",
        "microscopium"
      ]
    },
    {
      "id": "a2399|a3744",
      "ends": [
        "a2399",
        "a3744"
      ],
      "sourceId": "a3744",
      "targetId": "a2399",
      "sourceIndex": 8,
      "lengthMly": 374.33,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9342190796515932,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          229.9669,
          489.6046
        ],
        [
          220.4028,
          499.6893
        ],
        [
          211.1917,
          509.553
        ],
        [
          202.3587,
          519.1792
        ],
        [
          193.9291,
          528.5527
        ]
      ],
      "voids": [
        "local-void",
        "sculptor",
        "microscopium"
      ]
    },
    {
      "id": "a2589|a2634",
      "ends": [
        "a2589",
        "a2634"
      ],
      "sourceId": "a2589",
      "targetId": "a2634",
      "sourceIndex": 9,
      "lengthMly": 172.01,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8076292989366389,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          171.4432,
          595.4751
        ],
        [
          160.6318,
          597.33
        ],
        [
          149.5344,
          597.8087
        ]
      ],
      "voids": [
        "sculptor",
        "dipole"
      ]
    },
    {
      "id": "a2634|fornax",
      "ends": [
        "a2634",
        "fornax"
      ],
      "sourceId": "a2634",
      "targetId": "fornax",
      "sourceIndex": 10,
      "lengthMly": 435.47,
      "watershed": true,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9724773718217453,
      "crystalCost": 2,
      "baseCapacity": 0,
      "path": [
        [
          149.5344,
          597.8087
        ],
        [
          175.6595,
          617.6111
        ],
        [
          204.0419,
          634.0129
        ],
        [
          233.7762,
          646.4996
        ],
        [
          263.4096,
          654.7579
        ],
        [
          292.3571,
          659.0865
        ],
        [
          320.1871,
          659.8532
        ],
        [
          346.5904,
          657.4473
        ],
        [
          371.3594,
          652.2512
        ],
        [
          394.3658,
          644.624
        ],
        [
          415.5405,
          634.8932
        ],
        [
          434.8568,
          623.352
        ],
        [
          452.3173,
          610.2599
        ],
        [
          467.9441,
          595.8461
        ],
        [
          481.771,
          580.3123
        ],
        [
          493.8395,
          563.8373
        ]
      ],
      "voids": [
        "sculptor"
      ]
    },
    {
      "id": "a2634|perseus",
      "ends": [
        "a2634",
        "perseus"
      ],
      "sourceId": "a2634",
      "targetId": "perseus",
      "sourceIndex": 11,
      "lengthMly": 324.51,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9030504787990618,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          149.5344,
          597.8087
        ],
        [
          157.0892,
          614.386
        ],
        [
          168.512,
          631.8106
        ],
        [
          185.0399,
          650.1506
        ],
        [
          208.5223,
          669.2664
        ],
        [
          237.8221,
          686.5576
        ],
        [
          269.216,
          699.6971
        ],
        [
          301.9932,
          708.8809
        ],
        [
          335.6042,
          714.2382
        ],
        [
          369.6061,
          715.8674
        ],
        [
          403.59,
          713.8532
        ],
        [
          437.1731,
          708.2861
        ]
      ],
      "voids": []
    },
    {
      "id": "a3376|a539",
      "ends": [
        "a3376",
        "a539"
      ],
      "sourceId": "a539",
      "targetId": "a3376",
      "sourceIndex": 12,
      "lengthMly": 470.47,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9943807004460515,
      "crystalCost": 2,
      "baseCapacity": 2.5,
      "path": [
        [
          630.1992,
          522.3128
        ],
        [
          623.237,
          516.6239
        ],
        [
          615.4296,
          510.7915
        ],
        [
          606.8288,
          504.7795
        ],
        [
          597.4796,
          498.5677
        ],
        [
          587.4227,
          492.1461
        ],
        [
          576.6967,
          485.5121
        ],
        [
          565.3393,
          478.6684
        ],
        [
          553.3877,
          471.6218
        ]
      ],
      "voids": []
    },
    {
      "id": "a3376|horologium",
      "ends": [
        "a3376",
        "horologium"
      ],
      "sourceId": "a3376",
      "targetId": "horologium",
      "sourceIndex": 13,
      "lengthMly": 434.84,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9720822904653512,
      "crystalCost": 2,
      "baseCapacity": 2.5,
      "path": [
        [
          553.3877,
          471.6218
        ],
        [
          537.2412,
          484.9436
        ],
        [
          520.1164,
          496.7316
        ],
        [
          502.1519,
          506.9926
        ],
        [
          483.4775,
          515.7351
        ],
        [
          464.2159,
          522.9682
        ]
      ],
      "voids": []
    },
    {
      "id": "a3744|ophiuchus",
      "ends": [
        "a3744",
        "ophiuchus"
      ],
      "sourceId": "a3744",
      "targetId": "ophiuchus",
      "sourceIndex": 14,
      "lengthMly": 430.92,
      "watershed": true,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9696337051436514,
      "crystalCost": 2,
      "baseCapacity": 0,
      "path": [
        [
          229.9669,
          489.6046
        ],
        [
          228.6851,
          471.2126
        ],
        [
          228.5272,
          452.6735
        ],
        [
          229.4538,
          434.0553
        ],
        [
          231.4286,
          415.4243
        ],
        [
          234.4187,
          396.8456
        ],
        [
          238.3933,
          378.3839
        ],
        [
          243.3237,
          360.103
        ],
        [
          249.1829,
          342.0671
        ],
        [
          255.9453,
          324.3402
        ]
      ],
      "voids": [
        "local-void",
        "capricornus"
      ]
    },
    {
      "id": "a3744|pavo",
      "ends": [
        "a3744",
        "pavo"
      ],
      "sourceId": "a3744",
      "targetId": "pavo",
      "sourceIndex": 15,
      "lengthMly": 407.46,
      "watershed": true,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9549504759251495,
      "crystalCost": 2,
      "baseCapacity": 0,
      "path": [
        [
          229.9669,
          489.6046
        ],
        [
          243.3325,
          482.8851
        ],
        [
          256.8648,
          475.7448
        ],
        [
          270.538,
          468.2124
        ],
        [
          284.3251,
          460.3153
        ],
        [
          298.1976,
          452.0801
        ],
        [
          312.1263,
          443.5325
        ],
        [
          326.0812,
          434.6978
        ],
        [
          340.0313,
          425.6008
        ]
      ],
      "voids": [
        "sculptor",
        "microscopium",
        "capricornus"
      ]
    },
    {
      "id": "a400|a539",
      "ends": [
        "a400",
        "a539"
      ],
      "sourceId": "a400",
      "targetId": "a539",
      "sourceIndex": 16,
      "lengthMly": 226.53,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8417403653145988,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          461.4861,
          663.927
        ],
        [
          491.9591,
          653.0392
        ],
        [
          520.9146,
          638.5898
        ],
        [
          547.9614,
          620.8219
        ],
        [
          572.7373,
          600.0039
        ],
        [
          594.9062,
          576.4291
        ],
        [
          614.1562,
          550.4165
        ],
        [
          630.1992,
          522.3128
        ]
      ],
      "voids": [
        "taurus"
      ]
    },
    {
      "id": "a400|perseus",
      "ends": [
        "a400",
        "perseus"
      ],
      "sourceId": "a400",
      "targetId": "perseus",
      "sourceIndex": 17,
      "lengthMly": 191.73,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8199664554977101,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          461.4861,
          663.927
        ],
        [
          461.4896,
          672.5651
        ],
        [
          460.5604,
          680.5899
        ],
        [
          458.4171,
          688.0487
        ],
        [
          454.5774,
          695.0286
        ],
        [
          448.1366,
          701.6849
        ],
        [
          437.1731,
          708.2861
        ]
      ],
      "voids": [
        "taurus"
      ]
    },
    {
      "id": "a539|perseus",
      "ends": [
        "a539",
        "perseus"
      ],
      "sourceId": "a539",
      "targetId": "perseus",
      "sourceIndex": 18,
      "lengthMly": 277.94,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8739107332196002,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          630.1992,
          522.3128
        ],
        [
          628.4944,
          539.3282
        ],
        [
          623.6704,
          558.2416
        ],
        [
          614.6848,
          579.5109
        ],
        [
          599.9034,
          603.6322
        ],
        [
          578.8629,
          628.7632
        ],
        [
          554.5469,
          650.9133
        ],
        [
          527.7392,
          669.9772
        ],
        [
          498.9643,
          685.923
        ],
        [
          468.6522,
          698.7065
        ],
        [
          437.1731,
          708.2861
        ]
      ],
      "voids": [
        "taurus"
      ]
    },
    {
      "id": "antlia|centaurus",
      "ends": [
        "antlia",
        "centaurus"
      ],
      "sourceId": "antlia",
      "targetId": "centaurus",
      "sourceIndex": 19,
      "lengthMly": 67.83,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7424444857078721,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          510.1198,
          299.2382
        ],
        [
          494.3013,
          296.0803
        ],
        [
          478.1635,
          293.5957
        ],
        [
          461.7537,
          291.7638
        ],
        [
          445.1186,
          290.5671
        ],
        [
          428.3044,
          289.9903
        ]
      ],
      "voids": []
    },
    {
      "id": "antlia|eridanus",
      "ends": [
        "antlia",
        "eridanus"
      ],
      "sourceId": "eridanus",
      "targetId": "antlia",
      "sourceIndex": 20,
      "lengthMly": 146.39,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7915987250666553,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          510.8272,
          595.3322
        ],
        [
          525.4045,
          576.2978
        ],
        [
          537.3949,
          556.4281
        ],
        [
          546.9189,
          535.9687
        ],
        [
          554.1007,
          515.1279
        ],
        [
          559.0628,
          494.084
        ],
        [
          561.924,
          472.991
        ],
        [
          562.7977,
          451.9832
        ],
        [
          561.7918,
          431.1796
        ],
        [
          559.0083,
          410.6868
        ],
        [
          554.5444,
          390.602
        ],
        [
          548.4921,
          371.0144
        ],
        [
          540.9399,
          352.0074
        ],
        [
          531.9727,
          333.6597
        ],
        [
          521.6726,
          316.046
        ],
        [
          510.1198,
          299.2382
        ]
      ],
      "voids": []
    },
    {
      "id": "antlia|fornax",
      "ends": [
        "antlia",
        "fornax"
      ],
      "sourceId": "fornax",
      "targetId": "antlia",
      "sourceIndex": 21,
      "lengthMly": 134.55,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7841898082820402,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          493.8395,
          563.8373
        ],
        [
          505.0868,
          546.599
        ],
        [
          514.6392,
          528.6394
        ],
        [
          522.5307,
          510.0971
        ],
        [
          528.797,
          491.0996
        ],
        [
          533.4744,
          471.7652
        ],
        [
          536.5996,
          452.2048
        ],
        [
          538.2093,
          432.5226
        ],
        [
          538.3403,
          412.818
        ],
        [
          537.0289,
          393.1859
        ],
        [
          534.3118,
          373.7181
        ],
        [
          530.2255,
          354.5034
        ],
        [
          524.8065,
          335.6285
        ],
        [
          518.0921,
          317.1788
        ],
        [
          510.1198,
          299.2382
        ]
      ],
      "voids": []
    },
    {
      "id": "antlia|hydra",
      "ends": [
        "antlia",
        "hydra"
      ],
      "sourceId": "hydra",
      "targetId": "antlia",
      "sourceIndex": 22,
      "lengthMly": 38.42,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7240372963003184,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          513.7579,
          274.9997
        ],
        [
          512.2033,
          287.1311
        ],
        [
          510.1198,
          299.2382
        ]
      ],
      "voids": []
    },
    {
      "id": "antlia|local",
      "ends": [
        "antlia",
        "local"
      ],
      "sourceId": "local",
      "targetId": "antlia",
      "sourceIndex": 23,
      "lengthMly": 130.46,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.781632653061231,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [],
      "voids": []
    },
    {
      "id": "antlia|ngc5044",
      "ends": [
        "antlia",
        "ngc5044"
      ],
      "sourceId": "antlia",
      "targetId": "ngc5044",
      "sourceIndex": 24,
      "lengthMly": 87.47,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7547312016422992,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          510.1198,
          299.2382
        ],
        [
          496.4528,
          284.6316
        ],
        [
          481.8059,
          271.0015
        ],
        [
          466.2605,
          258.3975
        ],
        [
          449.897,
          246.8689
        ],
        [
          432.7953,
          236.464
        ],
        [
          415.0348,
          227.2313
        ],
        [
          396.6955,
          219.2189
        ]
      ],
      "voids": []
    },
    {
      "id": "antlia|virgo",
      "ends": [
        "antlia",
        "virgo"
      ],
      "sourceId": "virgo",
      "targetId": "antlia",
      "sourceIndex": 25,
      "lengthMly": 109.47,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7684995153503922,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          407.4144,
          143.4981
        ],
        [
          423.4131,
          155.0805
        ],
        [
          438.1248,
          167.868
        ],
        [
          451.5519,
          181.7244
        ],
        [
          463.6991,
          196.5254
        ],
        [
          474.5732,
          212.1565
        ],
        [
          484.1817,
          228.511
        ],
        [
          492.5326,
          245.4889
        ],
        [
          499.6339,
          262.9956
        ],
        [
          505.4936,
          280.9409
        ],
        [
          510.1198,
          299.2382
        ]
      ],
      "voids": []
    },
    {
      "id": "borealis|hercules",
      "ends": [
        "borealis",
        "hercules"
      ],
      "sourceId": "hercules",
      "targetId": "borealis",
      "sourceIndex": 26,
      "lengthMly": 488.9,
      "watershed": false,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.005911225338501,
      "crystalCost": 2,
      "baseCapacity": 2.5,
      "path": [
        [
          213.3531,
          207.905
        ],
        [
          218.94,
          193.5539
        ],
        [
          225.6344,
          179.5195
        ],
        [
          233.4886,
          165.8677
        ]
      ],
      "voids": []
    },
    {
      "id": "centaurus|hydra",
      "ends": [
        "centaurus",
        "hydra"
      ],
      "sourceId": "hydra",
      "targetId": "centaurus",
      "sourceIndex": 27,
      "lengthMly": 82.41,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7515656015184093,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          513.7579,
          274.9997
        ],
        [
          499.8897,
          276.2961
        ],
        [
          485.8366,
          278.1043
        ],
        [
          471.6246,
          280.3993
        ],
        [
          457.2805,
          283.1588
        ],
        [
          442.8312,
          286.3621
        ],
        [
          428.3044,
          289.9903
        ]
      ],
      "voids": []
    },
    {
      "id": "centaurus|ngc5044",
      "ends": [
        "centaurus",
        "ngc5044"
      ],
      "sourceId": "ngc5044",
      "targetId": "centaurus",
      "sourceIndex": 28,
      "lengthMly": 65.86,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7412068629212194,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          396.6955,
          219.2189
        ],
        [
          404.0201,
          232.6033
        ],
        [
          410.8419,
          246.414
        ],
        [
          417.163,
          260.6091
        ],
        [
          422.9842,
          275.1478
        ],
        [
          428.3044,
          289.9903
        ]
      ],
      "voids": []
    },
    {
      "id": "attractor|centaurus",
      "ends": [
        "attractor",
        "centaurus"
      ],
      "sourceId": "centaurus",
      "targetId": "attractor",
      "sourceIndex": 29,
      "lengthMly": 135.7,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": true,
      "requiresGa": true,
      "lengthFactor": 0.7849072823234136,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          428.3044,
          289.9903
        ],
        [
          418.8118,
          301.8045
        ],
        [
          409.1972,
          313.7705
        ],
        [
          399.4807,
          325.8634
        ],
        [
          389.6824,
          338.0581
        ],
        [
          379.8225,
          350.3295
        ],
        [
          369.9215,
          362.6519
        ],
        [
          360.0,
          375.0
        ]
      ],
      "voids": [],
      "strandLimit": 2
    },
    {
      "id": "centaurus|pavo",
      "ends": [
        "centaurus",
        "pavo"
      ],
      "sourceId": "centaurus",
      "targetId": "pavo",
      "sourceIndex": 30,
      "lengthMly": 172.76,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8080947524479472,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          428.3044,
          289.9903
        ],
        [
          419.1222,
          304.8232
        ],
        [
          409.7183,
          319.8092
        ],
        [
          400.1208,
          334.9088
        ],
        [
          390.3576,
          350.0815
        ],
        [
          380.4568,
          365.2864
        ],
        [
          370.4462,
          380.4824
        ],
        [
          360.3534,
          395.6279
        ],
        [
          350.2061,
          410.6813
        ],
        [
          340.0313,
          425.6008
        ]
      ],
      "voids": []
    },
    {
      "id": "centaurus|virgo",
      "ends": [
        "centaurus",
        "virgo"
      ],
      "sourceId": "virgo",
      "targetId": "centaurus",
      "sourceIndex": 31,
      "lengthMly": 122.94,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7769243908786607,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          407.4144,
          143.4981
        ],
        [
          412.6234,
          157.8001
        ],
        [
          416.9963,
          172.7239
        ],
        [
          420.5969,
          188.2118
        ],
        [
          423.4764,
          204.2091
        ],
        [
          425.6767,
          220.6623
        ],
        [
          427.2327,
          237.5191
        ],
        [
          428.1733,
          254.7275
        ],
        [
          428.5235,
          272.2352
        ],
        [
          428.3044,
          289.9903
        ]
      ],
      "voids": []
    },
    {
      "id": "cfa|coma",
      "ends": [
        "cfa",
        "coma"
      ],
      "sourceId": "coma",
      "targetId": "cfa",
      "sourceIndex": 32,
      "lengthMly": 105.11,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7657692436455503,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          356.9453,
          113.792
        ],
        [
          339.5284,
          109.7937
        ],
        [
          321.355,
          107.2054
        ],
        [
          302.4823,
          106.1545
        ]
      ],
      "voids": []
    },
    {
      "id": "cfa|hercules",
      "ends": [
        "cfa",
        "hercules"
      ],
      "sourceId": "hercules",
      "targetId": "cfa",
      "sourceIndex": 33,
      "lengthMly": 323.42,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9023653810581129,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          213.3531,
          207.905
        ],
        [
          221.047,
          191.0839
        ],
        [
          230.2952,
          174.79
        ],
        [
          241.1692,
          159.1435
        ],
        [
          253.7453,
          144.2823
        ],
        [
          268.103,
          130.3664
        ],
        [
          284.3228,
          117.5834
        ],
        [
          302.4823,
          106.1545
        ]
      ],
      "voids": [
        "bootes"
      ]
    },
    {
      "id": "cfa|ursa",
      "ends": [
        "cfa",
        "ursa"
      ],
      "sourceId": "ursa",
      "targetId": "cfa",
      "sourceIndex": 34,
      "lengthMly": 552.71,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.045834099594434,
      "crystalCost": 3,
      "baseCapacity": 2,
      "path": [
        [
          350.9893,
          62.4423
        ],
        [
          337.936,
          69.5504
        ],
        [
          326.8543,
          77.6091
        ],
        [
          317.4105,
          86.4626
        ],
        [
          309.3514,
          96.0035
        ],
        [
          302.4823,
          106.1545
        ]
      ],
      "voids": [
        "bootes"
      ]
    },
    {
      "id": "coma|ngc5044",
      "ends": [
        "coma",
        "ngc5044"
      ],
      "sourceId": "coma",
      "targetId": "ngc5044",
      "sourceIndex": 35,
      "lengthMly": 257.51,
      "watershed": true,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8611259529400507,
      "crystalCost": 2,
      "baseCapacity": 0,
      "path": [
        [
          356.9453,
          113.792
        ],
        [
          363.8805,
          124.8048
        ],
        [
          370.1499,
          136.5384
        ],
        [
          375.8208,
          148.9364
        ],
        [
          380.9457,
          161.9482
        ],
        [
          385.5659,
          175.5266
        ],
        [
          389.7144,
          189.6266
        ],
        [
          393.4173,
          204.2049
        ],
        [
          396.6955,
          219.2189
        ]
      ],
      "voids": []
    },
    {
      "id": "eridanus|fornax",
      "ends": [
        "eridanus",
        "fornax"
      ],
      "sourceId": "eridanus",
      "targetId": "fornax",
      "sourceIndex": 36,
      "lengthMly": 19.87,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7124344889729755,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          510.8272,
          595.3322
        ],
        [
          505.6294,
          585.2556
        ],
        [
          499.9563,
          574.7525
        ],
        [
          493.8395,
          563.8373
        ]
      ],
      "voids": []
    },
    {
      "id": "eridanus|local",
      "ends": [
        "eridanus",
        "local"
      ],
      "sourceId": "eridanus",
      "targetId": "local",
      "sourceIndex": 37,
      "lengthMly": 68.49,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7428571428571515,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [],
      "voids": []
    },
    {
      "id": "eridanus|virgo",
      "ends": [
        "eridanus",
        "virgo"
      ],
      "sourceId": "eridanus",
      "targetId": "virgo",
      "sourceIndex": 38,
      "lengthMly": 112.77,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7705606692020126,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          510.8272,
          595.3322
        ],
        [
          533.1462,
          579.0853
        ],
        [
          553.5962,
          560.3959
        ],
        [
          571.8795,
          539.5054
        ],
        [
          587.7338,
          516.6971
        ],
        [
          600.9398,
          492.2895
        ],
        [
          611.326,
          466.6277
        ],
        [
          618.7728,
          440.0751
        ],
        [
          623.2138,
          413.003
        ],
        [
          624.6353,
          385.782
        ],
        [
          623.0739,
          358.7729
        ],
        [
          618.6125,
          332.3193
        ],
        [
          611.3749,
          306.7413
        ],
        [
          601.5202,
          282.3307
        ],
        [
          589.2366,
          259.348
        ],
        [
          574.7344,
          238.0201
        ],
        [
          558.2411,
          218.54
        ],
        [
          539.9951,
          201.0674
        ],
        [
          520.2412,
          185.7295
        ],
        [
          499.2265,
          172.6228
        ],
        [
          477.1974,
          161.8158
        ],
        [
          454.3959,
          153.3506
        ],
        [
          431.0586,
          147.2456
        ],
        [
          407.4144,
          143.4981
        ]
      ],
      "voids": []
    },
    {
      "id": "fornax|local",
      "ends": [
        "fornax",
        "local"
      ],
      "sourceId": "fornax",
      "targetId": "local",
      "sourceIndex": 39,
      "lengthMly": 65.23,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7408163265306237,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [],
      "voids": []
    },
    {
      "id": "fornax|ngc5044",
      "ends": [
        "fornax",
        "ngc5044"
      ],
      "sourceId": "fornax",
      "targetId": "ngc5044",
      "sourceIndex": 40,
      "lengthMly": 155.85,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7975180746176004,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          493.8395,
          563.8373
        ],
        [
          501.0095,
          546.0923
        ],
        [
          506.5459,
          527.9218
        ],
        [
          510.5356,
          509.4273
        ],
        [
          513.0561,
          490.7001
        ],
        [
          514.1768,
          471.8246
        ],
        [
          513.9599,
          452.8792
        ],
        [
          512.4625,
          433.9387
        ],
        [
          509.7368,
          415.0745
        ],
        [
          505.8312,
          396.3564
        ],
        [
          500.7912,
          377.852
        ],
        [
          494.6597,
          359.6284
        ],
        [
          487.4777,
          341.7517
        ],
        [
          479.2845,
          324.2878
        ],
        [
          470.1181,
          307.3027
        ],
        [
          460.0155,
          290.8626
        ],
        [
          449.0126,
          275.0343
        ],
        [
          437.1447,
          259.8857
        ],
        [
          424.4466,
          245.4858
        ],
        [
          410.9523,
          231.9058
        ],
        [
          396.6955,
          219.2189
        ]
      ],
      "voids": []
    },
    {
      "id": "fornax|pavo",
      "ends": [
        "fornax",
        "pavo"
      ],
      "sourceId": "fornax",
      "targetId": "pavo",
      "sourceIndex": 41,
      "lengthMly": 203.79,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8275144241118498,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          493.8395,
          563.8373
        ],
        [
          481.6008,
          556.8846
        ],
        [
          469.3932,
          549.1346
        ],
        [
          457.2177,
          540.6474
        ],
        [
          445.0798,
          531.4772
        ],
        [
          432.9896,
          521.6735
        ],
        [
          420.96,
          511.2826
        ],
        [
          409.007,
          500.3483
        ],
        [
          397.1487,
          488.9125
        ],
        [
          385.4053,
          477.0159
        ],
        [
          373.7984,
          464.6981
        ],
        [
          362.3508,
          451.9976
        ],
        [
          351.0868,
          438.9527
        ],
        [
          340.0313,
          425.6008
        ]
      ],
      "voids": [
        "sculptor"
      ]
    },
    {
      "id": "hercules|ophiuchus",
      "ends": [
        "hercules",
        "ophiuchus"
      ],
      "sourceId": "hercules",
      "targetId": "ophiuchus",
      "sourceIndex": 42,
      "lengthMly": 367.18,
      "watershed": true,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.9297457297268386,
      "crystalCost": 2,
      "baseCapacity": 0,
      "path": [
        [
          213.3531,
          207.905
        ],
        [
          216.1367,
          222.1862
        ],
        [
          219.7475,
          236.5915
        ],
        [
          224.1274,
          251.1003
        ],
        [
          229.2256,
          265.6901
        ],
        [
          234.9964,
          280.336
        ],
        [
          241.3984,
          295.0119
        ],
        [
          248.3932,
          309.6896
        ],
        [
          255.9453,
          324.3402
        ]
      ],
      "voids": [
        "local-void",
        "microscopium"
      ]
    },
    {
      "id": "hydra|ngc5044",
      "ends": [
        "hydra",
        "ngc5044"
      ],
      "sourceId": "hydra",
      "targetId": "ngc5044",
      "sourceIndex": 43,
      "lengthMly": 101.91,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7637674941206133,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          513.7579,
          274.9997
        ],
        [
          498.8049,
          263.7623
        ],
        [
          483.1292,
          253.585
        ],
        [
          466.8123,
          244.4861
        ],
        [
          449.9335,
          236.4835
        ],
        [
          432.5702,
          229.5939
        ],
        [
          414.799,
          223.8337
        ],
        [
          396.6955,
          219.2189
        ]
      ],
      "voids": []
    },
    {
      "id": "attractor|hydra",
      "ends": [
        "attractor",
        "hydra"
      ],
      "sourceId": "hydra",
      "targetId": "attractor",
      "sourceIndex": 44,
      "lengthMly": 208.89,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": true,
      "requiresGa": true,
      "lengthFactor": 0.8307071211883412,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          513.7579,
          274.9997
        ],
        [
          501.0557,
          283.2608
        ],
        [
          487.9944,
          291.7556
        ],
        [
          474.6072,
          300.4623
        ],
        [
          460.9281,
          309.3589
        ],
        [
          446.992,
          318.4226
        ],
        [
          432.8344,
          327.6303
        ],
        [
          418.4913,
          336.9587
        ],
        [
          403.9993,
          346.3839
        ],
        [
          389.3953,
          355.882
        ],
        [
          374.7164,
          365.4289
        ],
        [
          360.0,
          375.0
        ]
      ],
      "voids": [],
      "strandLimit": 2
    },
    {
      "id": "hydra|virgo",
      "ends": [
        "hydra",
        "virgo"
      ],
      "sourceId": "virgo",
      "targetId": "hydra",
      "sourceIndex": 45,
      "lengthMly": 133.7,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7836545979917099,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          407.4144,
          143.4981
        ],
        [
          424.1548,
          154.1791
        ],
        [
          439.6943,
          166.1197
        ],
        [
          454.0131,
          179.1893
        ],
        [
          467.0973,
          193.2664
        ],
        [
          478.9371,
          208.2373
        ],
        [
          489.526,
          223.9949
        ],
        [
          498.8602,
          240.4381
        ],
        [
          506.9377,
          257.4705
        ],
        [
          513.7579,
          274.9997
        ]
      ],
      "voids": []
    },
    {
      "id": "local|ngc5044",
      "ends": [
        "local",
        "ngc5044"
      ],
      "sourceId": "local",
      "targetId": "ngc5044",
      "sourceIndex": 46,
      "lengthMly": 114.16,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7714285714285802,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [],
      "voids": []
    },
    {
      "id": "local|perseus",
      "ends": [
        "local",
        "perseus"
      ],
      "sourceId": "perseus",
      "targetId": "local",
      "sourceIndex": 47,
      "lengthMly": 244.62,
      "watershed": true,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8530612244897599,
      "crystalCost": 1,
      "baseCapacity": 0,
      "path": [],
      "voids": []
    },
    {
      "id": "local|virgo",
      "ends": [
        "local",
        "virgo"
      ],
      "sourceId": "local",
      "targetId": "virgo",
      "sourceIndex": 48,
      "lengthMly": 53.82,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7336734693877627,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [],
      "voids": []
    },
    {
      "id": "ngc5044|virgo",
      "ends": [
        "ngc5044",
        "virgo"
      ],
      "sourceId": "virgo",
      "targetId": "ngc5044",
      "sourceIndex": 49,
      "lengthMly": 73.32,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.7458760748203225,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          407.4144,
          143.4981
        ],
        [
          406.0064,
          155.1244
        ],
        [
          404.4336,
          167.18
        ],
        [
          402.707,
          179.6418
        ],
        [
          400.836,
          192.4858
        ],
        [
          398.8294,
          205.6868
        ],
        [
          396.6955,
          219.2189
        ]
      ],
      "voids": []
    },
    {
      "id": "attractor|ophiuchus",
      "ends": [
        "attractor",
        "ophiuchus"
      ],
      "sourceId": "ophiuchus",
      "targetId": "attractor",
      "sourceIndex": 50,
      "lengthMly": 259.17,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": true,
      "requiresGa": true,
      "lengthFactor": 0.8621634421589712,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          255.9453,
          324.3402
        ],
        [
          270.3527,
          331.3545
        ],
        [
          284.9704,
          338.4713
        ],
        [
          299.7641,
          345.6737
        ],
        [
          314.699,
          352.9449
        ],
        [
          329.7402,
          360.2678
        ],
        [
          344.8524,
          367.6253
        ],
        [
          360.0,
          375.0
        ]
      ],
      "voids": [],
      "strandLimit": 2
    },
    {
      "id": "attractor|pavo",
      "ends": [
        "attractor",
        "pavo"
      ],
      "sourceId": "pavo",
      "targetId": "attractor",
      "sourceIndex": 51,
      "lengthMly": 68.49,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": true,
      "requiresGa": true,
      "lengthFactor": 0.7428577659119631,
      "crystalCost": 1,
      "baseCapacity": 2,
      "path": [
        [
          340.0313,
          425.6008
        ],
        [
          346.6571,
          408.811
        ],
        [
          353.3194,
          391.9287
        ],
        [
          360.0,
          375.0
        ]
      ],
      "voids": [],
      "strandLimit": 2
    },
    {
      "id": "ophiuchus|pavo",
      "ends": [
        "ophiuchus",
        "pavo"
      ],
      "sourceId": "ophiuchus",
      "targetId": "pavo",
      "sourceIndex": 52,
      "lengthMly": 278.72,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": true,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 0.8743966916497333,
      "crystalCost": 2,
      "baseCapacity": 2,
      "path": [
        [
          255.9453,
          324.3402
        ],
        [
          265.2415,
          337.443
        ],
        [
          274.943,
          350.4724
        ],
        [
          285.0198,
          363.4026
        ],
        [
          295.4427,
          376.2064
        ],
        [
          306.1831,
          388.8566
        ],
        [
          317.2129,
          401.3249
        ],
        [
          328.5047,
          413.5827
        ],
        [
          340.0313,
          425.6008
        ]
      ],
      "voids": [
        "microscopium",
        "capricornus"
      ]
    },
    {
      "id": "ophiuchus|shapley",
      "ends": [
        "ophiuchus",
        "shapley"
      ],
      "sourceId": "shapley",
      "targetId": "ophiuchus",
      "sourceIndex": 53,
      "lengthMly": 526.57,
      "watershed": true,
      "ruler": true,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.0294800950011347,
      "crystalCost": 3,
      "baseCapacity": 0,
      "path": [
        [
          399.2648,
          262.5983
        ],
        [
          382.488,
          266.8321
        ],
        [
          365.8167,
          271.775
        ],
        [
          349.2967,
          277.4025
        ],
        [
          332.9737,
          283.6918
        ],
        [
          316.8939,
          290.6211
        ],
        [
          301.1038,
          298.1698
        ],
        [
          285.6505,
          306.3181
        ],
        [
          270.5815,
          315.0474
        ],
        [
          255.9453,
          324.3402
        ]
      ],
      "voids": []
    },
    {
      "id": "shapley|sloan",
      "ends": [
        "shapley",
        "sloan"
      ],
      "sourceId": "sloan",
      "targetId": "shapley",
      "sourceIndex": 54,
      "lengthMly": 639.72,
      "watershed": false,
      "ruler": false,
      "laniakeaFlow": false,
      "attractorFlow": false,
      "requiresGa": false,
      "lengthFactor": 1.1002789948171974,
      "crystalCost": 3,
      "baseCapacity": 2,
      "path": [
        [
          447.6721,
          173.0935
        ],
        [
          440.9722,
          184.5669
        ],
        [
          434.1877,
          196.5333
        ],
        [
          427.3244,
          208.9598
        ],
        [
          420.3904,
          221.813
        ],
        [
          413.3951,
          235.0596
        ],
        [
          406.3493,
          248.666
        ],
        [
          399.2648,
          262.5983
        ]
      ],
      "voids": []
    }
  ],
  "voids": [
    {
      "id": "local-void",
      "x": 133.4849,
      "y": 321.6128,
      "required": 6,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 0
    },
    {
      "id": "sculptor",
      "x": 300.8074,
      "y": 588.4182,
      "required": 6,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 1
    },
    {
      "id": "taurus",
      "x": 511.02,
      "y": 662.8966,
      "required": 3,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 2
    },
    {
      "id": "microscopium",
      "x": 227.8889,
      "y": 360.1857,
      "required": 7,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 3
    },
    {
      "id": "capricornus",
      "x": 254.2942,
      "y": 408.1324,
      "required": 3,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 4
    },
    {
      "id": "bootes",
      "x": 230.2384,
      "y": 124.6025,
      "required": 5,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 5
    },
    {
      "id": "dipole",
      "x": 78.1851,
      "y": 498.0715,
      "required": 4,
      "baseVacuumPerHour": 175000,
      "sourceIndex": 6
    }
  ],
  "surveys": [
    {
      "id": "hydra-centaurus",
      "x": 458.9008,
      "y": 239.4935,
      "polygon": [
        [
          444.5964,
          359.1482
        ],
        [
          461.6897,
          363.3157
        ],
        [
          478.3339,
          365.3454
        ],
        [
          494.2848,
          365.2727
        ],
        [
          508.8874,
          363.2479
        ],
        [
          522.4212,
          359.3819
        ],
        [
          534.7256,
          353.7807
        ],
        [
          545.6599,
          346.5726
        ],
        [
          555.105,
          337.9084
        ],
        [
          562.9647,
          327.9619
        ],
        [
          569.3703,
          316.4933
        ],
        [
          573.9597,
          304.0578
        ],
        [
          576.7823,
          290.3767
        ],
        [
          577.6427,
          276.1705
        ],
        [
          576.5128,
          261.1442
        ],
        [
          573.2548,
          245.5428
        ],
        [
          567.7749,
          229.6657
        ],
        [
          560.3783,
          214.4631
        ],
        [
          550.9327,
          199.669
        ],
        [
          539.55,
          185.6399
        ],
        [
          526.421,
          172.7268
        ],
        [
          511.8117,
          161.2519
        ],
        [
          496.0507,
          151.4871
        ],
        [
          479.5106,
          143.6363
        ],
        [
          462.5838,
          137.8254
        ],
        [
          445.6584,
          134.1004
        ],
        [
          429.0964,
          132.4333
        ],
        [
          412.6004,
          132.7851
        ],
        [
          397.1418,
          135.1097
        ],
        [
          382.954,
          139.2154
        ],
        [
          369.7466,
          145.1384
        ],
        [
          358.2159,
          152.5132
        ],
        [
          348.4293,
          161.1038
        ],
        [
          340.1452,
          171.0594
        ],
        [
          333.7445,
          181.8562
        ],
        [
          329.0525,
          193.7067
        ],
        [
          326.1954,
          206.4673
        ],
        [
          325.2724,
          219.9801
        ],
        [
          326.4211,
          234.5147
        ],
        [
          329.743,
          249.4381
        ],
        [
          335.2478,
          264.5365
        ],
        [
          343.1579,
          279.9916
        ],
        [
          353.2863,
          295.1064
        ],
        [
          365.5421,
          309.6024
        ],
        [
          379.7999,
          323.1805
        ],
        [
          395.4885,
          335.2376
        ],
        [
          412.3249,
          345.5647
        ],
        [
          429.5701,
          353.7741
        ]
      ],
      "sourceIndex": 0,
      "nodes": [
        "virgo",
        "centaurus",
        "hydra",
        "antlia",
        "ngc5044"
      ]
    },
    {
      "id": "coma",
      "x": 374.6859,
      "y": 170.0281,
      "polygon": [
        [
          533.265,
          244.2941
        ],
        [
          542.3823,
          235.6793
        ],
        [
          549.2494,
          226.4412
        ],
        [
          553.9851,
          216.7707
        ],
        [
          556.8285,
          206.4413
        ],
        [
          557.7588,
          195.5574
        ],
        [
          556.6856,
          183.7357
        ],
        [
          553.3443,
          171.0263
        ],
        [
          547.7506,
          158.113
        ],
        [
          539.5567,
          144.6471
        ],
        [
          529.0656,
          131.4797
        ],
        [
          516.4755,
          118.9332
        ],
        [
          501.2909,
          106.7576
        ],
        [
          484.4393,
          95.8841
        ],
        [
          466.3949,
          86.5738
        ],
        [
          446.5991,
          78.6104
        ],
        [
          425.3945,
          72.3143
        ],
        [
          404.4087,
          68.1221
        ],
        [
          382.9974,
          65.7991
        ],
        [
          361.6283,
          65.3936
        ],
        [
          339.6233,
          66.9912
        ],
        [
          318.6601,
          70.5101
        ],
        [
          298.1536,
          76.0229
        ],
        [
          279.5762,
          83.0566
        ],
        [
          262.3694,
          91.6891
        ],
        [
          247.6154,
          101.2127
        ],
        [
          234.7777,
          111.7697
        ],
        [
          224.1106,
          123.0934
        ],
        [
          216.078,
          134.428
        ],
        [
          210.2723,
          146.0426
        ],
        [
          206.8473,
          157.2818
        ],
        [
          205.547,
          168.4806
        ],
        [
          206.3077,
          179.0956
        ],
        [
          209.0372,
          189.4828
        ],
        [
          213.9271,
          199.915
        ],
        [
          221.1331,
          210.2354
        ],
        [
          230.7677,
          220.2947
        ],
        [
          243.2832,
          230.2196
        ],
        [
          258.8496,
          239.7774
        ],
        [
          278.0305,
          248.9318
        ],
        [
          300.4109,
          257.1619
        ],
        [
          325.8408,
          264.1907
        ],
        [
          353.4698,
          269.6129
        ],
        [
          382.2547,
          273.1291
        ],
        [
          410.4903,
          274.5421
        ],
        [
          437.6248,
          273.8751
        ],
        [
          462.1221,
          271.2775
        ],
        [
          483.2485,
          267.1078
        ],
        [
          501.4484,
          261.5692
        ],
        [
          516.7245,
          254.9087
        ],
        [
          529.1663,
          247.3868
        ]
      ],
      "sourceIndex": 1,
      "nodes": [
        "shapley",
        "sloan",
        "coma",
        "cfa"
      ]
    },
    {
      "id": "hercules-bootes",
      "x": 203.4363,
      "y": 149.7204,
      "polygon": [
        [
          393.7344,
          75.4474
        ],
        [
          389.8109,
          69.8251
        ],
        [
          383.1269,
          64.244
        ],
        [
          373.3737,
          59.1402
        ],
        [
          360.0842,
          54.8192
        ],
        [
          343.6037,
          51.8477
        ],
        [
          325.0752,
          50.6431
        ],
        [
          304.2443,
          51.3916
        ],
        [
          282.9454,
          54.1507
        ],
        [
          260.8933,
          58.9931
        ],
        [
          238.8382,
          65.8364
        ],
        [
          216.0784,
          75.0713
        ],
        [
          194.6958,
          85.9145
        ],
        [
          173.8809,
          98.726
        ],
        [
          154.2102,
          113.2057
        ],
        [
          136.1728,
          128.9276
        ],
        [
          119.1275,
          146.5013
        ],
        [
          104.5707,
          164.2948
        ],
        [
          91.8728,
          182.8106
        ],
        [
          80.8856,
          202.3814
        ],
        [
          72.5863,
          221.1588
        ],
        [
          66.7275,
          239.2797
        ],
        [
          63.566,
          255.2592
        ],
        [
          62.7983,
          268.8068
        ],
        [
          64.0339,
          279.4185
        ],
        [
          66.8295,
          287.4139
        ],
        [
          70.6728,
          292.922
        ],
        [
          75.6715,
          296.7145
        ],
        [
          82.0333,
          298.8793
        ],
        [
          90.1073,
          299.264
        ],
        [
          100.6903,
          297.4399
        ],
        [
          115.1824,
          292.4425
        ],
        [
          135.3605,
          282.7923
        ],
        [
          165.5107,
          265.4254
        ],
        [
          218.6425,
          231.3939
        ],
        [
          302.1481,
          175.0811
        ],
        [
          343.0748,
          145.6508
        ],
        [
          366.1682,
          127.0186
        ],
        [
          380.4303,
          113.3102
        ],
        [
          388.967,
          102.7133
        ],
        [
          393.7412,
          93.9408
        ],
        [
          395.6525,
          86.6318
        ],
        [
          395.3844,
          80.2229
        ]
      ],
      "sourceIndex": 2,
      "nodes": [
        "hercules",
        "borealis",
        "a2199",
        "ursa",
        "a2256"
      ]
    },
    {
      "id": "pegasus-pisces",
      "x": 164.2039,
      "y": 629.5301,
      "polygon": [
        [
          420.4358,
          36.726
        ],
        [
          444.1071,
          41.5978
        ],
        [
          468.3665,
          48.4864
        ],
        [
          492.9018,
          57.527
        ],
        [
          513.2947,
          66.7562
        ],
        [
          533.391,
          77.5231
        ],
        [
          552.95,
          89.7763
        ],
        [
          571.7364,
          103.4171
        ],
        [
          589.5333,
          118.3032
        ],
        [
          606.1539,
          134.2549
        ],
        [
          621.4508,
          151.0659
        ],
        [
          637.9186,
          172.0612
        ],
        [
          652.2452,
          193.5899
        ],
        [
          664.4296,
          215.2889
        ],
        [
          674.545,
          236.8375
        ],
        [
          683.9048,
          261.4359
        ],
        [
          690.8879,
          285.1484
        ],
        [
          695.787,
          307.7569
        ],
        [
          699.2115,
          332.0814
        ],
        [
          700.7795,
          357.4274
        ],
        [
          700.4193,
          380.6504
        ],
        [
          698.271,
          404.0836
        ],
        [
          694.3093,
          427.2086
        ],
        [
          688.599,
          449.6063
        ],
        [
          681.2605,
          470.9666
        ],
        [
          671.7788,
          492.4148
        ],
        [
          660.8728,
          512.1274
        ],
        [
          648.7045,
          530.1034
        ],
        [
          635.397,
          546.3748
        ],
        [
          620.2756,
          561.6918
        ],
        [
          604.1407,
          575.1658
        ],
        [
          587.0361,
          586.8702
        ],
        [
          568.1997,
          597.2412
        ],
        [
          548.4247,
          605.7455
        ],
        [
          527.728,
          612.4072
        ],
        [
          506.1295,
          617.2246
        ],
        [
          483.6579,
          620.175
        ],
        [
          459.5511,
          621.2208
        ],
        [
          434.6743,
          620.1766
        ],
        [
          409.1117,
          616.9897
        ],
        [
          382.9709,
          611.6013
        ],
        [
          356.3845,
          603.9518
        ],
        [
          330.272,
          594.2973
        ],
        [
          304.021,
          582.3866
        ],
        [
          278.5502,
          568.5942
        ],
        [
          253.3182,
          552.5674
        ],
        [
          229.2242,
          534.7981
        ],
        [
          206.4287,
          515.4099
        ],
        [
          185.0925,
          494.5257
        ],
        [
          165.9021,
          472.9025
        ],
        [
          148.3952,
          450.0889
        ],
        [
          133.1472,
          426.8871
        ],
        [
          120.1465,
          403.4746
        ],
        [
          109.3695,
          380.0042
        ],
        [
          100.785,
          356.6047
        ],
        [
          94.3576,
          333.3816
        ],
        [
          90.0529,
          310.4184
        ],
        [
          87.8419,
          287.7782
        ],
        [
          87.7059,
          265.505
        ],
        [
          89.6426,
          243.6269
        ],
        [
          93.4665,
          223.0258
        ],
        [
          99.2353,
          202.8779
        ],
        [
          106.9975,
          183.1915
        ],
        [
          116.8322,
          163.9805
        ],
        [
          128.1805,
          146.2202
        ],
        [
          141.5361,
          129.0608
        ],
        [
          156.9912,
          112.5927
        ],
        [
          173.4306,
          97.9318
        ],
        [
          191.66,
          84.2743
        ],
        [
          211.5942,
          71.8152
        ],
        [
          233.0565,
          60.7748
        ],
        [
          255.7511,
          51.3749
        ],
        [
          279.2476,
          43.8037
        ],
        [
          302.9832,
          38.1723
        ],
        [
          326.2905,
          34.4739
        ],
        [
          351.7489,
          32.4035
        ],
        [
          375.7753,
          32.2792
        ],
        [
          401.3386,
          34.0763
        ]
      ],
      "sourceIndex": 3,
      "nodes": [
        "a2319",
        "a2589",
        "a2634",
        "perseus",
        "a400"
      ]
    },
    {
      "id": "eridanus-horologium",
      "x": 534.3961,
      "y": 546.2429,
      "polygon": [
        [
          391.3348,
          560.2459
        ],
        [
          382.7765,
          578.0606
        ],
        [
          377.4586,
          593.3827
        ],
        [
          374.8,
          606.6164
        ],
        [
          374.3742,
          618.1665
        ],
        [
          375.9467,
          628.4024
        ],
        [
          379.3467,
          637.3092
        ],
        [
          384.3576,
          644.8863
        ],
        [
          391.3546,
          651.6587
        ],
        [
          400.1215,
          657.2146
        ],
        [
          411.0648,
          661.6102
        ],
        [
          424.3244,
          664.5545
        ],
        [
          439.2838,
          665.685
        ],
        [
          456.4393,
          664.788
        ],
        [
          474.7817,
          661.6614
        ],
        [
          493.8115,
          656.2794
        ],
        [
          512.9714,
          648.7308
        ],
        [
          531.6957,
          639.2326
        ],
        [
          550.4456,
          627.4443
        ],
        [
          567.7499,
          614.2621
        ],
        [
          584.1392,
          599.3374
        ],
        [
          599.1908,
          582.9959
        ],
        [
          612.5597,
          565.6493
        ],
        [
          624.5845,
          546.7556
        ],
        [
          634.3324,
          527.7951
        ],
        [
          642.1336,
          508.3073
        ],
        [
          647.7506,
          488.8741
        ],
        [
          651.0793,
          470.0771
        ],
        [
          652.1385,
          453.1645
        ],
        [
          651.2084,
          437.6507
        ],
        [
          648.4211,
          423.8539
        ],
        [
          644.1439,
          412.4283
        ],
        [
          638.6814,
          403.2388
        ],
        [
          631.9911,
          395.8651
        ],
        [
          624.4899,
          390.5385
        ],
        [
          616.0037,
          386.9609
        ],
        [
          606.2422,
          385.1127
        ],
        [
          595.2151,
          385.1811
        ],
        [
          582.1629,
          387.5068
        ],
        [
          567.451,
          392.3902
        ],
        [
          550.2967,
          400.4662
        ],
        [
          530.7557,
          412.1723
        ],
        [
          509.0063,
          427.7951
        ],
        [
          485.4019,
          447.4466
        ],
        [
          461.3289,
          470.2514
        ],
        [
          438.2819,
          494.9503
        ],
        [
          418.3496,
          519.2512
        ],
        [
          402.4295,
          541.7044
        ]
      ],
      "sourceIndex": 4,
      "nodes": [
        "a539",
        "fornax",
        "eridanus",
        "a3376",
        "horologium"
      ]
    },
    {
      "id": "ophiuchus-pavo",
      "x": 245.9659,
      "y": 444.7575,
      "polygon": [
        [
          142.7907,
          373.7868
        ],
        [
          137.7802,
          388.3694
        ],
        [
          134.5456,
          404.0331
        ],
        [
          133.2459,
          420.5352
        ],
        [
          134.003,
          437.587
        ],
        [
          136.8892,
          454.8599
        ],
        [
          141.6846,
          471.3452
        ],
        [
          148.4129,
          487.3765
        ],
        [
          156.9676,
          502.6287
        ],
        [
          167.1849,
          516.7956
        ],
        [
          178.8512,
          529.6049
        ],
        [
          191.7141,
          540.8299
        ],
        [
          206.0617,
          550.6372
        ],
        [
          221.0768,
          558.4138
        ],
        [
          236.4369,
          564.0952
        ],
        [
          251.8358,
          567.6766
        ],
        [
          266.9947,
          569.2044
        ],
        [
          282.2199,
          568.7114
        ],
        [
          296.6886,
          566.2312
        ],
        [
          310.2103,
          561.9205
        ],
        [
          323.0722,
          555.7007
        ],
        [
          334.6277,
          547.8961
        ],
        [
          345.123,
          538.3558
        ],
        [
          354.3348,
          527.1559
        ],
        [
          361.8343,
          514.8336
        ],
        [
          367.771,
          501.1578
        ],
        [
          371.9764,
          486.2796
        ],
        [
          374.3002,
          470.3795
        ],
        [
          374.6112,
          453.6674
        ],
        [
          372.8001,
          436.3833
        ],
        [
          368.921,
          419.2816
        ],
        [
          362.8873,
          402.1492
        ],
        [
          354.9091,
          385.7435
        ],
        [
          345.1279,
          370.3194
        ],
        [
          333.6972,
          356.1237
        ],
        [
          320.7834,
          343.3967
        ],
        [
          306.9786,
          332.6536
        ],
        [
          292.5622,
          323.9579
        ],
        [
          277.3393,
          317.1666
        ],
        [
          261.9837,
          312.568
        ],
        [
          246.7428,
          310.1347
        ],
        [
          231.8463,
          309.8079
        ],
        [
          217.5063,
          311.499
        ],
        [
          203.9151,
          315.0912
        ],
        [
          190.8025,
          320.6664
        ],
        [
          178.8117,
          327.9626
        ],
        [
          167.7053,
          337.1407
        ],
        [
          158.0568,
          347.7426
        ],
        [
          149.6763,
          359.9955
        ]
      ],
      "sourceIndex": 5,
      "nodes": [
        "ophiuchus",
        "pavo",
        "a3744",
        "a2399"
      ]
    }
  ],
  "rules": {
    "stepUniverseSeconds": 60,
    "kappa": 0.6,
    "cap0": 2,
    "rulerCapacityMultiplier": 1.25,
    "k_f": 200000,
    "price0": 16800,
    "priceGrowth": 1.12,
    "F_reveal": 700,
    "GAInitialMass": 41.90890230020665,
    "M_goal": 380.90890230020665,
    "goalMassIncrement": 339,
    "voidPay": 175000,
    "voidTimeBonus": 0.5,
    "surveyLatent0": 700,
    "surveyGrowth": 1.15,
    "surveyDurationHours": [
      0.1,
      0.3
    ],
    "surveyReserve": 1287,
    "surveyRevealCount": [
      2,
      5
    ],
    "surveyPrices": [
      700,
      804.9999999999999,
      925.7499999999998,
      1064.6124999999997,
      1224.3043749999995,
      1407.9500312499993,
      1619.1425359374991,
      1862.013916328124,
      2141.3160037773423,
      2462.5134043439434,
      2831.8904149955347,
      3256.6739772448645,
      3745.175073831594,
      4306.951334906333,
      4952.994035142282,
      5695.943140413624,
      6550.334611475667,
      7532.8848031970165,
      8662.81752367657,
      9962.240152228054,
      11456.576175062262,
      13175.0626013216,
      15151.321991519839,
      17424.020290247812,
      20037.62333378498,
      23043.266833852726,
      26499.756858930632,
      30474.720387770223,
      35045.92844593575,
      40302.81771282611,
      46348.24036975002
    ],
    "priceByCount": [
      16800,
      18816,
      21073.920000000002,
      23602.790400000005,
      26435.125248000008,
      29607.34027776001,
      33160.22111109121,
      37139.44764442216,
      41596.181361752824,
      46587.72312516317,
      52178.24990018275,
      58439.639888204685,
      65452.396674789255,
      73306.68427576397,
      82103.48638885566,
      91955.90475551835,
      102990.61332618057,
      115349.48692532224,
      129191.42535636092,
      144694.39639912423,
      162057.72396701915,
      181504.65084306148,
      203285.20894422889,
      227679.43401753638,
      255000.96609964076,
      285601.0820315977,
      319873.21187538945,
      358257.9973004362,
      401248.9569764886,
      449398.83181366726,
      503326.69163130736,
      563725.8946270644,
      631373.0019823122,
      707137.7622201897,
      791994.2936866125,
      887033.6089290061,
      993477.642000487,
      1112694.9590405454,
      1246218.354125411,
      1395764.5566204605,
      1563256.303414916,
      1750847.059824706,
      1960948.707003671,
      2196262.5518441116,
      2459814.058065405,
      2754991.745033254,
      3085590.7544372445,
      3455861.6449697143,
      3870565.0423660805,
      4335032.8474500105,
      4855236.789144012,
      5437865.203841294,
      6090409.02830225,
      6821258.111698521,
      7639809.085102345,
      8556586.175314628
    ],
    "priceCountAfterGoal": 45,
    "throughputFieldNoteEvery": 50,
    "strand": {
      "capacity": 3,
      "perThread": 2,
      "total": 8,
      "gateTenths": false,
      "byRulers": false,
      "price0": 1000000,
      "priceGrowth": 1.25,
      "latent0": 200,
      "latentGrowth": 1.2,
      "ve": [
        1000000,
        1250000,
        1562500,
        1953125,
        2441406.25,
        3051757.8125,
        3814697.265625,
        4768371.58203125
      ],
      "latent": [
        200,
        240,
        288,
        345.59999999999997,
        414.71999999999997,
        497.66399999999993,
        597.1967999999999,
        716.6361599999999
      ]
    },
    "enrichment": {
      "ashPrice": 64,
      "freshMatterMultiplier": 1.7,
      "oncePerWovenNode": true,
      "changesPhi": false,
      "allowsHiddenGA": false
    },
    "goalNodes": [
      "virgo",
      "hydra",
      "centaurus",
      "pavo",
      "attractor"
    ],
    "initialMass": [
      20.565685424949237,
      29.79795897113271,
      23.346640106136302,
      28.94427190999916,
      26.928203230275507,
      41.90890230020665,
      37.88854381999832,
      60,
      32.64911064067352,
      48.2842712474619,
      109.44271909999159,
      133.1370849898476,
      76.5685424949238,
      60,
      146.49110640673518,
      76.5685424949238,
      28,
      32.64911064067352,
      26.928203230275507,
      28,
      28,
      22.190890230020663,
      22.190890230020663,
      22.529822128134704,
      32.64911064067352,
      26.928203230275507,
      26.928203230275507,
      31.31370849898476,
      26.928203230275507,
      26.928203230275507
    ],
    "startNodes": [
      "local",
      "virgo"
    ],
    "gaNode": "attractor"
  },
  "mapAnnotations": [
    {
      "id": "galaxy",
      "labels": {
        "ja": {
          "x": 41.808,
          "y": 393.005,
          "on": true
        },
        "en": {
          "x": 33.526,
          "y": 393.005,
          "on": true
        },
        "zh": {
          "x": 48.072,
          "y": 393.005,
          "on": true
        },
        "ko": {
          "x": 43.318,
          "y": 393.005,
          "on": true
        }
      }
    },
    {
      "id": "horizon",
      "labels": {
        "ja": {
          "x": 607.812,
          "y": 312.535,
          "on": true
        },
        "en": {
          "x": 605.655,
          "y": 312.535,
          "on": true
        },
        "zh": {
          "x": 607.812,
          "y": 312.535,
          "on": true
        },
        "ko": {
          "x": 609.323,
          "y": 312.535,
          "on": true
        }
      }
    },
    {
      "id": "core",
      "labels": {
        "ja": {
          "x": 302.463,
          "y": 471.717,
          "on": true
        },
        "en": {
          "x": 302.463,
          "y": 471.717,
          "on": true
        },
        "zh": {
          "x": 302.463,
          "y": 471.717,
          "on": true
        },
        "ko": {
          "x": 302.463,
          "y": 471.717,
          "on": true
        }
      }
    },
    {
      "id": "zenith",
      "labels": {
        "ja": {
          "x": 325.186,
          "y": 240.144,
          "on": true
        },
        "en": {
          "x": 296.789,
          "y": 240.144,
          "on": true
        },
        "zh": {
          "x": 312.658,
          "y": 240.144,
          "on": true
        },
        "ko": {
          "x": 312.171,
          "y": 240.144,
          "on": true
        }
      }
    }
  ]
});

;
/* XI route simulation. Fixed 60-game-second settlement from OGFateWeb.
   Optional explicit finite-resource scenario with ongoing X harvesting; no surveys, external boost or save mutation. */
(function(){
'use strict';
if(typeof require==='function'&&!globalThis.OGCosmicWebData)require('../features/cosmic-web-data.js');
const D=OGCosmicWebData,R=D.rules,idx=new Map(D.nodes.map((n,i)=>[n.id,i])),ga=idx.get(R.gaNode),n=D.nodes.length,E=D.edges.map((e,i)=>({...e,i,a:idx.get(e.sourceId),b:idx.get(e.targetId)})),goals=R.goalNodes.map(id=>idx.get(id)),starts=R.startNodes.map(id=>idx.get(id)),faces=D.voids.map(v=>E.filter(e=>e.voids.includes(v.id)).map(e=>e.i));
const LAN=E.filter(e=>e.laniakeaFlow&&e.a!==ga&&e.b!==ga);
const gaEdges=E.filter(e=>e.strandLimit&&e.b===ga);
const maxFactor=1+R.voidTimeBonus*faces.length;
const lowerBound=Object.freeze({first:Math.ceil(R.F_reveal*3600/(LAN.reduce((s,e)=>s+e.baseCapacity,0)*maxFactor*R.stepUniverseSeconds)),second:Math.ceil(R.goalMassIncrement*3600/((gaEdges.reduce((s,e)=>s+e.baseCapacity+R.strand.capacity*R.cap0*e.strandLimit,0)+D.nodes[ga].accretion*R.enrichment.freshMatterMultiplier)*maxFactor*R.stepUniverseSeconds))});
const ORDER=[...E].sort((a,b)=>b.lengthFactor-a.lengthFactor||a.i-b.i);
const beforeTiming=k=>k>=100&&k<1000?k-100:({3:60,4:120,5:180})[k];
const afterTiming=k=>k>=1000?k-1000:({6:30,7:60})[k];
const elapsedSteps=(remaining,rate)=>remaining<=1e-9?0:rate>0?Math.max(0,Math.ceil(remaining/rate-1e-9)):Infinity;
function simulate(plan,limit=2000,record=false,economy=null,auto=false){
 if(economy?.purchasePolicy==='immediate-or-skip'&&plan?.some(k=>k!==0&&k!==2))throw new RangeError('Finite immediate routes permit only purchase or skip');
 const wallet=economy?{...economy.initial}:null,X=economy?.trueVacuum, income=wallet?{web:0,vacuum:0,crystal:0,ash:0}:null,next=X?{vacuum:X.firstVacuum,crystal:X.firstCrystal,ash:X.firstAsh}:null;
 let atSeconds=0;
 const bought=new Uint8Array(E.length),woven=new Uint8Array(n),seen=new Uint8Array(n),degree=new Uint8Array(n),strands=new Uint8Array(E.length),mass=Float64Array.from(R.initialMass),delta=new Float64Array(n),q=new Float64Array(E.length);
 const actions=[],cost={vacuum:0,crystal:0,ash:0,heat:0},enriched=new Uint8Array(n),needed=new Uint8Array(n),scheduled=new Set(),afterScheduled=new Set();needed[ga]=1;for(const e of E){const k=plan?.[e.i]??0;if(k!==2&&!e.watershed)needed[e.a]=1;if(beforeTiming(k)!=null)scheduled.add(beforeTiming(k));if(afterTiming(k)!=null)afterScheduled.add(afterTiming(k))}
 // Heat is unlimited in the finite scenario. Avoid allocating temporary
 // currency objects and callback arrays in the hot affordability loop.
 const canAfford=(vacuum=0,crystal=0,ash=0)=>!wallet||
  wallet.vacuum+1e-8>=vacuum&&wallet.crystal+1e-8>=crystal&&wallet.ash+1e-8>=ash;
 const add=(action,amount)=>{for(const [k,v] of Object.entries(amount)){cost[k]+=v;if(wallet&&k!=='heat')wallet[k]-=v;}if(record)actions.push(wallet?{...action,seconds:atSeconds,cost:amount}:{...action,cost:amount})};let reveal=false,first=0,lan=0,voids=0,steps=0,goalConnected=false,count=0,strandCount=0;
 // Admissible bounds: assume every allowed future thread is instantly bought and
 // runs at full capacity, every attainable void closes, and GA receives maximum accretion.
 const allowed=i=>(plan?.[i]??0)!==2;
 const preAllowed=i=>{const k=plan?.[i]??0;const e=E[i];return k!==2&&k!==1&&afterTiming(k)==null&&e.a!==ga&&e.b!==ga};
 const preFactor=1+R.voidTimeBonus*faces.filter(f=>f.every(preAllowed)).length,postFactor=1+R.voidTimeBonus*faces.filter(f=>f.every(allowed)).length;
 const preRate=LAN.filter(e=>preAllowed(e.i)).reduce((sum,e)=>sum+e.baseCapacity,0)*preFactor*R.stepUniverseSeconds/3600;
 const gaRate=(gaEdges.filter(e=>allowed(e.i)).reduce((sum,e)=>sum+e.baseCapacity+R.strand.capacity*R.cap0*e.strandLimit,0)+D.nodes[ga].accretion*R.enrichment.freshMatterMultiplier)*postFactor*R.stepUniverseSeconds/3600;
 const reachable=new Set([goals[0]]);let expanded=true;while(expanded){expanded=false;for(const e of E)if(allowed(e.i)){if(reachable.has(e.a)&&!reachable.has(e.b)){reachable.add(e.b);expanded=true}else if(reachable.has(e.b)&&!reachable.has(e.a)){reachable.add(e.a);expanded=true}}}
 const impossible=!goals.every(i=>reachable.has(i));
 const cannotFinish=()=>impossible||steps+(reveal?0:elapsedSteps(R.F_reveal-lan,preRate))+elapsedSteps(R.M_goal-mass[ga],gaRate)>limit;
 const balance=()=>wallet?{remaining:{...wallet},income:{...income}}:{};
 const failure=()=>({complete:false,steps,first,count,voids,lan,mass:mass[ga],cost,actions,...balance()});
 for(const i of starts)seen[i]=1;
 function refresh(){
  degree.fill(0);woven.fill(0);for(const e of E)if(bought[e.i]){woven[e.a]=woven[e.b]=1;degree[e.a]++}
  for(const e of E){if(woven[e.a]&&e.b!==ga)seen[e.b]=1;if(woven[e.b]&&e.a!==ga)seen[e.a]=1}
  if(reveal)seen[ga]=1;
  voids=faces.reduce((s,face)=>s+Number(face.every(i=>bought[i])),0);
  const reached=new Uint8Array(n),queue=[goals[0]];reached[goals[0]]=1;
  for(let k=0;k<queue.length;k++)for(const e of E)if(bought[e.i]){const dest=e.a===queue[k]?e.b:e.b===queue[k]?e.a:-1;if(dest>=0&&!reached[dest]){reached[dest]=1;queue.push(dest)}}
  goalConnected=goals.every(i=>reached[i]);
 }
 const capacity=e=>e.watershed?0:e.baseCapacity+strands[e.i]*R.strand.capacity*R.cap0;
 const flow=e=>Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]));
 const eligible=e=>!bought[e.i]&&seen[e.a]&&seen[e.b]&&(reveal||(e.a!==ga&&e.b!==ga));
 const threadPrice=e=>({vacuum:R.priceByCount[count]*e.lengthFactor,crystal:e.crystalCost});
 function buyThread(e){add({step:steps,kind:'thread',id:e.id},threadPrice(e));bought[e.i]=1;count++;refresh()}
 function enrich(i){enriched[i]=1;add({step:steps,kind:'enrich',id:D.nodes[i].id},{ash:R.enrichment.ashPrice})}
 function buyStrands(){
  if(reveal)for(const e of gaEdges)if(bought[e.i])while(strands[e.i]<e.strandLimit&&strandCount<R.strand.total){const price={vacuum:R.strand.ve[strandCount],heat:R.strand.latent[strandCount]};if(!canAfford(price.vacuum))break;add({step:steps,kind:'strand',id:e.id,level:strands[e.i]+1},price);strands[e.i]++;strandCount++}
 }
 // OGFateWeb._BuyBestThread: marginal flow less displaced flow; bonus for closing a void and ruler.
 function autoPurchase(){
  for(let pass=0;pass<E.length;pass++){
   const loss=new Float64Array(n),bonus=new Uint8Array(E.length);
   for(const e of E)if(bought[e.i])loss[e.a]+=flow(e)-Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]+1));
   for(const face of faces){const missing=face.filter(i=>!bought[i]);if(missing.length===1)bonus[missing[0]]++}
   let best=null,bestScore=-1;
   for(const e of E)if(eligible(e)&&canAfford(R.priceByCount[count]*e.lengthFactor,e.crystalCost)){
    const gain=Math.max(0,Math.min(capacity(e),R.kappa*mass[e.a]/Math.max(1,degree[e.a]+1))-loss[e.a]);
    const score=(R.k_f*gain+2*R.voidPay*bonus[e.i])*(e.ruler?1.15:1)/e.lengthFactor;
    if(score>bestScore){best=e;bestScore=score}
   }
   if(!best)break;
   buyThread(best);
  }
  // OGFateWeb auto ash: Great Attractor first, then draining knots with <=12h runway,
  // prioritizing Laniakea and reserving a second ash purchase until GA is enriched.
  if(woven[ga]&&!enriched[ga]&&canAfford(0,0,R.enrichment.ashPrice))enrich(ga);
  const net=new Float64Array(n);
  for(const e of E)if(bought[e.i]){const f=flow(e);net[e.a]+=f;net[e.b]-=f}
  const candidates=[];
  for(let i=0;i<n;i++)if(woven[i]&&!enriched[i]){
   const drain=Math.max(0,net[i]-D.nodes[i].accretion);
   if(drain>0&&mass[i]/drain<=12)candidates.push({i,runway:mass[i]/drain});
  }
  candidates.sort((a,b)=>Number(D.nodes[b.i].laniakea)-Number(D.nodes[a.i].laniakea)||a.runway-b.runway||a.i-b.i);
  for(const {i} of candidates)if(canAfford(0,0,R.enrichment.ashPrice*(enriched[ga]?1:2)))enrich(i);
  buyStrands(); // Like the route guide, manually buy available additional strands; this is not an auto toggle.
 }
 function purchase(){
  // A bought connection reveals its neighbouring knots immediately (except GA before the flow gate).
  while(true){let changed=false;
   for(const e of ORDER){if(bought[e.i]||!seen[e.a]||!seen[e.b]||(!reveal&&(e.a===ga||e.b===ga)))continue;
    const policy=plan?.[e.i]??0;if(policy===2||(!reveal&&policy===1)||(!reveal&&beforeTiming(policy)!=null&&steps<beforeTiming(policy))||(afterTiming(policy)!=null&&(!reveal||steps-first<afterTiming(policy))))continue;
    if(!canAfford(R.priceByCount[count]*e.lengthFactor,e.crystalCost))continue;buyThread(e);changed=true;break;
   }if(!changed)break;
  }
  for(let i=0;i<n;i++)if(woven[i]&&needed[i]&&!enriched[i]&&canAfford(0,0,R.enrichment.ashPrice))enrich(i);
  buyStrands();
 }
 // Harvests before the next web settlement may finance purchases immediately.
 // At an identical timestamp, settle the previously woven web first, then credit/act.
 function harvestUntil(to,inclusive,act){
  if(!wallet)return;
  while(true){
   const when=Math.min(next.vacuum,next.crystal,next.ash);
   if(when>to||(!inclusive&&when===to))break;
   atSeconds=when;
   for(const k of ['vacuum','crystal','ash'])if(next[k]===when){wallet[k]+=X[k];income[k]+=X[k];next[k]+=X.interval;}
   if(act&&!auto)purchase();
  }
 }
 if(cannotFinish())return failure();
 if(!auto)purchase();
 for(;steps<limit;){
  if((steps&7)===0&&cannotFinish())return failure();
  const endpoint=(steps+1)*R.stepUniverseSeconds;
  harvestUntil(endpoint,auto,true);
  if(auto){atSeconds=endpoint;autoPurchase()}
  const dt=R.stepUniverseSeconds/3600*(1+R.voidTimeBonus*voids);
  let lf=0,totalFlow=0;delta.fill(0);
  for(const e of E){const capacity=e.watershed?0:e.baseCapacity+strands[e.i]*R.strand.capacity*R.cap0;const v=bought[e.i]?Math.min(capacity,R.kappa*mass[e.a]/Math.max(1,degree[e.a])):0;q[e.i]=v;totalFlow+=v;delta[e.a]-=v;delta[e.b]+=v;if(e.laniakeaFlow&&e.a!==ga&&e.b!==ga)lf+=v}
  for(let i=0;i<n;i++)mass[i]+=(delta[i]+(woven[i]?D.nodes[i].accretion*(enriched[i]?R.enrichment.freshMatterMultiplier:1):0))*dt;
  lan+=lf*dt;steps++;atSeconds=endpoint;
  if(wallet){const payment=(R.k_f*totalFlow+R.voidPay*voids)*dt;wallet.vacuum+=payment;income.web+=payment;harvestUntil(endpoint,true,false);atSeconds=endpoint;}
  if(!reveal&&lan>=R.F_reveal){first=steps;reveal=true;seen[ga]=1;if(!auto)purchase()}
  if(reveal&&goalConnected&&mass[ga]>=R.M_goal)return {complete:true,steps,first,second:steps-first,count,voids,lan,mass:mass[ga],cost,actions,...balance()};
  if(!auto&&(wallet||scheduled.has(steps)||reveal&&afterScheduled.has(steps-first)))purchase();
 }
 return failure();
}
function compare(a,b){return Number(b.complete)-Number(a.complete)||a.steps-b.steps||a.cost.vacuum-b.cost.vacuum||a.cost.crystal-b.cost.crystal||a.cost.ash-b.cost.ash||a.cost.heat-b.cost.heat}
function search({rounds=5,beamWidth=8,seeds=[],states=[0,1,2]}={}){
 const base=Array(E.length).fill(0),baseline=simulate(base),free=E.filter(e=>e.a!==ga&&e.b!==ga).map(e=>e.i),visited=new Set(),rank=(a,b)=>compare(a.result,b.result);
 let beam=[{plan:base,result:baseline}],tested=1;visited.add(base.join(''));
 for(const p of seeds){const k=p.join('');if(visited.has(k))continue;visited.add(k);tested++;beam.push({plan:p,result:simulate(p)})}
 beam.sort(rank);beam=beam.slice(0,beamWidth);
 for(let r=0;r<rounds;r++){
  const next=[...beam];for(const entry of beam)for(const i of free)for(const state of states){if(entry.plan[i]===state)continue;const p=entry.plan.slice();p[i]=state;const key=p.join('');if(visited.has(key))continue;visited.add(key);tested++;const result=simulate(p,Math.min(2000,beam[0].result.steps+100));if(result.complete)next.push({plan:p,result})}
  next.sort(rank);beam=next.slice(0,beamWidth);
 }
 const winner=beam[0];return {tested,baseline:simulate(base,2000,true),best:simulate(winner.plan,2000,true),plan:winner.plan,lowerBound,proven:winner.result.steps===lowerBound.first+lowerBound.second};
}
globalThis.OGWebRoute=Object.freeze({simulate,simulateAuto:(economy,limit=2000,record=false)=>simulate(null,limit,record,economy,true),search,compare,lowerBound});
if(typeof module!=='undefined'&&module.exports)module.exports=OGWebRoute;
})();

;
/* Checkpointed parallel route search; evaluated plans are not an exhaustive proof. */
globalThis.OGWebRouteResult=Object.freeze({"tested":7213063,"baseline":{"complete":true,"steps":356,"first":226,"second":130,"count":55,"voids":7,"lan":1078.6687259967453,"mass":383.2366213577688,"cost":{"vacuum":74984698.53305787,"crystal":89,"ash":1536,"heat":3299.81696},"actions":[{"step":0,"kind":"thread","id":"local|virgo","cost":{"vacuum":12325.714285714414,"crystal":1}},{"step":0,"kind":"thread","id":"local|perseus","cost":{"vacuum":16051.199999999322,"crystal":1}},{"step":0,"kind":"thread","id":"a2634|fornax","cost":{"vacuum":20493.910335581717,"crystal":2}},{"step":0,"kind":"thread","id":"a2256|a2634","cost":{"vacuum":27545.35562923922,"crystal":4}},{"step":0,"kind":"thread","id":"a2319|a2589","cost":{"vacuum":29660.027014244253,"crystal":3}},{"step":0,"kind":"thread","id":"a2319|hercules","cost":{"vacuum":31318.68483914879,"crystal":3}},{"step":0,"kind":"thread","id":"a2199|a2256","cost":{"vacuum":34758.52003407115,"crystal":3}},{"step":0,"kind":"thread","id":"cfa|ursa","cost":{"vacuum":38841.70078663887,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|a2319","cost":{"vacuum":42345.278981820615,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|ursa","cost":{"vacuum":47106.31895754884,"crystal":3}},{"step":0,"kind":"thread","id":"borealis|hercules","cost":{"vacuum":52486.68729311135,"crystal":2}},{"step":0,"kind":"thread","id":"a2399|a2589","cost":{"vacuum":57415.744985295605,"crystal":2}},{"step":0,"kind":"thread","id":"a3744|ophiuchus","cost":{"vacuum":63464.84989830792,"crystal":2}},{"step":0,"kind":"thread","id":"ophiuchus|shapley","cost":{"vacuum":75467.77229243168,"crystal":3}},{"step":0,"kind":"thread","id":"shapley|sloan","cost":{"vacuum":90336.74147491755,"crystal":3}},{"step":0,"kind":"thread","id":"a3744|pavo","cost":{"vacuum":87813.33501040997,"crystal":2}},{"step":0,"kind":"thread","id":"a2399|a3744","cost":{"vacuum":96215.79599433752,"crystal":2}},{"step":0,"kind":"thread","id":"hercules|ophiuchus","cost":{"vacuum":107245.69289500015,"crystal":2}},{"step":0,"kind":"thread","id":"a2634|perseus","cost":{"vacuum":116666.37852479499,"crystal":2}},{"step":0,"kind":"thread","id":"cfa|hercules","cost":{"vacuum":130567.21414366938,"crystal":2}},{"step":0,"kind":"thread","id":"ophiuchus|pavo","cost":{"vacuum":141702.73769304724,"crystal":2}},{"step":0,"kind":"thread","id":"a539|perseus","cost":{"vacuum":158618.86250102738,"crystal":2}},{"step":0,"kind":"thread","id":"a3376|a539","cost":{"vacuum":202142.88846028427,"crystal":2}},{"step":0,"kind":"thread","id":"a3376|horologium","cost":{"vacuum":221323.14571162156,"crystal":2}},{"step":0,"kind":"thread","id":"coma|ngc5044","cost":{"vacuum":219587.9499331867,"crystal":2}},{"step":0,"kind":"thread","id":"a400|a539","cost":{"vacuum":240401.95912352172,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|pavo","cost":{"vacuum":264699.6967138706,"crystal":1}},{"step":0,"kind":"thread","id":"a2199|hercules","cost":{"vacuum":295733.3660455667,"crystal":1}},{"step":0,"kind":"thread","id":"a400|perseus","cost":{"vacuum":329010.6850241645,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|pavo","cost":{"vacuum":363156.8377448621,"crystal":1}},{"step":0,"kind":"thread","id":"a2589|a2634","cost":{"vacuum":406501.3830982906,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|ngc5044","cost":{"vacuum":449581.59009506064,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|eridanus","cost":{"vacuum":499794.06341070513,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|fornax","cost":{"vacuum":554530.2261844415,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|virgo","cost":{"vacuum":620649.9698307106,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|local","cost":{"vacuum":693334.4331016575,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|virgo","cost":{"vacuum":771857.0118627965,"crystal":1}},{"step":0,"kind":"thread","id":"local|ngc5044","cost":{"vacuum":858364.6826884305,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|virgo","cost":{"vacuum":960286.8489267074,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|virgo","cost":{"vacuum":1072644.385306079,"crystal":1}},{"step":0,"kind":"thread","id":"cfa|coma","cost":{"vacuum":1197093.597090179,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|ngc5044","cost":{"vacuum":1337240.0714707593,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|ngc5044","cost":{"vacuum":1479989.1739957936,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|hydra","cost":{"vacuum":1650635.3858690765,"crystal":1}},{"step":0,"kind":"thread","id":"ngc5044|virgo","cost":{"vacuum":1834716.4544176732,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|local","cost":{"vacuum":2046565.296310441,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|centaurus","cost":{"vacuum":2290879.8407831253,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|ngc5044","cost":{"vacuum":2561508.368557767,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|local","cost":{"vacuum":2867377.7762834877,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|hydra","cost":{"vacuum":3138725.4622407765,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|fornax","cost":{"vacuum":3459038.1407166044,"crystal":1}},{"step":0,"kind":"enrich","id":"local","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"virgo","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"fornax","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"centaurus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hydra","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"pavo","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"coma","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hercules","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ursa","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"sloan","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ophiuchus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a400","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2199","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a3376","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ngc5044","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"eridanus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"antlia","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2319","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a539","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2589","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2256","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2634","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a3744","cost":{"ash":64}},{"step":226,"kind":"thread","id":"attractor|ophiuchus","cost":{"vacuum":4688328.582140306,"crystal":2}},{"step":226,"kind":"thread","id":"attractor|hydra","cost":{"vacuum":5059346.150760445,"crystal":1}},{"step":226,"kind":"thread","id":"attractor|centaurus","cost":{"vacuum":5354055.166479826,"crystal":1}},{"step":226,"kind":"thread","id":"attractor|pavo","cost":{"vacuum":5675291.508953046,"crystal":1}},{"step":226,"kind":"enrich","id":"attractor","cost":{"ash":64}},{"step":226,"kind":"strand","id":"attractor|centaurus","level":1,"cost":{"vacuum":1000000,"heat":200}},{"step":226,"kind":"strand","id":"attractor|centaurus","level":2,"cost":{"vacuum":1250000,"heat":240}},{"step":226,"kind":"strand","id":"attractor|hydra","level":1,"cost":{"vacuum":1562500,"heat":288}},{"step":226,"kind":"strand","id":"attractor|hydra","level":2,"cost":{"vacuum":1953125,"heat":345.59999999999997}},{"step":226,"kind":"strand","id":"attractor|ophiuchus","level":1,"cost":{"vacuum":2441406.25,"heat":414.71999999999997}},{"step":226,"kind":"strand","id":"attractor|ophiuchus","level":2,"cost":{"vacuum":3051757.8125,"heat":497.66399999999993}},{"step":226,"kind":"strand","id":"attractor|pavo","level":1,"cost":{"vacuum":3814697.265625,"heat":597.1967999999999}},{"step":226,"kind":"strand","id":"attractor|pavo","level":2,"cost":{"vacuum":4768371.58203125,"heat":716.6361599999999}}]},"best":{"complete":true,"steps":344,"first":248,"second":96,"count":44,"voids":7,"lan":957.21679490815,"mass":381.34594884276123,"cost":{"vacuum":35743704.70477184,"crystal":69,"ash":1344,"heat":3299.81696},"actions":[{"step":0,"kind":"thread","id":"local|virgo","cost":{"vacuum":12325.714285714414,"crystal":1}},{"step":0,"kind":"thread","id":"local|perseus","cost":{"vacuum":16051.199999999322,"crystal":1}},{"step":0,"kind":"thread","id":"a2634|fornax","cost":{"vacuum":20493.910335581717,"crystal":2}},{"step":0,"kind":"thread","id":"a2256|a2634","cost":{"vacuum":27545.35562923922,"crystal":4}},{"step":0,"kind":"thread","id":"a2319|a2589","cost":{"vacuum":29660.027014244253,"crystal":3}},{"step":0,"kind":"thread","id":"a2319|hercules","cost":{"vacuum":31318.68483914879,"crystal":3}},{"step":0,"kind":"thread","id":"a2199|a2256","cost":{"vacuum":34758.52003407115,"crystal":3}},{"step":0,"kind":"thread","id":"cfa|ursa","cost":{"vacuum":38841.70078663887,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|a2319","cost":{"vacuum":42345.278981820615,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|ursa","cost":{"vacuum":47106.31895754884,"crystal":3}},{"step":0,"kind":"thread","id":"a2399|a2589","cost":{"vacuum":51264.058022585356,"crystal":2}},{"step":0,"kind":"thread","id":"a3744|ophiuchus","cost":{"vacuum":56665.04455206063,"crystal":2}},{"step":0,"kind":"thread","id":"a3744|pavo","cost":{"vacuum":62503.79735503167,"crystal":2}},{"step":0,"kind":"thread","id":"a2399|a3744","cost":{"vacuum":68484.50311641414,"crystal":2}},{"step":0,"kind":"thread","id":"hercules|ophiuchus","cost":{"vacuum":76335.36586572416,"crystal":2}},{"step":0,"kind":"thread","id":"cfa|hercules","cost":{"vacuum":82977.82503525686,"crystal":2}},{"step":0,"kind":"thread","id":"ophiuchus|pavo","cost":{"vacuum":90054.65156338923,"crystal":2}},{"step":0,"kind":"thread","id":"a539|perseus","cost":{"vacuum":100805.15469541305,"crystal":2}},{"step":0,"kind":"thread","id":"a400|a539","cost":{"vacuum":108745.63757497696,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|pavo","cost":{"vacuum":119736.70010843301,"crystal":1}},{"step":0,"kind":"thread","id":"a2199|hercules","cost":{"vacuum":133774.75607965034,"crystal":1}},{"step":0,"kind":"thread","id":"a400|perseus","cost":{"vacuum":148827.72520813457,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|pavo","cost":{"vacuum":164273.71059811587,"crystal":1}},{"step":0,"kind":"thread","id":"a2589|a2634","cost":{"vacuum":183880.58167787365,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|ngc5044","cost":{"vacuum":203367.8795094135,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|fornax","cost":{"vacuum":223965.45776350182,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|virgo","cost":{"vacuum":250670.11326052537,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|local","cost":{"vacuum":280026.1489103433,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|virgo","cost":{"vacuum":311740.1014896563,"crystal":1}},{"step":0,"kind":"thread","id":"local|ngc5044","cost":{"vacuum":346679.0988276901,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|virgo","cost":{"vacuum":387843.75233065523,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|virgo","cost":{"vacuum":433223.0768113652,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|ngc5044","cost":{"vacuum":476516.90447061625,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|hydra","cost":{"vacuum":531460.4176193988,"crystal":1}},{"step":0,"kind":"thread","id":"ngc5044|virgo","cost":{"vacuum":590729.5950550643,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|centaurus","cost":{"vacuum":658573.2115868938,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|ngc5044","cost":{"vacuum":736372.4464095512,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|local","cost":{"vacuum":824302.5921055597,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|fornax","cost":{"vacuum":887848.9362700798,"crystal":1}},{"step":0,"kind":"enrich","id":"local","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"virgo","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"fornax","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"centaurus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hydra","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"pavo","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hercules","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ursa","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ophiuchus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a400","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2199","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ngc5044","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"eridanus","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"antlia","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2319","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a539","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2589","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2256","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2634","cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a3744","cost":{"ash":64}},{"step":60,"kind":"thread","id":"eridanus|local","cost":{"vacuum":1036853.6706323542,"crystal":1}},{"step":248,"kind":"thread","id":"attractor|ophiuchus","cost":{"vacuum":1347782.435528913,"crystal":2}},{"step":248,"kind":"thread","id":"attractor|hydra","cost":{"vacuum":1454441.120708053,"crystal":1}},{"step":248,"kind":"thread","id":"attractor|centaurus","cost":{"vacuum":1539162.9203898632,"crystal":1}},{"step":248,"kind":"thread","id":"attractor|pavo","cost":{"vacuum":1631510.6926190238,"crystal":1}},{"step":248,"kind":"enrich","id":"attractor","cost":{"ash":64}},{"step":248,"kind":"strand","id":"attractor|centaurus","level":1,"cost":{"vacuum":1000000,"heat":200}},{"step":248,"kind":"strand","id":"attractor|centaurus","level":2,"cost":{"vacuum":1250000,"heat":240}},{"step":248,"kind":"strand","id":"attractor|hydra","level":1,"cost":{"vacuum":1562500,"heat":288}},{"step":248,"kind":"strand","id":"attractor|hydra","level":2,"cost":{"vacuum":1953125,"heat":345.59999999999997}},{"step":248,"kind":"strand","id":"attractor|ophiuchus","level":1,"cost":{"vacuum":2441406.25,"heat":414.71999999999997}},{"step":248,"kind":"strand","id":"attractor|ophiuchus","level":2,"cost":{"vacuum":3051757.8125,"heat":497.66399999999993}},{"step":248,"kind":"strand","id":"attractor|pavo","level":1,"cost":{"vacuum":3814697.265625,"heat":597.1967999999999}},{"step":248,"kind":"strand","id":"attractor|pavo","level":2,"cost":{"vacuum":4768371.58203125,"heat":716.6361599999999}}]},"plan":[0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,2,0,2,0,0,0,2,0,0,0,0,0,2,0,0,2,0,3,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,2,0],"lowerBound":{"first":203,"second":81},"proven":false});

;
/* Checkpointed parallel route search; evaluated plans are not an exhaustive proof. */
globalThis.OGWebImmediateRouteResult=Object.freeze({"tested":11042327,"attempted":12445536,"plan":[0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,2,0,0,0,0,0,2,2,0,0,0,0,2,0,0,2,0,0,0,0,0,0,0,2,0,0,0,2,0,0,0,0,0,2,0],"baseline":{"complete":true,"steps":384,"first":246,"second":138,"count":55,"voids":7,"lan":1087.98563381265,"mass":381.026648419278,"cost":{"vacuum":85919786.99941137,"crystal":89,"ash":1088,"heat":3299.81696},"actions":[{"step":0,"kind":"thread","id":"local|virgo","seconds":60,"cost":{"vacuum":12325.714285714414,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|fornax","seconds":60,"cost":{"vacuum":13405.167344515507,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|hydra","seconds":60,"cost":{"vacuum":15258.304059249209,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|local","seconds":60,"cost":{"vacuum":17485.332480000274,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|ngc5044","seconds":60,"cost":{"vacuum":19593.896255999607,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|centaurus","seconds":60,"cost":{"vacuum":21981.8065256995,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|local","seconds":60,"cost":{"vacuum":24633.307111096616,"crystal":1}},{"step":0,"kind":"thread","id":"ngc5044|virgo","seconds":60,"cost":{"vacuum":27701.425430016472,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|hydra","seconds":60,"cost":{"vacuum":31262.25906601461,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|ngc5044","seconds":60,"cost":{"vacuum":35161.20825603313,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|ngc5044","seconds":60,"cost":{"vacuum":39852.05117386172,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|virgo","seconds":60,"cost":{"vacuum":44910.83493133675,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|virgo","seconds":60,"cost":{"vacuum":50435.04258260119,"crystal":1}},{"step":0,"kind":"thread","id":"local|ngc5044","seconds":60,"cost":{"vacuum":56550.87072701856,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|virgo","seconds":60,"cost":{"vacuum":63788.20115167609,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|local","seconds":60,"cost":{"vacuum":71875.73779870168,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|virgo","seconds":60,"cost":{"vacuum":80709.06768304767,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|fornax","seconds":60,"cost":{"vacuum":90455.89203740015,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|eridanus","seconds":60,"cost":{"vacuum":102267.76760163927,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|ngc5044","seconds":60,"cost":{"vacuum":115396.39642418541,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|pavo","seconds":60,"cost":{"vacuum":130957.99633140609,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|pavo","seconds":60,"cost":{"vacuum":150197.71661601838,"crystal":1}},{"step":0,"kind":"thread","id":"ophiuchus|pavo","seconds":60,"cost":{"vacuum":177751.91416215853,"crystal":2}},{"step":0,"kind":"thread","id":"a2634|perseus","seconds":60,"cost":{"vacuum":205606.0219022356,"crystal":2}},{"step":0,"kind":"thread","id":"a2589|a2634","seconds":60,"cost":{"vacuum":205946.2514792185,"crystal":1}},{"step":0,"kind":"thread","id":"a2399|a2589","seconds":60,"cost":{"vacuum":280597.1926729897,"crystal":2}},{"step":0,"kind":"thread","id":"a2256|a2319","seconds":60,"cost":{"vacuum":325633.74695084273,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|ursa","seconds":60,"cost":{"vacuum":362245.98151292274,"crystal":3}},{"step":0,"kind":"thread","id":"cfa|coma","seconds":60,"cost":{"vacuum":307264.1102974516,"crystal":1}},{"step":0,"kind":"thread","id":"a400|perseus","seconds":60,"cost":{"vacuum":368491.9672270643,"crystal":1}},{"step":0,"kind":"thread","id":"a2199|hercules","seconds":60,"cost":{"vacuum":415484.08649166604,"crystal":1}},{"step":0,"kind":"thread","id":"borealis|hercules","seconds":60,"cost":{"vacuum":567058.205419353,"crystal":2}},{"step":0,"kind":"thread","id":"a400|a539","seconds":60,"cost":{"vacuum":531452.1413383664,"crystal":1}},{"step":0,"kind":"enrich","id":"eridanus","seconds":60,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"fornax","seconds":60,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2256","seconds":60,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a400","seconds":60,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2589","seconds":60,"cost":{"ash":64}},{"step":1,"kind":"thread","id":"a539|perseus","seconds":120,"cost":{"vacuum":617975.2802691133,"crystal":2}},{"step":2,"kind":"thread","id":"a3376|a539","seconds":180,"cost":{"vacuum":787543.8405053696,"crystal":2}},{"step":4,"kind":"thread","id":"a3376|horologium","seconds":300,"cost":{"vacuum":862269.6622874549,"crystal":2}},{"step":5,"kind":"thread","id":"cfa|hercules","seconds":360,"cost":{"vacuum":896479.830996485,"crystal":2}},{"step":7,"kind":"thread","id":"a2399|a3744","seconds":480,"cost":{"vacuum":1039500.8605678255,"crystal":2}},{"step":8,"kind":"thread","id":"coma|ngc5044","seconds":540,"cost":{"vacuum":1073150.967767626,"crystal":2}},{"step":10,"kind":"thread","id":"local|perseus","seconds":660,"cost":{"vacuum":1190672.6217700567,"crystal":1}},{"step":13,"kind":"thread","id":"cfa|ursa","seconds":840,"cost":{"vacuum":1634906.7485172618,"crystal":3}},{"step":16,"kind":"thread","id":"a2199|a2256","seconds":1020,"cost":{"vacuum":1835236.634931744,"crystal":3}},{"step":16,"kind":"enrich","id":"a2199","seconds":1020,"cost":{"ash":64}},{"step":18,"kind":"thread","id":"a2319|hercules","seconds":1140,"cost":{"vacuum":2074294.2109702635,"crystal":3}},{"step":21,"kind":"thread","id":"a2319|a2589","seconds":1320,"cost":{"vacuum":2464191.336600447,"crystal":3}},{"step":24,"kind":"thread","id":"a2634|fornax","seconds":1500,"cost":{"vacuum":2392113.510357627,"crystal":2}},{"step":27,"kind":"thread","id":"a3744|pavo","seconds":1680,"cost":{"vacuum":2630880.678089364,"crystal":2}},{"step":30,"kind":"thread","id":"hercules|ophiuchus","seconds":1860,"cost":{"vacuum":2868814.8276226423,"crystal":2}},{"step":33,"kind":"thread","id":"a3744|ophiuchus","seconds":2040,"cost":{"vacuum":3350919.931275818,"crystal":2}},{"step":36,"kind":"thread","id":"a2256|a2634","seconds":2220,"cost":{"vacuum":4517096.867414245,"crystal":4}},{"step":39,"kind":"thread","id":"ophiuchus|shapley","seconds":2400,"cost":{"vacuum":4462830.0276258765,"crystal":3}},{"step":42,"kind":"thread","id":"shapley|sloan","seconds":2580,"cost":{"vacuum":5342115.053958851,"crystal":3}},{"step":68,"kind":"enrich","id":"virgo","seconds":4140,"cost":{"ash":64}},{"step":97,"kind":"enrich","id":"hydra","seconds":5880,"cost":{"ash":64}},{"step":100,"kind":"enrich","id":"local","seconds":6060,"cost":{"ash":64}},{"step":136,"kind":"enrich","id":"a3744","seconds":8220,"cost":{"ash":64}},{"step":170,"kind":"enrich","id":"a2634","seconds":10260,"cost":{"ash":64}},{"step":174,"kind":"enrich","id":"a539","seconds":10500,"cost":{"ash":64}},{"step":211,"kind":"enrich","id":"coma","seconds":12720,"cost":{"ash":64}},{"step":246,"kind":"thread","id":"attractor|pavo","seconds":14820,"cost":{"vacuum":4039560.3966559456,"crystal":1}},{"step":246,"kind":"thread","id":"attractor|centaurus","seconds":14820,"cost":{"vacuum":4780406.398642701,"crystal":1}},{"step":246,"kind":"thread","id":"attractor|hydra","seconds":14820,"cost":{"vacuum":5666467.688851699,"crystal":1}},{"step":246,"kind":"thread","id":"attractor|ophiuchus","seconds":14820,"cost":{"vacuum":6586764.098249218,"crystal":2}},{"step":246,"kind":"enrich","id":"attractor","seconds":14820,"cost":{"ash":64}},{"step":246,"kind":"enrich","id":"ophiuchus","seconds":14820,"cost":{"ash":64}},{"step":246,"kind":"strand","id":"attractor|centaurus","level":1,"seconds":14820,"cost":{"vacuum":1000000,"heat":200}},{"step":246,"kind":"strand","id":"attractor|centaurus","level":2,"seconds":14820,"cost":{"vacuum":1250000,"heat":240}},{"step":246,"kind":"strand","id":"attractor|hydra","level":1,"seconds":14820,"cost":{"vacuum":1562500,"heat":288}},{"step":246,"kind":"strand","id":"attractor|hydra","level":2,"seconds":14820,"cost":{"vacuum":1953125,"heat":345.59999999999997}},{"step":246,"kind":"strand","id":"attractor|ophiuchus","level":1,"seconds":14820,"cost":{"vacuum":2441406.25,"heat":414.71999999999997}},{"step":246,"kind":"strand","id":"attractor|ophiuchus","level":2,"seconds":14820,"cost":{"vacuum":3051757.8125,"heat":497.66399999999993}},{"step":246,"kind":"strand","id":"attractor|pavo","level":1,"seconds":14820,"cost":{"vacuum":3814697.265625,"heat":597.1967999999999}},{"step":246,"kind":"strand","id":"attractor|pavo","level":2,"seconds":14820,"cost":{"vacuum":4768371.58203125,"heat":716.6361599999999}},{"step":323,"kind":"enrich","id":"pavo","seconds":19440,"cost":{"ash":64}},{"step":369,"kind":"enrich","id":"centaurus","seconds":22200,"cost":{"ash":64}}],"remaining":{"vacuum":557196562.5241451,"crystal":1996,"ash":997},"income":{"web":536220987.7762617,"vacuum":101873413.3247996,"crystal":1280,"ash":1280}},"best":{"complete":true,"steps":346,"first":250,"second":96,"count":44,"voids":7,"lan":956.6587967693348,"mass":381.69052739610476,"cost":{"vacuum":35723884.27165286,"crystal":70,"ash":1344,"heat":3299.81696},"actions":[{"step":0,"kind":"thread","id":"local|virgo","seconds":0,"cost":{"vacuum":12325.714285714414,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|ngc5044","seconds":0,"cost":{"vacuum":15006.100092004768,"crystal":1}},{"step":0,"kind":"thread","id":"a2634|fornax","seconds":0,"cost":{"vacuum":20493.910335581717,"crystal":2}},{"step":0,"kind":"thread","id":"a2256|a2634","seconds":0,"cost":{"vacuum":27545.35562923922,"crystal":4}},{"step":0,"kind":"thread","id":"a2319|a2589","seconds":0,"cost":{"vacuum":29660.027014244253,"crystal":3}},{"step":0,"kind":"thread","id":"a2319|hercules","seconds":0,"cost":{"vacuum":31318.68483914879,"crystal":3}},{"step":0,"kind":"thread","id":"a2199|a2256","seconds":0,"cost":{"vacuum":34758.52003407115,"crystal":3}},{"step":0,"kind":"thread","id":"cfa|ursa","seconds":0,"cost":{"vacuum":38841.70078663887,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|a2319","seconds":0,"cost":{"vacuum":42345.278981820615,"crystal":3}},{"step":0,"kind":"thread","id":"a2256|ursa","seconds":0,"cost":{"vacuum":47106.31895754884,"crystal":3}},{"step":0,"kind":"thread","id":"a2399|a2589","seconds":0,"cost":{"vacuum":51264.058022585356,"crystal":2}},{"step":0,"kind":"thread","id":"a3744|ophiuchus","seconds":0,"cost":{"vacuum":56665.04455206063,"crystal":2}},{"step":0,"kind":"thread","id":"a3744|pavo","seconds":0,"cost":{"vacuum":62503.79735503167,"crystal":2}},{"step":0,"kind":"thread","id":"a2399|a3744","seconds":0,"cost":{"vacuum":68484.50311641414,"crystal":2}},{"step":0,"kind":"thread","id":"hercules|ophiuchus","seconds":0,"cost":{"vacuum":76335.36586572416,"crystal":2}},{"step":0,"kind":"thread","id":"a2634|perseus","seconds":0,"cost":{"vacuum":83040.82381787176,"crystal":2}},{"step":0,"kind":"thread","id":"cfa|hercules","seconds":0,"cost":{"vacuum":92935.16403948769,"crystal":2}},{"step":0,"kind":"thread","id":"ophiuchus|pavo","seconds":0,"cost":{"vacuum":100861.20975099594,"crystal":2}},{"step":0,"kind":"thread","id":"a539|perseus","seconds":0,"cost":{"vacuum":112901.77325886262,"crystal":2}},{"step":0,"kind":"thread","id":"a400|a539","seconds":0,"cost":{"vacuum":121795.11408397421,"crystal":1}},{"step":0,"kind":"thread","id":"fornax|pavo","seconds":0,"cost":{"vacuum":134105.10412144498,"crystal":1}},{"step":0,"kind":"thread","id":"a2199|hercules","seconds":0,"cost":{"vacuum":149827.7268092084,"crystal":1}},{"step":0,"kind":"thread","id":"a400|perseus","seconds":0,"cost":{"vacuum":166687.05223311073,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|pavo","seconds":0,"cost":{"vacuum":183986.55586988977,"crystal":1}},{"step":0,"kind":"thread","id":"a2589|a2634","seconds":0,"cost":{"vacuum":205946.2514792185,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|fornax","seconds":0,"cost":{"vacuum":223965.45776350182,"crystal":1}},{"step":0,"kind":"thread","id":"hydra|virgo","seconds":0,"cost":{"vacuum":250670.11326052537,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|local","seconds":0,"cost":{"vacuum":280026.1489103433,"crystal":1}},{"step":0,"kind":"thread","id":"centaurus|virgo","seconds":0,"cost":{"vacuum":311740.1014896563,"crystal":1}},{"step":0,"kind":"thread","id":"local|ngc5044","seconds":0,"cost":{"vacuum":346679.0988276901,"crystal":1}},{"step":0,"kind":"thread","id":"eridanus|virgo","seconds":0,"cost":{"vacuum":387843.75233065523,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|virgo","seconds":0,"cost":{"vacuum":433223.0768113652,"crystal":1}},{"step":0,"kind":"thread","id":"antlia|ngc5044","seconds":0,"cost":{"vacuum":476516.90447061625,"crystal":1}},{"step":0,"kind":"enrich","id":"local","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"virgo","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"fornax","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"centaurus","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hydra","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"pavo","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"hercules","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ursa","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ophiuchus","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a400","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"a2199","seconds":0,"cost":{"ash":64}},{"step":0,"kind":"enrich","id":"ngc5044","seconds":0,"cost":{"ash":64}},{"step":1,"kind":"thread","id":"ngc5044|virgo","seconds":60,"cost":{"vacuum":527437.1384420216,"crystal":1}},{"step":1,"kind":"thread","id":"eridanus|local","seconds":60,"cost":{"vacuum":588338.6181672048,"crystal":1}},{"step":2,"kind":"thread","id":"antlia|centaurus","seconds":120,"cost":{"vacuum":658573.2115868938,"crystal":1}},{"step":2,"kind":"thread","id":"centaurus|ngc5044","seconds":120,"cost":{"vacuum":736372.4464095512,"crystal":1}},{"step":3,"kind":"thread","id":"fornax|local","seconds":180,"cost":{"vacuum":824302.5921055597,"crystal":1}},{"step":3,"kind":"thread","id":"antlia|hydra","seconds":180,"cost":{"vacuum":902308.5677207954,"crystal":1}},{"step":4,"kind":"thread","id":"eridanus|fornax","seconds":240,"cost":{"vacuum":994390.8086224895,"crystal":1}},{"step":8,"kind":"enrich","id":"eridanus","seconds":490,"cost":{"ash":64}},{"step":27,"kind":"enrich","id":"antlia","seconds":1660,"cost":{"ash":64}},{"step":45,"kind":"enrich","id":"a2319","seconds":2740,"cost":{"ash":64}},{"step":65,"kind":"enrich","id":"a539","seconds":3910,"cost":{"ash":64}},{"step":84,"kind":"enrich","id":"a2589","seconds":5080,"cost":{"ash":64}},{"step":104,"kind":"enrich","id":"a2256","seconds":6250,"cost":{"ash":64}},{"step":123,"kind":"enrich","id":"a2634","seconds":7420,"cost":{"ash":64}},{"step":141,"kind":"enrich","id":"a3744","seconds":8500,"cost":{"ash":64}},{"step":250,"kind":"thread","id":"attractor|ophiuchus","seconds":15000,"cost":{"vacuum":1347782.435528913,"crystal":2}},{"step":250,"kind":"thread","id":"attractor|hydra","seconds":15000,"cost":{"vacuum":1454441.120708053,"crystal":1}},{"step":250,"kind":"thread","id":"attractor|centaurus","seconds":15000,"cost":{"vacuum":1539162.9203898632,"crystal":1}},{"step":250,"kind":"thread","id":"attractor|pavo","seconds":15000,"cost":{"vacuum":1631510.6926190238,"crystal":1}},{"step":250,"kind":"enrich","id":"attractor","seconds":15000,"cost":{"ash":64}},{"step":250,"kind":"strand","id":"attractor|centaurus","level":1,"seconds":15000,"cost":{"vacuum":1000000,"heat":200}},{"step":250,"kind":"strand","id":"attractor|centaurus","level":2,"seconds":15000,"cost":{"vacuum":1250000,"heat":240}},{"step":250,"kind":"strand","id":"attractor|hydra","level":1,"seconds":15000,"cost":{"vacuum":1562500,"heat":288}},{"step":250,"kind":"strand","id":"attractor|hydra","level":2,"seconds":15000,"cost":{"vacuum":1953125,"heat":345.59999999999997}},{"step":250,"kind":"strand","id":"attractor|ophiuchus","level":1,"seconds":15000,"cost":{"vacuum":2441406.25,"heat":414.71999999999997}},{"step":250,"kind":"strand","id":"attractor|ophiuchus","level":2,"seconds":15000,"cost":{"vacuum":3051757.8125,"heat":497.66399999999993}},{"step":250,"kind":"strand","id":"attractor|pavo","level":1,"seconds":15000,"cost":{"vacuum":3814697.265625,"heat":597.1967999999999}},{"step":250,"kind":"strand","id":"attractor|pavo","level":2,"seconds":15000,"cost":{"vacuum":4768371.58203125,"heat":716.6361599999999}}],"remaining":{"vacuum":500701110.9500962,"crystal":1890,"ash":616},"income":{"web":439876152.01525426,"vacuum":91526894.78399974,"crystal":1155,"ash":1155}},"lowerBound":{"first":203,"second":81},"proven":false,"economy":{"policy":"earlyAll","purchasePolicy":"immediate-or-skip","initial":{"vacuum":5021948.422496,"crystal":805,"ash":805},"xSeconds":17363.666666666664,"trueVacuum":{"interval":90,"firstCrystal":30,"firstAsh":40,"firstVacuum":90,"vacuum":397943.0207999999,"crystal":5,"ash":5},"latentUnlimited":true}});

;
/* Winter event data: og_data.json winter/observe. */
const OGEventsData={"objects":[{"id":"m45","places":[[56.85,24.1167,""]],"join":0,"con":"tau","from":["aldebaran"],"ways":0},{"id":"sirius","places":[[101.2885,-16.7131,""]],"join":0,"con":"cma","from":["alnitak"],"ways":0},{"id":"m42","places":[[83.8221,-5.3911,""]],"join":0,"con":"ori","from":["alnilam"],"ways":0},{"id":"ngc2264","places":[[100.2167,9.8769,"p1"]],"join":0,"con":"mon","from":["betelgeuse","procyon"],"ways":1},{"id":"m79","places":[[81.0442,-24.5242,"p1"]],"join":0,"con":"lep","from":["arneb","nihal"],"ways":1},{"id":"m1","places":[[83.6329,22.0145,"p1"]],"join":0,"con":"tau","from":["zetatau"],"ways":1},{"id":"ngc2237","places":[[98.4375,4.9983,"Ln"]],"join":0,"con":"mon","from":["betelgeuse","procyon"],"ways":8},{"id":"sh2_302","places":[[112.8792,-16.9667,"p1 Ln"]],"join":0,"con":"pup","from":["sirius"],"ways":9},{"id":"b33","places":[[85.2458,-2.4583,"p1 Ln"]],"join":0,"con":"ori","from":["alnitak"],"ways":9},{"id":"triangle","places":[[101.2885,-16.7131,""],[114.8273,5.2275,""],[88.7929,7.407,""]],"join":2,"con":"ori","from":["sirius"],"ways":4},{"id":"hexagon","places":[[101.2885,-16.7131,""],[114.8273,5.2275,""],[116.3307,28.0263,""],[79.1721,45.999,""],[68.98,16.5098,""],[78.6345,-8.2016,""]],"join":2,"con":"gem","from":["sirius"],"ways":4},{"id":"comet46p","places":[[45.9741,-4.8269,"p1"],[60.1431,22.1035,"p1"],[82.5753,47.1748,"p1"]],"join":1,"con":"tau","from":["acamar","alcyone","capella"],"ways":5}],"stars":[["sirius","シリウス",101.2885,-16.7131,-1.46,"w"],["mirzam","ミルザム",95.675,-17.9559,1.98,"b"],["adhara","アダラ",104.6565,-28.9721,1.5,"b"],["wezen","ウェズン",107.0979,-26.3932,1.84,"y"],["aludra","アルドラ",111.0238,-29.3031,2.45,"b"],["furud",null,95.0783,-30.0634,3,"b"],["o2cma",null,105.7561,-23.8333,3,"b"],["gcma",null,105.9395,-15.6332,4.1,"o"],["procyon","プロキオン",114.8273,5.2275,0.34,"w"],["gomeisa","ゴメイサ",111.7878,8.2894,2.9,"b"],["betelgeuse","ベテルギウス",88.7929,7.407,0.5,"r"],["rigel","リゲル",78.6345,-8.2016,0.13,"b"],["bellatrix","ベラトリックス",81.2828,6.3497,1.64,"b"],["mintaka","ミンタカ",83.0017,-0.2991,2.2,"b"],["alnilam","アルニラム",84.0534,-1.2019,1.69,"b"],["alnitak","アルニタク",85.1897,-1.9426,1.77,"b"],["saiph","サイフ",86.9391,-9.6696,2.07,"b"],["meissa",null,83.7845,9.9342,3.4,"b"],["pi3ori",null,72.4589,6.9613,3.2,"w"],["pi4ori",null,72.8015,5.6051,3.7,"b"],["pi2ori",null,72.653,8.9003,4.4,"w"],["iotaori",null,83.8583,-5.9099,2.8,"b"],["aldebaran","アルデバラン",68.98,16.5098,0.86,"o"],["elnath","エルナト",81.5729,28.6079,1.65,"b"],["zetatau",null,84.4112,21.1426,3,"b"],["ain","アイン",67.1539,19.1805,3.5,"o"],["gammatau",null,64.948,15.6277,3.65,"o"],["deltatau",null,65.7335,17.5426,3.8,"o"],["theta2tau",null,67.1653,15.8709,3.4,"w"],["alcyone","すばる",56.8711,24.1053,2.87,"b"],["lambdatau",null,60.1701,12.4904,3.4,"b"],["omicrontau",null,51.2035,9.0291,3.6,"y"],["castor","カストル",113.65,31.8886,1.58,"w"],["pollux","ポルックス",116.3307,28.0263,1.14,"o"],["alhena","アルヘナ",99.4279,16.3994,1.9,"w"],["mebsuta",null,100.983,25.1312,3,"y"],["tejat",null,95.74,22.5139,2.9,"r"],["propus",null,93.7196,22.5068,3.3,"r"],["wasat",null,110.0308,21.9823,3.5,"w"],["kappagem",null,116.112,24.3981,3.6,"y"],["xigem",null,101.3226,12.8961,3.35,"w"],["zetagem",null,106.0273,20.5703,3.9,"y"],["lambdagem",null,109.5234,16.5405,3.6,"w"],["capella","カペラ",79.1721,45.999,0.08,"y"],["menkalinan","メンカリナン",89.8824,44.9474,1.9,"w"],["thetaaur",null,89.9302,37.2128,2.6,"w"],["hassaleh","ハッサレ",74.2484,33.1661,2.7,"o"],["epsaur",null,75.4922,43.8233,3,"w"],["etaaur",null,76.6286,41.2346,3.2,"b"],["arneb","アルネブ",83.1825,-17.8223,2.6,"w"],["nihal","ニハル",82.0614,-20.7592,2.8,"y"],["epslep",null,76.3652,-22.3709,3.2,"o"],["mulep",null,78.2328,-16.2054,3.3,"b"],["zetalep",null,86.739,-14.8219,3.5,"w"],["gammalep",null,86.1165,-22.4475,3.6,"y"],["deltalep",null,87.8298,-20.8775,3.8,"o"],["etalep",null,89.1013,-14.168,3.7,"w"],["achernar","アケルナル",24.4281,-57.2367,0.46,"b"],["cursa","クルサ",76.9626,-5.0862,2.8,"w"],["zaurak","ザウラク",59.5072,-13.5082,2.95,"r"],["deltaeri",null,55.8123,-9.7652,3.5,"o"],["epseri",null,53.2351,-9.4583,3.7,"o"],["etaeri",null,44.1067,-8.8976,3.9,"o"],["acamar","アカマル",44.5655,-40.3047,2.9,"w"],["o2eri",null,63.8235,-7.6446,4.4,"o"],["upsilon4eri",null,64.4734,-33.7983,3.6,"b"],["taueri",null,49.879,-21.7579,4.1,"w"],["regulus","レグルス",152.0936,11.9672,1.35,"b"],["denebola","デネボラ",177.2662,14.5723,2.1,"w"],["algieba","アルギエバ",154.9923,19.8419,2,"o"],["zosma","ゾスマ",168.5267,20.524,2.6,"w"],["chertan",null,168.5602,15.4297,3.3,"w"],["epsleo",null,146.4629,23.7743,3,"y"],["muleo",null,148.1915,26.0071,3.9,"o"],["adhafera",null,154.1725,23.4173,3.4,"w"],["etaleo",null,151.8331,16.7627,3.5,"w"],["spica","スピカ",201.2983,-11.1613,0.97,"b"],["porrima","ポリマ",190.4167,-1.4495,2.7,"w"],["vindemiatrix","ヴィンデミアトリックス",195.5448,10.9591,2.8,"y"],["deltavir",null,193.902,3.3976,3.4,"r"],["zetavir",null,203.674,-0.5959,3.4,"w"],["betavir",null,177.672,1.7654,3.6,"y"],["etavir",null,184.9766,-0.6667,3.9,"w"],["arcturus","アークトゥルス",213.9181,19.1873,-0.05,"o"],["izar","イザール",221.2468,27.0742,2.4,"o"],["etaboo",null,208.6713,18.3986,2.7,"y"],["gammaboo",null,218.0198,38.3079,3,"w"],["deltaboo",null,228.8754,33.3151,3.5,"y"],["betaboo",null,225.4866,40.3906,3.5,"y"],["rhoboo",null,217.9578,30.3711,3.6,"o"],["alphecca","アルフェッカ",233.6716,26.7149,2.2,"w"],["betacrb",null,231.9577,29.1055,3.7,"w"],["gammacrb",null,235.686,26.2955,3.8,"w"],["deltacrb",null,237.3988,26.0686,4.6,"y"],["epscrb",null,239.3971,26.878,4.1,"o"],["thetacrb",null,233.2325,31.3592,4.1,"b"],["zetaher",null,250.3228,31.6019,2.8,"y"],["kornephoros","コルネフォロス",247.5553,21.4896,2.8,"y"],["etaher",null,250.7239,38.9225,3.5,"y"],["piher",null,258.7619,36.8092,3.2,"o"],["epsher",null,255.0725,30.9263,3.9,"w"],["deltaher",null,258.758,24.8396,3.1,"w"],["rasalgethi","ラス・アルゲティ",258.6619,14.3903,3.1,"r"],["muher",null,266.6155,27.7225,3.4,"y"],["vega","ベガ",279.2341,38.783,0.03,"w"],["sheliak","シェリアク",282.52,33.3627,3.5,"b"],["sulafat","スラファト",284.7359,32.6896,3.25,"b"],["epslyr",null,281.0848,39.67,4.7,"w"],["zetalyr",null,281.1931,37.6051,4.3,"w"],["delta2lyr",null,283.6262,36.8986,4.3,"r"],["deneb","デネブ",310.358,45.2803,1.25,"w"],["sadr","サドル",305.5571,40.2567,2.2,"y"],["albireo","アルビレオ",292.6804,27.9597,3.1,"o"],["gienahcyg",null,311.5518,33.9694,2.5,"o"],["deltacyg",null,296.2435,45.1307,2.9,"w"],["etacyg",null,299.0767,35.0835,3.9,"o"],["zetacyg",null,318.2341,30.2271,3.2,"y"],["kappacyg",null,289.2755,53.3682,3.8,"y"],["altair","アルタイル",297.6945,8.8674,0.76,"w"],["tarazed",null,296.5649,10.6133,2.7,"o"],["alshain",null,298.8282,6.4079,3.7,"y"],["zetaaql",null,286.3525,13.8637,3,"w"],["deltaaql",null,291.374,3.1146,3.4,"w"],["lambdaaql",null,286.5623,-4.8823,3.4,"b"],["thetaaql",null,302.8261,-0.8215,3.2,"b"],["etaaql",null,298.1182,1.0057,3.9,"y"],["gammasge",null,299.6891,19.4921,3.5,"o"],["deltasge",null,296.847,18.5343,3.8,"r"],["alphasge",null,295.0241,18.0139,4.4,"y"],["betasge",null,295.2622,17.4761,4.4,"o"],["alphadel",null,309.9094,15.9121,3.8,"b"],["betadel",null,309.387,14.5952,3.6,"w"],["gammadel",null,311.6647,16.1248,4.3,"y"],["deltadel",null,310.8648,15.0747,4.4,"w"],["epsdel",null,308.3032,11.3033,4,"b"],["antares","アンタレス",247.352,-26.4319,0.96,"r"],["shaula","シャウラ",263.4022,-37.1037,1.62,"b"],["dschubba","ジュバ",240.0834,-22.6216,2.3,"b"],["acrab","アクラブ",241.3593,-19.8054,2.6,"b"],["pisco",null,239.713,-26.1141,2.9,"b"],["sigmasco",null,245.2972,-25.5927,2.9,"b"],["tausco",null,248.9707,-28.216,2.8,"b"],["epssco",null,252.5427,-34.2926,2.3,"o"],["mu1sco",null,252.9677,-38.0473,3,"b"],["zeta2sco",null,253.6463,-42.3608,3.6,"o"],["etasco",null,258.0383,-43.2385,3.3,"w"],["sargas","サルガス",264.3297,-42.9978,1.9,"w"],["iota1sco",null,266.8962,-40.127,3,"w"],["kappasco",null,265.622,-39.0299,2.4,"b"],["lesath",null,262.691,-37.2957,2.7,"b"],["kausaus","カウス・アウストラリス",276.043,-34.3835,1.85,"b"],["nunki","ヌンキ",283.8164,-26.2967,2,"b"],["ascella","アスケラ",285.653,-29.8801,2.6,"w"],["kausmed","カウス・メディア",275.2484,-29.828,2.7,"o"],["kausbor","カウス・ボレアリス",276.9928,-25.4212,2.8,"o"],["phisgr",null,281.414,-26.9908,3.2,"b"],["tausgr",null,286.7352,-27.6698,3.3,"o"],["alnasl","アルナスル",271.4522,-30.4236,3,"o"],["etasgr",null,274.4072,-36.7613,3.1,"r"],["musgr",null,273.4409,-21.0588,3.9,"b"],["rasalhague","ラス・アルハゲ",263.7333,12.5606,2.1,"w"],["sabik","サビク",257.5944,-15.7251,2.4,"w"],["zetaoph",null,249.2897,-10.5671,2.5,"b"],["yedprior",null,243.5865,-3.694,2.7,"r"],["cebalrai","ケバルライ",265.8682,4.5669,2.8,"o"],["kappaoph",null,254.4178,9.3751,3.2,"o"],["epsoph",null,244.5802,-4.6926,3.2,"y"],["thetaoph",null,260.5024,-24.9995,3.3,"b"],["nuoph",null,269.7567,-9.7734,3.3,"o"],["zubeneschamali","ズベン・エスカマリ",229.252,-9.3829,2.6,"b"],["zubenelgenubi","ズベン・エルゲヌビ",222.7199,-16.0416,2.75,"w"],["sigmalib",null,226.0178,-25.2819,3.3,"r"],["gammalib",null,233.8814,-14.7896,3.9,"o"],["gienahcrv","ギェナー",183.952,-17.542,2.6,"b"],["betacrv",null,188.5968,-23.3966,2.65,"y"],["algorab","アルゴラブ",187.4666,-16.5151,2.95,"w"],["epscrv",null,182.5314,-22.6198,3,"o"],["alphacrv",null,182.1031,-24.7288,4,"w"],["deltacrt",null,169.8355,-14.7791,3.6,"o"],["alphacrt",null,164.9448,-18.2991,4.1,"o"],["gammacrt",null,171.2208,-17.684,4.1,"w"],["alphard","アルファルド",141.8969,-8.6587,2,"o"],["gammahya",null,199.7302,-23.1714,3,"y"],["zetahya",null,133.8487,5.9455,3.1,"y"],["epshya",null,131.6944,6.4189,3.4,"y"],["deltahya",null,129.4142,5.7038,4.1,"w"],["sigmahya",null,129.6894,3.3415,4.4,"o"],["etahya",null,130.8062,3.3987,4.3,"b"],["iotahya",null,144.9639,-1.1427,3.9,"o"],["lambdahya",null,152.6475,-12.3538,3.6,"o"],["muhya",null,156.523,-16.8361,3.8,"o"],["nuhya",null,162.406,-16.1941,3.1,"o"],["xihya",null,173.2511,-31.8575,3.5,"y"],["pihya",null,211.5928,-26.682,3.3,"o"],["betacnc",null,124.129,9.1857,3.5,"o"],["deltacnc",null,131.1713,18.1549,3.9,"o"],["gammacnc",null,130.8217,21.4686,4.7,"w"],["acubens","アクベンス",134.6217,11.8578,4.25,"w"],["iotacnc",null,131.6743,28.76,4,"y"],["acrux","アクルックス",186.6497,-63.0991,0.76,"b"],["mimosa","ミモザ",191.9305,-59.6887,1.25,"b"],["gacrux","ガクルックス",187.7914,-57.1126,1.6,"r"],["deltacru",null,183.7865,-58.7489,2.8,"b"],["epscru",null,185.3409,-60.4014,3.6,"o"],["rigilkent","リギル・ケンタウルス",219.9204,-60.8351,-0.27,"y"],["hadar","ハダル",210.956,-60.373,0.61,"b"],["menkent","メンケント",211.6722,-36.3687,2.06,"o"],["gammacen",null,190.38,-48.9599,2.2,"w"],["epscen",null,204.972,-53.4664,2.3,"b"],["etacen",null,218.8769,-42.1577,2.35,"b"],["zetacen",null,208.8851,-47.2883,2.55,"b"],["deltacen",null,182.0897,-50.7224,2.6,"b"],["iotacen",null,200.1503,-36.7121,2.75,"w"],["kappacen",null,224.7904,-42.1041,3.1,"b"],["canopus","カノープス",95.9879,-52.6957,-0.74,"w"],["miaplacidus",null,138.301,-69.7175,1.7,"w"],["avior",null,125.6286,-59.5095,1.9,"o"],["aspidiske",null,139.2726,-59.2752,2.2,"w"],["thetacar",null,160.7393,-64.3945,2.75,"b"],["upsiloncar",null,146.7756,-65.072,3,"w"],["omegacar",null,153.4345,-70.0379,3.3,"b"],["regor","レゴル",122.3832,-47.3366,1.8,"b"],["deltavel",null,131.1758,-54.7086,1.95,"w"],["suhail","スハイル",136.9991,-43.4326,2.2,"o"],["kappavel",null,140.5285,-55.0107,2.5,"b"],["muvel",null,161.6922,-49.4201,2.7,"y"],["naos","ナオス",120.8961,-40.0032,2.2,"b"],["pipup",null,109.2857,-37.0975,2.7,"o"],["rhopup",null,121.8863,-24.3044,2.8,"y"],["taupup",null,102.4839,-50.6144,2.9,"o"],["nupup",null,99.4403,-43.1959,3.2,"b"],["xipup",null,117.3236,-24.8598,3.3,"y"],["markab","マルカブ",346.1901,15.2054,2.48,"b"],["scheat","シェアト",345.943,28.0824,2.4,"r"],["algenib","アルゲニブ",3.309,15.1836,2.83,"b"],["enif","エニフ",326.0464,9.875,2.4,"o"],["homam",null,340.3653,10.8314,3.4,"b"],["matar",null,340.7505,30.2213,2.9,"y"],["thetapeg",null,332.5493,6.1978,3.5,"w"],["mupeg",null,342.5004,24.6017,3.5,"y"],["lambdapeg",null,341.6327,23.5657,4,"y"],["alpheratz","アルフェラッツ",2.0965,29.0908,2.06,"b"],["mirach","ミラク",17.4325,35.6208,2.05,"r"],["almach","アルマク",30.9747,42.3299,2.1,"o"],["deltaand",null,9.8317,30.8612,3.3,"o"],["muand",null,14.1879,38.4993,3.9,"w"],["nuand",null,12.4535,41.0789,4.5,"b"],["betatri",null,32.3855,34.9874,3,"w"],["alphatri",null,28.2704,29.5794,3.4,"y"],["gammatri",null,34.3285,33.8473,4,"w"],["hamal","ハマル",31.7929,23.4628,2,"o"],["sheratan","シェラタン",28.6598,20.8083,2.64,"w"],["mesarthim",null,28.3825,19.2958,3.9,"w"],["etapsc",null,22.8708,15.3458,3.6,"y"],["gammapsc",null,349.2895,3.2823,3.7,"y"],["omegapsc",null,359.8275,6.8636,4,"w"],["alrescha","アルレシャ",30.5117,2.7638,3.8,"w"],["iotapsc",null,354.9868,5.6274,4.1,"w"],["thetapsc",null,351.9924,6.3791,4.3,"o"],["lambdapsc",null,355.512,1.7804,4.5,"w"],["epspsc",null,15.7361,7.8901,4.3,"o"],["deltapsc",null,12.1704,7.5852,4.4,"o"],["nupsc",null,25.358,5.4876,4.4,"o"],["omicronpsc",null,26.3483,9.1576,4.3,"y"],["sadalsuud","サダルスウド",322.8897,-5.5712,2.9,"y"],["sadalmelik","サダルメリク",331.446,-0.3198,2.95,"y"],["skat","スカト",343.6627,-15.8207,3.3,"w"],["zetaaqr",null,337.2075,-0.0201,3.65,"w"],["gammaaqr",null,335.4138,-1.3874,3.8,"b"],["etaaqr",null,338.8389,-0.1174,4,"b"],["epsaqr",null,311.9189,-9.4957,3.8,"w"],["lambdaaqr",null,343.1536,-7.5797,3.7,"r"],["denebalgedi","デネブ・アルゲディ",326.7595,-16.1266,2.85,"w"],["dabih","ダビー",305.2527,-14.7814,3.05,"y"],["algedi",null,304.5134,-12.5449,3.6,"y"],["gammacap",null,325.0223,-16.6622,3.7,"w"],["zetacap",null,321.6668,-22.4114,3.7,"y"],["thetacap",null,316.4866,-17.2327,4.1,"w"],["omegacap",null,312.9554,-26.9191,4.1,"r"],["psicap",null,311.524,-25.2705,4.1,"w"],["fomalhaut","フォーマルハウト",344.4118,-29.6218,1.16,"w"],["diphda","デネブ・カイトス",10.8968,-17.9867,2.04,"o"],["menkar","メンカル",45.5699,4.0899,2.5,"r"],["mira","ミラ",34.8366,-2.9771,3,"r"],["gammacet",null,40.8255,3.2362,3.5,"w"],["deltacet",null,39.8706,0.3285,4.1,"b"],["taucet",null,26.0214,-15.9396,3.5,"y"],["zetacet",null,27.865,-10.3349,3.7,"o"],["thetacet",null,21.006,-8.1827,3.6,"o"],["etacet",null,17.1469,-10.1819,3.45,"o"],["iotacet",null,4.857,-8.8238,3.56,"o"],["schedar","シェダル",10.1266,56.5374,2.24,"o"],["caph","カフ",2.292,59.1502,2.28,"w"],["gammacas",null,14.1771,60.7168,2.15,"b"],["ruchbah","ルクバー",21.4525,60.2354,2.68,"w"],["segin","セギン",28.5987,63.6701,3.37,"b"],["alderamin","アルデラミン",319.6441,62.5854,2.5,"w"],["alfirk",null,322.1649,70.5607,3.2,"b"],["errai",null,354.8374,77.632,3.2,"o"],["zetacep",null,332.7136,58.2013,3.4,"o"],["deltacep",null,337.2927,58.4152,4,"y"],["iotacep",null,342.4205,66.2007,3.5,"o"],["mucep",null,325.8769,58.7801,4,"r"],["mirfak","ミルファク",51.0806,49.8613,1.79,"y"],["algol","アルゴル",47.0422,40.9556,2.1,"b"],["zetaper",null,58.533,31.8837,2.85,"b"],["epsper",null,59.4634,40.0103,2.9,"b"],["deltaper",null,55.7312,47.7877,3,"b"],["gammaper",null,46.1991,53.5064,2.9,"y"],["dubhe","ドゥーベ",165.9327,61.7511,1.79,"o"],["merak","メラク",165.46,56.3823,2.37,"w"],["phecda","フェクダ",178.4572,53.6947,2.44,"w"],["megrez","メグレズ",183.8565,57.0326,3.3,"w"],["alioth","アリオト",193.5068,55.9598,1.77,"w"],["mizar","ミザール",200.9814,54.9254,2.23,"w"],["alkaid","アルカイド",206.8856,49.3133,1.86,"b"],["iotauma",null,134.8035,48.0424,3.1,"w"],["thetauma",null,143.218,51.6786,3.2,"w"],["lambdauma",null,154.2747,42.9145,3.45,"w"],["muuma",null,155.5825,41.4994,3.05,"r"],["nuuma",null,169.6198,33.0943,3.5,"o"],["xiuma",null,169.5468,31.5308,3.8,"y"],["omicronuma",null,127.5668,60.7184,3.4,"y"],["chiuma",null,176.513,47.7793,3.7,"o"],["psiuma",null,167.4161,44.4986,3,"o"],["polaris","北極星",37.9462,89.2641,1.98,"y"],["kochab","コカブ",222.6767,74.1555,2.08,"o"],["pherkad",null,230.1823,71.834,3,"w"],["epsumi",null,251.4923,82.0373,4.2,"y"],["deltaumi",null,263.0538,86.5863,4.35,"w"],["zetaumi",null,236.0144,77.7945,4.3,"w"],["etaumi",null,244.3771,75.7547,4.95,"w"],["eltanin","エルタニン",269.1516,51.4889,2.2,"o"],["rastaban",null,262.6083,52.3014,2.8,"y"],["etadra",null,245.998,61.5141,2.7,"y"],["zetadra",null,257.1968,65.7146,3.2,"b"],["thuban","トゥバン",211.0976,64.3758,3.65,"w"],["iotadra",null,231.2324,58.966,3.3,"o"],["deltadra",null,288.1381,67.6613,3.1,"y"],["chidra",null,275.2598,72.7337,3.6,"y"],["kappadra",null,188.371,69.7882,3.9,"b"],["lambdadra",null,172.8512,69.3311,3.8,"r"],["xidra",null,268.3818,56.8724,3.75,"o"],["epsdra",null,297.0425,70.2678,3.8,"y"],["corcaroli","コル・カロリ",194.0077,38.3183,2.9,"w"],["betacvn",null,188.4379,41.3568,4.25,"y"],["betacom",null,197.9705,27.876,4.3,"y"],["alphacom",null,197.4981,17.5291,4.3,"w"],["gammacom",null,186.7347,28.2686,4.35,"o"],["unukalhai","ウヌカルハイ",236.0667,6.4255,2.6,"o"],["muser",null,237.4053,-3.4301,3.5,"w"],["epsser",null,237.7037,4.4776,3.7,"w"],["betaser",null,236.5467,15.4219,3.65,"w"],["deltaser",null,233.7008,10.5389,3.8,"w"],["gammaser",null,239.1125,15.6647,3.85,"w"],["kappaser",null,237.185,18.1418,4.1,"r"],["etaser",null,275.3288,-2.8971,3.2,"o"],["alya",null,284.0548,4.2035,4,"w"],["xiser",null,264.3968,-15.3984,3.5,"w"],["nuser",null,260.2068,-12.8469,4.3,"w"],["alphasct",null,278.8018,-8.2433,3.85,"o"],["betasct",null,281.7937,-4.7478,4.2,"y"],["betamon",null,97.2045,-7.0331,3.75,"b"],["alphamon",null,115.312,-9.5511,3.9,"o"],["gammamon",null,93.7139,-6.2747,4,"o"],["deltamon",null,107.9661,-0.4928,4.15,"w"],["epsmon",null,95.9421,4.5928,4.4,"w"],["13mon",null,98.226,7.333,4.5,"w"],["smon",null,100.2444,9.8958,4.66,"b"],["phact",null,84.9123,-34.0741,2.65,"b"],["wazn",null,87.7398,-35.7693,3.1,"o"],["alnair","アルナイル",332.0578,-46.9606,1.7,"b"],["betagru",null,340.6664,-46.8846,2.1,"r"],["gammagru",null,328.4819,-37.3648,3,"b"],["ankaa","アンカー",6.5703,-42.3051,2.4,"o"],["betaphe",null,16.5213,-46.7185,3.3,"y"],["alphatuc",null,334.6258,-60.2595,2.85,"o"],["betatuc",null,7.8857,-62.9581,4.4,"b"],["gammatuc",null,349.3575,-58.2359,4,"w"],["alphador",null,68.4988,-55.045,3.3,"b"],["betador",null,83.4063,-62.4899,3.8,"y"],["gammador",null,64.0062,-51.4871,4.25,"w"],["betahyi",null,6.4133,-77.255,2.8,"y"],["alphahyi",null,29.6911,-61.5699,2.9,"w"],["gammahyi",null,56.8093,-74.2392,3.25,"r"],["peacock","ピーコック",306.4119,-56.7349,1.9,"b"],["betapav",null,311.2398,-66.2032,3.4,"w"],["deltapav",null,302.1744,-66.1793,3.55,"y"],["etapav",null,266.4333,-64.7237,3.6,"o"],["atria","アトリア",252.1661,-69.0276,1.9,"o"],["betatra",null,238.7867,-63.4297,2.85,"w"],["gammatra",null,229.7279,-68.6795,2.9,"w"],["betaara",null,261.325,-55.5298,2.85,"o"],["alphaara",null,262.9605,-49.876,2.95,"b"],["zetaara",null,254.6551,-55.9901,3.1,"o"],["gammaara",null,261.3486,-56.3777,3.3,"b"],["alphalup",null,220.4824,-47.3881,2.3,"b"],["betalup",null,224.6331,-43.1339,2.7,"b"],["gammalup",null,233.7853,-41.1667,2.8,"b"],["deltalup",null,230.3431,-40.6475,3.2,"b"],["alphamus",null,189.2962,-69.1355,2.7,"b"],["alphacra",null,287.3678,-37.9042,4.1,"w"],["betacra",null,287.5073,-39.3407,4.1,"o"],["gammacra",null,286.6043,-37.0627,4.2,"y"],["anser",null,292.1764,24.6649,4.4,"r"],["alphascl",null,14.6515,-29.3575,4.3,"b"],["alphafor",null,48.0178,-28.9891,3.85,"y"]],"cons":[["cma","おおいぬ座",103,-22,"sirius-mirzam sirius-gcma sirius-o2cma o2cma-wezen wezen-adhara wezen-aludra adhara-furud"],["cmi","こいぬ座",113,9,"procyon-gomeisa"],["ori","オリオン座",84,3,"betelgeuse-bellatrix betelgeuse-alnitak bellatrix-mintaka mintaka-alnilam alnilam-alnitak alnitak-saiph mintaka-rigel betelgeuse-meissa bellatrix-meissa bellatrix-pi3ori pi3ori-pi2ori pi3ori-pi4ori"],["tau","おうし座",72,22,"aldebaran-theta2tau theta2tau-gammatau gammatau-deltatau deltatau-ain ain-elnath aldebaran-zetatau gammatau-lambdatau lambdatau-omicrontau"],["gem","ふたご座",106,27,"castor-pollux castor-mebsuta mebsuta-tejat tejat-propus pollux-kappagem kappagem-wasat wasat-lambdagem lambdagem-xigem wasat-zetagem zetagem-alhena mebsuta-alhena"],["aur","ぎょしゃ座",82,41,"capella-menkalinan menkalinan-thetaaur thetaaur-elnath elnath-hassaleh hassaleh-capella capella-epsaur capella-etaaur"],["lep","うさぎ座",83,-24,"mulep-arneb arneb-nihal nihal-epslep epslep-mulep arneb-zetalep zetalep-etalep nihal-gammalep gammalep-deltalep"],["eri","エリダヌス座",55,-20,"cursa-o2eri o2eri-deltaeri deltaeri-epseri epseri-etaeri etaeri-taueri taueri-zaurak zaurak-upsilon4eri upsilon4eri-acamar acamar-achernar"],["leo","しし座",160,18,"regulus-etaleo etaleo-algieba algieba-adhafera adhafera-muleo muleo-epsleo algieba-zosma zosma-denebola denebola-chertan chertan-regulus chertan-zosma"],["vir","おとめ座",192,2,"spica-porrima porrima-etavir etavir-betavir porrima-deltavir deltavir-vindemiatrix spica-zetavir zetavir-deltavir"],["boo","うしかい座",219,28,"arcturus-izar izar-deltaboo deltaboo-betaboo betaboo-gammaboo gammaboo-rhoboo rhoboo-arcturus arcturus-etaboo"],["crb","かんむり座",235,30,"thetacrb-betacrb betacrb-alphecca alphecca-gammacrb gammacrb-deltacrb deltacrb-epscrb"],["her","ヘルクレス座",255,31,"kornephoros-zetaher zetaher-etaher etaher-piher piher-epsher epsher-zetaher epsher-deltaher deltaher-rasalgethi piher-muher"],["lyr","こと座",281,36,"vega-epslyr vega-zetalyr zetalyr-sheliak sheliak-sulafat sulafat-delta2lyr delta2lyr-zetalyr"],["cyg","はくちょう座",305,40,"deneb-sadr sadr-etacyg etacyg-albireo sadr-gienahcyg gienahcyg-zetacyg sadr-deltacyg deltacyg-kappacyg"],["aql","わし座",296,6,"altair-tarazed altair-alshain altair-deltaaql deltaaql-lambdaaql tarazed-zetaaql alshain-etaaql etaaql-thetaaql"],["sge","や座",297,20,"gammasge-deltasge deltasge-alphasge deltasge-betasge"],["del","いるか座",310,15,"alphadel-betadel betadel-deltadel deltadel-gammadel gammadel-alphadel betadel-epsdel"],["sco","さそり座",252,-32,"acrab-dschubba dschubba-pisco dschubba-sigmasco sigmasco-antares antares-tausco tausco-epssco epssco-mu1sco mu1sco-zeta2sco zeta2sco-etasco etasco-sargas sargas-iota1sco iota1sco-kappasco kappasco-shaula shaula-lesath"],["sgr","いて座",280,-30,"kausaus-kausmed kausmed-kausbor kausbor-phisgr phisgr-nunki nunki-tausgr tausgr-ascella ascella-phisgr ascella-kausaus kausmed-alnasl alnasl-kausaus kausaus-etasgr kausbor-musgr"],["oph","へびつかい座",255,-2,"rasalhague-kappaoph kappaoph-yedprior yedprior-epsoph epsoph-zetaoph zetaoph-sabik sabik-nuoph nuoph-cebalrai cebalrai-rasalhague sabik-thetaoph"],["lib","てんびん座",228,-15,"zubenelgenubi-zubeneschamali zubeneschamali-gammalib gammalib-zubenelgenubi zubenelgenubi-sigmalib"],["crv","からす座",185,-21,"gienahcrv-algorab algorab-betacrv betacrv-epscrv epscrv-gienahcrv epscrv-alphacrv"],["crt","コップ座",169,-17,"alphacrt-deltacrt deltacrt-gammacrt gammacrt-alphacrt"],["hya","うみへび座",150,-10,"sigmahya-deltahya deltahya-epshya epshya-zetahya zetahya-etahya etahya-sigmahya zetahya-alphard alphard-iotahya alphard-lambdahya lambdahya-muhya muhya-nuhya nuhya-xihya xihya-gammahya gammahya-pihya"],["cnc","かに座",130,18,"betacnc-deltacnc deltacnc-gammacnc gammacnc-iotacnc deltacnc-acubens"],["cru","みなみじゅうじ座",187,-61,"acrux-gacrux mimosa-deltacru"],["cen","ケンタウルス座",205,-48,"rigilkent-hadar hadar-epscen epscen-zetacen zetacen-etacen etacen-kappacen epscen-gammacen gammacen-deltacen zetacen-iotacen iotacen-menkent"],["car","りゅうこつ座",130,-62,"canopus-avior avior-aspidiske aspidiske-thetacar thetacar-omegacar omegacar-miaplacidus miaplacidus-upsiloncar upsiloncar-aspidiske"],["vel","ほ座",135,-49,"regor-deltavel deltavel-kappavel kappavel-muvel muvel-suhail suhail-regor"],["pup","とも座",112,-35,"naos-pipup pipup-taupup pipup-nupup naos-rhopup rhopup-xipup"],["peg","ペガスス座",340,19,"markab-scheat scheat-alpheratz alpheratz-algenib algenib-markab markab-homam homam-thetapeg thetapeg-enif scheat-matar scheat-mupeg mupeg-lambdapeg"],["and","アンドロメダ座",16,38,"alpheratz-deltaand deltaand-mirach mirach-almach mirach-muand muand-nuand"],["tri","さんかく座",32,32,"alphatri-betatri betatri-gammatri gammatri-alphatri"],["ari","おひつじ座",31,21,"hamal-sheratan sheratan-mesarthim"],["psc","うお座",8,8,"gammapsc-thetapsc thetapsc-iotapsc iotapsc-omegapsc gammapsc-lambdapsc lambdapsc-iotapsc omegapsc-deltapsc deltapsc-epspsc epspsc-nupsc nupsc-alrescha alrescha-omicronpsc omicronpsc-etapsc"],["aqr","みずがめ座",334,-8,"epsaqr-sadalsuud sadalsuud-sadalmelik sadalmelik-gammaaqr gammaaqr-zetaaqr zetaaqr-etaaqr sadalmelik-lambdaaqr lambdaaqr-skat"],["cap","やぎ座",316,-19,"algedi-dabih dabih-psicap psicap-omegacap omegacap-zetacap zetacap-denebalgedi denebalgedi-gammacap gammacap-thetacap thetacap-algedi"],["psa","みなみのうお座",340,-32,""],["cet","くじら座",25,-6,"diphda-iotacet diphda-etacet etacet-thetacet thetacet-zetacet zetacet-taucet taucet-diphda zetacet-mira mira-deltacet deltacet-gammacet gammacet-menkar"],["cas","カシオペヤ座",15,63,"caph-schedar schedar-gammacas gammacas-ruchbah ruchbah-segin"],["cep","ケフェウス座",330,66,"alderamin-alfirk alfirk-errai errai-iotacep iotacep-zetacep zetacep-alderamin zetacep-deltacep alderamin-mucep"],["per","ペルセウス座",52,45,"gammaper-mirfak mirfak-deltaper deltaper-epsper epsper-zetaper mirfak-algol"],["uma","おおぐま座",175,52,"dubhe-merak merak-phecda phecda-megrez megrez-dubhe megrez-alioth alioth-mizar mizar-alkaid merak-thetauma thetauma-iotauma dubhe-omicronuma phecda-chiuma chiuma-psiuma psiuma-muuma muuma-lambdauma psiuma-nuuma nuuma-xiuma"],["umi","こぐま座",240,80,"polaris-deltaumi deltaumi-epsumi epsumi-zetaumi zetaumi-kochab kochab-pherkad pherkad-etaumi etaumi-zetaumi"],["dra","りゅう座",240,63,"eltanin-rastaban rastaban-xidra xidra-eltanin xidra-deltadra deltadra-epsdra epsdra-chidra chidra-zetadra zetadra-etadra etadra-iotadra iotadra-thuban thuban-kappadra kappadra-lambdadra"],["cvn","りょうけん座",191,41,"corcaroli-betacvn"],["com","かみのけ座",193,23,"alphacom-betacom betacom-gammacom"],["ser","へび座",240,8,"betaser-gammaser gammaser-kappaser kappaser-betaser betaser-deltaser deltaser-unukalhai unukalhai-epsser epsser-muser nuser-xiser xiser-etaser etaser-alya"],["sct","たて座",280,-7,"alphasct-betasct"],["mon","いっかくじゅう座",104,-2,"gammamon-betamon betamon-deltamon deltamon-alphamon deltamon-13mon 13mon-smon 13mon-epsmon"],["col","はと座",86,-35,"phact-wazn"],["gru","つる座",335,-44,"gammagru-alnair alnair-betagru"],["phe","ほうおう座",11,-45,"ankaa-betaphe"],["tuc","きょしちょう座",350,-61,"alphatuc-gammatuc gammatuc-betatuc"],["dor","かじき座",72,-58,"gammador-alphador alphador-betador"],["hyi","みずへび座",30,-71,"betahyi-alphahyi alphahyi-gammahyi gammahyi-betahyi"],["pav","くじゃく座",300,-64,"peacock-deltapav deltapav-betapav peacock-betapav deltapav-etapav"],["tra","みなみのさんかく座",241,-67,"atria-betatra betatra-gammatra gammatra-atria"],["ara","さいだん座",259,-53,"alphaara-betaara betaara-gammaara betaara-zetaara"],["lup","おおかみ座",227,-44,"alphalup-betalup betalup-deltalup deltalup-gammalup"],["cra","みなみのかんむり座",284,-41,"gammacra-alphacra alphacra-betacra"],["vul","こぎつね座",296,25,""],["scl","ちょうこくしつ座",10,-32,""],["for","ろ座",45,-30,""]],"ways":{"p1":3,"Ln":6,"J":9},"lights":{"on":true,"start":15,"growth":1.16,"top":20,"msAt":[10,20],"msMul":[2,2],"areaMul":1.4,"ornPct":0,"sightPct":0.03,"seenPct":0.06,"ids":["foot","rimW","brW","rail","hub","brE","void","stair","lounge","arm"],"names":["ツリーの足もと","西の島のふち","西の橋","デッキの手すり","ハブのバルコニー","東の橋","虚無の島","ラウンジへの階段","ラウンジ","デッキの天球儀"],"p":[1,4,16,64,256,1024,4096,16384,65536,262144],"c":[10,100,1000,10000,100000,1000000,10000000,100000000,1000000000,5000000000],"area":[0,0,0,1,1,2,2,3,3,1],"beads":[48,120,80,180,60,80,180,100,180,60],"areas":["西の島","デッキ","虚無の島","ラウンジ"],"elfShare":0.1,"elfNewest":false,"elfCost":[2000,2000000,2000000000],"elfEvery":[30,10,3],"snowC":1000000000,"snowGrowth":1.5,"snowShown":24,"memento":"{0} イルミネーション"},"dwell":1,"joinDwell":0.6,"date":[12,20,1,3],"pages":[{"id":"N","name":"北の空","kind":"cap","dec":[40,90]},{"id":"AUT","name":"秋の星座","kind":"strip","h":[21,3],"over":1.6,"dec":[-50,50]},{"id":"WIN","name":"冬の星座","kind":"strip","h":[3,9],"over":1.6,"dec":[-50,50]},{"id":"SPR","name":"春の星座","kind":"strip","h":[9,15],"over":1.6,"dec":[-50,50]},{"id":"SUM","name":"夏の星座","kind":"strip","h":[15,21],"over":1.6,"dec":[-50,50]},{"id":"S","name":"南の空","kind":"cap","dec":[-90,-40]}],"bodies":[["sun","太陽",272.5126,-23.4155,0.62,"sun"],["moon","月",99.5764,26.6258,0.62,"moon"],["mercury","水星",267.4019,-24.5352,0.12,"mercury"],["venus","金星",224.3492,-13.4603,0.18,"venus"],["mars","火星",161.1232,11.2437,0.16,"mars"],["jupiter","木星",148.9745,13.5518,0.36,"jupiter"],["saturn","土星",8.0695,0.7755,0.36,"saturn"],["uranus","天王星",60.1067,20.4511,0.12,"uranus"],["neptune","海王星",1.7171,-0.7629,0.1,"neptune"],["ceres","ケレス",112.7874,28.4926,0.07,"ceres"],["pluto","冥王星",307.1606,-23.4412,0.06,"pluto"]],"clouds":[["大マゼラン雲",80.89,-69.76,5],["小マゼラン雲",13.19,-72.83,2.4]]};

OGEventsData.halloween={"fromM":10,"fromD":26,"toM":11,"toD":3,"huntN":13,"page":[{"id":"witch","cat":"IC 2118","name":"魔女の横顔星雲"},{"id":"lantern","cat":"","name":"ジャック・オー・ランタン星雲"},{"id":"skull","cat":"NGC 246","name":"どくろ星雲"},{"id":"ghost","cat":"IC 63","name":"カシオペヤ座の幽霊"},{"id":"cateye","cat":"NGC 6543","name":"キャッツアイ星雲"},{"id":"bat","cat":"HBC 672","name":"コウモリの影"},{"id":"pumpkin","cat":"KSw 71","name":"かぼちゃ星"},{"id":"devil","cat":"12P/Pons–Brooks","name":"悪魔の彗星"}],"titles":[{"n":1001,"id":"ts_comet","name":"かぼちゃの観測者","tier":5},{"n":1002,"id":"ts_sky","name":"ハロウィンの空守","tier":6},{"n":1003,"id":"ts_candy","name":"お菓子あつめ","tier":4},{"n":1004,"id":"ts_ghost","name":"おばけ追い","tier":5},{"n":1005,"id":"ts_road","name":"ハロウィンの主","tier":8},{"n":1006,"id":"ts_farm","name":"かぼちゃ農家","tier":5},{"n":1007,"id":"ts_farmtop","name":"宇宙一のかぼちゃ農家","tier":8}],"candyHunt":5,"candyComet":10,"dailyBase":30,"dailyBonus":[0,5,10,15,20,25,30,30],"dailyNeed":8,"dailyMemOn":false,"blessing":1.1,"hauntShare":0.15,"hauntProd":0.85,"hauntCandy":15,"hauntMinSec":60,"hauntAt":2,"hauntPerDay":3,"shop":[{"id":"sweet","kind":0,"cost":60,"mul":1.5,"sec":1800,"name":"お菓子の祝福","desc":"時間の流れ ×{0}（{1}分）","road":false,"dayMax":1,"sale":false},{"id":"moon","kind":1,"cost":80,"mul":2,"sec":3600,"name":"満月の夜","desc":"エネルギーの生産 ×{0}（{1}分）","road":false,"dayMax":1,"sale":false},{"id":"ghost","kind":2,"cost":150,"mul":1,"sec":0,"name":"おばけの衛星","desc":"小さなおばけがまわりを回る（自分だけに見える・ずっと残る）","road":false,"dayMax":0,"sale":false},{"id":"corn","kind":2,"cost":150,"mul":1,"sec":0,"name":"キャンディコーンの足あと","desc":"足あとがキャンディコーンの色になる（自分だけに見える・ずっと残る）","road":false,"dayMax":0,"sale":false},{"id":"relic","kind":3,"cost":100,"mul":1,"sec":0,"name":"遺物をひとつ","desc":"次の創世で遺物の提示がひとつ増える（1日1回）","road":false,"dayMax":0,"sale":true},{"id":"bat","kind":2,"cost":1000,"mul":1,"sec":0,"name":"黒いコウモリ","desc":"黒いコウモリがついてくる（みんなに見える・ずっと残る）","road":false,"dayMax":0,"sale":true}],"misCandy":[10,15,25],"misAll":10,"misDays":[[[0,1,-1,0],[1,5,-1,0],[6,13,1,15]],[[5,1,3,15],[2,2,-1,0],[1,15,-1,0]],[[3,20,-1,0],[1,10,-1,0],[2,3,-1,0]],[[2,1,-1,0],[1,8,-1,0],[1,20,-1,0]],[[1,5,-1,0],[5,1,3,30],[2,4,-1,0]],[[1,3,-1,0],[2,3,-1,0],[1,30,-1,0]],[[3,20,-1,0],[1,12,-1,0],[1,25,-1,0]],[[2,1,-1,0],[3,30,-1,0],[2,4,-1,0]],[[1,3,-1,0],[2,2,-1,0],[1,25,-1,0]]],"paradeEvery":1800,"paradeDur":180,"paradeN":10,"paradeCandy":2,"paradeDayCap":30,"roadAt":[25,75,125,200,275,350,425,500,575,650],"roadKind":[1,1,1,2,1,1,1,3,1,2],"roadArg":[20,30,40,1003,60,80,90,0,120,1005],"farmPlots":10,"farmRate":1,"farmMul":10,"farmCost":[300,66000,950000,9600000,130000000,1900000000,26000000000,370000000000,4700000000000,71000000000000],"farmNames":["種","芽","つる","花","青いかぼちゃ","大かぼちゃ","ランタン","おばけかぼちゃ","かぼちゃの月","かぼちゃの惑星","かぼちゃ銀河"],"farmMsAt":[1000,1000000,1000000000,1000000000000,1000000000000000],"farmMsCandy":[10,20,0,30,0],"farmMsTitle":[0,0,1006,0,1007],"farmMsMemento":[0,0,0,0,1],"farmWarpGhost":300,"farmWarpMission":600,"farmWarpAll":1200,"farmEarn":false,"farmFloor":[0,10,40,70,90]};

OGEventsData.winterBoard={"fromM":12,"fromD":20,"toM":1,"toD":3,"tierAt":[3,6,9,12],"daysOn":false,"daysFirst":3,"daysFull":0,"scopeOn":true,"scopeLayer":true,"scopeFarewell":true,"titles":[{"n":1101,"id":"tw_seek","name":"冬の星さがし","tier":4},{"n":1102,"id":"tw_guide","name":"冬の空の案内人","tier":6},{"n":1103,"id":"tw_lights","name":"灯りをつなぐ人","tier":7},{"n":1104,"id":"tw_santa","name":"サンタの見送り人","tier":5}],"santa":{"period":1200,"dur":900,"epoch":[12,12,0],"warpLo":240,"warpHi":480,"titleAt":10,"keepAt":20,"ringCos":[0.9996841892832999,0.9999802608561371],"routes":[{"ra":[128,114.8,100,88.8,83.8,78.6,62,50],"dec":[8,5.2,6.5,7.4,-1.2,-8.2,-14,-16],"seg":[13.408139096023348,14.780205757001346,11.15407269675898,9.944188606902722,8.709675977034177,17.291224629132575,11.762390448904492],"total":87.04989721175764,"cons":[0,0,1,1,1,2,2],"names":["こいぬ座","オリオン座","エリダヌス座"]},{"ra":[128,116.3,100,84.4,68.9,56.9,46],"dec":[27,28,24,21.1,16.5,24.1,28],"seg":[10.426094148148067,15.18659108192609,14.696273429688963,15.377216699001231,13.580409939619333,10.540712134949786],"total":79.80729743333347,"cons":[0,0,1,1,2,2],"names":["ふたご座","おうし座","すばる"]},{"ra":[128,113,101.3,92,83.8,70,52],"dec":[-24,-20,-16.7,-11,-5.4,-2,2],"seg":[14.471548899067379,11.585013334919548,10.678194947918382,9.860635670383365,14.184742792243988,18.439088914585778],"total":79.21922455911844,"cons":[0,1,1,2,2,2],"names":["とも座","おおいぬ座","オリオン大星雲"]},{"ra":[130,112,95,79.2,62,48],"dec":[44,46,45,46,42,40],"seg":[12.884098726725128,11.957346163334595,11.11942402413444,13.003166289494033,10.753555872086517],"total":59.71759107577471,"cons":[0,0,1,2,2],"names":["やまねこ座","ぎょしゃ座","ペルセウス座"]}]},"cal":{"warp":600,"keepAt":14,"fromM":12,"fromD":12,"kind":[0,1,2,3,1,2,2,3,1,5,2,3,2,3,1,5,2,3,1,6,3,5,6],"n":[1,1,10,1,3,20,30,2,6,0,45,4,60,5,9,2,100,7,12,150,9,3,200],"pics":["すばる","ベル","くつした","シリウス","ろうそく","オリオン大星雲","リース","そり","クリスマスツリー星団","トナカイ","スノードーム","かに星雲","星","プレゼント","ばら星雲","雪の結晶","雪だるま星雲","キャンディ","馬頭星雲","冬の大三角","初日の出","冬のダイヤモンド","彗星"]}};

;
/* X mechanism and research definitions. All internal references use stable keys. */
(function(){
'use strict';
const researchValues=Object.freeze({
  nucleation1:'0.5',nucleation2:'1',nucleation3:'1.5',
  wall1:'1.25',wall2:'1.25^2',wall3:'1.25^3',
  reserve:'1',memory:'30',voice:'4',collision:'1.25',stability:'1'
 });
function mechanicDefinition(id,api){
 const n=k=>api.tex(t(k)), layer=n('FV_LAYER_NUMBER');
 const research=id=>api.ref('X|research:'+id),mechanic=id=>api.ref('X|mechanic:'+id);

 const freezeRequired=()=>api.ref('combined|heat:required');
 const atom=id=>n('FV_R_'+id);
 const reference=(ref,id)=>ref(atom(id),research(id));
 const section=(key,builders,description)=> {
  return api.equationBlock({title:t(key),lines:builders.map(api.semantic),description});
 };
 const maximum=(key,base,ids)=>[api.equationBlock({title:t(key),sheets:[api.sourceSheet({
  title:t(key),formulaTex:n(key)+'=\\max\\left('+[base,...ids.map(atom)].join(',')+'\\right)',
  items:ids.map(id=>api.source({era:'X',group:'research:'+id,category:'FV_RESEARCH',title:()=>t('FV_R_'+id),previewTex:researchValues[id]}))
 })]})];
  const thresholdCases=(lhs,reading,thresholds,at)=>{
  const tests=[reading+'<'+thresholds[0],...thresholds.slice(0,-1).map((q,i)=>q+'\\le '+reading+'<'+thresholds[i+1]),reading+'\\ge '+thresholds.at(-1)];
  return lhs+'=\\begin{cases}'+tests.map((test,i)=>(i+1)+',&'+test).join('\\\\')+'\\end{cases}\\quad('+layer+'\\ge\\mathrm{'+at+'})';
 };
 const defs={
  'generation-reduction':['FV_GENERATION_REDUCTION',()=>maximum('FV_GENERATION_REDUCTION','0',['nucleation1','nucleation2','nucleation3'])],
  'wall-energy':['FV_WALL_ENERGY',()=>maximum('FV_WALL_ENERGY','1',['wall1','wall2','wall3'])],
  'type-index':['FV_TYPES',()=>[section('FV_TYPES',Array.from({length:6},(_,i)=>ref=>ref(n('FV_'+i),api.ref('X|vacuum:'+i))+'\\;\\longleftrightarrow\\;'+i+'\\quad(3^{'+i+'}='+3**i+')'))]],
  'type-mult':['FV_TYPE_MULT',()=>[section('FV_TYPE_MULT',[ref=>n('FV_TYPE_MULT')+'=3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}\\quad('+n('FV_SINGLE')+')',ref=>n('FV_TYPE_MULT')+'=(3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}+3^{'+ref(n('FV_OPTION_B'),mechanic('type-index'))+'})\\times '+reference(ref,'collision')+'\\quad('+n('FV_COLLISION_SHORT')+')',()=>n('FV_OPTION_A')+','+n('FV_OPTION_B')+'\\in\\{0,1,2,3,4,5\\}'])]],
  'combo-mult':['FV_COMBO_MULT',()=>[section('FV_COMBO_MULT',[()=>n('FV_COMBO_MULT')+'=1+0.02\\times '+n('FV_COMBO_COUNT'),()=>0+'\\le '+n('FV_COMBO_COUNT')+'\\le\\binom{6}{2}=15'])]],
   energy:['FV_RULE_TITLE',()=>[{...section('FV_RULE_TITLE',[
    ref=>n('FV_ENERGY')+'=100\\times1.2^{'+layer+'}\\times '+ref(n('FV_TYPE_MULT'),mechanic('type-mult'))+'\\times '+ref(n('FV_WALL_ENERGY'),mechanic('wall-energy'))+'\\times\\left(1+\\frac{\\min(25,\\max(0,'+n('LATE_RUNG')+'_{'+n('FV_SINGLE')+'}-'+ref(n('MAIN_FREEZE_REQUIRED'),freezeRequired())+'_{'+n('FV_SINGLE')+'}))}{50}\\right)\\times '+ref(n('FV_COMBO_MULT'),mechanic('combo-mult'))+'\\quad('+layer+'\\ge\\mathrm{IV})'
   ]),mainSingleLine:true},
    section('FV_CRYSTALS',[
     ()=>thresholdCases(n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}','\\log_{10}(1+'+n('STAR_DUST')+')',OGFalseVacuumData.crystalReward.thresholds,'II'),
     ()=>n('FV_CRYSTALS')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}'
    ]),
    section('FV_ASH',[
     ()=>thresholdCases(n('FV_ASH')+'_{'+n('FV_SINGLE')+'}',n('FV_NOVA_COUNT')+'_{'+n('MAIN_GENESIS_CURRENT')+'}',OGFalseVacuumData.ashThresholds,'III'),
     ()=>n('FV_ASH')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_ASH')+'_{'+n('FV_SINGLE')+'}'
    ])
   ]],
  base:['FV_BASE_RULES',()=>[
   section('FV_GENERATION_INTERVAL',[ref=>n('FV_GENERATION_INTERVAL')+'=3-'+ref(n('FV_GENERATION_REDUCTION'),mechanic('generation-reduction'))]),
   section('FV_SLOT_COUNT',[ref=>n('FV_SLOT_COUNT')+'=3+'+reference(ref,'reserve','FV_SLOT_COUNT')]),
   section('FV_DURATION',[ref=>n('FV_DURATION')+'=30+'+reference(ref,'memory','FV_DURATION')+'\\quad(\\mathrm{min})']),
   section('FV_WARNING_DURATION',[ref=>n('FV_WARNING_DURATION')+'=6+'+reference(ref,'voice','FV_WARNING_DURATION')+'\\quad(\\mathrm{s})']),
  ]],
  shop:['SOURCE_VACUUM_SHOP',()=>[
   section('SOURCE_VACUUM_SHOP',[
    ref=>n('SN_TERM_COST')+'_{'+n('SOURCE_VACUUM_BRACE')+'}=\\min(30000\\times1.5^{'+n('FV_PURCHASE_COUNT')+'_{'+n('SOURCE_VACUUM_BRACE')+','+n('FV_COUNT_TOTAL')+'}},0.5\\times'+ref(n('FV_ENERGY')+'_{'+n('FV_COMPLETE_DECAY')+','+n('FV_CURRENT_VALLEY')+','+n('FV_SINGLE_BUBBLE')+'}',mechanic('energy'))+')',
    ref=>n('SN_TERM_COST')+'_{'+n('SOURCE_VACUUM_RIPE')+'}=2\\times '+ref(n('FV_ENERGY')+'_{'+n('FV_COMPLETE_DECAY')+','+n('FV_CURRENT_VALLEY')+','+n('FV_SINGLE_BUBBLE')+'}',mechanic('energy'))+'\\times1.5^{'+n('FV_PURCHASE_COUNT')+'_{'+n('SOURCE_VACUUM_RIPE')+','+n('FV_COUNT_VALLEY')+'}}',
    ()=>n('FV_PURCHASE_COUNT')+'_{'+n('SOURCE_VACUUM_RIPE')+','+n('FV_COUNT_VALLEY')+'}<4\\,\\land\\,'+n('FV_VALLEYS')+'<6'
   ])
  ]],
  random:['FV_UNIFORM_RANDOM',()=>[section('FV_UNIFORM_RANDOM',[
   ()=> '0<'+n('FV_UNIFORM_RANDOM')+'<1',
   ()=> 'P\\left(a\\le '+n('FV_UNIFORM_RANDOM')+'\\le b\\right)\\approx b-a\\quad(0\\le a\\le b\\le1)'
  ])]],
  layers:['FV_LAYER',()=>[
   section('FV_LAYER_STEP',[()=>n('FV_LAYER_STEP')+'=10\\,\\mathrm{s}']),
   section('FV_COLLAPSE_TIME',[
    ref=>n('FV_COLLAPSE_TIME')+'=40\\,\\mathrm{s}+\\begin{cases}50\\,\\mathrm{s},&'+reference(ref,'stability')+'=0\\\\60\\,\\mathrm{s},&'+reference(ref,'stability')+'=1\\end{cases}\\times '+ref(n('FV_UNIFORM_RANDOM'),mechanic('random')),
    ref=>n('FV_TREMOR_TIME')+'='+n('FV_COLLAPSE_TIME')+'-'+ref(n('FV_WARNING_DURATION'),mechanic('base')),
    ref=>'P\\left('+n('FV_COLLAPSE_TIME')+'\\le 10'+layer+'\\right)\\approx\\min\\left(1,\\max\\left(0,\\frac{'+layer+'-4}{5+'+reference(ref,'stability')+'}\\right)\\right)',
    ()=> 'P\\left('+n('FV_COMPLETE_DECAY')+'\\right)\\approx\\begin{cases}20\\%,&'+n('FV_R_stability')+'=0\\\\\\frac13,&'+n('FV_R_stability')+'=1\\end{cases}'
   ],t('FV_COLLAPSE_SCOPE')),
   section('FV_OPTIMAL_STOP',[
    ref=>layer+'_{'+n('FV_OPTIMAL_STOP')+'}=\\min\\left(8,\\max\\left(4,\\left\\lceil\\frac{'+n('FV_TREMOR_TIME')+'}{10\\,\\mathrm{s}}\\right\\rceil\\right)\\right)\\quad('+reference(ref,'voice')+'\\ne0)',
    ref=>'P\\left('+layer+'_{'+n('FV_OPTIMAL_STOP')+'}=k\\right)\\approx\\begin{cases}\\frac{1}{5+'+reference(ref,'stability')+'},&k\\in\\{4,5,6,7\\}\\\\\\frac{1+'+reference(ref,'stability')+'}{5+'+reference(ref,'stability')+'},&k=8\\end{cases}'
   ],t('FV_OPTIMAL_SCOPE'))
  ]]
 };
 const def=defs[id];if(!def)return null;
 return {...api.definition('X|mechanic:'+id,t(def[0]),def[1]),era:'X',group:'mechanic:'+id};
}

for(const id of ['generation-reduction','wall-energy','type-index','type-mult','combo-mult','energy','base','layers','shop','random']){
 OGFormulaModules.registerDefinition({key:'X|mechanic:'+id,factory:api=>mechanicDefinition(id,api)});
}
for(const r of OGFalseVacuumData.research){
 const id=r.id,key='X|research:'+id;
 OGFormulaModules.registerDefinition({key,factory:api=>{
  const n=k=>api.tex(t(k)),title=t('FV_R_'+id),value=researchValues[id];
  return {...api.item({era:'X',group:'research:'+id,title,category:'FV_RESEARCH',get:()=>{
   const lines=value!=null?[n('FV_R_'+id)+'='+value]:[];
   return [api.equationBlock({title,description:t('FV_R_EFFECT_'+id),lines:[...lines,n('SN_TERM_COST')+'_{'+n('FV_ENERGY')+'}='+r.energy+'\\quad '+n('SN_TERM_COST')+'_{'+n('FV_HEAT')+'}='+r.heat,n('FV_VALLEYS')+'\\ge '+r.minimumValley]})];
  }}),locate:['vacuum-research',id]};
 }});
}
})();

;
/* XI: OGFateWeb.Step, Price, StrandPrice; og_data.fates.xi. */
(function(){
'use strict';
const R=OGCosmicWebData.rules;
const entries=[
 ['capacity','CW_CAPACITY'],
 ['flow','CW_FLOW'],
 ['mass','CW_NODE_MASS'],
 ['income','CW_RATE'],
 ['cost','CW_THREAD_COST'],
 ['survey','CW_SURVEY'],
 ['strand','CW_STRANDS'],
 ['goal','CW_MECHANISM']
];
function definition(id,api){
 const n=k=>api.tex(t(k)),refKey=id=>api.ref('XI|mechanic:'+id),r=(ref,id,k)=>ref(n(k),refKey(id));
 const F=n('CW_FLOW'),M=n('CW_NODE_MASS'),N=n('CW_OUTGOING_COUNT'),V=n('CW_VOIDS'),S=n('CW_SPEED'),C=n('CW_CAPACITY'),A=n('CW_ASH_GAIN'),cost=n('SN_TERM_COST'),vac=n('FV_ENERGY'),heat=n('FV_HEAT'),ash=n('FV_ASH');
 const block=(key,lines)=>api.equationBlock({title:t(key),lines:lines.map(api.semantic)});
 const defs={
  capacity:()=>[block('CW_CAPACITY',[()=>C+'_{\\mathrm{base}}=\\begin{cases}0,&'+n('CW_THREAD_WATERSHED')+'\\\\'+R.cap0*R.rulerCapacityMultiplier+',&'+n('CW_RULERS')+'\\\\'+R.cap0+',&'+n('CW_THREADS')+'\\end{cases}',ref=>C+'='+C+'_{\\mathrm{base}}+'+R.strand.capacity*R.cap0+'\\times '+r(ref,'strand','CW_STRANDS')+'_{i\\to j}'])],
  flow:()=>[block('CW_FLOW',[ref=>F+'_{i\\to j}=\\min\\left('+r(ref,'capacity','CW_CAPACITY')+'_{i\\to j},\\frac{'+R.kappa+'\\times '+r(ref,'mass','CW_NODE_MASS')+'_i}{\\max(1,'+N+'_i)}\\right)',()=>n('CW_FLOW_IN')+'_i=\\sum_j '+F+'_{j\\to i}',()=>n('CW_FLOW_OUT')+'_i=\\sum_j '+F+'_{i\\to j}'])],
  mass:()=>[block('CW_NODE_MASS',[()=>n('CW_INITIAL_MASS')+'_i=20+4\\sqrt{\\frac{'+n('CW_CATALOG_MASS')+'_i}{10^{14}M_\\odot}}',ref=>n('CW_BASE_ACCRETION')+'_i=0.3\\sum_j '+r(ref,'capacity','CW_CAPACITY')+'_{i\\to j,\\mathrm{base}}+0.05\\sqrt{\\frac{'+n('CW_CATALOG_MASS')+'_i}{10^{14}M_\\odot}}',()=>n('CW_SETTLE')+'='+R.stepUniverseSeconds+'\\,\\mathrm{s}',()=>S+'=1+'+R.voidTimeBonus+'\\times '+V,()=>A+'=\\begin{cases}'+R.enrichment.freshMatterMultiplier+',&'+n('CW_ASH')+'\\\\1,&'+n('CW_CONNECTED')+'\\land\\neg '+n('CW_ASH')+'\\\\0,&\\neg '+n('CW_CONNECTED')+'\\end{cases}',()=>cost+'_{'+n('CW_ASH')+','+ash+'}='+R.enrichment.ashPrice,ref=>M+'_{\\mathrm{next}}='+M+'+\\left('+r(ref,'flow','CW_FLOW_IN')+'-'+r(ref,'flow','CW_FLOW_OUT')+'+'+n('CW_ASH_GAIN')+'\\times '+n('CW_BASE_ACCRETION')+'\\right)\\frac{'+S+'}{60}'])],
  income:()=>[block('CW_RATE',[ref=>n('CW_RATE')+'=\\left('+R.k_f+'\\times\\sum '+r(ref,'flow','CW_FLOW')+'+'+R.voidPay+'\\times '+V+'\\right)\\times '+r(ref,'mass','CW_SPEED')])],
  survey:()=>[block('CW_SURVEY',[()=>cost+'_{'+heat+'}='+R.surveyLatent0+'\\times '+R.surveyGrowth+'^{'+n('CW_SURVEY_COUNT')+'}',()=>n('CW_SURVEY_TIME')+'\\in[6,18]\\,\\mathrm{min}',()=>n('CW_SURVEY_REVEAL')+'\\in\\{2,3,4,5\\}',()=>n('CW_RESERVE')+'_{'+n('CW_AUTO_SURVEY')+'}='+R.surveyReserve])],
  strand:()=>[block('CW_STRANDS',[()=>cost+'_{'+vac+'}='+R.strand.price0+'\\times '+R.strand.priceGrowth+'^{'+n('CW_STRANDS')+'}',()=>cost+'_{'+heat+'}='+R.strand.latent0+'\\times '+R.strand.latentGrowth+'^{'+n('CW_STRANDS')+'}',()=>n('CW_STRAND_CAP')+'='+R.strand.capacity*R.cap0,()=>n('CW_PER_THREAD')+'='+R.strand.perThread+'\\quad '+n('CW_TOTAL_STRAND')+'='+R.strand.total])],
  goal:()=>[block('CW_STAGE1',[()=>n('CW_STAGE1_TARGET')+'='+R.F_reveal,ref=>n('CW_STAGE1_TARGET')+'\\le\\sum_{t}\\sum_{e\\in '+n('CW_THREAD_LANIAKEA')+'} '+r(ref,'flow','CW_FLOW')+'_e\\frac{'+r(ref,'mass','CW_SPEED')+'}{60}']),block('CW_STAGE2',[()=>n('CW_STAGE2_TARGET')+'='+R.goalMassIncrement,()=>n('CW_MASS')+'-'+R.GAInitialMass+'\\ge '+R.goalMassIncrement])],
 };
 // The source price table is indexed by count; after completion the global index is capped.
 defs.cost=()=>[block('CW_THREAD_COST',[()=>n('CW_LENGTH_FACTOR')+'=0.7+\\frac{'+n('CW_LENGTH_MPC')+'}{490}',()=>cost+'_{'+vac+'}='+R.price0+'\\times '+R.priceGrowth+'^{\\begin{cases}'+n('CW_RAISED_COUNT')+',&\\neg '+n('CW_WEB_COMPLETED')+'\\\\\\min('+n('CW_RAISED_COUNT')+','+R.priceCountAfterGoal+'),&'+n('CW_WEB_COMPLETED')+'\\end{cases}}\\times '+n('CW_LENGTH_FACTOR'),()=>cost+'_{'+n('FV_CRYSTALS')+'}=\\left\\lceil\\frac{'+n('CW_LENGTH_MPC')+'}{75}\\right\\rceil'])];
 const title=t(entries.find(x=>x[0]===id)[1]);return {...api.definition('XI|mechanic:'+id,title,defs[id]),era:'XI',group:'mechanic:'+id};
}
for(const [id] of entries)OGFormulaModules.registerDefinition({key:'XI|mechanic:'+id,factory:api=>definition(id,api)});
globalThis.OGCosmicWebFormulaEntries=Object.freeze(entries.map(Object.freeze));
})();

;
/* V/VI cross-era requirements and inheritance. Canonical formulas only. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const T=(api,key)=>api.tex(t(key));
define('constant:power',api=>{
 const title=t('MAIN_CONSTANT_EFFECT'),n=k=>T(api,k);
 return api.definition('combined|constant:power',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('MAIN_CONSTANT_EFFECT')+'='+ref(n('LATE_MULTI_2'),api.ref('VI|tree:2'))+'\\times '+ref(n('LATE_LAW_5'),api.ref('VII|law:5')))
 ]})]);
});
define('requirement:polish',api=>{
 const title=t('LATE_POLISH');
 return api.definition('combined|requirement:polish',title,()=>[api.equationBlock({title,
  lines:api.effects('VI','polish').map(e=>e.lhs+'='+e.rhs),effectIds:['VI|polish|genesis-requirement'],description:t('MAIN_POLISH_STAR1_NOTE'),showDescription:false
 })]);
});
define('requirement:factor',api=>{
 const title=t('LATE_REQUIREMENT'),n=k=>T(api,k);
 const source=(era,group,category,label,target,scopeLabel)=>{
  const id=era+'|'+group+'|genesis-requirement',effect=api.effects(era,group).find(e=>e.id===id);
  return api.source({era,group,category,title:()=>label,target:target??api.ref(era+'|'+group),
   effectId:id,rule:'×1',previewTex:effect?.rhs,effectScopeLabel:scopeLabel});
 };
 const items=[
  source('V','relic:39','LATE_RELICS',t('LATE_RELIC_39')),
  ...Array.from({length:8},(_,i)=>source('VI','constant:'+i,'LATE_SINGLE_CONSTANTS',t('DB_CONSTANT_'+i+'_1'),null,'LATE_REQUIREMENT')),
  ...[3,4,6].map(i=>source('VI','combo:'+i,'LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_'+i+'_1'))),
  source('VI','polish','',t('LATE_POLISH'),api.ref('combined|requirement:polish')),
  source('VI','distortion:7','LATE_DISTORTION',debuffName(7)),
  source('VI','nature:7','LATE_NATURE',t('LATE_NATURE_7')),
  source('VII','law:2','LATE_LAWS',t('LATE_LAW_2')),
  source('X','vacuum:1','FV_TYPES',t('FV_1'),null,'LATE_REQUIREMENT')
 ];
 return api.aggregate({key:'combined|requirement:factor',title,base:'1',items});
});
define('requirement',api=>{
 const title=t('LATE_REQUIREMENT'),n=k=>T(api,k),req=n('LATE_REQUIREMENT'),rung=n('LATE_RUNG');
 return {...api.definition('combined|requirement',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('STAR_ENERGY')+'_{'+req+'}=10^{1000\\times'+ref(req,api.ref('combined|requirement:factor'))+'\\times'+OGGenesisBonuses.requirementGrowth+'^{\\max(0,'+rung+'-20)}}')
 ]})]),group:'requirement',referenceTex:n('STAR_ENERGY')+'_{'+req+'}'};
});
define('genesis:initial-energy',api=>{
 const title=t('OR_FORMULA_TERMS_17'),n=k=>T(api,k);
 return api.definition('combined|genesis:initial-energy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('OR_FORMULA_TERMS_17')+'=\\max\\left(10,'+[
   ...[31,33,34].map(i=>['II|star'+i,starName(i)]),
   ['V|origin-tree:INHERIT:6',t('LATE_INHERIT_6')],['V|relic:38',t('LATE_RELIC_38')]
  ].map(([key,name])=>ref(api.tex(name),api.ref(key))).join(',')+'\\right)')
 ]})]);
});
define('mass:retention',api=>{
 const title=t('LATE_FORMULA_MASS_INHERIT'),n=k=>T(api,k);
 const source=(era,group,category,label,rule,scope='mass-retention')=>{
  const effectId=era+'|'+group+'|'+scope,e=api.effects(era,group).find(x=>x.id===effectId);
  return api.source({era,group,category,title:()=>label,rule,effectId,previewTex:e?.rhs});
 };
 return api.aggregate({key:'combined|mass:retention',title,operation:'custom',formulaTex:n('LATE_FORMULA_MASS_INHERIT')+'=(0+\\cdots)\\times '+api.tex(debuffName(3)),items:[
  source('V','origin-tree:INHERIT:3','LATE_ORIGIN_TREE',t('LATE_INHERIT_3'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='V'&&x.group==='origin-tree:INHERIT:3').hundredths/100),
  source('V','origin-tree:ACCEL:7','LATE_ORIGIN_TREE',t('LATE_ACCEL_7'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='V'&&x.group==='origin-tree:ACCEL:7').hundredths/100),
  source('VI','combo:0','LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_0_1'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='VI'&&x.group==='combo:0').hundredths/100),
  source('VI','combo:2','LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_2_1'),'+'+OGGenesisBonuses.massRetentionSources.find(x=>x.era==='VI'&&x.group==='combo:2').hundredths/100),
  source('VI','distortion:3','LATE_DISTORTION',debuffName(3),'×1','initial-mass-log')
 ]});
});
define('mass:initial',api=>{
 const title=t('MAIN_INITIAL_MASS'),n=k=>T(api,k);
 return api.definition('combined|mass:initial',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>'\\log_{10}('+n('MAIN_INITIAL_MASS')+')=\\log_{10}('+n('MAIN_PREVIOUS_FINAL_MASS')+')\\times '+ref(n('LATE_FORMULA_MASS_INHERIT'),api.ref('combined|mass:retention')))
 ]})]);
});
define('freeze:origin-retention',api=>{
 const title=t('LATE_INHERIT'),n=k=>T(api,k),origin=n('LATE_TOTAL_ORIGIN');
 return api.definition('combined|freeze:origin-retention',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>origin+'_{'+n('MAIN_FREEZE_AFTER')+'}='+origin+'_{'+n('MAIN_FREEZE_BEFORE')+'}\\times '+ref(n('LATE_LAW_6'),api.ref('VII|law:6'))+'_{'+n('LATE_INHERIT')+'}')
 ]})]);
});
define('origin:cumulative',api=>{
 const title=t('LATE_TOTAL_ORIGIN'),n=k=>T(api,k);
 return api.definition('combined|origin:cumulative',title,()=>[
  api.equationBlock({title,lines:[api.semantic(ref=>OGGenesisFormulas.cumulativeOriginLine(ref(OGFormulaNotation.resourceAmount('origin','LATE_GENESIS'),api.ref('combined|origin'))))]}),
  api.equationBlock({title:t('LATE_FREEZE'),lines:[api.semantic(ref=>ref(n('LATE_FREEZE'),api.ref('combined|freeze:origin-retention')))]})
 ]);
});
OGFormulaModules.registerDefinition({key:'V|genesis:bonus',factory:api=>{
 const title=t('LATE_FORMULA_GENESIS_BONUS');
 return {...api.definition('V|genesis:bonus',title,()=>[api.equationBlock({title,lines:['all-orbits','time-flow'].map(scope=>api.semantic(ref=>OGGenesisFormulas.bonusLine(scope,ref(T(api,'LATE_TOTAL_ORIGIN'),api.ref('combined|origin:cumulative'))))),effectIds:api.effects('V','genesis:bonus').map(e=>e.id)})]),era:'V',group:'genesis:bonus',category:'LATE_COMMON_MECHANICS'};
}});

})();

;
/* III: cap growth, record and challenge formulas. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const equation=(api,group,label,builders,extra={})=>api.definition('combined|'+group,t(label),()=>[api.equationBlock({title:t(label),lines:builders.map(x=>typeof x==='string'?x:api.semantic(x)),...extra})]);
const novaFlow=api=>n(api,'SN_TIME_FLOW')+'_{'+n(api,'SN_MANUAL_NOVA')+'}';
const nextGate=api=>n(api,'SOURCE_GATE')+'_{'+n(api,'SOURCE_NEXT')+'}';
define('cap:gate',api=>equation(api,'cap:gate','CF_NEXT_GATE',[nextGate(api)+'=50+32\\times '+n(api,'SN_COMPLETED_ANOMALY_COUNT')]));
define('cap:flow',api=>equation(api,'cap:flow','SN_PROGRESS_TIME_FLOW',[ref=>novaFlow(api)+'=\\frac{'+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'}{'+ref(n(api,'BH_F_ACTIVE_FLOW'),api.ref('combined|phase:flow'))+'}']));
define('cap:rate',api=>equation(api,'cap:rate','MAIN_CAP_GROWTH',[ref=>n(api,'MAIN_CAP_GROWTH')+'=1.02\\times'+ref(novaFlow(api),api.ref('combined|cap:flow'))]));
define('cap:raw',api=>equation(api,'cap:raw','SN_RAW_CAP_TERM',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_NEW')+'}=\\max('+n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_OLD')+'},\\min('+ref(nextGate(api),api.ref('combined|cap:gate'))+'+16,\\max(40,'+n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_OLD')+'})+\\frac{'+ref(n(api,'MAIN_CAP_GROWTH'),api.ref('combined|cap:rate'))+'}{60}\\times '+ref(n(api,'MAIN_GAME_STEP'),api.ref('game-step'))+'))']));
define('cap:reserve',api=>equation(api,'cap:reserve','MAIN_CAP_RESERVE',[ref=>n(api,'MAIN_CAP_RESERVE')+'=\\max(0,'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-'+ref(n(api,'MAIN_CAP_VALUE'),api.ref('combined|cap:value'))+')']));
define('cap:value',api=>equation(api,'cap:value','MAIN_CAP_VALUE',[ref=>n(api,'MAIN_CAP_VALUE')+'=\\max(50,\\min('+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+','+ref(nextGate(api),api.ref('combined|cap:gate'))+'))']));
define('cap:inherit',api=>equation(api,'cap:inherit','MAIN_CAP_INHERITANCE',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'MAIN_NEXT_GENESIS')+'}=40+\\frac{'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-40}{2}']));
define('nova-record',api=>{
 const m=k=>n(api,k),record=m('MAIN_NOVA_RECORD_EXP'),inherit=ref=>ref(m('LATE_INHERIT_8'),api.ref('V|origin-tree:INHERIT:8'));
 return equation(api,'nova-record','MAIN_NOVA_RECORD_EXP',[
  ref=>record+'_{'+m('SN_RECORD_NEW')+'}=\\max('+record+'_{'+m('SN_RECORD_OLD')+'},\\min(\\log_{10}('+OGFormulaNotation.effectiveRewardEnergy((v,k)=>ref(v,api.ref(k)))+'),'+ref(m('MAIN_CAP_VALUE'),api.ref('combined|cap:value')) +'))',
  ref=>record+'_{'+m('MAIN_INITIAL_RECORD')+'}=\\max(0,'+inherit(ref)+')'
 ]);
});
define('challenge:initial',api=>equation(api,'challenge:initial','MAIN_CHALLENGE_INITIAL_EXP',SupernovaModel.goals.map((v,i)=>ref=>n(api,'MAIN_CHALLENGE_INITIAL_EXP')+'_{'+ref(n(api,'SN_A'+i),api.ref('III|anomaly:'+i))+'}=10^{'+v+'}')));
define('challenge:goal',api=>equation(api,'challenge:goal','SN_CHALLENGE_TARGET_ENERGY',[ref=>OGNovaFormulas.challengeGoalLine(ref(n(api,'MAIN_CHALLENGE_INITIAL_EXP'),api.ref('combined|challenge:initial')))]));
define('cap',api=>api.definition('combined|cap',t('CF_CAP_GROWTH'),()=>['nova-record','cap:rate','cap:gate','cap:raw','cap:value','cap:reserve','cap:inherit','automation:nova','challenge:goal'].flatMap(id=>{
 const target=api.ref('combined|'+id);return target.get().map(b=>({...b,definitionContext:target}));
})));
})();

;
/* Reset criteria: definitions only; scheduler remains in the model. */
(function(){
'use strict';
 function automation(id,api){
 const mt=k=>api.tex(t(k)),n=mt,sc=(k,scope)=>n(k)+'_{'+n(scope)+'}',age=scope=>sc('OR_FORMULA_TERMS_23',scope);
 const freezeAge=scope=>n('OR_FORMULA_TERMS_23')+'_{'+n('LATE_FREEZE')+','+n(scope)+'}';
 const label={collapse:'MAIN_AUTO_COLLAPSE',nova:'SN_GAME_NOVA',singularity:'SIM_AUTO_BH_SINGULARITY',feed:'SIM_AUTO_BH_FEED',burst:'SIM_AUTO_BH_BURST',genesis:'LATE_AUTO_GENESIS',freeze:'LATE_AUTO_FREEZE'}[id];
 const title=t(label),line=condition=>n(label)+':\\quad '+condition;
 const peak=sc('MAIN_MAX_ENERGY','MAIN_BEFORE_RESET'),cap=n('MAIN_CAP_VALUE');
 const singularityPeak=peak,energy=n('STAR_ENERGY'),mass=n('BH_UI_MASS'),dust=n('CF_DUST_GAIN'),dm=n('BH_F_DMGAIN'),origin=n('CF_ORIGIN_REWARD'),heat=n('LATE_HEAT');
 const link=(ref,label,key)=>ref(n(label),api.ref('combined|'+key));
 const amount=OGFormulaNotation.resourceAmount,resourceLink=(ref,kind,scope,key)=>ref(amount(kind,scope),api.ref('combined|'+key));
 // Each mode is one Boolean formula. Use the same scoped resource/statistic
 // vocabulary as the rest of the formula catalog, without intermediate named gates.
 if(id==='collapse'){
  const time=age('OR_COLLAPSE_ACTION');
  const gain=ref=>resourceLink(ref,'dust','OR_COLLAPSE_ACTION','dust:gain');
  const atKnee=ref=>'\\log_{10}\\left('+OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key)))+'\\right)\\ge '+link(ref,'SOURCE_COLLAPSE_KNEE','dust:soft-cap');
  // Display the trigger assuming the automation is enabled and available.
  // A ready Supernova still suppresses auto-collapse; this is a real priority rule.
  const mode=(key,conditions,ref,minAge=true)=>sc(label,key)+'=\\neg '+n('SOURCE_NOVA_AVAILABLE')+'\\land '+(minAge?time+'\\ge1\\,\\mathrm{s}\\land ':'')+conditions(ref);
  return api.definition('combined|automation:collapse',title,()=>[api.equationBlock({title,sectionLabel:title+' · '+t('SOURCE_SIMULATOR_SELECTED')+': '+t('SOURCE_RECOMMENDED_MODE'),lines:[
   api.semantic(ref=>mode('SOURCE_RECOMMENDED_MODE',r=>'\\bigl('+n('OR_ROUND')+'=0 \\lor ('+time+'\\ge10\\,\\mathrm{s} \\land '+gain(r)+'\\ge0.5\\times '+sc('OR_CUM_DUST','OR_COLLAPSE_ACTION')+') \\lor '+time+'\\ge300\\,\\mathrm{s} \\lor '+atKnee(r)+'\\bigr)',ref)),
   api.semantic(ref=>mode('SOURCE_IMMEDIATE_MODE',r=>'('+atKnee(r)+' \\lor '+time+'\\ge300\\,\\mathrm{s})',ref)),
   api.semantic(ref=>mode('SOURCE_GAIN_MODE',r=>gain(r)+'\\ge\\max(1,'+n('SOURCE_CONFIGURED_GAIN')+')',ref)),
   api.semantic(ref=>mode('SOURCE_INTERVAL_MODE',()=>time+'\\ge\\max(1\\,\\mathrm{s},'+n('SOURCE_CONFIGURED_INTERVAL')+')',ref,false))
  ],showDescription:false})]);
 }
 const spec={
  nova:()=>{
   const novaTime=age('SN_MANUAL_NOVA'),roundTime=age('OR_COLLAPSE_ACTION'),singTime=age('BH_UI_SINGULARITY'),record=n('MAIN_NOVA_RECORD_EXP'),next=n('SOURCE_NEXT_NOVA_RECORD'),count=sc('SN_NOVA_COUNT_LABEL','BH_UI_SINGULARITY');
   const effective=r=>'\\log_{10}('+OGFormulaNotation.effectiveRewardEnergy((v,k)=>r(v,api.ref(k)))+')',horizon=r=>'\\log_{10}('+r('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+')',novaCap=r=>link(r,'MAIN_CAP_VALUE','cap:value');
   const gain=r=>resourceLink(r,'cores','SN_MANUAL_NOVA','cores'),cumulative=sc('SN_TOTAL_NOVA_CORES','MAIN_GENESIS_CURRENT');
   const before=r=>'('+n('SN_NOVA_COUNT_LABEL')+'=0\\lor(\\neg('+roundTime+'<300\\,\\mathrm{s}\\land(0<'+next+'-'+effective(r)+'\\le3\\lor0<'+horizon(r)+'-'+effective(r)+'\\le3))\\land('+effective(r)+'\\ge'+novaCap(r)+'\\lor('+novaTime+'>20\\,\\mathrm{s}\\land('+gain(r)+'\\ge0.3\\times'+cumulative+'\\lor'+novaTime+'\\ge300\\,\\mathrm{s})))))';
   const localSing=sc('BH_UI_SINGULARITIES','MAIN_GENESIS_CURRENT'),sinceHorizon=age('SOURCE_AFTER_HORIZON_ARRIVAL'),sgEnabled=n('MAIN_SINGULARITY_SWITCH_ENABLED'),sgUnlocked=sc('SIM_AUTO_BH_SINGULARITY','SIM_INITIAL_UNLOCKED');
   const holdBefore=r=>'(0<'+horizon(r)+'-'+effective(r)+'\\le3\\lor('+effective(r)+'\\ge'+horizon(r)+'\\land('+localSing+'=0\\lor'+sinceHorizon+'<30\\,\\mathrm{s})))';
   const horValue=r=>r('\\mathrm{Double.MaxValue}',api.ref('combined|double:max')),sgRecommended=r=>link(r,'BH_UI_SINGULARITY_RECOMMENDED','automation:singularity');
   return {lines:[
    api.semantic(r=>next+'=\\min(\\{40,45,58,78,110,174,206,270,290,\\infty\\}\\cap('+r(record,api.ref('combined|nova-record'))+',\\infty])'),
    api.semantic(r=>sc('MAIN_NOVA_RECOMMENDATION','SOURCE_PRE_NOVA_CYCLE')+'=\\neg'+holdBefore(r)+'\\land'+before(r)),
    api.semantic(r=>sc('SIM_OPTIMAL_AUTO_NOVA','SOURCE_PRE_NOVA_CYCLE')+'='+novaTime+'\\ge1\\,\\mathrm{s}\\land(('+sgUnlocked+'\\land\\neg '+sgEnabled+')\\lor\\neg'+holdBefore(r)+')\\land'+before(r)),
    api.semantic(r=>sc('MAIN_NOVA_RECOMMENDATION','SOURCE_POST_NOVA_CYCLE')+'='+count+'<1\\land'+n('STAR_ENERGY')+'<'+horValue(r)+'\\land\\neg '+sgRecommended(r)+'\\land'+effective(r)+'\\ge'+novaCap(r)),
    api.semantic(r=>sc('SIM_OPTIMAL_AUTO_NOVA','SOURCE_POST_NOVA_CYCLE')+'='+count+'<1\\land'+effective(r)+'\\ge\\min('+novaCap(r)+','+horizon(r)+'-3)\\land(('+n('STAR_ENERGY')+'<'+horValue(r)+'\\land(\\neg '+sgEnabled+'\\lor\\neg '+sgRecommended(r)+'))\\lor('+n('STAR_ENERGY')+'\\ge'+horValue(r)+'\\land'+singTime+'\\le5\\,\\mathrm{s}))')
   ]};
  },
  singularity:()=>({lines:[
    api.semantic(ref=>n('BH_UI_SINGULARITY_RECOMMENDED')+'='+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\land(\\neg '+ref(n('BH_R1_8'),api.ref('IV|research:1:8'))+'\\lor'+n('BH_TOTAL_SINGULARITIES')+'=0\\lor'+resourceLink(ref,'dark','BH_UI_SINGULARITY','dark')+'\\ge0.3\\times'+sc('BH_TOTAL_DARK','MAIN_GENESIS_CURRENT')+'\\lor'+age('BH_UI_SINGULARITY')+'\\ge'+link(ref,'SOURCE_SINGULARITY_HINT_TIME','singularity:hint-time')+')'),
    api.semantic(ref=>sc(label,'SOURCE_RECOMMENDED_MODE')+'='+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\land'+age('BH_UI_SINGULARITY')+'\\ge1\\,\\mathrm{s}\\land('+sc('BH_UI_SINGULARITIES','MAIN_GENESIS_CURRENT')+'=0\\lor'+n('BH_UI_SINGULARITY_RECOMMENDED')+')')
  ]}),
  feed:()=>({lines:[
    api.semantic(ref=>n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge1\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1'),
    api.semantic(ref=>line(link(ref,'BH_F_SPIN','spin')+'<0.999\\quad('+n('SN_MANUAL_NOVA')+'_{'+n('SN_RECORD_NEW')+'})')),
    api.semantic(ref=>amount('cores','BH_UI_FEED')+'=0.1\\times'+amount('cores')+'_{'+n('SN_MANUAL_NOVA')+','+n('SN_RECORD_NEW')+'}')
  ],description:t('MAIN_AUTO_FEED_NOTE')}),
  burst:()=>({lines:[
    n('SIM_AUTO_BH_FAST_BURST')+':\\quad '+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1\\;\\land\\;'+n('BH_UI_RADIATION')+'\\ge1',
    n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge3\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1',
    line(n('BH_UI_RADIATION')+'\\ge30'),
    sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'
  ],description:t('MAIN_AUTO_BURST_NOTE')}),
  genesis:()=>({lines:[api.semantic(ref=>sc('LATE_AUTO_GENESIS','SOURCE_IMMEDIATE_MODE')+'='+sc('MAIN_MAX_ENERGY','MAIN_GENESIS_CURRENT')+'\\ge'+n('STAR_ENERGY')+'_{'+link(ref,'LATE_REQUIREMENT','requirement')+'}')]}),
  freeze:()=>{
   const real=scope=>sc('BH_F_REAL',scope),cycle='\\max(60,'+real('LATE_FREEZE')+')',eta=n('BH_F_REAL')+'_{'+n('MAIN_GENESIS_NEXT')+','+n('SOURCE_REMAINING')+'}',sweetRung=n('SOURCE_FREEZE_BEST_RUNG'),rung=n('LATE_RUNG');
   const prior=real('SOURCE_LAST_GENESIS_TIME'),current=real('MAIN_GENESIS_CURRENT');
   const first=api.semantic(ref=>eta+'=\\max(60,1.2\\max\\left(60,\\begin{cases}'+prior+',&'+prior+'>0\\\\'+current+',&'+prior+'=0\\end{cases}\\right)-'+current+')');
   const second=api.semantic(ref=>sweetRung+'\\leftarrow '+rung+'\\quad\\text{'+t('SOURCE_FIRST_SATISFIED')+'}\\quad '+resourceLink(ref,'heat','LATE_FREEZE','heat')+'\\ge1\\,\\land\\,\\frac{'+resourceLink(ref,'heat','SOURCE_NEXT_RUNG','heat')+'}{'+cycle+'+'+eta+'}\\le\\frac{'+resourceLink(ref,'heat','LATE_FREEZE','heat')+'}{'+cycle+'}');
   const best=api.semantic(ref=>n('LATE_FREEZE_READY')+'=('+rung+'='+sweetRung+')');
   const passed=api.semantic(ref=>n('LATE_FREEZE_PASSED')+'=('+sweetRung+'\\ge0\\land '+rung+'>'+sweetRung+')');
   const third=api.semantic(ref=>sc('LATE_AUTO_FREEZE','LATE_FREEZE_READY')+'='+n('LATE_FREEZE_READY')+'\\lor '+n('LATE_FREEZE_PASSED'));
   return {lines:[first,second,best,passed,third]};
  },

 }[id]();
 return api.definition('combined|automation:'+id,title,()=>[api.equationBlock({title,sectionLabel:id==='freeze'?title+'（'+t('LATE_FREEZE_READY')+'）':title,...spec,lines:spec.lines,showDescription:false})]);
}


OGFormulaModules.registerVariable({key:'combined|singularity:hint-time',attachTo:'combined|automation:singularity',factory:api=>{
 const title=t('SOURCE_SINGULARITY_HINT_TIME'),count=()=>api.tex(t('LATE_GENESIS_COUNT'));
 return api.definition('combined|singularity:hint-time',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>api.tex(title)+'=\\begin{cases}45\\,\\mathrm{s},&'+count(ref)+'<50\\\\2\\,\\mathrm{s},&'+count(ref)+'\\ge50\\end{cases}')]})]);
}});

for(const id of ['collapse','nova','singularity','feed','burst','genesis','freeze']){
 OGFormulaModules.registerDefinition({key:'combined|automation:'+id,factory:api=>automation(id,api)});
}
})();
