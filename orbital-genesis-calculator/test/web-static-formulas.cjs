const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);


await ev("document.querySelector('[data-view-target=orbital]').click();OGFormulaPrefab.open('combined','energy')");
await wait(100);
await ev("OGFormulaPrefab.showGroup('combined','term:revolution')");
const summary=await ev("(()=>{const items=OGCombinedFormulas.energyTerms();return {n:items.length,terms:items.map(x=>x.id),direct:[...document.querySelectorAll('.og-equation-sheet [data-source-group]')].map(e=>e.dataset.sourceGroup),live:document.querySelectorAll('.og-composed-live,.og-popup-value').length}})()");
console.log(summary);assert(summary.n>=20);assert(summary.direct.includes('element:O'));assert(!summary.direct.includes('element:H'));assert.equal(summary.live,0);

assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|term:revolution'"));
for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 const ids=await ev("OGFormulaNavigation.list().filter(x=>(x.key.startsWith('combined|term:')&&!x.key.includes('#'))||['combined|energy','combined|dust','combined|cores','combined|dark','combined|origin','combined|shards','combined|heat','combined|clock','combined|cap','combined|mass'].includes(x.key)).map(x=>x.key.slice(9))");
 for(const id of ids){
  assert(await ev("OGFormulaPrefab.showGroup('combined',"+JSON.stringify(id)+")"),locale+" "+id);
  const data=await ev("(()=>({errors:[...document.querySelectorAll('.katex-error')].map(e=>({tex:e.textContent,error:e.title})),text:document.querySelector('.og-popup-body').textContent,live:document.querySelectorAll('.og-composed-live,.og-popup-value,.og-dependency').length}))()");
  assert.deepEqual(data.errors,[],locale+' '+id);assert.equal(data.live,0);
  assert(!/乘法列表|下列乘积|下列增量之和|每游戏秒火花产出|基础时间流速|Product below|Sum of increments below|Multiplication list|Base time flow|下記の積|乗算一覧/.test(data.text),locale+' '+id+' '+data.text.slice(0,200));
 }
}
await ev("OGFormulaPrefab.open('V','relic:6')");
const before=await ev("document.querySelector('#ogFormulaPopup .og-popup-body').textContent");
await ev("OGGenesisFormulas.setLevel(20);OGFormulaPrefab.showGroup('V','relic:6');OGSimulationSession.publish()");
assert.equal(await ev("document.querySelector('#ogFormulaPopup .og-popup-body').textContent"),before);
assert(await ev("!document.querySelector('#ogFormulaPopup .og-popup-value')"));
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");
const staticBefore=await ev("document.querySelector('#ogFullFormula [data-root-formula]').innerHTML");
await ev("OGSimulationSession.publish()");
assert.equal(await ev("document.querySelector('#ogFullFormula [data-root-formula]').innerHTML"),staticBefore);
assert.deepEqual(errors,[]);console.log('PASS static formula content, scoped game terminology, term navigation, 3 locales');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});