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
