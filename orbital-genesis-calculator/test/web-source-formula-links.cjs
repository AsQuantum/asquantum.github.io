const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19644','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19644/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

const open=async g=>{await ev("OGFormulaPrefab.open('combined',"+JSON.stringify(g)+")");await wait(150)};
const links=()=>ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-formula-link')].map(a=>a.textContent.replace(/\\s/g,''))");
const click=async k=>{const title=await ev('t('+JSON.stringify(k)+')');const found=await ev("(()=>{const a=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-formula-link')].find(a=>a.textContent.replace(/\\s/g,'').includes("+JSON.stringify(title.replace(/\s/g,''))+"));if(!a)return false;a.click();return true})()");assert(found,title+': '+JSON.stringify(await links()));await wait(100);assert(await ev("!document.querySelector('#ogFormulaPopup .katex-error')"),title);};
for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 for (const [i,ids] of [[12,[2]],[14,[1,3]],[15,[5,6,7]]]){
  const state=await ev(`(()=>{const i=${i}, ids=${JSON.stringify(ids)}, scope=OGFormulaCatalogSource.orbitScope({era:'V',group:'relic:'+i});const e=document.querySelector('[data-relic-scope="'+i+'"]');return {ids:scope.ids,label:e?.textContent,expected:ids.map(orbitName).join(' · ')+' '+t('LATE_RELIC_EFFECT_orbit'),kind:OGRelicEffects.data()[i][0]}})()`);
  assert.deepEqual(state.ids,ids);assert.equal(state.label,state.expected);assert.equal(state.kind,'orbit');
 }
 await open('term:total');
 assert(await ev("(()=>{const q=document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-named-equation');return q&&!q.querySelector('.katex-error')&&['tier','all','specific','production'].every(k=>q.querySelector('[data-formula-target-key=\"combined|term:'+k+'\"]'))})()"));
 await open('term:orbit-multiplier');
 assert(await ev("(()=>{const q=document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-named-equation');return q&&!q.querySelector('.katex-error')&&!q.dataset.tex.includes(t('MAIN_ENERGY_OUTPUT'))&&['tier','all','specific'].every(k=>q.querySelector('[data-formula-target-key=\"combined|term:'+k+'\"]'))})()"));
 await open('heat');
 assert(await ev("(()=>{const q=document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-named-equation');return q&&q.dataset.tex.includes('30')&&!q.querySelector('.katex-error')})()"));
 await open('clock');
 assert(await ev("(()=>{const q=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')];return q.some(e=>e.dataset.tex.includes(t('BH_F_REAL'))&&e.dataset.tex.includes(t('OR_FORMULA_TERMS_23'))&&e.querySelector('[data-formula-target-key=\\\"VI|primordial:veteran\\\"]'))&&q.every(e=>!e.querySelector('.katex-error'))})()"));
 await open('shards');
 assert(await ev("(()=>{const q=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')];return q.length===6&&q.every(e=>!e.querySelector('.katex-error'))&&q.some(e=>e.dataset.tex.includes(t('HIGH_RUNG_HOUR'))&&e.dataset.tex.includes(t('LATE_NATURE_RARE'))&&!e.dataset.tex.includes('3600'))})()"));
 await click('LATE_NATURE_RARE');
 assert(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].some(e=>e.dataset.tex.includes(t('LATE_NATURE_7'))&&e.dataset.tex.includes(t('LATE_NATURE_8'))&&e.dataset.tex.includes(t('LATE_NATURE_9')))"));
 await open('automation:freeze');
 assert(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].every(e=>!e.querySelector('.katex-error'))"));
 await open('automation:collapse');
 const blocks=await ev("OGFormulaNavigation.resolve('combined|automation:collapse').get().map(b=>[b.title,b.lines.length])");
 assert.deepEqual(blocks.map(b=>b[1]),[4]);
 assert(await ev("(()=>{const rows=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')];return rows.length===4&&rows.every(e=>!e.dataset.tex.includes(t('OR_COLLAPSE_READY'))&&!e.dataset.tex.includes('quad')&&e.dataset.tex.includes(t('SOURCE_NOVA_AVAILABLE')))})()"));

 const overflow=await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>[e.scrollWidth,e.clientWidth])");
 console.log('collapse formula overflow',locale,JSON.stringify(overflow));
 assert(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].every(e=>getComputedStyle(e).overflowX==='auto'&&!e.classList.contains('og-equation-fragmented')&&!e.querySelector('.katex-error')&&!e.dataset.tex.includes(String.fromCharCode(92,92)))"));
 await click('SOURCE_COLLAPSE_KNEE');
 await open('automation:collapse');
 assert(await ev("document.querySelector('#ogFormulaPopup .og-popup-body').textContent.includes(t('OR_ROUND'))"));
 assert(await ev("document.querySelector('#ogFormulaPopup .og-popup-body').textContent.includes(t('OR_CUM_DUST'))"));
 assert(!(await links()).some(a=>a.includes('生涯累计坍缩次数')));
 await open('dust:gain');
 const rewardOverflow=await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>[e.scrollWidth,e.clientWidth])");
 console.log('dust reward horizontal scrolling',locale,JSON.stringify(rewardOverflow));assert(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].every(e=>getComputedStyle(e).overflowX==='auto'&&!e.classList.contains('og-equation-fragmented')&&!e.querySelector('.katex-error')&&!e.dataset.tex.includes(String.fromCharCode(92,92)))"));
 await click('SOURCE_COLLAPSE_KNEE');
 await open('dust:soft-cap');await click('CF_REWARD_ENERGY_LOG');
 await open('dust:soft-cap');await click('MAIN_CAP_VALUE');
 await open('cap:raw');await click('SOURCE_GATE');
 await open('cap:value');await click('SOURCE_GATE');
 await open('automation:nova');
 assert(await ev("(()=>{const rows=[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')];return rows.length===5&&rows.every(e=>getComputedStyle(e).overflowX==='auto'&&!e.classList.contains('og-equation-fragmented')&&!e.querySelector('.katex-error'))&&rows.some(e=>e.dataset.tex.includes(t('SOURCE_AFTER_HORIZON_ARRIVAL')))&&rows.some(e=>e.dataset.tex.includes(t('BH_UI_SINGULARITY_RECOMMENDED')))&&rows.some(e=>e.dataset.tex.includes(t('SN_TOTAL_NOVA_CORES')))})()"));
 await open('automation:singularity');
 const singRows=await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-named-equation')].map(e=>({tex:e.dataset.tex,error:!!e.querySelector('.katex-error')}))");assert.equal(singRows.filter(r=>r.tex.includes('=')).length,2,JSON.stringify(singRows));assert(singRows.every(r=>!r.error&&!r.tex.includes('全部关门开启')),JSON.stringify(singRows));
 await click('SOURCE_SINGULARITY_HINT_TIME');
 for(const k of ['dust:soft-cap','cap:value','singularity:hint-time']) assert(await ev("OGFormulaNavigation.resolve('combined|"+k+"').get().every(x=>x.formulaSchema===1)"),k);
 for(const k of ['dust:life-count','dust:life-peak','nova:anomaly-count','singularity:life-genesis-count','nova:soft-cap']) assert(!await ev("OGFormulaModules.definitionSpecs().some(x=>x.key==='combined|"+k+"')"),k);
 console.log('PASS source formula links; raw statistics do not create formula pages',locale);
}
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
