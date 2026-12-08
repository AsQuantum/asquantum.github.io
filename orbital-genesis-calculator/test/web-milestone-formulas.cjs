const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19548','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19548/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

const exps=[40,45,58,78,110,174,206,270,290];
for(const language of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+language+"';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('III','catalog:III:milestones')");
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] [data-formula-target-key]')].map(e=>e.dataset.formulaTargetKey)"),exps.map(e=>'III|milestone-'+e));
 for(const exp of exps){
  await ev("OGFormulaPrefab.open('III','milestone-"+exp+"')");
  assert(await ev("(()=>{const root=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"III|milestone-"+exp+"\"]');return root&&root.querySelector('.og-named-equation')?.dataset.tex.includes('"+exp+"')&&root.querySelector('.og-tree-locate')&&!root.querySelector('.katex-error')&&!root.textContent.includes('{NUMBER_1}')})()"));
 }
 await ev("OGFormulaPrefab.open('III','snCoreFormula')");
 assert(await ev("(()=>{const root=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|cores\"]');const e=[...root.querySelectorAll('.og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')===t('SN_TERM_MULT').replace(/\\s/g,''));if(!e)return false;e.click();return true})()"));
 assert(await ev("document.querySelector('#ogFormulaPopup [data-source-group=\"milestone-174\"]')"));
 await ev("document.querySelector('[data-view-target=supernova]').click();document.querySelector('.sn-milestone[data-exp=\"40\"]').click()");
 assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'III|milestone-40');
}
assert.deepEqual(errors,[]);console.log('PASS nine milestone formulas, three languages, reward source cross-link and card navigation');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
