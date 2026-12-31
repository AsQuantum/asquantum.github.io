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
