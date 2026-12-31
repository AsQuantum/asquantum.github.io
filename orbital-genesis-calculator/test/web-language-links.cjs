const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19861','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19861/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');


const base=pathToFileURL(p.resolve('index.html')).href;
const info=()=>ev("({lang,query:new URL(location.href).searchParams.get('lang'),hash:location.hash,marker:window.languageTestMarker,stored:safeStorage.getItem('og-lang'),other:new URL(location.href).searchParams.get('test')})");
const check=async(expectedLang,hash)=>{for(let i=0;i<40;i++){const s=await info();if(s.lang===expectedLang&&s.query===expectedLang&&s.hash===hash&&s.stored===expectedLang)return s;await wait(100)}assert.fail(JSON.stringify(await info()))};
await c('Page.navigate',{url:base+'?lang=ja&test=keep#events/christmas/telescope/winter'});await wait(1800);await check('ja','#events/christmas/telescope/winter');
await ev("window.languageTestMarker=42;safeStorage.setItem('og-lang','en')");
await c('Page.reload');await wait(1800);await check('ja','#events/christmas/telescope/winter');
await ev('window.languageTestMarker=42');
await ev("document.querySelector('#language').value='ko';document.querySelector('#language').dispatchEvent(new Event('change'))");
let s=await check('ko','#events/christmas/telescope/winter');assert.equal(s.marker,42);assert.equal(s.other,'keep');
await ev("document.querySelector('[data-view-target=cosmic-web]').click();document.querySelector('#cw-tab-flow').click()");
await check('ko','#cosmic-web/flow');
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
await check('zh','#cosmic-web/flow');
await ev('history.back()');await check('ko','#cosmic-web/map');
await ev('history.forward()');await check('zh','#cosmic-web/flow');
await c('Page.navigate',{url:base+'#false-vacuum/research'});await wait(1800);await check('zh','#false-vacuum/research');
await c('Page.navigate',{url:base+'?lang=bad#star-map'});await wait(1800);await check('zh','#star-map');
await c('Page.navigate',{url:base+'?lang=en#control-panel/formula/vi/distortions'});await wait(1800);await check('en','#control-panel/formula/vi/distortions');
assert.deepEqual(errors,[]);
console.log('PASS four URL languages, explicit query vs saved preference, bare link, invalid language, preserved query/hash, history and in-page switching without reload');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
