/* Reusable static catalogue shell: stable search node, native IME, card template. */
(function(){
'use strict';
function bindSearch(input,onChange){
 if(!input||typeof onChange!=='function')throw new TypeError('Catalogue search requires input and callback');
 if(input.dataset.catalogBound)return;
 input.dataset.catalogBound='true';
 let composing=false;
 const apply=()=>onChange(input.value);
 input.addEventListener('compositionstart',()=>{composing=true;input.achComposing=true});
 input.addEventListener('compositionend',()=>{composing=false;input.achComposing=false;apply()});
 input.addEventListener('input',e=>{if(!e.isComposing&&!composing)apply()});
}
function card(template,parent,{selected=false,onSelect}){
 const node=template.content.firstElementChild.cloneNode(true);
 node.setAttribute('aria-pressed',String(selected));node.addEventListener('click',onSelect);parent.append(node);return node;
}
globalThis.OGCatalogView=Object.freeze({bindSearch,card});
})();
