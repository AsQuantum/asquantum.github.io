/* KaTeX 0.19.1, self-hosted. All static and live equations use this single renderer. */
(function(){
 'use strict';
 const options={displayMode:false,output:'htmlAndMathml',strict:false,throwOnError:false,trust:false};
 const normalize=source=>String(source).replace(/\\mathrm\{([^{}]*[\u3000-\u9fff\u3040-\u30ff][^{}]*)\}/g,'\\text{$1}');
 globalThis.renderTex=function(source,large=true){
   const tex=normalize(source);
   return katex.renderToString((large?'\\displaystyle ':'')+tex,options);
 };
 globalThis.renderSemanticTex=function(source){
   return katex.renderToString('\\displaystyle '+normalize(source),{...options,trust:ctx=>ctx.command==='\\htmlClass'&&/^og-semantic-ref-\d+$/.test(ctx.class)});
 };
 globalThis.dbMath=formula=>'<span class="equation-render">'+renderTex(formula)+'</span>';
 globalThis.renderEquationLines=function(root,lines){
   root.replaceChildren();
   for(const line of (Array.isArray(lines)?lines:String(lines).split('\n')).filter(Boolean)){
     const row=document.createElement('div');row.className='static-tex';row.innerHTML=renderTex(line);root.append(row);
   }
 };
 function staticMath(){document.querySelectorAll('[data-tex]').forEach(el=>{el.innerHTML=renderTex(el.dataset.tex)})}
 staticMath();
})();
