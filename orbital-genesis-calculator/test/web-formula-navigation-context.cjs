const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);


const click=async selector=>{
 const r=await ev("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)throw Error('missing '+ "+JSON.stringify(selector)+");e.scrollIntoView({block:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...r});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...r});await wait(80);
};
const rootGroups=[
 ['combined',['energy','dust','cores','dark','origin','shards','heat','vacuum-energy','clock']],
 ['I',['term:pulse','term:conj','term:well','catalog:I:orbits','catalog:I:upgrades','orbit-mechanism']],
 ['II',['catalog:II:stars','catalog:II:constellations','collapse-mechanism']],
 ['III',['catalog:III:elements','catalog:III:anomalies','catalog:III:milestones','cap']],
 ['IV',['catalog:IV:upgrades','catalog:IV:research1','catalog:IV:research2','catalog:IV:stages','catalog:IV:trials','void-mechanism']],
 ['V',['catalog:V:tree','catalog:V:relics','relic-mechanism','genesis-mechanism']],
 ['VI',['catalog:VI:distortions','catalog:VI:constants','catalog:VI:combinations','catalog:VI:tree','catalog:VI:nature','catalog:VI:catalog','catalog:VI:probe','observation-mechanism','multiverse-mechanism']],
 ['VII',['catalog:VII:laws','freeze-mechanism']],
 ['VIII',['catalog:VIII:heavy']],
 ['IX',['catalog:IX:crown']],
 ['X',['catalog:X:vacuum','catalog:X:research','catalog:X:mechanism']]
];
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.open('combined','energy')");
const readRoot=async selector=>ev("(()=>{const r=document.querySelector("+JSON.stringify(selector)+");return {tex:[...r.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex),links:[...r.querySelectorAll('[data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey),description:[...r.querySelectorAll('.og-popup-description')].map(x=>x.textContent)}})()");
for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-formula-page]')].map(e=>e.dataset.formulaPage)"),['current','combined','A','I','II','III','IV','V','VI','VII','VIII','IX','X']);
 assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-formula-page=VII]').textContent"), 'VII');
 assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-formula-page=I]').getAttribute('aria-label')"),await ev("t('NAV_ORBIT_I')"));
 for(const [era,roots] of rootGroups){
  await ev("document.querySelector('#ogFormulaPopup [data-formula-page="+era+"]').click()");
  assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-pocket-root]')].map(x=>x.dataset.pocketRoot)"),roots);
  assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup .og-formula-index,#ogFormulaPopup [data-formula-menu]').length"),0);
  for(const id of roots){
   await ev("document.querySelector("+JSON.stringify('#ogFormulaPopup [data-pocket-root="'+id+'"]')+").click()");
   await ev("document.querySelector("+JSON.stringify('#ogFullFormula [data-main-root="'+id+'"]')+").click()");
   assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'combined|'+id);
   assert.deepEqual(await readRoot('#ogFormulaPopup [data-pocket-formula]'),await readRoot('#ogFullFormula [data-root-formula]'),locale+':'+id);
   if(id==='void-mechanism'){
    for(const root of ['#ogFullFormula [data-root-formula]','#ogFormulaPopup [data-pocket-formula]']){
     const structure=await ev("(()=>{const r=document.querySelector("+JSON.stringify(root)+"),headings=[...r.querySelectorAll(':scope > .og-main-formula-subheading')];const group=headings[1],eq=group?.nextElementSibling;return {headings:headings.map(e=>e.textContent),refs:[...eq.querySelectorAll('.katex-html .og-formula-link')].map(e=>e.textContent.replace(/\\s/g,'')),last:r.lastElementChild?.querySelector('.og-named-equation')?.dataset.tex}})()");
     assert.deepEqual(structure.headings,await ev("['BH_F_G1','MAIN_BLACKHOLE_MECHANISM','BH_F_SPIN','BH_UI_RADIATION','SIM_AUTO_BH_SINGULARITY','SIM_AUTO_BH_FEED','SIM_AUTO_BH_BURST'].map(k=>t(k))"));
     assert.deepEqual(structure.refs,await ev("['SN_TIME_FLOW','BH_F_ACTIVE','BH_F_SLEEP','BH_F_POWER'].map(k=>t(k).replace(/\\s/g,''))"));
     for(const [kind,label,groups] of [['active','BH_F_ACTIVE',['item:photon','research:1:9','relic:32','object:3:4']],['dormant','BH_F_SLEEP',['item:tidal']]]){
      const toggle="(()=>{const r=document.querySelector("+JSON.stringify(root)+"),e=[...r.querySelectorAll('.og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')===t("+JSON.stringify(label)+").replace(/\\s/g,''));if(!e)return false;e.click();return true})()";
      assert(await ev(toggle),locale+' '+root+' '+kind+' expandable');
      const branch=root+' [data-tree-key="combined|phase:'+kind+'"]';
      const rows=await ev("(()=>{const b=document.querySelector("+JSON.stringify(branch)+");if(!b)return null;return [...b.querySelectorAll('.og-equation-row')].map(e=>({group:e.querySelector('[data-source-group]')?.dataset.sourceGroup,value:e.querySelector('.og-equation-value')?.dataset.previewTex}))})()");
      assert.deepEqual(rows?.map(r=>r.group),groups,locale+' '+root+' '+kind);
      assert(rows.every(r=>r.value));
      if(kind==='active')assert.equal(rows[3].value,'+3\\,\\mathrm{s}');
      else assert(rows[0].value.startsWith('0.85^'));
      assert(await ev("!document.querySelector("+JSON.stringify(branch)+").querySelector('.og-tree-locate,.katex-error')"));
      assert(await ev(toggle));
     }
    }
   }
   if(['observation-mechanism','relic-mechanism'].includes(id)){
    const specs=id==='observation-mechanism'?[['observation','LATE_RELIC_EFFECT_observation',16],['rare-observation','LATE_RELIC_EFFECT_rareObservation',7]]:[['relic-max-level','CF_RELIC_MAX_LEVEL',6],['relic-speed','MAIN_RELIC_SPEED',6],['relic-options','MAIN_RELIC_OPTIONS',2],['relic-luck','LATE_RELIC_EFFECT_luck',4]];
    for(const [kind,label,count] of specs){
     const root='#ogFullFormula [data-root-formula]';
     const toggle="(()=>{const r=document.querySelector("+JSON.stringify(root)+"),e=[...r.querySelectorAll('.og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')===t("+JSON.stringify(label)+").replace(/\\s/g,''));if(!e)return false;e.click();return true})()";
     assert(await ev(toggle),locale+' '+kind+' expandable');
     const branch=root+' [data-tree-key="combined|collection:'+kind+'"]';
     const rows=await ev("(()=>{const b=document.querySelector("+JSON.stringify(branch)+");if(!b)return null;return [...b.querySelectorAll('.og-equation-row')].map(e=>({group:e.querySelector('[data-source-group]')?.dataset.sourceGroup,value:e.querySelector('.og-equation-value')?.dataset.previewTex||e.querySelector('.og-equation-value')?.textContent}))})()");
     assert.equal(rows?.length,count,locale+' '+kind);assert(rows.every(x=>x.group&&x.value),JSON.stringify(rows));
     assert(await ev(toggle));
    }
   }
   if(id==='multiverse-mechanism'){
    const r=await ev("(()=>{const r=document.querySelector('#ogFullFormula [data-root-formula]');return [...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex)})()");
    const labels=await ev("['MAIN_ORIGIN_DISTORTION_BONUS','MAIN_SHARD_DISTORTION_BONUS','MAIN_DISTORTION_REWARD_MULT'].map(k=>t(k))");
    assert(r.some(x=>x.startsWith('\\text{'+labels[0]+'}=1+0.3')));
    assert(r.some(x=>x.startsWith('\\text{'+labels[1]+'}=1+0.1')));
    assert(r.filter(x=>x.includes(labels[0])||x.includes(labels[1])).every(x=>!x.includes('_{\\text{'+labels[0]+'}')&&!x.includes('_{\\text{'+labels[1]+'}')));
    if(locale==='zh')assert.deepEqual(labels,['起源扭曲加成','次元碎片扭曲加成','扭曲奖励']);
   }
   if(id==='vacuum-energy'){
    await ev("document.querySelector('#ogFullFormula [data-root-formula] [data-formula-target-key=\"X|mechanic:type-mult\"]').click()");
    assert(await ev("(()=>{const b=document.querySelector('#ogFullFormula [data-tree-key=\"X|mechanic:type-mult\"]');return !!b.querySelector('[data-formula-target-key=\"X|research:collision\"]')&&!b.querySelector('[data-formula-target-key=\"X|mechanic:collision-mult\"]')&&!b.querySelector('.katex-error')})()"));
    await ev("document.querySelector('#ogFullFormula [data-root-formula] [data-formula-target-key=\"X|mechanic:type-mult\"]').click()");

    await ev("document.querySelector('#ogFullFormula [data-root-formula] [data-formula-target-key=\"X|mechanic:depth\"]').click()");
    assert(await ev("(()=>{const b=document.querySelector('#ogFullFormula [data-tree-key=\"X|mechanic:depth\"]');const ls=[...b.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return ls.length===8&&['I','II','III','IV','V','VI','VII','VIII'].every((x,i)=>ls[i].includes('\\\\mathrm{'+x+'}')&&ls[i].endsWith('='+String(i+1)))&&!b.querySelector('.og-tree-locate')&&!b.querySelector('.katex-error')})()"));
    await ev("document.querySelector('#ogFullFormula [data-root-formula] [data-formula-target-key=\"X|mechanic:depth\"]').click()");

    assert(await ev("(()=>{const r=document.querySelector('#ogFullFormula [data-root-formula]'),eq=r.querySelector('.og-main-single-line .og-named-equation');return !!eq&&eq.dataset.tex.includes('min(25,')&&eq.dataset.tex.includes('50')&&!r.querySelector('[data-formula-target-key=\"X|mechanic:rung-mult\"]')&&r.querySelectorAll('.og-main-single-line .og-named-equation').length===1&&getComputedStyle(eq).whiteSpace==='nowrap'&&getComputedStyle(eq.querySelector('.katex')).whiteSpace==='nowrap'})()"));

    assert(await ev("(()=>{const r=document.querySelector('#ogFullFormula [data-root-formula]'),ls=[...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return ['FV_ENERGY','FV_CRYSTALS','FV_ASH'].every(k=>ls.some(x=>x.includes(t(k))))&&ls.some(x=>x.includes(t('FV_CRYSTALS'))&&x.includes(t('STAR_DUST'))&&x.includes('10^{330}')&&x.includes('cases')&&x.includes('2'))&&ls.some(x=>x.includes(t('FV_ASH'))&&x.includes(t('FV_NOVA_COUNT'))&&x.includes(t('LATE_GENESIS'))&&x.includes('3'))&&!!r.querySelector('[data-formula-target-key=\"X|mechanic:wall-energy\"]')})()"));
   }
  }
 }
 const audit=await ev("OGFormulaPrefab.mainFormulaAudit()");
 console.log(locale,JSON.stringify(audit));assert.deepEqual(audit.pocketMissing,[]);assert.deepEqual(audit.currentMissing,[]);assert.deepEqual(audit.errors,[]);assert.deepEqual(audit.unresolved,[]);
}
await ev("OGFormulaPrefab.open('VI','current');document.querySelector('[data-view-target=multiverse]').click();document.querySelectorAll('[data-distortion] .late-dist-button')[2].click()");
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'VI|distortion:2');
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=VI]').click()");
await click('#ogFormulaPopup [data-pocket-root="catalog:VI:distortions"]');
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'combined|catalog:VI:distortions');
await c('Page.reload');await wait(1500);
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'combined|catalog:VI:distortions');

