/* V relic effects use the same expression source as the level slider. */
(function(){
'use strict';
const tx=k=>'\\text{'+t(k)+'}';
let selected=0;
const targets={energy:['total-rate'],click:['touch-energy'],overdrive:['overdrive-limit'],autoClick:['core-pulse','overdrive-auto-charge'],allOrbit:['all-output'],orbitSpeed:['orbit-speed'],innerSpeed:['orbit-speed'],outerSpeed:['outer-orbit-speed'],syzygyCharge:['conj-charge'],syzygyDuration:['conj-duration'],orbit:['orbit-rate','orbit-per-turn'],syzygy:['conj-energy','conj-speed'],dust:['reward'],passiveDust:['passive-dust','passive-fraction'],nova:['nova-reward','nova-reward-factor'],flow:['time-flow'],dark:['bh-dm-gain'],power:['bh-power'],active:['bh-active'],mass:['bh-mass-growth'],origin:['bh-origin-gain']};
function detail(i){const item=OGRelicEffects.data()[i],name=tx('LATE_RELIC_'+i);return {title:t('LATE_RELIC_'+i),description:t('LATE_RELIC_EFFECT_'+item[0]),lines:[name+'='+(item[1]==='reduction'?item[2]+'^{'+tx('LATE_RELIC_LEVEL')+'}':OGRelicEffects.formula(item,tx('LATE_RELIC_LEVEL')))],refs:['relic-'+i],named:true,related:OGOrbitalFormulas.related(targets[item[0]]||[])}}
const treeGroups=[['INHERIT',12],['ACCEL',12],['EXPLORE',10],['REPEAT',2],['END',2]];
const treeKey=(g,i)=>g==='REPEAT'?'LATE_REPEAT_'+(i?'B':'A'):'LATE_'+g+'_'+i;
const treeEffect=(g,i)=>g==='REPEAT'?'LATE_E_REPEAT_'+(i?'B':'A'):'LATE_E_'+g+'_'+i;
// Known node formulas; qualitative inheritance/automation rules remain descriptions.
const treeMath={
 INHERIT:{3:[['mass','q_{\\rm tree}=0.75']],4:[['mass','M\\geq 10^{90}'],['origin','O_{\\rm reward}\\geq0.9O_{\\rm peak}']],6:[['initialEnergy','10^{15}']],8:[['','10^{100}']],9:[['','L/2']]},
 ACCEL:{0:[['energy','10^{10}']],1:[['orbitSpeed','2']],2:[['mass','2']],3:[['allOrbit','10^3']],4:[['nova','10^3']],5:[['dark','3']],6:[['allOrbit','10^5']],7:[['mass','\\Delta q=0.05']],8:[['syzygy','10'],['syzygyDuration','+10\\,\\mathrm{s}']],9:[['allOrbit','10^8']],10:[['power','+3']],11:[['allOrbit','10^{12}']]},
 EXPLORE:{0:[['observation','1.25']],3:[['luck','+1']],4:[['observation','1.5']],5:[['','B_{\\rm set}=b_{\\rm set}^{1.5}']],7:[['rareObservation','1.5']],9:[['origin','2']]},
 REPEAT:{0:[['allOrbit',OGOriginRepeat.items[0].bonus+'^{L}']],1:[['origin',OGOriginRepeat.items[1].bonus+'^{L}']]},
 END:{0:[['','2']],1:[['origin','3']]}
};
function repeatEffects(i){
 const a=OGOriginRepeat.items[i],name=tx(treeKey('REPEAT',i)),level=name+'_{'+tx('CF_CURRENT_LEVEL')+'}';
 return [
  {scope:i===0?'all-orbits':'origin',lhs:name+'_{'+tx(i===0?'GAME_ALL_ORBIT':'LATE_ORIGIN')+'}',rhs:a.bonus+'^{'+level+'}'},
  {scope:'price',lhs:name+'_{'+tx('LATE_REPEAT_COST')+'}',rhs:a.base+'\\times '+a.growth+'^{'+level+'}'}
 ];
}
function treeDetail(g,i){
 const k=treeKey(g,i),e=treeEffect(g,i),spec=g==='EXPLORE'&&i===5?[['',tx('LATE_EXPLORE_5')+'=1.5']]:treeMath[g]?.[i]||[];
 const localize=f=>f.replace('q_{\\rm tree}',tx('LATE_FORMULA_MASS_INHERIT')).replace('\\Delta q',tx('LATE_FORMULA_MASS_INHERIT_EXTRA')).replace('M\\geq',tx('LATE_FORMULA_PREV_MASS')+'\\geq').replace('O_{\\rm reward}',tx('LATE_FORMULA_ORIGIN_REWARD')).replace('O_{\\rm peak}',tx('LATE_FORMULA_PEAK_ORIGIN')).replace('B_{\\rm set}',tx('LATE_RELIC_SET_BOOSTED')).replace('b_{\\rm set}',tx('LATE_FORMULA_SET_BASE')).replace(/\bL\b/g,tx(g==='INHERIT'?'LATE_FORMULA_ELEMENT_LEVEL':'LATE_FORMULA_EFFECT_LEVEL'));
 const lines=spec.map(([effect,f])=>{f=localize(f);return f.includes('=')||f.includes('\\geq')?f:(effect?tx('LATE_RELIC_EFFECT_'+effect)+'=':'')+f});
 if(g==='REPEAT')lines.splice(0,lines.length,...repeatEffects(i).map(e=>e.lhs+'='+e.rhs));
 if(!lines.length)lines.push('\\text{'+t(e).replaceAll('%','\\%')+'}');
 return {title:t(k),description:t(e),lines,refs:lines.map((_,j)=>j===0?'origin-tree-'+g.toLowerCase()+'-'+i:null),named:true,related:[...OGOrbitalFormulas.related([...new Set(spec.flatMap(([effect])=>targets[effect]||[]))]),...(g==='EXPLORE'&&i===5?[{ref:'relic-general',label:t('LATE_RELICS')}]:[])]};
}
const fmt=n=>n>=1e3?n.toExponential(6).replace(/\.?0+e/,'e').replace('e+','e'):Number(n.toPrecision(8)).toString();
// Shared pure set-effect RHS, used by both main definitions and pocket.
function setRhs(base){
 const e=Math.log10(base),v=base>=1000&&Number.isInteger(e)?'10^{'+e+'}':String(base);
 return '('+v+')^{'+tx('LATE_EXPLORE_5')+'}';
}
function setDetail(i){
 const rs=OGRelicEffects.sets()[i],lines=[],refs=[],related=[];
 rs.forEach(([effect,observed,base],j)=>{
  const pieces=(j+1)*2,head=tx('LATE_FORMULA_SET_COUNT')+'\\geq '+pieces+':\\quad '+tx('LATE_RELIC_EFFECT_'+effect);
  if(base!=null){lines.push(head+'='+setRhs(base));refs.push('relic-set-'+i+'-'+pieces)}
  else{lines.push(head+'\\quad\\text{'+observed.replaceAll('%','\\%')+'}');refs.push('relic-set-'+i+'-'+pieces)}
  related.push(...OGOrbitalFormulas.related(targets[effect]||[]));
 });
 return {title:t('LATE_RELIC_SET_'+i),description:t('LATE_RELIC_RESONANCE_RULE'),lines,refs,named:true,related:[{ref:'relic-general',label:t('LATE_RELICS')},...related]};
}
function generalDetail(){const level=tx('LATE_RELIC_LEVEL'),base=tx('LATE_FORMULA_BASE_MULT'),r=tx('LATE_EXPLORE_5'),n=tx('LATE_FORMULA_SET_COUNT');return {title:t('LATE_RELICS'),description:t('LATE_RELIC_COMMON_DESC'),lines:[
 tx('LATE_RELIC_MULTIPLICATIVE')+'='+base+'^{'+level+'}',
 tx('LATE_RELIC_ADDITIVE')+'='+tx('LATE_FORMULA_BASE_ADD')+'\\times '+level,
 tx('LATE_RELIC_DURATION_REDUCTION')+'=1-'+base+'^{'+level+'}',
 r+'=1.5',
 tx('LATE_RELIC_SET_BOOSTED')+'='+tx('LATE_FORMULA_SET_BASE')+'^{'+r+'}',
 n+'\\geq2\\quad /\\quad '+n+'\\geq4\\quad /\\quad '+n+'\\geq6',
 tx('LATE_FORMULA_SET_MULT_TOTAL')+'=\\prod_{'+tx('LATE_FORMULA_ACTIVE_SET_SAME_EFFECT')+'}'+tx('LATE_RELIC_SET_BOOSTED')
 ],refs:['relic-general',null,null,null,null,null,null],named:true,related:[{ref:'origin-tree-explore-5',label:t('LATE_EXPLORE_5')}]}}
// The main tree, pocket and source previews consume the same RHS definitions.
function bonusRhs(scope,origin=tx('LATE_TOTAL_ORIGIN')){
 return scope==='time-flow'?'\\sqrt{1+\\min(1000,'+origin+')}':'(1+'+origin+')^2';
}
function bonusLine(scope,origin=tx('LATE_TOTAL_ORIGIN')){
 return tx('LATE_GENESIS')+'_{'+tx(scope==='time-flow'?'LATE_FLOW':'GAME_ALL_ORBIT')+'}='+bonusRhs(scope,origin);
}
function bonusLines(){return ['all-orbits','time-flow'].map(scope=>bonusLine(scope))}
function cumulativeOriginLine(reward=tx('CF_ORIGIN_REWARD')){
 const origin=tx('LATE_TOTAL_ORIGIN');
 return origin+'_{'+tx('MAIN_GENESIS_CURRENT')+'}='+origin+'_{'+tx('MAIN_GENESIS_PREVIOUS')+'}+'+reward;
}
function genesisBonus(){
 return {title:t('LATE_FORMULA_GENESIS_BONUS'),lines:[...bonusLines(),cumulativeOriginLine()],
  refs:['genesis-bonus',null,null],named:true,related:[{ref:'genesis-requirement',label:t('LATE_REQUIREMENT')}]};
}
function genesisMechanics(){
 const rung=tx('LATE_RUNG'),factor=tx('LATE_FORMULA_REQUIREMENT_FACTOR'),req=tx('LATE_REQUIREMENT'),level=tx('LATE_RELIC_LEVEL'),c=tx('LATE_FORMULA_CONSTANT_COUNT'),p=tx('LATE_FORMULA_PAIR_CUT_COUNT'),polish=tx('LATE_FORMULA_POLISH_COUNT'),law=tx('LATE_FORMULA_TIME_ARROW_FACTOR'),dist=tx('LATE_FORMULA_VACUUM_LEVEL'),nature=tx('LATE_FORMULA_NATURE_FACTOR');
 return {title:t('LATE_FORMULA_GENESIS_MECHANICS'),description:t('LATE_FORMULA_REQUIREMENT_DESC'),lines:[
 req+'=\\begin{cases}10^{1000\\times '+factor+'}&'+rung+'\\leq20\\\\10^{1000\\times '+factor+'\\times1.11^{'+rung+'-20}}&'+rung+'>20\\end{cases}',
 factor+'=0.98^{'+c+'+'+level+'}\\times0.97^{'+p+'}',
 '\\qquad\\times0.997^{'+polish+'}\\times'+law+'\\times(1+0.05\\times'+dist+')\\times'+nature,
 law+'=\\begin{cases}0.8&\\text{'+t('LATE_FORMULA_LAW_ACTIVE')+'}\\\\1&\\text{'+t('LATE_FORMULA_LAW_INACTIVE')+'}\\end{cases}'
 ],refs:['genesis-requirement',null,null,null,null,null],named:true,related:[{ref:'genesis-bonus',label:t('LATE_FORMULA_GENESIS_BONUS')},{ref:'freeze-requirement',label:t('LATE_FREEZE')}]}
}
function freezeMechanics(){
 const rung=tx('LATE_RUNG'),min=tx('LATE_REQUIRED_RUNG'),mult=tx('LATE_HEAT_PER_RUNG');
 return {title:t('LATE_FREEZE'),description:t('LATE_FREEZE_RULE'),lines:[min+'=60-2\\times'+tx('LATE_FORMULA_CONSTANT_LAW')+'-3\\times'+tx('LATE_FORMULA_HEAT_LAW'),min+'=60-2-3=55',tx('LATE_HEAT')+'=\\lfloor\\max(0,'+rung+'-'+min+'+1)\\times'+mult+'\\rfloor',mult+'=1\\times'+tx('LATE_END_0')+'\\times'+tx('LATE_LAW_0')+'\\times'+tx('LATE_LAW_11'),mult+'\\quad\\times'+tx('ELEMENT_NH_NAME')+'\\times'+tx('ELEMENT_MC_NAME')+'\\times'+tx('ELEMENT_TS_NAME'),mult+'=1\\times2\\times2\\times3\\times1.1^3='+Number(OGGenesisBonuses.heatMultiplier(OGGenesisBonuses.fullFreeze).toFixed(12))],refs:['freeze-requirement',null,null,null],named:true,related:[{ref:'genesis-requirement',label:t('LATE_REQUIREMENT')}]}
}
let mode='relic',setIndex=0,treeGroup='INHERIT',treeIndex=0;
function currentId(){return mode==='set'?'relic-set:'+setIndex:mode==='tree'?'origin-tree:'+treeGroup+':'+treeIndex:mode==='general'?'relic:general':mode==='bonus'?'genesis:bonus':mode==='mechanics'?'genesis:mechanics':mode==='freeze'?'freeze:mechanics':'relic:'+selected}
function current(){return mode==='set'?setDetail(setIndex):mode==='tree'?treeDetail(treeGroup,treeIndex):mode==='general'?generalDetail():mode==='bonus'?genesisBonus():mode==='mechanics'?genesisMechanics():mode==='freeze'?freezeMechanics():detail(selected)}
function groups(){return [
 {id:'current',title:t('FORMULA_CURRENT'),get:()=>[current()]},
 {id:'genesis:mechanics',title:t('LATE_FORMULA_GENESIS_MECHANICS'),category:'LATE_COMMON_MECHANICS',get:()=>[genesisMechanics()]},
 {id:'freeze:mechanics',title:t('LATE_FREEZE'),category:'LATE_COMMON_MECHANICS',get:()=>[freezeMechanics()]},
 {id:'genesis:bonus',title:t('LATE_FORMULA_GENESIS_BONUS'),category:'LATE_COMMON_MECHANICS',get:()=>[genesisBonus()]},
 {id:'relic:general',title:t('LATE_RELICS'),category:'LATE_COMMON_MECHANICS',get:()=>[generalDetail()]},
 ...OGRelicEffects.sets().map((_,i)=>({id:'relic-set:'+i,title:t('LATE_RELIC_SET_'+i),category:'LATE_RELICS',optionGroup:'LATE_RELIC_SET_FORMULA',locate:['relic-set',i],get:()=>[setDetail(i)]})),
 ...OGRelicEffects.data().map((_,i)=>({id:'relic:'+i,title:t('LATE_RELIC_'+i),category:'LATE_RELICS',optionGroup:'LATE_RELIC_SET_'+Math.floor(i/6),locate:['relic',i],get:()=>[detail(i)]})),
 ...treeGroups.flatMap(([g,n])=>Array.from({length:n},(_,i)=>({id:'origin-tree:'+g+':'+i,title:t(treeKey(g,i)),category:'LATE_ORIGIN_TREE',optionGroup:'LATE_'+g,locate:['origin-tree',g+':'+i],get:()=>[treeDetail(g,i)]})))
]}
globalThis.OGGenesisFormulas=Object.freeze({groups,currentId,detail,setRhs,setDetail,repeatEffects,treeDetail,generalDetail,bonusRhs,bonusLine,bonusLines,cumulativeOriginLine,genesisBonus,genesisMechanics,freezeMechanics,setSelection:i=>{mode='relic';selected=i},setLevel:()=>{},setSet:i=>{mode='set';setIndex=i},setTree:(g,i)=>{mode='tree';treeGroup=g;treeIndex=i},setGeneral:()=>{mode='general'},setBonus:()=>{mode='bonus'},setMechanics:()=>{mode='mechanics'},setFreeze:()=>{mode='freeze'}});
})();
