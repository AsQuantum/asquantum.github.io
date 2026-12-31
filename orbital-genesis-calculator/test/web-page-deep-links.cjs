const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19731','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19731/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');

const base=pathToFileURL(p.resolve('index.html')).href;
const state=()=>ev("({hash:location.hash,visible:[...document.querySelectorAll('[data-view]')].filter(x=>!x.hidden).map(x=>x.dataset.view),active:document.querySelector('.app-nav .active')?.dataset.viewTarget,section:orbitalSection,length:history.length})");
const check=async(hash,view,section)=>{for(let i=0;i<45;i++){const s=await state();if((typeof hash==='string'?s.hash===hash:hash.test(s.hash))&&s.visible.length===1&&s.visible[0]===view&&s.active===view&&(!section||s.section===section))return s;await wait(100)}assert.fail(JSON.stringify(await state())+' expected '+hash+' '+view+' '+section)};
const click=selector=>ev("document.querySelector("+JSON.stringify(selector)+").click()");
const clickView=view=>click('[data-view-target="'+view+'"]:not([data-orbital-section])');
const direct=async(hash,view)=>{await ev("location.hash="+JSON.stringify(hash));await check(hash,view)};
const selected=selector=>ev("document.querySelector("+JSON.stringify(selector)+").getAttribute('aria-selected')");
await c('Page.navigate',{url:base+'#events/halloween/sky'});await wait(1800);
await check('#events/halloween/sky','events');assert.equal(await selected('[data-event-season=halloween]'),'true');assert.equal(await selected('[data-event-tab=sky]'),'true');
await ev("safeStorage.setItem('og-events-season','christmas');safeStorage.setItem('og-events-halloween-tab','farm');safeStorage.setItem('og-view','genesis')");
await c('Page.reload');await wait(1800);await check('#events/halloween/sky','events');assert.equal(await selected('[data-event-tab=sky]'),'true');
await click('[data-event-season=christmas]');await check(/^#events\/christmas\//,'events');
await click('[data-winter-panel=scope]');await click('[data-sky-page=SPR]');await check('#events/christmas/telescope/spring','events');
await ev('history.back()');await check(/^#events\/christmas\/telescope\/(?!spring)/,'events');
await ev('history.forward()');await check('#events/christmas/telescope/spring','events');
for(const [id,name] of [['N','northern-sky'],['AUT','autumn'],['WIN','winter'],['SPR','spring'],['SUM','summer'],['S','southern-sky']]){await click('[data-sky-page='+id+']');await check('#events/christmas/telescope/'+name,'events');}
await direct('#events/christmas/telescope/winter','events');assert.equal(await selected('[data-sky-page=WIN]'),'true');
for(const view of ['simulation','achievements','orbital','supernova','blackhole','genesis','multiverse','freeze','false-vacuum','cosmic-web','events']){
 await clickView(view);await check(new RegExp('^#'+(view==='simulation'?'control-panel':view)+'(?:/|$)'),view);
}
const before=await state();await clickView('events');assert.equal((await state()).length,before.length);
await direct('#control-panel/formula/energy','simulation');assert.equal(await selected('[data-full-section=formula]'),'true');
await click('[data-main-root=dust]');await check('#control-panel/formula/dust','simulation');assert.equal(await ev("document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula"),'dust');
await ev("safeStorage.setItem('og-deep-link-test-preserved','keep')");
await click('[data-main-root="catalog:VI:distortions"]');await check('#control-panel/formula/vi/distortions','simulation');
await c('Page.reload');await wait(1800);await check('#control-panel/formula/vi/distortions','simulation');
assert.equal(await ev("document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula"),'catalog:VI:distortions');
assert.equal(await ev("safeStorage.getItem('og-deep-link-test-preserved')"),'keep');
assert(await ev("(()=>{const d=OGFormulaDirectories,r=d.formulaRoute,paths=d.mainRootIds.map(id=>r.path(id));return paths.every((p,i)=>p.every(s=>/^[a-z0-9-]+$/.test(s))&&r.root(p)===d.mainRootIds[i])&&new Set(paths.map(p=>p.join('/'))).size===d.mainRootIds.length})()"));

await direct('#control-panel/automation/game/void','simulation');assert.equal(await selected('#simAutoVoidTab'),'true');
await direct('#control-panel/automation/initial','simulation');assert.equal(await selected('#simAutoInitialTab'),'true');
await direct('#control-panel/simulation/case','simulation');assert.equal(await selected('#orbModeRoute'),'true');
await c('Page.navigate',{url:'about:blank'});await wait(100);await c('Page.navigate',{url:base});await wait(1800);await check('#control-panel/simulation/case','simulation');assert.equal(await selected('#orbModeRoute'),'true');
await direct('#false-vacuum/shop','false-vacuum');assert.equal(await selected('#fv-tab-shop'),'true');
await click('#fv-tab-research');await check('#false-vacuum/research','false-vacuum');
await direct('#cosmic-web/flow','cosmic-web');assert.equal(await selected('#cw-tab-flow'),'true');
const scrollTo=async selector=>{await wait(100);await ev("(()=>{const r=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();window.scrollTo(0,scrollY+r.top-innerHeight*.22)})()");await wait(100)};
const flowHistory=(await state()).length;
await scrollTo('#cwRouteTitle');await check('#cosmic-web/purchase-guide','cosmic-web');assert.equal((await state()).length,flowHistory);
await c('Page.reload');await wait(1800);await check('#cosmic-web/purchase-guide','cosmic-web');
assert(await ev("document.querySelector('#cwRouteTitle').getBoundingClientRect().top<innerHeight"));
await ev('window.scrollTo(0,0)');await check('#cosmic-web/flow','cosmic-web');assert.equal(await selected('#cw-tab-flow'),'true');
await direct('#false-vacuum/clear-estimate','false-vacuum');assert(await ev("document.querySelector('#fvEstimateTitle').getBoundingClientRect().top<innerHeight"));
await direct('#freeze/superheavy-elements','freeze');assert(await ev("document.querySelector('#heavyElementSection').getBoundingClientRect().top<innerHeight"));
await direct('#freeze/crown-star','freeze');assert(await ev("document.querySelector('#crownStarSection').getBoundingClientRect().top<innerHeight"));
await direct('#genesis/relics','genesis');
await direct('#blackhole/horizon-trials','blackhole');
await direct('#supernova/anomalies','supernova');
await direct('#cosmic-web/flow','cosmic-web');

await click('#cw-tab-map');await check('#cosmic-web/map','cosmic-web');
await direct('#genesis/origin-tree/repeat','genesis');assert.equal(await selected('#late-origin-tree .late-tabs [aria-selected=true]'),'true');
await direct('#multiverse/universe/constants','multiverse');
await direct('#multiverse/observatory/probe','multiverse');assert.equal(await selected('#late-observatory .late-tabs button:nth-child(2)'),'true');
await direct('#multiverse/distortion/quad','multiverse');assert.equal(await selected('[data-da-tab=quad]'),'true');
await direct('#freeze/console/laws','freeze');
await direct('#freeze/calculator/high','freeze');
await clickView('orbital');await check('#orbital','orbital','orbit');
await wait(100);
// Real wheel input: scroll until the star-map reading region enters the viewport.
for(let i=0;i<20&&(await state()).hash!=='#star-map';i++){await c('Input.dispatchMouseEvent',{type:'mouseWheel',x:120,y:700,deltaX:0,deltaY:450});await wait(100)}
await check('#star-map','orbital','map');
await ev('window.scrollTo(0,0)');await check('#orbital','orbital','orbit');

await ev("window.scrollTo(0,document.getElementById('starSection').getBoundingClientRect().top+scrollY-80)");await check('#star-map','orbital','map');
await ev("window.scrollTo(0,0)");await check('#orbital','orbital','orbit');
await click('[data-orbital-section=map]');await check('#star-map','orbital','map');
await c('Page.reload');await wait(1800);await check('#star-map','orbital','map');
await direct('#false-vacuum/landscape','false-vacuum');
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'))");
 await check('#false-vacuum/landscape','false-vacuum');
}
await ev("location.hash='#not-a-valid-page'");await check('#orbital','orbital','orbit');
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(300);await direct('#events/halloween/farm','events');assert.equal(await selected('[data-event-tab=farm]'),'true');await direct('#control-panel/formula/energy','simulation');assert.equal(await selected('[data-full-section=formula]'),'true');
assert.deepEqual(errors,[]);
console.log('PASS 11 main pages, scroll-aware star map, event nesting, full control/formula and automation, vacuum/web/late tabs, saved preferences, reload, back/forward, 4 languages');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
