/* Readable, localized mathematical labels; underlying equations remain unchanged. */
(function(){
const {localize}=OGFormulaNotation;
function chunks(tex){
 let result=[],start=0,depth=0;
 for(let i=0;i<tex.length;i++){
  const c=tex[i];if(c==='{')depth++;else if(c==='}')depth--;
  if(depth!==0||i===start)continue;
  const operator=c==='='||c==='+'||c===';'||c==='('||c===')'&&tex[i+1]==='^'||c===','||tex.startsWith('\\times',i)||tex.startsWith('\\cdot',i);
  if(operator){result.push(tex.slice(start,i));start=i}
 }
 result.push(tex.slice(start));return result.filter(x=>x.trim())
}
function attachSemanticLinks(root){
 const line=root.ogSemantic,context=root.closest('.og-formula')?.ogTreeNavigate;
 if(!line||!context)return false;
 const nodes=[...root.querySelectorAll('.katex-html [class*="og-semantic-ref-"]')];
 for(const span of nodes){
  const id=[...span.classList].find(c=>/^og-semantic-ref-\d+$/.test(c));
  const target=id&&line.targets[Number(id.slice('og-semantic-ref-'.length))];
  if(!target||!context.canSemantic(target))continue;
  span.dataset.formulaTargetKey=target.key;
  span.classList.add('og-formula-link');span.setAttribute('role','button');span.tabIndex=0;
  span.setAttribute('aria-label',span.textContent);
  span.setAttribute('aria-expanded',String(root.ogSelectedLink?.key===target.key&&root.ogSelectedLink?.semanticId===id));
  const go=e=>{e.preventDefault();e.stopPropagation();context.semantic(target,root,span)};
  span.addEventListener('click',go);span.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
 }
 return true;
}
function applyEquation(row,tex){
 row.replaceChildren();
 const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=row.ogSemantic?renderSemanticTex(row.ogSemantic.linkedTex):renderTex(tex);row.append(piece);attachSemanticLinks(row);
}
function fitEquation(row){
 const tex=row.dataset.tex;
 if(!tex||!row.isConnected||row.clientWidth===0)return;
 applyEquation(row,tex);
 if(tex.includes('\\begin{cases}')){row.classList.add('og-piecewise');return}
 if(row.closest('.og-main-single-line')||row.scrollWidth<=row.clientWidth+2||/\\(?:left|right)\b/.test(tex))return;
 row.replaceChildren();
 for(const c of chunks(row.ogSemantic?.linkedTex||tex)){
  const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=row.ogSemantic?renderSemanticTex(c):renderTex(c);row.append(piece);
 }
 if(row.querySelector('.katex-error')){applyEquation(row,tex);return}
 row.classList.add('og-equation-fragmented');attachSemanticLinks(row);
}
const equationObserver=new ResizeObserver(entries=>{for(const {target} of entries){const width=target.clientWidth;if(width&&Number(target.dataset.fitWidth)!==width){target.dataset.fitWidth=width;target.classList.remove('og-equation-fragmented');fitEquation(target)}}});
globalThis.releaseOrbitalEquations=function(root){root.querySelectorAll('.og-named-equation').forEach(row=>equationObserver.unobserve(row));delete root.dataset.equationsKey};
globalThis.renderOrbitalEquations=function(root,lines,orbit=null,refs=null,named=false,paths=[],semantics=[]){
 const key=JSON.stringify([lang,orbit,lines,refs,named,semantics.map(x=>x?.linkedTex)]);if(root.dataset.equationsKey===key&&root.querySelector('.og-named-equation'))return;
 releaseOrbitalEquations(root);root.dataset.equationsKey=key;
 root.replaceChildren();root.classList.add('og-readable-formula');
 for(const [i,line] of lines.entries()){if(!line)continue;
  const row=document.createElement('div');row.className='og-named-equation';if(refs?.[i])row.dataset.formulaRef=refs[i];row.dataset.tex=named?line:localize(line,orbit);if(orbit!==null)row.dataset.orbit=orbit;
  row.ogSemantic=semantics[i];row.setAttribute('aria-label',row.dataset.tex.replace(/\\text\{([^}]+)\}/g,'$1'));
  root.append(row);applyEquation(row,row.dataset.tex);
  fitEquation(row);row.dataset.fitWidth=row.clientWidth;equationObserver.observe(row);
 }
};
})();
