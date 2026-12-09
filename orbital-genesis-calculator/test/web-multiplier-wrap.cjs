const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19582','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19582/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

// Audit the actual canonical tree, rather than the removed popup select menus.
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.open('combined','energy')");

for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'))");
 for(const width of [1440,1024,390,360]){
  await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});
  await ev(width<500?"OGFormulaPrefab.open('combined','term:total')":"OGFormulaPrefab.inspectMainFormula('combined|term:total')");
  await wait(200);
  const sel=width<500?'#ogFormulaPopup [data-pocket-formula]':'#ogFullFormula [data-search-target]';
  const rows=await ev("Array.from(document.querySelectorAll("+JSON.stringify(sel+' > .og-formula .og-named-equation')+")).map(r=>({width:r.clientWidth,scroll:r.scrollWidth,pieces:r.querySelectorAll('.og-math-piece').length,links:[...r.querySelectorAll('[data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey),errors:r.querySelectorAll('.katex-error').length,maxPiece:Math.round(Math.max(...Array.from(r.querySelectorAll('.og-math-piece'),p=>p.scrollWidth)))}))");
  console.log(locale,width,JSON.stringify(rows));
  assert.equal(rows.length,1);
  for(const row of rows){assert(row.width>0);assert.equal(row.errors,0);assert(row.scroll<=row.width+2,JSON.stringify({locale,width,row}));}
  assert.deepEqual(rows[0].links,["combined|term:energy-multiplier"]);
  const powers=await ev("(()=>{const b=document.querySelector("+JSON.stringify(sel)+");return [...b.querySelectorAll('.og-equation-row')].map(r=>({group:r.querySelector('[data-source-group]')?.dataset.sourceGroup,tex:r.querySelector('.og-equation-value')?.dataset.previewTex||'',condition:r.querySelector('.og-equation-condition')?.textContent||''}))})()");
  await ev("document.querySelector("+JSON.stringify(sel+' [data-formula-target-key="combined|term:energy-multiplier"]')+").click()");
  await wait(100);
  const base=await ev("(()=>{const r=document.querySelector('[data-tree-key=\"combined|term:energy-multiplier\"] .og-named-equation');return {width:r.clientWidth,scroll:r.scrollWidth,links:r.querySelectorAll('[data-formula-target-key]').length,errors:r.querySelectorAll('.katex-error').length}})()");
  assert.deepEqual(powers.map(x=>x.group),['anomaly:4','item:trial:3','distortion:1']);
  for(const [i,value] of ['1.05','0.9','0.97'].entries())assert(powers[i].tex.includes(value),JSON.stringify(powers[i]));
  assert.notEqual(powers[0].condition,powers[1].condition);
  await ev("document.querySelector('[data-tree-key=\"combined|term:energy-multiplier\"] [data-formula-target-key=\"combined|term:orbit-multiplier\"]').click()");
  const orbit=await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:orbit-multiplier\"]');return [...b.querySelectorAll('.og-equation-row')].map(r=>({group:r.querySelector('[data-source-group]')?.dataset.sourceGroup,tex:r.querySelector('.og-equation-value')?.dataset.previewTex||''}))})()");assert.deepEqual(orbit.map(x=>x.group),['anomaly:4']);assert(orbit[0].tex.includes('0.75'));
  assert.equal(base.links,2);assert.equal(base.errors,0);assert(base.scroll<=base.width+2,JSON.stringify({locale,width,base}));
  await ev("document.querySelector('[data-tree-key=\"combined|term:energy-multiplier\"] [data-formula-target-key=\"combined|term:production\"]').click()");
  assert(await ev("!!document.querySelector('[data-tree-key=\"combined|term:production\"]')"));
  const nested=await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:production\"]');return ['dust','core','mass','conjEnergy'].map(id=>({id,count:b.querySelectorAll('[data-source-group=\"term:'+id+'\"]').length}))})()");
  assert(nested.every(x=>x.count===1),JSON.stringify(nested));
  await ev("document.querySelector('[data-tree-key=\"combined|term:production\"] [data-source-group=\"term:core\"]').click()");
  assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:core\"]');return b?.querySelector('.og-named-equation').dataset.tex.endsWith('^{0.3}')&&!b.querySelector('[data-formula-target-key=\"III|element:Ag\"]')})()"));
  assert(await ev("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:production\"]');return b.querySelectorAll('[data-source-group=\"element:Ag\"]').length===1})()"));
  await ev("document.querySelector('[data-tree-key=\"combined|term:production\"] [data-source-group=\"term:dust\"]').click()");
  assert(await ev("!!document.querySelector('[data-tree-key=\"combined|term:dust\"] [data-formula-target-key=\"combined|dust:exponent\"]')"));
  await ev(width<500?"OGFormulaPrefab.open('combined','term:frequency')":"OGFormulaPrefab.inspectMainFormula('combined|term:frequency')");
  await wait(100);
  const output=await ev("(()=>{const r=document.querySelector("+JSON.stringify(sel+" .og-named-equation")+"),b=r.closest('[data-search-target],[data-pocket-formula]');return {tex:r.dataset.tex,groups:[...b.querySelectorAll('[data-source-group]')].map(x=>x.dataset.sourceGroup),scopes:[...b.querySelectorAll('[data-orbit-scope]')].map(x=>x.dataset.orbitScope),width:r.clientWidth,scroll:r.scrollWidth}})()");
  assert.deepEqual(output.groups,[]);assert.deepEqual(output.scopes,[]);assert(output.scroll<=output.width+2,JSON.stringify({locale,width,output}));
  if(width<500){await ev("OGFormulaPrefab.open('combined','term:frequency')");continue;}
  await ev("OGFormulaPrefab.inspectMainFormula('combined|term:frequency')");
  assert(await ev("(()=>{const r=document.querySelector('[data-search-target=\"combined|term:frequency\"] .og-named-equation');return r.dataset.tex.startsWith('\\\\text{'+t('OR_REVOLUTION')+'}')&&r.querySelector('[data-formula-target-key=\"orbit-periods\"]')&&r.querySelector('[data-formula-target-key=\"combined|term:revolution\"]')&&r.querySelector('[data-formula-target-key=\"combined|clock:flow\"]')})()"));
 }
}
console.log('PASS responsive total multiplier and revolution links');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