// Real pointer clicks on the GAME shortcuts (not the formula catalogue).
const gamePages=[['orbital','I & II'],['supernova','III'],['blackhole','IV'],['genesis','V'],['multiverse','VI'],['freeze','VII & VIII & IX'],['false-vacuum','X']];
for(const width of [1440,400]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width===400});await wait(180);
 assert.deepEqual(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-quick-view]')].map(e=>[e.dataset.quickView,e.textContent])"),gamePages);
 assert(await ev("[...document.querySelectorAll('#ogFormulaPopup [data-quick-view]')].every(e=>e.title===document.querySelector('.app-nav [data-view-target='+e.dataset.quickView+']').textContent)"));
 for(const [view] of gamePages){
  if(width===400){await ev("OGFormulaPrefab.openSection('formula')");await wait(100)}
  await click('#ogFormulaPopup [data-quick-view="'+view+'"]');
  assert(await ev("!document.querySelector('[data-view="+view+"]').hidden&&document.querySelector('#ogFormulaPopup [data-quick-view="+view+"]').classList.contains('active')&&document.querySelector('#ogFormulaPopup').hidden==="+(width===400)),width+':'+view);
 }
}
console.log('PASS all seven game shortcuts with real pointer clicks on desktop and mobile');
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(200);
assert(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
assert.deepEqual(errors,[]);console.log('PASS 48 shared roots x 3 locales, current, persistence and mobile');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});