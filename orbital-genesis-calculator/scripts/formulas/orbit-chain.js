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
 const source=(era,group,category,label,previewTex,condition)=>api.source({era,group,category,title:()=>t(label),rule:previewTex.startsWith('-')?'': '×'+previewTex,previewTex,condition});
 return api.definition('orbit-growth',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'SN_ORBIT_COST_GROWTH')+s+'='+ref(n(api,'MAIN_INITIAL_ORBIT_GROWTH'),api.ref('orbit-table|MAIN_INITIAL_ORBIT_GROWTH'))+s+'^{\\max(0.3,(1-0.01\\times '+ref(n(api,'ELEMENT_AL_NAME'),api.ref('III|element:Al'))+'_{'+n(api,'CF_CURRENT_LEVEL')+'}-0.05\\times ['+ref(n(api,'SN_A2'),api.ref('III|anomaly:2'))+'_{'+n(api,'GAME_COMPLETED')+'}]+0.05\\times '+ref(api.tex(debuffName(0)),api.ref('VI|distortion:0'))+'_{'+n(api,'CF_CURRENT_LEVEL')+'})\\times(1+['+ref(n(api,'SN_A2'),api.ref('III|anomaly:2'))+'_{'+n(api,'GAME_ACTIVE')+'}]))}')
 ],sheets:[api.sourceSheet({items:[
  source('III','element:Al','OF_INDEX_ELEMENTS','ELEMENT_AL_NAME','-0.01\\times '+n(api,'CF_CURRENT_LEVEL')),
  source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','2','GAME_ACTIVE'),
  source('III','anomaly:2','OF_INDEX_ANOMALIES','SN_A2','-0.05','GAME_COMPLETED'),
  api.source({era:'VI',group:'distortion:0',category:'LATE_DISTORTION',title:()=>debuffName(0),rule:'+',previewTex:'0.05\\times '+n(api,'CF_CURRENT_LEVEL')})
 ]})]})]);
});
define('orbit-price',api=>{
 const title=t('MAIN_ORBIT_UPGRADE_PRICE'),s=scope(api);
 return api.definition('orbit-price',title,()=>[api.equationBlock({title,lines:[
  api.semantic(ref=>n(api,'MAIN_ORBIT_UPGRADE_PRICE')+s+'='+ref(n(api,'MAIN_INITIAL_ORBIT_PRICE'),api.ref('orbit-table|MAIN_INITIAL_ORBIT_PRICE'))+s+'\\times '+ref(n(api,'SN_ORBIT_COST_GROWTH'),api.ref('orbit-growth'))+s+'^{'+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s+'}'),
  api.semantic(ref=>n(api,'STAR_ENERGY')+'_{'+n(api,'OR_BUY')+','+n(api,'OR_ORBIT_SHORT')+'}='+n(api,'MAIN_ORBIT_UPGRADE_PRICE')+s+'\\times \\frac{'+ref(n(api,'SN_ORBIT_COST_GROWTH'),api.ref('orbit-growth'))+s+'^{\\Delta '+n(api,'MAIN_ORBIT_PURCHASE_COUNT')+s+'}-1}{'+ref(n(api,'SN_ORBIT_COST_GROWTH'),api.ref('orbit-growth'))+s+'-1}')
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
