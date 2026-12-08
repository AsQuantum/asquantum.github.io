/* Shared feature registration contract. Register before formula-prefab initialization.
 * Module factories are lazy: definitions never inspect DOM or simulation state. */
(function(root){
'use strict';
const modules=new Map(),roots=new Map(),views=new Map(),variables=new Map(),attachments=new Map(),aliases=new Map();
const validKey=k=>typeof k==='string'&&/^[A-Za-z0-9_:.-]+(?:\|[A-Za-z0-9_:.-]+)*$/.test(k);
function register(spec){
 const {page,view,label,rootIds,labels,resolve,current,locate}=spec;
 if(!page||!view||!label||!labels||!Array.isArray(rootIds)||!rootIds.length||new Set(rootIds).size!==rootIds.length||typeof resolve!=='function'||typeof current!=='function'||typeof locate!=='function')throw new TypeError('Invalid formula module');
 if(modules.has(page)||views.has(view)||rootIds.some(id=>roots.has(id)||!labels[id]))throw new Error('Duplicate or unlabelled formula module: '+page);
 const entry=Object.freeze({...spec,rootIds:Object.freeze([...rootIds]),labels:Object.freeze({...labels})});
 modules.set(page,entry);views.set(view,page);for(const id of rootIds)roots.set(id,page);return entry;
}
const all=()=>[...modules.values()];
const get=p=>modules.get(p);
// A variable extends an existing directory or formula. It does not create
// another page or root tab. Factories resolve lazily for the active locale.
function registerDefinition({key,factory}){
 if(!validKey(key)||typeof factory!=='function')throw new TypeError('Invalid formula definition registration');
 if(variables.has(key)||aliases.has(key))throw new Error('Duplicate formula definition: '+key);
 const spec=Object.freeze({key,factory});variables.set(key,spec);return spec;
}
function registerVariable({key,attachTo,factory}){
 if(!validKey(key)||!validKey(attachTo)||key===attachTo||typeof factory!=='function')throw new TypeError('Invalid formula variable registration');
 if(variables.has(key)||aliases.has(key))throw new Error('Duplicate formula variable: '+key);
 const next=new Map([...variables,[key,{attachTo}]]);
 for(let k=attachTo;k&&next.has(k);k=next.get(k).attachTo)if(k===key)throw new Error('Formula directory cycle: '+key);
 const spec=Object.freeze({key,attachTo,factory});variables.set(key,spec);
 if(!attachments.has(attachTo))attachments.set(attachTo,[]);
 attachments.get(attachTo).push(spec);return spec;
}
// Old derived IDs are redirects, not additional formula definitions.
function canonicalKey(key){
 const seen=new Set();
 while(aliases.has(key)){
  if(seen.has(key))throw new Error('Formula alias cycle: '+key);
  seen.add(key);key=aliases.get(key);
 }
 return key;
}
function registerAlias({key,target}){
 if(typeof key!=='string'||!key.trim()||!validKey(target)||key===target)throw new TypeError('Invalid formula alias');
 if(aliases.has(key)||variables.has(key))throw new Error('Duplicate formula alias: '+key);
 if(canonicalKey(target)===key)throw new Error('Formula alias cycle: '+key);
 aliases.set(key,target);return key;
}
const aliasSpecs=()=>[...aliases].map(([key,target])=>({key,target}));
function resolveDefinition(key,api){
 const canonical=canonicalKey(key),spec=variables.get(canonical);
 if(!spec)return null;
 const target=spec.factory(api);
 if(target?.key!==spec.key||typeof target.get!=='function')throw new Error('Invalid definition factory: '+spec.key);
 return target;
}
function resolve(p,g,api){
 if(typeof g!=='string')return null;
 const target=resolveDefinition(p+'|'+g,api);if(target)return target;
 if(p==='combined'){for(const m of all()){const target=m.resolve(g,api,{directory:true});if(target)return target;}return null;}
 return get(p)?.resolve(g,api,{directory:false})??null;
}
function decorate(target,api){
 if(!target||!attachments.has(target.key))return target;
 const entries=attachments.get(target.key);
 return {...target,get:()=>[...target.get(),api.references(target.title,entries.map(x=>api.ref(x.key)))]};
}
const variableSpecs=()=>[...variables.values()].filter(x=>x.attachTo);
const definitionSpecs=()=>[...variables.values()];
function current(p,api){const m=get(p);return m?m.resolve(m.current()??'current',api,{directory:false}):null;}
function locate(target){return get(target.era)?.locate(target.group)??false;}
const labels=()=>Object.assign({},...all().map(m=>m.labels));
const rows=()=>all().map(m=>[m.page,m.rootIds]);
const owner=(p,g)=>get(p)||all().find(m=>Object.hasOwn(m.labels,g));
function notify(page){if(typeof document!=='undefined')document.dispatchEvent(new CustomEvent('og:formula-module-selection',{detail:{page}}));}
root.OGFormulaModules=Object.freeze({register,registerDefinition,registerVariable,registerAlias,canonicalKey,aliasSpecs,decorate,variableSpecs,definitionSpecs,all,get,resolve,resolveDefinition,current,locate,labels,rows,owner,notify,pageForView:v=>views.get(v),rootOwner:id=>roots.get(id)});
if(typeof module!=='undefined'&&module.exports)module.exports=root.OGFormulaModules;
})(globalThis);
