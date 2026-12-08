const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
await ev("document.querySelector('[data-orbital-section=orbit]').click()");

const allDefaults=await ev("(()=>{const bs=[...document.querySelectorAll('[data-game-auto-key],[data-initial-auto-key],[data-iv-auto-key],[data-genesis-auto-key]')];return {count:bs.length,off:bs.filter(b=>b.getAttribute('aria-pressed')!=='true').map(b=>[b.dataset,b.getAttribute('aria-label')])}})()");
assert(allDefaults.count>30);assert.deepEqual(allDefaults.off,[]);
const extendedKeys=['[data-initial-auto-key=fastBurst]','[data-genesis-auto-key=genesis]','[data-genesis-auto-key=repeat]','[data-genesis-auto-key=freeze]'];
for(const selector of extendedKeys)await ev("document.querySelector("+JSON.stringify(selector)+").click()");
assert(await ev("(()=>{const a=ogLowerAutomation().automation;return a.initial.fastBurst===false&&Object.values(a.genesis).every(v=>v===false)})()"));
const changes=await ev("(()=>{let q=k=>document.querySelector('[data-game-auto-key='+k+']');return [...document.querySelectorAll('[data-game-auto-key]')].map(b=>b.dataset.gameAutoKey).map(k=>{let b=q(k),old=b.getAttribute('aria-pressed');b.click();return [k,old,q(k).getAttribute('aria-pressed'),q(k).dataset.gameUnlocked]})})()");
assert.equal(changes.length,17);assert(changes.every(x=>x[1]!==x[2]&&x[3]==='false'));
const saved=await ev("JSON.parse(localStorage.getItem('og-game-auto'))");
for(const [k,,v] of changes){const [base,n]=k.split('-');const value=k==='nova'||k==='elements'?(await ev("localStorage.getItem('og-"+(k==='nova'?'snGameNova':'snHydrogen')+"')"))==='true':base==='group'?saved.groups[+n]:base==='orbit'?saved.orbits[+n]:saved[k];assert.equal(value,v==='true',k)}
assert.equal(await ev("document.querySelector('#orbEnergy').textContent"),'0');
await ev("document.querySelector('[data-orbital-section=map]').click();document.querySelector('[data-node]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert(await ev("document.querySelector('#starToggleNode').disabled&&document.querySelector('#starToggleNode').textContent===t('OR_AUTOMATION_LABELS_13')"));
const gate=await ev("(()=>{let opts={seconds:30,automation:{linked:true,factoryBuy:false,factoryConjunction:false,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false}};let run=(on,record)=>OrbitalModel.simulate({...opts,supernovaRecord:record,automation:{...opts.automation,groups:[on,on],orbits:Array(8).fill(on),well:on,upgrade:on,conjunction:on}}).points.at(-1);const a=run(false,0),b=run(true,0),c=run(false,40),d=run(true,40);return [JSON.stringify(a)===JSON.stringify(b),JSON.stringify(c.purchases)!==JSON.stringify(d.purchases)]})()");
assert.deepEqual(gate,[true,true]);
await ev("document.querySelector('#orbModeRoute').click()");
assert(await ev("document.querySelector('#starToggleNode').disabled&&document.querySelector('#starToggleNode').textContent===t('OR_AUTOMATION_LABELS_13')"));
await ev("document.querySelector('#orbModeCustom').click()");
await ev("document.querySelector('[data-view-target=supernova]').click()");
const sn=await ev("(()=>['snGameNova','snHydrogen','snGameStars'].map(id=>{let e=document.getElementById(id),old=e.checked;e.click();return [id,old,e.checked,e.dataset.gameUnlocked]}))()");
assert(sn.every(x=>x[1]!==x[2]&&x[3]==='false'));
for(const [k,,v] of sn.slice(0,2))assert.equal(await ev("localStorage.getItem('og-"+k+"')"),String(v));
assert.equal(await ev("JSON.parse(localStorage.getItem('og-game-auto')).stars"),sn[2][2]);
assert.equal(await ev("ogNovaControls.getState().started"),false);
await c('Page.reload');await wait(1200);
await ev("document.querySelector('[data-view-target=supernova]').click()");
for(const [k,,v] of sn)assert.equal(await ev("document.getElementById('"+k+"').checked"),v);
await ev("document.querySelector('[data-orbital-section=orbit]').click()");
for(const [k,,v] of changes.filter(x=>!['stars','nova','elements'].includes(x[0])))assert.equal(await ev("document.querySelector('[data-game-auto-key="+k+"]').getAttribute('aria-pressed')"),v);

for(const selector of extendedKeys)assert.equal(await ev("document.querySelector("+JSON.stringify(selector)+").getAttribute('aria-pressed')"),'false');
console.log('all automation defaults on; explicit initial and late-stage off choices persist');
assert.deepEqual(errors,[]);console.log('locked preferences, storage, reload, normal star purchase label passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});