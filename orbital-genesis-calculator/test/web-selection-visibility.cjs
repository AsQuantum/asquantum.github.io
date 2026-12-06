const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19563','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19563/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




const selectors=[
 ['orbital','orbit','.og-orbit-card'],
 ['orbital','orbit','.og-upgrade-card'],
 ['orbital','orbit','#orbCoreMechanic'],
 ['orbital','orbit','#orbGravity'],
 ['orbital','orbit','#orbSyzygy'],
 ['orbital','orbit','.og-energy-sources'],
 ['orbital','orbit','#orbCollapseCard'],
 ['orbital','map','.og-star-node'],
 ['orbital','map','[data-constellation=STAR_LYRA]'],
 ['supernova',null,'#snPeriodic [data-symbol=Li]'],
 ['supernova',null,'#snAnomalies [data-anomaly="0"]'],
 ['blackhole',null,'#bhProgressPanel'],
 ['blackhole',null,'[data-bh-formula-key=power]'],
 ['blackhole',null,'[data-bh-formula-key=mass]'],
 ['blackhole',null,'[data-bh-node="2:4"]']
];
const navigate=async(view,sub)=>{await ev("document.querySelector('.app-nav [data-view-target="+view+"]')?.click()");if(sub)await ev("document.querySelector('[data-orbital-section="+sub+"]').click()")};
for(const mode of ['closed','automation','simulation','formula']){
 for(const [view,sub,selector] of selectors){
  await navigate(view,sub);
  if(mode==='closed')await ev("OGFormulaPrefab.close()");else await ev("OGFormulaPrefab.openSection("+JSON.stringify(mode)+")");
  assert(await ev("!!document.querySelector("+JSON.stringify(selector)+")"),selector);
  await ev("document.querySelector("+JSON.stringify(selector)+").dispatchEvent(new MouseEvent('click',{bubbles:true}))");
  assert(await ev(mode==='closed'?"document.querySelector('#ogFormulaPopup').hidden":"!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('[data-section="+mode+"]').classList.contains('active')"),mode+' '+selector);
  if(mode==='formula')assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')"),selector);
 }
}
await navigate('orbital','orbit');
await ev("OGFormulaPrefab.close();document.querySelector('#orbCoreMechanic').click()");
await c('Page.reload');await wait(1000);
assert(await ev("document.querySelector('#ogFormulaPopup').hidden"));
await ev("OGFormulaPrefab.open()");
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('OR_OVERDRIVE')"));
assert.deepEqual(errors,[]);
console.log('PASS 60 ordinary-selection visibility checks and closed-state persistence');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});