const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19823','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19823/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);


const click=selector=>ev("document.querySelector("+JSON.stringify(selector)+").click()");
await ev("location.hash='#events/christmas/telescope/winter'");await wait(600);
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
const count=await ev("document.querySelectorAll('[data-winter-object]').length");assert.equal(count,12);
const expected={N:10,AUT:23,WIN:31,SPR:20,SUM:26,S:21};
for(const [id,n] of Object.entries(expected)){
 await click('[data-sky-page='+id+']');
 const r=await ev("(()=>{const s=document.querySelector('.ev-chart');return {view:s.getAttribute('viewBox'),labels:s.querySelectorAll('[data-scope-label]').length,grid:s.querySelector('[data-scope-grid]').dataset.scopeGrid,stars:s.querySelectorAll('[data-sky-star]').length,ecliptic:!!s.querySelector('[data-ecliptic]')}})()");
 assert.equal(r.view,'0 0 1200 900');assert.equal(r.labels,n,id);assert(r.stars>0);assert.equal(r.ecliptic,!['N','S'].includes(id));assert.equal(r.grid,r.ecliptic?'equatorial':'polar');
}
await click('[data-winter-object=hexagon]');
assert.equal(await ev("document.querySelectorAll('[data-event-point]').length"),6);
const info=await ev("(()=>{const d=document.querySelector('.ev-scope-detail');const rows=[...d.querySelectorAll('.ev-scope-facts .cw-data-row')].map(r=>r.textContent);return {rows,operation:d.querySelector('.ev-scope-completion').textContent,color:getComputedStyle(document.querySelector('.ev-target')).stroke,label:document.querySelector('[data-scope-label=Star_alnilam]').textContent}})()");
assert(info.rows[0].includes('低倍率')&&info.rows[0].includes('可见光')&&!info.rows[0].includes('连接各点'));
assert(info.rows[1].includes('9'));assert(info.operation.includes('0.6')&&info.operation.includes('顺序不限'));assert.equal(info.color,'rgb(143, 214, 168)');assert.equal(info.label,'猎户腰带');
await click('[data-winter-object=comet46p]');assert.equal(await ev("document.querySelectorAll('[data-event-point]').length"),3);assert(await ev("document.querySelector('.ev-scope-completion').textContent.includes(t('EV_ORDER_SEQ'))"));
await click('[data-winter-object=sh2_302]');assert(await ev("document.querySelector('.ev-scope-facts').textContent.includes(t('EV_HIGH'))&&document.querySelector('.ev-scope-facts').textContent.includes(t('EV_FILTER'))"));
await click('[data-winter-object=m45]');assert(await ev("document.querySelector('.ev-scope-completion').textContent.includes('1 秒')"));
await ev("window.testNow=Date.now;Date.now=()=>Date.parse('2026-12-31T06:00:00Z');document.querySelector('[data-sky-page=WIN]').click()");
assert(await ev("!!document.querySelector('[data-santa-route]')&&!!document.querySelector('[data-santa-marker]')&&document.querySelector('[data-scope-santa-status]').dataset.active==='true'"));
await ev("Date.now=()=>Date.parse('2026-12-31T06:16:00Z');document.querySelector('[data-sky-page=WIN]').click()");
assert(await ev("!!document.querySelector('[data-santa-route]')&&!document.querySelector('[data-santa-marker]')&&document.querySelector('[data-scope-santa-status]').dataset.active==='false'&&document.querySelector('[data-scope-santa-status]').textContent.includes(t('EV_TIMER_NEXT'))"));
await ev("Date.now=window.testNow;delete window.testNow");
for(const locale of ['en','ja','ko','zh']){await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'))");assert(await ev("document.querySelector('.ev-scope-completion').textContent.includes(t('EV_SCOPE_OPERATION'))"))}
await click('[data-winter-object=hexagon]');
if(process.argv.includes('--preview')){
 const rect=await ev("(()=>{const r=document.querySelector('.ev-scope-layout').getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1}})()");
 const shot=await c('Page.captureScreenshot',{format:'png',clip:rect,captureBeyondViewport:true});fs.writeFileSync(p.resolve('build/scope-preview.png'),Buffer.from(shot.data,'base64'));
}
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(300);
assert(await ev("(()=>{const a=document.querySelector('.ev-scope-chart-panel').getBoundingClientRect(),b=document.querySelector('.ev-scope-detail').getBoundingClientRect();return a.bottom<=b.top&&document.documentElement.scrollWidth<=innerWidth+2})()"));
assert.deepEqual(errors,[]);
console.log('PASS six source chart layouts, coordinates and labels, green guide, unlock vs observing controls, Santa overlay, four locales and mobile');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
