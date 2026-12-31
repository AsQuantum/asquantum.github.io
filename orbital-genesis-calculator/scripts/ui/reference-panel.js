/* Shared reference-panel prefab for the existing late-era palette. */
(function(){
'use strict';
function el(tag,cls,parent,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;parent?.append(e);return e}
function label(p,key,tag='span',cls=''){const e=el(tag,cls,p,t(key));e.dataset.i=key;return e}
function btn(p,key,fn,cls=''){const e=label(p,key,'button',cls);e.type='button';e.onclick=fn;return e}
function row(p,key,v){const r=el('div','cw-data-row',p);label(r,key);el('strong','',r,v);return r}
const panel=p=>el('section','late-detail cw-panel',p);
function header(p,kicker,key){const h=el('header','late-panel-head',p);el('span','late-kicker',h,kicker);label(h,key,'h2');return h}
function card(p,kicker,key,extra=''){const c=el('section','late-panel'+(extra?' '+extra:''),p);header(c,kicker,key);return c}
function analysisHeading(p,key){const h=el('div','og-analysis-heading',p);label(h,'CONTROL_ANALYSIS_TOOLS','span','og-analysis-kicker');const title=label(h,key,'h2');return {heading:h,title}}

function tabs(p,extra=''){const bar=el('div','late-tabs'+(extra?' '+extra:''),p);bar.setAttribute('role','tablist');return bar}
globalThis.OGReferencePanel=Object.freeze({el,label,btn,row,panel,header,card,analysisHeading,tabs});
})();
