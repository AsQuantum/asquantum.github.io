const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19642','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19642/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('[data-view-target=cosmic-web]').click()");
assert.equal(await ev("document.querySelector('#view-cosmic-web').hidden"),false);
assert.equal(await ev("OGCosmicWebData.nodes.length"),30);
assert.equal(await ev("OGCosmicWebData.edges.length"),55);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-VOID').length"),7);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-SURVEY').length"),6);
assert(await ev("OGCosmicWebData.surveys.every(s=>s.rangeEvidence.landmarkRms<5&&s.rangeEvidence.outlineSamples>=14&&s.range.rx>0&&s.range.ry>0)"));
for(const id of await ev("OGCosmicWebData.surveys.map(s=>s.id)")){
 await ev("document.querySelector('.cw-SURVEY[data-cw-id="+id+"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
 assert.equal(await ev("document.querySelectorAll('.cw-survey-range.selected').length"),1);
 assert.equal(await ev("document.querySelector('.cw-survey-range.selected').dataset.surveyRange"),id);
}

await ev("document.querySelector('[data-cw-id=ophiuchus-pavo]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelectorAll('.cw-survey-range.selected').length"),1);
assert.equal(await ev("document.querySelector('.cw-survey-range.selected').dataset.surveyRange"),'ophiuchus-pavo');
await ev("document.querySelector('.cw-boundary').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelectorAll('.cw-survey-range.selected').length"),0);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-glossary,.cw-node-picker,.cw-void-picker').length"),0);
assert.equal(await ev("document.querySelectorAll('.cw-legend-icon').length"),8);
assert.equal(await ev("document.querySelectorAll('.cw-edge-hit').length"),49);
assert.equal(await ev("document.querySelectorAll('path.cw-edge-hit').length"),49);
assert(await ev("[...document.querySelectorAll('path.cw-edge')].some(e=>e.getAttribute('d').includes(' Q '))"));
await ev("document.querySelector('.cw-home').click()");
assert.equal(await ev("document.querySelectorAll('.cw-thread-choice').length"),6);
assert.equal(await ev("document.querySelectorAll('.cw-NODE.related').length"),6);
await ev("document.querySelector('.cw-thread-choice[data-cw-thread=\"local|virgo\"]').click()");
assert(await ev("document.querySelector('.cw-home').classList.contains('related') && document.querySelector('[data-cw-id=virgo]').classList.contains('related')"));
await ev("document.querySelector('[data-cw-edge=\"a2399|a2589\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelectorAll('.cw-map-detail .cw-void-count').length"),3);
await ev("document.querySelector('[data-cw-id=sculptor]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelector('[data-cw-id=sculptor]').classList.contains('selected')"),true);
assert.equal(await ev("document.querySelectorAll('.cw-thread-choice').length"),6);
assert.equal(await ev("document.querySelectorAll('.cw-thread-choice.cw-thread-inferred').length"),0);
assert(await ev("OGCosmicWebData.voids.every(v=>OGCosmicWebData.edges.filter(e=>e.voids?.includes(v.id)).length===v.required)"));
assert(await ev("OGCosmicWebData.edges.length===55&&OGCosmicWebData.edges.every(e=>e.lengthMly>0)&&OGCosmicWebData.edges.filter(e=>e.ruler).length===8"));
assert.equal(await ev("document.querySelectorAll('.cw-void-thread-grid>*').length"),6);
assert.equal(await ev("OGCosmicWebData.voids.filter(v=>v.required!=null).length"),7);

for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await ev("document.querySelector('#cosmicWeb [data-cw-id=attractor]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
 assert(await ev("document.querySelector('#cosmicWeb .cw-layout section:nth-child(2)').textContent.includes('100%')"));
 await ev("document.querySelector('#cosmicWeb [data-i=CW_FLOW]').click()");
 assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-layout:not([hidden]) .cw-void-row').length"),7);
 assert.deepEqual(await ev("[...document.querySelectorAll('#cosmicWeb .cw-layout:not([hidden]) .cw-void-row small')].map(e=>e.textContent)"),['6 / 6','6 / 6','3 / 3','7 / 7','3 / 3','5 / 5','4 / 4']);
 assert(await ev("document.querySelector('#cosmicWeb .cw-layout:not([hidden]) [data-resource=heat]').textContent.includes('1287')"));
 for(const w of [1440,768,390,320]){
  await c('Emulation.setDeviceMetricsOverride',{width:w,height:844,deviceScaleFactor:1,mobile:w<751});await wait(60);
  assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"),locale+' flow width '+w);
  await ev("document.querySelector('#cosmicWeb [data-i=CW_MAP]').click()");
  assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"),locale+' map width '+w);
  await ev("document.querySelector('#cosmicWeb [data-i=CW_FLOW]').click()");
 }
 await ev("document.querySelector('#cosmicWeb [data-i=CW_MAP]').click()");
 await ev("document.querySelector('[data-view-target=false-vacuum]').click()");
 assert.equal(await ev("document.querySelectorAll('.fv-research-cost [data-resource=vacuum]').length"),12);
 assert.equal(await ev("document.querySelectorAll('.fv-research-cost [data-resource=heat]').length"),12);
 assert(await ev("Array.from(document.querySelectorAll('.fv-research-effect')).every(e=>!/(待确认|显示约|推定|未確認|inferred|unknown)/i.test(e.textContent))"));
 await ev("document.querySelector('[data-view-target=cosmic-web]').click()");
 console.log('PASS XI page and resource prices '+locale);
}
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});