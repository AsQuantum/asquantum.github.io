/* Registered item definitions derived from the single stable effect catalogue.
 * This script runs after the game catalogues are loaded. No simulation access. */
(function(){
'use strict';
const R=OGFormulaModules;
const existing=new Set(R.definitionSpecs().map(x=>x.key));
function operand(api,line,label,key){
 const at=line.indexOf('='),token=api.tex(t(label));
 if(at<0||!line.slice(at+1).includes(token))return line;
 return api.semantic(ref=>line.slice(0,at+1)+line.slice(at+1).replaceAll(token,()=>ref(token,api.ref(key))));
}
for(const era of ['V','VI','VII','X']){
 const entries=era==='V'?OGGenesisFormulas.groups():OGCombinedFormulas.eraGroups(era);
 for(const entry of entries){
  const group=entry.id,key=era+'|'+group;
  if(existing.has(key)||!OGFormulaEffects.get(era,group).length)continue;
  R.registerDefinition({key,factory:api=>{
   const e=api.catalog(era).find(x=>x.id===group),title=e.title,category=e.category;
   const set=era==='V'&&group.startsWith('relic-set:'),constant=era==='VI'&&group.startsWith('constant:'),veteran=key==='VI|primordial:veteran',vacuum=era==='X'&&group.startsWith('vacuum:');
   return {...api.item({era,group,title,category,get:()=>{
    const effects=api.effects(era,group),base=e.get()[0],lines=set?base.lines:effects.map(x=>x.lhs+(x.relation??'=')+x.rhs);
    const link=constant?['MAIN_CONSTANT_EFFECT','combined|constant:power']:set?['LATE_EXPLORE_5','V|origin-tree:EXPLORE:5']:null;
    const rows=lines.map((l,i)=>{
     const effect=effects[i],attr=effect&&!veteran?OGFormulaNotation.effectAttribute(api,effect):null;
     if(attr){
      const {lhs,rhs,op,target}=attr,token=link?api.tex(t(link[0])):null;
      return api.semantic(ref=>ref(lhs,target)+op+(token?rhs.replaceAll(token,()=>ref(token,api.ref(link[1]))):rhs));
     }
     return OGFormulaNotation.itemInline(api,link?operand(api,l,...link):l,base.related||[],key);
    });
    return [api.equationBlock({title,lines:rows,effectIds:effects.map(x=>x.id),
     description:set||constant||veteran||key==='V|relic:39'?undefined:base.description,
     showDescription:false,note:veteran||set?undefined:base.note,related:rows.length?[]:base.related,
     links:link?[{name:t(link[0]),target:api.ref(link[1])}]:[]
    })];
   }}),locate:e.locate};
  }});
 }
}
})();
