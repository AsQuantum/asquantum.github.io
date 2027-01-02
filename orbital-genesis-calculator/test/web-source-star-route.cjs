const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-star-route-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19742','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19742/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);





await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.openSection('simulation');document.querySelector('#orbModeRoute').click()");
const info=await ev("(()=>{const s=ogOrbitalCaseControls.getState();return {duration:s.duration,flow:s.timeFlow,route:OG_BEST_ROUTE.rounds,base:OG_BEST_ROUTE.replayRoundBaseSeconds,summary:document.querySelector('#orbRouteTime').textContent,steps:document.querySelector('#orbRouteSteps').children.length,incomplete:t('SOURCE_ROUTE_INCOMPLETE')}})()");
assert.equal(info.steps,info.route.length);assert(!info.summary.includes(info.incomplete));assert.ok(Math.abs(info.duration-info.base.reduce((a,b)=>a+b,0)/info.flow)<1e-6);
let elapsed=0,nodes=0;
for(const [i,stage] of info.route.entries()){
 await ev("document.querySelector('#orbRouteSteps').children["+i+"].click()");
 const s=await ev("(()=>{const s=ogOrbitalCaseControls.getState();return {time:s.cursor,nodes:s.frame.nodes.length,selected:[...document.querySelectorAll('#orbRouteSteps button')].findIndex(b=>b.classList.contains('og-picked'))}})()");
 assert.equal(s.selected,i);assert.ok(Math.abs(s.time-elapsed)<1e-6);assert.equal(s.nodes,nodes);
 elapsed+=info.base[i]/info.flow;nodes+=stage.bought.length;
 await ev("OGSimulationSession.seek("+JSON.stringify(elapsed)+")");
 assert.equal(await ev("ogOrbitalCaseControls.getState().frame.nodes.length"),nodes);
}
assert.equal(nodes,37);assert.equal(await ev("ogOrbitalCaseControls.getState().frame.event"),'complete');
for(const lang of ['en','ja','ko','zh']){
 await ev("document.querySelector('#language').value="+JSON.stringify(lang)+";document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert.equal(await ev("document.querySelector('#orbRouteSteps').children.length"),info.steps);
 assert(await ev("!document.querySelector('#orbRouteTime').textContent.includes(t('SOURCE_ROUTE_INCOMPLETE'))"));
}
assert.deepEqual(errors,[]);console.log('PASS actual file:// replay',info.summary,info.steps+' stages','37/37, all start/end selections, 4 languages, no exceptions');
}finally{ws?.close();chrome.kill();await wait(300);try{const parent=fs.realpathSync(os.tmpdir()),actual=fs.realpathSync(profile);if(p.dirname(actual)===parent&&p.basename(actual).startsWith('og-star-route-'))fs.rmSync(actual,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
