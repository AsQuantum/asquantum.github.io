const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19645','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19645/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);






await ev("document.querySelector('[data-view-target=genesis]').click();document.querySelector('#late-origin-tree .late-tabs button:nth-child(4)').click();document.querySelector('#simStartPreset').value='normal-full';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}));ogSetGenesisAuto('freeze',false);ogSetGenesisAuto('repeat',true);ogSetGenesisAuto('genesis',true);ogNovaControls.speed(1);ogNovaControls.reset()");
for(let i=0;i<80;i++){if(await ev("ogNovaControls.getState().computedEnd>=2"))break;await wait(100)}
console.log('before',await ev("JSON.stringify({state:OGSimulationSession.state(),genesis:OGSimulationSession.frame()?.genesis?.rung,preset:document.querySelector('#simStartPreset').value})"));
await ev("ogNovaControls.play()");await wait(2600);await ev("ogNovaControls.pause()");
console.log('after',await ev("JSON.stringify({state:OGSimulationSession.state(),frame:((f)=>({origin:f?.genesis?.origin,repeat:f?.genesis?.repeat,totalGenesis:f?.totalGenesis,totalOrigin:f?.totalOrigin,rung:f?.genesis?.rung}))(OGSimulationSession.frame()),display:document.querySelector('#lateVOrigin').textContent,rows:[...document.querySelectorAll('[data-origin-repeat]')].map(b=>b.textContent),footer:document.querySelector('.late-genesis-wallet').textContent})"));
await ev("document.querySelector('[data-view-target=simulation]').click()");
await wait(100);
const data=await ev("(()=>{const f=OGSimulationSession.frame(),ids=['LATE_ORIGIN','LATE_TOTAL_ORIGIN','LATE_GENESIS_COUNT'];return {frame:[f.genesis.origin,f.genesis.totalOrigin,f.genesis.totalGenesis].map(v=>OGWide.formatSimulationValue(v,lang)),metrics:ids.map(k=>{const e=document.querySelector('#snOutputs [data-metric='+k+']');return [e?.lastElementChild.textContent,e?.hidden]})}})()");
assert.deepEqual(data.metrics.map(x=>x[0]),data.frame);assert(data.metrics.every(x=>x[1]===false));
assert(await ev("(()=>{const f=OGSimulationSession.frame(),rows=[...document.querySelectorAll('#late-origin-tree [data-origin-repeat]')];return rows.length===2&&rows.every((e,i)=>e.textContent.includes('Lv '+f.genesis.repeat[i]))})()"));
console.log('PASS actual simulation readouts',data);
await ev("document.querySelector('#simStartPreset').value='primordial';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('[data-view-target=genesis]').click()");
const early=await ev("(()=>{const f=OGSimulationSession.frame(),o=OGSimulationSettings.nova();return {hasGenesis:!!f?.genesis,lateProfile:o.lateProfile,origin:document.querySelector('#lateVOrigin').textContent,total:document.querySelector('#lateVTotalOrigin').textContent,count:document.querySelector('#lateVTotalGenesis').textContent,rows:[...document.querySelectorAll('[data-origin-repeat]')].map(e=>e.textContent)}})()");
assert.equal(early.hasGenesis,false);assert.equal(early.lateProfile,null);assert.deepEqual([early.origin,early.total,early.count],['—','—','—']);assert(early.rows.every(x=>x.includes('Lv —')));
await ev("document.querySelector('[data-view-target=simulation]').click()");
assert(await ev("[...document.querySelectorAll('#snOutputs [data-metric=LATE_ORIGIN],#snOutputs [data-metric=LATE_TOTAL_ORIGIN],#snOutputs [data-metric=LATE_GENESIS_COUNT]')].every(e=>e.hidden)"));
console.log('PASS primordial isolation',early);
// Boundary fixture: exercise the real UI/session with an e1000 snapshot, not a fake session adapter.
await ev("document.querySelector('[data-view-target=genesis]').click();ogNovaControls.pause()");
const pre=await ev("(()=>{const f=OGSimulationSession.frame(),W=OGWide;return [999,1000].map(n=>SupernovaModel.primordialGenesis({...f,peak:W.fromLogValue(n),totalPeak:W.fromLogValue(n),challenge:null}).ready)})()");
assert.deepEqual(pre,[false,true]);
const queuedAt=await ev(`(()=>{const frames=ogNovaControls.getFrames().slice(),base=frames.at(-1),at=base.time+1,v=OGWide.fromLogValue(1000);frames.push({...base,time:at,totalPeak:v,challenge:null,blackhole:{...base.blackhole,trial:-1}});ogNovaControls.seek(at,frames);return at})()`);
assert(await ev("!document.querySelector('.late-genesis-ready button').disabled"));
await ev("document.querySelector('.late-genesis-ready button').click()");
assert.equal(await ev("ogNovaControls.getState().pendingResets"),1);
assert.equal(await ev("OGSimulationSession.state().primordialCompleted"),false);
await ev("ogNovaControls.play()");
for(let i=0;i<40&&!await ev("OGSimulationSession.state().primordialCompleted");i++)await wait(50);
const terminal=await ev("OGSimulationSession.state()");
const terminalAt=terminal.cursor;
assert(Math.abs(terminalAt-queuedAt-.05/terminal.flow)<1e-7);
assert(terminal.primordialCompleted&&!terminal.playing);assert.equal(terminal.cursor,terminalAt);assert.equal(terminal.computedEnd,terminalAt);
await ev("ogNovaControls.play();ogNovaControls.seek("+String(terminalAt+1)+");ogNovaControls.refreshAutomation()");
await wait(250);
assert.equal(await ev("OGSimulationSession.state().cursor"),terminalAt);assert.equal(await ev("OGSimulationSession.state().computedEnd"),terminalAt);
assert(await ev("!OGSimulationSession.frame().genesis && document.querySelector('.late-genesis-ready button').disabled"));
await ev("ogNovaControls.seek("+String(terminalAt-1)+")");
assert.equal(await ev("OGSimulationSession.state().primordialCompleted"),false);
assert(await ev("OGSimulationSession.state().cursor<"+String(terminalAt)));
console.log('PASS primordial terminal, blocked forward/play and rewind');

console.log('errors',JSON.stringify(errors));
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});