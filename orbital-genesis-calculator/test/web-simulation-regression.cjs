const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19627','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19627/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);





await ev("document.querySelector('.app-nav [data-view-target=orbital]').click()");
console.log('initial',JSON.stringify(await ev("({s:ogNovaControls.getState(),preset:document.getElementById('simStartPreset').value,errors:typeof OGWide})")));
await ev("globalThis.__errs=[];addEventListener('error',e=>__errs.push(e.message));");
if(process.argv.includes('--late')){
 await ev("document.getElementById('simStartPreset').value='normal-full';document.getElementById('simStartPreset').dispatchEvent(new Event('change',{bubbles:true}))");
 await wait(1200);
}
await ev("ogNovaControls.play()");
await wait(2000);
console.log('playing',JSON.stringify(await ev("({s:ogNovaControls.getState(),f:ogNovaControls.getFrame()?.energy,err:__errs})")));
console.log('before',JSON.stringify(await ev("({s:ogNovaControls.getState(),a:document.getElementById('snGameNova').checked})")));
await ev("document.getElementById('snGameNova').click()");
console.log('immediate',JSON.stringify(await ev("({s:ogNovaControls.getState(),err:__errs})")));
await wait(1200);
console.log('after',JSON.stringify(await ev("({s:ogNovaControls.getState(),a:document.getElementById('snGameNova').checked,err:__errs})")));
console.log('exceptions',JSON.stringify(errors).slice(0,5000));

// Test the actual shared automation buttons, not just hidden input handlers.
// Clicking while playback is running must discard buffered future frames.
for(const selector of ['[data-game-auto-key="group-0"]','[data-initial-auto-key="buy"]','[data-iv-auto-key="singularity"]','[data-genesis-auto-key="genesis"]']){
 const info=await ev("(()=>{const b=document.querySelector("+JSON.stringify(selector)+"),before=ogNovaControls.getState(),was=b.getAttribute('aria-pressed');b.click();const after=ogNovaControls.getState(),now=document.querySelector("+JSON.stringify(selector)+").getAttribute('aria-pressed');return {before,after,was,now,errors:__errs.slice()}})()");
 console.log('toggle',selector,JSON.stringify(info));
 assert.notEqual(info.was,info.now,selector);
 assert(info.after.playing&&Math.abs(info.after.cursor-info.before.cursor)<1e-8,selector);
 assert(Math.abs(info.after.computedEnd-info.after.cursor)<1e-8,selector+' stale forecast');
 let state;for(let i=0;i<20;i++){await wait(100);state=await ev("ogNovaControls.getState()");if(state.computedEnd>state.cursor)break;}
 assert(state.computedEnd>state.cursor,selector+' did not resume forecast');
}
await ev("ogNovaControls.pause()");
const touch=await ev("(()=>{const before=ogNovaControls.getState(),energy=ogNovaControls.getFrame().energy;ogNovaControls.branch({kind:'lower',action:'touch'});const after=ogNovaControls.getState();return {before,after,energy,next:ogNovaControls.getFrame().energy,nondecreasing:OGWide.cmp(ogNovaControls.getFrame().energy,energy)>=0,errors:__errs.slice()}})()");
console.log('touch',JSON.stringify(touch));assert(touch.nondecreasing&&touch.after.computedEnd===touch.after.cursor);
assert.deepEqual(errors,[]);
const worker=await ev("(async()=>await new Promise(resolve=>{const r=OGForecastRunner('nova');r.submit({...OGSimulationSettings.nova(),seconds:.1},v=>{r.cancel();resolve({ok:true,elapsed:v.elapsed})},e=>{r.cancel();resolve({error:String(e)})})}))()",true);
assert(worker?.ok,JSON.stringify(worker));assert.deepEqual(errors,[]);console.log('worker',JSON.stringify(worker));
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});