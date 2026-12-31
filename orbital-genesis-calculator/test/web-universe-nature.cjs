const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19569','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19569/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('[data-view-target=multiverse]').click()");
assert.equal(await ev("document.querySelectorAll('.late-nature-dot').length"),10);
assert.equal(await ev("document.querySelectorAll('.late-nature-dot:disabled').length"),10);
assert(await ev("document.querySelector('.late-nature-history-detail').textContent.includes(t('LATE_NATURE_UNAVAILABLE'))"));
await ev("(()=>{const o=OGGenesisRuntime.calculationConfig({lateProfile:OGGenesisRuntime.profile(12),power:100,startPreset:'normal-nature',priorMassLog:1000,natureSeed:17,natureRareChance:0}),f=SupernovaModel.simulate({...o,seconds:0}).points.at(-1),s=structuredClone(f.genesis);for(let i=0;i<9;i++)OGGenesisRuntime.drawNature(s);globalThis.__natureFrame={...f,genesis:s};const noop=()=>{};OGSimulationSession.register('nature-test',{getState:()=>({started:true}),getFrame:()=>__natureFrame,play:noop,pause:noop,reset:noop,seek:noop});OGSimulationSession.select('nature-test')})()");
assert.equal(await ev("document.querySelectorAll('.late-nature-dot.is-normal').length"),9);
assert.equal(await ev("document.querySelectorAll('.late-nature-dot.is-gold').length"),1);
assert(await ev("document.querySelector('.late-nature-history-detail').textContent.includes(t('LATE_NATURE_NOW'))"));
await ev("document.querySelectorAll('.late-nature-dot')[7].click()");
assert(await ev("document.querySelector('.late-nature-history-detail').textContent.includes('2 '+t('LATE_NATURE_AGO'))"));
await ev("OGSimulationSession.publish()");
assert(await ev("document.querySelector('.late-nature-history-detail').textContent.includes('2 '+t('LATE_NATURE_AGO'))"));
await ev("(()=>{const s=structuredClone(__natureFrame.genesis);OGGenesisRuntime.drawNature(s);__natureFrame={...__natureFrame,genesis:s};OGSimulationSession.publish()})()");
assert(await ev("document.querySelector('.late-nature-history-detail').textContent.includes(t('LATE_NATURE_NOW'))"));
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");
const report=await ev("(()=>{const key=OGFormulaPrefab.mainFormulaKeys().find(k=>k.endsWith('catalog:VI:nature'));OGFormulaPrefab.inspectMainFormula(key);const r=document.querySelector('#ogFullFormula [data-search-target]');return {key,lines:[...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex),errors:r.querySelectorAll('.katex-error').length,text:r.textContent}})()");
assert.equal(report.errors,0);assert(report.lines.some(x=>x.includes('86')&&x.includes('14'))&&report.lines.some(x=>x.includes('35\\%'))&&report.lines.some(x=>x.includes('4\\%')));assert(report.lines.some(x=>x.includes("100\\%")&&x.includes("=9")));assert(!report.lines.some(x=>x.includes("17.98")));
await ev("document.querySelector('[data-view-target=multiverse]').click()");
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await ev("document.querySelector('[aria-controls=lateVI-late_multi-pane-1]').click()");await wait(300);
assert(await ev("(()=>{const d=document.querySelector('.late-nature-history'),x=[...d.children];return x.length===10&&x.every(b=>{const r=b.getBoundingClientRect();return r.width>0&&Math.abs(r.width-r.height)<0.1})&&x.at(-1).getBoundingClientRect().right<=d.getBoundingClientRect().right+1})()"));
assert.deepEqual(errors,[]);
console.log('PASS trait probability directory, rolling history, selected history, updates and mobile circle layout');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
