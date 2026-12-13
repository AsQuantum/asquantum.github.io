const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19677','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19677/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);





await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=simulation]').click();OGFormulaPrefab.openSection('simulation')");
await wait(150);
const selectors="(()=>{const a=document.querySelector('#simStartPreset'),b=document.querySelector('#og-pocket-simStartPreset'),get=x=>({options:[...x.options].map(o=>[o.value,o.textContent]),value:x.value,trigger:x.parentElement.querySelectorAll(':scope > .og-select-trigger').length,label:x.parentElement.querySelector('.og-select-value')?.textContent,style:getComputedStyle(x.parentElement.querySelector('.og-select-trigger')).backgroundImage,native:getComputedStyle(x).display});return [get(a),get(b)]})()";
let [main,pocket]=await ev(selectors);
assert.deepEqual(main,pocket);assert.equal(main.trigger,1);
const layout=await ev("(()=>{const f=id=>{const s=document.querySelector(id),l=s.closest('label'),c=l.parentElement,t=s.parentElement.querySelector('.og-select-trigger');return {display:getComputedStyle(c).display,flex:getComputedStyle(l).flex,width:l.getBoundingClientRect().width,available:c.getBoundingClientRect().width,height:t.getBoundingClientRect().height}};return [f('#simStartPreset'),f('#og-pocket-simStartPreset')]})()");
assert.equal(layout[0].display,'flex');assert.equal(layout[1].display,'flex');assert.equal(layout[0].flex,layout[1].flex);assert(Math.abs(layout[0].width-layout[1].width)<1);assert(Math.abs(layout[0].height-layout[1].height)<1);assert(layout.every(x=>x.width<x.available));
console.log('PASS shared start preset sizing',layout);
assert.equal(main.native,'none');assert(main.options.some(o=>o[0]==='normal-nature'));
await ev("document.querySelector('#og-pocket-simStartPreset').parentElement.querySelector('.og-select-trigger').click()");
assert(await ev("!document.querySelector('#og-menu-og-pocket-simStartPreset').hidden"));
await ev("(()=>{const x=document.querySelector('#og-pocket-simStartPreset'),i=[...x.options].findIndex(o=>o.value==='normal-nature');document.querySelectorAll('#og-menu-og-pocket-simStartPreset .og-select-option')[i].click()})()");
await wait(250);
[main,pocket]=await ev(selectors);assert.deepEqual(main,pocket);assert.equal(main.value,'normal-nature');
assert.equal(await ev("OGSimulationSettings.nova().startPreset"),'normal-nature');
assert.equal(await ev("localStorage.getItem('og-sim-start-preset')"),'normal-nature');
await ev("OGFormulaPrefab.close();OGFormulaPrefab.openSection('simulation')");
await wait(150);
[main,pocket]=await ev(selectors);assert.deepEqual(main,pocket);assert.equal(main.trigger,1);
await ev("document.querySelector('#simStartPreset').value='normal-full';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}));syncStyledSelect(document.querySelector('#simStartPreset'))");
await wait(150);
[main,pocket]=await ev(selectors);assert.deepEqual(main,pocket);assert.equal(pocket.value,'normal-full');
assert(await ev("(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return new Set(ids).size===ids.length})()"));
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=orbital]').click();OGFormulaPrefab.openSection('simulation')");
await wait(100);
assert(await ev("document.querySelector('#ogFormulaPopup #simStartPreset').parentElement.querySelectorAll('.og-select-trigger').length===1"));
assert.deepEqual(errors,[]);
console.log('PASS canonical themed start preset in main and pocket, nature restored, bidirectional changes, remount and unique IDs');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
