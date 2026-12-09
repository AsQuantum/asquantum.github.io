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
// A shared variable reference with a reset-scope subscript, not a function.
function effectiveRewardEnergy(scope,ref=(value,key)=>value){
 return ref(mainTex(t('CF_REWARD_ENERGY_LOG')),'combined|reward:effective-energy')+(scope?'_{'+scope+'}':'');
}
function ceilingRewardLine({lhs,h,cap,multiplier,exponent,threshold,coefficient}){
 const log='\\log_{10}('+h+')';
 const excess='\\max(0,'+log+'-'+cap+')';
 const bonus=coefficient==='\\frac{1}{6}'?'1+\\frac{'+excess+'}{6}':'1+'+coefficient+excess;
 return lhs+'=\\lfloor'+multiplier+'\\cdot\\left(\\frac{\\min('+h+',10^{'+cap+'})}{10^{'+threshold+'}}\\right)^{'+exponent+'}\\cdot('+bonus+')\\rfloor';
}
// A bare resource denotes the current wallet; subscripts denote a distinct flow or accumulation.
function resourceAmount(kind,scope=null){
 const key={dust:'STAR_DUST',cores:'MAIN_CORES',dark:'MAIN_DARK',origin:'LATE_ORIGIN',heat:'LATE_HEAT',shards:'MAIN_SHARDS'}[kind];
 if(!key)throw Error('Unknown resource '+kind);
 return mainTex(t(key))+(scope?'_{'+mainTex(t(scope))+'}':'');
}
globalThis.OGFormulaNotation=Object.freeze({resourceAmount,effectiveRewardEnergy,ceilingRewardLine,terms,groups,localize,elementLevel:mainElementLevel,elementTex:mainElementTex,prepare});
})();
