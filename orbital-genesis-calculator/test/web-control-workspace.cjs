const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19519','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19519/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);



await ev("document.querySelector('[data-orbital-section=map]').click();document.querySelector('[data-node=\"15\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));OGFormulaPrefab.open('III','snCoreFormula')");
assert(await ev("document.querySelector('[data-formula-page=combined]').classList.contains('active')&&document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|cores'"));
await ev("document.querySelector('[data-node=\"18\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup h3').textContent===starName(18)&&document.querySelector('.og-popup-groups').hidden"));
await ev("document.querySelector('#starMap').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===starName(18)"));
await ev("document.querySelector('[data-section=simulation]').click()");
await wait(150);
assert(await ev("document.querySelector('#ogFormulaPopup .og-unified-simulator')&&document.querySelectorAll('#snFlow').length===0&&document.querySelectorAll('.og-control-buttons').length===0&&ogSimulationPanelVisible()"));
await ev("document.querySelector('#snPlay').click()");await wait(350);
assert(await ev("OGSimulationSession.state().playing&&OGSimulationSession.state().cursor>0&&document.querySelector('#snChart').getBoundingClientRect().width>0"));
await ev("document.querySelector('#snPlay').click();document.querySelector('#snReset').click()");
await ev("document.querySelector('#orbModeRoute').click()");
const base=await ev("OGSimulationSession.state().duration");
const baseFlow=await ev("OGSimulationSettings.common().timeFlow");console.log('case default',base);
assert(base>0);
await ev("(()=>{const x=document.querySelector('#primordialVeteran');x.value='2.00';x.dispatchEvent(new Event('change'))})()");
const fast=await ev("OGSimulationSession.state().duration");console.log('case double flow',fast);
assert(Math.abs(fast/base-baseFlow/2)<.02);
assert(await ev("(()=>{const a=OGSimulationSettings.achievement(),s=OGSimulationSettings.common();return a.count===284&&a.multiplier===OGAchievementEffects.snapshot.multiplier&&s.achievements===0&&s.achievementMultiplier===1&&OGOrbitProduction.achievementKinds.every(k=>OGOrbitProduction.achievementFactor(s.achievementEffects,k)===1)&&!document.querySelector('#snAchievements,#snAchievementMultiplier,#og-pocket-snAchievements,#og-pocket-snAchievementMultiplier')})()"));
await ev("document.querySelector('#orbModeCustom').click();document.querySelector('[data-section=automation]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup .og-unified-automation')&&document.querySelectorAll('#orbGameAutoGrid').length===1"));
const grid=await ev("(()=>{const a=document.querySelector('#orbGameAutoGrid'),b=a.querySelector('.og-auto-head');return {columns:getComputedStyle(a).gridTemplateColumns,head:getComputedStyle(b).display,title:b.firstElementChild.getBoundingClientRect().width,headWidth:b.getBoundingClientRect().width}})()");
console.log('automation layout',grid);assert(grid.head==='grid'&&Math.abs(grid.title-grid.headWidth)<1);
await ev("document.querySelector('#simAutoInitialTab').click()");
assert(await ev("document.querySelector('#simInitialAutoPanel').getClientRects().length>0"));
for(const edge of ['nw','ne','sw','se']){
 const b=await ev("(()=>{const r=document.querySelector('#ogFormulaPopup').getBoundingClientRect(),h=document.querySelector('.og-resize-"+edge+"').getBoundingClientRect();return {x:h.x+h.width/2,y:h.y+h.height/2,left:r.left,top:r.top,width:r.width,height:r.height}})()");
 const dx=edge.includes('w')?25:-25,dy=edge.includes('n')?20:-20;
 await c('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',buttons:1,clickCount:1});
 await c('Input.dispatchMouseEvent',{type:'mouseMoved',x:b.x+dx,y:b.y+dy,buttons:1,button:'left'});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x+dx,y:b.y+dy,button:'left',buttons:0,clickCount:1});
 await wait(100);
 const after=await ev("(()=>{const r=document.querySelector('#ogFormulaPopup').getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height}})()");
 console.log(edge,b,after);assert(Math.abs(after.width-b.width+25)<2&&Math.abs(after.height-b.height+20)<2);
 if(edge.includes('w'))assert(Math.abs(after.left-b.left-25)<2);else assert(Math.abs(after.left-b.left)<2);
 if(edge.includes('n'))assert(Math.abs(after.top-b.top-20)<2);else assert(Math.abs(after.top-b.top)<2);
}
await ev("document.querySelector('[data-view-target=blackhole]').click()");
assert(await ev("getComputedStyle(document.querySelector('#bhEnergy')).color===getComputedStyle(document.querySelector('#snEnergy')).color&&getComputedStyle(document.querySelector('#bhEnergy'),'::before').clipPath===getComputedStyle(document.querySelector('#snEnergy'),'::before').clipPath&&getComputedStyle(document.querySelector('#bhDark'),'::before').content==='\"☾\"'&&getComputedStyle(document.querySelector('#bhDarkTotal'),'::before').content==='\"☾\"'&&!document.querySelector('#bhDark').previousElementSibling.textContent.includes('☾')"));
await ev("OGFormulaPrefab.open('IV','2')");
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(150);
await ev("document.querySelector('.og-mobile-nav [data-mobile-tab=simulation]').click()");await wait(150);
assert(await ev("document.querySelector('#ogFormulaPopup .og-unified-simulator')&&getComputedStyle(document.querySelector('#ogFormulaPopup')).position==='static'&&document.documentElement.scrollWidth<=innerWidth+1"));
await ev("document.querySelector('.og-mobile-nav [data-mobile-tab=automation]').click()");
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('#ogFormulaPopup .og-unified-automation')"));
await ev("document.querySelector('.og-mobile-nav [data-mobile-tab=navigation]').click()");
assert(await ev("!document.querySelector('#view-navigation').hidden&&document.querySelector('#ogMobileNavHost .app-nav')&&getComputedStyle(document.querySelector('#ogNavMenu')).display==='none'&&document.querySelector('#ogFormulaPopup').hidden&&document.querySelectorAll('.og-mobile-nav button').length===5"));
assert(await ev("document.querySelectorAll('#ogMobileNavHost [data-view-target]').length===10&&document.documentElement.scrollWidth<=innerWidth+1"));
await ev("document.querySelector('#ogMobileNavHost [data-view-target=blackhole]').click()");
assert(await ev("document.querySelector('#view-navigation').hidden&&!document.querySelector('#view-blackhole').hidden"));
await ev("document.querySelector('.og-mobile-nav button:first-child').click()");
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&!document.querySelector('#view-blackhole').hidden&&document.querySelector('#view-simulation .og-unified-simulator')"));
for(const width of [320,390,750]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:true});await wait(50);
 await ev("document.querySelector('.og-mobile-nav [data-mobile-tab=navigation]').click()");
 assert(await ev("document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#ogMobileNavHost .app-nav')&&document.querySelector('.og-mobile-nav [data-mobile-tab=navigation]').getAttribute('aria-current')==='page'"),'mobile navigation '+width);
}
await c('Emulation.clearDeviceMetricsOverride');await wait(100);
assert(await ev("document.querySelector('#ogNavMenu .app-nav')&&document.querySelector('#view-navigation').hidden&&getComputedStyle(document.querySelector('#ogNavMenu')).display!=='none'"));

