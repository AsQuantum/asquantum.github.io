const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19681','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19681/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('og-view','simulation');localStorage.setItem('og-control-state',JSON.stringify({open:true,mode:'simulation'}));localStorage.setItem('og-sim-start-preset','normal-inherited');"});await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);







await ev("ogNovaControls.window(.1);ogNovaControls.reset()");
async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(100)}throw Error('Timeout '+expr)}
await until("ogNovaControls.getState().computedEnd>=5.9");
await ev("ogNovaControls.seek(4);ogNovaControls.seek(1);");
await until("ogNovaControls.getState().computedEnd>=3");
const toggle=await ev(`(()=>{const C=ogNovaControls;globalThis.__beforeToggle=OGTimeline.sample(C.getFrames(),3+1e-9);globalThis.__anchor=C.getFrame();document.querySelector('#orbGameAutoGrid [data-game-auto-key=group-0]').click();return {state:C.getState(),option:OGSimulationSettings.nova().automation.groups[0],anchor:__anchor.time}})()`);
assert.equal(toggle.option,false);assert.equal(toggle.state.computedEnd,toggle.anchor);
await until("ogNovaControls.getState().computedEnd>=3");
const b=await ev(`(()=>{const C=ogNovaControls,actual=OGTimeline.sample(C.getFrames(),3+1e-9),expected=SupernovaModel.simulate({...OGSimulationSettings.nova(),resume:C.getFrame(),seconds:actual.time-C.getFrame().time}).points.at(-1);return {actual:actual.purchases,expected:expected.purchases,old:__beforeToggle.purchases,at:actual.time,energy:actual.energy,expectedEnergy:expected.energy}})()`);
console.log('toggle',JSON.stringify({toggle,b}));assert.deepEqual(b.actual,b.expected);assert.notDeepEqual(b.actual,b.old);

// Toggle the projected pocket switch as well as the canonical control.
await ev("document.querySelector('[data-full-section=automation]').click();OGFormulaPrefab.openSection('automation')");
await wait(200);
const pocket=await ev(`(()=>{const C=ogNovaControls,root=document.querySelector('[data-shared-panel-view]'),b=root?.querySelector('[data-game-auto-key=group-0]');if(!b)throw Error('Missing projected switch');b.click();return {option:OGSimulationSettings.nova().automation.groups[0],state:C.getState()}})()`);
assert.equal(pocket.option,true);assert.equal(pocket.state.computedEnd,pocket.state.cursor);
await until("ogNovaControls.getState().computedEnd>=3");
// Rewind again, turn off native purchase, use a real purchase button while paused.
await ev("ogNovaControls.seek(3);ogNovaControls.seek(1);OGFormulaPrefab.close();document.querySelector('[data-view-target=orbital]').click();document.querySelector('#orbGameAutoGrid [data-game-auto-key=group-0]').click();for(const k of ['collapse','nova'])document.querySelector('#orbGameAutoGrid [data-game-auto-key='+k+']').click();document.querySelector('[data-iv-auto-key=singularity]').click();ogSetGenesisAuto('genesis',false);ogSetGenesisAuto('freeze',false)");
await until("ogNovaControls.getState().computedEnd>=3");
const pre=await ev(`(()=>{const C=ogNovaControls,f=C.getFrame();globalThis.__pAudit=[];const orig=SupernovaModel.simulate;SupernovaModel.simulate=function(o){const r=orig.call(this,o);if(o.manualPurchases?.length)__pAudit.push({at:o.resume.time,requests:o.manualPurchases,events:r.events,frame:r.points.at(-1),elapsed:r.elapsed});return r};const old=OGTimeline.sample(C.getFrames(),3+1e-9);document.querySelector('.og-orbit-row[data-orbit="0"] .og-next-buy').click();return {state:C.getState(),old:old.purchases[0],n:f.purchases[0]}})()`);
assert.equal(pre.state.pendingPurchases,1);assert.equal(pre.old,pre.n);
await ev("ogNovaControls.speed(1);ogNovaControls.play()");
await until("ogNovaControls.getState().pendingPurchases===0");
await ev("ogNovaControls.pause()");
const buy=await ev("(()=>{const C=ogNovaControls,a=__pAudit[0];return {audit:__pAudit.length,success:a.events.some(e=>e.requestId===a.requests[0].requestId),n:a.frame.purchases[0],at:a.at+a.elapsed,state:C.getState()}})()");
assert.equal(buy.audit,1);assert(buy.success);assert(buy.n>pre.n);
await until("ogNovaControls.getState().computedEnd>=3");
assert.equal(await ev("OGTimeline.sample(ogNovaControls.getFrames(),3+1e-9).purchases[0]"),buy.n);
// Failure on an invalid request must be consumed, never credited or retried.
await ev("ogNovaControls.branch({kind:'bhUpgrade',index:999});ogNovaControls.play()");
await until("ogNovaControls.getState().pendingPurchases===0");
await ev("ogNovaControls.pause()");
const failed=await ev("(()=>{const a=__pAudit.at(-1);return {count:__pAudit.length,success:a.events.some(e=>e.requestId===a.requests[0].requestId)}})()");
assert.equal(failed.count,2);assert.equal(failed.success,false);
console.log('PASS rewind + native/pocket automation, real manual purchase, failed purchase consumption',JSON.stringify({pocket,pre,buy,failed}));
assert.deepEqual(errors,[]);

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
