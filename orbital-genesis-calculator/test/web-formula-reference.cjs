const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

const open=async (era,id)=>ev("OGFormulaPrefab.open("+JSON.stringify(era)+","+JSON.stringify(id)+")");
const key=()=>ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula");
const clickSource=async (group,key)=>{
 const selector='#ogFormulaPopup [data-source-group="'+group+'"]';
 await ev("document.querySelector("+JSON.stringify(selector)+").click()");
 const branch='#ogFormulaPopup [data-tree-key="'+key+'"]';
 assert(await ev("(()=>{const b=document.querySelector("+JSON.stringify(branch)+");return b&&b.querySelector('.og-tree-locate')&&!b.querySelector('.katex-error')})()"),key);
};
const clickMath=async name=>{
 assert(await ev("(()=>{const e=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-formula-link')].find(a=>a.textContent.replace(/\\s/g,'')==="+JSON.stringify(name.replace(/\s/g,''))+");if(!e)return false;e.click();return true})()"),name);
};
await ev("ogInspectOrbital('orbit',7)");await open('I','current');
assert.equal(await key(),'orbit-chain|7|count');
assert(await ev("document.querySelector('#ogFormulaPopup .og-popup-body').textContent.includes(t('OR_SOURCE_DISPLAY_FREQUENCY'))"));
await clickMath(await ev("t('OR_SOURCE_DISPLAY_FREQUENCY')"));
assert(await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"combined|term:frequency\"]')&&document.querySelector('.og-orbit-row[data-orbit=\"7\"] .og-orbit-card').getAttribute('aria-pressed')==='true'"));
await open('combined','term:revolution');
await clickSource('star22','II|star22');
await open('combined','tier:base');await clickSource('star18','II|star18');
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"II|star18\"] .og-tree-locate').click()");await wait(150);
assert(await ev("document.querySelector('.og-star-node[data-node=\"18\"]').getAttribute('aria-pressed')==='true'&&!document.querySelector('#starDetailDock').hidden&&document.querySelector('#starNodeName').textContent===starName(18)&&document.querySelector('#starDetailDock').classList.contains('og-formula-flash')"));
await ev("ogInspectOrbital('mechanic','collapse')");await open('I','current');
assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula] .katex')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
await open('combined','term:specificSpeed');
assert(await ev("(()=>{const r=document.querySelector('#ogFormulaPopup [data-pocket-formula]');return ['upgrade:6','star24'].every(g=>r.querySelector('[data-source-group=\"'+g+'\"]').closest('.og-equation-row').querySelector('[data-orbit-scope]'))})()"));
await open('combined','term:production');
assert(await ev("(()=>{const r=document.querySelector('#ogFormulaPopup [data-pocket-formula]');return ['star15','star16','element:H','anomaly:7'].every(g=>r.querySelector('[data-source-group=\"'+g+'\"]'))})()"));
await clickSource('element:H','III|element:H');
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"III|element:H\"] .og-tree-locate').click()");await wait(150);
assert(await ev("document.querySelector('#snAtomicSymbol').textContent==='H'&&document.querySelector('#snDetail').classList.contains('og-formula-flash')"));
await open('combined','term:production');await clickSource('anomaly:7','III|anomaly:7');
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"III|anomaly:7\"] .og-tree-locate').click()");await wait(150);
assert(await ev("document.querySelector('[data-anomaly=\"7\"]').closest('.sn-anomaly').classList.contains('picked')"));
for(const [ref,target] of [['nova-core-boost','combined|term:core'],['nova-record','combined|nova-record'],['time-flow','combined|clock:flow']]){
 assert(await ev("OGFormulaPrefab.showReference("+JSON.stringify(ref)+")"));
 assert.equal(await key(),target);
}
await open('combined','term:production');
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(300);
assert(await ev("document.querySelectorAll('.katex-error').length===0&&document.documentElement.scrollWidth<=innerWidth+1"));
for(const locale of ['zh','ja','en']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");await open('combined','term:production');
 assert(await ev("document.querySelector('#ogFormulaPopup [data-source-group=star15]').textContent.includes(starName(15))&&!document.querySelector('#ogFormulaPopup .katex-error')"));
}

for(const locale of ['zh','ja','en']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));ogInspectOrbital('upgrade',6);OGFormulaPrefab.open('I','current')");await wait(100);
 assert(await ev("(()=>{const r=[...document.querySelectorAll('#ogFormulaPopup .og-popup-body .og-named-equation')];return r.length===3&&r[0].dataset.tex.includes(upgradeName(6))&&r[0].dataset.tex.includes('=1.5')&&!document.querySelector('.katex-error')})()"),locale+' Kepler');
 for(let i=0;i<10;i++){
  await ev("ogInspectOrbital('upgrade',"+i+");OGFormulaPrefab.open('I','current')");await wait(30);
  assert(await ev("(()=>{const r=[...document.querySelectorAll('#ogFormulaPopup .og-popup-body .og-named-equation')];return r.length>=2&&r.every(e=>!e.dataset.tex.includes('prime'))&&!document.querySelector('.katex-error')})()"),locale+' upgrade '+i);
 }
 for(let i=0;i<37;i++){
  await ev("ogInspectOrbital('star',"+i+");OGFormulaPrefab.open('II','current')");await wait(25);
  assert(await ev("(()=>{const r=[...document.querySelectorAll('#ogFormulaPopup .og-popup-body .og-named-equation')];return r.every(e=>!e.dataset.tex.includes('prime'))&&!document.querySelector('.katex-error')})()"),locale+' star '+i);
 }
 for(let i=0;i<8;i++){
  await ev("ogInspectAnomaly("+i+");OGFormulaPrefab.open('III','current')");await wait(80);
  assert(await ev("(()=>{const r=[...document.querySelectorAll('#ogFormulaPopup .og-popup-body .og-named-equation')];return r.length>=4&&r.some(e=>e.dataset.tex.includes(t('SN_CHALLENGE_PARAMETER')))&&r.some(e=>e.dataset.tex.includes(t('SN_ANOMALY_REWARD')))&&r.every(e=>!e.dataset.tex.includes('mapsto')&&!e.dataset.tex.includes('prime'))&&!document.querySelector('.katex-error')})()"),locale+' anomaly '+i);
 }
}
const factorAudit=await ev("(()=>{const f=OrbitalModel.simulate({nodes:[0,15,16,18,19,20,21,22,23,24,25,26,27,28],previous:[34],seconds:.5,energyMultiplier:77,energyFactors:[['core',7],['elementEnergy',11]],challengeRewards:[1,4,7],challenge:4}).points.at(-1),b=f.sourceFactors.filter(([k])=>k!=='heat'&&k!=='challengePower').reduce((s,[k,v])=>s+OGWide.log(v),0),h=f.sourceFactors.find(([k])=>k==='heat')[1],p=f.sourceFactors.find(([k])=>k==='challengePower')[1];return {err:Math.abs(OGWide.log(f.sourceBoost)-(b*h+Math.log10(f.sourceSpeed))*p),keys:f.sourceFactors.map(([k])=>k)}})()");
assert(factorAudit.err<1e-7,JSON.stringify(factorAudit));for(const k of ['core','elementEnergy','anomaly','constellation'])assert(factorAudit.keys.includes(k));
assert.deepEqual(errors,[]);console.log('formula reference, double pulse, selection, piecewise and mobile passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
