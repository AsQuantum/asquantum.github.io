/* X mechanism and research definitions. All internal references use stable keys. */
(function(){
'use strict';
const researchValues=Object.freeze({
  nucleation1:'5',nucleation2:'10',nucleation3:'15',
  wall1:'1.25',wall2:'1.25^2',wall3:'1.25^3',
  reserve:'2',memory:'30',voice:'8',collision:'1.25'
 });
function mechanicDefinition(id,api){
 const n=k=>api.tex(t(k)), layer=n('FV_LAYER_NUMBER');
 const research=id=>api.ref('X|research:'+id),mechanic=id=>api.ref('X|mechanic:'+id);
  const depth=ref=>ref(layer,mechanic('depth'));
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
   depth:['FV_LAYER_NUMBER',()=>[section('FV_LAYER_NUMBER',OGFalseVacuumData.depths.map((roman,i)=>()=>layer+'_{\\mathrm{'+roman+'}}='+String(i+1))) ]],
  'generation-reduction':['FV_GENERATION_REDUCTION',()=>maximum('FV_GENERATION_REDUCTION','0',['nucleation1','nucleation2','nucleation3'])],
  'wall-energy':['FV_WALL_ENERGY',()=>maximum('FV_WALL_ENERGY','1',['wall1','wall2','wall3'])],
  'type-index':['FV_TYPES',()=>[section('FV_TYPES',Array.from({length:6},(_,i)=>ref=>ref(n('FV_'+i),api.ref('X|vacuum:'+i))+'\\;\\longleftrightarrow\\;'+i+'\\quad(3^{'+i+'}='+3**i+')'))]],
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

for(const id of ['depth','generation-reduction','wall-energy','type-index','type-mult','combo-mult','energy','base','layers']){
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
