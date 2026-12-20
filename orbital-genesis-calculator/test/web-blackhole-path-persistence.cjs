const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19648','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19648/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

 await ev("safeStorage.setItem('og-bh-research-choices',JSON.stringify({0:4,1:6}));document.querySelector('#simStartPreset').value='normal-full';ogNovaControls.reset()");
 for(let i=0;i<80;i++){if(await ev("ogNovaControls.getState().computedEnd>=.05"))break;await wait(100)}
 assert(await ev("ogNovaControls.getState().computedEnd>=.05"));
 await ev("ogNovaControls.seek(.05);ogNovaControls.suspend();document.querySelector('[data-view-target=blackhole]').click();OGSimulationSession.select('sim')");
 const fund=()=>ev("(()=>{const f=ogNovaControls.getFrame();Object.assign(f.blackhole,{born:true,mass:90,peak:90,dm:'1000000',earned:'1000000',singularities:1});OGSimulationSession.publish();ogInspectBlackholeResearch(2,4);return f.blackhole.researchChoices})()");
 assert.deepEqual(await fund(),{0:4,1:6});
 assert(await ev("!document.querySelector('[data-bh-action=redefine]').disabled"));
 await ev("document.querySelector('[data-bh-action=redefine]').click()");
 assert.equal(await ev("localStorage.getItem('og-bh-research-choices')"),null);
 assert.deepEqual(await ev("ogNovaControls.getFrame().blackhole.researchChoices"),{});
 assert(await ev("ogNovaControls.getFrame().blackhole.research2.every(i=>i<4||i>7)"));
 const settle=async()=>{assert.equal(await ev('ogNovaControls.getState().pendingPurchases'),1);await ev('ogNovaControls.play()');for(let i=0;i<100&&await ev('ogNovaControls.getState().pendingPurchases')>0;i++)await wait(50);await ev('ogNovaControls.pause()');assert.equal(await ev('ogNovaControls.getState().pendingPurchases'),0)};
 await fund();await ev("document.querySelector('[data-bh-node=\"2:5\"]').click();document.querySelector('[data-bh-action=\"buy:2:5\"]').click()");
 await settle();assert.deepEqual(await ev("JSON.parse(localStorage.getItem('og-bh-research-choices'))"),{0:5});
 await fund();await ev("document.querySelector('[data-bh-node=\"2:7\"]').click();document.querySelector('[data-bh-action=\"buy:2:7\"]').click()");
 await settle();assert.deepEqual(await ev("JSON.parse(localStorage.getItem('og-bh-research-choices'))"),{0:5,1:7});
 assert.equal(await ev("document.querySelectorAll('.bh-trial-threshold').length"),5);
 assert(await ev("[...document.querySelectorAll('.bh-trial-threshold')].every(e=>!e.hidden&&e.getClientRects().length>0)"));
 await c('Page.reload');await wait(1500);
 assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{0:5,1:7});
 for(const preset of ['normal-full','normal-inherited']){
  await ev("document.querySelector('#simStartPreset').value='"+preset+"';ogNovaControls.reset();ogNovaControls.suspend()");
  assert.deepEqual(await ev("ogNovaControls.getFrames()[0].blackhole.research2.filter(i=>i>=4&&i<=7)"),[5,7]);
 }
 assert.deepEqual(errors,[]);console.log('PASS actual redefine, reselection, storage reload, normal presets, persistent trial thresholds');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
