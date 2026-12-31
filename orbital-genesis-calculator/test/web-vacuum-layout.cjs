const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19641','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19641/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);



const expected=['catalog:X:vacuum','catalog:X:decay','catalog:X:research','catalog:X:mechanism'];
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.open('X','catalog:X:vacuum')");
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-root]')].map(e=>e.dataset.pocketRoot)"),expected);
 assert.equal(await ev("document.querySelector('[data-main-root=\"catalog:X:research\"]').textContent.trim()"),await ev("t('FV_RESEARCH')"));
 if(locale==='zh')assert.equal(await ev("t('FV_RESEARCH')"),'真空研究');
 for(const id of ['catalog:X:decay','catalog:X:vacuum']){
  await ev("document.querySelector('[data-main-root=\""+id+"\"]').click()");
  const keys=await ev("[...document.querySelectorAll('#ogFullFormula [data-root-formula] [data-formula-target-key]')].map(e=>e.dataset.formulaTargetKey)");
  assert.deepEqual([...new Set(keys)],id.endsWith('decay')?['X|rewrite:all-orbits','X|rewrite:time-flow','X|rewrite:heat','X|rewrite:observation']:Array.from({length:6},(_,i)=>'X|vacuum:'+i));
 }
 await ev("document.querySelector('[data-main-root=\"catalog:X:decay\"]').click();document.querySelector('#ogFullFormula [data-formula-target-key=\"X|rewrite:heat\"]').click()");
 assert(await ev("(()=>{const e=document.querySelector('[data-tree-key=\"X|rewrite:heat\"] .og-named-equation');return e?.dataset.tex.includes('0.8')&&e.dataset.tex.includes('1.25')})()"));
 await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=false-vacuum]').click()");
 assert.deepEqual(await ev("[...document.querySelectorAll('[data-fv-tab]')].map(x=>x.dataset.fvTab)"),['bubbles','research','landscape','shop']);
 assert(await ev("(()=>{const h=document.querySelector('#falseVacuum'),e=h.querySelector(':scope>.fv-estimate-panel');return e.querySelectorAll('[data-fv-estimate-policy]').length===4&&e.querySelectorAll('tbody [data-resource=vacuum]').length===8&&e.querySelectorAll('tbody tr').length===4&&e.querySelectorAll('tbody td').length===32&&e.querySelectorAll(':scope>.late-rule-line [data-resource=vacuum]').length===3&&e.querySelectorAll('[data-resource=crystal]').length===4&&e.querySelectorAll('[data-resource=ash]').length===4&&e.previousElementSibling.classList.contains('og-analysis-heading')})()"));

 assert(await ev("(()=>{const p=document.querySelector('#falseVacuum>.fv-console-panel');return p.querySelector(':scope>.late-panel-head .late-kicker').textContent==='01'&&p.querySelector(':scope>.late-tabs')!==null&&p.querySelectorAll(':scope>.late-tab-content .late-panel').length===0})()"));

 await ev("ogInspectVacuumResearch('wall1')");
 assert.equal(await ev("document.querySelector('[data-fv-pane]:not([hidden])').dataset.fvPane"),'research');
 assert.equal(await ev("document.querySelectorAll('[data-fv-pane]:not([hidden])').length"),1);

 const layout=await ev("[...document.querySelectorAll('.fv-research-valley')].map(c=>[...c.querySelectorAll('[data-research-row]')].map(e=>e.dataset.fvResearch??null))");
 assert.deepEqual(layout,[[null,'wall1',null],['nucleation1',null,'voice'],['nucleation2','wall2','collision'],['nucleation3','reserve','stability'],['memory','wall3','foreknowledge']]);
 for(const w of [1440,1024,768,390,320]){
  await c('Emulation.setDeviceMetricsOverride',{width:w,height:844,deviceScaleFactor:1,mobile:w<751});await wait(50);
  const g=await ev("(()=>{const cols=[...document.querySelectorAll('.fv-research-valley')],rows=Array.from({length:3},(_,i)=>cols.map(c=>c.querySelector('[data-research-row=\"'+(i+1)+'\"]').getBoundingClientRect()).map(r=>[r.top,r.height]));return {rows,width:document.documentElement.scrollWidth,viewport:innerWidth,head:[...document.querySelectorAll('.fv-research-valley-number')].map(e=>e.textContent)}})()");
  assert(g.rows.every(row=>row.every(r=>Math.abs(r[0]-row[0][0])<1&&Math.abs(r[1]-row[0][1])<1)),JSON.stringify({locale,w,g}));
  assert(g.width<=g.viewport+1,JSON.stringify({locale,w,g}));
  assert(g.head.every((v,i)=>v.includes(String(i+1))&&!v.includes('{')),JSON.stringify(g.head));
 }
 await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await ev("document.querySelector('[data-fv-tab=landscape]').click()");
 assert.equal(await ev("document.querySelector('[data-fv-pane]:not([hidden])').dataset.fvPane"),'landscape');
 assert.equal(await ev("document.querySelector('[data-fv-landscape]').getAttribute('points').split(' ').length"),48);
 assert.equal(await ev("document.querySelectorAll('[data-fv-valley-marker]').length"),6);

 await ev("document.querySelector('[data-fv-tab=shop]').click()");
 assert.equal(await ev("document.querySelector('[data-fv-pane]:not([hidden])').dataset.fvPane"),'shop');
 assert.equal(await ev("safeStorage.getItem('og-fv-tab')"),'shop');
 const shop=await ev("(()=>{const v=document.querySelector('[data-fv-shop-valley]');v.value='4';v.dispatchEvent(new Event('change'));const count=document.querySelector('[data-fv-shop-count=ripe]');count.value='0';count.dispatchEvent(new Event('change'));const read=()=>[...document.querySelectorAll('[data-fv-shop-price]')].map(x=>x.textContent);const first=read();document.querySelector('[data-fv-shop-count=ripe]').value='4';document.querySelector('[data-fv-shop-count=ripe]').dispatchEvent(new Event('change'));const capped=read();v.value='5';v.dispatchEvent(new Event('change'));return {first,capped,last:read()}})()");
 assert(shop.first.every(x=>x!=='—'));assert.equal(shop.capped[1],'—');assert.equal(shop.last[1],'—');
 await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();document.querySelector('[data-main-root=\"catalog:X:mechanism\"]').click()");
 assert(await ev("document.querySelector('#ogFullFormula [data-root-formula]').textContent.includes(t('FV_TREMOR_TIME'))"));
 assert(await ev("document.querySelector('#ogFullFormula [data-root-formula]').textContent.includes(t('FV_UNIFORM_RANDOM'))"));
 await ev("document.querySelector('#ogFullFormula [data-root-formula] [data-formula-target-key=\"X|mechanic:random\"]').click()");
 assert(await ev("!!document.querySelector('#ogFullFormula [data-tree-key=\"X|mechanic:random\"]')"));

 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFullFormula .katex-error')].map(x=>x.textContent)"),[]);
 await ev("document.querySelector('[data-main-root=\"catalog:XI:mechanism\"]').click()");
 assert(await ev("document.querySelector('#ogFullFormula [data-root-formula]').textContent.includes(t('CW_FLOW'))"));
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFullFormula .katex-error')].map(x=>x.textContent)"),[]);
 await ev("OGFormulaPrefab.open('XI','catalog:XI:mechanism')");
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-root]')].map(x=>x.dataset.pocketRoot)"),['catalog:XI:mechanism']);
 assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|catalog:XI:mechanism'"));
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup .katex-error')].map(x=>x.textContent)"),[]);
 await ev("OGFormulaPrefab.close()");
 console.log('PASS X shop, tremor formula, XI main/pocket navigation and matrix',locale);
}
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});