await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=automation]').click()");
assert(await ev("!document.querySelector('#ogFullAuto').hidden&&document.querySelector('#ogFullSim').hidden&&document.querySelector('#ogFormulaPopup').hidden"));
await ev("document.querySelector('[data-full-section=formula]').click()");
assert(await ev("!document.querySelector('#ogFullFormula').hidden&&document.querySelector('#ogFullFormula .og-popup-block')&&document.querySelector('#ogFullAuto').hidden"));
const roots=await ev("({actual:[...document.querySelectorAll('#ogFullFormula [data-main-root]')].map(b=>b.dataset.mainRoot),expected:OGFormulaDirectories.mainRootIds,root:document.querySelectorAll('#ogFullFormula [data-root-formula]').length,select:!!document.querySelector('#ogFullFormula select')})");console.log('formula roots',roots.actual.length,roots.expected.length,roots.root,roots.select);assert.deepEqual(roots.actual,roots.expected);assert.equal(roots.root,1);assert(!roots.select);
await ev("document.querySelector('[data-full-section=simulation]').click()");
await wait(150);
assert(await ev("ogSimulationPanelVisible()&&document.querySelector('#ogFullFormula').hidden&&document.querySelectorAll('#snPlay').length===1"));
await ev("ogOpenAutomation()");
assert(await ev("!document.querySelector('#ogFullAuto').hidden&&document.querySelector('#ogFullSim').hidden"));

await ev("document.querySelector('[data-view-target=blackhole]').click();OGFormulaPrefab.open('IV','2')");
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('#ogFormulaPopup .og-popup-block')"));

