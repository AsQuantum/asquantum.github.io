const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19583','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19583/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

// Audit the actual canonical tree, rather than the removed popup select menus.
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.open('combined','energy')");

for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'))");
 for(const [id,anchor,view,key] of [['core','snBoost','supernova','SN_UNUSED_CORE_PANEL'],['dust','orbCollapseDustBoost','orbital','OR_COLLAPSE_DUST_BOOST']]){
  await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.inspectMainFormula('combined|term:"+id+"')");
  assert(await ev("!!document.querySelector('#ogFullFormula [data-search-target] .og-tree-locate')"));
  await ev("document.querySelector('#ogFullFormula [data-search-target] .og-tree-locate').click()");
  await wait(200);
  const v=await ev("(()=>{const e=document.getElementById('"+anchor+"');return {visible:!document.getElementById('view-"+view+"').hidden,flash:e.classList.contains('og-formula-flash'),text:e.textContent}})()");
  assert(v.visible&&v.flash,JSON.stringify(v));assert(v.text.includes('×')&&v.text.includes('^'),JSON.stringify(v));
  assert(!v.text.includes('{BOOST}'),v.text);
 }
}
console.log('PASS unused resource formula buttons locate the exact panel row in three languages');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
