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
const eraOrder=Object.freeze(['A','I','II','III','IV','V','VI','VII','VIII','IX','X']);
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
 const capped='\\min('+h+',10^{'+cap+'})';
 const excess='\\log_{10}\\left(\\frac{'+h+'}{'+capped+'}\\right)';
 const bonus='1+'+coefficient+'\\cdot '+excess;
 return lhs+'=\\lfloor'+multiplier+'\\cdot\\left(\\frac{'+capped+'}{10^{'+threshold+'}}\\right)^{'+exponent+'}\\cdot('+bonus+')\\rfloor';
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
function name(a){return OGAchievementData.localizedNames?.[lang]?.[a.id]||a.name}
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
 return api.item({era:'A',group:g,title,category:'NAV_ACHIEVEMENTS',get:()=>[api.equationBlock({title,lines:a.kind==='title'||a.reward?.value==null?[]:[api.tex(title)+'='+a.reward.value],description:a.condition||title})]});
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
 const sum='\\sum_{k=1}^{'+n('BH_UI_FEEDS')+'_{'+n('MAIN_GENESIS_CURRENT')+'}}\\log_{10}\\left('+n('MAIN_CORES')+'_{'+n('BH_UI_FEED')+',k}\\right)';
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
 if(id==='observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_observation',mt('MAIN_BASE_OBSERVATION'),[
 tree(0),tree(4),relic(42),relic(45),set(7,0,'observation'),set(7,2,'observation'),nature(0),nature(5),obj(2,5),obj(4,5),...probe('obs'),rank(3),law(8),['X','vacuum:4']]);
 if(id==='rare-observation')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_rareObservation',mt('MAIN_BASE_RARE_OBSERVATION'),[
 tree(7),relic(44),relic(47),set(7,1,'rareObservation'),obj(3,1),...probe('rare'),law(8)]);
 if(id==='relic-speed')return mainCollectionFormula(id,'MAIN_RELIC_SPEED',mt('MAIN_BASE_RELIC_SPEED'),[tree(6),nature(4),...probe('relic'),rank(1)]);
 if(id==='relic-max-level')return mainCollectionFormula(id,'CF_RELIC_MAX_LEVEL','5',[tree(8),rank(2),['VI','combo:7'],law(7),['VIII','heavy:Lv',null,null,null,'+1'],['X','vacuum:3']],true);
 if(id==='relic-options')return mainCollectionFormula(id,'MAIN_RELIC_OPTIONS','3',[tree(1),law(9)],true);
 if(id==='relic-luck')return mainCollectionFormula(id,'LATE_RELIC_EFFECT_luck',mt('MAIN_BASE_RELIC_LUCK'),[tree(3),relic(37),set(6,1,'luck'),law(9)],true);
 return null;
}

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
  const threshold=kind==='required',title=t(threshold?'MAIN_FREEZE_REQUIRED':'CF_HEAT_GAIN');
  const items=OGCombinedFormulas.freezeSources()[kind].map(item=>{
   const effects=api.effects(item.era,item.group);
   const effect=item.effectId?effects.find(e=>e.id===item.effectId):threshold&&item.era==='VII'&&item.group==='law:5'?effects.find(e=>e.scope==='freeze-required-rung'):effects.length===1?effects[0]:null;
   return api.source({...item,rule:()=>OGCombinedFormulas.factorEffect(item),previewTex:effect?.rhs,effectId:effect?.id??item.effectId});
  });
  return api.aggregate({key:'combined|heat:'+kind,title,operation:threshold?'add':'multiply',base:threshold?'60':'1',items});
 }});
}
OGFormulaModules.registerDefinition({key:'combined|heat',factory:api=>{
 const n=k=>api.tex(t(k)),title=t('CF_HEAT_GAIN');
 return api.definition('combined|heat',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n('LATE_HEAT')+'=\\left\\lfloor\\max(0,'+n('LATE_RUNG')+'-'+ref(n('MAIN_FREEZE_REQUIRED'),api.ref('combined|heat:required'))+'+1)\\times '+ref(n('CF_HEAT_GAIN'),api.ref('combined|heat:gain'))+'\\right\\rfloor')
 ]})]);
}});
})();

;
/* X reference-only research records, in screenshot layout order. */
globalThis.OGFalseVacuumData=Object.freeze({
 valleys:Object.freeze([["wall1"],["nucleation1","voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"],[]].map(Object.freeze)),
 researchLayout:Object.freeze([[null,"wall1",null],["nucleation1",null,"voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"]].map(Object.freeze)),
 rewrites:Object.freeze([Object.freeze({id:'heat',scope:'heat',attribute:'CF_HEAT_GAIN',factors:Object.freeze([0.8,1.25])}),Object.freeze({id:'time-flow',scope:'time-flow',attribute:'SN_TIME_FLOW',factor:1.25,factors:Object.freeze([1.25])})]),
 depths:Object.freeze(['I','II','III','IV','V','VI','VII','VIII']),
 base:Object.freeze({minutes:45,slots:2,warningSeconds:12,effectMinutes:30,wallEnergy:1}),
 research:Object.freeze([{"id": "nucleation1", "energy": 550, "heat": 250}, {"id": "nucleation2", "energy": 2400, "heat": 450}, {"id": "nucleation3", "energy": 10000, "heat": 700}, {"id": "memory", "energy": 50000, "heat": 500}, {"id": "wall1", "energy": 350, "heat": 150}, {"id": "wall2", "energy": 2800, "heat": 350}, {"id": "reserve", "energy": 6000, "heat": 250}, {"id": "wall3", "energy": 90000, "heat": 900}, {"id": "voice", "energy": 400, "heat": 150}, {"id": "collision", "energy": 2200, "heat": 300}, {"id": "stability", "energy": 8000, "heat": 350}, {"id": "foreknowledge", "energy": 30000, "heat": 200}].map(Object.freeze)),
 crystalReward:Object.freeze({base:4,bonus:1,thresholdExponent:330}),
 crystalRewardAtLog10:log10Dust=>{const {base,bonus,thresholdExponent}=OGFalseVacuumData.crystalReward;return base+bonus*Number(log10Dust>=thresholdExponent)},
 ashReward:count=>1+Math.floor(Math.log2(1+Math.max(0,count))),
 wallMultiplier:level=>1.25**Math.max(0,Math.min(3,level))
});

