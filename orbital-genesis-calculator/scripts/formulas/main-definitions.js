/* Main formula definitions. No DOM operations. Legacy providers are injected until their definitions are migrated. */
(function(){
'use strict';
function create({groups,resolveReference,locateTarget,pages}){
const mainTex=OGFormulaSchema.tex;
const mt=k=>mainTex(t(k));
function mainOrbitTarget(i,kind='count'){
 if(!Number.isInteger(i)||i<0||i>=8||kind==='rate'&&i===0)return null;
 if(kind==='frequency')return mainTermTarget('frequency');
 if(kind!=='count'&&kind!=='rate')return null;
 return resolveKey('orbit-chain|'+i+'|'+kind);
}
const {elementLevel:mainElementLevel,elementTex:mainElementTex}=OGFormulaNotation;
const {get:mainCanonicalEffects}=OGFormulaEffects;
function resolveKey(key){
 key=OGFormulaModules.canonicalKey(key);
 const registered=OGFormulaModules.resolveDefinition(key,moduleApi);if(registered)return OGFormulaModules.decorate(registered,moduleApi);
 const at=key.indexOf('|');if(at<1)throw new Error('Invalid formula reference: '+key);
 const target=mainTarget(key.slice(0,at),key.slice(at+1));
 if(!target||target.key!==key)throw new Error('Unknown canonical formula reference: '+key);
 return target;
}
const moduleApi=Object.freeze({...OGFormulaSchema,ref:resolveKey,effects:mainCanonicalEffects,elementTex:mainElementTex,elementLevel:mainElementLevel,catalog:groups,resolveItem:mainTarget});
function mainTarget(p,g){
 return OGFormulaModules.decorate(mainTargetRaw(p,g),moduleApi);
}
function mainTargetRaw(p,g){
 const registered=OGFormulaModules.resolve(p,g,moduleApi);if(registered)return registered;
 if(p==='combined')return null;
 const entry=groups(p).find(x=>x.id===g);if(!entry)return null;
 return {key:p+'|'+g,title:entry.title,era:p,group:g,category:entry.category,locate:entry.locate,get:entry.get};
}
function mainTermTarget(id){
 if(id==='conjSpeed'||id==='conj'){const target=mainTarget('combined','term:conj');return {...target,title:t('OR_SYZYGY')};}
 if(id==='clock')return mainTarget('combined','clock:flow');
 return mainTarget('combined','term:'+id);
}
function mainRefTarget(ref,context){
 const key=OGFormulaModules.canonicalKey(ref);
 if(key!==ref)return resolveKey(key);
 if(/^cf-(energy|clock|cap|dust|mass|cores|dark|origin|shards)$/.test(ref))return mainTarget('combined',ref.slice(3));
 if(ref.startsWith('cf-term-'))return mainTarget('combined','term:'+ref.slice(8));
 const target=resolveReference(ref,context);if(!target)return null;
 const result=mainTarget(target.page,target.group);
 return mainIsGameSource(result)?result:null;
}

function canMainLocate(target){
 const {era:p,group:g}=target;
 return !!target.locatable||typeof target.locator==='function'||!!target.locate||p==='VI'&&/^(constant:|combo:|distortion:\d|object:|tree:|nature:|probe:(?:rank:|destination:)|catalog:|primordial:veteran)/.test(g)||p==='VII'&&g.startsWith('law:')||p==='VIII'&&/^heavy:[A-Z]/.test(g)||p==='IX'&&/^crown:(reward|stage):/.test(g)||p==='III'&&g.startsWith('milestone-');
}
function mainIsGameSource(target){
 if(!target)return false;
 if(target.formulaItem===1)return target.locatable===true||typeof target.locator==='function';
 if(!pages.includes(target.era))return false;
  if(target.era==='X')return canMainLocate(target);
 return canMainLocate(target)||!!target.category&&!['OF_MENU_COMMON','LATE_COMMON_MECHANICS'].includes(target.category);
}
function mainItemTarget(kind,value,context){
 if(kind==='ref')return mainRefTarget(value,context);
 if(kind==='orbit')return mainOrbitTarget(Number(value));const target=locateTarget(kind,value);return target?mainTarget(target.page,target.group):null;
}

return {mainTex,mt,mainOrbitTarget,mainTarget,mainTermTarget,mainRefTarget,mainItemTarget,canMainLocate,mainIsGameSource};
}
globalThis.OGMainFormulaDefinitions=Object.freeze({create});
})();
