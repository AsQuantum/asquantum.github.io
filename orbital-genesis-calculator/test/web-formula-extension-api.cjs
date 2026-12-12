const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19618','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19618/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);



const migration=await ev("(()=>({registered:OGFormulaModules.definitionSpecs().length,rows:Object.fromEntries(['mass:growth-factor','cores:multiplier','dark:multiplier','origin:multiplier','dust:multiplier','dist:reward'].map(id=>[id,OGFormulaNavigation.resolve('combined|'+id).get().flatMap(b=>b.equations||[]).flatMap(s=>s.sections||[]).flatMap(s=>s.items||[]).length])),aliases:OGFormulaModules.aliasSpecs().map(x=>({key:x.key,target:x.target,actual:OGFormulaNavigation.resolve(x.key)?.key}))}))()");
const coverage=await ev("(()=>{const registered=OGFormulaModules.definitionSpecs().map(d=>d.key),legacyBlocks=[],legacySources=[],items=[];for(const key of OGFormulaPrefab.mainFormulaKeys()){const d=OGFormulaNavigation.resolve(key);for(const b of d.get()){if(b.formulaSchema!==1)legacyBlocks.push(key);for(const row of [...(b.equations||[]).flatMap(s=>s.sections.flatMap(g=>g.items)),...(b.conditions||[]),...(b.directRules||[])])if(row.formulaSource!==1)legacySources.push(key+':'+row.group)}if(d.formulaItem===1)items.push(key)}return {registered:registered.length,legacyBlocks:[...new Set(legacyBlocks)],legacySources,items:items.length}})()");
console.log('schema coverage',JSON.stringify(coverage));
assert.deepEqual(coverage.legacySources,[]);
assert.deepEqual(coverage.legacyBlocks,[]);
for(const key of ['I|upgrade:0','II|star36','III|element:Ne','III|anomaly:4','IV|research:1:7','IV|item:trial:4','V|relic:39','VI|constant:0','VII|law:5','VIII|heavy:Og','IX|crown:stage:2','X|vacuum:0']){
 assert(await ev("OGFormulaNavigation.resolve("+JSON.stringify(key)+").get().every(b=>b.formulaSchema===1)"),key);
}
console.log('migration',migration);
assert.deepEqual(migration.rows,{'mass:growth-factor':9,'cores:multiplier':24,'dark:multiplier':19,'origin:multiplier':23,'dust:multiplier':17,'dist:reward':4});
for(const x of migration.aliases){assert.equal(x.actual,x.target,x.key);assert.equal(await ev("OGFormulaPrefab.mainFormulaKeys().includes("+JSON.stringify(x.key)+")"),false,x.key)}
await ev("("+(function(){
 const R=OGFormulaModules;
 R.registerVariable({key:'IV|fixture:item',attachTo:'combined|fixture:power',factory:api=>api.item({era:'IV',group:'fixture:item',title:'Fixture item',category:'OF_INDEX_BH_UPGRADES',locator:()=>{document.body.dataset.fixtureLocated='true';return true},get:()=>[api.equationBlock({title:'Fixture item',lines:['f=2']})]})});
 R.registerVariable({key:'combined|fixture:power',attachTo:'combined|void-mechanism',factory:api=>api.definition('combined|fixture:power','Fixture power',()=>[
  api.equationBlock({title:'Fixture power',lines:[api.semantic(ref=>'P='+ref(api.tex('Count'),api.ref('combined|achievement:count'))+'+2')],sheets:[api.sourceSheet({title:'Fixture sources',formulaTex:'P=1+\\cdots',items:[api.source({era:'IV',group:'fixture:item',title:()=>'Fixture item',category:'OF_INDEX_BH_UPGRADES',rule:'+2',previewTex:'+2'})]})]})
 ])});
}).toString()+")()");
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=formula]').click();document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-main-root=void-mechanism]').click()");
// The directory can grow independently of the extension fixture.
assert.deepEqual(await ev("[...document.querySelectorAll('#ogFullFormula [data-main-root]')].map(x=>x.dataset.mainRoot).sort()"),await ev("[...OGFormulaDirectories.mainRootIds].sort()"));
assert(await ev("!!document.querySelector('#ogFullFormula [data-formula-target-key=\"combined|fixture:power\"]')"));
await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"combined|fixture:power\"]').click()");
assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|fixture:power\"]');return b.querySelector('.og-named-equation')&&b.querySelector('.og-equation-sheet')&&b.querySelector('[data-source-group=\"fixture:item\"]')})()"));
await ev("document.querySelector('[data-tree-key=\"combined|fixture:power\"] [data-formula-target-key=\"combined|achievement:count\"]').click()");
assert(await ev("!!document.querySelector('[data-tree-key=\"combined|achievement:count\"] .og-named-equation')"));
await ev("document.querySelector('[data-tree-key=\"combined|fixture:power\"] [data-source-group=\"fixture:item\"]').click()");
assert(await ev("!!document.querySelector('[data-tree-key=\"IV|fixture:item\"] .og-tree-locate')"));
assert(await ev("OGFormulaNavigation.locate('IV|fixture:item')&&document.body.dataset.fixtureLocated==='true'"));
assert(await ev("OGFormulaNavigation.jump('combined|fixture:power')"));
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|fixture:power\"] .og-equation-sheet')"));
assert(await ev("OGFormulaNavigation.jump('combined|fixture:power',{host:'main'})"));
assert(await ev("!!document.querySelector('#ogFullFormula [data-search-target=\"combined|fixture:power\"]')"));
for(const [oldKey,newKey] of [['combined|clock|sheet:0','combined|clock:flow'],['combined|clock|sheet:1','VI|primordial:veteran'],['combined|heat|sheet:0','combined|heat:gain'],['combined|heat|sheet:1','combined|heat:required']]){
 assert.equal(await ev("OGFormulaNavigation.resolve("+JSON.stringify(oldKey)+").key"),newKey);
 assert.equal(await ev("OGFormulaPrefab.mainFormulaKeys().includes("+JSON.stringify(oldKey)+")"),false);
}
const audit=await ev("OGFormulaPrefab.mainFormulaAudit()");for(const k of ['errors','missingTargets','unresolved','unreachableDefinitions','unregisteredAttachments'])assert.deepEqual(audit[k],[],k);
assert.equal(await ev("OGFormulaNavigation.jump('combined|missing')"),false);
assert.deepEqual(errors,[]);console.log('PASS existing era extension: plain and aggregate nodes, stable reference, inline sheet, locate, both hosts, no extra root');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