;
/* XI reference data; approximate map positions, unknown numeric fields null. */
globalThis.OGCosmicWebData=Object.freeze({
  "nodes": [
    {
      "id": "local",
      "x": null,
      "y": null,
      "distanceMly": 0,
      "kind": "group",
      "laniakea": null
    },
    {
      "id": "ursa",
      "x": 368,
      "y": 58,
      "distanceMly": null,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "cfa",
      "x": 331,
      "y": 94,
      "distanceMly": 390,
      "kind": "wall",
      "laniakea": null,
      "labelSide": "top"
    },
    {
      "id": "coma",
      "x": 387,
      "y": 102,
      "distanceMly": 330,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "top"
    },
    {
      "id": "borealis",
      "x": 257,
      "y": 158,
      "distanceMly": 980,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "top"
    },
    {
      "id": "hercules",
      "x": 224,
      "y": 196,
      "distanceMly": null,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "top"
    },
    {
      "id": "a2256",
      "x": 151,
      "y": 139,
      "distanceMly": 820,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "a2199",
      "x": 190,
      "y": 177,
      "distanceMly": 420,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "a2319",
      "x": 92,
      "y": 281,
      "distanceMly": 780,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "virgo",
      "x": 415,
      "y": 127,
      "distanceMly": 54,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "sloan",
      "x": 444,
      "y": 152,
      "distanceMly": 1010,
      "kind": "wall",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "ngc5044",
      "x": 398,
      "y": 196,
      "distanceMly": 110,
      "kind": "group",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "shapley",
      "x": 394,
      "y": 235,
      "distanceMly": 680,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "top"
    },
    {
      "id": "centaurus",
      "x": 426,
      "y": 260,
      "distanceMly": 150,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "top"
    },
    {
      "id": "hydra",
      "x": 504,
      "y": 244,
      "distanceMly": 160,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "antlia",
      "x": 504,
      "y": 269,
      "distanceMly": 130,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "ophiuchus",
      "x": 251,
      "y": 294,
      "distanceMly": null,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "attractor",
      "x": 346,
      "y": 342,
      "distanceMly": 220,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "pavo",
      "x": 322,
      "y": 392,
      "distanceMly": 210,
      "kind": "supercluster",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "a3744",
      "x": 203,
      "y": 458,
      "distanceMly": 530,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "a2399",
      "x": 168,
      "y": 496,
      "distanceMly": 820,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "a2634",
      "x": 107,
      "y": 567,
      "distanceMly": 440,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "a2589",
      "x": 129,
      "y": 571,
      "distanceMly": 580,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "horologium",
      "x": 439,
      "y": 498,
      "distanceMly": 850,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "a3376",
      "x": 539,
      "y": 444,
      "distanceMly": null,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "a539",
      "x": 615,
      "y": 496,
      "distanceMly": 400,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "right"
    },
    {
      "id": "fornax",
      "x": 467,
      "y": 544,
      "distanceMly": 65,
      "kind": "cluster",
      "laniakea": true,
      "labelSide": "left"
    },
    {
      "id": "eridanus",
      "x": 485,
      "y": 579,
      "distanceMly": 68,
      "kind": "group",
      "laniakea": true,
      "labelSide": "right"
    },
    {
      "id": "a400",
      "x": 424,
      "y": 658,
      "distanceMly": 330,
      "kind": "cluster",
      "laniakea": null,
      "labelSide": "left"
    },
    {
      "id": "perseus",
      "x": 392,
      "y": 710,
      "distanceMly": 240,
      "kind": "supercluster",
      "laniakea": null,
      "labelSide": "left"
    }
  ],
  "voids": [
    {
      "id": "local-void",
      "x": 136,
      "y": 292,
      "required": 6,
      "baseVacuumPerHour": 175000
    },
    {
      "id": "sculptor",
      "x": 261,
      "y": 565,
      "required": 6
    },
    {
      "id": "taurus",
      "x": 480,
      "y": 656,
      "required": 3,
      "baseVacuumPerHour": 175000
    },
    {
      "id": "microscopium",
      "x": 218,
      "y": 331,
      "required": 7,
      "baseVacuumPerHour": 175000
    },
    {
      "id": "capricornus",
      "x": 238,
      "y": 375,
      "required": 3,
      "baseVacuumPerHour": 175000
    },
    {
      "id": "bootes",
      "x": 253,
      "y": 115,
      "required": 5
    },
    {
      "id": "dipole",
      "x": 55,
      "y": 462,
      "required": 4,
      "baseVacuumPerHour": 175000
    }
  ],
  "surveys": [
    {
      "id": "eridanus-horologium",
      "x": 508.2,
      "y": 524.1,
      "range": {
        "cx": 496.2,
        "cy": 508.8,
        "rx": 198.4,
        "ry": 86.2,
        "angle": -41.8
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 22-38-46.mp4",
        "second": 53,
        "landmarkRms": 3.5,
        "outlineSamples": 14
      }
    },
    {
      "id": "pegasus-pisces",
      "x": 116.9,
      "y": 604.7,
      "range": {
        "cx": 392.3,
        "cy": 313.4,
        "rx": 304.6,
        "ry": 281.6,
        "angle": 14.6
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 22-38-46.mp4",
        "second": 59,
        "landmarkRms": 2.8,
        "outlineSamples": 22
      }
    },
    {
      "id": "ophiuchus-pavo",
      "x": 225.4,
      "y": 410.3,
      "range": {
        "cx": 233.2,
        "cy": 416.5,
        "rx": 138.0,
        "ry": 112.7,
        "angle": -67.7
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 22-38-46.mp4",
        "second": 74,
        "landmarkRms": 2.9,
        "outlineSamples": 16
      }
    },
    {
      "id": "hercules-bootes",
      "x": 222.4,
      "y": 137.8,
      "range": {
        "cx": 241.9,
        "cy": 153.4,
        "rx": 192.7,
        "ry": 53.9,
        "angle": -32.4
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 23-31-40.mp4",
        "second": 0,
        "landmarkRms": 3.7,
        "outlineSamples": 16
      }
    },
    {
      "id": "hydra-centaurus",
      "x": 456.3,
      "y": 212.2,
      "range": {
        "cx": 465.4,
        "cy": 227.2,
        "rx": 139.6,
        "ry": 104.8,
        "angle": 16.1
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 22-38-46.mp4",
        "second": 108,
        "landmarkRms": 3.4,
        "outlineSamples": 15
      }
    },
    {
      "id": "coma",
      "x": 378.3,
      "y": 151.3,
      "range": {
        "cx": 394.1,
        "cy": 155.9,
        "rx": 163.7,
        "ry": 87.1,
        "angle": 3.2
      },
      "rangeEvidence": {
        "video": "VRChat 2026-12-09 22-38-46.mp4",
        "second": 107,
        "landmarkRms": 3.1,
        "outlineSamples": 16
      }
    }
  ],
  "edges": [
    {
      "id": "antlia|local",
      "ends": [
        "antlia",
        "local"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 130,
      "source": "23:12:00 25s",
      "laniakeaFlow": true
    },
    {
      "id": "eridanus|local",
      "ends": [
        "eridanus",
        "local"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 68,
      "source": "23:57:53 55s",
      "laniakeaFlow": true
    },
    {
      "id": "fornax|local",
      "ends": [
        "fornax",
        "local"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 65,
      "laniakeaFlow": true,
      "source": "23:31:40 167s"
    },
    {
      "id": "local|ngc5044",
      "ends": [
        "local",
        "ngc5044"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 110,
      "source": "23:57:53 36s",
      "laniakeaFlow": true
    },
    {
      "id": "local|perseus",
      "ends": [
        "local",
        "perseus"
      ],
      "watershed": true,
      "ruler": null,
      "lengthMly": 240,
      "source": "23:57:53 41s",
      "laniakeaFlow": false
    },
    {
      "id": "local|virgo",
      "ends": [
        "local",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 54,
      "source": "23:57:53 50s",
      "laniakeaFlow": true
    },
    {
      "id": "a2634|fornax",
      "ends": [
        "a2634",
        "fornax"
      ],
      "watershed": true,
      "ruler": true,
      "observedAt": 57,
      "voids": [
        "sculptor"
      ],
      "control": [
        245,
        732
      ],
      "lengthMly": 440,
      "source": "23:04:03 56s"
    },
    {
      "id": "antlia|fornax",
      "ends": [
        "antlia",
        "fornax"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 130,
      "observedAt": 25,
      "laniakeaFlow": true,
      "control": [
        600,
        424
      ]
    },
    {
      "id": "eridanus|fornax",
      "ends": [
        "eridanus",
        "fornax"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 20,
      "source": "23:57:53 60s",
      "laniakeaFlow": true
    },
    {
      "id": "fornax|ngc5044",
      "ends": [
        "fornax",
        "ngc5044"
      ],
      "watershed": null,
      "ruler": null,
      "control": [
        546,
        350
      ],
      "lengthMly": 160,
      "source": "23:57:53 71s",
      "laniakeaFlow": true
    },
    {
      "id": "fornax|pavo",
      "ends": [
        "fornax",
        "pavo"
      ],
      "watershed": null,
      "ruler": null,
      "control": [
        394,
        478
      ],
      "lengthMly": 200,
      "voids": [
        "sculptor"
      ],
      "source": "23:31:40 175s",
      "laniakeaFlow": true
    },
    {
      "id": "antlia|eridanus",
      "ends": [
        "antlia",
        "eridanus"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 142,
      "lengthMly": 150,
      "laniakeaFlow": true,
      "control": [
        610,
        464
      ]
    },
    {
      "id": "eridanus|virgo",
      "ends": [
        "eridanus",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 110,
      "observedAt": 5,
      "laniakeaFlow": true,
      "control": [
        722,
        293
      ]
    },
    {
      "id": "a400|a539",
      "ends": [
        "a400",
        "a539"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 37,
      "voids": [
        "taurus"
      ],
      "control": [
        550,
        631
      ],
      "lengthMly": 230,
      "source": "23:57:53 134s",
      "observedFlowPercent": 64
    },
    {
      "id": "a400|perseus",
      "ends": [
        "a400",
        "perseus"
      ],
      "watershed": null,
      "ruler": null,
      "control": [
        414,
        696
      ],
      "lengthMly": 190,
      "voids": [
        "taurus"
      ],
      "source": "23:31:40 130s"
    },
    {
      "id": "a2634|perseus",
      "ends": [
        "a2634",
        "perseus"
      ],
      "watershed": null,
      "ruler": null,
      "control": [
        200,
        728
      ],
      "lengthMly": 320,
      "source": "23:57:53 145s"
    },
    {
      "id": "a539|perseus",
      "ends": [
        "a539",
        "perseus"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 280,
      "observedAt": 35,
      "voids": [
        "taurus"
      ],
      "control": [
        548,
        655
      ]
    },
    {
      "id": "a3376|a539",
      "ends": [
        "a3376",
        "a539"
      ],
      "watershed": null,
      "ruler": true,
      "observedAt": 27,
      "lengthMly": 470
    },
    {
      "id": "a3376|horologium",
      "ends": [
        "a3376",
        "horologium"
      ],
      "watershed": null,
      "ruler": true,
      "lengthMly": 430,
      "observedAt": 30
    },
    {
      "id": "a2256|a2634",
      "ends": [
        "a2256",
        "a2634"
      ],
      "watershed": null,
      "ruler": null,
      "control": [
        -65,
        385
      ],
      "lengthMly": 750,
      "voids": [
        "dipole"
      ],
      "source": "23:31:40 65s"
    },
    {
      "id": "a2589|a2634",
      "ends": [
        "a2589",
        "a2634"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 170,
      "voids": [
        "sculptor",
        "dipole"
      ],
      "source": "23:31:40 25s"
    },
    {
      "id": "a2319|a2589",
      "ends": [
        "a2319",
        "a2589"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 62,
      "lengthMly": 670,
      "voids": [
        "local-void",
        "microscopium",
        "dipole"
      ],
      "control": [
        40,
        458
      ]
    },
    {
      "id": "a2399|a2589",
      "ends": [
        "a2399",
        "a2589"
      ],
      "watershed": null,
      "ruler": true,
      "lengthMly": 450,
      "observedAt": 45,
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
      "watershed": null,
      "ruler": null,
      "lengthMly": 370,
      "voids": [
        "local-void",
        "sculptor",
        "microscopium"
      ],
      "source": "23:31:40 105s"
    },
    {
      "id": "a3744|ophiuchus",
      "ends": [
        "a3744",
        "ophiuchus"
      ],
      "watershed": true,
      "ruler": null,
      "control": [
        205,
        374
      ],
      "voids": [
        "local-void",
        "capricornus"
      ],
      "source": "23:31:40 110s",
      "lengthMly": 430
    },
    {
      "id": "a3744|pavo",
      "ends": [
        "a3744",
        "pavo"
      ],
      "watershed": true,
      "ruler": null,
      "lengthMly": 410,
      "observedAt": 55,
      "voids": [
        "sculptor",
        "microscopium",
        "capricornus"
      ],
      "control": [
        252,
        425
      ]
    },
    {
      "id": "centaurus|pavo",
      "ends": [
        "centaurus",
        "pavo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 170,
      "source": "23:57:53 162s",
      "laniakeaFlow": true
    },
    {
      "id": "attractor|pavo",
      "ends": [
        "attractor",
        "pavo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 68,
      "source": "23:12:00 75s",
      "attractorFlow": true,
      "observedStrands": 0,
      "strandLimit": 2,
      "nextVacuum": 24000000,
      "nextHeat": 3000
    },
    {
      "id": "ophiuchus|pavo",
      "ends": [
        "ophiuchus",
        "pavo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 280,
      "voids": [
        "microscopium",
        "capricornus"
      ],
      "source": "23:31:40 187s",
      "laniakeaFlow": true
    },
    {
      "id": "attractor|centaurus",
      "ends": [
        "attractor",
        "centaurus"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 132,
      "lengthMly": 140,
      "attractorFlow": true,
      "observedStrands": 1,
      "strandLimit": 2,
      "nextVacuum": 24000000,
      "nextHeat": 3000
    },
    {
      "id": "attractor|hydra",
      "ends": [
        "attractor",
        "hydra"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 210,
      "source": "23:57:53 168s",
      "attractorFlow": true,
      "observedStrands": 0,
      "strandLimit": 2,
      "nextVacuum": 28800000,
      "nextHeat": 4500
    },
    {
      "id": "attractor|ophiuchus",
      "ends": [
        "attractor",
        "ophiuchus"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 260,
      "source": "23:12:00 65s",
      "attractorFlow": true,
      "observedStrands": 0,
      "strandLimit": 2,
      "nextVacuum": 24000000,
      "nextHeat": 3000
    },
    {
      "id": "a2256|a2319",
      "ends": [
        "a2256",
        "a2319"
      ],
      "watershed": null,
      "ruler": true,
      "lengthMly": 510,
      "observedAt": 65,
      "voids": [
        "dipole"
      ],
      "control": [
        98,
        186
      ]
    },
    {
      "id": "a2319|hercules",
      "ends": [
        "a2319",
        "hercules"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 570,
      "observedAt": 60,
      "voids": [
        "local-void",
        "microscopium"
      ],
      "control": [
        140,
        204
      ]
    },
    {
      "id": "a2199|a2256",
      "ends": [
        "a2199",
        "a2256"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 560,
      "voids": [
        "bootes"
      ],
      "source": "23:31:40 85s"
    },
    {
      "id": "a2256|ursa",
      "ends": [
        "a2256",
        "ursa"
      ],
      "watershed": null,
      "ruler": true,
      "observedAt": 67,
      "lengthMly": 500,
      "voids": [
        "bootes"
      ],
      "control": [
        240,
        44
      ]
    },
    {
      "id": "a2199|hercules",
      "ends": [
        "a2199",
        "hercules"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 200,
      "voids": [
        "bootes"
      ],
      "source": "23:31:40 140s"
    },
    {
      "id": "borealis|hercules",
      "ends": [
        "borealis",
        "hercules"
      ],
      "watershed": null,
      "ruler": true,
      "observedAt": 72,
      "lengthMly": 490
    },
    {
      "id": "cfa|coma",
      "ends": [
        "cfa",
        "coma"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 110,
      "source": "23:57:53 180s"
    },
    {
      "id": "cfa|hercules",
      "ends": [
        "cfa",
        "hercules"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 320,
      "voids": [
        "bootes"
      ],
      "source": "23:31:40 150s"
    },
    {
      "id": "cfa|ursa",
      "ends": [
        "cfa",
        "ursa"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 550,
      "voids": [
        "bootes"
      ],
      "source": "23:31:40 155s"
    },
    {
      "id": "coma|ngc5044",
      "ends": [
        "coma",
        "ngc5044"
      ],
      "watershed": true,
      "ruler": null,
      "lengthMly": 260,
      "source": "23:57:53 190s",
      "laniakeaFlow": false
    },
    {
      "id": "antlia|ngc5044",
      "ends": [
        "antlia",
        "ngc5044"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 110,
      "lengthMly": 87,
      "laniakeaFlow": true
    },
    {
      "id": "centaurus|ngc5044",
      "ends": [
        "centaurus",
        "ngc5044"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 66,
      "source": "23:57:53 80s",
      "laniakeaFlow": true
    },
    {
      "id": "hydra|ngc5044",
      "ends": [
        "hydra",
        "ngc5044"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 100,
      "observedAt": 125,
      "laniakeaFlow": true,
      "control": [
        463,
        210
      ]
    },
    {
      "id": "ngc5044|virgo",
      "ends": [
        "ngc5044",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 73,
      "source": "23:57:53 94s",
      "laniakeaFlow": true
    },
    {
      "id": "antlia|hydra",
      "ends": [
        "antlia",
        "hydra"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 38,
      "source": "23:57:53 100s",
      "laniakeaFlow": true
    },
    {
      "id": "centaurus|hydra",
      "ends": [
        "centaurus",
        "hydra"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 82,
      "source": "23:57:53 110s",
      "laniakeaFlow": true
    },
    {
      "id": "hydra|virgo",
      "ends": [
        "hydra",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 128,
      "lengthMly": 130,
      "laniakeaFlow": true
    },
    {
      "id": "shapley|sloan",
      "ends": [
        "shapley",
        "sloan"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 102,
      "lengthMly": 640
    },
    {
      "id": "antlia|centaurus",
      "ends": [
        "antlia",
        "centaurus"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 68,
      "source": "23:57:53 117s",
      "laniakeaFlow": true
    },
    {
      "id": "antlia|virgo",
      "ends": [
        "antlia",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "lengthMly": 110,
      "source": "23:12:00 35s",
      "laniakeaFlow": true
    },
    {
      "id": "centaurus|virgo",
      "ends": [
        "centaurus",
        "virgo"
      ],
      "watershed": null,
      "ruler": null,
      "observedAt": 114,
      "lengthMly": 120,
      "laniakeaFlow": true
    },
    {
      "id": "ophiuchus|shapley",
      "ends": [
        "ophiuchus",
        "shapley"
      ],
      "watershed": true,
      "ruler": true,
      "lengthMly": 530,
      "source": "23:57:53 200s"
    },
    {
      "id": "hercules|ophiuchus",
      "ends": [
        "hercules",
        "ophiuchus"
      ],
      "watershed": true,
      "ruler": null,
      "control": [
        232,
        247
      ],
      "lengthMly": 370,
      "voids": [
        "local-void",
        "microscopium"
      ],
      "source": "23:31:40 95s"
    }
  ],
  "glossary": [
    {
      "id": "threads"
    },
    {
      "id": "knots"
    },
    {
      "id": "matter"
    },
    {
      "id": "flow"
    },
    {
      "id": "watershed"
    },
    {
      "id": "basin"
    },
    {
      "id": "voids"
    },
    {
      "id": "ruler"
    },
    {
      "id": "surveys"
    },
    {
      "id": "ash"
    },
    {
      "id": "attractor"
    },
    {
      "id": "laniakea"
    },
    {
      "id": "strand"
    }
  ],
  "counts": {
    "threads": 55,
    "rulers": 8,
    "voids": 7
  },
  "observed": {
    "vacuumPerHour": 15900000,
    "voidFlowPercent": 49,
    "ashCost": 256,
    "ashGatherPercent": 70,
    "voidBasePerHour": 175000,
    "massPercent": 100,
    "strands": 1,
    "strandLimit": 8,
    "surveyReserveHeat": 1287
  },
  "source": "VRChat 2026-12-09 22-38-46.mp4",
  "threadSource": "VRChat 2026-12-09 23-04-03.mp4",
  "sourceNotes": "Positions calibrated from 23:31:40 5s relative ellipse bounds; survey ranges approximate individually traced projection. All 34 void memberships directly verified in recordings. Survey ranges refit from 1500px selection frames 22:38:46 53/59/74/107/108s and 23:31:40 0s. All 55 lengths verified from recording detail panels; 23:57:53 dense 1fps scan plus high-resolution frames. Six survey outlines refitted using 12 common map landmarks per selected recording frame and projective normalization; manual trace and map coordinate errors remain.",
  "mapAnnotations": [
    {
      "id": "zenith",
      "x": 315,
      "y": 214
    },
    {
      "id": "core",
      "x": 271,
      "y": 435
    },
    {
      "id": "horizon",
      "x": 559,
      "y": 302
    },
    {
      "id": "galaxy",
      "x": 60,
      "y": 365
    }
  ]
} );

;
/* X mechanism and research definitions. All internal references use stable keys. */
(function(){
'use strict';
const researchValues=Object.freeze({
  nucleation1:'0.5',nucleation2:'1',nucleation3:'1.5',
  wall1:'1.25',wall2:'1.25^2',wall3:'1.25^3',
  reserve:'2',memory:'30',voice:'8',collision:'1.25'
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
  const defs={
  'generation-reduction':['FV_GENERATION_REDUCTION',()=>maximum('FV_GENERATION_REDUCTION','0',['nucleation1','nucleation2','nucleation3'])],
  'wall-energy':['FV_WALL_ENERGY',()=>maximum('FV_WALL_ENERGY','1',['wall1','wall2','wall3'])],
  'type-index':['FV_TYPES',()=>[section('FV_TYPES',Array.from({length:6},(_,i)=>ref=>ref(n('FV_'+i),api.ref('X|vacuum:'+i))+'\\;\\longleftrightarrow\\;'+i+'\\quad(3^{'+i+'}='+3**i+')'))]],
  'type-mult':['FV_TYPE_MULT',()=>[section('FV_TYPE_MULT',[ref=>n('FV_TYPE_MULT')+'=3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}\\quad('+n('FV_SINGLE')+')',ref=>n('FV_TYPE_MULT')+'=(3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}+3^{'+ref(n('FV_OPTION_B'),mechanic('type-index'))+'})\\times '+reference(ref,'collision')+'\\quad('+n('FV_COLLISION_SHORT')+')',()=>n('FV_OPTION_A')+','+n('FV_OPTION_B')+'\\in\\{0,1,2,3,4,5\\}'])]],
  'combo-mult':['FV_COMBO_MULT',()=>[section('FV_COMBO_MULT',[()=>n('FV_COMBO_MULT')+'=1+0.02\\times '+n('FV_COMBO_COUNT'),()=>0+'\\le '+n('FV_COMBO_COUNT')+'\\le\\binom{6}{2}=15'])]],
   energy:['FV_RULE_TITLE',()=>[{...section('FV_RULE_TITLE',[
    ref=>n('FV_ENERGY')+'=100\\times1.2^{'+layer+'}\\times '+ref(n('FV_TYPE_MULT'),mechanic('type-mult'))+'\\times '+ref(n('FV_WALL_ENERGY'),mechanic('wall-energy'))+'\\times\\left(1+\\frac{\\min(25,'+n('LATE_RUNG')+'-'+ref(n('MAIN_FREEZE_REQUIRED'),freezeRequired())+')}{50}\\right)\\times '+ref(n('FV_COMBO_MULT'),mechanic('combo-mult'))+'\\quad('+layer+'\\ge\\mathrm{IV})'
   ]),mainSingleLine:true},
    section('FV_CRYSTALS',[
     ref=>n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}=\\begin{cases}'+OGFalseVacuumData.crystalReward.base+',&'+n('STAR_DUST')+'<10^{'+OGFalseVacuumData.crystalReward.thresholdExponent+'}\\\\'+(OGFalseVacuumData.crystalReward.base+OGFalseVacuumData.crystalReward.bonus)+',&'+n('STAR_DUST')+'\\ge10^{'+OGFalseVacuumData.crystalReward.thresholdExponent+'}\\end{cases}\\quad('+layer+'\\ge\\mathrm{II})',
     ()=>n('FV_CRYSTALS')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}'
    ]),
    section('FV_ASH',[
     ref=>n('FV_ASH')+'_{'+n('FV_SINGLE')+'}=1+\\left\\lfloor\\log_2\\left(1+'+n('FV_NOVA_COUNT')+'_{'+n('LATE_GENESIS')+'}\\right)\\right\\rfloor\\quad('+layer+'\\ge\\mathrm{III})',
     ()=>n('FV_ASH')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_ASH')+'_{'+n('FV_SINGLE')+'}'
    ])
   ]],
  base:['FV_BASE_RULES',()=>[
   section('FV_GENERATION_INTERVAL',[ref=>n('FV_GENERATION_INTERVAL')+'=3-'+ref(n('FV_GENERATION_REDUCTION'),mechanic('generation-reduction'))]),
   section('FV_SLOT_COUNT',[ref=>n('FV_SLOT_COUNT')+'=2+'+reference(ref,'reserve','FV_SLOT_COUNT')]),
   section('FV_DURATION',[ref=>n('FV_DURATION')+'=30+'+reference(ref,'memory','FV_DURATION')+'\\quad(\\mathrm{min})']),
   section('FV_WARNING_DURATION',[ref=>n('FV_WARNING_DURATION')+'=12+'+reference(ref,'voice','FV_WARNING_DURATION')+'\\quad(\\mathrm{s})']),
  ]],
  layers:['FV_LAYER',()=>[
   section('FV_LAYER_STEP',[()=>n('FV_LAYER_STEP')+'=20\\,\\mathrm{s}']),
  ]]
 };
 const def=defs[id];if(!def)return null;
 return {...api.definition('X|mechanic:'+id,t(def[0]),def[1]),era:'X',group:'mechanic:'+id};
}

for(const id of ['generation-reduction','wall-energy','type-index','type-mult','combo-mult','energy','base','layers']){
 OGFormulaModules.registerDefinition({key:'X|mechanic:'+id,factory:api=>mechanicDefinition(id,api)});
}
for(const r of OGFalseVacuumData.research){
 const id=r.id,key='X|research:'+id;
 OGFormulaModules.registerDefinition({key,factory:api=>{
  const n=k=>api.tex(t(k)),title=t('FV_R_'+id),value=researchValues[id];
  return {...api.item({era:'X',group:'research:'+id,title,category:'FV_RESEARCH',get:()=>{
   const lines=value!=null?[n('FV_R_'+id)+'='+value]:[];
   return [api.equationBlock({title,description:t('FV_R_EFFECT_'+id),lines:[...lines,n('SN_TERM_COST')+'_{'+n('FV_ENERGY')+'}='+r.energy+'\\quad '+n('SN_TERM_COST')+'_{'+n('FV_HEAT')+'}='+r.heat]})];
  }}),locate:['vacuum-research',id]};
 }});
}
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
define('relic:general',api=>{
 const title=t('LATE_RELICS'),base=OGGenesisFormulas.generalDetail();
 const token=T(api,'LATE_EXPLORE_5');
 return api.definition('combined|relic:general',title,()=>[api.equationBlock({title,description:base.description,showDescription:false,lines:base.lines.map(line=>{
  const eq=line.indexOf('=');
  return eq>=0&&line.slice(eq+1).includes(token)?api.semantic(ref=>line.slice(0,eq+1)+line.slice(eq+1).replaceAll(token,()=>ref(token,api.ref('V|origin-tree:EXPLORE:5')))):line;
 })})]);
});
})();

;
/* III: cap growth, record and challenge formulas. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const equation=(api,group,label,builders,extra={})=>api.definition('combined|'+group,t(label),()=>[api.equationBlock({title:t(label),lines:builders.map(x=>typeof x==='string'?x:api.semantic(x)),...extra})]);
const novaFlow=api=>n(api,'SN_TIME_FLOW')+'_{'+n(api,'SN_MANUAL_NOVA')+'}';
define('cap:flow',api=>equation(api,'cap:flow','SN_PROGRESS_TIME_FLOW',[ref=>novaFlow(api)+'=\\frac{'+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'}{'+ref(n(api,'BH_F_ACTIVE_FLOW'),api.ref('combined|phase:flow'))+'}']));
define('cap:rate',api=>equation(api,'cap:rate','MAIN_CAP_GROWTH',[ref=>n(api,'MAIN_CAP_GROWTH')+'=1.02\\times'+ref(novaFlow(api),api.ref('combined|cap:flow'))]));
define('cap:raw',api=>equation(api,'cap:raw','SN_RAW_CAP_TERM',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_NEW')+'}=\\min(322,'+n(api,'CF_NEXT_GATE')+'+16,'+n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_OLD')+'}+\\frac{'+ref(n(api,'MAIN_CAP_GROWTH'),api.ref('combined|cap:rate'))+'}{60}\\times '+ref(n(api,'MAIN_GAME_STEP'),api.ref('game-step'))+')']));
define('cap:reserve',api=>equation(api,'cap:reserve','MAIN_CAP_RESERVE',[ref=>n(api,'MAIN_CAP_RESERVE')+'=\\max(0,'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-'+ref(n(api,'MAIN_CAP_VALUE'),api.ref('combined|cap:value'))+')']));
define('cap:value',api=>equation(api,'cap:value','MAIN_CAP_VALUE',[ref=>n(api,'MAIN_CAP_VALUE')+'=\\max(\\begin{cases}50,&'+n(api,'GAME_NORMAL_UNIVERSE')+'\\\\0,&'+n(api,'SIM_PRIMORDIAL_UNIVERSE')+'\\end{cases},\\min(306,'+n(api,'CF_NEXT_GATE')+','+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'))']));
define('cap:inherit',api=>equation(api,'cap:inherit','MAIN_CAP_INHERITANCE',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'MAIN_NEXT_GENESIS')+'}=40+\\frac{'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-40}{2}']));
define('nova-record',api=>{
 const m=k=>n(api,k),record=m('MAIN_NOVA_RECORD_EXP'),inherit=ref=>ref(m('LATE_INHERIT_8'),api.ref('V|origin-tree:INHERIT:8'));
 return equation(api,'nova-record','MAIN_NOVA_RECORD_EXP',[
  ref=>record+'_{'+m('SN_RECORD_NEW')+'}=\\max('+record+'_{'+m('SN_RECORD_OLD')+'},\\min(\\log_{10}('+m('OR_FORMULA_TERMS_18')+'_{'+m('SN_MANUAL_NOVA')+'}'+'),'+ref(m('MAIN_CAP_VALUE'),api.ref('combined|cap:value')) +'))',
  ref=>record+'_{'+m('MAIN_INITIAL_RECORD')+'}=\\max(0,'+inherit(ref)+')'
 ]);
});
define('challenge:initial',api=>equation(api,'challenge:initial','MAIN_CHALLENGE_INITIAL_EXP',SupernovaModel.goals.map((v,i)=>ref=>n(api,'MAIN_CHALLENGE_INITIAL_EXP')+'_{'+ref(n(api,'SN_A'+i),api.ref('III|anomaly:'+i))+'}=10^{'+v+'}')));
define('challenge:goal',api=>equation(api,'challenge:goal','SN_CHALLENGE_TARGET_ENERGY',[ref=>OGNovaFormulas.challengeGoalLine(ref(n(api,'MAIN_CHALLENGE_INITIAL_EXP'),api.ref('combined|challenge:initial')))]));
define('cap',api=>api.definition('combined|cap',t('CF_CAP_GROWTH'),()=>['nova-record','cap:rate','cap:raw','cap:value','cap:reserve','cap:inherit','automation:nova','challenge:goal'].flatMap(id=>{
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
 const spec={
  collapse:()=>({lines:[api.semantic(ref=>line(resourceLink(ref,'dust','OR_COLLAPSE_ACTION','dust:gain')+'\\ge\\max(1,0.5\\times\\max('+amount('dust','MAIN_RESOURCE_NOVA_CUMULATIVE')+','+amount('dust')+'))\\quad\\lor\\quad'+age('OR_COLLAPSE_ACTION')+'\\ge300\\,\\mathrm{s}'))],description:t('MAIN_AUTO_COLLAPSE_NOTE')}),
  nova:()=>({lines:[
   api.semantic(ref=>n('SN_AUTO_CAP')+'_{'+n('SN_ELEMENT_UNLOCK_CONDITION')+'}:\\quad '+peak+'\\ge10^{40}'),
   api.semantic(ref=>sc(label,'SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+link(ref,'MAIN_NOVA_RECORD_EXP','nova-record')+'\\ge45'),
    api.semantic(ref=>n('MAIN_NOVA_RECOMMENDATION')+':\\quad '+peak+'\\ge10^{40}\\;\\land\\;\\left(\\log_{10}('+peak+')\\ge'+link(ref,'MAIN_CAP_VALUE','cap:value')+'\\;\\lor\\;'+age('SN_MANUAL_NOVA')+'\\ge300\\,\\mathrm{s}\\right)\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    n(label)+':\\quad '+n('MAIN_NOVA_RECOMMENDATION')+'\\;\\land\\;'+n('MAIN_NOVA_SWITCH_ENABLED')+'\\;\\land\\;\\neg'+n('MAIN_NOVA_AUTOMATION_PAUSED'),
    n('MAIN_NOVA_AUTOMATION_PAUSED')+':\\quad '+n('SN_WAIT_FIRST_SINGULARITY')+'\\;\\lor\\;'+n('SN_WAIT_HORIZON')+'\\;\\lor\\;'+n('SN_WAIT_SINGULARITY')+'\\;\\lor\\;'+n('SN_CLIMB_GENESIS')+'\\;\\lor\\;'+n('SN_WAIT_CHALLENGE')
  ],description:t('MAIN_AUTO_NOVA_NOTE')}),
  singularity:()=>({lines:[
    api.semantic(ref=>sc('BH_UI_SINGULARITY_RECOMMENDED','MAIN_BEFORE_FIRST_SINGULARITY')+':\\quad '+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\;\\land\\;'+n('MAIN_ALL_GATES_OPEN')+'\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    api.semantic(ref=>sc('BH_UI_SINGULARITY_RECOMMENDED','MAIN_AFTER_FIRST_SINGULARITY')+':\\quad '+singularityPeak+'\\ge'+ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'))+'\\;\\land\\;\\left('+resourceLink(ref,'dark','BH_UI_SINGULARITY','dark')+'\\ge0.3\\times'+amount('dark')+'\\;\\lor\\;'+age('BH_UI_SINGULARITY')+'\\ge2\\,\\mathrm{s}\\right)\\;\\land\\;\\neg'+n('SN_WAIT_CHALLENGE')),
    line(n('BH_UI_SINGULARITY_RECOMMENDED')+'\\;\\land\\;'+n('MAIN_SINGULARITY_SWITCH_ENABLED')+'\\;\\land\\;\\neg'+n('MAIN_SINGULARITY_PAUSED')+'\\;\\land\\;\\left('+n('MAIN_BEFORE_FIRST_SINGULARITY')+'\\;\\lor\\;'+age('BH_UI_SINGULARITY')+'\\ge1\\,\\mathrm{s}\\right)'),
    n('MAIN_SINGULARITY_PAUSED')+':\\quad \\left('+n('MAIN_RECOVERY_NOVA_PENDING')+'\\;\\land\\;'+n('MAIN_NOVA_SWITCH_ENABLED')+'\\right)\\;\\lor\\;'+n('SN_WAIT_CHALLENGE')
  ],description:t('MAIN_AUTO_SINGULARITY_NOTE')}),
  feed:()=>({lines:[
    api.semantic(ref=>n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge1\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1'),
    api.semantic(ref=>line(link(ref,'BH_F_SPIN','spin')+'<0.999\\quad('+n('SN_MANUAL_NOVA')+'_{'+n('SN_RECORD_NEW')+'})')),
    api.semantic(ref=>amount('cores','BH_UI_FEED')+'=\\left\\lfloor0.1\\times'+amount('cores')+'_{'+n('SN_MANUAL_NOVA')+','+n('SN_RECORD_NEW')+'}\\right\\rfloor')
  ],description:t('MAIN_AUTO_FEED_NOTE')}),
  burst:()=>({lines:[
    n('SIM_AUTO_BH_FAST_BURST')+':\\quad '+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1\\;\\land\\;'+n('BH_UI_RADIATION')+'\\ge1',
    n('SN_ELEMENT_UNLOCK_CONDITION')+':\\quad '+n('BH_F_PEAK')+'\\ge3\\;\\land\\;'+n('BH_UI_SINGULARITIES')+'_{'+n('MAIN_GENESIS_CURRENT')+'}\\ge1',
    line(n('BH_UI_RADIATION')+'\\ge30'),
    sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'
  ],description:t('MAIN_AUTO_BURST_NOTE')}),
  genesis:()=>({lines:[api.semantic(ref=>n('LATE_AUTO_GENESIS')+':\\quad '+energy+'\\ge'+n('STAR_ENERGY')+'_{'+link(ref,'LATE_REQUIREMENT','requirement')+'}')]}),
  freeze:()=>{
   const required=api.ref('combined|heat:required'),first=api.semantic(ref=>line(mt('FREEZE_BASE_HOURLY')+'=\\frac{3600\\max(0,'+mt('LATE_RUNG')+'-'+ref(mt('MAIN_FREEZE_REQUIRED'),required)+'+1)}{\\max(60,'+mt('LATE_CYCLE_TIME')+')}')),second=api.semantic(ref=>line(mt('FREEZE_BASE_HOURLY')+'\\ge50\\quad\\lor\\quad '+mt('LATE_RUNG')+'-'+ref(mt('MAIN_FREEZE_REQUIRED'),required)+'\\ge15'));
   return {lines:[first,second],description:t('MAIN_AUTO_FREEZE_NOTE')};
  },

 }[id]();
 return api.definition('combined|automation:'+id,title,()=>[api.equationBlock({title,sectionLabel:id==='freeze'?t('MAIN_AUTO_FREEZE_CANDIDATE'):title,...spec,lines:spec.lines,showDescription:false})]);
}

for(const id of ['collapse','nova','singularity','feed','burst','genesis','freeze']){
 OGFormulaModules.registerDefinition({key:'combined|automation:'+id,factory:api=>automation(id,api)});
}
})();

;
/* Convert catalogue records to explicit sources before rendering. */
(function(){
'use strict';
const mainOrbitScopes=Object.freeze({
 'III|anomaly:1':[0,1,2,3],
 'I|upgrade:6':[4,5,6,7],
 'II|star24':[6,7],
 'V|relic:7':[0,1,2,3],
 'V|relic:9':[4,5,6,7],
 'VI|object:1:1':[2],
 'VI|object:1:6':[2],
 'VI|object:1:7':[1],
 'VI|object:2:6':[7],
 'VI|object:1:5':[2],
 'VI|object:2:4':[7]
});
function orbitScope(item){
 const key=item.era+'|'+item.group;
 if(Object.hasOwn(mainOrbitScopes,key))return {ids:mainOrbitScopes[key],label:mainOrbitScopes[key].map(orbitName).join(' · ')};
 return null;
}
// Canonical sources choose an explicit effect ID/scope. For older catalogue
// records with no structured effect, use the original rule as display data.
function effectSource(api,item,scope){
 const orbit=orbitScope(item),raw=()=>OGCombinedFormulas.factorEffect(item)||'';
 const rule=()=>scope==='auto-click'&&item.group==='element:Cu'?'+'+t('CF_CURRENT_LEVEL'):orbit?raw().split(' · ')[0]:raw();
 if(item.term==='power')return api.source({...item,target:api.ref('combined|term:power'),rule});
 const effects=api.effects(item.era,item.group),selected=item.effectId?effects.find(x=>x.id===item.effectId):effects.find(x=>x.scope===scope)??(effects.length===1?effects[0]:null);
 let preview=selected?.rhs;
 if(!preview&&item.era==='III'&&item.group.startsWith('element:')){
  const symbol=item.group.slice(8),values=OGOrbitalFormulas.elementEffects(symbol);
  const value=values.length===1?values[0]:symbol==='Li'?values[scope==='overdrive-decay'?1:0]:null;
  if(value){
   const normalized=scope==='auto-click'&&symbol==='Cu'?api.elementLevel(symbol):api.elementTex(symbol,value.value.replaceAll(api.tex(t('SN_RECORD')),api.tex(t('MAIN_NOVA_RECORD_EXP'))));
   preview=/^[+−-]/.test(rule())?rule()[0]+normalized:normalized;
  }
  else if(['Fe','Au','U'].includes(symbol)){
   const record=OG_NOVA_ELEMENTS.find(e=>e.symbol===symbol);
   if(record?.formula)preview=api.elementTex(symbol,record.formula.replace(/L/g,api.elementLevel(symbol)));
  }
 }
 if(item.era==='II'&&item.group==='star16')preview='\\min(10,1+\\frac{'+api.tex(t('OR_FORMULA_TERMS_23'))+'_{'+api.tex(t('MAIN_MAJOR_RESET'))+'}}{60})';
 return api.source({...item,rule,orbitScope:orbit,previewTex:preview??item.previewTex,effectId:selected?.id??item.effectId});
}
globalThis.OGFormulaCatalogSource=Object.freeze({create:effectSource,orbitScope});
})();

;
/* Shared output / clock / orbital dependency definitions. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const term=(api,id)=>api.ref('combined|term:'+id);
const titleOf=id=>OGCombinedFormulas.termName(id);
const effectSource=OGFormulaCatalogSource.create;
for(const [key,target] of [['combined|clock|sheet:0','combined|clock:flow'],['combined|clock|sheet:1','VI|primordial:veteran']])OGFormulaModules.registerAlias({key,target});
define('clock:flow',api=>{
 const title=t('SN_TIME_FLOW'),items=OGCombinedFormulas.clockSources().map(x=>x.group==='1'?{...x,term:'power',group:'term:power',title:()=>t('BH_F_POWER'),rule:()=> '×'+t('BH_F_POWER')+' · '+t('GAME_ACTIVE_PHASE'),category:''}:x);
 return api.aggregate({key:'combined|clock:flow',title,items:items.map(x=>effectSource(api,x,'time-flow'))});
});
define('clock',api=>{
 const title=t('CF_CLOCK');
 return api.definition('combined|clock',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'BH_F_EFFECTIVE_TIME')+'='+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'\\times'+ref(n(api,'OR_FORMULA_TERMS_26'),api.ref('VI|primordial:veteran')))
 ]})]);
});
define('dust:passive',api=>{
 const title=t('LATE_RELIC_EFFECT_passiveDust'),list=OGCombinedFormulas.outputSources('dust',t('CF_DUST_GAIN')).sourceLists.find(x=>x.role==='PASSIVE');
 return api.aggregate({key:'combined|dust:passive',title,operation:'add',base:'0',items:list.sections.flatMap(x=>x.items).map(x=>effectSource(api,x,'passiveDust'))});
});
define('dust:multiplier',api=>{
 const title=t('CF_DUST_GAIN'),list=OGCombinedFormulas.outputSources('dust',title).sourceLists.find(x=>x.role==='REWARD');
 return api.aggregate({key:'combined|dust:multiplier',title:list.title,items:list.sections.flatMap(x=>x.items).map(x=>effectSource(api,x,'dust'))});
});
OGFormulaModules.registerAlias({key:'combined|dust:gain|sheet:0',target:'combined|dust:multiplier'});
define('dust:gain',api=>{
 const title=t('CF_DUST_GAIN');
 return api.definition('combined|dust:gain',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),h:OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key))),cap:ref(n(api,'MAIN_CAP_VALUE'),api.ref('combined|cap:value')),multiplier:ref(api.tex(api.ref('combined|dust:multiplier').title),api.ref('combined|dust:multiplier')),exponent:'0.12',threshold:12,coefficient:'\\frac{1}{6}'}))
 ]})]);
});
define('dust',api=>{
 const title=t('CF_DUST_GAIN');
 return api.definition('combined|dust',title,()=>[api.equationBlock({title:t('STAR_DUST'),lines:[
  api.semantic(ref=>OGFormulaNotation.resourceAmount('dust','MAIN_RESOURCE_PASSIVE')+'='+ref(OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),api.ref('combined|dust:gain'))+'\\times '+ref(n(api,'LATE_RELIC_EFFECT_passiveDust'),api.ref('combined|dust:passive')))
 ]}),...api.ref('combined|dust:gain').get().map(b=>({...b,definitionContext:api.ref('combined|dust:gain')}))]);
});
// Exponent effects are scoped sources, not an additional multiplier or variable.
// Dim Universe removal experiment: energy powers act on the multiplier,
// not physical revolution. Twilight uses the same scope provisionally.
const powerEffects=(api,{energy=false,reward=false,scope=false,orbit=true}={})=>{
 const specs=[
  ...(orbit?[['III','anomaly:4',()=>t('SN_A4'),'OF_INDEX_ANOMALIES','GAME_ACTIVE','0.75',false]]:[]),
  ...(reward?[['III','anomaly:4',()=>t('SN_A4'),'OF_INDEX_ANOMALIES','GAME_COMPLETED','1.05',false]]:[]),
  ...(energy?[['IV','item:trial:3',()=>t('BH_TRIAL_3'),'OF_INDEX_BH_TRIALS','GAME_ACTIVE','0.9',true],
   ['VI','distortion:1',()=>debuffName(1),'LATE_DISTORTION',null,api.effects('VI','distortion:1')[0].rhs,true]]:[])
 ];
 return specs.map(([era,group,title,category,condition,value,spark])=>api.source({
  era,group,title,category,condition,rule:'^'+value,previewTex:'\\text{\\textasciicircum}'+value,target:api.ref(era+'|'+group),
  ...(scope&&spark?{orbitScope:{ids:[0],label:orbitName(0)}}:{})
 }));
};
const orbitScope=api=>'_{'+n(api,'OR_ORBIT_SHORT')+'}';
const revolutionLine=(api,ref)=>{
 const tx=api.tex,m=k=>n(api,k),scope=orbitScope(api);
 return m('OR_REVOLUTION')+scope+'=\\frac{1}{'+ref(m('OR_FORMULA_TERMS_29'),api.ref('orbit-periods'))+scope+'}\\times '+ref(tx(titleOf('revolution')),term(api,'revolution'))+'\\times '+ref(tx(titleOf('specificSpeed')),term(api,'specificSpeed'))+scope+'\\times '+ref(m('SN_TIME_FLOW'),api.ref('combined|clock:flow'));
};
define('term:frequency',api=>{
 const title=titleOf('frequency');
 return api.definition('combined|term:frequency',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>revolutionLine(api,ref))]})]);
});
OGFormulaModules.registerAlias({key:'combined|term:output-frequency',target:'combined|term:frequency'});
const multiplierLine=(api,ref,energy)=>{
 const tx=api.tex,scope=energy?'_{'+tx(orbitName(0))+'}':orbitScope(api);
 const ids=energy?['orbit-multiplier','production']:['tier','all','specific'];
 const product=ids.map(id=>ref(tx(titleOf(id)),term(api,id==='conj'?'conjEnergy':id))+(['tier','specific','orbit-multiplier'].includes(id)?scope:'')).join('\\times ');
 return tx(titleOf(energy?'energy-multiplier':'orbit-multiplier'))+(energy?'':scope)+(energy?'='+product:'=('+product+')^{1\\times\\cdots}');
};
define('term:energy-multiplier',api=>{
 const title=titleOf('energy-multiplier');
 return api.definition('combined|term:energy-multiplier',title,()=>[api.equationBlock({title,lines:[api.semantic(ref=>multiplierLine(api,ref,true))]})]);
});
define('term:orbit-multiplier',api=>{
 const title=titleOf('orbit-multiplier');
 return api.definition('combined|term:orbit-multiplier',title,()=>[api.equationBlock({title,
  lines:[api.semantic(ref=>multiplierLine(api,ref,false))],
  sheets:[api.sourceSheet({items:powerEffects(api)})]
 })]);
});
define('term:total',api=>{
 const title=t('OR_TOTAL_MULTIPLIER'),tx=api.tex;
 return api.definition('combined|term:total',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>tx(title)+'_{'+tx(orbitName(0))+'}='+ref(tx(titleOf('energy-multiplier')),term(api,'energy-multiplier'))+'^{1\\times\\cdots}')
 ],sheets:[api.sourceSheet({items:powerEffects(api,{energy:true,reward:true,orbit:false})})]})]);
});
define('energy:rate',api=>{
 const title=t('OR_ENERGY_S'),tx=api.tex;
 return api.definition('combined|energy:rate',title,()=>[api.equationBlock({title:t('OR_ENERGY_S'),mainSingleLine:true,lines:[
  api.semantic(ref=>OGCombinedFormulas.energyLine({spark:ref(tx(orbitName(0)),api.ref('orbit-chain|0|count')),total:ref(tx(titleOf('total')),term(api,'total'))+'_{'+tx(orbitName(0))+'}',frequency:ref(n(api,'OR_REVOLUTION'),term(api,'frequency'))+'_{'+tx(orbitName(0))+'}',pulse:ref(tx(titleOf('pulse')),api.ref('combined|pulse:combined'))}))
 ]})]);
});
define('energy',api=>api.definition('combined|energy',t('MAIN_ENERGY_FORMULA_TITLE'),()=>['energy:rate'].flatMap(id=>{
 const target=api.ref('combined|'+id);return target.get().map(b=>({...b,definitionContext:target}));
})));
})();

;
/* Canonical resource rewards, mass growth and distortion factors. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const rewardItems=(kind,label)=>OGCombinedFormulas.outputSources(kind,t(label)).sourceLists.find(x=>x.role==='REWARD').sections.flatMap(s=>s.items);
const maxEnergy=api=>n(api,'MAIN_MAX_ENERGY')+'_{'+n(api,'MAIN_BEFORE_RESET')+'}';
const atom=(api,ref,label,key)=>ref(n(api,label),api.ref('combined|'+key));
for(const [key,target] of [
 ['combined|reward:energy-log','combined|reward:effective-energy'],['combined|cores|sheet:0','combined|cores:multiplier'],['combined|cores|line:1','combined|cores'],['combined|cores:excess','combined|cores'],['combined|reward:ceiling-mult','combined|cores'],
 ['combined|dark|sheet:0','combined|dark:multiplier'],['combined|origin|sheet:0','combined|origin:multiplier'],
 ['combined|mass|sheet:0','combined|mass:growth-factor']
])R.registerAlias({key,target});
define('mass:growth-factor',api=>api.aggregate({key:'combined|mass:growth-factor',title:t('BH_F_MBONUS'),items:OGCombinedFormulas.massSources().map(x=>source(api,x,'mass-growth'))}));
define('mass',api=>{
 const title=t('BH_UI_MASS'),m=n(api,'BH_UI_MASS'),lhs='\\frac{d'+m+'}{dt}';
 return api.definition('combined|mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>lhs+'=0.00021\\times '+m+'\\times '+atom(api,ref,'SN_TIME_FLOW','clock:flow')+'\\times '+atom(api,ref,'BH_F_MBONUS','mass:growth-factor')+'\\quad('+n(api,'GAME_ACTIVE_PHASE')+'\\land '+n(api,'MAIN_AFTER_FIRST_SINGULARITY')+')')
 ],showDescription:false})]);
});
define('cores:multiplier',api=>api.aggregate({key:'combined|cores:multiplier',title:t('SN_TERM_MULT'),items:rewardItems('cores','CF_CORE_GAIN').map(x=>source(api,x,'nova-cores'))}));
const doubleMax=(api,ref)=>ref('\\mathrm{Double.MaxValue}',api.ref('combined|double:max'));
define('double:max',api=>api.definition('combined|double:max','Double.MaxValue',()=>[api.equationBlock({title:'Double.MaxValue',lines:['\\mathrm{Double.MaxValue}=1.7976931348623157\\times10^{308}']})]));
define('dark:inherit',api=>api.definition('combined|dark:inherit',t('MAIN_DARK_INHERITANCE'),()=>[api.equationBlock({title:t('MAIN_DARK_INHERITANCE'),lines:[
 n(api,'MAIN_DARK')+'_{'+n(api,'MAIN_NEXT_GENESIS')+'}=\\left\\lfloor0.25\\times'+n(api,'MAIN_DARK')+'\\right\\rfloor'
]})]));
// Shared mathematical variable; the caller adds the reset scope.
define('reward:effective-energy',api=>{
 const title=t('CF_REWARD_ENERGY_LOG');
 return api.definition('combined|reward:effective-energy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_REWARD_ENERGY_LOG')+'_{'+n(api,'MAIN_BEFORE_RESET')+'}=\\min('+maxEnergy(api)+','+doubleMax(api,ref)+')')
 ]})]);
});
define('cores',api=>{
 const title=t('MAIN_CORES');
 return api.definition('combined|cores',title,()=>[api.equationBlock({title:t('CF_CORE_GAIN'),lines:[
  api.semantic(ref=>OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('cores','SN_MANUAL_NOVA'),h:OGFormulaNotation.effectiveRewardEnergy((value,key)=>ref(value,api.ref(key))),cap:atom(api,ref,'MAIN_CAP_VALUE','cap:value'),multiplier:atom(api,ref,'SN_TERM_MULT','cores:multiplier'),exponent:'0.15',threshold:40,coefficient:'\\frac{1}{10}'}))
 ]})]);
});
define('dark:multiplier',api=>api.aggregate({key:'combined|dark:multiplier',title:t('MAIN_DARK_MULT'),items:rewardItems('dark','CF_DARK_GAIN').map(x=>source(api,x,'dark-matter'))}));
define('dark',api=>{
 const title=t('MAIN_DARK');
 return api.definition('combined|dark',title,()=>[api.equationBlock({title:t('CF_DARK_GAIN'),lines:[
  api.semantic(ref=>{
   const lhs=OGFormulaNotation.resourceAmount('dark','BH_UI_SINGULARITY'),mult=atom(api,ref,'MAIN_DARK_MULT','dark:multiplier'),peak=maxEnergy(api),gate=doubleMax(api,ref);
   return lhs+'=\\left\\lfloor3\\times\\left(\\frac{\\log_{10}('+peak+')}{\\log_{10}('+gate+')}\\right)^3\\times '+mult+'\\right\\rfloor';
  })
 ],description:t('MAIN_DARK_SCOPE_NOTE'),showDescription:true})]);
});
const distortionTex=(api,k)=>'1+'+k+'\\times '+n(api,'MAIN_DISTORTION_REWARD_MULT')+'\\times '+n(api,'CF_DIST_LEVEL_SUM');
define('origin:multiplier',api=>api.aggregate({key:'combined|origin:multiplier',title:t('BH_UI_ORIGIN_GAIN'),items:rewardItems('origin','GAME_ORIGIN_GAIN').map(item=>item.era==='VI'&&item.group==='shards'?api.source({...item,title:()=>t('MAIN_ORIGIN_DISTORTION_BONUS'),target:api.ref('combined|dist:origin'),previewTex:distortionTex(api,'0.3'),rule:'×1'}):source(api,item,'origin'))}));
define('origin',api=>{
 const title=t('LATE_ORIGIN');
 return api.definition('combined|origin',title,()=>[api.equationBlock({title:t('GAME_ORIGIN_GAIN'),description:t('CF_ORIGIN_NOTE'),showDescription:false,lines:[
  api.semantic(ref=>OGFormulaNotation.resourceAmount('origin','LATE_GENESIS')+'=\\lfloor(1+0.4\\cdot'+n(api,'LATE_RUNG')+')\\cdot'+atom(api,ref,'BH_UI_ORIGIN_GAIN','origin:multiplier')+'\\rfloor')
 ]})]);
});
define('dist:reward',api=>api.aggregate({key:'combined|dist:reward',title:t('MAIN_DISTORTION_REWARD_MULT'),items:OGCombinedFormulas.outputSources('shards',t('CF_SHARDS_GAIN')).sourceLists[0].sections.flatMap(s=>s.items).map(x=>source(api,x,'distortion-reward'))}));
define('dist:sum',api=>{
 const title=t('CF_DIST_LEVEL_SUM');
 return api.definition('combined|dist:sum',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'CF_DIST_LEVEL_SUM')+'='+Array.from({length:8},(_,i)=>ref(api.tex(debuffName(i)),api.ref('VI|distortion:'+i))+'_{'+n(api,'CF_CURRENT_LEVEL')+'}').join('+'))
 ]})]);
});
for(const scope of ['origin','shards']){
 const label=scope==='origin'?'MAIN_ORIGIN_DISTORTION_BONUS':'MAIN_SHARD_DISTORTION_BONUS',group='dist:'+scope;
 define(group,api=>{
  const title=t(label);
  return api.definition('combined|'+group,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>n(api,label)+'=1+'+(scope==='origin'?'0.3':'0.1')+'\\times '+atom(api,ref,'MAIN_DISTORTION_REWARD_MULT','dist:reward')+'\\times '+atom(api,ref,'CF_DIST_LEVEL_SUM','dist:sum'))
  ]})]);
 });
}
define('dist:slots',api=>{
 const title=t('MAIN_DISTORTION_SLOTS');
 return api.definition('combined|dist:slots',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_DISTORTION_SLOTS')+'=2+'+ref(n(api,'LATE_MULTI_0'),api.ref('VI|tree:0'))+'+'+ref(n(api,'LATE_MULTI_4'),api.ref('VI|tree:4')))
 ]})]);
});
define('shards',api=>{
 const title=t('MAIN_SHARDS'),bank=n(api,'MAIN_SHARDS')+'_{'+n(api,'MAIN_SHARD_CUMULATIVE')+'}',gain=n(api,'CF_SHARDS_GAIN'),time=api.tex(t('OR_FORMULA_TERMS_23')+' ('+t('HIGH_RUNG_HOUR')+')')+'_{'+n(api,'LATE_RUNG')+'}';
 const first=n(api,'MAIN_SHARD_FIRST_REACH'),genesis=n(api,'LATE_GENESIS'),freeze=n(api,'LATE_FREEZE'),rung=n(api,'LATE_RUNG')+'_{'+n(api,'MAIN_SHARD_AFTER')+'}';
 return api.definition('combined|shards',title,()=>[api.equationBlock({title:t('CF_SHARDS_GAIN'),lines:[
  gain+'=\\left\\lfloor'+bank+'\\right\\rfloor',
  api.semantic(ref=>time+'\\leftarrow '+api.tex(t('OR_FORMULA_TERMS_23')+' ('+t('HIGH_RUNG_HOUR')+')')+'\\quad\\bigl['+first+'\\;'+maxEnergy(api,'LATE_GENESIS')+'\\ge '+n(api,'LATE_REQUIREMENT')+'\\bigr]'),
  api.semantic(ref=>bank+'\\leftarrow '+bank+'+15\\times '+time+'\\times '+atom(api,ref,'MAIN_SHARD_DISTORTION_BONUS','dist:shards')+'\\quad\\bigl['+genesis+'\\lor '+freeze+'\\bigr]'),
  bank+'\\leftarrow '+bank+'-'+gain+'\\quad\\bigl[('+genesis+'\\land '+rung+'\\ge50)\\lor '+freeze+'\\bigr]'
 ]})]);
});
for(let i=0;i<8;i++){
 const group='distortion:'+i,key='VI|'+group;
 R.registerDefinition({key,factory:api=>{
  const title=debuffName(i),name=api.tex(title),effects=api.effects('VI',group);
  const value=n(api,['SN_ORBIT_COST_GROWTH','SN_ENERGY_PRODUCTION_MULTIPLIER','SN_TIME_FLOW','LATE_FORMULA_MASS_INHERIT','massEffectLabel','BH_F_POWER','BH_F_MBONUS','LATE_REQUIREMENT'][i]);
  const next=[0,1,4].includes(i)?value+'^{'+name+'}':i===5?value+'+'+name:value+'\\times '+name;
  return api.item({era:'VI',group,title,category:'LATE_DISTORTION',get:()=>[api.equationBlock({title,lines:[name+'='+effects[0].rhs,i===1?api.semantic(ref=>{const v=ref(n(api,'OR_TOTAL_MULTIPLIER'),api.ref('combined|term:total'))+'_{'+api.tex(orbitName(0))+'}';return v+'\\mapsto '+v+'^{'+name+'}'}):value+'\\mapsto '+next],effectIds:effects.map(e=>e.id)})]});
 }});
}
R.registerAlias({key:'VI|shards',target:'combined|shards'});
})();

;
/* I/II production multipliers. The effect catalogue supplies sources only. */
(function(){
'use strict';
const R=OGFormulaModules,define=(group,factory)=>R.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key)),source=OGFormulaCatalogSource.create;
const term=(api,id)=>api.ref('combined|term:'+id),label=id=>id==='overdrive'?t('OR_FORMULA_OVERDRIVE'):OGCombinedFormulas.termName(id);
const items=id=>OGCombinedFormulas.energyTerms().find(x=>x.id===id).factorSections.flatMap(s=>s.items);
const tr=(api,ref,id)=>ref(api.tex(id==='production'?t('MAIN_ENERGY_OUTPUT'):label(id)),term(api,id));
const identity=x=>x;
for(const [key,target] of [
 ['combined|term:well|sheet:0','combined|well:per-level'],
 ['combined|term:mass|sheet:0','combined|mass:effect-exponent'],
 ['combined|term:chain','combined|orbit-mechanism']
])R.registerAlias({key,target});
for(const [id,key,scope,base,operation] of [
 ['all',null,'all-orbits','1','multiply'],['specific',null,'specific-output','1','multiply'],
 ['specificSpeed',null,'specific-speed','1','multiply'],
 ['conjCharge',null,'syzygyCharge','45\\,\\mathrm{s}','multiply'],
 ['conjDuration',null,'syzygyDuration','8\\,\\mathrm{s}','add'],
 ['overdriveLimit','MAIN_OVERDRIVE_LIMIT','overdrive-limit','0.1','add'],
 ['overdriveDecay',null,'overdrive-decay','0.05','multiply'],
 ['auto',null,'auto-click','0','add'],['click',null,'click','1','multiply']
]){
 define('term:'+id,api=>api.aggregate({key:'combined|term:'+id,title:key?t(key):label(id),base,operation,items:items(id).map(x=>source(api,x,scope))}));
}
// Dark research energy is a separate factor: the trial disables this
// factor rather than the complete energy output or mass effect.
const energyResearch=x=>x.era==='IV'&&x.group.startsWith('research:');
// Energy-only mechanisms are source rows of energy output, not siblings
// of the total multiplier. Each mechanism keeps its own canonical definition.
define('term:production',api=>{
 const title=t('MAIN_ENERGY_OUTPUT'),target=api.ref('combined|term:research-energy');
 const rows=items('production').filter(x=>!energyResearch(x)).map(x=>source(api,x,'energy'));
 const mechanism=(era,id,previewTex,category='')=>api.source({era,group:'term:'+id,title:()=>label(id),category,rule:'',target:term(api,id),previewTex});
 return api.aggregate({key:'combined|term:production',title,items:[...rows,
  mechanism('I','conjEnergy','(3+\\cdots)\\times\\cdots'),
  mechanism('II','dust',resourceBoostRhs(api,identity,'dust'),'OR_COLLAPSE_ACTION'),
  mechanism('III','core',resourceBoostRhs(api,identity,'core'),'SN_MANUAL_NOVA'),
  mechanism('IV','mass',massEffectRhs(api,identity)),
  api.source({era:'IV',group:'term:research-energy',title:()=>t('ES_RESEARCH'),category:'',rule:'',target,previewTex:n(api,'ES_RESEARCH')+'_{'+n(api,'MAIN_ENERGY_OUTPUT')+'}'})
 ]});
});
define('term:research-energy',api=>{
 const title=t('ES_RESEARCH')+' · '+t('MAIN_ENERGY_OUTPUT'),lhs=n(api,'ES_RESEARCH')+'_{'+n(api,'MAIN_ENERGY_OUTPUT')+'}';
 const rows=items('production').filter(energyResearch);
 return api.definition('combined|term:research-energy',title,()=>[api.equationBlock({title,
  lines:[api.semantic(ref=>lhs+'=(1\\times\\cdots)^{'+ref(n(api,'BH_TRIAL_2'),api.ref('IV|item:trial:2'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}}')],
  sheets:[api.sourceSheet({items:rows.map(x=>source(api,x,'energy'))})]
 })]);
});
define('tier:base',api=>{
 const title=t('OR_FORMULA_TERMS_8'),rows=items('tier');
 return api.definition('combined|tier:base',title,()=>[api.equationBlock({title,sheets:[api.sourceSheet({
  title,formulaTex:n(api,'OR_FORMULA_TERMS_8')+'=1+(1+\\cdots)\\times '+n(api,'SN_A6')+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}',
  items:rows.filter(x=>x.condition!=='GAME_ACTIVE').map(x=>source(api,x,'tier'))
 })],directRules:rows.filter(x=>x.condition==='GAME_ACTIVE').map(x=>source(api,x,'tier')),links:[{name:t('SN_A6'),target:api.ref('III|anomaly:6')}]})]);
});
define('term:tier',api=>{
 const title=label('tier'),scope='_{'+n(api,'OR_ORBIT_SHORT')+'}';
 return api.definition('combined|term:tier',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+scope+'='+ref(n(api,'OR_FORMULA_TERMS_8'),api.ref('combined|tier:base'))+'^{'+ref('\\lfloor\\frac{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+scope+'}{10}\\rfloor',api.ref('combined|tier:level'))+'}')
 ]})]);
});
function resourceBoostRhs(api,ref,id){
 const dust=id==='dust',key=dust?'STAR_DUST':'MAIN_CORES';
 const exponent=dust?ref(n(api,'SN_STARDUST_EXPONENT'),api.ref('combined|dust:exponent')):'0.3';
 return '(1+'+n(api,key)+')^{'+exponent+'}';
}
for(const id of ['dust','core']){
 define('term:'+id,api=>{
  const title=label(id);
  return {...api.definition('combined|term:'+id,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>api.tex(title)+'='+resourceBoostRhs(api,ref,id))
  ]})]),locate:['card',id==='dust'?'orbCollapseDustBoost':'snBoost']};
 });
}
define('well:per-level',api=>api.aggregate({key:'combined|well:per-level',title:t('MAIN_WELL_PER_LEVEL'),base:'0.06',operation:'add',items:items('well').filter(x=>x.condition!=='GAME_ACTIVE').map(x=>source(api,x,'well'))}));
define('well-price-growth',api=>{
 const title=t('OR_FORMULA_TERMS_12');
 return api.definition('combined|well-price-growth',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'OR_FORMULA_TERMS_12')+'=10\\times'+ref(api.tex(starName(27)),api.ref('II|star27')))
 ]})]);
});
function wellRhs(api,ref){return '1+'+ref(n(api,'SN_A0'),api.ref('III|anomaly:0'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}\\times'+ref(n(api,'MAIN_WELL_PER_LEVEL'),api.ref('combined|well:per-level'))+'\\times'+n(api,'OR_FORMULA_TERMS_22');}
define('term:well',api=>{
 const title=label('well'),name=n(api,'OR_GRAVITY')+'_{'+n(api,'LATE_RELIC_EFFECT_orbitSpeed')+'}';
 return {...api.definition('combined|term:well',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>name+'='+wellRhs(api,ref)),
  api.semantic(ref=>n(api,'MAIN_WELL_PRICE')+'=1000\\times'+ref(n(api,'OR_FORMULA_TERMS_12'),api.ref('combined|well-price-growth'))+'^{'+n(api,'OR_FORMULA_TERMS_22')+'}')
 ]})]),referenceTex:name};
});
// Display the game attributes, not the runtime activation switch.
const conjunctionSpeedRhs=(api,ref)=>'1.25+'+ref(api.tex(starName(5)),api.ref('II|star5'));
define('term:conjEnergy',api=>{
 const title=label('conj'),rows=items('conj'),factors=rows.filter(x=>x.group!=='star1');
 return api.definition('combined|term:conjEnergy',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=(3+'+ref(api.tex(starName(1)),api.ref('II|star1'))+')\\times(\\cdots)')
 ],sheets:[api.sourceSheet({items:factors.map(x=>{
  const item=source(api,x,'syzygy');
  return x.era==='A'?{...item,target:api.ref('combined|'+x.group)}:item;
 })})]})]);
});
define('term:conjSpeed',api=>{
 const title=label('conjSpeed');
 return api.definition('combined|term:conjSpeed',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+conjunctionSpeedRhs(api,ref))
 ]})]);
});
define('term:conj',api=>{
 const title=t('OR_SYZYGY');
 return api.definition('combined|term:conj',title,()=>[api.references(title,[term(api,'conjEnergy'),term(api,'conjSpeed'),term(api,'conjCharge'),term(api,'conjDuration')])]);
});
// Two operations on the same overdrive state. The base multiplier is 1.
function overdriveOperations(api,ref){
 const over=n(api,'OR_FORMULA_OVERDRIVE'),cap=ref(n(api,'MAIN_OVERDRIVE_LIMIT'),term(api,'overdriveLimit')),
 charge=ref(n(api,'OF_TOUCH_CHARGE'),api.ref('combined|overdrive:charge-per-touch')),
 decay=ref(n(api,'OR_EFFECT_DECAY'),term(api,'overdriveDecay'));
 return [
 over+'\\leftarrow\\min(1+'+cap+','+over+'+'+charge+')\\quad('+n(api,'MAIN_CORE_TOUCH')+')',
 over+'\\leftarrow\\max(1,'+over+'-'+decay+'\\times 0.05)',
 over+'=1\\quad('+ref(n(api,'SN_A3'),api.ref('III|anomaly:3'))+'_{'+n(api,'SN_CHALLENGE_PARAMETER')+'}=0)'
 ];
}
define('term:overdrive',api=>{
 const title=t('OR_FORMULA_OVERDRIVE');
 return api.definition('combined|term:overdrive',title,()=>[api.equationBlock({title,lines:[0,1,2].map(i=>api.semantic(ref=>overdriveOperations(api,ref)[i]))})]);
});
define('term:revolution',api=>{
 const title=label('revolution'),mechanism=(id,target,previewTex)=>api.source({era:'I',group:'term:'+id,term:id,title:()=>label(id),category:'',rule:'',target,previewTex});
 return api.aggregate({key:'combined|term:revolution',title,items:[
  mechanism('well',term(api,'well'),wellRhs(api,identity)),
  mechanism('conjSpeed',term(api,'conjSpeed'),conjunctionSpeedRhs(api,identity)),
  mechanism('overdrive',term(api,'overdrive'),n(api,'OR_FORMULA_OVERDRIVE')),
  ...items('revolution').map(x=>source(api,x,'revolution'))
 ]});
});
// Keep the mechanism directory separate from the individual quantities.
const pulseRate=(api,key)=>n(api,key)+'_{'+n(api,'OR_ENERGY_S')+'}';
define('pulse:base',api=>{
 const title=t('MAIN_CORE_PULSE')+'（'+t('OR_ENERGY_S')+'）';
 return api.definition('combined|pulse:base',title,()=>[api.equationBlock({title,lines:[pulseRate(api,'MAIN_CORE_PULSE')+'=1']})]);
});
define('pulse:auto',api=>{
 const title=t('MAIN_AUTO_CLICK_OUTPUT')+'（'+t('OR_ENERGY_S')+'）';
 return api.definition('combined|pulse:auto',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>pulseRate(api,'MAIN_AUTO_CLICK_OUTPUT')+'='+tr(api,ref,'auto')+'\\times '+tr(api,ref,'touch')+'\\times '+tr(api,ref,'click'))
 ]})]);
});
define('pulse:combined',api=>{
 const title=t('OR_CORE_PULSE_AUTO_CLICK');
 return api.definition('combined|pulse:combined',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'OR_CORE_PULSE_AUTO_CLICK')+'=('+ref(pulseRate(api,'MAIN_CORE_PULSE'),api.ref('combined|pulse:base'))+'+'+ref(pulseRate(api,'MAIN_AUTO_CLICK_OUTPUT'),api.ref('combined|pulse:auto'))+')\\times '+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow')))
 ]})]);
});
define('pulse:manual',api=>{
 const title=t('MAIN_MANUAL_CLICK');
 return api.definition('combined|pulse:manual',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_MANUAL_CLICK')+'='+tr(api,ref,'touch')+'\\times '+tr(api,ref,'click')+'\\quad('+n(api,'MAIN_MANUAL_CLICK_LIMIT')+')')
 ]})]);
});
define('term:pulse',api=>{
 const title=t('OR_OVERDRIVE');
 return api.definition('combined|term:pulse',title,()=>[api.references(title,[
  api.ref('combined|pulse:combined'),api.ref('combined|pulse:manual'),{...term(api,'overdrive'),title:t('OR_FORMULA_OVERDRIVE')}
 ])]);
});
define('term:touch',api=>{
 const title=label('touch');
 return api.definition('combined|term:touch',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=\\max(1,0.005\\times '+ref(api.tex(orbitName(0)),api.ref('orbit-chain|0|count'))+'\\times '+tr(api,ref,'total')+'_{'+api.tex(orbitName(0))+'}\\times '+ref(n(api,'OR_REVOLUTION'),term(api,'frequency'))+'_{'+api.tex(orbitName(0))+'} / '+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+')')
 ]})]);
});
define('mass:effect-exponent',api=>api.aggregate({key:'combined|mass:effect-exponent',title:t('CF_MASS_EFFECT_EXP'),items:items('mass').map(x=>source(api,x.group==='research:1:10'?{...x,rule:'×1.25'}:x,'mass-effect-exponent'))}));
function massEffectRhs(api,ref){return ref(n(api,'BH_UI_MASS'),api.ref('combined|mass'))+'^{'+ref(n(api,'CF_MASS_EFFECT_EXP'),api.ref('combined|mass:effect-exponent'))+'}';}
define('term:mass',api=>{
 const title=label('mass');
 return api.definition('combined|term:mass',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'='+massEffectRhs(api,ref))
 ]})]);
});
define('orbit:limit',api=>{
 const title=t('OR_FORMULA_TERMS_13'),n0=k=>n(api,k);
 return api.definition('combined|orbit:limit',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=\\min('+ref(n0('SN_A1'),api.ref('III|anomaly:1'))+'_{'+n0('SN_CHALLENGE_PARAMETER')+'},\\max(6,6+['+ref(api.tex(starName(0)),api.ref('II|star0'))+'],6+2\\times ['+ref(api.tex(starName(17)),api.ref('II|star17'))+']))')
 ]})]);
});
define('tier:level',api=>{
 const title=t('OF_TIER_LEVEL'),s=scope=> '_{'+n(api,scope)+'}';
 return api.definition('combined|tier:level',title,()=>[api.equationBlock({title,lines:[
  api.tex(title)+s('OR_ORBIT_SHORT')+'=\\left\\lfloor\\frac{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s('OR_ORBIT_SHORT')+'}{10}\\right\\rfloor'
 ]})]);
});
define('overdrive:charge-per-touch',api=>{
 const title=t('OF_TOUCH_CHARGE');
 return api.definition('combined|overdrive:charge-per-touch',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>api.tex(title)+'=0.02\\times '+ref(api.tex(starName(3)),api.ref('II|star3'))+'_{'+api.tex(title)+'}')
 ]})]);
});
define('dust:exponent',api=>{
 const title=t('SN_STARDUST_EXPONENT');
 return api.aggregate({key:'combined|dust:exponent',title,operation:'add',base:'0.5',items:items('dust').map(x=>source(api,x,'dust-exponent'))});
});
define('orbit:rates',api=>{
 const title=t('OR_FORMULA_TERMS_30');
 return api.definition('combined|orbit:rates',title,()=>[api.references(title,Array.from({length:7},(_,i)=>api.ref('orbit-chain|'+(i+1)+'|rate')))]);
});
})();

