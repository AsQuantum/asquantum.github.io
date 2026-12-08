/* Pure source presentation. All formula blocks use FormulaSchema. */
(function(root){
'use strict';
function create(defs){
const {mainTex,mainTarget}=defs;
function mainPreviewTex(value){
 const raw=String(value).trim().replace(/log₁₀/g,'log10').replace(/²/g,'^2').replace(/³/g,'^3');
 const tokens=raw.match(/(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?|log10|min(?=\s*\()|max(?=\s*\()|[()+\-−×*/^√=,%·]|[^0-9()+\-−×*/^√=,%·\s]+(?:\s+(?!min\s*\(|max\s*\(|log10)[^0-9()+\-−×*/^√=,%·\s]+)*/gi)||[];
 let i=0;
 const atom=()=>{
  const tok=tokens[i++];if(tok===undefined)return '';
  if(tok==='('){const v=seq(')');if(tokens[i]===')')i++;return '('+v+')'}
  if(tok==='√'){return '\\sqrt{'+atom()+'}'}
  if(tok==='min'||tok==='max')return '\\'+tok+' ';
  if(tok==='log10')return '\\log_{10} ';
  if(/^(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(tok)){
   const v=tok.split(/e/i);return v.length===2?v[0]+'\\times10^{'+v[1]+'}':tok;
  }
  const op={'×':'\\times ','*':'\\times ','−':'-','·':'\\cdot ','%':'\\%','/':'/','+':'+','-':'-','=':'=',',':','};
  if(Object.hasOwn(op,tok))return op[tok];
  return tok.trim()?mainTex(tok.trim()):'';
 };
 function seq(stop){
  let out='';
  while(i<tokens.length&&tokens[i]!==stop){
   if(tokens[i]==='^'){
    i++;let exp=atom();if(exp.startsWith('(')&&exp.endsWith(')'))exp=exp.slice(1,-1);
    out+='^{'+exp+'}';
   }else out+=atom();
  }
  return out;
 }
 return seq();
}
function sourcePresentation(item,sheet,context,conditions){
 if(item.formulaSource!==1)throw new Error('Source is not a FormulaSchema record: '+item.era+'|'+item.group);
 const rule=String(typeof item.rule==='function'?item.rule():item.rule??'');
 const m=rule.match(/^\s*([×+−-])\s*(.*)$/s),op=m?.[1]||'',rhs=m?.[2]??rule;
 const label=typeof item.title==='function'?item.title():t(item.title);
 const target=item.target||mainTarget(item.era,item.group);
 const scope=item.orbitScope??null,preview=typeof item.previewTex==='function'?item.previewTex():item.previewTex;
 return {rule,op,rhs,scope,label,target,effectId:item.effectId,preview,scopeLabel:item.effectScopeLabel,fallback:conditions?rule:op==='+'||op==='−'||op==='-'?op+rhs:rhs};
}
return Object.freeze({sourcePresentation,mainPreviewTex});
}
root.OGFormulaLayout=Object.freeze({create});
})(globalThis);
