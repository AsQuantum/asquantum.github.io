const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore'});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#simAutoGameTab').click();document.querySelector('#simAutoBasicTab').click()");
assert.equal(await ev("document.querySelector('#orbGameAutoGrid').children.length"),10);
assert.equal(await ev("document.querySelector('#simInitialAutoGrid').children.length"),8);
assert.equal(await ev("document.querySelector('#orbGameAutoGrid [data-iv-auto-key]').dataset.ivAutoKey"),'singularity');
await ev("document.querySelector('#simAutoVoidTab').click()");
assert(await ev("document.querySelector('#simAutoBasicPanel').hidden&&!document.querySelector('#simAutoVoidPanel').hidden"));
assert.deepEqual(await ev("[...document.querySelectorAll('#simVoidAutoGrid [data-iv-auto-key]')].map(e=>e.dataset.ivAutoKey)"),['upgrades','research','burst','feed','trials']);
assert(await ev("[...document.querySelectorAll('[data-iv-auto-key]')].every(e=>e.dataset.gameUnlocked==='false')"));
const changes=await ev("(()=>{const keys=[...document.querySelectorAll('[data-iv-auto-key]')].map(e=>e.dataset.ivAutoKey);return keys.map(k=>{const q=()=>document.querySelector('[data-iv-auto-key='+k+']');const old=q().getAttribute('aria-pressed');q().click();return [k,old,q().getAttribute('aria-pressed')]})})()");
assert(changes.every(x=>x[1]!==x[2]));
const prefs=await ev("ogLowerAutomation().automation.blackhole");
for(const [k,,v] of changes)assert.equal(prefs[k],v==='true');
assert.equal(await ev("Object.hasOwn(ogLowerAutomation().automation.initial,'blackhole')"),false);
await ev("document.querySelector('#simAutoInitialTab').click()");
assert(await ev("document.querySelector('#simGameAutoPanel').hidden&&!document.querySelector('#simInitialAutoPanel').hidden"));
const initialToggle="document.querySelector('#simInitialAutoGrid [data-initial-auto-key=singularity]')";
assert.equal(await ev(initialToggle+".getAttribute('aria-pressed')"),'true');
assert.equal(await ev(initialToggle+".dataset.gameUnlocked"),'false');
await ev(initialToggle+".click()");
assert.equal(await ev("ogLowerAutomation().automation.initial.singularity"),false);
assert.equal(await ev("ogLowerAutomation().automation.blackhole.singularity"),changes.find(x=>x[0]==='singularity')[2]==='true');

await ev("document.querySelector('#simAutoGameTab').click()");
await ev("safeStorage.setItem('og-bh-research-choices',JSON.stringify({0:5,1:7,2:8}))");
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{'0':5,'1':7});
await c('Page.reload');await wait(1200);await ev("document.querySelector('[data-view-target=simulation]').click()");
assert(await ev("!document.querySelector('#simAutoVoidPanel').hidden"));
assert.equal(await ev("ogLowerAutomation().automation.initial.singularity"),false);
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{'0':5,'1':7});
await ev("safeStorage.setItem('og-bh-research-choices','{}')");
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{});

