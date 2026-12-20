const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("OGFormulaPrefab.open('combined','energy')");await wait(200);
for(const loc of ['zh','ja','en']){
 await ev("document.querySelector('#language').value='"+loc+"';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('combined','energy')");
 await wait(100);
 const data=await ev("(()=>({titles:[...document.querySelectorAll('[data-formula-page]')].map(e=>e.dataset.formulaPage),errors:[...document.querySelectorAll('.katex-error')].map(e=>e.getAttribute('title')),sources:document.querySelectorAll('[data-source-era]').length,live:document.querySelectorAll('.og-composed-live strong').length,header:document.querySelector('.og-popup-body h3')?.textContent}))()");
 console.log(loc,data);assert.deepEqual(data.titles,['current','combined','A','I','II','III','IV','V','VI','VII','VIII','IX','X']);assert(data.errors.length===0);assert.equal(data.live,0);
 assert(await ev("document.querySelectorAll('.og-dependency').length===0"));
 const paths=await ev("(()=>{const f=OGFormulaNavigation.list().filter(x=>x.key.startsWith('combined|'));return f.flatMap(g=>OGFormulaNavigation.resolve(g.key).get()).flatMap(b=>[...(b.sources||[]),...(b.lateSources||[]),...(b.factorSections||[]).flatMap(s=>s.items),...(b.dependencies||[]).flatMap(d=>d.factorSections.flatMap(s=>s.items)),...(b.sourceLists||[]).flatMap(d=>d.sections.flatMap(s=>s.items)),...(b.equations||[]).flatMap(d=>d.sections.flatMap(s=>s.items)),...(b.conditions||[])]).filter(s=>!s.term).map(s=>[s.era,s.group,s.target?.key||null])})()");
 for(const [era,group,target] of new Map(paths.map(x=>[x.join('|'),x])).values()){assert(await ev(target?"OGFormulaNavigation.jump("+JSON.stringify(target)+",{host:'pocket'})":"OGFormulaPrefab.showGroup("+JSON.stringify(era)+","+JSON.stringify(group)+")"),era+' '+group+' '+target)}
 for(const era of ['VI','VII','VIII','IX','X']){const gs=await ev("OGCombinedFormulas.eraGroups('"+era+"').map(g=>g.id).filter(g=>g!=='current')");for(const g of gs){assert(await ev("OGFormulaPrefab.showGroup('"+era+"',"+JSON.stringify(g)+")"),g);assert(await ev("document.querySelectorAll('.katex-error').length===0"),era+' '+g)}}
 for(const g of ['energy','mass','clock','cap','dust','cores','dark','origin','shards','heat']){assert(await ev("OGFormulaPrefab.showGroup('combined','"+g+"')"),g);assert.deepEqual(await ev("[...document.querySelectorAll('.katex-error')].map(e=>({tex:e.textContent,error:e.title}))"),[],loc+' '+g)}
}

await ev("OGFormulaPrefab.showGroup('combined','clock')");
assert(await ev("(()=>{const e=[...document.querySelectorAll('#ogFormulaPopup .og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')===t('OR_FORMULA_TERMS_26').replace(/\\s/g,''));if(!e)return false;e.click();return true})()"));
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-tree-key=\"VI|primordial:veteran\"]');return !!b&&b.querySelector('.og-named-equation').dataset.tex.includes('v2.0.0')&&!b.querySelector('.katex-error')&&!!b.querySelector('.og-tree-locate')})()"));
await ev("document.querySelector('#ogFormulaPopup [data-tree-key=\"VI|primordial:veteran\"] .og-tree-locate').click()");assert(await ev("!document.querySelector('#view-multiverse').hidden"));
const audit=await ev("(()=>{const W=OGWide;return [null,4,6,7].map(challenge=>{const f=OrbitalModel.simulate({nodes:[0,15,16,18,19,20,21,22,23,24,25,26,27,28],previous:[34],seconds:.5,energyMultiplier:77,energyFactors:[['core',7],['elementEnergy',11]],challengeRewards:[1,4,7],challenge}).points.at(-1),v=OGCombinedFormulas.evaluateEnergy(f);return Math.abs(W.log(v.rate)-W.log(f.rate))})})()");
assert(audit.every(x=>x<1e-7),JSON.stringify(audit));
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=automation]').click();document.querySelector('#simAutoGameTab').click();document.querySelector('#simAutoGenesisTab').click()");
await wait(100);
const auto=await ev("(()=>{const t=[...document.querySelectorAll('.og-game-auto-tabs button')],r=t.map(b=>b.getBoundingClientRect());return {count:t.length,widths:r.map(b=>b.width),ys:r.map(b=>b.y),visible:!document.querySelector('#simAutoGenesisPanel').hidden,keys:[...document.querySelectorAll('[data-genesis-auto-key]')].map(x=>x.dataset.genesisAutoKey)}})()");
assert.equal(auto.count,3);assert(auto.visible);assert.deepEqual(auto.keys,['genesis','repeat','freeze']);assert(Math.max(...auto.widths)-Math.min(...auto.widths)<1);assert(Math.max(...auto.ys)-Math.min(...auto.ys)<1);
await ev("if(document.querySelector('[data-genesis-auto-key=repeat]').getAttribute('aria-pressed')==='true')document.querySelector('[data-genesis-auto-key=repeat]').click();document.querySelector('[data-genesis-auto-key=repeat]').click()");
assert(await ev("document.querySelector('[data-genesis-auto-key=repeat]').getAttribute('aria-pressed')==='true'&&JSON.parse(safeStorage.getItem('og-game-auto')).genesis.repeat"));
await ev("document.querySelector('#simAutoGenesisTab').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))");
assert(await ev("!document.querySelector('#simAutoBasicPanel').hidden"));
await ev("document.querySelector('[data-view-target=freeze]').click()");
const freezePreview=await ev("(()=>{const S=OGSimulationSession,old=S.mode(),frame={...(S.frame()||{}),genesis:{rung:57,requirementConfig:OGGenesisBonuses.fullRequirement},freeze:{config:OGGenesisBonuses.fullFreeze}};S.register('freeze-preview-test',{getState:()=>({started:true,cursor:1}),getFrame:()=>frame,play(){},pause(){},reset(){},seek(){}});S.select('freeze-preview-test');S.publish();const v={heat:document.querySelector('.late-heat-number').textContent,req:document.querySelector('.late-freeze-requirement b').textContent,perRung:document.querySelector('#lateVII .late-freeze-main .late-inline-stats .late-status:last-child strong').textContent,expected:OGGenesisBonuses.formatRequirement(OGGenesisBonuses.requirementLog(57,OGGenesisBonuses.fullRequirement))+' → '+OGGenesisBonuses.formatRequirement(OGGenesisBonuses.requirementLog(0,OGGenesisBonuses.fullRequirement))};S.select(old);S.publish();return v})()");
assert.equal(freezePreview.req,freezePreview.expected);assert.equal(freezePreview.heat,'+47');assert.equal(freezePreview.perRung,'15.97');
// Simulation formatting must not round a symbolic equation or formula constant.
const exactHeat=await ev("(()=>{const a=OGGenesisBonuses.heatMultiplier(OGGenesisBonuses.fullFreeze);return [a,OGWide.formatSimulationValue(a,lang)]})()");assert(Math.abs(exactHeat[0]-15.972)<1e-10);assert.equal(exactHeat[1],'15.97');
const formulaSources=require('node:fs').readdirSync(require('node:path').join(__dirname,'../scripts/formulas')).filter(f=>f.endsWith('.js'));for(const file of formulaSources){assert(!/formatSimulationValue|OGWide\.formatLog/.test(require('node:fs').readFileSync(require('node:path').join(__dirname,'../scripts/formulas',file),'utf8')),file)}

