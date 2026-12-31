/* Stable source effects. This module owns formula metadata, not runtime state. */
(function(){
'use strict';
const mainTex=OGFormulaSchema.tex,mt=k=>mainTex(t(k));
function mainDistortionFactor(i){
 const L=mainTex(debuffName(i))+'_{'+mt('CF_CURRENT_LEVEL')+'}';
 return OGMultiverseSelection.effectTex(i,L);
}
function mainVeteranRhs(){return OGCombinedFormulas.veteranRhs();}
function mainConstantBase(i){
 const v=OGUniverseConstants.base[i],e=Math.log10(v);
 return v>=1000&&Number.isInteger(e)?'10^{'+e+'}':String(v);
}
// Canonical effect records use language-independent owner/scope IDs. Both the
// expanded definition and its source preview consume the same RHS.
function mainProbeEffect(kind){
 return {orbit:{key:'GAME_ALL_ORBIT',value:'10'},nova:{key:'MAIN_CORES',value:'1000'},dark:{key:'MAIN_DARK',value:'1.7'},obs:{key:'LATE_RELIC_EFFECT_observation',value:'1.05'},rare:{key:'LATE_RELIC_EFFECT_rareObservation',value:'1.1'},relic:{key:'MAIN_RELIC_SPEED',value:'1.05'}}[kind];
}
function mainCanonicalEffects(era,group){
 const owner=era+'|'+group;
 const effect=(scope,lhs,rhs)=>({id:owner+'|'+scope,owner,scope,lhs,rhs});
 const scoped=(label,key)=>mainTex(label)+'_{'+mt(key)+'}';
 if(era==='VI'&&/^constant:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),label=t('DB_CONSTANT_'+i+'_1');
  const scopes=['all-orbits','energy','revolution','dust','nova-cores','dark-matter','syzygy','origin'];
  const keys=['GAME_ALL_ORBIT','MAIN_ENERGY_OUTPUT','GAME_REVOLUTION_SPEED','CF_DUST_GAIN','MAIN_CORES','MAIN_DARK','GAME_SYZYGY_MULT','GAME_ORIGIN_GAIN'];
  return [effect(scopes[i],scoped(label,keys[i]),'('+mainConstantBase(i)+')^{'+mt('MAIN_CONSTANT_EFFECT')+'}'),effect('genesis-requirement',scoped(label,'LATE_REQUIREMENT'),'0.98')];
 }
 if(era==='X'&&group.startsWith('rewrite:')){
   const r=OGFalseVacuumData.rewrites.find(r=>r.id===group.slice(8));
   return r?[{...effect(r.scope,scoped(t('FV_COMPLETE_DECAY'),r.attribute),r.factors.length===1?String(r.factors[0]):'\\left\\{'+r.factors.join(',')+'\\right\\}'),relation:r.factors.length>1?'\\in ':'='}]:[];
  }
  if(era==='X'&&/^vacuum:[0-5]$/.test(group)){
  const i=Number(group.split(':')[1]),depth=mt('FV_LAYER_NUMBER');
  const specs=[
   [['time-flow','SN_TIME_FLOW',.2],['heat','LATE_HEAT',-.1]],
   [['all-orbits','GAME_ALL_ORBIT',.2],['genesis-requirement','LATE_REQUIREMENT',.02]],
   [['heat','LATE_HEAT',.2],['freeze-required-rung','MAIN_FREEZE_REQUIRED',2,true]],
   [['relic-max-level','CF_RELIC_MAX_LEVEL',2,true],['time-flow','SN_TIME_FLOW',-.1]],
   [['observation','LATE_RELIC_EFFECT_observation',.2],['all-orbits','GAME_ALL_ORBIT',-.1]],
   [['all-orbits','GAME_ALL_ORBIT',.1],['heat','LATE_HEAT',.1]]
  ][i];
  return specs.map(([scope,key,v,integer])=>effect(scope,scoped(t('FV_'+i),key),(integer?'\\lfloor '+v+'\\times \\frac{'+depth+'}{8}\\rfloor':'1'+(v<0?'-':'+')+Math.round(Math.abs(v)*100)+'\\%\\times \\frac{'+depth+'}{8}')+'\\quad('+depth+'\\ge\\mathrm{IV})'));
 }
 if(owner==='V|genesis:bonus')return [
  effect('all-orbits',scoped(t('LATE_GENESIS'),'GAME_ALL_ORBIT'),OGGenesisFormulas.bonusRhs('all-orbits')),
  effect('time-flow',scoped(t('LATE_GENESIS'),'LATE_FLOW'),OGGenesisFormulas.bonusRhs('time-flow'))
 ];
 if(era==='V'&&/^origin-tree:REPEAT:[01]$/.test(group)){
  return OGGenesisFormulas.repeatEffects(Number(group.split(':')[2])).map(e=>effect(e.scope,e.lhs,e.rhs));
 }
 if(era==='V'&&/^origin-tree:EXPLORE:(0|1|3|4|6|7|8|9)$/.test(group)){
  const i=Number(group.split(':')[2]),spec={
   0:['observation','LATE_RELIC_EFFECT_observation','1.25'],1:['relic-options','MAIN_RELIC_OPTIONS','+1'],
   3:['relic-luck','LATE_RELIC_EFFECT_luck','+1'],4:['observation','LATE_RELIC_EFFECT_observation','1.5'],
   6:['relic-speed','MAIN_RELIC_SPEED','1.5'],7:['rareObservation','LATE_RELIC_EFFECT_rareObservation','1.5'],
   8:['relic-max-level','CF_RELIC_MAX_LEVEL','+1'],9:['origin','LATE_RELIC_EFFECT_origin','2']
  }[i];
  return [effect(spec[0],scoped(t('LATE_EXPLORE_'+i),spec[1]),spec[2])];
 }
 if(owner==='V|origin-tree:INHERIT:3')return [effect('mass-retention',scoped(t('LATE_INHERIT_3'),'LATE_FORMULA_MASS_INHERIT'),'0.75')];
 if(owner==='V|origin-tree:ACCEL:7')return [effect('mass-retention',scoped(t('LATE_ACCEL_7'),'LATE_FORMULA_MASS_INHERIT_EXTRA'),'+0.05')];
 if(owner==='V|origin-tree:INHERIT:8')return [effect('initial-nova-record',scoped(t('LATE_INHERIT_8'),'MAIN_NOVA_RECORD_EXP'),'100')];
 if(owner==='V|origin-tree:INHERIT:6')return [effect('initial-energy',scoped(t('LATE_INHERIT_6'),'OR_FORMULA_TERMS_17'),'10^{15}')];
 if(owner==='V|origin-tree:EXPLORE:5')return [effect('set-power',mt('LATE_EXPLORE_5'),'1.5')];
 if(era==='V'&&/^relic-set:\d+$/.test(group)){
  const i=Number(group.split(':')[1]);
  return OGRelicEffects.sets()[i].map(([kind,observed,base],j)=>{
   const lhs=mt('LATE_RELIC_SET_'+i)+'_{'+mainTex((j+1)*2+t('MAIN_SET_PIECES'))+','+mt('LATE_RELIC_EFFECT_'+kind)+'}';
   const rhs=base==null?String(observed).replaceAll('%','\\%'):OGGenesisFormulas.setRhs(base);
   return effect('set:'+j+':'+kind,lhs,rhs);
  });
 }
 if(owner==='VI|primordial:veteran')return [effect('primordial-time',mt('OR_FORMULA_TERMS_26'),mainVeteranRhs())];
 if(owner==='VI|tree:2')return [effect('constant-power',mt('LATE_MULTI_2'),'1.5')];
 if(owner==='VII|law:6')return [effect('origin-retention',scoped(t('LATE_LAW_6'),'LATE_INHERIT'),'0.1')];
 if(owner==='VII|law:5')return [effect('constant-power',scoped(t('LATE_LAW_5'),'MAIN_CONSTANT_EFFECT'),'2'),effect('freeze-required-rung',scoped(t('LATE_LAW_5'),'MAIN_FREEZE_REQUIRED'),'-2')];
 if(era==='V'&&/^relic:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),item=OGRelicEffects.data()[i];if(!item)return [];
  const label=t('LATE_RELIC_'+i),kind=item[0],level=mt('LATE_RELIC_LEVEL');
  if(kind==='requirement')return [effect('genesis-requirement',scoped(label,'LATE_REQUIREMENT'),item[2]+'^{'+level+'}')];
  const rhs=item[1]==='reduction'?item[2]+'^{'+level+'}':OGRelicEffects.formula(item,level);
  const rings=OGRelicEffects.orbitScope(i);
  return [effect(kind,rings?mainTex(label)+'_{'+mainTex(rings.map(orbitName).join(' · '))+'\\,'+mt('LATE_RELIC_EFFECT_orbit')+'}':scoped(label,'LATE_RELIC_EFFECT_'+kind),rhs)];
 }
 if(era==='VI'&&/^object:[0-4]:[0-7]$/.test(group)){
  const [,c,i]=group.split(':'),label=t('LATE_OBJECT_'+c+'_'+i);
  const scopes=[
   ['nova','nova','orbitSpeed','power','origin','nova','dust','energy'],
   ['allOrbit','orbit','dust','syzygyDuration','energy','orbitSpeed','orbit','orbit'],
   ['energy','dark','orbitSpeed','allOrbit','orbitSpeed','observation','orbit','mass'],
   ['energy','rareObservation','nova','orbitSpeed','active','overdrive','flow','nova'],
   ['dark','orbitSpeed','energy','allOrbit','origin','observation','dark','origin']
  ];
  const values=[['3','10','1.5','+1','1.25','10^3','100','10^6'],['3','100','10^3','+3\\,\\mathrm{s}','10^3','2','10^3','100'],['10^{20}','2','1.2','10','3','1.1','10^3','1.2'],['10^{10}','1.1','100','1.5','+'+OGLateEraData.catalogActiveSeconds+'\\,\\mathrm{s}','+25\\%','1.1','10^4'],['3','3','100','100','1.5','1.2','10','2']];
  const kind=scopes[c][i];
  const orbit={'1:1':2,'1:5':2,'1:6':2,'1:7':1,'2:4':7,'2:6':7}[c+':'+i];
  const lhs=orbit===undefined?scoped(label,'LATE_RELIC_EFFECT_'+kind):mainTex(label)+'_{'+mainTex(orbitName(orbit))+'\\,'+mt(kind==='orbitSpeed'?'GAME_REVOLUTION_SPEED':'LATE_RELIC_EFFECT_orbit')+'}';
  return [effect(kind,lhs,values[c][i])];
 }
 if(era==='VI'&&/^catalog:[0-4]$/.test(group)){
  const i=Number(group.split(':')[1]),kind=['nova','allOrbit','orbitSpeed','dark','origin'][i];
  return [effect(kind,scoped(t('LATE_CAT_'+i),'LATE_RELIC_EFFECT_'+kind),['10^5','10^3','2','5','2'][i])];
 }
 if(era==='VI'&&/^nature:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),k=['observation','origin','mass','flow','relic-speed','observation','dark','genesis-requirement','genesis-rung','extra-relic'][i];
  const keys=['LATE_RELIC_EFFECT_observation','LATE_RELIC_EFFECT_origin','LATE_RELIC_EFFECT_mass','SN_TIME_FLOW','MAIN_RELIC_SPEED','LATE_RELIC_EFFECT_observation','LATE_RELIC_EFFECT_dark','LATE_REQUIREMENT','LATE_RUNG','MAIN_EXTRA_RELIC'];
  if(i===9)return [effect('extra-relic',scoped(t('LATE_NATURE_9'),'MAIN_EXTRA_RELIC'),'\\begin{cases}1,&'+mt('MAIN_UNIVERSE_DURATION')+'\\ge60\\,\\mathrm{s}\\\\0,&'+mt('MAIN_UNIVERSE_DURATION')+'<60\\,\\mathrm{s}\\end{cases}')];
  return [effect(k,scoped(t('LATE_NATURE_'+i),keys[i]),['1.2','2','1.25','1.2','2','3','10','0.95','+2','+1'][i])];
 }
 if(era==='VI'&&/^probe:rank:[0-3]$/.test(group)){
  const i=Number(group.split(':')[2]),k=['distortion-reward','relic-speed','relic-max-level','observation'][i],key=['MAIN_DISTORTION_REWARD_MULT','MAIN_RELIC_SPEED','CF_RELIC_MAX_LEVEL','LATE_RELIC_EFFECT_observation'][i];
  return [effect(k,scoped(t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),key),['1.12','1.12','+1','1.22'][i])];
 }
 if(era==='VI'&&/^probe:destination:\d+$/.test(group)){
  const i=Number(group.split(':')[2]),kind=OGLateEraData.probeEffects[i],e=mainProbeEffect(kind);
  return e?[effect(kind,scoped(t('LATE_PROBE_'+i),e.key),e.value)]:[];
 }
 if(era==='VI'&&/^tree:[0-6]$/.test(group)){
  const i=Number(group.split(':')[1]),k=['MAIN_DISTORTION_SLOTS','MAIN_DISTORTION_REWARD_MULT','MAIN_CONSTANT_EFFECT','LATE_DISTORTION','MAIN_DISTORTION_LEVEL_MAX','MAIN_DISTORTION_LEVEL_MAX','MAIN_DISTORTION_REWARD_MULT'][i];
  // Tree:3 is an inheritance rule rather than a numeric effect.
  if(i===3)return [];
  return [effect(['slots','distortion-reward','constant-power','inheritance','slots','max-level','distortion-reward'][i],scoped(t('LATE_MULTI_'+i),i===4?'MAIN_DISTORTION_SLOTS':k),['+1','1.25','1.5','','+1','4','1.5'][i])];
 }
 if(era==='VII'&&/^law:\d+$/.test(group)){
  const i=Number(group.split(':')[1]),records=[
   [['heat','LATE_HEAT','2']],[['origin','LATE_RELIC_EFFECT_origin','3']],[['genesis-requirement','LATE_REQUIREMENT','0.8']],[['distortion-reward','MAIN_DISTORTION_REWARD_MULT','1.5']],
   [['all-orbits','GAME_ALL_ORBIT','10^{10}'],['time-flow','SN_TIME_FLOW','1.25']],[],[],
   [['relic-max-level','CF_RELIC_MAX_LEVEL','+1']],[['observation','LATE_RELIC_EFFECT_observation','1.5'],['rare-observation','LATE_RELIC_EFFECT_rareObservation','1.5']],
   [['relic-options','MAIN_RELIC_OPTIONS','+1'],['relic-luck','LATE_RELIC_EFFECT_luck','+1']],[['freeze-required-rung','MAIN_FREEZE_REQUIRED','-3']],[['heat','LATE_HEAT','3']]
  ];
  return (records[i]||[]).map(([scope,key,rhs])=>effect(scope,scoped(t('LATE_LAW_'+i),key),rhs));
 }
 if(era==='VI'&&/^combo:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),keys=['MAIN_MASS_RETENTION','SN_TIME_FLOW','MAIN_MASS_RETENTION','LATE_REQUIREMENT','LATE_REQUIREMENT','BH_F_MBONUS','LATE_REQUIREMENT','CF_RELIC_MAX_LEVEL'],scopes=['mass-retention','time-flow','mass-retention','genesis-requirement','genesis-requirement','mass-growth','genesis-requirement','relic-max-level'];
  return [effect(scopes[i],scoped(t('DB_PAIR_CONSTANT_'+i+'_1'),keys[i]),[0,2].includes(i)?'+'+(dbPairExtra[i]*100)+'\\%':i===7?'+'+dbPairExtra[i]:String(dbPairExtra[i]))];
 }
 const requirementSources={'VI|combo:3':['DB_PAIR_CONSTANT_3_1','0.97'],'VI|combo:4':['DB_PAIR_CONSTANT_4_1','0.97'],'VI|combo:6':['DB_PAIR_CONSTANT_6_1','0.97'],'VI|nature:7':['LATE_NATURE_7','0.95'],'VII|law:2':['LATE_LAW_2','0.8'],'VI|polish':['LATE_POLISH','0.997^{'+mt('MAIN_POLISHED_COUNT')+'}']};
 const rule=requirementSources[owner];
 if(rule)return [effect('genesis-requirement',scoped(t(rule[0]),'LATE_REQUIREMENT'),rule[1])];
 if(era==='VI'&&/^distortion:[0-7]$/.test(group)){
  const i=Number(group.split(':')[1]),scope=['orbit-price-growth','energy-exponent','time-flow','initial-mass-log','mass-effect-exponent','black-hole-power','mass-growth','genesis-requirement'][i];
  return [effect(scope,mainTex(debuffName(i)),mainDistortionFactor(i))];
 }
 return [];
}
globalThis.OGFormulaEffects=Object.freeze({get:mainCanonicalEffects,distortionFactor:mainDistortionFactor});
})();