for(const [k,,v] of changes)assert.equal(await ev("document.querySelector('[data-iv-auto-key="+k+"]').getAttribute('aria-pressed')"),v);
for(const code of ['en','zh','ja']){await ev("document.querySelector('#language').value='"+code+"';document.querySelector('#language').dispatchEvent(new Event('change'))");assert(await ev("[...document.querySelectorAll('#simAutoBasicTab,#simAutoVoidTab,#simVoidAutoGrid strong')].every(e=>e.textContent.trim()&&!e.textContent.startsWith('SIM_AUTO_'))"));}
await ev("document.querySelector('[data-view-target=blackhole]').click();document.querySelector('#bhAutomationOpen').click()");assert(await ev("!!document.querySelector('#ogFormulaPopup .og-unified-automation')&&!document.querySelector('#simAutoVoidPanel').hidden"));
// Publish synthetic shared frames; IV updates on each publication, not a 350ms timer.
const refresh=await ev("(()=>{const S=OGSimulationSession,old=S.mode(),f=S.frame();let frame={...f,energy:1e150,blackhole:{...OGBlackHole.defaults(),born:true,mass:100,peak:100,dm:'1000000',remaining:80}};let cursor=0;S.register('iv-render-test',{getState:()=>({started:true,cursor}),getFrame:()=>frame,play(){},pause(){},reset(){},seek(){}});S.select('iv-render-test');const q=j=>document.querySelector('[data-bh-node=\"1:'+j+'\"]');q(4).click();const before={locked:q(4).classList.contains('locked'),disabled:document.querySelector('[data-bh-action=\"buy:1:4\"]').disabled,links:document.querySelectorAll('.bh-research-chain .bh-linked').length};const stable=q(4),samples=[];for(let i=0;i<32;i++){cursor=i*.07;frame={...frame,blackhole:{...frame.blackhole,research1:[0],remaining:80-i*.2}};const t=performance.now();S.publish();samples.push(performance.now()-t);if(document.querySelector('#bhMainPanel .bh-dial-center strong').textContent!==(80-i*.2).toFixed(1)+'s')throw Error('IV frame did not refresh');}const after={locked:q(4).classList.contains('locked'),disabled:document.querySelector('[data-bh-action=\"buy:1:4\"]').disabled,same:stable===q(4),selected:q(4).classList.contains('selected')};samples.sort((a,b)=>a-b);S.select(old);return {before,after,p50:samples[16],p95:samples[30]}})()");
assert.deepEqual(refresh.before,{locked:true,disabled:true,links:8});
assert.deepEqual(refresh.after,{locked:false,disabled:false,same:true,selected:true});
console.log('IV shared frame refresh and research I UI',refresh);
// Exercise actual 60x IV playback with a deterministic active-phase seed and a
// precomputed rolling buffer. Compare the playback cursor AND mass, not UI text alone.
await ev("OGFormulaPrefab.close();ogNovaControls.flow(2.53);ogNovaControls.speed(60);ogNovaControls.window(3)");
await wait(200);
const seedAt=await ev("(()=>{const C=ogNovaControls,M=SupernovaModel,B=OGBlackHole;const at=C.getState().computedEnd+10;let f=M.simulate({seconds:0,blackholeEnabled:true,fromStart:true}).points[0];f={...f,time:at,record:274,milestoneRecord:274,cap:B.HORIZON_LOG,blackhole:{...B.defaults(),born:true,active:true,remaining:1000,phaseDuration:1000,singularities:1,mass:0,peak:0}};C.seek(at,[{...f,time:0},f]);return at})()");
for(let i=0;i<120;i++){if(await ev("ogNovaControls.getState().computedEnd")>=seedAt+125)break;await wait(100)}
assert.ok(await ev("ogNovaControls.getState().computedEnd")>=seedAt+100,'IV forecast buffer prepared');
const before=await ev("(()=>{const C=ogNovaControls;C.play();return {cursor:C.getState().cursor,mass:C.getFrame().blackhole.mass,wall:performance.now()}})()");
await wait(1100);
const after=await ev("(()=>{const C=ogNovaControls;C.pause();return {cursor:C.getState().cursor,mass:C.getFrame().blackhole.mass,wall:performance.now(),flow:C.getState().flow}})()");
const realSpeed=(after.cursor-before.cursor)/((after.wall-before.wall)/1000);
assert.ok(realSpeed>45&&realSpeed<75,JSON.stringify({before,after,realSpeed}));
const expectedMass=(after.cursor-before.cursor)*(.00021/Math.LN10)*3*2.53;assert.ok(Math.abs((after.mass-before.mass)-expectedMass)<.0001,JSON.stringify({before,after,expectedMass}));
console.log('IV buffered playback speed',realSpeed,'mass delta',after.mass-before.mass);
assert.deepEqual(errors,[]);console.log('IV game automation tabs, locks, preferences, initial separation and languages passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});