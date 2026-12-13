const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19680','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19680/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('og-view','simulation');localStorage.setItem('og-control-state',JSON.stringify({open:true,mode:'simulation'}));localStorage.setItem('og-sim-start-preset','normal-inherited');"});await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);







await ev("ogNovaControls.window(.1);ogNovaControls.reset()");
async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(100)}throw Error('Timeout '+expr)}
await until("ogNovaControls.getState().computedEnd>=5.9");
await until("document.querySelectorAll('#snChart polyline').length===6");await wait(900);
const back=await ev(`(()=>{const c=ogNovaControls;c.seek(4);globalThis.__oldFrames=c.getFrames().slice();globalThis.__oldCurve=document.querySelector('#snChart polyline');const anchor=OGTimeline.sample(__oldFrames,1+1e-9);c.branch({kind:'singularity'});c.seek(1);return {state:c.getState(),same:c.getFrame()===anchor,prefix:__oldFrames.every((f,i)=>c.getFrames()[i]===f)}})()`);
assert.equal(back.state.cursor,1);assert(back.state.computedEnd>=5.9);assert(back.same&&back.prefix);assert.equal(back.state.pendingResets,0);
await ev("ogNovaControls.seek(4)");
assert(await ev("ogNovaControls.getFrame()===OGTimeline.sample(__oldFrames,4+1e-9)"));
await ev("ogNovaControls.seek(1);ogNovaControls.speed(1);globalThis.__calls=0;globalThis.__orig=SupernovaModel.simulate;SupernovaModel.simulate=function(o){__calls++;return __orig.call(this,o)};ogNovaControls.play()");
await wait(450);await ev("ogNovaControls.pause()");
const replay=await ev("(()=>{const c=ogNovaControls;return {state:c.getState(),calls:__calls,same:c.getFrame()===OGTimeline.sample(__oldFrames,c.getState().cursor+1e-9)}})()");
assert(replay.state.cursor>1&&replay.state.cursor<2);assert.equal(replay.calls,0);assert(replay.same);
assert(await ev("__oldCurve!==null&&document.querySelector('#snChart polyline')===__oldCurve"));
const slider=await ev(`(()=>{const c=ogNovaControls,e=document.querySelector('#snTimeline');e.value='500';e.dispatchEvent(new Event('input',{bubbles:true}));return {state:c.getState(),same:c.getFrame()===OGTimeline.sample(__oldFrames,.5+1e-9)}})()`);
assert.equal(slider.state.cursor,.5);assert(slider.same);assert.equal(slider.state.computedEnd,back.state.computedEnd);
await ev("ogNovaControls.window(.2)");await until("ogNovaControls.getState().computedEnd>=12");assert(await ev("__oldFrames.every((f,i)=>ogNovaControls.getFrames()[i]===f)"));await ev("ogNovaControls.window(.1)");
await ev("ogNovaControls.seek(1);document.querySelector('#orbGameAutoGrid [data-game-auto-key=group-0]').click()");
const branch=await ev("(()=>{const c=ogNovaControls;return {state:c.getState(),same:c.getFrame()===OGTimeline.sample(__oldFrames,1+1e-9)}})()");
assert.equal(branch.state.computedEnd,1);assert.equal(branch.same,false);
// Seek outside the newly computed range, then play immediately from the
// selected settled frame. Later forecast completion cannot move the cursor.
const jump=await ev(`(()=>{const c=ogNovaControls;c.seek(5.5,__oldFrames);const before=c.getState();c.speed(1);c.play();return {before,after:c.getState()}})()`);
assert.equal(jump.before.cursor,1);assert.equal(jump.after.cursor,1);
await wait(600);await ev("ogNovaControls.pause()");
const after=await ev("ogNovaControls.getState()");
assert(after.cursor>=1&&after.cursor<2.2,JSON.stringify(after));
await until("ogNovaControls.getState().computedEnd>=5.5");
assert.equal(await ev("ogNovaControls.getState().cursor"),after.cursor);
assert.deepEqual(errors,[]);console.log('PASS read-only rewind, exact cached frame replay, no model calls, branch invalidation and no delayed seek jump',{replay,after});
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
