const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19565','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19565/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");

for(const loc of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+loc+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula [data-main-root]').length"),48);
 assert(await ev("['mass','requirement','term:total'].every(id=>![...document.querySelectorAll('#ogFullFormula [data-main-root]')].some(x=>x.dataset.mainRoot===id))"));
 await ev("document.querySelector('[data-main-root=\"catalog:VI:catalog\"]').click()");
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-catalog-grid').length"),25);
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-catalog-grid [data-formula-target-key]').length"),205);
 await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"VI|object:0:0\"]').click()");
 assert(await ev("document.querySelector('[data-tree-key=\"VI|object:0:0\"] .og-named-equation').dataset.tex.includes(t('LATE_RELIC_EFFECT_nova'))"));
 await ev("document.querySelector('[data-main-root=\"catalog:VII:laws\"]').click()");
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-catalog-grid [data-formula-target-key]').length"),12);
 await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"VII|law:4\"]').click()");
 assert(await ev("(()=>{const lines=[...document.querySelectorAll('[data-tree-key=\"VII|law:4\"] .og-named-equation')].map(e=>e.dataset.tex);return lines.length===2&&lines[0].includes(t('GAME_ALL_ORBIT'))&&lines[1].includes(t('SN_TIME_FLOW'))})()"));
 await ev("document.querySelector('[data-main-root=\"catalog:VI:probe\"]').click()");
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-catalog-grid [data-formula-target-key]').length"),25);
 assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-main-formula-subheading').length"),3);
 await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"VI|probe:rank:1\"]').click()");
 assert(await ev("document.querySelector('[data-tree-key=\"VI|probe:rank:1\"] .og-named-equation').dataset.tex.includes(t('MAIN_RELIC_SPEED'))"));
 await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"VI|probe:destination:5\"]').click()");
 assert(await ev("document.querySelector('[data-tree-key=\"VI|probe:destination:5\"] .og-named-equation').dataset.tex.includes('1000')"));
 await ev("document.querySelector('#ogFullFormula [data-formula-target-key=\"VI|probe:effects\"]').click()");
 assert.equal(await ev("document.querySelectorAll('[data-tree-key=\"VI|probe:effects\"] .og-named-equation').length"),6);
 await ev("document.querySelector('[data-tree-key=\"VI|probe:effects\"] [data-formula-target-key=\"VI|probe:count:nova\"]').click()");
 assert.equal(await ev("document.querySelectorAll('[data-tree-key=\"VI|probe:count:nova\"] [data-formula-target-key]').length"),1);
 await ev("OGFormulaPrefab.open('VI','probe:destination:5')");
 assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula=\"VI|probe:destination:5\"] .og-named-equation').dataset.tex.includes('1000')"));
 await ev("OGFormulaPrefab.close()");
 await ev("document.querySelector('[data-main-root=\"observation-mechanism\"]').click()");
 assert.equal(await ev("document.querySelectorAll('[data-root-formula=\"observation-mechanism\"] .og-formula-link').length"),2);
 await ev("document.querySelector('[data-formula-target-key=\"combined|collection:observation\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|collection:observation\"]');return b.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_BASE_OBSERVATION'))&&b.querySelectorAll('[data-formula-target-key=\"V|relic-set:7\"]').length===2})()"));
 await ev("document.querySelector('[data-root-formula=\"observation-mechanism\"] [data-formula-target-key=\"V|relic-set:7\"]').click()");
 assert.equal(await ev("document.querySelectorAll('[data-tree-key=\"V|relic-set:7\"] .og-named-equation').length"),3);
 await ev("document.querySelector('[data-formula-target-key=\"combined|collection:rare-observation\"]').click()");
 assert(await ev("document.querySelector('[data-tree-key=\"combined|collection:rare-observation\"] .og-named-equation').dataset.tex.includes(t('MAIN_BASE_RARE_OBSERVATION'))"));
 await ev("document.querySelector('[data-main-root=\"relic-mechanism\"]').click()");
 await ev("document.querySelector('[data-formula-target-key=\"combined|collection:relic-max-level\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|collection:relic-max-level\"]');return b.querySelector('.og-named-equation').dataset.tex.includes('=5+')&&b.querySelector('[data-formula-target-key=\"VIII|heavy:Lv\"]')})()"));
 assert(await ev("document.querySelector('[data-tree-key=\"combined|collection:relic-max-level\"] [data-formula-target-key=\"X|vacuum:3\"]')!==null"));
 await ev("document.querySelector('[data-tree-key=\"combined|collection:relic-max-level\"] [data-formula-target-key=\"X|vacuum:3\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|vacuum:3\"]');return b&&[...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes('2')&&e.dataset.tex.includes(t('FV_STRENGTH')))})()"));
 await ev("document.querySelector('[data-formula-target-key=\"combined|collection:relic-speed\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|collection:relic-speed\"]');return b.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_BASE_RELIC_SPEED'))&&b.querySelector('[data-formula-target-key=\"VI|probe:rank:1\"]')})()"));
 await ev("OGFormulaPrefab.open('combined','relic-mechanism')");
 await ev("document.querySelector('#ogFormulaPopup [data-formula-target-key=\"combined|collection:relic-max-level\"]').click()");
 assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|relic-mechanism\"] [data-formula-target-key=\"VIII|heavy:Lv\"]')!==null"));
 await ev("OGFormulaPrefab.close()");
 await ev("document.querySelector('[data-main-root=\"multiverse-mechanism\"]').click()");
 assert(await ev("(()=>{const r=document.querySelector('[data-root-formula=\"multiverse-mechanism\"]');return [...r.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes(t('MAIN_DISTORTION_SLOTS'))&&e.dataset.tex.includes('=2+'))&&r.querySelector('[data-formula-target-key=\"VI|tree:0\"]')&&r.querySelector('[data-formula-target-key=\"VI|tree:4\"]')})()"));
 for(const i of [0,4]){
  await ev("document.querySelector('[data-root-formula=\"multiverse-mechanism\"] [data-formula-target-key=\"VI|tree:"+i+"\"]').click()");
  assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"VI|tree:"+i+"\"]');return b&&b.querySelector('.og-tree-locate')&&b.querySelector('.og-named-equation').dataset.tex.endsWith('=+1')})()"));
  await ev("document.querySelector('[data-tree-key=\"VI|tree:"+i+"\"] .og-tree-locate').click()");
  assert(await ev("!document.querySelector('#view-multiverse').hidden&&!!document.querySelector('#view-multiverse .late-node [data-i=\"LATE_MULTI_"+i+"\"]')?.closest('.late-node')?.getClientRects().length"));
  await ev("document.querySelector('[data-view-target=simulation]').click()");

 }
 for(const [root,era,group,n] of [['catalog:III:anomalies','III','anomaly:',8],['catalog:IV:trials','IV','item:trial:',5]]){
  await ev("document.querySelector('[data-main-root='+CSS.escape("+JSON.stringify(root)+")+']').click()");
  assert.equal(await ev("document.querySelectorAll('#ogFullFormula .og-catalog-grid [data-formula-target-key]').length"),n);
  for(let i=0;i<n;i++){
   const key=era+'|'+group+i;
   await ev("document.querySelector('#ogFullFormula .og-catalog-grid [data-formula-target-key='+CSS.escape("+JSON.stringify(key)+")+']').click()");
   assert(await ev("(()=>{const b=document.querySelector('#ogFullFormula [data-tree-key='+CSS.escape("+JSON.stringify(key)+")+']');return b&&b.querySelector('.og-tree-locate')&&!b.querySelector('.katex-error')})()"),key);
  }
 }
 await ev("document.querySelector('[data-main-root=\"catalog:VI:nature\"]').click();document.querySelector('#ogFullFormula [data-formula-target-key=\"VI|nature:9\"]').click()");
 assert(await ev("(()=>{const e=document.querySelector('[data-tree-key=\"VI|nature:9\"] .og-named-equation');return e&&e.dataset.tex.includes(t('MAIN_EXTRA_RELIC'))&&e.dataset.tex.includes('60')&&!e.querySelector('.katex-error')})()"));

 await ev("document.querySelector('[data-main-root=\"catalog:X:mechanism\"]').click()");
 assert(await ev("(()=>{const root=document.querySelector('[data-root-formula=\"catalog:X:mechanism\"]');return root.querySelectorAll('.og-named-equation').length>=8&&!root.querySelector('.og-tree-reference-buttons')&&root.querySelector('[data-formula-target-key=\"X|mechanic:generation-reduction\"]')?.tagName!=='BUTTON'})()"));
 await ev("document.querySelector('[data-root-formula=\"catalog:X:mechanism\"] [data-formula-target-key=\"X|mechanic:generation-reduction\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|mechanic:generation-reduction\"]');return b&&!b.querySelector('.og-tree-locate')&&b.querySelector('.og-equation-start').textContent.includes('max')&&['nucleation1','nucleation2','nucleation3'].every(id=>b.querySelector('[data-formula-target-key=\"X|research:'+id+'\"]'))})()"));
 await ev("document.querySelector('[data-tree-key=\"X|mechanic:generation-reduction\"] [data-formula-target-key=\"X|research:nucleation3\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|research:nucleation3\"]');return b?.querySelector('.og-tree-locate')&&b.querySelector('.og-named-equation').dataset.tex.includes('15')&&!b.querySelector('.og-named-equation').dataset.tex.includes('cases')})()"));
 await ev("document.querySelector('[data-tree-key=\"X|research:nucleation3\"] .og-tree-locate').click()");
 assert(await ev("!document.querySelector('#view-false-vacuum').hidden&&document.querySelector('[data-fv-research=nucleation3]').getAttribute('aria-pressed')==='true'"));
 await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-main-root=\"catalog:X:mechanism\"]').click()");
 await ev("document.querySelector('[data-root-formula=\"catalog:X:mechanism\"] [data-formula-target-key=\"X|mechanic:wall-energy\"]').click()");
 assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|mechanic:wall-energy\"]');return b&&!b.querySelector('.og-tree-locate')&&b.querySelector('.og-equation-start').textContent.includes('max')&&['wall1','wall2','wall3'].every(id=>b.querySelector('[data-formula-target-key=\"X|research:'+id+'\"]'))})()"));

  for(const id of ['wall1','wall2','wall3']){
   await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-main-root=\"catalog:X:mechanism\"]').click()");
   if(!await ev("!!document.querySelector('[data-tree-key=\"X|mechanic:wall-energy\"]')"))await ev("document.querySelector('[data-root-formula=\"catalog:X:mechanism\"] [data-formula-target-key=\"X|mechanic:wall-energy\"]').click()");
   assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|mechanic:wall-energy\"]');return b.querySelectorAll('.og-equation-row').length===3&&!b.querySelector('.og-equation-start .msupsub')&&[...b.querySelectorAll('.og-equation-value')].map(e=>e.dataset.previewTex).join(',')==='1.25,1.25^2,1.25^3'})()"));
   await ev("document.querySelector('[data-tree-key=\"X|mechanic:wall-energy\"] [data-formula-target-key=\"X|research:"+id+"\"]').click()");
   assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"X|research:"+id+"\"]');const tex=b.querySelector('.og-named-equation').dataset.tex;return b.querySelector('.og-tree-locate')&&!tex.includes('_{')&&!tex.includes('cases')})()"));
   await ev("document.querySelector('[data-tree-key=\"X|research:"+id+"\"] .og-tree-locate').click()");
   assert(await ev("!document.querySelector('#view-false-vacuum').hidden&&document.querySelector('[data-fv-research="+id+"]').getAttribute('aria-pressed')==='true'"));
  }
  await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-main-root=\"catalog:IV:trials\"]').click()");
  for(const [i,energy,mass] of [[0,179,null],[1,202,null],[2,541,26],[3,662,38],[4,961,70]]){
   await ev("document.querySelector('[data-root-formula=\"catalog:IV:trials\"] [data-formula-target-key=\"IV|item:trial:"+i+"\"]').click()");
   assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"IV|item:trial:"+i+"\"]');const lines=[...b.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return lines.some(x=>x.includes(t('BH_TRIAL_RECOMMENDED_ENERGY'))&&x.includes('"+energy+"'))&&("+mass+"===null||lines.some(x=>x.includes(t('BH_UI_PEAK_MASS'))&&x.includes('"+mass+"')))&&!b.querySelector('.katex-error')})()"));
  }
 const report=await ev("OGFormulaPrefab.mainFormulaAudit()");
 assert.equal(report.directoryRoots,48);assert.deepEqual(report.errors,[]);assert.deepEqual(report.unresolved,[]);
 console.log(loc,report.definitions,report.stableEffects);
}
assert.deepEqual(errors,[]);console.log('PASS grouped catalogues, named law effects, all probe ranks/destinations, three locales and pocket');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
