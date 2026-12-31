/* Public, DOM-free formula definition contract. Legacy definitions remain readable. */
(function(root){
'use strict';
const eraOrder=Object.freeze(['A','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']);
const tex=x=>'\\text{'+String(x).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
function requireString(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError('Missing '+label);return value;}
function definition(key,title,get){
 requireString(key,'formula key');requireString(title,'formula title');
 if(typeof get!=='function')throw new TypeError('Formula get must be a function: '+key);
 return {key,title,era:'combined',group:key,get};
}
function semantic(build){
 const targets=[],plain=build(value=>value),linkedTex=build((value,target)=>{
  if(!target)return value;
  requireString(target.key,'reference key');
  const index=targets.push(target)-1;
  return '\\htmlClass{og-semantic-ref-'+index+'}{'+value+'}';
 });
 return {tex:plain,linkedTex,targets};
}
function references(title,targets){
 const entries=targets.filter(Boolean),lines=entries.map(target=>semantic(ref=>ref(target.referenceTex||tex(target.title),target)));
 return {title,named:true,mainStrict:true,mainAllLines:true,formulaSchema:1,lines:lines.map(x=>x.tex),semanticLines:lines,treeTargets:entries.map(target=>({name:target.title,target}))};
}
// All source groups use the same stable order. Do not deduplicate rows:
// one item can have several distinct effects or activation conditions.
function sections(groups,order=eraOrder){
 const byEra=new Map();
 for(const {era,items} of groups||[]){if(!byEra.has(era))byEra.set(era,[]);byEra.get(era).push(...items);}
 const rank=era=>order.includes(era)?order.indexOf(era):order.length;
 return [...byEra].sort(([a],[b])=>rank(a)-rank(b)).filter(([,items])=>items.length).map(([era,items])=>({era,items}));
}
function source(spec){
 const {era,group,category,title,rule,previewTex}=spec;
 requireString(era,'source era');requireString(group,'source group');
 if(category!=null&&typeof category!=='string')throw new TypeError('Invalid source category');
 if(typeof title!=='string'&&typeof title!=='function')throw new TypeError('Invalid source title: '+group);
 if(rule==null&&previewTex==null)throw new TypeError('Missing source rule: '+group);
 if(spec.target&&typeof spec.target.get!=='function')throw new TypeError('Invalid source target: '+group);
 if(spec.formulaSource!==undefined&&spec.formulaSource!==1)throw new TypeError('Legacy source records are no longer supported');
 return {...spec,formulaSource:1};
}
function sourceSheet({title='',formulaTex,base,items,sections:groups,placement='inline',...rest}){
 if(!['inline','reference'].includes(placement))throw new TypeError('Invalid source sheet placement');
 if(placement==='reference')requireString(title,'referenced source sheet title');
 if(items&&groups)throw new TypeError('Use either items or sections');
 const rows=items?items.map(x=>({era:x.era,items:[source(x)]})):(groups||[]).map(x=>({era:x.era,items:x.items.map(source)}));
 return {title,formulaTex,base,sections:sections(rows),placement,...rest};
}
function sheetPlacement(block,sheet){return sheet.placement??(block.lines?.length&&sheet.title?'reference':'inline');}
function equationBlock({title,lines=[],sheets=[],description,sectionLabel,links=[],...rest}){
 requireString(title,'block title');
 const normalized=lines.map(line=>typeof line==='string'?{tex:line}:line);
 return {title,named:true,mainStrict:true,mainAllLines:true,formulaSchema:1,
  lines:normalized.map(x=>x.tex),semanticLines:normalized.map(x=>x.targets?x:undefined),
  equations:sheets,treeTargets:links,description,showDescription:!!description,mainSectionLabel:sectionLabel,...rest};
}
function aggregate({key,title,base='1',operation='multiply',result,items,sections:groups,formulaTex,description}){
 if(!['multiply','add','custom'].includes(operation))throw new TypeError('Unknown aggregate operation');
 if(operation==='custom'&&!formulaTex)throw new TypeError('Custom aggregate needs formulaTex');
 const expression=formulaTex??(tex(title)+'='+base+(operation==='add'?'+\\cdots':'\\times\\cdots')+(result==null?'':'='+result));
 return definition(key,title,()=>[equationBlock({title,description,sheets:[sourceSheet({title,formulaTex:expression,items,sections:groups})]})]);
}
function item({era,group,title,category,locatable=true,locator,get}){
 requireString(era,'item era');requireString(group,'item group');requireString(title,'item title');
 if(typeof get!=='function')throw new TypeError('Item get must be a function');
 if(locator!==undefined&&typeof locator!=='function')throw new TypeError('Item locator must be a function');
 return {key:era+'|'+group,era,group,title,category,locatable,locator,formulaItem:1,get};
}
root.OGFormulaSchema=Object.freeze({eraOrder,tex,definition,semantic,references,sections,source,sourceSheet,sheetPlacement,equationBlock,aggregate,item});
if(typeof module!=='undefined'&&module.exports)module.exports=root.OGFormulaSchema;
})(globalThis);
