const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);await ev("document.querySelector('[data-view-target=simulation]').click()");await wait(200);
assert(await ev("(()=>{const e=document.querySelector('#snAchievements');return e.closest('.og-sim-config')!==null&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0})()"));
await ev("(()=>{const f=SupernovaModel.simulate;globalThis.achievementArgs=[];SupernovaModel.simulate=o=>{achievementArgs.push(o.achievements);return f(o)};const e=document.querySelector('#snAchievements');e.value='184';e.dispatchEvent(new Event('change',{bubbles:true}))})()");
await wait(100);
assert(await ev("achievementArgs.includes(184)&&localStorage.getItem('og-snAchievements')==='184'"));
await c('Page.reload');await wait(1200);
await ev("document.querySelector('[data-view-target=simulation]').click()");await wait(200);
assert(await ev("document.querySelector('#snAchievements').value==='184'&&document.querySelector('#snAchievements').getBoundingClientRect().height>0"));
await ev("(()=>{const f=SupernovaModel.simulate;globalThis.achievementArgs=[];SupernovaModel.simulate=o=>{achievementArgs.push(o.achievements);return f(o)};document.querySelector('#snReset').click()})()");await wait(100);
assert(await ev("achievementArgs.includes(184)"));

const click=async selector=>{
 const pos=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
 await c('Input.dispatchMouseEvent',{type:'mousePressed',...pos,button:'left',clickCount:1});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',...pos,button:'left',clickCount:1});
};
await ev("document.querySelector('#snAchievementMultiplier').value='2.5';document.querySelector('#snAchievementMultiplier').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#primordialVeteran').value='2.53';document.querySelector('#primordialVeteran').dispatchEvent(new Event('change',{bubbles:true}))");
for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=simulation]').click()");
 assert(await ev("(()=>{const b=document.querySelector('#simVeteranJump');return b.textContent===t('LATE_VETERAN')&&b.title===t('SIM_VETERAN_JUMP')&&b.getAttribute('aria-label')===t('SIM_VETERAN_JUMP')})()"));
 await click('#simVeteranJump');await wait(150);
 if(locale==='zh')assert(await ev("t('LATE_VETERAN')==='老玩家特典'&&t('CF_VETERAN_TITLE')==='原初宇宙机制 - 老玩家特典'&&t('LATE_VETERAN_ACTUAL')==='原初宇宙时间加速'&&document.querySelector('#primordialVeteranResult').textContent.includes('原初宇宙时间加速')"));

 assert(await ev("(()=>{const e=document.querySelector('.late-veteran');return !document.querySelector('#view-multiverse').hidden&&!e.closest('.late-tab-pane').hidden&&e.classList.contains('og-formula-flash')&&document.querySelector('#primordialVeteran').value==='2.53'&&document.querySelector('#snAchievementMultiplier').value==='2.5'})()"));
}
for(const width of [1440,400]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width===400});await wait(180);
 await ev("document.querySelector('[data-view-target=orbital]').click();OGFormulaPrefab.openSection('simulation')");
 await wait(150);
 assert(await ev("document.querySelector('#ogFormulaPopup').contains(document.querySelector('#simVeteranJump'))"));
 await click('#simVeteranJump');await wait(200);
 assert(await ev("(()=>{const e=document.querySelector('.late-veteran');return document.querySelector('#ogFormulaPopup').hidden&&!document.querySelector('#view-multiverse').hidden&&!e.closest('.late-tab-pane').hidden&&e.classList.contains('og-formula-flash')&&document.documentElement.scrollWidth<=innerWidth+1})()"),'pocket jump '+width);
}
assert.deepEqual(errors,[]);console.log('achievement input persistence and veteran shortcut: three locales, full page, desktop/mobile pocket');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});