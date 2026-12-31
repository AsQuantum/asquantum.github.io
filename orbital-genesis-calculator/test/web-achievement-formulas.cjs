const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);


await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=formula]').click()");
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-main-root=achievement-mechanism]').click()");
 const state=await ev("(()=>{const r=document.querySelector('[data-root-formula=achievement-mechanism]');return {roots:document.querySelectorAll('[data-main-root^=achievement]').length,lines:[...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex),links:[...r.querySelectorAll('.katex-html .og-formula-link')].map(e=>e.dataset.formulaTargetKey)}})()");
 console.log(locale,state);assert.equal(state.roots,1);assert.equal(state.lines.length,7);assert(!state.lines[0].includes('cdots'));assert.equal(state.links.length,7);
 await ev("document.querySelector('[data-root-formula=achievement-mechanism] .katex-html [data-formula-target-key=\"combined|achievement:allOrbit\"]').click()");
 const rows=await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|achievement:allOrbit\"]');return {n:b.querySelectorAll('.og-equation-row').length,ids:new Set([...b.querySelectorAll('[data-source-group]')].map(e=>e.dataset.sourceGroup)).size,tex:b.querySelector('.og-equation-start').dataset.tex}})()");
 console.log(rows);assert.equal(rows.n,179);assert.equal(rows.ids,179);assert(rows.tex.includes('952.182'));
}

await ev("document.querySelector('[data-view-target=achievements]').click();OGFormulaPrefab.open('A');");
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|achievement-mechanism\"]')&&!document.querySelector('#ogFormulaPopup .ach-card')"));
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=current]').click();document.querySelector('#achievementCatalog [data-achievement-id=ach-002]').click()");
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"A|ach-002\"]')&&!document.querySelector('#ogFormulaPopup .ach-card')"));
await ev("document.querySelector('#achievementCatalog [data-achievement-id=ach-003]').click()");
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"A|ach-003\"]')"));
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=A]').click();document.querySelector('#achievementCatalog [data-achievement-id=ach-002]').click()");
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|achievement-mechanism\"]')"));
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=current]').click()");
assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"A|ach-002\"]')"));
assert.deepEqual(errors,[]);console.log('PASS one achievement tab, seven formulas and 179 distinct source rows in three locales');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