// Shared live components never disappear from the visible main section.
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=orbital]').click();OGFormulaPrefab.openSection('simulation')");
assert(await ev("document.querySelector('#ogFormulaPopup .og-unified-simulator')"));
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=simulation]').click()");
assert(await ev("!document.querySelector('#ogFullSim').hidden&&document.querySelector('#ogFullSim .og-unified-simulator')&&document.querySelector('#ogFullSim #snPlay').getBoundingClientRect().height>0&&!document.querySelector('#ogFormulaPopup').hidden&&!!document.querySelector('.og-control-simulation [data-shared-panel-view] #og-pocket-snPlay')&&document.querySelectorAll('#snPlay').length===1"));
await c('Page.reload');await wait(1500);
assert(await ev("!document.querySelector('#view-simulation').hidden&&document.querySelector('#ogFullSim .og-unified-simulator')&&!document.querySelector('#ogFormulaPopup').hidden"));
assert(await ev("document.querySelector('#og-pocket-snPlay')&&document.querySelectorAll('#snPlay').length===1"));
const click=async selector=>{
 const r=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
 await c('Input.dispatchMouseEvent',{type:'mousePressed',...r,button:'left',buttons:1,clickCount:1});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',...r,button:'left',buttons:0,clickCount:1});
};
assert(await ev("(()=>{const a=OGSimulationSettings.achievement(),s=OGSimulationSettings.common();return a.count===284&&a.multiplier===OGAchievementEffects.snapshot.multiplier&&s.achievements===0&&s.achievementMultiplier===1&&OGOrbitProduction.achievementKinds.every(k=>OGOrbitProduction.achievementFactor(s.achievementEffects,k)===1)&&!document.querySelector('#snAchievements,#snAchievementMultiplier,#og-pocket-snAchievements,#og-pocket-snAchievementMultiplier')})()"));
await click('#og-pocket-snPlay');
const playingMirror="OGSimulationSession.state().playing&&OGSimulationSession.state().cursor>0&&document.querySelector('#snTimelineLabel').textContent===document.querySelector('#og-pocket-snTimelineLabel').textContent&&document.querySelector('#og-pocket-snOutputs').children.length>0";
for(let i=0;i<40&&!await ev(playingMirror);i++)await wait(100);
assert(await ev(playingMirror));
await ev("document.querySelector('#og-pocket-snPlay').click()");await wait(100);
assert(await ev("!OGSimulationSession.state().playing&&document.querySelector('#snPlay').textContent===document.querySelector('#og-pocket-snPlay').textContent"));
await ev("(()=>{const e=document.querySelector('#og-pocket-snTimeline');e.value='100';e.dispatchEvent(new Event('input',{bubbles:true}))})()");await wait(100);
assert.equal(await ev("document.querySelector('#snTimeline').value"),await ev("document.querySelector('#og-pocket-snTimeline').value"));
assert(await ev("(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size})()"));
await ev("document.querySelector('#og-pocket-orbModeRoute').click()");await wait(300);
assert(await ev("OGSimulationSession.mode()==='case'&&!document.querySelector('#simCasePanel').hidden&&!document.querySelector('#og-pocket-simCasePanel').hidden"));
await ev("document.querySelector('#og-pocket-orbModeCustom').click()");await wait(200);
assert(await ev("OGSimulationSession.mode()==='sim'&&!document.querySelector('#simModePanel').hidden&&!document.querySelector('#og-pocket-simModePanel').hidden"));

await ev("document.querySelector('[data-full-section=automation]').click()");
assert(await ev("document.querySelector('#ogFullAuto .og-unified-automation')&&document.querySelector('#ogFormulaPopup .og-unified-simulator')"));
await ev("document.querySelector('[data-section=automation]').click()");
assert(await ev("document.querySelector('#ogFullAuto .og-unified-automation')&&!!document.querySelector('.og-control-automation [data-shared-panel-view] #og-pocket-orbGameAutoGrid')&&document.querySelectorAll('#orbGameAutoGrid').length===1"));
await ev("OGFormulaPrefab.close()");
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('#ogFullAuto .og-unified-automation')"));
await ev("document.querySelector('[data-full-section=simulation]').click();OGFormulaPrefab.openSection('simulation')");
assert(await ev("document.querySelector('#ogFullSim .og-unified-simulator')&&!!document.querySelector('.og-control-simulation [data-shared-panel-view] #og-pocket-snPlay')"));
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(180);
assert(await ev("document.querySelector('#ogFormulaPopup').hidden&&!document.querySelector('#view-simulation').hidden&&document.querySelector('#snPlay').getBoundingClientRect().height>0"));
console.log('PASS shared main/pocket ownership, reload, both sections, desktop/mobile');
assert.deepEqual(errors,[]);console.log('control v2: four corners, live current, shared replay inputs, original simulator, adaptive automation, resource tokens, mobile OK');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});