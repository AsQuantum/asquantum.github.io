const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19457','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19457/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

const pocket='#ogFormulaPopup [data-pocket-formula]';
const key=()=>ev("document.querySelector("+JSON.stringify(pocket)+").dataset.pocketFormula");
const locate=async()=>{await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-tree-locate').click()");await wait(150)};
await ev("ogInspectOrbital('orbit',7);OGFormulaPrefab.open('I','current')");
assert.equal(await key(),'orbit-chain|7|count');
assert(await ev("ogCurrentOrbitalFormula().orbit===7&&document.querySelector('.og-orbit-row[data-orbit=\"7\"] .og-orbit-card').getAttribute('aria-pressed')==='true'&&document.querySelector('#ogFormulaPopup .og-formula-link')"));
await ev("OGFormulaPrefab.open('combined','energy')");
assert.equal(await key(),'combined|energy');
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=II]').click();document.querySelector('#ogFormulaPopup [data-pocket-root=\"catalog:II:stars\"]').click()");
assert.equal(await key(),'combined|catalog:II:stars');
assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] [data-formula-target-key]').length"),37);
await ev("document.querySelector('#ogFormulaPopup [data-formula-target-key=\"II|star15\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"II|star15\"] .og-named-equation').dataset.tex.includes(starName(15))"));
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"II|star15\"] .og-tree-locate').click()");await wait(150);
assert(await ev("document.querySelector('#starNodeName').textContent===starName(15)&&!document.querySelector('#view-orbital').hidden"));
await ev("OGFormulaPrefab.open('IV','2')");
assert.equal(await key(),'combined|void-mechanism');
for(const locale of ['zh','ja','en']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|void-mechanism\"] .og-named-equation').dataset.tex.includes(t('BH_UI_MASS'))&&!document.querySelector('#ogFormulaPopup .katex-error')"));
}
await ev("OGFormulaPrefab.open('IV','research:2:5')");await locate();
assert(await ev("!document.querySelector('#view-blackhole').hidden&&ogCurrentBlackholeFormulaId()==='IV|research:2:5'"));
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await ev("document.querySelector('.og-mobile-nav [data-mobile-tab=formula]').click()");await wait(300);
assert(await ev("(()=>{const p=document.querySelector('#ogFormulaPopup'),r=p.getBoundingClientRect();return !p.hidden&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&getComputedStyle(p).position==='static'&&document.documentElement.scrollWidth<=innerWidth+1&&!p.querySelector('.katex-error')})()"));
for(const [era,id] of [['I','orbit:7'],['II','group:STAR_FORNAX'],['III','element:Si'],['IV','research:2:5']]){
 await ev("OGFormulaPrefab.open('"+era+"','"+id+"')");await wait(100);
 assert(await ev("(()=>{const p=document.querySelector('#ogFormulaPopup'),r=p.getBoundingClientRect();return [...p.querySelectorAll('.og-popup-pages button')].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1})&&document.documentElement.scrollWidth<=innerWidth+1&&!p.querySelector('.katex-error')})()"),era+' mobile');
}
await ev("document.querySelector('.og-popup-close').click()");assert(await ev("document.querySelector('#ogFormulaPopup').hidden"));
assert.deepEqual(errors,[]);console.log('shared canonical prefab: roots, leaves, real game locators, locale and mobile navigation OK');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
