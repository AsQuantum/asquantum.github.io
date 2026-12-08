/* Main formula definitions. No DOM operations. Legacy providers are injected until their definitions are migrated. */
(function(){
'use strict';
function create({groups,combinedEntry,mainRootLabels,mainCatalogs,resolveReference,locateTarget,pages}){
const mainTex=x=>'\\text{'+String(x).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
const mt=k=>mainTex(t(k));
const orbitText=(key,i)=>t(key,{NAME:orbitName(i)});
const countName=i=>orbitName(i);
const rateName=i=>orbitName(i-1)+t('OR_S_2');
const frequencyName=i=>orbitText('MAIN_ORBIT_FREQUENCY',i);
const settlementName=i=>orbitText('MAIN_ORBIT_SETTLEMENT',i);
const turnName=i=>orbitText('MAIN_ORBIT_PER_TURN',i);
const turnsName=i=>orbitText('MAIN_ORBIT_TURNS',i);
function semanticEquation(build){
 const targets=[];
 const tex=build((value)=>value);
 const linkedTex=build((value,target)=>{
  if(!target)return value;
  const index=targets.push(target)-1;
  return '\\htmlClass{og-semantic-ref-'+index+'}{'+value+'}';
 });
 return {tex,linkedTex,targets};
}
function mainDefinition(key,title,get){
 return {key,title,era:'combined',group:key,get};
}
function mainGameStep(){
 const title=t('MAIN_GAME_STEP');
 return mainDefinition('game-step',title,()=>[{title,named:true,lines:[mt('MAIN_GAME_STEP')+'=0.05\\,\\mathrm{s}'],description:t('MAIN_GAME_STEP_NOTE')}]);
}
// Scope the same in-game challenge to its reward or active rule, without
// inventing a second exponent statistic. Both atoms open the actual item.
const mainChallenge=(key,role)=>mt(key)+'_{'+mt(role==='reward'?'SN_ANOMALY_REWARD':'SN_CHALLENGE_PARAMETER')+'}';
const mainHeatReward=()=>mainChallenge('SN_A4','reward');
const mainHeatChallenge=()=>mainChallenge('SN_A4','challenge');
const mainTwilight=()=>mainChallenge('BH_TRIAL_3','challenge');
const mainEffects=(ids)=>ids.map(id=>mainTex(OGCombinedFormulas.termName(id)));
function mainChallengeTargets(){
 return [{name:t('SN_A4'),target:mainTarget('III','anomaly:4')},{name:t('BH_TRIAL_3'),target:mainTarget('IV','item:trial:3')}];
}
// The base ratio, its modifying exponent, and the purchase count are
 // separate quantities. A purchase count is a state value, not a formula link.
 function mainOrbitPriceTable(key,data,seconds=false){
  const title=t(key),label=mainTex(title);
  return mainDefinition('orbit-table|'+key,title,()=>[{title,named:true,mainAllLines:true,mainStrict:true,
   lines:data.map((v,i)=>label+'_{'+mainTex(countName(i))+'}='+String(v)+(seconds?'\\,\\mathrm{s}':''))}]);
 }
 function mainOrbitGrowthTarget(){
  const title=t('SN_ORBIT_COST_GROWTH'),scope='_{'+mt('OR_ORBIT_SHORT')+'}';
  return mainDefinition('orbit-growth',title,()=>{
   const line=semanticEquation(ref=>mt('SN_ORBIT_COST_GROWTH')+scope+'='+ref(mt('MAIN_INITIAL_ORBIT_GROWTH'),mainOrbitPriceTable('MAIN_INITIAL_ORBIT_GROWTH',OG_ORBITAL_DATA.growth))+scope+'^{(\\cdots)}');
   const source=(era,group,category,name,previewTex,condition)=>({era,group,category,title:()=>t(name),rule:'×'+previewTex,previewTex,condition});
   const sections=[
    {era:'III',items:[
     source('III','element:Al','OF_INDEX_ELEMENTS','ELEMENT_AL_NAME','1-0.01\\times '+mt('CF_CURRENT_LEVEL')),
     source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','2','GAME_ACTIVE'),
     source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','0.95','GAME_COMPLETED')
    ]},
    {era:'VI',items:[{era:'VI',group:'distortion:0',category:'LATE_DISTORTION',title:()=>debuffName(0),rule:'×1',previewTex:mainDistortionFactor(0)}]}
   ];
   return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line],equations:[{sections}]}];
  });
 }
 function mainOrbitPriceTarget(){
  const title=t('MAIN_ORBIT_UPGRADE_PRICE'),scope='_{'+mt('OR_ORBIT_SHORT')+'}';
  return mainDefinition('orbit-price',title,()=>{
   const line=semanticEquation(ref=>mt('MAIN_ORBIT_UPGRADE_PRICE')+scope+'='+ref(mt('MAIN_INITIAL_ORBIT_PRICE'),mainOrbitPriceTable('MAIN_INITIAL_ORBIT_PRICE',OG_ORBITAL_DATA.base))+scope+'\\times '+ref(mt('SN_ORBIT_COST_GROWTH'),mainOrbitGrowthTarget())+scope+'^{'+mt('MAIN_ORBIT_PURCHASE_COUNT')+scope+'}');
   return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
  });
 }
 function mainOrbitPeriodsTarget(){
 const title=t('OR_FORMULA_TERMS_29'),label=mainTex(title);
 return mainDefinition('orbit-periods',title,()=>[{title,named:true,mainAllLines:true,mainStrict:true,
  lines:OG_ORBITAL_DATA.period.map((period,i)=>label+'_{'+mainTex(countName(i))+'}='+period+'\\,\\mathrm{s}') }]);
}
function mainTierBaseTarget(){
 const sections=OGCombinedFormulas.energyTerms().find(x=>x.id==='tier').factorSections;
 const title=t('OR_FORMULA_TERMS_8');
 return mainDefinition('combined|tier:base',title,()=>[{
  title,named:true,mainStrict:true,equations:[{
   title,formulaTex:mt('OR_FORMULA_TERMS_8')+'=1+(1+\\cdots)\\times '+mainChallenge('SN_A6','challenge'),
   sections:sections.map(sec=>({...sec,items:sec.items.filter(x=>x.condition!=='GAME_ACTIVE')}))
  }],directRules:sections.flatMap(sec=>sec.items.filter(x=>x.condition==='GAME_ACTIVE')),
  treeTargets:[{name:t('SN_A6'),target:mainTarget('III','anomaly:6')}]
 }]);
}
 function mainOrbitTierTarget(){
 const title=OGCombinedFormulas.termName('tier');
 return mainDefinition('combined|term:tier',title,()=>{
  const line=semanticEquation(ref=>mainTex(title)+'_{'+mt('OR_ORBIT_SHORT')+'}='+ref(mt('OR_FORMULA_TERMS_8'),mainTierBaseTarget())+'^{\\lfloor\\frac{'+mt('MAIN_ORBIT_PURCHASE_COUNT')+'_{'+mt('OR_ORBIT_SHORT')+'}}{10}\\rfloor}');
  return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
}
function mainOrbitTarget(i,kind='count'){
 if(!Number.isInteger(i)||i<0||i>=8||kind==='rate'&&i===0)return null;
 if(kind==='frequency')return mainTermTarget('frequency');
 const key='orbit-chain|'+i+'|'+kind,tex=mainTex,q=tex(countName(i));
 const name={count:countName,rate:rateName,perTurn:turnName,turns:turnsName,frequency:frequencyName}[kind]?.(i);
 if(!name)return null;
 const target=mainDefinition(key,name,()=>{
  const block={title:name,named:true,lines:[],treeTargets:[],termIds:[],mainStrict:true};
  const add=(name,target)=>{if(target)block.treeTargets.push({name,target})};
  const link=(j,k)=>{const target=mainOrbitTarget(j,k);if(target)add(target.title,target)};
  const [A,B,O,S,K]=mainEffects(['all','tier','specific','revolution','specificSpeed']);
  const period=OG_ORBITAL_DATA.period[i],flow=mt('SN_TIME_FLOW');
  const frequencyTitle=OGCombinedFormulas.termName('frequency');
  const freq=tex(frequencyTitle)+'_{'+q+'}',turn=tex(turnName(i)),turns=tex(turnsName(i));
  const scope='_{'+q+'}',periodLabel=mt('OR_FORMULA_TERMS_29')+scope;
  const frequencyExpr='\\frac{'+S+'\\times'+K+scope+'}{'+periodLabel+'}\\times'+flow;
  const rateExpr='\\frac{'+q+'}{'+periodLabel+'}\\times('+A+'\\times'+B+scope+'\\times'+O+scope+'\\times'+S+'\\times'+K+scope+')^{'+mainHeatChallenge()+'}\\times'+flow;
  const n=tex(name);
  const effectIds=['all','tier','specific','revolution','specificSpeed','clock'];
  add(t('OR_FORMULA_TERMS_29'),mainOrbitPeriodsTarget());

  if(kind==='count'){
   const bought=mt('MAIN_ORBIT_PURCHASE_COUNT')+scope,data=OG_ORBITAL_DATA;
   const upperScope=i<7?'_{'+tex(countName(i+1))+'}':'';
   const upperFreq=tex(frequencyTitle)+upperScope;
   block.lines=[i<7?q+'='+bought+'+\\sum_{k=1}^{n'+upperScope+'}\\frac{('+tex(rateName(i+1))+')_k}{('+upperFreq+')_k}':q+'='+bought];
   if(i<7){link(i+1,'rate');add(frequencyTitle,mainTermTarget('frequency'))}
   block.lines.push(periodLabel+'='+period+'\\,\\mathrm{s}',mt('MAIN_INITIAL_ORBIT_PRICE')+scope+'='+data.base[i],mt('MAIN_INITIAL_ORBIT_GROWTH')+scope+'='+data.growth[i]);
   // Keep fixed orbit constants unlinked. Related generic equations have
   // their own explicit entries below the orbit-specific equations.
   block.mainReferences=[mainOrbitPriceTarget()];
   block.leftLinkTargets=[];
   block.description=t(i===7?'MAIN_ORBIT_TOP_NOTE':'MAIN_ORBIT_LEAF_NOTE');
   block.orbit=i;block.mainAllLines=true;
  }else if(kind==='rate'){
   const line=semanticEquation(ref=>n+'=\\frac{'+ref(q,mainOrbitTarget(i))+'}{'+ref(mt('OR_FORMULA_TERMS_29'),mainOrbitPeriodsTarget())+scope+'}\\times('+effectIds.slice(0,5).map((id,j)=>ref([A,B,O,S,K][j],mainTermTarget(id))+([1,2,4].includes(j)?scope:'')).join('\\times')+')^{'+ref(mt('SN_A4'),mainTarget('III','anomaly:4'))+'_{'+mt('SN_CHALLENGE_PARAMETER')+'}}\\times'+ref(flow,mainTermTarget('clock')));
   block.lines=[line.tex];block.semanticLines=[line];block.treeTargets=[];
   block.description=t('MAIN_ORBIT_RATE_NOTE');

  }else if(kind==='turns'){
   block.lines=[n+'=\\lfloor'+mt('MAIN_ORBIT_PHASE')+'+'+freq+'\\times'+mt('MAIN_GAME_STEP')+'\\rfloor'];
   add(frequencyTitle,mainTermTarget('frequency'));add(t('MAIN_GAME_STEP'),mainGameStep());block.description=t('MAIN_ORBIT_TURNS_NOTE');
  }else if(kind==='perTurn'){
   block.lines=[n+'=\\frac{'+tex(rateName(i))+'}{'+freq+'}'];link(i,'rate');add(frequencyTitle,mainTermTarget('frequency'));
  }
  if(kind==='count'){
   const frequency=mainTermTarget('frequency'),price=mainOrbitPriceTarget();
   block.mainReferences=[];
   return [block,{title:name,named:true,mainAllLines:true,mainStrict:true,
    lines:[mainTex(frequency.title),mainTex(price.title)],
    treeTargets:[{name:frequency.title,target:frequency},{name:price.title,target:price}]}];
  }
  return [block];
 });
 if(kind==='count'){
  const item=groups('I').find(g=>g.id==='orbit:'+i);
  return {...target,era:'I',group:'orbit:'+i,category:'OF_INDEX_ORBITS',locate:item?.locate||['orbit',i]};
 }
 return target;
}
function mainCapRate(){
 const title=t('MAIN_CAP_GROWTH');
 return mainDefinition('combined|cap:rate',title,()=>{
  const line=semanticEquation(ref=>mt('MAIN_CAP_GROWTH')+'=1.02\\times'+ref(mt('SN_TIME_FLOW'),mainTermTarget('clock')));
  return [{title,named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
 });
}
function mainCapAccumulated(ref=(value)=>value,includeReserve=true){
 return mt('MAIN_CAP_VALUE')+'_{'+mt('SN_RECORD_OLD')+'}+'+(includeReserve?ref(mt('MAIN_CAP_RESERVE'),mainCapReserve()):mt('MAIN_CAP_RESERVE'))+'_{'+mt('SN_RECORD_OLD')+'}+\\frac{'+ref(mt('MAIN_CAP_GROWTH'),mainCapRate())+'}{60}\\times '+ref(mt('MAIN_GAME_STEP'),mainGameStep());
}
function mainCapReserve(){
 const title=t('MAIN_CAP_RESERVE');
 return mainDefinition('combined|cap:reserve',title,()=>{
  const line=semanticEquation(ref=>mt('MAIN_CAP_RESERVE')+'_{'+mt('SN_RECORD_NEW')+'}=\\max(0,\\min(16,306-'+mt('CF_NEXT_GATE')+','+mainCapAccumulated(ref,false)+'-'+mt('CF_NEXT_GATE')+'))');
  return [{title,named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
 });
}
function mainCapValue(){
 const title=t('MAIN_CAP_VALUE');
 return mainDefinition('combined|cap:value',title,()=>{
  const line=semanticEquation(ref=>mt('MAIN_CAP_VALUE')+'_{'+mt('SN_RECORD_NEW')+'}=\\min(306,'+mt('CF_NEXT_GATE')+','+mainCapAccumulated(ref)+')');
  return [{title,named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
 });
}
// Main-reader element notation is canonical for both the object detail
// and its source-row preview. The shared pocket data is not rewritten.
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
function mainMaxEnergy(resetKey){
 return mt('MAIN_MAX_ENERGY')+'_{'+mt(resetKey)+'}';
}
function mainSpinSpeed(){
 const title=t('BH_F_SB');
 return mainDefinition('combined|spin:speed',title,()=>[{title,named:true,mainStrict:true,equations:[{
  title,formulaTex:mt('BH_F_SB')+'=1\\times\\cdots',sections:[{era:'IV',items:[
   {era:'IV',group:'research:2:0',category:'OF_INDEX_BH_RESEARCH2',title:()=>t('BH_R2_0'),rule:'×2'},
   {era:'IV',group:'item:stage:5',category:'OF_INDEX_BH_STAGES',title:()=>t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[5],rule:'×2'},
   {era:'IV',group:'research:2:9',category:'OF_INDEX_BH_RESEARCH2',title:()=>t('BH_R2_9'),rule:'×2'}
  ]}]
 }]}]);
}
function mainSpinTarget(){
 const title=t('BH_F_SPIN'),speed=mt('BH_F_SB');
 const sum='\\sum_{k=1}^{'+mt('BH_UI_FEEDS')+'_{'+mt('MAIN_GENESIS_CURRENT')+'}}\\log_{10}\\left('+mt('MAIN_CORES')+'_{'+mt('BH_UI_FEED')+',k}\\right)';
 return mainDefinition('combined|spin',title,()=>[{title,named:true,mainStrict:true,
  lines:[mt('BH_F_SPIN')+'=\\frac{'+speed+'\\times '+sum+'}{300+'+speed+'\\times '+sum+'}'],
  treeTargets:[{name:t('BH_F_SB'),target:mainRefTarget('bh-spin-speed',{})}]}]);
}
function mainDiskPower(){
 return mt('BH_F_DISK');
}
function mainDistortionFactor(i){
 const L=mainTex(debuffName(i))+'_{'+mt('CF_CURRENT_LEVEL')+'}';
 return OGMultiverseSelection.effectTex(i,L);
}
function mainDistortionDetail(i){
 const title=debuffName(i),name=mainTex(title);
 const effect=mt(['SN_ORBIT_COST_GROWTH','MAIN_ENERGY_OUTPUT','SN_TIME_FLOW','LATE_FORMULA_MASS_INHERIT','massEffectLabel','BH_F_POWER','BH_F_MBONUS','LATE_REQUIREMENT'][i]);
 const x=effect;
 const next=[0,1,4].includes(i)?x+'^{'+name+'}':i===5?x+'+'+name:x+'\\times '+name;
 return {title,named:true,mainStrict:true,mainAllLines:true,
  lines:[name+'='+mainDistortionFactor(i),x+'\\mapsto '+next],related:[]};
}
function mainDistortionSum(){
 const label=t('CF_DIST_LEVEL_SUM');
 return mainDefinition('combined|dist:sum',label,()=>{
  const line=semanticEquation(ref=>mainTex(label)+'='+Array.from({length:8},(_,i)=>ref(mainTex(debuffName(i)),mainTarget('VI','distortion:'+i))+'_{'+mt('CF_CURRENT_LEVEL')+'}').join('+'));
  return [{title:label,named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
 });
}
function mainDistortionReward(factor){
 return '1+'+factor+'\\times '+mt('MAIN_DISTORTION_REWARD_MULT')+'\\times '+mt('CF_DIST_LEVEL_SUM');
}
const mainDistortionScopeKey=scope=>scope==='origin'?'MAIN_ORIGIN_DISTORTION_BONUS':'MAIN_SHARD_DISTORTION_BONUS';
 function mainDistortionScopedTex(scope){return mt(mainDistortionScopeKey(scope));}
function mainShardReward(){
 return mt('CF_SHARDS_GAIN')+'=\\left\\lfloor15\\times\\frac{'+mt('OR_FORMULA_TERMS_23')+'_{'+mt('LATE_REQUIREMENT')+'}}{3600}\\times '+mainDistortionScopedTex('shards')+'\\right\\rfloor';
}
function mainDistortionRewardSheet(){
 const b=combinedEntry('shards').get()[0];
 return b.equations.find(e=>e.title===t('CF_DIST_REWARD_MULT'));
}
function mainDistortionRewardTarget(){
 const title=t('MAIN_DISTORTION_REWARD_MULT');
 return mainDefinition('combined|dist:reward',title,()=>{
  const sheet=mainDistortionRewardSheet();
  return [{title,equations:sheet?[{...sheet,title}]:[],mainStrict:true}];
 });
}
function mainScopedDistortionTarget(scope){
 const title=t(mainDistortionScopeKey(scope));
 return mainDefinition('combined|dist:'+scope,title,()=>{
  const line=semanticEquation(ref=>mainDistortionScopedTex(scope)+'=1+'+(scope==='origin'?'0.3':'0.1')+'\\times '+ref(mt('MAIN_DISTORTION_REWARD_MULT'),mainDistortionRewardTarget())+'\\times '+ref(mt('CF_DIST_LEVEL_SUM'),mainDistortionSum()));
  return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
}
function mainOriginDistortionTarget(){return mainScopedDistortionTarget('origin');}
function mainNovaRecord(){
 const title=t('MAIN_NOVA_RECORD_EXP'),record=mt('MAIN_NOVA_RECORD_EXP');
 return mainDefinition('combined|nova-record',title,()=>{
  const initial=semanticEquation(ref=>record+'_{'+mt('MAIN_INITIAL_RECORD')+'}=\\max(0,'+ref(mt('LATE_INHERIT_8'),mainTarget('V','origin-tree:INHERIT:8'))+')');
  const line=semanticEquation(ref=>record+'_{'+mt('SN_RECORD_NEW')+'}=\\max('+record+'_{'+mt('SN_RECORD_OLD')+'},\\min(\\log_{10}('+mt('SN_TRIGGER_ENERGY')+'),'+ref(mt('MAIN_CAP_VALUE'),mainCapValue())+'),'+ref(mt('LATE_INHERIT_8'),mainTarget('V','origin-tree:INHERIT:8'))+')');
  return [{title,named:true,mainAllLines:true,mainStrict:true,lines:[line.tex,initial.tex],semanticLines:[line,initial]}];
 });
}
function mainWellPriceGrowth(){
 const title=t('OR_FORMULA_TERMS_12'),star=starName(27);
 return mainDefinition('combined|well-price-growth',title,()=>{
  const line=semanticEquation(ref=>mt('OR_FORMULA_TERMS_12')+'=10\\times'+ref(mainTex(star),mainTarget('II','star27')));
  return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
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
   return r?[effect(r.scope,scoped(t('FV_COMPLETE_DECAY'),r.attribute),String(r.factor))]:[];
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
  return specs.map(([scope,key,v,integer])=>effect(scope,scoped(t('FV_'+i),key),(integer?'\\lfloor '+v+'\\times \\frac{'+depth+'}{8}\\rfloor':'1'+(v<0?'-':'+')+Math.round(Math.abs(v)*100)+'\\%\\times \\frac{'+depth+'}{8}')+'\\quad('+depth+'\\ge4)'));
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
  return [effect(kind,scoped(label,'LATE_RELIC_EFFECT_'+kind),rhs)];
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
const mainEffectLines=(era,group)=>mainCanonicalEffects(era,group).map(e=>e.lhs+'='+e.rhs);
function mainResolveEffect(item,context){
 const effects=mainCanonicalEffects(item.era,item.group);
 if(!effects.length)return null;
 if(item.effectId)return effects.find(e=>e.id===item.effectId)||null;
 if(context.key==='combined|requirement:factor')return effects.find(e=>e.scope==='genesis-requirement')||null;
 if(item.era==='V'&&item.group==='genesis:bonus')return effects.find(e=>e.scope===(context.key==='combined|clock:flow'||item.roles?.includes('CLOCK')?'time-flow':'all-orbits'))||null;
 if(item.era==='V'&&/^origin-tree:REPEAT:[01]$/.test(item.group))return effects.find(e=>e.scope!=='price')||null;
 if(item.era==='VI'&&/^constant:[0-7]$/.test(item.group))return effects.find(e=>e.scope!=='genesis-requirement');
 if(context.key==='combined|constant:power')return effects.find(e=>e.scope==='constant-power')||null;
 if(item.era==='VII'&&item.group==='law:5'&&context.key.startsWith('combined|heat'))return effects.find(e=>e.scope==='freeze-required-rung')||null;
 return effects.length===1?effects[0]:null;
}
function mainConstantEffect(){
 const title=t('MAIN_CONSTANT_EFFECT'),resonance=t('LATE_MULTI_2'),law=t('LATE_LAW_5');
 return mainDefinition('combined|constant:power',title,()=>[{title,named:true,mainStrict:true,
  lines:[mainTex(title)+'='+mainTex(resonance)+'\\times '+mainTex(law)],
  treeTargets:[{name:resonance,target:mainTarget('VI','tree:2')},{name:law,target:mainTarget('VII','law:5')}]
 }]);
}
function mainPolishTarget(){
 const title=t('LATE_POLISH'),scope='_{'+mt('LATE_REQUIREMENT')+'}';
 return mainDefinition('combined|requirement:polish',title,()=>[{
  title,named:true,mainStrict:true,
  lines:mainEffectLines('VI','polish'),effectIds:['VI|polish|genesis-requirement'],
  description:t('MAIN_POLISH_STAR1_NOTE')
 }]);
}
function mainGenesisRequirement(){
 const title=t('LATE_REQUIREMENT'),req=mt('LATE_REQUIREMENT'),rung=mt('LATE_RUNG'),factor=req;
 const bonus=mainDefinition('combined|requirement:factor',t('LATE_REQUIREMENT'),()=>{
  const source=(era,group,category,title,target)=>({era,group,category,title:()=>title,effectId:era+'|'+group+'|genesis-requirement',target,rule:'×1'});
  const items=[
   source('V','relic:39','LATE_RELICS',t('LATE_RELIC_39'),mainTarget('V','relic:39')),
   ...Array.from({length:8},(_,i)=>source('VI','constant:'+i,'LATE_SINGLE_CONSTANTS',t('DB_CONSTANT_'+i+'_1'),mainTarget('VI','constant:'+i))),
   ...[3,4,6].map(i=>source('VI','combo:'+i,'LATE_COMBINATIONS',t('DB_PAIR_CONSTANT_'+i+'_1'),mainTarget('VI','combo:'+i))),
   source('VI','polish','',t('LATE_POLISH'),mainPolishTarget()),
   source('VI','distortion:7','LATE_DISTORTION',debuffName(7),mainTarget('VI','distortion:7')),
   source('VI','nature:7','LATE_NATURE',t('LATE_NATURE_7'),mainTarget('VI','nature:7')),
   source('VII','law:2','LATE_LAWS',t('LATE_LAW_2'),mainTarget('VII','law:2')),
    {...source('X','vacuum:1','FV_TYPES',t('FV_1'),mainTarget('X','vacuum:1')),effectScopeLabel:'LATE_REQUIREMENT'}
  ];
  return [{title:t('LATE_REQUIREMENT'),named:true,mainStrict:true,
   equations:[{title:t('LATE_REQUIREMENT'),base:'1',sections:['V','VI','VII','X'].map(era=>({era,items:items.filter(x=>x.era===era)}))}]}];
 });
 return {...mainDefinition('combined|requirement',title,()=>[{title,named:true,mainStrict:true,
  lines:[mt('STAR_ENERGY')+'_{'+req+'}=10^{1000\\times'+factor+'\\times1.11^{\\max(0,'+rung+'-20)}}'],
  treeTargets:[{name:t('LATE_REQUIREMENT'),target:bonus}]}]),group:'requirement',referenceTex:mt('STAR_ENERGY')+'_{'+req+'}'};
}
// Mechanism directories compose canonical definitions, not duplicate equations.
// Reset conditions are separate definitions; the existing scheduler remains authoritative.
function mainChallengeGoal(){
 const title=t('SN_CHALLENGE_TARGET_ENERGY'),initial=mt('MAIN_CHALLENGE_INITIAL_EXP'),age=mt('MAIN_CHALLENGE_GAME_TIME'),flow=mt('OR_FORMULA_TERMS_26');
 const initialTarget=mainDefinition('combined|challenge:initial',t('MAIN_CHALLENGE_INITIAL_EXP'),()=>[{
  title:t('MAIN_CHALLENGE_INITIAL_EXP'),named:true,mainAllLines:true,mainStrict:true,
  lines:SupernovaModel.goals.map((v,i)=>initial+'_{'+mt('SN_A'+i)+'}='+v),
  leftLinkTargets:SupernovaModel.goals.map((v,i)=>({name:t('SN_A'+i),target:mainTarget('III','anomaly:'+i)}))
 }]);
 const clockTarget=mainDefinition('combined|challenge:clock',t('MAIN_CHALLENGE_GAME_TIME'),()=>{
  const line=semanticEquation(ref=>age+'='+mt('MAIN_CHALLENGE_REAL_TIME')+'\\times'+ref(flow,mainTarget('VI','primordial:veteran')));
  return [{title:t('MAIN_CHALLENGE_GAME_TIME'),named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
 const line=semanticEquation(ref=>OGNovaFormulas.challengeGoalLine(ref(initial,initialTarget),ref(age,clockTarget)));
 return mainDefinition('combined|challenge:goal',title,()=>[{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}]);
}

// Base phase lengths. Radiation extends the current phase separately.
 function mainPhaseDuration(active){
  const label=active?'BH_F_ACTIVE':'BH_F_SLEEP',title=t(label);
  return mainDefinition('combined|phase:'+(active?'active':'dormant'),title,()=>{
   const source=(era,group,category,key,rule,previewTex)=>({era,group,category,title:()=>t(key),rule,previewTex});
   const sections=active?[
    {era:'IV',items:[
     source('IV','item:photon','OF_INDEX_BH_UPGRADES','BH_UI_PHOTON_SPHERE','+3','+3\\times '+mt('BH_F_PHOTON')+'\\,\\mathrm{s}'),
     source('IV','research:1:9','OF_INDEX_BH_RESEARCH1','BH_R1_9','+20','+20\\,\\mathrm{s}')
    ]},
    {era:'V',items:[source('V','relic:32','LATE_RELICS','LATE_RELIC_32','+1')]},
    {era:'VI',items:[source('VI','object:3:4','LATE_CAT_3','LATE_OBJECT_3_4','+'+OGLateEraData.catalogActiveSeconds)]}
   ]:[{era:'IV',items:[source('IV','item:tidal','OF_INDEX_BH_UPGRADES','BH_UI_TIDAL_DISRUPTION','×0.85','0.85^{'+mt('BH_F_TIDAL')+'}')]}];
   return [{title,named:true,mainStrict:true,equations:[{
    title,formulaTex:mt(label)+(active?'=10\\,\\mathrm{s}+\\cdots':'=90\\,\\mathrm{s}\\times\\cdots'),sections
   }]}];
  });
 }
 function mainRadiationProperty(half){
 const key=half?'BH_F_HALF':'BH_F_RADGAIN',title=t(key),i=half?1:5;
 return mainDefinition('combined|radiation:'+(half?'half-life':'gain'),title,()=>[{title,named:true,mainStrict:true,equations:[{
 title,formulaTex:mt(key)+'='+(half?'120\\,\\mathrm{s}':'1')+'\\times\\cdots',sections:[{era:'IV',items:[{era:'IV',group:'research:2:'+i,category:'OF_INDEX_BH_RESEARCH2',title:()=>t('BH_R2_'+i),rule:half?'×2':'×3'}]}]
 }]}]);
}
 function mainRadiationMechanism(){
 const title=t('BH_UI_RADIATION'),n=mt,rad=n('BH_F_RAD'),half=mainRadiationProperty(true),gain=mainRadiationProperty(false),age=n('BH_F_GAME');
 return mainDefinition('combined|mechanism:radiation',title,()=>{
 const lines=[
 semanticEquation(ref=>'\\frac{d'+rad+'}{d'+age+'}='+n('BH_F_DORMANT')+'\\times '+ref(mt('BH_F_RADGAIN'),gain)+'-\\frac{\\ln 2}{'+ref(mt('BH_F_HALF'),half)+'}\\times '+rad),
 semanticEquation(ref=>ref(mt('BH_F_RADGAIN'),gain)),
 semanticEquation(ref=>ref(mt('BH_F_HALF'),half)),
 semanticEquation(()=>n('BH_F_EXTENSION')+'=\\frac{'+rad+'}{4}'),
 semanticEquation(()=>rad+'_{'+n('MAIN_AFTER_BURST')+'}=0')
 ];
 return [{title,named:true,mainStrict:true,mainAllLines:true,lines:lines.map(x=>x.tex),semanticLines:lines,description:t('MAIN_RADIATION_NOTE')}];
 });
}
 function mainAutomation(id){
 const n=mt,sc=(k,scope)=>n(k)+'_{'+n(scope)+'}',age=scope=>sc('OR_FORMULA_TERMS_23',scope);
 const freezeAge=scope=>n('OR_FORMULA_TERMS_23')+'_{'+n('LATE_FREEZE')+','+n(scope)+'}';
 const label={collapse:'MAIN_AUTO_COLLAPSE',nova:'SN_GAME_NOVA',singularity:'SIM_AUTO_BH_SINGULARITY',feed:'SIM_AUTO_BH_FEED',burst:'SIM_AUTO_BH_BURST',genesis:'LATE_AUTO_GENESIS',freeze:'LATE_AUTO_FREEZE'}[id];
 const title=t(label),line=condition=>n(label)+':\\quad '+condition;
 const peak=sc('MAIN_MAX_ENERGY','SN_MANUAL_NOVA'),cap=n('MAIN_CAP_VALUE');
 const energy=n('STAR_ENERGY'),mass=n('BH_UI_MASS'),dust=n('CF_DUST_GAIN'),dm=n('BH_F_DMGAIN'),origin=n('CF_ORIGIN_REWARD'),heat=n('LATE_HEAT');
 const spec={
  collapse:()=>({lines:[line(dust+'\\ge\\max(1,0.5\\times\\max('+sc('OR_CUM_DUST','MAIN_COLLAPSE_CYCLE')+','+n('STAR_DUST')+'))\\quad\\lor\\quad'+age('OR_COLLAPSE_ACTION')+'\\ge300\\,\\mathrm{s}')],description:t('MAIN_AUTO_COLLAPSE_NOTE'),treeTargets:mainTarget('combined','dust').get()[0].treeTargets.filter(x=>x.target.key==='combined|dust:gain')}),
  nova:()=>({lines:[line(peak+'\\ge10^{40}\\quad\\land\\quad\\left(\\log_{10}('+peak+')\\ge'+cap+'\\quad\\lor\\quad'+age('SN_MANUAL_NOVA')+'\\ge300\\,\\mathrm{s}\\right)')],description:t('MAIN_AUTO_NOVA_NOTE'),treeTargets:[{name:t('MAIN_CAP_VALUE'),target:mainCapValue()}]}),
  singularity:()=>({lines:[line(energy+'\\ge1.7976931348623157\\times10^{308}'),sc(label,'MAIN_AFTER_FIRST_SINGULARITY')+':\\quad'+dm+'\\ge0.3\\times'+n('BH_F_DM')+'\\quad\\lor\\quad'+age('BH_UI_SINGULARITY')+'\\ge2\\,\\mathrm{s}'],description:t('MAIN_AUTO_SINGULARITY_NOTE'),treeTargets:[{name:t('BH_F_DMGAIN'),target:mainTarget('combined','dark')}]}),
  feed:()=>({lines:[line(n('BH_F_SPIN')+'<0.999'),sc('MAIN_CORES','BH_UI_FEED')+'=\\left\\lfloor\\min('+n('SN_TERM_CORES')+',0.1\\times'+n('SN_TERM_REWARD')+')\\right\\rfloor'],description:t('MAIN_AUTO_FEED_NOTE'),treeTargets:[{name:t('BH_F_SPIN'),target:mainSpinTarget()},{name:t('SN_TERM_REWARD'),target:mainTarget('combined','cores')}]}),
  burst:()=>({lines:[line(n('BH_UI_RADIATION')+'\\ge30'),sc(label,'ELEMENT_NH_NAME')+':\\quad'+n('BH_UI_RADIATION')+'\\ge1'],description:t('MAIN_AUTO_BURST_NOTE')}),
  genesis:()=>({lines:[n('LATE_AUTO_GENESIS')+':\\quad '+energy+'\\ge'+sc('STAR_ENERGY','LATE_REQUIREMENT')],treeTargets:[{name:t('LATE_REQUIREMENT'),target:mainGenesisRequirement()}]}),
  freeze:()=>({lines:[line(mt('FREEZE_BASE_HOURLY')+'=\\frac{3600\\max(0,'+mt('LATE_RUNG')+'-'+mt('MAIN_FREEZE_REQUIRED')+'+1)}{\\max(60,'+mt('LATE_CYCLE_TIME')+')}'),line(mt('FREEZE_BASE_HOURLY')+'\\ge50')],description:t('MAIN_AUTO_FREEZE_NOTE'),treeTargets:[{name:t('MAIN_FREEZE_REWARD'),target:mainTarget('combined','heat')}]}),
 }[id]();
 return mainDefinition('combined|automation:'+id,title,()=>[{title,mainSectionLabel:id==='freeze'?t('MAIN_AUTO_FREEZE_CANDIDATE'):title,named:true,mainStrict:true,mainAllLines:true,...spec}]);
}
function mainFreezeOriginRetention(){
 const origin=mt('LATE_TOTAL_ORIGIN'),law=mt('LATE_LAW_6'),target=mainTarget('VII','law:6');
 const line=semanticEquation(ref=>origin+'_{'+mt('MAIN_FREEZE_AFTER')+'}='+origin+'_{'+mt('MAIN_FREEZE_BEFORE')+'}\\times '+ref(law,target)+'_{'+mt('LATE_INHERIT')+'}');
 return mainDefinition('combined|freeze:origin-retention',t('LATE_INHERIT'),()=>[{
  title:t('LATE_INHERIT'),named:true,mainStrict:true,
  lines:[line.tex],semanticLines:[line]
 }]);
}
function mainInitialEnergy(){
 const title=t('OR_FORMULA_TERMS_17');
 return mainDefinition('combined|genesis:initial-energy',title,()=>{
  const sources=[
   ...[31,33,34].map(i=>({era:'II',group:'star'+i,name:starName(i)})),
   {era:'V',group:'origin-tree:INHERIT:6',name:t('LATE_INHERIT_6')},
   {era:'V',group:'relic:38',name:t('LATE_RELIC_38')}
  ];
  const line=semanticEquation(ref=>mt('OR_FORMULA_TERMS_17')+'=\\max\\left(10,'+sources.map(x=>ref(mainTex(x.name),mainTarget(x.era,x.group))).join(',')+'\\right)');
  return [{title,named:true,mainStrict:true,mainAllLines:true,lines:[line.tex],semanticLines:[line]}];
 });
}
function mainMassRetention(){
 const title=t('LATE_FORMULA_MASS_INHERIT');
 return mainDefinition('combined|mass:retention',title,()=>{
  const source=(era,group,category,label,rule)=>({era,group,category,title:()=>t(label),rule,effectId:era+'|'+group+'|mass-retention'});
  return [{title,named:true,mainStrict:true,equations:[{
   title,formulaTex:mt('LATE_FORMULA_MASS_INHERIT')+'=(0+\\cdots)\\times '+mainTex(debuffName(3)),sections:[
    {era:'V',items:[source('V','origin-tree:INHERIT:3','LATE_ORIGIN_TREE','LATE_INHERIT_3','+0.75'),source('V','origin-tree:ACCEL:7','LATE_ORIGIN_TREE','LATE_ACCEL_7','+0.05')]},
    {era:'VI',items:[source('VI','combo:0','LATE_COMBINATIONS','DB_PAIR_CONSTANT_0_1','+0.02'),source('VI','combo:2','LATE_COMBINATIONS','DB_PAIR_CONSTANT_2_1','+0.02'),{era:'VI',group:'distortion:3',category:'LATE_DISTORTION',title:()=>debuffName(3),rule:'×1',effectId:'VI|distortion:3|initial-mass-log'}]}
   ]
  }]}];
 });
}
function mainInitialMass(){
 const title=t('MAIN_INITIAL_MASS');
 return mainDefinition('combined|mass:initial',title,()=>{
  const line=semanticEquation(ref=>'\\log_{10}('+mt('MAIN_INITIAL_MASS')+')=\\log_{10}('+mt('MAIN_PREVIOUS_FINAL_MASS')+')\\times '+ref(mt('LATE_FORMULA_MASS_INHERIT'),mainMassRetention()));
  return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
}
// Named aggregate references use the same math-link rendering as equation terms.
function mainReferenceBlock(title,targets){
 const entries=targets.filter(Boolean),lines=entries.map(target=>semanticEquation(ref=>ref(target.referenceTex||mainTex(target.title),target)));
 return {title,named:true,mainStrict:true,mainAllLines:true,lines:lines.map(x=>x.tex),semanticLines:lines,treeTargets:entries.map(target=>({name:target.title,target}))};
}
function mainMechanismDirectory(id,targets){
 const title=t(mainRootLabels[id]);
 return mainDefinition('combined|'+id,title,()=>{
  const blocks=[],references=[];
  for(const target of targets.filter(Boolean)){
   const definitions=target.get();
   // Mechanism equations stay on the page. Only standalone source
   // aggregates are collapsed to the named formula reference.
   if(target.key.startsWith('combined|collection:')||
      (!definitions.some(b=>b.lines?.length)&&definitions.some(b=>b.equations?.length))){
    references.push(target);continue;
   }
   for(const block of definitions)blocks.push({...block,definitionContext:target});
  }
  if(references.length)blocks.push(mainReferenceBlock(title,references));
  return blocks;
 });
}
function mainMechanismFormula(id,label,lines,treeTargets=[]){
 return mainDefinition('combined|mechanism:'+id,t(label),()=>[{title:t(label),named:true,mainStrict:true,mainAllLines:true,lines,treeTargets}]);
}
// Game-defined upgrade properties share one source-sheet construction.
function mainCollectionFormula(id,label,base,sources,additive=false){
 const title=t(label);
 return mainDefinition('combined|collection:'+id,title,()=>{
  const items=sources.map(([era,group,key,scope,effectId,previewTex])=>{
   const target=mainTarget(era,group);if(!target)throw Error('Missing collection source '+era+'|'+group);
   const effects=mainCanonicalEffects(era,group),effect=effectId?effects.find(e=>e.id===effectId):group.startsWith('probe:destination:')?effects[0]:effects.find(e=>e.scope===id||(id==='rare-observation'&&e.scope==='rareObservation')||(id==='relic-luck'&&e.scope==='luck'));
   return {era,group,target,category:target.category,title:()=> (key?t(key):target.title)+(scope?' · '+scope:''),effectId:effect?.id,rule:effect?.rhs||previewTex||'',previewTex:previewTex};
  });
  return [{title,named:true,mainStrict:true,equations:[{title,formulaTex:mt(label)+'='+base+(additive?'+\\cdots':'\\times\\cdots'),sections:pages.map(era=>({era,items:items.filter(x=>x.era===era)})).filter(x=>x.items.length)}]}];
 });
}
function mainObservationTarget(id){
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
 if(id==='extra-relic')return mainTarget('VI','nature:9');
 return null;
}
 function mainDistortionSlots(){
 const title=t('MAIN_DISTORTION_SLOTS');
 return mainDefinition('combined|dist:slots',title,()=>{
  const line=semanticEquation(ref=>mt('MAIN_DISTORTION_SLOTS')+'=2+'+ref(mt('LATE_MULTI_0'),mainTarget('VI','tree:0'))+'+'+ref(mt('LATE_MULTI_4'),mainTarget('VI','tree:4')));
  return [{title,named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]}];
 });
}

// X: a calculation is an equation, while an actual research/type is a locatable source.
// Each RHS reference uses a stable semantic target, not a guessed text match.
function mainVacuumMechanic(id){
 const n=mt, layer=n('FV_LAYER_NUMBER');
 const research=id=>mainTarget('X','research:'+id),mechanic=id=>mainVacuumMechanic(id);
  const depth=ref=>ref(layer,mechanic('depth'));
 const freezeRequired=()=>{const sheets=mainTarget('combined','heat').get()[0].equations,i=sheets.findIndex(x=>x.title===t('MAIN_FREEZE_REQUIRED')),sheet=sheets[i];
  return sheet?mainDefinition('combined|heat|sheet:'+i,sheet.title,()=>[{title:sheet.title,equations:[sheet],mainStrict:true}]):null};
 const atom=id=>n('FV_R_'+id);
 const reference=(ref,id)=>ref(atom(id),research(id));
 const section=(key,builders,description)=> {
  const lines=builders.map(semanticEquation);
  return {title:t(key),named:true,mainStrict:true,mainAllLines:true,lines:lines.map(x=>x.tex),semanticLines:lines,...(description?{description,showDescription:true}:{})};
 };
 const maximum=(key,base,ids)=>[{title:t(key),named:true,mainStrict:true,equations:[{
   title:t(key),formulaTex:n(key)+'=\\max\\left('+[base,...ids.map(atom)].join(',')+'\\right)',
   sections:[{era:'X',items:ids.map(id=>({era:'X',group:'research:'+id,category:'FV_RESEARCH',title:()=>t('FV_R_'+id),previewTex:vacuumResearchValue[id]}))}]
  }]}];
  const defs={
   depth:['FV_LAYER_NUMBER',()=>[section('FV_LAYER_NUMBER',OGFalseVacuumData.depths.map((roman,i)=>()=>layer+'_{\\mathrm{'+roman+'}}='+String(i+1))) ]],
  'generation-reduction':['FV_GENERATION_REDUCTION',()=>maximum('FV_GENERATION_REDUCTION','0',['nucleation1','nucleation2','nucleation3'])],
  'wall-energy':['FV_WALL_ENERGY',()=>maximum('FV_WALL_ENERGY','1',['wall1','wall2','wall3'])],
  'type-index':['FV_TYPES',()=>[section('FV_TYPES',Array.from({length:6},(_,i)=>ref=>ref(n('FV_'+i),mainTarget('X','vacuum:'+i))+'\\;\\longleftrightarrow\\;'+i+'\\quad(3^{'+i+'}='+3**i+')'))]],
  'type-mult':['FV_TYPE_MULT',()=>[section('FV_TYPE_MULT',[ref=>n('FV_TYPE_MULT')+'=3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}\\quad('+n('FV_SINGLE')+')',ref=>n('FV_TYPE_MULT')+'=(3^{'+ref(n('FV_OPTION_A'),mechanic('type-index'))+'}+3^{'+ref(n('FV_OPTION_B'),mechanic('type-index'))+'})\\times '+reference(ref,'collision')+'\\quad('+n('FV_COLLISION_SHORT')+')',()=>n('FV_OPTION_A')+','+n('FV_OPTION_B')+'\\in\\{0,1,2,3,4,5\\}'])]],
  'combo-mult':['FV_COMBO_MULT',()=>[section('FV_COMBO_MULT',[()=>n('FV_COMBO_MULT')+'=1+0.02\\times '+n('FV_COMBO_COUNT'),()=>0+'\\le '+n('FV_COMBO_COUNT')+'\\le\\binom{6}{2}=15'])]],
   energy:['FV_RULE_TITLE',()=>[{...section('FV_RULE_TITLE',[
    ref=>n('FV_ENERGY')+'=100\\times1.2^{'+depth(ref)+'}\\times '+ref(n('FV_TYPE_MULT'),mechanic('type-mult'))+'\\times '+ref(n('FV_WALL_ENERGY'),mechanic('wall-energy'))+'\\times\\left(1+\\frac{\\min(25,'+n('LATE_RUNG')+'-'+ref(n('MAIN_FREEZE_REQUIRED'),freezeRequired())+')}{50}\\right)\\times '+ref(n('FV_COMBO_MULT'),mechanic('combo-mult'))+'\\quad('+layer+'\\ge4)'
   ]),mainSingleLine:true},
    section('FV_CRYSTALS',[
     ref=>n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}=\\begin{cases}'+OGFalseVacuumData.crystalReward.base+',&'+n('STAR_DUST')+'<10^{'+OGFalseVacuumData.crystalReward.thresholdExponent+'}\\\\'+(OGFalseVacuumData.crystalReward.base+OGFalseVacuumData.crystalReward.bonus)+',&'+n('STAR_DUST')+'\\ge10^{'+OGFalseVacuumData.crystalReward.thresholdExponent+'}\\end{cases}\\quad('+depth(ref)+'\\ge2)',
     ()=>n('FV_CRYSTALS')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_CRYSTALS')+'_{'+n('FV_SINGLE')+'}'
    ]),
    section('FV_ASH',[
     ref=>n('FV_ASH')+'_{'+n('FV_SINGLE')+'}=1+\\left\\lfloor\\log_2\\left(1+'+n('FV_NOVA_COUNT')+'_{'+n('LATE_GENESIS')+'}\\right)\\right\\rfloor\\quad('+depth(ref)+'\\ge3)',
     ()=>n('FV_ASH')+'_{'+n('FV_COLLISION_SHORT')+'}=2\\times '+n('FV_ASH')+'_{'+n('FV_SINGLE')+'}'
    ])
   ]],
  base:['FV_BASE_RULES',()=>[
   section('FV_GENERATION_INTERVAL',[ref=>n('FV_GENERATION_INTERVAL')+'=45-'+ref(n('FV_GENERATION_REDUCTION'),mechanic('generation-reduction'))]),
   section('FV_SLOT_COUNT',[ref=>n('FV_SLOT_COUNT')+'=2+'+reference(ref,'reserve','FV_SLOT_COUNT')]),
   section('FV_DURATION',[ref=>n('FV_DURATION')+'=30+'+reference(ref,'memory','FV_DURATION')]),
   section('FV_WARNING_DURATION',[ref=>n('FV_WARNING_DURATION')+'=12+'+reference(ref,'voice','FV_WARNING_DURATION')]),
  ]],
  layers:['FV_LAYER',()=>[
   section('FV_LAYER_STEP',[()=>n('FV_LAYER_STEP')+'=20\\,\\mathrm{s}']),
  ]]
 };
 const def=defs[id];if(!def)return null;
 return {...mainDefinition('X|mechanic:'+id,t(def[0]),def[1]),era:'X',group:'mechanic:'+id};
}
const vacuumResearchValue=Object.freeze({
  nucleation1:'5',nucleation2:'10',nucleation3:'15',
  wall1:'1.25',wall2:'1.25^2',wall3:'1.25^3',
  reserve:'2',memory:'30',voice:'8',collision:'1.25'
 });
 function mainVacuumResearch(id,entry){
  const value=vacuumResearchValue[id],r=OGFalseVacuumData.research.find(x=>x.id===id),title=entry.title;
  const lines=value!=null?[mt('FV_R_'+id)+'='+value]:[];
  const price=mt('SN_TERM_COST')+'_{'+mt('FV_ENERGY')+'}='+r.energy+'\\quad '+mt('SN_TERM_COST')+'_{'+mt('FV_HEAT')+'}='+r.heat;
 return [{title,named:true,mainStrict:true,mainAllLines:true,showDescription:true,description:t('FV_R_EFFECT_'+id),lines:[...lines,price]}];
}
function mainCatalogTarget(id){
 const [era,category]=mainCatalogs[id],title=t(category);
 if(id==='catalog:X:mechanism')return mainMechanismDirectory(id,['energy','base','layers'].map(mainVacuumMechanic));
 return mainDefinition('combined|'+id,title,()=>{
  const items=groups(era).filter(g=>g.category===category),sections=new Map();
  for(const item of items){
   let key=item.optionGroup||category;
   if(id==='catalog:VI:catalog'){const parts=item.id.split(':');key='LATE_CAT_'+(parts.length===4?parts[1]+'_'+parts[2]:parts[1]);}
   if(id==='catalog:VI:probe')key=item.id.startsWith('probe:rank:')?'LATE_PROBE_RANKS':'LATE_PROBE_ROUTE';
   if(!sections.has(key))sections.set(key,[]);
   const target=mainTarget(era,item.id);if(target)sections.get(key).push(target);
  }
  return [...sections].map(([key,targets])=>({title:t(key),mainSectionLabel:sections.size>1?t(key):undefined,mainStrict:true,mainCatalogGrid:['catalog:III:anomalies','catalog:IV:trials','catalog:VI:catalog','catalog:VI:probe','catalog:VII:laws'].includes(id),mainReferences:targets}));
 });
}
function mainTarget(p,g){
 if(p==='X'&&g.startsWith('mechanic:'))return mainVacuumMechanic(g.slice(9));
 if(p==='III'&&g==='snRecordFormula')return mainTarget('combined','cap');
 if(p==='combined'&&mainCatalogs[g])return mainCatalogTarget(g);
  if(p==='combined'&&g==='vacuum-energy')return mainMechanismDirectory(g,[mainVacuumMechanic('energy')]);
 if(p==='combined'&&g==='tier:base')return mainTierBaseTarget();
 if(p==='combined'&&['radiation:half-life','radiation:gain'].includes(g))return mainRadiationProperty(g==='radiation:half-life');
 if(p==='combined'&&g==='spin:speed')return mainSpinSpeed();
 if(p==='combined'&&['phase:active','phase:dormant'].includes(g))return mainPhaseDuration(g==='phase:active');
  if(p==='combined'&&g.startsWith('collection:'))return mainObservationTarget(g.split(':')[1]);
 if(p==='V'&&g==='relic:mechanics')return mainTarget('combined','relic-mechanism');
 if(p==='combined'&&g==='relic-mechanism')return mainMechanismDirectory(g,['relic-max-level','relic-speed','relic-options','relic-luck','extra-relic'].map(mainObservationTarget));
 if(p==='combined'&&g==='observation-mechanism')return mainMechanismDirectory(g,['observation','rare-observation'].map(mainObservationTarget));
 if(p==='III'&&/^element:(Nh|Fl|Mc|Lv|Ts|Og)$/.test(g))return mainTarget('VIII','heavy:'+g.split(':')[1]);
 if(p==='I'&&/^orbit:[0-7]$/.test(g))return mainOrbitTarget(Number(g.split(':')[1]));
 if(p==='I'&&g==='orbConjunctionFormula')return mainTermTarget('conj');
 if(p==='I'&&g==='mechanic:gravity')return mainTermTarget('well');
 if(p==='I'&&g==='mechanic:conjunction')return mainTermTarget('conj');
 if(p==='I'&&g==='mechanic:overdrive')return mainTermTarget('pulse');
 if(p==='V'&&g==='genesis:mechanics')return mainGenesisRequirement();
 if(p==='VII'&&g==='freeze:mechanics')return mainTarget('combined','freeze-mechanism');
 if(p==='VI'&&g==='distortion:overview')return mainTarget('combined','multiverse-mechanism');
 if(p==='combined'&&g==='term:conjSpeed')return mainTermTarget('conj');
 if(p==='combined'&&g==='orbit-mechanism')return mainMechanismDirectory(g,[
  mainTermTarget('frequency'),mainOrbitTierTarget(),mainOrbitPriceTarget()
 ]);
 if(p==='combined'&&g==='collapse-mechanism'){
  const dust=mainTarget('combined','dust').get()[0];
  return mainMechanismDirectory(g,[
   mainMechanismFormula('collapse','OR_COLLAPSE_ACTION',[mt('STAR_ENERGY')+'_{'+mt('OR_COLLAPSE_ACTION')+'}\\ge10^{12}']),
   dust.treeTargets.find(x=>x.name===t('CF_DUST_GAIN'))?.target,
   dust.treeTargets.find(x=>x.target.key==='combined|dust:passive')?.target,mainAutomation('collapse')
  ]);
 }
 if(p==='combined'&&g==='void-mechanism')return mainDefinition('combined|'+g,t(mainRootLabels[g]),()=>{
  const section=(key,target)=>target.get().map((block,i)=>({...block,definitionContext:target,mainSectionLabel:i===0?t(key):undefined}));
  const phases=mainReferenceBlock(t('MAIN_BLACKHOLE_MECHANISM'),[
   mainTermTarget('clock'),mainRefTarget('bh-active',{}),mainRefTarget('bh-sleep',{}),mainTermTarget('power')
  ]);
  return [
   ...section('BH_F_G1',mainTarget('combined','mass')),
   {...phases,mainSectionLabel:t('MAIN_BLACKHOLE_MECHANISM')},
   ...section('BH_F_SPIN',mainSpinTarget()),
   ...section('BH_UI_RADIATION',mainRadiationMechanism()),
   ...['singularity','feed','burst'].flatMap(id=>{const target=mainAutomation(id);return target.get().map(block=>({...block,definitionContext:target}));})
  ];
 });
 if(p==='combined'&&g==='genesis:initial-energy')return mainInitialEnergy();
 if(p==='combined'&&g==='genesis-mechanism')return mainMechanismDirectory(g,[
  mainAutomation('genesis'),mainGenesisRequirement(),mainInitialMass(),mainInitialEnergy(),mainNovaRecord(),mainTarget('V','genesis:bonus')
 ]);
 if(p==='combined'&&g==='multiverse-mechanism')return mainMechanismDirectory(g,[
  mainDistortionSlots(),mainOriginDistortionTarget(),mainScopedDistortionTarget('shards'),mainDistortionSum(),mainConstantEffect(),mainPolishTarget(),mainDistortionRewardTarget()
 ]);
 if(p==='combined'&&g==='freeze-mechanism'){
  const heat=mainTarget('combined','heat').get()[0];
  return mainMechanismDirectory(g,[
   mainAutomation('freeze'),mainFreezeOriginRetention(),...heat.equations.map((sheet,i)=>mainDefinition('combined|heat|sheet:'+i,sheet.title,()=>[{title:sheet.title,equations:[sheet],mainStrict:true}]))
  ]);
 }
 if(p==='combined'&&g==='requirement')return mainGenesisRequirement();
 if(p==='combined'){
  const entry=combinedEntry(g);if(!entry)return null;
  const get=()=>{
   // Game-facing scope names follow the reset mechanism. The actual
   // nova peak counter still needs independent validation.
   const scope={dust:'OR_COLLAPSE_ACTION',cores:'SN_MANUAL_NOVA',dark:'BH_UI_SINGULARITY'}[g];
   const blocks=entry.get().map(b=>scope?({...b,lines:(b.lines||[]).map(l=>l.replaceAll(mt('CF_PEAK_ENERGY'),mainMaxEnergy(scope)))}):b);
   // The main reader presents the game quantity first, rather than the
   // intermediate logarithmic implementation variable.
   if(g==='mass'){
    const mass=mt('BH_UI_MASS');
    return blocks.map(b=>({title:t('BH_UI_MASS'),named:true,mainStrict:true,
     lines:['\\frac{d'+mass+'}{dt}=0.00021\\times '+mass+'\\times '+mt('SN_TIME_FLOW')+'\\times '+mt('BH_F_MBONUS')],
     equations:b.equations||[],treeTargets:[{name:t('SN_TIME_FLOW'),target:mainTermTarget('clock')}]}));
   }
   if(g==='cap')return [...mainNovaRecord().get().map(b=>({...b,definitionContext:mainNovaRecord()})),...mainAutomation('nova').get().map(b=>({...b,definitionContext:mainAutomation('nova')})),...mainChallengeGoal().get().map(b=>({...b,definitionContext:mainChallengeGoal()}))];
   if(g==='clock')return blocks.map(b=>({...b,lines:[mt('BH_F_EFFECTIVE_TIME')+'='+mt('SN_TIME_FLOW')+'\\times'+mt('OR_FORMULA_TERMS_26')],links:[],conditions:[],treeTargets:[{name:t('SN_TIME_FLOW'),target:mainTermTarget('clock')},{name:t('OR_FORMULA_TERMS_26'),target:mainTarget('VI','primordial:veteran')}]}));
   if(g==='term:power'){
    // Power has a global base of 3; the disk level contributes additively.
    // The displayed disk statistic in the game is total power.
    return blocks.map(b=>({...b,lines:[],refs:[],links:[],related:[],mainStrict:true,
     equations:(b.equations||[]).map(sheet=>({...sheet,
      formulaTex:mt('BH_F_POWER')+'\\,('+mt('BH_F_ACTIVE_FLOW')+')=\\max(1,3+\\cdots)',
      sections:sheet.sections.map(sec=>({...sec,items:sec.items.map(item=>{
       if(item.era==='IV'&&item.group==='1')return {...item,target:mainRefTarget('bh-spin',{}),previewTex:'+4\\times '+mt('BH_F_SPIN')};
       if(item.era==='IV'&&item.group==='item:disk')return {...item,title:()=>t('BH_UI_ACCRETION_DISK'),category:'OF_INDEX_BH_UPGRADES',previewTex:mainDiskPower()};
       return item;
      })}))
     }))
    }));
   }
   if(g==='term:frequency'){
    const b=blocks[0],label=mainTex(OGCombinedFormulas.termName('frequency')),S=mainTex(OGCombinedFormulas.termName('revolution')),K=mainTex(OGCombinedFormulas.termName('specificSpeed')),period=mt('OR_FORMULA_TERMS_29');
    const scope='_{'+mt('OR_ORBIT_SHORT')+'}';
    const line=semanticEquation(ref=>label+scope+'=\\frac{'+ref(S,mainTermTarget('revolution'))+'\\times'+ref(K,mainTermTarget('specificSpeed'))+scope+'}{'+ref(period,mainOrbitPeriodsTarget())+scope+'}\\times'+ref(mt('SN_TIME_FLOW'),mainTermTarget('clock')));
    return [{...b,lines:[line.tex],semanticLines:[line],treeTargets:[],termIds:[],links:[],description:undefined}];
   }
   if(g==='term:total'){
    const ids=['production','all','tier','dust','core','mass','conj','specific'],factors=ids.map(id=>id==='production'?mt('MAIN_ENERGY_OUTPUT'):mainTex(OGCombinedFormulas.termName(id)));
    const S=mainTex(OGCombinedFormulas.termName('revolution'));
    const heat=mainTarget('III','anomaly:4'),twilight=mainTarget('IV','item:trial:3'),dim=mainTarget('VI','distortion:1');
    const line=semanticEquation(ref=>{
     const challenge=()=>[ref(mt('SN_A4'),heat)+'_{'+mt('SN_CHALLENGE_PARAMETER')+'}',ref(mt('BH_TRIAL_3'),twilight)+'_{'+mt('SN_CHALLENGE_PARAMETER')+'}',ref(mainTex(debuffName(1)),dim)].join('\\times ');
     const product=factors.map((x,i)=>ref(x,mainTermTarget(ids[i]))+([2,7].includes(i)?'_{'+mainTex(countName(0))+'}':'')).join('\\times ');
     return mt('OR_TOTAL_MULTIPLIER')+'=('+product+')^{'+ref(mt('SN_A4'),heat)+'_{'+mt('SN_ANOMALY_REWARD')+'}\\times '+challenge()+'}\\times '+ref(S,mainTermTarget('revolution'))+'^{'+challenge()+'-1}';
    });
    return [{title:t('OR_TOTAL_MULTIPLIER'),named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
   }
   if(g==='term:tier')return mainOrbitTierTarget().get();
   if(g==='term:dust'||g==='term:core'){
    const b=blocks[0],id=g.slice(5),dust=id==='dust',key=dust?'STAR_DUST':'SN_TERM_CORES';
    const sources=OGCombinedFormulas.energyTerms().find(x=>x.id===id).factorSections.flatMap(sec=>sec.items);
    const label=x=>typeof x.title==='function'?x.title():t(x.title);
    const line=semanticEquation(ref=>mainTex(b.title)+'=(1+'+mt(key)+')^{'+(dust?'0.5':'0.3')+'+'+sources.map(x=>ref(mainTex(label(x)),mainTarget(x.era,x.group))).join('+')+'}');
    return [{title:b.title,named:true,lines:[line.tex],semanticLines:[line],mainStrict:true}];
   }
   if(g==='term:well'){
    const b=blocks[0],items=OGCombinedFormulas.energyTerms().find(x=>x.id==='well').factorSections;
    const title=t('MAIN_WELL_PER_LEVEL'),label=mainTex(title);
    const normal=items.map(sec=>({...sec,items:sec.items.filter(x=>x.condition!=='GAME_ACTIVE')}));
    const sheet={title,base:'0.06',sections:normal},key='combined|term:well|sheet:0';
    const perLevel=mainDefinition(key,title,()=>[{title,equations:[sheet],mainStrict:true}]);
    const lines=[
     semanticEquation(ref=>mainTex(b.title)+'=1+'+ref(mt('SN_A0'),mainTarget('III','anomaly:0'))+'_{'+mt('SN_CHALLENGE_PARAMETER')+'}\\times'+ref(label,perLevel)+'\\times'+mt('OR_FORMULA_TERMS_22')),
     semanticEquation(ref=>mt('MAIN_WELL_PRICE')+'=1000\\times'+ref(mt('OR_FORMULA_TERMS_12'),mainWellPriceGrowth())+'^{'+mt('OR_FORMULA_TERMS_22')+'}')
    ];
    return [{title:b.title,named:true,mainAllLines:true,lines:lines.map(x=>x.tex),semanticLines:lines,mainStrict:true}];
   }
   if(g==='term:conj'||g==='term:conjSpeed'){
    const terms=OGCombinedFormulas.energyTerms(),items=id=>terms.find(x=>x.id===id).factorSections.flatMap(sec=>sec.items);
    const energy=items('conj'),speed=items('conjSpeed');
    const lines=['conj','conjSpeed'].map(id=>semanticEquation(ref=>OGCombinedFormulas.conjunctionActiveLine(id,(label,z)=>ref(label,mainTarget(z.era,z.group)))));
    return [{title:t('OR_SYZYGY'),named:true,mainAllLines:true,
     lines:lines.map(x=>x.tex),semanticLines:lines,
     directRules:[...energy,...speed],mainStrict:true},mainReferenceBlock(t('OR_SYZYGY'),[mainTermTarget('conjCharge'),mainTermTarget('conjDuration')])];
   }
   if(g==='term:overdriveLimit'){
    return blocks.map(b=>({...b,title:t('MAIN_OVERDRIVE_LIMIT'),equations:b.equations.map(e=>({...e,title:t('MAIN_OVERDRIVE_LIMIT')}))}));
   }
   if(g==='term:overdrive'){
    const max=mt('MAIN_OVERDRIVE_LIMIT'),over=mt('OR_FORMULA_OVERDRIVE'),decay=mt('OR_EFFECT_DECAY'),auto=mainTex(OGCombinedFormulas.termName('auto')),step=mt('MAIN_GAME_STEP');
    const star=mainTex(starName(3)),eclipse=mainChallenge('SN_A3','challenge');
    const items=OGCombinedFormulas.energyTerms().find(x=>x.id==='overdrive').factorSections.flatMap(x=>x.items);
    const line=semanticEquation(ref=>over+'_{t+\\Delta t}=1+\\min('+ref(max,mainTermTarget('overdriveLimit'))+',\\max(0,'+over+'_t-1-'+ref(decay,mainTermTarget('overdriveDecay'))+'\\times'+ref(step,mainGameStep())+')+0.02\\times'+ref(star,mainTarget('II','star3'))+'\\times'+ref(auto,mainTermTarget('auto'))+'\\times'+ref(step,mainGameStep())+')\\times'+ref(mt('SN_A3'),mainTarget('III','anomaly:3'))+'_{'+mt('SN_CHALLENGE_PARAMETER')+'}');
    return [{title:t('OR_FORMULA_OVERDRIVE'),named:true,lines:[line.tex],semanticLines:[line],directRules:items.map(x=>x.group==='anomaly:3'?{...x,rule:'×0'}:x),description:t('MAIN_OVERDRIVE_APPROX_NOTE'),mainStrict:true}];
   }
   if(g==='term:mass'){
    const b=blocks[0],title=t('CF_MASS_EFFECT_EXP');
    const line=semanticEquation(ref=>mainTex(b.title)+'='+ref(mt('BH_UI_MASS'),mainTarget('combined','mass'))+'^{'+mainTex(title)+'}');
    return [{...b,lines:[line.tex],semanticLines:[line],treeTargets:[]}];
   }
   if(g==='term:pulse'){
    const pulse=mainTex(OGCombinedFormulas.termName('pulse')),auto=mainTex(OGCombinedFormulas.termName('auto')),touch=mainTex(OGCombinedFormulas.termName('touch'));
    const lines=[
     semanticEquation(ref=>pulse+'=(1+'+ref(auto,mainTermTarget('auto'))+'\\times '+ref(touch,mainTermTarget('touch'))+')\\times '+ref(mt('SN_TIME_FLOW'),mainTermTarget('clock'))),
     semanticEquation(ref=>mt('MAIN_CORE_PULSE')+'_{'+mt('MAIN_MANUAL_CLICK')+'}='+ref(touch,mainTermTarget('touch'))+'\\quad('+mt('MAIN_MANUAL_CLICK_LIMIT')+')')
    ];
    return [{title:t('OR_OVERDRIVE'),named:true,mainAllLines:true,mainStrict:true,lines:lines.map(x=>x.tex),semanticLines:lines},mainReferenceBlock(t('OR_OVERDRIVE'),[{...mainTermTarget('overdrive'),title:t('OR_FORMULA_OVERDRIVE')}])];
   }
   if(g==='term:touch'){
    const b=blocks[0];
    // Avoid a dependency cycle with the total energy/sec root; the passive
    // rate before time-flow conversion is spark count × output × orbit speed.
    const spark=mainTex(countName(0)),total=mt('OR_TOTAL_MULTIPLIER'),speed=mainTex(OGCombinedFormulas.termName('revolution'));
    const line=semanticEquation(ref=>mainTex(b.title)+'=\\max(1,0.005\\times '+ref(spark,mainOrbitTarget(0))+'\\times '+ref(total,mainTermTarget('total'))+'\\times '+ref(speed,mainTermTarget('revolution'))+')');
    return [{...b,lines:[line.tex],semanticLines:[line],treeTargets:[],termIds:[],links:[],mainStrict:true}];
   }

   if(g==='term:production')return blocks.map(b=>({...b,title:t('MAIN_ENERGY_OUTPUT'),equations:(b.equations||[]).map(e=>({...e,title:e.title===t('GAME_ENERGY_PRODUCTION')?t('MAIN_ENERGY_OUTPUT'):e.title}))}));
   if(g==='energy')return blocks.map(b=>{
    const line=semanticEquation(ref=>OGCombinedFormulas.energyLine({
     spark:ref(mainTex(countName(0)),mainOrbitTarget(0)),
     total:ref(mainTex(OGCombinedFormulas.termName('total')),mainTermTarget('total')),
     frequency:ref(mainTex(OGCombinedFormulas.termName('frequency')),mainTermTarget('frequency'))+'_{'+mainTex(countName(0))+'}',
     pulse:ref(mainTex(OGCombinedFormulas.termName('pulse')),mainTermTarget('pulse'))
    }));
    return {...b,mainSingleLine:true,lines:[line.tex],semanticLines:[line],treeTargets:[],termIds:[],links:[],mainStrict:true};
   });
   if(g==='dark'){
    const title=t('MAIN_DARK_MULT'),mult=mainTex(title);
    return blocks.map(b=>{
     const equations=(b.equations||[]).map(sheet=>{
      if(sheet.title!==t('BH_UI_DARK_MATTER_GAIN'))return sheet;
      const sections=sheet.sections.map(sec=>({...sec,items:[...sec.items]}));
      const add=(era,item)=>{let sec=sections.find(x=>x.era===era);if(!sec){sec={era,items:[]};sections.push(sec)}if(!sec.items.some(x=>x.group===item.group))sec.items.unshift(item)};
      add('III',{era:'III',category:'OF_INDEX_ELEMENTS',group:'element:Au',title:()=> 'Au · '+t('ELEMENT_AU_NAME'),rule:()=> '×(1 + '+t('CF_CURRENT_LEVEL')+')'});
      add('IV',{era:'IV',category:'OF_INDEX_BH_RESEARCH1',group:'research:1:6',title:()=>t('BH_R1_6'),rule:()=> '×min(3, 1 + '+t('CF_SINGULARITY_COUNT')+'/10)'});
      sections.sort((a,b)=>pages.indexOf(a.era)-pages.indexOf(b.era));
      return {...sheet,title,sections};
     });
     // At a valid pre-breach singularity the maximum equals the horizon;
     // the logarithmic ratio is already 1. No extra named ratio is needed.
     const lines=[mt('CF_DARK_GAIN')+'=\\left\\lfloor3\\times\\left(\\frac{\\log_{10}('+mainMaxEnergy('BH_UI_SINGULARITY')+')}{\\log_{10}(1.7976931348623157\\times10^{308})}\\right)^3\\times'+mult+'\\right\\rfloor'];
     return {...b,lines,equations,conditions:[],treeTargets:[],description:undefined,mainStrict:true};
    });
   }
   if(g==='dust'){
    const b=blocks[0],passive=b.equations.find(e=>e.title===t('CF_PASSIVE_FRACTION')),reward=b.equations.filter(e=>e!==passive);
    const gain=mainDefinition('combined|dust:gain',t('CF_DUST_GAIN'),()=>[{
     title:t('CF_DUST_GAIN'),named:true,mainStrict:true,
     lines:[b.lines[0].replaceAll(mt('CF_REWARD_MULT'),mainTex(reward[0]?.title||t('CF_REWARD_MULT')))],
     equations:reward
    }]);
    const ratio=mainDefinition('combined|dust:passive',t('LATE_RELIC_EFFECT_passiveDust'),()=>[{
     title:t('LATE_RELIC_EFFECT_passiveDust'),named:true,mainStrict:true,equations:passive?[{...passive,title:t('LATE_RELIC_EFFECT_passiveDust')}]:[]
    }]);
    const line=semanticEquation(ref=>mt('CF_PASSIVE_DUST')+'='+ref(mt('CF_DUST_GAIN'),gain)+'\\times '+ref(mt('LATE_RELIC_EFFECT_passiveDust'),ratio));
    return [{title:t('STAR_DUST'),named:true,mainStrict:true,
     lines:[line.tex],semanticLines:[line],
     treeTargets:[{name:t('CF_DUST_GAIN'),target:gain},{name:t('LATE_RELIC_EFFECT_passiveDust'),target:ratio}]}];
   }
   if(g==='origin'){
    return blocks.map(b=>({...b,description:t('CF_ORIGIN_NOTE'),related:(b.related||[]).filter(r=>r.ref!=='vi-shards'),equations:(b.equations||[]).map(e=>({...e,sections:e.sections.map(sec=>({...sec,items:sec.items.map(item=>item.era==='VI'&&item.group==='shards'?{...item,title:()=>t('MAIN_ORIGIN_DISTORTION_BONUS'),effectScopeLabel:undefined,target:mainOriginDistortionTarget(),previewTex:mainDistortionReward('0.3')}:item)}))})),mainStrict:true}));
   }
   if(g==='shards'){
    const label=t('CF_DIST_LEVEL_SUM');
    return blocks.map(b=>({...b,
     lines:[mainShardReward()],
     equations:[],related:(b.related||[]).filter(r=>r.ref!=='vi-shards'),
     treeTargets:[{name:t('MAIN_SHARD_DISTORTION_BONUS'),target:mainScopedDistortionTarget('shards')}],description:undefined,mainStrict:true}));
   }
   if(g==='heat'){
    return blocks.map(b=>({...b,
     lines:[mt('LATE_HEAT')+'=\\left\\lfloor\\max(0,'+mt('LATE_RUNG')+'-'+mt('MAIN_FREEZE_REQUIRED')+'+1)\\times '+mt('CF_HEAT_GAIN')+'\\right\\rfloor'],
     equations:(b.equations||[]).map(e=>({...e,title:e.title===t('LATE_REQUIRED_RUNG')?t('MAIN_FREEZE_REQUIRED'):e.title===t('LATE_HEAT_PER_RUNG')?t('CF_HEAT_GAIN'):e.title})),
     description:undefined,mainStrict:true}));
   }
   if(g==='cores')return [...blocks.map(b=>({...b,description:undefined,lines:b.lines.filter(l=>!l.startsWith(mt('SN_TERM_REWARD')+'=0\\quad')).map(l=>l.replaceAll(mt('SN_CAP'),mt('MAIN_CAP_VALUE'))),treeTargets:[{name:t('MAIN_CAP_VALUE'),target:mainCapValue()}]})),mainReferenceBlock(t('MAIN_CORES'),[mainNovaRecord()])];

   return blocks;
  };
  return {key:p+'|'+g,title:g==='term:production'?t('MAIN_ENERGY_OUTPUT'):g==='term:overdriveLimit'?t('MAIN_OVERDRIVE_LIMIT'):mainRootLabels[g]?t(mainRootLabels[g]):entry.title,era:p,group:g,get};
 }
 const entry=groups(p).find(x=>x.id===g);if(!entry)return null;
 const get=()=>{
  if(p==='X'&&g.startsWith('research:'))return mainVacuumResearch(g.slice(9),entry);
  const blocks=entry.get();
  if(p==='III'&&/^anomaly:[0-7]$/.test(g)){
   const i=Number(g.split(':')[1]),goal=mainChallengeGoal();
   return [...blocks.map(b=>({...b,note:undefined,
    lines:(b.lines||[]).map(l=>l.startsWith(mt('SN_CHALLENGE_TARGET_ENERGY')+'=')?mt('MAIN_CHALLENGE_INITIAL_EXP')+'='+SupernovaModel.goals[i]:l)
   })),{title:goal.title,named:true,mainStrict:true,lines:[mt('SN_CHALLENGE_TARGET_ENERGY')],treeTargets:[{name:goal.title,target:goal}]}];
  }

  if(p==='IV'&&g==='1')return blocks.map(b=>{
   const rows=(b.lines||[]).map((line,i)=>({line,ref:b.refs?.[i]})).filter(x=>x.ref!=='bh-power');
   return {...b,lines:rows.map(x=>x.line),refs:rows.map(x=>x.ref),treeTargets:[...(b.treeTargets||[]),{name:t('BH_F_POWER'),target:mainTermTarget('power')}]};
  });

  if(p==='IV'&&g==='2')return blocks.map(b=>{
   const rows=(b.lines||[]).map((line,i)=>({line,ref:b.refs?.[i]})).filter(x=>x.ref!=='bh-swallowed').map(x=>x.ref==='bh-spin'?{...x,line:mainSpinTarget().get()[0].lines[0]}:x);
   return {...b,lines:rows.map(x=>x.line),refs:rows.map(x=>x.ref)};
  });
  if(p==='V'&&/^relic-set:\d+$/.test(g)){
   const i=Number(g.split(':')[1]),effects=mainCanonicalEffects(p,g);
   const lines=OGRelicEffects.sets()[i].map(([effect,observed,base],j)=>{
    const head=mainTex(entry.title)+'_{'+mt('LATE_RELIC_EFFECT_'+effect)+'}';
    const record=effects.find(e=>e.scope==='set:'+j+':'+effect);
    return (record?record.lhs+'='+record.rhs:head+'\\quad'+mainTex(observed))+'\\quad('+2*(j+1)+'\\, '+mt('MAIN_SET_PIECES')+')';
   });
   return [{title:entry.title,named:true,mainStrict:true,mainAllLines:true,lines,effectIds:effects.map(e=>e.id),
    treeTargets:[{name:t('LATE_EXPLORE_5'),target:mainTarget('V','origin-tree:EXPLORE:5')}]}];
  }
  const canonical=mainCanonicalEffects(p,g);
  if(canonical.length&&!(p==='VI'&&/^distortion:[0-7]$/.test(g))&&!(p==='V'&&g==='genesis:bonus')){
   const constant=p==='VI'&&/^constant:[0-7]$/.test(g),veteran=p==='VI'&&g==='primordial:veteran';
   return [{...blocks[0],title:entry.title,named:true,mainAllLines:true,mainStrict:true,
    ...(constant||veteran||p==='V'&&g==='relic:39'?{description:undefined}:{}),
    ...(veteran?{note:undefined,related:[]}:{}),
    lines:canonical.map(e=>e.lhs+'='+e.rhs),effectIds:canonical.map(e=>e.id),refs:[],
    ...(p==='X'&&g.startsWith('vacuum:')?{treeTargets:[{name:t('FV_LAYER_NUMBER'),target:mainVacuumMechanic('depth')}]}:{}),
     ...(constant?{treeTargets:[{name:t('MAIN_CONSTANT_EFFECT'),target:mainConstantEffect()}]}:{}),
    ...(p==='V'&&g.startsWith('relic-set:')?{treeTargets:[{name:t('LATE_EXPLORE_5'),target:mainTarget('V','origin-tree:EXPLORE:5')}]}:{})}];
  }
  if(p==='VIII'&&/^heavy:(Nh|Fl|Mc|Lv|Ts|Og)$/.test(g))return [{...OGNovaFormulas.heavyDetail(g.split(':')[1]),mainAllLines:true,mainStrict:true,showDescription:true}];
  if(p==='VI'&&/^distortion:[0-7]$/.test(g))return [{...mainDistortionDetail(Number(g.split(':')[1])),effectIds:canonical.map(e=>e.id)}];
  if(p==='VI'&&g==='shards')return [
   ...mainOriginDistortionTarget().get(),...mainScopedDistortionTarget('shards').get(),
   {title:entry.title,named:true,mainStrict:true,lines:[mainShardReward()],treeTargets:[{name:t('MAIN_SHARD_DISTORTION_BONUS'),target:mainScopedDistortionTarget('shards')}]}
  ];
  if(p==='IV'&&g==='item:disk')return blocks.map(b=>({...b,lines:[mt('BH_UI_ACCRETION_DISK')+'_{'+mt('MAIN_BH_POWER_BONUS')+'}='+mainDiskPower(),...(b.lines||[]).filter(l=>l.startsWith(mt('SN_TERM_COST')+'='))],named:true,mainStrict:true,related:[]}));
  if(p==='V'&&g==='genesis:bonus'){
   const cumulative=mainDefinition('combined|origin:cumulative',t('LATE_TOTAL_ORIGIN'),()=>{
    const reward=mainTarget('combined','origin'),freeze=mainFreezeOriginRetention();
    const line=semanticEquation(ref=>OGGenesisFormulas.cumulativeOriginLine(ref(mt('CF_ORIGIN_REWARD'),reward)));
    const reset=semanticEquation(ref=>ref(mt('LATE_FREEZE'),freeze));
    return [{title:t('LATE_TOTAL_ORIGIN'),named:true,mainStrict:true,lines:[line.tex],semanticLines:[line]},
     {title:t('LATE_FREEZE'),named:true,mainStrict:true,lines:[reset.tex],semanticLines:[reset]}];
   });
   const lines=['all-orbits','time-flow'].map(scope=>semanticEquation(ref=>OGGenesisFormulas.bonusLine(scope,ref(mt('LATE_TOTAL_ORIGIN'),cumulative))));
   return [{title:t('LATE_FORMULA_GENESIS_BONUS'),named:true,mainAllLines:true,mainStrict:true,
    lines:lines.map(x=>x.tex),semanticLines:lines,
    effectIds:mainCanonicalEffects(p,g).map(e=>e.id)}];
  }
  if(p==='II'&&g==='star36')return blocks.map(b=>({...b,lines:(b.lines||[]).map(l=>l.replaceAll(mt('SN_RECORD'),mt('MAIN_NOVA_RECORD_EXP'))),treeTargets:[...(b.treeTargets||[]),{name:t('MAIN_NOVA_RECORD_EXP'),target:mainNovaRecord()}]}));
  if(p==='II'&&g==='star16')return [{title:entry.title,named:true,mainStrict:true,lines:[mainTex(entry.title)+'_{'+mt('MAIN_ENERGY_OUTPUT')+'}=\\min(10,1+'+mt('MAIN_WIND_MINUTES')+')']}];
  if(p==='III'&&g.startsWith('element:')){
   const symbol=g.split(':')[1];
   if(symbol==='Cu')return blocks.map(b=>({...b,lines:(b.lines||[]).map(l=>mainElementTex(symbol,l.replace(/\\min\(5,([^)]*)\)/g,'$1')))}));
   if(symbol==='Au'||symbol==='Al'){
    const gold=symbol==='Au',key=gold?'MAIN_DARK_MULT':'SN_ORBIT_COST_GROWTH';
    return blocks.map(b=>({...b,named:true,lines:[mainTex(t('ELEMENT_'+symbol.toUpperCase()+'_NAME'))+'_{'+mt(key)+'}='+(gold?'1+':'1-0.01\\times ')+mainElementLevel(symbol),...(b.lines||[]).filter(l=>l.startsWith(mt('SN_TERM_COST')+'=')).map(l=>mainElementTex(symbol,l))],related:[],mainStrict:true}));
   }
   return blocks.map(b=>({...b,lines:(b.lines||[]).map(l=>mainElementTex(symbol,l.replaceAll(mt('SN_RECORD'),mt('MAIN_NOVA_RECORD_EXP')))),treeTargets:[...(b.treeTargets||[]),...(symbol==='Ni'?[{name:t('MAIN_NOVA_RECORD_EXP'),target:mainNovaRecord()}]:[])]}));
  }

  return blocks;
 };
 return {key:p+'|'+g,title:entry.title,era:p,group:g,category:entry.category,locate:entry.locate,get};
}
function mainTermTarget(id){
 if(id==='conjSpeed'||id==='conj'){const target=mainTarget('combined','term:conj');return {...target,title:t('OR_SYZYGY')};}
 if(id==='clock'){
  const full=mainTarget('combined','clock');if(!full)return null;
  return {key:'combined|clock:flow',title:t('SN_TIME_FLOW'),era:'combined',group:'clock:flow',get:()=>full.get().map(b=>({title:t('SN_TIME_FLOW'),equations:b.equations.filter(x=>x.title===t('SN_TIME_FLOW'))}))};
 }
 return mainTarget('combined','term:'+id);
}
function mainRefTarget(ref,context){
 const syzygyRefs={'conj-speed':'conj','conj-energy':'conj','conj-charge':'conjCharge','conj-duration':'conjDuration'};
 if(syzygyRefs[ref])return mainTermTarget(syzygyRefs[ref]);
 if(ref==='bh-spin'||ref==='bh-swallowed')return mainSpinTarget();
 if(ref==='bh-spin-speed')return mainSpinSpeed();
 if(ref==='bh-half-life'||ref==='bh-radiation-gain')return mainRadiationProperty(ref==='bh-half-life');
 if(ref==='tier-base')return mainTierBaseTarget();
  if(ref==='bh-active'||ref==='bh-sleep')return mainPhaseDuration(ref==='bh-active');
 if(ref==='genesis-bonus')return mainTarget('V','genesis:bonus');
 const target=resolveReference(ref,context);if(!target)return null;
 // Canonical references to game effects expand their single combined definition.
 const terms={'total-rate':'energy','source-total':'term:total','orbit-speed':'term:revolution','well-factor':'term:well','touch-energy':'term:touch','overdrive-factor':'term:overdrive','energy-dust':'term:dust','nova-core-boost':'term:core','bh-mass-effect':'term:mass','time-flow':'clock','bh-power':'term:power','bh-mass-growth':'mass','nova-reward':'cores','nova-reward-factor':'cores','nova-cap-growth':'cap','bh-dm-gain':'dark','bh-origin-gain':'origin'};
 if(ref==='time-flow')return mainTermTarget('clock');
 if(ref==='nova-record')return mainNovaRecord();
 if(ref==='nova-cap')return mainCapValue();
 if(ref==='nova-cap-growth')return mainCapRate();
 if(ref==='nova-reserve')return mainCapReserve();
 if(terms[ref])return mainTarget('combined',terms[ref]);
 // A reference can select one line from a larger source block rather than repeat all of it.
 const result=mainTarget(target.page,target.group);if(!result)return null;
 if(mainIsGameSource(result))return result;
 const entry=result.get;
 return {...result,key:result.key+'#'+ref,get:()=>entry().map(b=>{
  const i=(b.refs||[]).indexOf(ref);
  return i<0?b:{...b,lines:[b.lines?.[i]].filter(Boolean),refs:[ref]};
 })};
}
function canMainLocate(target){
 const {era:p,group:g}=target;
 return !!target.locate||p==='VI'&&/^(constant:|combo:|distortion:\d|object:|tree:|nature:|probe:(?:rank:|destination:)|catalog:|primordial:veteran)/.test(g)||p==='VII'&&g.startsWith('law:')||p==='VIII'&&/^heavy:[A-Z]/.test(g)||p==='IX'&&/^crown:(reward|stage):/.test(g)||p==='III'&&g.startsWith('milestone-');
}
function mainIsGameSource(target){
 if(!target||!pages.includes(target.era))return false;
  if(target.era==='X')return canMainLocate(target);
 return canMainLocate(target)||!!target.category&&!['OF_MENU_COMMON','LATE_COMMON_MECHANICS'].includes(target.category);
}
function mainSourcePreview(target,role){
 // Only use a value that can be attributed to the actual item and role.
 // Several legacy blocks already use named TeX even with named:false.
 const blocks=target.get(),labels=new Set([mainTex(target.title),...blocks.map(b=>mainTex(b.title))]);
 const roleTex=role==='GAME_ACTIVE'?mt('SN_CHALLENGE_PARAMETER'):role==='GAME_COMPLETED'?mt('SN_ANOMALY_REWARD'):'';
 const lines=blocks.flatMap(b=>b.lines||[]).filter(l=>!l.includes(mt('OF_OUTSIDE_CHALLENGE')));
 const own=lines.filter(l=>l.includes('=')&&[...labels].some(label=>l.startsWith(label+'_{')||l.startsWith('{'+label+'_{')||l.startsWith(label+'=')));
 const values=own.filter(l=>!roleTex||l.split('=')[0].includes(roleTex)).map(l=>l.slice(l.indexOf('=')+1));
 if(values.length===1)return values[0];
 // Do not select a random effect from a multi-effect item.
 return '';
}
function mainItemTarget(kind,value,context){
 if(kind==='ref')return mainRefTarget(value,context);
 if(kind==='orbit')return mainOrbitTarget(Number(value));const target=locateTarget(kind,value);return target?mainTarget(target.page,target.group):null;
}

return {mainTex,mt,orbitText,countName,rateName,frequencyName,settlementName,turnName,turnsName,mainDefinition,mainGameStep,mainChallenge,mainHeatReward,mainHeatChallenge,mainTwilight,mainEffects,mainChallengeTargets,mainOrbitPriceTable,mainOrbitPriceTarget,mainOrbitPeriodsTarget,mainTierBaseTarget,mainOrbitTierTarget,mainOrbitTarget,mainCapRate,mainCapAccumulated,mainCapReserve,mainCapValue,mainElementLevel,mainElementTex,mainMaxEnergy,mainDiskPower,mainDistortionFactor,mainDistortionDetail,mainDistortionSum,mainDistortionReward,mainShardReward,mainDistortionRewardSheet,mainDistortionRewardTarget,mainOriginDistortionTarget,mainNovaRecord,mainWellPriceGrowth,mainVeteranRhs,mainConstantBase,mainCanonicalEffects,mainResolveEffect,mainConstantEffect,mainPolishTarget,mainGenesisRequirement,mainTarget,mainTermTarget,mainRefTarget,mainItemTarget,canMainLocate,mainIsGameSource,mainSourcePreview};
}
globalThis.OGMainFormulaDefinitions=Object.freeze({create});
})();
