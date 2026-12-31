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
