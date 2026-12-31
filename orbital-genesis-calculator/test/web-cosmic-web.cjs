const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19642','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19642/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('[data-view-target=cosmic-web]').click()");
assert.equal(await ev("document.querySelector('#view-cosmic-web').hidden"),false);
assert.equal(await ev("OGCosmicWebData.nodes.length"),30);
assert.equal(await ev("OGCosmicWebData.edges.length"),55);
assert.equal(await ev("OGCosmicWebData.edges.reduce((n,e)=>n+e.path.length,0)"),448);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-counter').length"),0);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-VOID').length"),7);
assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-SURVEY').length"),6);
assert(await ev("OGCosmicWebData.surveys.every(s=>s.polygon.length>40&&s.nodes.length>=4)&&OGCosmicWebData.surveys.reduce((n,s)=>n+s.polygon.length,0)===317"));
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
assert(await ev("[...document.querySelectorAll('path.cw-edge')].some(e=>e.getAttribute('d').split(' L ').length>16)"));
await ev("document.querySelector('.cw-home').click()");
assert.equal(await ev("document.querySelectorAll('.cw-map-detail .cw-thread-choice').length"),6);
assert.equal(await ev("document.querySelectorAll('.cw-NODE.related').length"),6);
await ev("document.querySelector('.cw-map-detail .cw-thread-choice[data-cw-thread=\"local|virgo\"]').click()");
assert(await ev("document.querySelector('.cw-home').classList.contains('related') && document.querySelector('[data-cw-id=virgo]').classList.contains('related')"));
await ev("document.querySelector('[data-cw-edge=\"a2399|a2589\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelectorAll('.cw-map-detail .cw-void-count').length"),3);
await ev("document.querySelector('[data-cw-id=sculptor]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
assert.equal(await ev("document.querySelector('[data-cw-id=sculptor]').classList.contains('selected')"),true);
assert.equal(await ev("document.querySelectorAll('.cw-map-detail .cw-thread-choice').length"),6);
assert.equal(await ev("document.querySelectorAll('.cw-map-detail .cw-thread-choice.cw-thread-inferred').length"),0);
assert(await ev("OGCosmicWebData.voids.every(v=>OGCosmicWebData.edges.filter(e=>e.voids?.includes(v.id)).length===v.required)"));
assert(await ev("OGCosmicWebData.edges.length===55&&OGCosmicWebData.edges.every(e=>e.lengthMly>0)&&OGCosmicWebData.edges.filter(e=>e.ruler).length===8"));
assert.equal(await ev("document.querySelectorAll('.cw-void-thread-grid>*').length"),6);
assert.equal(await ev("OGCosmicWebData.voids.filter(v=>v.required!=null).length"),7);

for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await ev("document.querySelector('#cosmicWeb [data-cw-id=attractor]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
 assert(await ev("document.querySelector('#cosmicWeb .cw-layout section:nth-child(2)').textContent.includes('339')"));
 await ev("document.querySelector('#cosmicWeb button[data-i=CW_FLOW]').click()");
 assert.equal(await ev("document.querySelectorAll('#cosmicWeb .cw-layout:not([hidden]) .cw-void-row').length"),7);
 assert.deepEqual(await ev("[...document.querySelectorAll('#cosmicWeb .cw-layout:not([hidden]) .cw-void-row small')].map(e=>e.textContent)"),['6','6','3','7','3','5','4']);
 assert(await ev("document.querySelector('#cosmicWeb .cw-layout:not([hidden]) [data-resource=heat]').textContent.includes('1287')"));
 for(const w of [1440,768,390,320]){
  await c('Emulation.setDeviceMetricsOverride',{width:w,height:844,deviceScaleFactor:1,mobile:w<751});await wait(60);
  assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"),locale+' flow width '+w);
  await ev("document.querySelector('#cosmicWeb button[data-i=CW_MAP]').click()");
  assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"),locale+' map width '+w);
  const layout=await ev("(()=>{const p=document.querySelector('.cw-web-map-layout'),[a,b]=p.children;const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return {share:x.width/(x.width+y.width),stacked:y.top>x.top+x.height-1}})()");
  if(w>=1100)assert(Math.abs(layout.share-.6)<.01,locale+' map column share '+JSON.stringify(layout));
  if(w<850)assert(layout.stacked,locale+' map mobile stack');
  await ev("document.querySelector('#cosmicWeb button[data-i=CW_FLOW]').click()");
 }
 assert(await ev("(()=>{const c=document.querySelector('#cosmicWeb>.cw-console-panel'),r=document.querySelector('#cosmicWeb>.cw-route-layout');return [...c.querySelectorAll(':scope>.late-tabs button')].map(e=>e.dataset.i).join(',')==='CW_MAP,CW_FLOW'&&c.querySelector(':scope>.late-panel-head .late-kicker').textContent==='01'&&r.previousElementSibling.classList.contains('og-analysis-heading')&&!!(c.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)&&!r.hidden})()"));
 assert(await ev("(()=>{const r=document.querySelector('.cw-route-layout'),a=r.querySelector('.late-status [data-i=CW_AUTO_THREADS]');return !!a&&a.parentElement.querySelector('strong').textContent.includes('6'+t('SOURCE_TRANSIENT_HOUR'))&&r.textContent.includes(t('CW_ROUTE_AUTO_NOTE'))})()"));
 assert(await ev("(()=>{const r=document.querySelector('.cw-route-layout');return !r.hidden&&r.querySelectorAll('.cw-route-action').length===OGWebImmediateRouteResult.best.actions.length&&r.querySelectorAll('.cw-route-action .og-resource-value').length>OGWebImmediateRouteResult.best.actions.length&&[...r.querySelectorAll('.og-resource-value')].every(e=>/^[0-9,]+$/.test(e.textContent))&&r.textContent.includes(t('CW_ROUTE_BEST'))&&r.textContent.includes(t('CW_ROUTE_INITIAL'))&&r.textContent.includes(t('CW_ROUTE_TRUE_INCOME'))})()"));
 await ev("document.querySelector('.cw-route-layout [data-cw-thread]').click()");
 assert(await ev("!document.querySelector('.cw-web-map-layout').hidden&&document.querySelector('.cw-edge.selected')!==null"));
 await ev("document.querySelector('#cosmicWeb button[data-i=CW_MAP]').click()");
 await ev("document.querySelector('[data-view-target=false-vacuum]').click()");
 assert.equal(await ev("document.querySelectorAll('.fv-research-card .fv-research-cost [data-resource=vacuum]').length"),12);
 assert.equal(await ev("document.querySelectorAll('.fv-research-card .fv-research-cost [data-resource=heat]').length"),12);
 assert.equal(await ev("document.querySelectorAll('.fv-valley .fv-research-cost [data-resource=vacuum]').length"),5);
 assert.equal(await ev("document.querySelectorAll('.fv-valley .fv-research-cost [data-resource=heat]').length"),5);
 assert(await ev("Array.from(document.querySelectorAll('.fv-research-effect')).every(e=>!/(待确认|显示约|推定|未確認|inferred|unknown)/i.test(e.textContent))"));
 await ev("document.querySelector('[data-view-target=cosmic-web]').click()");
 console.log('PASS XI page and resource prices '+locale);
}
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});