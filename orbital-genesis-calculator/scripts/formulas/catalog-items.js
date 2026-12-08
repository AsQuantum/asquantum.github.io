/* Catalog item definitions. No renderer-side equation rewriting. */
(function(){
'use strict';
const R=OGFormulaModules,prepare=OGFormulaNotation.prepare;
function explicitOperand(api,line,label,key){
 const token=api.tex(t(label)),eq=line.indexOf('=');
 if(eq<0||!line.slice(eq+1).includes(token))return line;
 return api.semantic(ref=>line.slice(0,eq+1)+line.slice(eq+1).replaceAll(token,()=>ref(token,api.ref(key))));
}
function register(era,group,extra={}){
 const key=era+'|'+group;
 R.registerDefinition({key,factory:api=>{
  const e=api.catalog(era).find(x=>x.id===group),title=e.title,category=e.category;
  return {...api.item({era,group,title,category,get:()=>{
   const blocks=e.get().map(base=>{
    const rows=(base.lines||[]).map((line,i)=>({line:prepare(line,base.named!==false,base.orbit??null),ref:base.refs?.[i]})).filter(x=>x.line!==null);
    const links=(extra.operands||[]).map(([label,key])=>({name:t(label),target:api.ref(key)}));
    const lines=rows.map(x=>extra.operands?.length?explicitOperand(api,x.line,...extra.operands[0]):x.line);
    return api.equationBlock({title:base.title||title,lines,refs:rows.map(x=>x.ref),description:base.description,
     showDescription:!!extra.showDescription||!!base.showDescription,sectionLabel:base.mainSectionLabel,
     related:extra.hideRelated?[]:base.related||[],note:extra.challenge?undefined:base.note,links});
   });
   if(extra.challenge)blocks.push(api.references(t('SN_CHALLENGE_TARGET_ENERGY'),[api.ref('combined|challenge:goal')]));
   return blocks;
  }}),locate:e.locate};
 }});
}
for(let i=0;i<10;i++)register('I','upgrade:'+i);
for(let i=0;i<37;i++)register('II','star'+i,i===36?{operands:[['MAIN_NOVA_RECORD_EXP','combined|nova-record']]}:i===16?{hideRelated:true}:{});
for(const key of OGOrbitalFormulas.constellationKeys)register('II','group:'+key);
for(const e of OG_NOVA_ELEMENTS){
 if(e.category==='late')continue;
 register('III','element:'+e.symbol,e.symbol==='Ne'?{operands:[['SN_TERM_ACH','combined|achievement:count']]}:e.symbol==='Ni'?{operands:[['MAIN_NOVA_RECORD_EXP','combined|nova-record']]}:['Au','Al'].includes(e.symbol)?{hideRelated:true}:{});
}
for(let i=0;i<8;i++)register('III','anomaly:'+i,{challenge:true});
for(const exp of SupernovaModel.milestones)register('III','milestone-'+exp);
for(const symbol of ['Nh','Fl','Mc','Lv','Ts','Og']){
 register('VIII','heavy:'+symbol,{showDescription:true});
 R.registerAlias({key:'III|element:'+symbol,target:'VIII|heavy:'+symbol});
}

// Remaining locatable items: all use the same item contract. A pre-existing
// canonical effect registration takes precedence over a plain item provider.
const existing=new Set(R.definitionSpecs().map(d=>d.key));
for(const [era,entries] of [
 ['IV',ogBlackholeFormulaGroups()],
 ['V',OGGenesisFormulas.groups()],
 ...['VI','VII','IX','X'].map(era=>[era,OGCombinedFormulas.eraGroups(era)])
]){
 for(const e of entries){
  if(!e.category||['OF_MENU_COMMON','LATE_COMMON_MECHANICS','FV_MECHANISM'].includes(e.category))continue;
  if(existing.has(era+'|'+e.id))continue;
  register(era,e.id);
 }
}
})();