;
/* Orbit counts, production rates and purchase-price definitions.
 * The original public keys remain stable, including the game item locator. */
(function(){
'use strict';
const R=OGFormulaModules,define=(key,factory)=>R.registerDefinition({key,factory});
const n=(api,k)=>api.tex(t(k)),q=(api,i)=>api.tex(orbitName(i));
const term=(api,id)=>api.ref('combined|term:'+id),name=id=>OGCombinedFormulas.termName(id);
const chain=(api,i,kind='count')=>api.ref('orbit-chain|'+i+'|'+kind);
const rateName=i=>orbitName(i-1)+t('OR_S_2');
const scope=api=>'_{'+n(api,'OR_ORBIT_SHORT')+'}';
define('game-step',api=>{
 const title=t('MAIN_GAME_STEP');
 return api.definition('game-step',title,()=>[api.equationBlock({title,lines:[n(api,'MAIN_GAME_STEP')+'=0.05\\,\\mathrm{s}'],description:t('MAIN_GAME_STEP_NOTE'),showDescription:false})]);
});
for(const [key,dataKey] of [['MAIN_INITIAL_ORBIT_PRICE','base'],['MAIN_INITIAL_ORBIT_GROWTH','growth'],['OR_FORMULA_TERMS_29','period']]){
 const id=dataKey==='period'?'orbit-periods':'orbit-table|'+key;
 define(id,api=>{
  const title=t(key);
  return api.definition(id,title,()=>[api.equationBlock({title,lines:OG_ORBITAL_DATA[dataKey].map((v,i)=>n(api,key)+'_{'+q(api,i)+'}='+String(v)+(dataKey==='period'?'\\,\\mathrm{s}':''))})]);
 });
}
define('orbit-growth',api=>{
 const title=t('SN_ORBIT_COST_GROWTH'),s=scope(api);
 const source=(era,group,category,label,previewTex,condition)=>api.source({era,group,category,title:()=>t(label),rule:'×'+previewTex,previewTex,condition});
 return api.definition('orbit-growth',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'SN_ORBIT_COST_GROWTH')+s+'='+ref(n(api,'MAIN_INITIAL_ORBIT_GROWTH'),api.ref('orbit-table|MAIN_INITIAL_ORBIT_GROWTH'))+s+'^{(\\cdots)}')
 ],sheets:[api.sourceSheet({items:[
  source('III','element:Al','OF_INDEX_ELEMENTS','ELEMENT_AL_NAME','1-0.01\\times '+n(api,'CF_CURRENT_LEVEL')),
  source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','2','GAME_ACTIVE'),
  source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','0.95','GAME_COMPLETED'),
  api.source({era:'VI',group:'distortion:0',category:'LATE_DISTORTION',title:()=>debuffName(0),rule:'×1',previewTex:api.effects('VI','distortion:0')[0].rhs})
 ]})]})]);
});
define('orbit-price',api=>{
 const title=t('MAIN_ORBIT_UPGRADE_PRICE'),s=scope(api);
 return api.definition('orbit-price',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_ORBIT_UPGRADE_PRICE')+s+'='+ref(n(api,'MAIN_INITIAL_ORBIT_PRICE'),api.ref('orbit-table|MAIN_INITIAL_ORBIT_PRICE'))+s+'\\times '+ref(n(api,'SN_ORBIT_COST_GROWTH'),api.ref('orbit-growth'))+s+'^{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s+'}')
 ]})]);
});
for(let i=0;i<8;i++){
 const key='orbit-chain|'+i+'|count';
 define(key,api=>{
  const title=orbitName(i),quantity=q(api,i),s='_{'+quantity+'}',bought=n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s;
  const target=api.definition(key,title,()=>{
   const data=OG_ORBITAL_DATA,lines=[
    i<7?api.semantic(ref=>{
     const upperScope='_{'+q(api,i+1)+'}';
     return quantity+'='+bought+'+\\sum_{k=1}^{n'+upperScope+'}\\frac{('+ref(api.tex(rateName(i+1)),chain(api,i+1,'rate'))+')_k}{('+ref(api.tex(name('frequency')),term(api,'frequency'))+upperScope+')_k}';
    }):quantity+'='+bought,
    n(api,'OR_FORMULA_TERMS_29')+s+'='+data.period[i]+'\\,\\mathrm{s}',
    n(api,'MAIN_INITIAL_ORBIT_PRICE')+s+'='+data.base[i],
    n(api,'MAIN_INITIAL_ORBIT_GROWTH')+s+'='+data.growth[i]
   ];
   return [api.equationBlock({title,lines,orbit:i,description:t(i===7?'MAIN_ORBIT_TOP_NOTE':'MAIN_ORBIT_LEAF_NOTE'),showDescription:false}),api.references(title,[term(api,'frequency'),api.ref('orbit-price')])];
  });
  return {...target,era:'I',group:'orbit:'+i,category:'OF_INDEX_ORBITS',locate:['orbit',i]};
 });
 if(i===0)continue;
 const rateKey='orbit-chain|'+i+'|rate';
 define(rateKey,api=>{
  const title=rateName(i),quantity=q(api,i),s='_{'+quantity+'}',ids=['all','tier','specific','revolution','specificSpeed'];
  return api.definition(rateKey,title,()=>[api.equationBlock({title,lines:[
   api.semantic(ref=>api.tex(title)+'='+ref(quantity,chain(api,i))+'\\times '+ref(api.tex(name('orbit-multiplier')),term(api,'orbit-multiplier'))+s+'\\times '+ref(n(api,'OR_REVOLUTION'),term(api,'frequency'))+s)
  ],description:t('MAIN_ORBIT_RATE_NOTE'),showDescription:false})]);
 });
}
})();
