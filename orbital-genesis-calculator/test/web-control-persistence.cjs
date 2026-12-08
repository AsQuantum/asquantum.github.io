const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19520','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19520/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('.app-nav [data-view-target=orbital]').click()");
assert(await ev("document.querySelectorAll('.app-nav [data-view-target=orbital]').length===1&&document.querySelector('#ogNavLabel').textContent===t('NAV_ORBIT_COMBINED')"));
const nav=await ev("(()=>{const b=document.querySelector('.brand').getBoundingClientRect(),n=document.querySelector('#ogNavMenu').getBoundingClientRect();return n.left-b.right})()");
assert(nav>=0&&nav<40,nav);
await ev("OGFormulaPrefab.close();document.querySelector('.og-energy-sources').click()");
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&ogCurrentOrbitalFormula().title===t('OR_ENERGY_SOURCES')"));
await ev("OGFormulaPrefab.open()");
await wait(100);
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|term:total'&&document.querySelector('#ogFormulaPopup h3').textContent===t('OR_TOTAL_MULTIPLIER')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
await ev("document.querySelector('[data-orbital-section=map]').click();document.querySelector('[data-node=\"18\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));OGFormulaPrefab.open('II','star18')");
const corner=await ev("(()=>{const r=document.querySelector('.og-resize-nw').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
await c('Input.dispatchMouseEvent',{type:'mousePressed',x:corner.x,y:corner.y,button:'left',buttons:1,clickCount:1});
await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:corner.x+36,y:corner.y+23,buttons:1,button:'left'});
await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:corner.x+36,y:corner.y+23,button:'left',buttons:0,clickCount:1});
await wait(150);
const before=await ev("(()=>{const r=document.querySelector('#ogFormulaPopup').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()");
await c('Page.reload');await wait(1400);
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('[data-formula-page=II]').classList.contains('active')&&document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='II|star18'"));
assert.deepEqual(await ev("(()=>{const r=document.querySelector('#ogFormulaPopup').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"),before);
await ev("document.querySelector('[data-node=\"19\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
await c('Page.reload');await wait(1400);
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup h3').textContent===starName(19)"));
await ev("OGFormulaPrefab.openSection('automation');document.querySelector('#simAutoInitialTab').click()");
await c('Page.reload');await wait(1400);
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('[data-section=automation]').classList.contains('active')&&document.querySelector('#simAutoInitialTab').getAttribute('aria-selected')==='true'"));
await ev("OGFormulaPrefab.openSection('simulation');document.querySelector('#orbModeRoute').click()");
await c('Page.reload');await wait(1400);
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('[data-section=simulation]').classList.contains('active')&&ogSimulationMode==='case'"));
await ev("OGSimulationSession.seek(40)");
await wait(250);
const hud=await ev("(()=>{const f=OGSimulationSession.frame(),d=OrbitalModel.productionDisplay(f);return {energy:document.querySelector('#ogHudEnergy').textContent,rate:document.querySelector('#ogHudRate').textContent,actual:d.total,coins:[...document.querySelectorAll('.og-hud-wallet strong')].map(e=>e.textContent)}})()");
console.log('HUD',hud);assert(hud.coins.length===4&&hud.actual>0&&hud.rate.startsWith('+'));
// Inject a valid session frame with the black-hole model's native string ledger.
// Both wallets must display ordinary and wide values, including zero.
await ev("globalThis.__walletSession=OGSimulationSession;globalThis.__walletFrame=OGSimulationSession.frame();document.querySelector('.app-nav [data-view-target=orbital]').click()");
for(const [dm,expected] of [['0','0'],['9','9'],['1.25e400','1.25e400'],['8.840e28068','8.84e28068'],['1e12345678','1e1.23e7']]){
 const read=await ev("(()=>{const f={...__walletFrame,darkMatter:undefined,blackhole:{...OGBlackHole.defaults(),born:true,dm:"+JSON.stringify(dm)+"}};globalThis.OGSimulationSession={...__walletSession,frame:()=>f};ogProjectNova(f,f.time);OGFormulaPrefab.open();return [document.querySelector('#ogHud-dark').textContent,document.querySelector('#orbWalletDark').textContent]})()");
 assert.deepEqual(read,[expected,expected],dm);
}
await ev("globalThis.OGSimulationSession=__walletSession");
console.log('PASS shared dark matter wallets: zero, ordinary and wide string balances');

await ev("OGFormulaPrefab.close()");
await c('Page.reload');await wait(1400);
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('#view-simulation .og-unified-simulator')"));
assert.deepEqual(errors,[]);console.log('merged left nav, source formula, window state, selected reference/current, automation mode, replay mode, HUD and closed state survive reload');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});