const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19522','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19522/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




const click=async selector=>{
 const pt=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await c('Input.dispatchMouseEvent',{type:'mousePressed',...pt,button:'left',buttons:1,clickCount:1});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',...pt,button:'left',buttons:0,clickCount:1});
 await wait(80);
};
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.openSection('simulation')");
await ev("document.querySelector('#orbModeRoute').click()");
await wait(150);
const rounds=await ev("document.querySelector('#orbRouteSteps').children.length");assert(rounds>2);
for(let i=0;i<rounds;i++){
 await ev("document.querySelector('#orbRouteSteps').children["+i+"].click()");
 assert(await ev("document.querySelectorAll('#orbRouteSteps .og-picked').length===1&&document.querySelector('#orbRouteSteps').children["+i+"].classList.contains('og-picked')"),'round '+i);
}
await ev("OGFormulaPrefab.openSection('automation')");
await click('#simAutoInitialTab');
assert(await ev("document.querySelector('#simAutoInitialTab').getAttribute('aria-selected')==='true'&&!document.querySelector('#simInitialAutoPanel').hidden&&[...document.querySelectorAll('#simInitialAutoPanel .og-auto-switch')].every(b=>b.disabled)&&!document.querySelector('#simAutoInitialTab').closest('[inert]')"));
await click('#simAutoGameTab');
assert(await ev("!document.querySelector('#simGameAutoPanel').hidden"));
await ev("OGFormulaPrefab.openSection('simulation');document.querySelector('#orbModeCustom').click();OGFormulaPrefab.openSection('automation')");
await click('#simAutoInitialTab');
assert(await ev("!document.querySelector('#simInitialAutoPanel').hidden&&[...document.querySelectorAll('#simInitialAutoPanel .og-auto-switch')].every(b=>!b.disabled)"));
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=supernova]').click();OGFormulaPrefab.open('III','current')");
assert(await ev("!document.querySelector('#view-supernova .og-formula-dock,#view-supernova .og-formula-reference,#snElementFormula,#snTimelineEvent')&&document.querySelector('#snNovaAge').closest('.og-reset-timers')"));
await ev("document.querySelector('[data-symbol=H]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('SN_ELEMENT_H')||document.querySelector('#ogFormulaPopup .og-named-equation')!==null"));
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=blackhole]').click()");
const keys=await ev("[...new Set([...document.querySelectorAll('#bhRoot [data-bh-formula-key]')].map(e=>e.dataset.bhFormulaKey))]");
console.log('IV keys',keys);
for(const key of keys){
 await ev("OGFormulaPrefab.close()");
 await click('[data-bh-formula-key="'+key+'"]');
 assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&ogBlackholeSelectedItem()=== "+JSON.stringify(key)),key);
  await ev("OGFormulaPrefab.open('IV','current')");
  assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&!document.querySelector('#ogFormulaPopup .katex-error')"),key);
 if(key==='disk')assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('BH_UI_ACCRETION_DISK')"));
 if(key==='mass-effect')assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|term:mass'"));
}
await ev("OGFormulaPrefab.close();document.querySelector('[data-bh-node=\"1:4\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&document.querySelectorAll('#bhRoot [data-bh-action]:not(:disabled)').length===0"));
 await ev("OGFormulaPrefab.open('IV','current')");assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('BH_R1_4')"));
await ev("globalThis.timerFixture={...OGBlackHole.defaults(),singularityGameAge:125.2,bestSingularityGameTime:33.4};OGSimulationSession.register('fixture',{getState:()=>({cursor:999}),getFrame:()=>({energy:10,blackhole:timerFixture}),play(){},pause(){},reset(){},seek(){}});OGSimulationSession.select('fixture');document.querySelector('[data-view-target=blackhole]').click()");
assert(await ev("document.querySelector('#bhMainPanel .og-reset-timers').textContent.includes(OGResetTimers.format(125.2))&&document.querySelector('#bhMainPanel .og-reset-timers').textContent.includes(OGResetTimers.format(33.4))"));
assert.deepEqual(errors,[]);console.log('all replay round boundaries, actual initial automation clicks, III no inline formulas, IV item inspections and timer projection passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});