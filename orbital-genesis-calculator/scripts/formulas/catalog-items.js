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
    const parent=era==='III'&&group.startsWith('element:')?OGSupernovaProgression.elementRequirements(group.slice(8)).prerequisite:null;
    const parentElement=parent&&OG_NOVA_ELEMENTS.find(e=>e.symbol===parent);
    const parentToken=parentElement?api.tex(t(parentElement.nameKey)+' ('+parent+') Lv'):null;
    const unlockPrefix=api.tex(t('SN_ELEMENT_UNLOCK_CONDITION'))+'=';
    const inline=rows.map(x=>OGFormulaNotation.itemInline(api,x.line,base.related||[],key,[
     ...(extra.operands||[]).map(([label,key])=>[api.tex(t(label)),key]),
     ...(parentToken&&x.line.startsWith(unlockPrefix)?[[parentToken,'III|element:'+parent]]:[])
    ]));
    return api.equationBlock({title:base.title||title,lines:inline,refs:rows.map(x=>x.ref),description:base.description,
     showDescription:!!extra.showDescription||!!base.showDescription,sectionLabel:base.mainSectionLabel,
     related:extra.hideRelated||inline.length?[]:base.related||[],note:extra.challenge?undefined:base.note,links});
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
for(let i=0;i<8;i++){
 if(i!==4){register('III','anomaly:'+i,{challenge:true});continue;}
 R.registerDefinition({key:'III|anomaly:4',factory:api=>{
  const e=api.catalog('III').find(x=>x.id==='anomaly:4'),title=e.title,n=k=>api.tex(t(k));
  const name=api.tex(title),rule=name+'_{'+n('SN_CHALLENGE_PARAMETER')+'}',reward=name+'_{'+n('SN_ANOMALY_REWARD')+'}';
  const orbit=ref=>ref(n('SN_ORBIT_PRODUCTION_MULTIPLIER'),api.ref('combined|term:orbit-multiplier'))+'_{'+n('OR_ORBIT_SHORT')+'}';
  const energy=ref=>ref(n('OR_TOTAL_MULTIPLIER'),api.ref('combined|term:total'))+'_{'+api.tex(orbitName(0))+'}';
  return {...api.item({era:'III',group:'anomaly:4',title,category:e.category,get:()=>[
   api.equationBlock({title,lines:[
    rule+'=0.75',api.semantic(ref=>orbit(ref)+'\\mapsto ('+orbit(ref)+')^{'+rule+'}'),
    reward+'=1.05',api.semantic(ref=>energy(ref)+'\\mapsto ('+energy(ref)+')^{'+reward+'}')
   ]}),
   api.references(t('SN_CHALLENGE_TARGET_ENERGY'),[api.ref('combined|challenge:goal')])
  ]}),locate:e.locate};
 }});
}

for(const exp of SupernovaModel.milestones)register('III','milestone-'+exp);
for(const symbol of ['Nh','Fl','Mc','Lv','Ts','Og']){
 register('VIII','heavy:'+symbol,{showDescription:true});
 R.registerAlias({key:'III|element:'+symbol,target:'VIII|heavy:'+symbol});
}

// IV trials author their semantic operand links at the source.
for(let i=0;i<5;i++){
 const group='item:trial:'+i,key='IV|'+group;
 R.registerDefinition({key,factory:api=>{
  const e=api.catalog('IV').find(x=>x.id===group),title=e.title,category=e.category;
  return {...api.item({era:'IV',group,title,category,get:()=>{
   const lines=OGBlackholeFormulas.trialEquations(i).filter(build=>prepare(build(value=>value),true)!=null).map(build=>api.semantic(ref=>build((value,key)=>ref(value,api.ref(key)))));
   const rec=OGBlackholeFormulas.trialRecommendation(i);
   return [api.equationBlock({title,lines}),api.equationBlock({title:rec.title,sectionLabel:rec.mainSectionLabel,lines:rec.lines,showDescription:false})];
  }}),locate:e.locate};
 }});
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
  register(era,e.id,era==='IV'&&e.id.startsWith('item:trial:')?{hideRelated:true}:{});
 }
}
})();