assert.equal(await ev("document.querySelectorAll('[data-superheavy]').length"),6);
assert.equal(await ev("document.querySelectorAll('.late-crown-stage').length"),3);
assert.equal(await ev("document.querySelectorAll('.late-crown-reward').length"),2);
assert.equal(await ev("document.querySelectorAll('#lateVII .og-analysis-heading h2').length"),1);
assert.deepEqual(await ev("[...document.querySelectorAll('#view-freeze .view-heading .view-index')].map(e=>e.textContent)"),['VII / ORBITAL GENESIS','VIII / ORBITAL GENESIS','IX / ORBITAL GENESIS']);
assert.equal(await ev("document.querySelectorAll('#lateVII .late-freeze-requirement').length"),1);
assert.equal(await ev("document.querySelectorAll('#lateVII .late-freeze-main .late-rule-line').length"),5);
assert.equal(await ev("document.querySelectorAll('#lateVII .late-freeze-status-text').length"),1);
assert.equal(await ev("document.querySelectorAll('#lateVII .late-freeze-hourly-text').length"),1);
assert.equal(await ev("document.querySelectorAll('#lateVII .late-freeze-panel .late-tab-pane:last-child .late-action').length"),0);
assert.equal(await ev("document.querySelector('#lateVII .late-freeze-main .late-inline-stats .late-status:last-child strong').textContent"),'1');
assert(await ev("document.querySelector('.late-freeze-requirement b').textContent.includes(' → ')"));

assert.deepEqual(await ev("[...document.querySelectorAll('.late-crown-stage h3')].map(e=>e.textContent)"),await ev("[0,1,2].map(i=>t('LATE_CROWN_STAGE_'+i))"));
assert(await ev("!document.querySelector('.late-crown-stage[data-crown-stage=\\\"3\\\"] .late-crown-reward')"));
await ev("document.querySelector('[data-crown-stage=\\\"3\\\"]').click()");
await ev("OGFormulaPrefab.open('V','relic:mechanics')");
assert(await ev("(()=>{const b=[...document.querySelectorAll('#ogFormulaPopup .og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')===t('CF_RELIC_MAX_LEVEL').replace(/\\s/g,''));if(!b)return false;b.click();return true})()"));
assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup [data-tree-key=\"combined|collection:relic-max-level\"] .og-equation-row').length"),6);
assert(await ev("document.querySelectorAll('.katex-error').length===0"));

await ev("OGFormulaPrefab.open('combined','energy')");
await ev("OGFormulaPrefab.showGroup('combined','energy');const s=document.querySelector('.og-formula-search');s.value='III Li';s.dispatchEvent(new Event('input',{bubbles:true}))");
assert(await ev("document.querySelector('.og-formula-search-results [data-formula-search-key=\"III|element:Li\"]')!==null"));
await ev("document.querySelector('.og-formula-search-results [data-formula-search-key=\"III|element:Li\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula=\"III|element:Li\"] .og-tree-locate')"));
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(300);
await ev("OGFormulaPrefab.open('combined','energy')");await wait(100);assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
assert.deepEqual(errors,[]);console.log('combined I-IX formula paths, three locales, search and mobile passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
