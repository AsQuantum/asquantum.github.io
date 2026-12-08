/* Locale-specific formula catalogue with stable keys and explicit dependencies.
 * Legacy providers still supply some definitions; indexing does not mutate them. */
(function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();
const labels=tex=>[...String(tex??'').matchAll(/\\text\{([^{}]*)\}/g)].map(x=>x[1]);
function create({seeds,resolveItem,resolveTerm,resolveRef,deriveBlock,rootIds=[]}){
 const records=new Map(),errors=[],missingTargets=[],queue=[],queued=new Set(),effectIds=new Set(),roots=new Set(rootIds.map(x=>'combined|'+x));
 function add(target,record,kind='explicit'){
  if(!target?.key||typeof target.get!=='function'){if(record)missingTargets.push({from:record.key,kind});return;}
  if(record){
   if(!record.references.has(target.key))record.references.set(target.key,new Set());
   record.references.get(target.key).add(kind);
  }
  if(!queued.has(target.key)){queue.push(target);queued.add(target.key)}
 }
 for(const seed of seeds)add(seed);
 for(let cursor=0;cursor<queue.length;cursor++){
  const target=queue[cursor];if(!target?.key||records.has(target.key))continue;
  const rec={key:target.key,target,title:target.title,category:target.category,era:target.era,group:target.group,references:new Map(),aliases:new Set([target.title]),root:roots.has(target.key)};
  records.set(rec.key,rec);
  try{
   for(const [bi,b] of target.get().entries()){
    if(b.definitionContext&&b.definitionContext.key!==target.key)add(b.definitionContext,rec,'mechanism');
    for(const x of deriveBlock?.(b,b.definitionContext||target,target)||[])add(x,rec,'derived');
    for(const {name,target:x} of b.treeTargets||[]){add(x,rec,'explicit');if(name&&x?.key===target.key)rec.aliases.add(name)}
    for(const id of b.effectIds||[])effectIds.add(id);
    for(const line of b.semanticLines||[])for(const x of line?.targets||[])add(x,rec,'semantic');
    for(const x of b.mainReferences||[])add(x,rec,'mechanism');
    for(const id of b.termIds||[])if(id)add(resolveTerm(id),rec,'legacy-candidate');
    for(const id of b.links||[])if(id)add(resolveTerm(id),rec,'related');
    for(const x of [...(b.sources||[]),...(b.lateSources||[]),...(b.conditions||[]),...(b.directRules||[])])add(x.target||(x.term?resolveTerm(x.term):resolveItem(x.era,x.group)),rec,'source');
    for(const [si,sheet] of (b.equations||[]).entries()){
     if(sheet.title&&b.lines?.length){
      const key=(b.definitionContext?.key||target.key)+'|sheet:'+si;
      add({key,title:sheet.title,era:'combined',group:key,get:()=>[{title:sheet.title,equations:[sheet]}]},rec,'source-sheet');
     }
     for(const sec of sheet.sections||[])for(const x of sec.items||[])add(x.target||(x.term?resolveTerm(x.term):resolveItem(x.era,x.group)),rec,'source');
    }
    for(const r of b.related||[])if(r.ref)add(resolveRef(r.ref,b),rec,'related');
    // Output names aid searching; right-hand operands are indexed via their own definitions.
    for(const line of b.lines||[]){
     const lhs=line.split(/=|\\approx|\\mapsto/)[0];
     for(const name of labels(lhs).slice(0,1))rec.aliases.add(name);
    }
    if(b.title)rec.aliases.add(b.title);
   }
  }catch(error){errors.push({key:target.key,message:String(error)})}
 }
 function search(query,limit=16){
  const q=normalize(query),parts=q.split(' ').filter(Boolean);if(!q)return [];
  const score=r=>{
   const title=normalize(r.title),names=[...r.aliases].map(normalize),key=normalize(r.key);
   if(title===q)return 0;
   if(title.startsWith(q))return 1;
   if(title.includes(q))return 2;
   if(names.some(x=>x===q))return 3;
   if(names.some(x=>x.includes(q)))return 4;
   if(parts.every(x=>[title,...names,key].some(y=>y.includes(x))))return 5;
   return Infinity;
  };
  const priority=r=>r.root?0:r.key.includes('#')?4:r.key.includes('|sheet:')?3:r.era==='combined'?1:2;
  const sorted=[...records.values()].map(r=>({r,score:score(r)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score||priority(a.r)-priority(b.r)||String(a.r.title).localeCompare(String(b.r.title)));
  const hits=[],seen=new Set(),rootNames=new Set([...records.values()].filter(r=>r.root).map(r=>normalize(r.title)));
  for(const {r} of sorted){
   const name=normalize(r.title);
   // A legacy reference or mechanism copy must not compete with the canonical
   // directory title. Preserve different real game objects with equal names.
   const identity=rootNames.has(name)||r.era==='combined'||r.key.includes('|mechanic:')?'formula:'+name:r.era+'|'+r.group.split('#')[0]+'|'+name;
   if(seen.has(identity))continue;
   seen.add(identity);hits.push(r);if(hits.length>=limit)break;
  }
  return hits;
 }
 function audit(){
  const kinds={},unresolved=[],reachable=new Set(),pending=[...roots];
  for(const rec of records.values())for(const [key,types] of rec.references){
   for(const kind of types)kinds[kind]=(kinds[kind]||0)+1;
   if(!records.has(key))unresolved.push({from:rec.key,to:key});
  }
  for(let i=0;i<pending.length;i++){
   const key=pending[i];if(reachable.has(key))continue;reachable.add(key);
   const rec=records.get(key);if(!rec)continue;
   for(const [next,types] of rec.references)if([...types].some(t=>t!=='legacy-candidate')&&!reachable.has(next))pending.push(next);
  }
  return {definitions:records.size,stableEffects:effectIds.size,directoryRoots:roots.size,reachableFromDirectory:reachable.size,unreachableDefinitions:[...records.keys()].filter(k=>!reachable.has(k)),referenceKinds:kinds,missingTargets,errors:[...errors],unresolved};
 }
 return {records,errors,search,audit};
}
globalThis.OGFormulaIndex=Object.freeze({create});
})();
