const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19533','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19533/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('I','orbCommonFormula')");
await wait(100);
assert(await ev("document.querySelector('[data-formula-ref=all-output]').dataset.tex.includes('天炉座')&&document.querySelector('[data-formula-ref=all-output]').dataset.tex.includes('所有轨道产出')"));
await ev("(()=>{const a=[...document.querySelectorAll('[data-formula-ref=all-output] .og-formula-link')].find(e=>e.textContent.includes('天炉座'));if(!a)throw Error('missing Fornax link');a.click()})()");
await wait(200);
console.log('link result',await ev("({map:document.querySelector('[data-orbital-section=map]').className,group:document.querySelector('[data-constellation=STAR_FORNAX]')?.className,active:document.querySelector('[data-formula-page=current]').className,title:document.querySelector('#ogFormulaPopup h3')?.textContent,selected:ogCurrentStarFormula().title})"));
assert(await ev("document.querySelector('[data-orbital-section=map]').classList.contains('active')&&document.querySelector('[data-constellation=STAR_FORNAX]').classList.contains('og-constellation-picked')&&document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup h3').textContent===t('STAR_FORNAX')"));
for(const k of await ev('OGOrbitalFormulas.constellationKeys')){
 await ev("document.querySelector('[data-constellation="+k+"]').click()");
 assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('"+k+"')&&document.querySelector('[data-constellation="+k+"]').classList.contains('og-constellation-picked')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
}
await ev("document.querySelector('[data-constellation=STAR_FORNAX]').click()");
await c('Page.reload');await wait(1500);
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('STAR_FORNAX')"));
await ev("OGFormulaPrefab.open('I','orbCommonFormula')");
const before=await ev("JSON.stringify(OGOrbitalFormulas.references())");
await ev("OGSimulationSession.seek(45)");
assert.equal(await ev("JSON.stringify(OGOrbitalFormulas.references())"),before);
assert(await ev("!document.querySelector('#ogFormulaPopup .og-popup-value')"));
assert.deepEqual(errors,[]);console.log('five constellation card links, scoped factor, refresh selection and static formula OK');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});