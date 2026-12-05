(function(){
globalThis.ogInspectBlackhole=id=>{
 document.querySelector('[data-view-target="blackhole"]')?.click();
 let x;if(id.startsWith('node:')){x=document.querySelector('[data-bh-node="'+id.slice(5)+'"]');if(x){const [i,j]=id.slice(5).split(':').map(Number);globalThis.ogInspectBlackholeResearch?.(i,j,false)}x=document.querySelector('[data-bh-node="'+id.slice(5)+'"]')}else if(id.startsWith('item:')){globalThis.ogInspectBlackholeItem?.(id.slice(5),false);x=document.querySelector('[data-bh-formula-key="'+id.slice(5)+'"]')}else x=document.getElementById(id);
 if(x){if(globalThis.ogFlashFormulaTarget)globalThis.ogFlashFormulaTarget(x);else{x.scrollIntoView({block:'center',behavior:'smooth'});x.animate([{outline:'3px solid #ad8aff'},{outline:'3px solid transparent'}],{duration:1300})}}
};
})();
