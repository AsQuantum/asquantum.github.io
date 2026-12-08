const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
for(const [code,element] of [['en','Hydrogen'],['zh','氢'],['ja','水素']]) {
 await ev("document.querySelector('#language').value="+JSON.stringify(code)+";document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-view-target=orbital]').click()");
 const loc=await ev("({lang,htmlLang:document.documentElement.lang,group:localeList('OR_FORMULA_TERMS',38).length,missing:t('ELEMENT_H_NAME'),label:document.querySelector('#orbFactoryBuyLabel').textContent})");
 assert(await ev("document.querySelector('#gameVersionBadge').textContent.endsWith('v6.1.0')"));

  const headings=await ev("(()=>{const views=['orbital','supernova','blackhole','genesis','multiverse','freeze','false-vacuum'],out=[];for(const v of views){document.querySelector('.app-nav [data-view-target='+v+']').click();for(const e of document.querySelectorAll('#view-'+v+' .view-heading')){const h=e.querySelector('h1,h2');out.push({index:e.querySelector('.view-index')?.textContent,title:h?.textContent,font:getComputedStyle(h).fontSize,visible:h?.getClientRects().length>0,inside:!!e.closest('.late-panel,.og-panel,.card')})}}return out})()");
  assert.deepEqual(headings.map(x=>x.index),['I','II','III','IV','V','VI','VII','VIII','IX','X'].map(x=>x+' / ORBITAL GENESIS'));
  assert(headings.every(x=>x.title&&x.visible&&!x.inside&&x.font===headings[0].font),JSON.stringify(headings));
  assert(await ev("!document.querySelector('#view-supernova .view-heading p')"));

  for(const [view,id,key] of [['multiverse','distortionAnalyticTitle','DA_TITLE'],['freeze','freezeOptimalTitle','LATE_FREEZE_OPTIMAL']]){
   await ev("document.querySelector('[data-view-target="+view+"]').click()");
   assert(await ev("(()=>{const h=document.getElementById('"+id+"'),e=h.parentElement,c=e.nextElementSibling;return h.textContent===t('"+key+"')&&e.querySelector('.og-analysis-kicker').textContent===t('CONTROL_ANALYSIS_TOOLS')&&parseFloat(getComputedStyle(e).marginTop)>=34&&parseFloat(getComputedStyle(e).paddingTop)>=16&&c.getAttribute('aria-labelledby')===h.id&&!e.closest('.card,.late-panel')&&e.getBoundingClientRect().bottom<c.getBoundingClientRect().top})()"));
  }
  assert.deepEqual(headings.map(x=>x.title),await ev("['OR_SECTION_ORBITS','STAR_MAP','SN_MANUAL_NOVA','BH_UI_BLACK_HOLE','LATE_GENESIS','LATE_MULTI','CF_FREEZE_AND_LAWS','CF_SUPERHEAVY_CRAFT','LATE_CROWN_STAR','FV_TITLE'].map(k=>t(k))"));
 assert.equal(loc.lang,code);assert.equal(loc.htmlLang,code==='zh'?'zh-CN':code);assert.equal(loc.group,38);assert.equal(loc.missing,element);assert(loc.label.length>0);
 await ev("document.querySelector('[data-view-target=supernova]').click();document.querySelector('[data-symbol=H]').click()");
 assert.equal(await ev("document.querySelector('#snAtomicName').textContent"),element);
 assert.equal(await ev("document.querySelector('#snEffect').textContent===t('ELEMENT_H_EFFECT',OG_NOVA_ELEMENTS.find(e=>e.symbol==='H').effectParams)"),true);
 assert.equal(await ev("document.querySelector('#snEffect').textContent.includes('ELEMENT_')"),false);
 for(let i=0;i<8;i++){
 const labels=await ev("(()=>{const i="+i+",h=document.querySelector('[data-anomaly=\"'+i+'\"]');return [h.querySelector('.sn-anomaly-unlock').textContent===t('SN_ANOMALY_UNLOCK',{ENERGY:'e'+SupernovaModel.unlocks[i]}),h.querySelector('.sn-anomaly-goal').textContent===t('SN_ANOMALY_GOAL',{ENERGY:'1.00e'+SupernovaModel.goals[i]})]})()");
 assert.deepEqual(labels,[true,true]);
 }
 await ev("document.querySelector('[data-anomaly=\"3\"]').click()");
 await ev("OGFormulaPrefab.open('III','current')");
 assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('SN_A3')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
 const labelsMismatch=await ev("[...document.querySelectorAll('[data-i-aria],[data-i-title]')].filter(e=>!((!e.dataset.iAria||e.getAttribute('aria-label')===t(e.dataset.iAria))&&(!e.dataset.iTitle||e.title===t(e.dataset.iTitle)))).map(e=>[e.id,e.dataset.iAria,e.getAttribute('aria-label'),e.dataset.iTitle,e.title])");assert.deepEqual(labelsMismatch,[]);
 await ev("OGFormulaPrefab.close()");
 assert(await ev("document.querySelectorAll('.sn-anomaly').length===8&&document.querySelectorAll('.sn-anomaly-values').length===8&&[...document.querySelectorAll('.sn-anomaly.locked .sn-challenge-action')].every(b=>b.hidden)"));
 console.log('locale verified',code,element);
}
for(const width of [400,320]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:true});await wait(200);
 for(const [view,id] of [['multiverse','distortionAnalyticTitle'],['freeze','freezeOptimalTitle']]){
  await ev("document.querySelector('[data-view-target="+view+"]').click()");
  assert(await ev("(()=>{const h=document.getElementById('"+id+"'),e=h.parentElement,c=e.nextElementSibling;return parseFloat(getComputedStyle(e).marginTop)>=34&&e.getBoundingClientRect().bottom<c.getBoundingClientRect().top&&document.documentElement.scrollWidth<=innerWidth+1})()"),view+' '+width);
 }
}
console.log('PASS analysis tools separation at 320/400px');
assert.deepEqual(errors,[]);console.log('all locales verified');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});