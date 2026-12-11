const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19643','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19643/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("document.querySelector('[data-view-target=multiverse]').click()");
const result=await ev(`(()=>{
const S=OGSimulationSession,B=OGBlackHole,M=OGMultiverseSelection,d=OGDistortionDraft,old=S.mode(),saved=d.snapshot(),base=S.frame();
const D=M.empty();D[5]=4;d.update({levels:D,power:100});
const summary=()=>{const e=document.querySelector('.late-dist-summary-grid');return {source:e.dataset.powerSource,power:Number(e.dataset.power),first:e.querySelector('.late-dist-summary-metric strong').textContent,lower:document.querySelector('#daPower').value}};
let f={...base,genesis:{...base.genesis,distortions:D,rung:70},blackhole:{...B.defaults(),born:true,active:true,levels:[80,10,10],extraPower:10,mass:100,peak:100}};
const out=[summary()];
S.register('distortion-power-test',{getState:()=>({started:true,cursor:1}),getFrame:()=>f,play(){},pause(){},reset(){},seek(){}});S.select('distortion-power-test');out.push(summary());
f={...f,blackhole:{...f.blackhole,levels:[120,10,10]}};S.publish();out.push(summary());
d.update({power:80});out.push(summary());S.select(old);out.push(summary());d.update(saved);return out
})()`);
assert.deepEqual(result.map(x=>x.source),['input','simulation','simulation','simulation','input']);
assert.deepEqual(result.map(x=>x.power),[100,101,141,141,80]);
assert.deepEqual(result.map(x=>x.lower),['100','100','100','80','80']);
assert.notEqual(result[1].first,result[2].first);
assert.equal(result[2].first,result[3].first);
assert.deepEqual(errors,[]);
console.log('PASS independent and live power sources, no double penalty, fallback',JSON.stringify(result));
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
