const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19680','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19680/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('og-view','simulation');localStorage.setItem('og-control-state',JSON.stringify({open:true,mode:'simulation'}));localStorage.setItem('og-sim-start-preset','normal-inherited');"});await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);






await ev("ogNovaControls.window(.1);ogNovaControls.reset()");
for(let i=0;i<80;i++){if(await ev("ogNovaControls.getState().computedEnd>=5.9"))break;await wait(100)}
assert(await ev("ogNovaControls.getState().computedEnd>=5.9"));
const back=await ev(`(()=>{const c=ogNovaControls;c.seek(4);const source=c.getFrames().slice();globalThis.__oldDrag=source;const anchor=OGTimeline.sample(source,1+1e-9);c.branch({kind:'singularity'});c.seek(1,source);return {state:c.getState(),anchor:anchor.time,energy:c.getFrame().energy,expected:anchor.energy,last:c.getFrames().at(-1).time}})()`);
assert.equal(back.state.cursor,back.anchor);assert.equal(back.state.computedEnd,back.anchor);assert.equal(back.last,back.anchor);assert.deepEqual(back.energy,back.expected);assert.equal(back.state.pendingResets,0);
const forward=await ev("(()=>{const c=ogNovaControls;c.seek(4,__oldDrag);return c.getState()})()");
assert.equal(forward.computedEnd,back.anchor);assert.equal(forward.cursor,back.anchor);
for(let i=0;i<100;i++){if(await ev("ogNovaControls.getState().cursor>=4-1e-8"))break;await wait(100)}
assert(await ev("ogNovaControls.getState().cursor>=4-1e-8"));
const slider=await ev(`(()=>{const c=ogNovaControls,e=document.querySelector('#snTimeline');e.value='1500';e.dispatchEvent(new Event('input',{bubbles:true}));return {state:c.getState(),last:c.getFrames().at(-1).time}})()`);
assert(slider.state.cursor<4);assert.equal(slider.state.computedEnd,slider.state.cursor);assert.equal(slider.last,slider.state.cursor);
assert.deepEqual(errors,[]);console.log('PASS rewind invalidates future, cancels queued input, refuses stale drag source and recalculates; actual slider event',back.anchor,slider.state.cursor);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
