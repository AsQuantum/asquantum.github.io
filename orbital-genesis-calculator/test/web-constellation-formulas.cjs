const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19533','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19533/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('combined','term:all')");
assert(await ev("(()=>{const r=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|term:all\"] [data-source-group=\"group:STAR_FORNAX\"]');return r&&r.textContent.includes('天炉座')&&r.closest('.og-equation-row').querySelector('.og-equation-value').textContent.includes('1.5')})()"));
await ev("document.querySelector('#ogFormulaPopup [data-source-group=\"group:STAR_FORNAX\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"II|group:STAR_FORNAX\"] .og-named-equation').dataset.tex.includes(t('GAME_ALL_ORBIT'))"));
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"II|group:STAR_FORNAX\"] .og-tree-locate').click()");await wait(200);
assert(await ev("document.querySelector('[data-orbital-section=map]').classList.contains('active')&&document.querySelector('[data-constellation=STAR_FORNAX]').classList.contains('og-constellation-picked')"));
for(const k of await ev('OGOrbitalFormulas.constellationKeys')){
 await ev("document.querySelector('[data-constellation="+k+"]').click();OGFormulaPrefab.open('II','current')");
 assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'II|group:'+k);
 assert(await ev("document.querySelector('[data-constellation="+k+"]').classList.contains('og-constellation-picked')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
}
await ev("document.querySelector('[data-constellation=STAR_FORNAX]').click();OGFormulaPrefab.open('II','current')");
await c('Page.reload');await wait(1500);
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'II|group:STAR_FORNAX');
await ev("OGFormulaPrefab.open('combined','term:all')");
const before=await ev("document.querySelector('#ogFormulaPopup .og-popup-body').innerHTML");
await ev("OGSimulationSession.seek(45)");
assert.equal(await ev("document.querySelector('#ogFormulaPopup .og-popup-body').innerHTML"),before);
assert(await ev("!document.querySelector('#ogFormulaPopup .og-popup-value')"));
assert.deepEqual(errors,[]);console.log('five constellation source leaves, locator, refresh selection and static formula OK');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
