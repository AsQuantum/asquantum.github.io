const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19643','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19643/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
const values=await ev(`(()=>{const select=(view,root)=>{document.querySelector('[data-view-target='+view+']').click();return [...document.querySelectorAll(root+' .late-detail .og-resource-value')].map(x=>[x.dataset.resource,x.textContent])};return {genesis:select('genesis','#lateV'),multi:select('multiverse','#lateVI'),law:select('freeze','#lateVII')}})()`);
assert(values.genesis.some(x=>x[0]==='origin'&&x[1]==='5'),JSON.stringify(values));
assert(values.multi.some(x=>x[0]==='shards'&&x[1]==='60'),JSON.stringify(values));
assert(values.law.some(x=>x[0]==='heat'&&x[1]==='4'),JSON.stringify(values));
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-view-target=genesis]').click()");
 const detail=await ev("(()=>{const item=document.querySelector('#lateV .late-node [data-i=LATE_INHERIT_3]');item.closest('button').click();const panel=item.closest('.late-inspect-layout').querySelector('.late-detail');return [...panel.querySelectorAll('.late-rule-line')].map(x=>[x.querySelector('[data-i]').dataset.i,x.querySelector('b').textContent])})()");
 assert(detail.some(x=>x[0]==='LATE_PURCHASE_REQUIREMENT'));
 assert(detail.some(x=>x[0]==='LATE_GENESIS_COUNT'&&x[1]==='≥ 14'));
 assert(!detail.some(x=>x[0]==='LATE_REQUIREMENT'));
}
assert.deepEqual(errors,[]);
console.log('PASS source upgrade costs use original resource icon markup, not currency text');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
