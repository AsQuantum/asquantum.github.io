const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19538','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19538/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);


const evalSet=(id,v)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(String(v))+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
await evalSet('language','zh');
assert.equal(await ev("document.querySelector('[data-view-target=freeze]').textContent"),await ev("t('NAV_FREEZE_GROUP')"));
for(const [view,era,count] of [['genesis','V',3],['multiverse','VI',2],['freeze','VII',4]]){
 await ev("document.querySelector('[data-view-target="+view+"]').click()");
 assert(await ev("!document.querySelector('#view-"+view+"').hidden"));
 assert.equal(await ev("document.querySelectorAll('#late"+era+" > .late-panel').length"),count);
 // Game reset/purchase actions require a running simulation. Independent
 // calculators have their own state; reset is disabled before any result.
 assert(await ev("[...document.querySelectorAll('#late"+era+" .late-action')].filter(b=>!b.closest('.late-optimal-freeze')).every(b=>b.disabled)"));
 if(era==='VII')assert(await ev("(()=>{const a=document.querySelector('#freezeCalcPrimary'),r=document.querySelector('#freezeCalcReset'),s=document.querySelector('#highRungAutoScroll');return !a.disabled&&a.dataset.running==='false'&&r.disabled&&s&&!s.disabled&&s.getAttribute('aria-pressed')==='true'})()"));
}
await ev("document.querySelector('[data-view-target=multiverse]').click()");
assert.equal(await ev("document.querySelector('#daPower').value"),'100');
assert.equal(await ev("document.querySelector('#lateDistPower')===null"),true);
assert(await ev("!document.querySelector('#lateDistPreset')&&!document.querySelector('.late-draft-toolbar button')&&document.querySelectorAll('.late-draft-toolbar input').length===0"));
assert.deepEqual(await ev("[...document.querySelectorAll('[data-item^=COMBO] .late-pair-name')].map(x=>x.textContent)"),await ev("Array.from({length:8},(_,i)=>debuffName(8+i))"));
assert.equal(await ev("document.querySelector('[data-da-combos] .da-matrix-name > strong').textContent"),await ev("debuffName(8)"));
assert.equal(await ev("document.querySelector('[data-da-inspector]').hidden"),true);
await ev("document.querySelector('[data-da-tab=pair]').click();document.querySelector('[data-da-combos] .da-plan').click()");
assert.equal(await ev("document.querySelector('[data-da-inspect-title]').textContent"),await ev("debuffName(8)"));
assert.deepEqual(await ev("OGDistortionDraft.snapshot().levels"),Array(8).fill(0));
assert.equal(await ev("document.querySelector('[data-da-inspector]').hidden"),false);
assert(await ev("document.querySelector('[data-da-combos] .da-inspect-row [data-da-inspector]')!==null"));
assert(await ev("document.querySelectorAll('[data-da-inspector] .da-named-equation').length>0"));
assert.equal(await ev("document.querySelectorAll('[data-da-inspector] .katex-error').length"),0);
assert.equal(await ev("document.querySelectorAll('[data-da-singles] .da-matrix-plan-row').length"),8);
assert.equal(await ev("document.querySelectorAll('[data-da-combos] .da-matrix-plan-row').length"),8);
assert.equal(await ev("document.querySelectorAll('[data-da-quads] .da-matrix-plan-row').length"),2);
assert.equal(await ev("document.querySelectorAll('.da-matrix [data-da-plan]').length"),72);
await ev("document.querySelector('[data-da-tab=custom]').click()");
await ev("(()=>{for(const i of [1,4,5,7]){const e=document.querySelectorAll('[data-da-level]')[i];e.value='4';e.dispatchEvent(new Event('change',{bubbles:true}))}})()");
assert.equal(await ev("document.querySelector('[data-da-result] strong').textContent"),'×4.5725');
assert(await ev("[...document.querySelectorAll('[data-da-level]')[0].options].slice(1).every(x=>x.disabled)"));
await ev("(()=>{const e=document.querySelector('#daPower');e.value='80';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
assert.equal(await ev("document.querySelector('[data-da-result] strong').textContent"),'×4.6741');
assert.equal(await ev("document.querySelector('#lateDistPower')===null"),true);
assert.equal(await ev("document.querySelector('[data-distortion=\"5\"] .late-dist-level').textContent"),'Lv 4');
await ev("document.querySelector('[data-da-cycle-run]').click()");
assert.equal(await ev("document.querySelectorAll('[data-da-cycle-rows] tr').length"),3);
assert.equal(await ev("document.querySelector('[data-da-cycle-output]').hidden"),false);
const expectedCycle=await ev("OGGenesisCycleSeries.compare({P:80,n:70,distortion:[0,4,0,0,4,4,0,4],achievementEffects:OGSimulationSettings.achievement()}).firstRatio.toFixed(4)");
assert.equal(await ev("document.querySelectorAll('[data-da-cycle-rows] tr')[1].cells[2].textContent"),'×'+expectedCycle);
assert.equal(await ev("document.querySelector('[data-da-cycle-rows] tr').cells[8].textContent"),'2.00');

for(const l of ['en','ja','zh']){
 await evalSet('language',l);
 assert.equal(await ev("document.querySelector('#distortionAnalyticTitle').textContent"),await ev("t('DA_TITLE')"));
 assert.equal(await ev("document.querySelector('[data-da-combos] .da-matrix-name > strong').textContent"),await ev("debuffName(8)"));
 assert.equal(await ev("document.querySelector('[data-item=COMBO0] .late-pair-name').textContent"),await ev("debuffName(8)"));
 assert.equal(await ev("document.querySelectorAll('#distortionAnalytic .katex-error').length"),0);
 assert.equal(await ev("document.querySelectorAll('[data-da-inspector] .da-formula-details .da-named-equation').length"),6);
 assert.equal(await ev("document.querySelectorAll('.da-matrix .da-named-equation').length"),0);
 assert.equal(await ev("document.querySelectorAll('[data-da-inspect-equations] .da-equation-section').length"),5);
 assert(await ev("document.querySelector('[data-da-inspector] .da-formula-details summary').textContent===t('DA_DERIVATION')"));
 assert(await ev("Array.from(document.querySelectorAll('[data-da-ref]')).every(e=>OGFormulaPrefab.mainFormulaKeys().includes(e.dataset.daRef))"));
 assert.equal(await ev("document.querySelectorAll('[data-da-inspect-equations] .katex-error').length"),0);
 assert.equal(await ev("document.querySelectorAll('[data-da-result] > div').length"),2);

 assert(await ev("[...document.querySelectorAll('[data-da-inspector] [data-da-ref]')].every(e=>!!OGFormulaNavigation.resolve(e.dataset.daRef))"));
 assert(await ev("[...document.querySelectorAll('#distortionAnalytic .katex')].every(x=>!/(DA_|MAIN_|BH_F_|STAR_ENERGY)[A-Z_]+/.test(x.textContent))"));
 assert.equal(await ev("document.querySelectorAll('[data-da-rule]').length"),0);
 assert.equal(await ev("document.querySelector('[data-da-cycle-output]').hidden"),false);
 assert.equal(await ev("document.querySelector('[data-da-cycle-rows] tr').cells[0].textContent"),await ev("t('DA_CYCLE_NORMAL')"));
}
await ev("document.querySelector('[data-da-clear]').click()");
assert.equal(await ev("document.querySelector('[data-da-cycle-output]').hidden"),true);
assert.equal(await ev("document.querySelector('[data-da-result] strong').textContent"),'×1.0000');
assert.equal(await ev("document.querySelectorAll('.late-multi-panel > .late-tabs > button').length"),5);
assert.equal(await ev("document.querySelectorAll('#late-observatory > .late-tabs > button').length"),2);
assert.equal(await ev("document.querySelectorAll('.late-volume-tabs button').length"),5);
assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object').length"),40);
assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object:disabled').length"),0);
assert.equal(await ev("document.querySelectorAll('[data-catalog-category]').length"),5);
// The first volume exposes all 40 effect labels before any object is selected.
for(const loc of ['zh','en','ja']){
 await evalSet('language',loc);
 const effects=await ev("(()=>{const grid=document.querySelector('.late-catalog-with-effects');return [...grid.querySelectorAll('.late-object')].map(b=>{const [c,i]=b.dataset.objectIndex.split(':'),e=b.querySelector('.late-object-inline-effect');return e?.textContent===t('LATE_E_OBJECT_'+c+'_'+i)&&e.getClientRects().length>0&&getComputedStyle(e).fontWeight==='400'})})()");
 assert.equal(effects.length,40);assert(effects.every(Boolean),loc+' inline catalog effects');
}
await evalSet('language','zh');

await ev("document.querySelector('[data-catalog-category=\"0\"]').click()");
assert.equal(await ev("document.querySelector('[data-catalog-category=\"0\"]').getAttribute('aria-pressed')"),'true');
assert.equal(await ev("document.querySelector('.late-object-detail h3').textContent"),'恒星残骸');
assert.equal(await ev("document.querySelector('.late-object-detail .late-object-effect').textContent"),'新星核获取量 ×1e5');
assert.equal(await ev("getComputedStyle(document.querySelector('[data-catalog-category=\"0\"]')).borderTopWidth"),'1px');
await ev("document.querySelector('[data-object-index=\"0:0\"]').click()");
assert.equal(await ev("document.querySelector('[data-catalog-category=\"0\"]').getAttribute('aria-pressed')"),'false');

assert.equal(await ev("document.querySelectorAll('.late-probe-route .late-route-node').length"),20);
assert.equal(await ev("document.querySelectorAll('.late-probe-ranks .late-detail').length"),4);
await ev("document.querySelector('.late-volume-tabs button:nth-child(2)').click()");
assert.equal(await ev("document.querySelectorAll('.late-object-inline-effect').length"),0);
assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object:disabled').length"),0);
for(const v of [3,4,5]){
 await ev("document.querySelector('.late-volume-tabs button:nth-child("+v+")').click()");
 assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object:disabled').length"),0);
}
await ev("document.querySelector('.late-volume-tabs button:nth-child(4)').click()");
assert.deepEqual(await ev("[...document.querySelectorAll('.late-catalog-category strong')].map(e=>e.textContent)"),['发光的云','聚集的群星','别处的太阳系','银河系的骨架','吞噬光的天体']);
assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object:disabled').length"),0);
assert.equal(await ev("document.querySelectorAll('.late-catalog-matrix .late-object .rarity-3').length"),5);
await ev("document.querySelector('[data-object-index=\"4:7\"]').click()");
assert.equal(await ev("document.querySelector('.late-object-title').textContent"),'黑洞阴影');
assert.equal(await ev("document.querySelector('.late-object-description').textContent"),await ev("t('LATE_CATALOG_NO_EFFECT')"));
assert.equal(await ev("document.querySelectorAll('.late-relic-item').length"),48);
assert.equal(await ev("document.querySelectorAll('.late-relic-set').length"),8);
assert.equal(await ev("document.querySelectorAll('.late-relic-panel .late-tabs').length"),0);
assert.equal(await ev("document.querySelectorAll('.late-relic-panel .late-relic-set-pick').length"),8);
await ev("document.querySelector('[data-set-select=\"3\"]').click()");
assert.equal(await ev("OGGenesisFormulas.groups()[0].get()[0].title"),'恒星遗物');
await ev("document.querySelector('#late-origin-tree-pane-1 .late-node:nth-child(8)').click()");
assert.equal(await ev("OGGenesisFormulas.groups()[0].get()[0].title"),'事件之记忆');
assert.equal(await ev("OGGenesisFormulas.groups().filter(g=>g.category==='LATE_ORIGIN_TREE').length"),38);
assert.equal(await ev("OGGenesisFormulas.groups().filter(g=>g.category==='LATE_RELICS').length"),56);
assert.equal(await ev("OGGenesisFormulas.groups().filter(g=>g.category==='LATE_COMMON_MECHANICS').length"),3);
await ev("OGFormulaPrefab.open('V','relic:general')");
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'combined|relic-mechanism');
assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup [data-formula-menu]').length"),0);
assert.deepEqual(await ev("[...document.querySelectorAll('[data-formula-page]')].filter(e=>e.dataset.formulaPage!=='current').map(e=>e.textContent)"),[await ev("t('MAIN_FORMULA_OUTPUTS')"),await ev("t('NAV_ACHIEVEMENTS')"),'I','II','III','IV','V','VI','VII','VIII','IX','X']);
assert.ok(await ev("OGGenesisFormulas.treeDetail('REPEAT',0).lines.some(x=>x.includes('1.8^{')&&x.includes(t('CF_CURRENT_LEVEL'))&&x.includes(t('LATE_REPEAT_A')))"));
assert.ok(await ev("OGGenesisFormulas.treeDetail('REPEAT',1).lines.some(x=>x.includes('2.5^{')&&x.includes(t('CF_CURRENT_LEVEL'))&&x.includes(t('LATE_REPEAT_B')))"));

assert.equal(await ev("OGFormulaPrefab.resolveReference('relic-set-3-2').page"),'V');
assert.equal(await ev("OGFormulaPrefab.resolveReference('origin-tree-accel-7').page"),'V');
assert.equal(await ev("OGFormulaPrefab.resolveReference('genesis-requirement').page"),'V');
assert.equal(await ev("OGFormulaPrefab.resolveReference('freeze-requirement').page"),'VII');
assert.ok(await ev("OGGenesisFormulas.genesisBonus().lines.every(x=>!x.includes('起源加成基数'))"));
assert.ok(await ev("OGGenesisFormulas.genesisMechanics().lines.some(x=>x.includes('0.98^{'))&&!OGGenesisFormulas.genesisMechanics().lines.some(x=>x.includes('0.464567941'))"));
assert.equal(await ev("document.querySelector('.late-genesis-info .late-inline-stats .late-status:nth-child(2) strong').textContent"),'1.00e1000');


assert.equal(await ev("document.querySelectorAll('.late-relic-set-reward').length"),24);
assert.deepEqual(await ev("[...document.querySelectorAll('[data-relic-set]')].map(s=>[...s.querySelectorAll('[data-relic]')].map(b=>+b.dataset.relic%6))"),Array.from({length:8},()=>[3,4,5,0,1,2]));
assert.ok(await ev("document.querySelector('[data-relic-set=\"0\"] [data-set-pieces=\"6\"]').textContent.includes('+300%')"));
assert.ok(await ev("document.querySelector('[data-relic-set=\"7\"] [data-set-pieces=\"4\"]').textContent.includes('×1.48')"));

assert.deepEqual(await ev("[...document.querySelectorAll('.late-relic-item')].sort((a,b)=>+a.dataset.relic-+b.dataset.relic).map(b=>b.querySelector('.late-rarity')).map(e=>Number(e.className.match(/rarity-(\\d)/)[1]))"),Array.from({length:8},()=>[0,0,0,1,1,3]).flat());
assert.ok(await ev("[...document.querySelectorAll('.late-relic-lv')].every(e=>e.textContent.trim()==='Lv 12')"));
const dist=async(i,d,n=1)=>ev("(()=>{for(let j=0;j<"+n+";j++)document.querySelector('[data-distortion=\""+i+"\"] [data-delta=\""+d+"\"]').click()})()");
const layoutHeights=await ev("(()=>{const old=OGDistortionDraft.snapshot();const heights=[];for(const levels of [[0,0,0,0,0,0,0,0],[1,0,1,0,0,0,0,0],[3,0,3,0,0,0,0,0],[4,0,4,0,0,0,4,4]]){OGDistortionDraft.update({levels});heights.push([document.querySelector('.late-distortion-layout').getBoundingClientRect().height,document.querySelector('#lateVI-late_multi-pane-0')?.getBoundingClientRect().height||document.querySelector('.late-distortion-layout').parentNode.getBoundingClientRect().height])}OGDistortionDraft.update(old);return heights})()");
assert(layoutHeights.every(h=>Math.abs(h[0]-layoutHeights[0][0])<1&&Math.abs(h[1]-layoutHeights[0][1])<1),JSON.stringify(layoutHeights));
console.log('Stable draft heights',layoutHeights);
const eligible=()=>ev("({c:[...document.querySelectorAll('[data-eligible-constant]')].map(e=>+e.dataset.eligibleConstant),p:[...document.querySelectorAll('[data-eligible-combo]')].map(e=>+e.dataset.eligibleCombo)})");
const current=()=>ev("document.querySelector('.late-current-layout').textContent");
const beforeDist=await current();
assert.deepEqual(await eligible(),{c:[],p:[]});
await dist(0,1,2);assert.deepEqual(await eligible(),{c:[],p:[]});
assert.deepEqual(await ev("[...document.querySelectorAll('.late-dist-summary-metric strong')].map(e=>e.textContent)"),['×1.65','×1.16','×2.89','×1.63','×1.18']);
assert.deepEqual(await ev("[...document.querySelectorAll('.late-dist-removal-value:not([hidden])')].map(e=>e.textContent)"),['×1.65 → ×1.00','×1.16 → ×1.00','×2.89 → ×1.00','×1.63 → ×1.00','×1.18 → ×1.00']);
assert.equal(await ev("document.querySelector('.late-dist-removal-title').textContent"),'移除「沉重引力」');
assert.equal(await ev("document.querySelector('[data-da-level=\"0\"]').value"),'2');

assert.equal(await ev("document.querySelectorAll('.late-dist-levels').length"),0);
assert.equal(await ev("document.querySelector('.late-dist-current-level').textContent"),'Lv 2');
assert.equal(await ev("[...document.querySelector('.late-dist-current-effect').children].map(e=>e.textContent).join(' ')"),await ev("dbLevelRule(0,lang,2)"));

await dist(0,1);assert.deepEqual(await eligible(),{c:[0],p:[]});
await dist(2,1,2);assert.deepEqual(await eligible(),{c:[0],p:[]});
assert.equal(await ev("document.querySelector('[data-selected-pair=\"0\"] .late-selected-pair-title').textContent"),await ev("debuffName(8)"));
assert.equal(await ev("document.querySelector('[data-selected-pair=\"0\"] .late-selected-pair-body').querySelectorAll('[data-effect-distortion]').length"),2);
await dist(2,1);assert.deepEqual(await eligible(),{c:[0,2],p:[0]});
assert.equal(await ev("document.querySelectorAll('.late-dist-row-effect').length"),0);
assert.deepEqual(await ev("[...document.querySelectorAll('[data-effect-distortion]')].map(x=>[+x.dataset.effectDistortion,x.querySelector('.late-dist-current-level').textContent,[...x.querySelector('.late-dist-current-effect').children].map(e=>e.textContent).join(' ')])"),await ev("[[0,'Lv 3',dbLevelRule(0,lang,3)],[2,'Lv 3',dbLevelRule(2,lang,3)]]"));
await ev("document.querySelectorAll('.late-dist-button')[1].click()");
assert.deepEqual(await ev("[...document.querySelectorAll('[data-effect-distortion]')].map(e=>+e.dataset.effectDistortion)"),[0,2]);

await dist(0,1,2);
assert.equal(await ev("document.querySelector('[data-distortion=\"0\"] .late-dist-level').textContent"),'Lv 4');
await dist(6,1,3);await dist(7,1,3);
assert.deepEqual(await eligible(),{c:[0,2,6,7],p:[0,1,2,3]});
assert.deepEqual(await ev("[...document.querySelectorAll('[data-effect-distortion]')].map(e=>+e.dataset.effectDistortion)"),[0,2,2,6,6,7,7,0]);
assert.deepEqual(await ev("[...document.querySelectorAll('[data-selected-pair]')].map(x=>+x.dataset.selectedPair).sort((a,b)=>a-b)"),[0,1,2,3]);
assert.deepEqual(await ev("(()=>{const old=OGDistortionDraft.snapshot();OGDistortionDraft.update({levels:[0,1,4,3,3,0,0,0]});const o={pairs:[...document.querySelectorAll('[data-selected-pair]')].map(x=>[+x.dataset.selectedPair,[...x.querySelectorAll('[data-pair-member]')].map(y=>+y.dataset.pairMember)]),effects:[...document.querySelectorAll('[data-effect-distortion]')].map(e=>+e.dataset.effectDistortion).sort((a,b)=>a-b),loose:document.querySelectorAll('.late-overlap-pair').length,standalone:[...document.querySelectorAll('.late-dist-current-list > [data-effect-distortion]')].map(e=>+e.dataset.effectDistortion)};OGDistortionDraft.update(old);return o})()"),{pairs:[[6,[4,1]],[7,[3,4]]],effects:[1,2,3,4,4],loose:0,standalone:[2]});

assert.equal(await ev("document.querySelectorAll('.late-dist-removal-title:not([hidden])').length"),4);
assert.equal(await ev("document.querySelector('.late-dist-summary-caption span').textContent"),'4种扭曲');
assert.equal(await ev("document.querySelectorAll('.late-dist-summary-usage,.late-dist-summary .late-note').length"),0);

assert.equal(await ev("document.querySelectorAll('.late-primordial-achievements .late-detail').length"),5);

assert.equal(await ev("document.querySelector('.late-slot-status strong').textContent"),'4 / 4');
await dist(1,1,3);
assert.equal(await ev("document.querySelector('[data-distortion=\"1\"] .late-dist-level').textContent"),'Lv 0');
await dist(2,-1);
assert.deepEqual(await eligible(),{c:[0,6,7],p:[2,3]});
await dist(2,-1,2);await dist(1,1,1);
assert.equal(await ev("document.querySelector('[data-distortion=\"1\"] .late-dist-level').textContent"),'Lv 1');
assert.equal(await current(),beforeDist);
assert.deepEqual(await ev("JSON.parse(localStorage.getItem('og-next-distortions'))"),[4,1,0,0,0,0,3,3]);
await ev("document.querySelector('.late-dist-clear').click()");
assert.deepEqual(await eligible(),{c:[],p:[]});
assert.equal(await ev("document.querySelector('.late-slot-status strong').textContent"),'0 / 4');
assert.equal(await ev("document.querySelectorAll('[data-effect-distortion]').length"),0);
assert.equal(await ev("document.querySelector('.late-dist-current-list').textContent"),'无扭曲');
assert.deepEqual(await ev("[...document.querySelectorAll('.late-dist-summary-metric strong')].map(e=>e.textContent)"),['×1.00','×1.00','×1.00','×1.00','×1.00']);
assert.equal(await ev("document.querySelector('.late-dist-removal-title').hidden"),true);
await ev("document.querySelector('#daPower').value='40';document.querySelector('#daPower').dispatchEvent(new Event('input'))");await dist(0,1,4);await dist(2,1,4);
assert.equal(await ev("document.querySelector('#daPower').value"),'40');
assert.deepEqual(await ev("OGDistortionDraft.snapshot().levels"),[4,0,4,0,0,0,0,0]);
assert.equal(await ev("document.querySelector('[data-eligible-combo=\"0\"] .late-pair-name').textContent"),await ev("debuffName(8)"));
assert.equal(await ev("document.querySelector('[data-da-result] strong').textContent"),await ev("'×'+OGDistortionAnalytic.calculate([4,0,4,0,0,0,0,0],40).first.toFixed(4)"));
await ev("document.querySelector('.late-dist-clear').click()");


assert.equal(await ev("document.querySelectorAll('.late-relic-levels').length"),0);
assert.deepEqual(await ev("(()=>{const x=document.querySelector('#lateRelicLevel');return [x.min,x.max,x.value]})()"),['1','20','12']);
await ev("document.querySelector('[data-relic=\"26\"]').click();const x=document.querySelector('#lateRelicLevel');x.value=20;x.dispatchEvent(new Event('input'))");
assert.equal(await ev("document.querySelector('[data-relic=\"26\"] .late-relic-number').textContent"),'×'+Number((1.05**20).toFixed(2)));
assert.ok(await ev("[...document.querySelectorAll('.late-relic-lv')].every(e=>e.textContent.trim()==='Lv 20')"));
await ev("OGFormulaPrefab.open('V','relic:26')");
assert.equal(await ev("document.querySelectorAll('.late-relic-detail').length"),0);
assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'V|relic:26');
await ev("document.querySelector('[data-pocket-root=\"catalog:V:relics\"]').click()");
assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup [data-formula-target-key^=\"V|relic:\"] ,#ogFormulaPopup [data-formula-target-key^=\"V|relic-set:\"]').length"),56);
assert.ok(await ev("OGGenesisFormulas.detail(26).related.some(r=>r.ref==='time-flow')"));
assert.ok(await ev("OGGenesisFormulas.detail(0).lines.length===1&&OGGenesisFormulas.detail(0).lines[0].includes('遗物等级')&&!OGGenesisFormulas.detail(0).lines[0].includes('times 20')"));
assert.ok(await ev("OGGenesisFormulas.detail(8).lines[0].includes('0.9^{')&&OGGenesisFormulas.detail(8).lines[0].includes('遗物等级')"));
assert.equal(await ev("Array.from({length:5},(_,c)=>Array.from({length:8},(_,i)=>hasTranslation('LATE_E_OBJECT_'+c+'_'+i))).flat().filter(Boolean).length"),40);
assert.equal(await ev("Array.from({length:12},(_,i)=>hasTranslation('LATE_E_LAW_'+i)).filter(Boolean).length"),12);
assert.equal(await ev("document.querySelectorAll('.late-recent-circles').length"),0);
assert.ok(await ev("document.querySelector('[data-item=CONST0]').textContent.includes('1.00e45')&&document.querySelector('[data-item=CONST0]').textContent.includes('0.98')"));
assert.ok(await ev("document.querySelector('[data-item=COMBO0] .late-reward-symbol').textContent==='mₚ'"));
assert(await ev("Array.from(document.querySelectorAll('.late-constant-row .late-reward-card')).every(c=>c.querySelector('.late-reward-top .late-reward-source-badges')&&c.querySelector('.late-reward-effect-label')&&c.querySelector('.late-reward-effect-value').textContent.trim())"));
assert(await ev("(()=>{const a=document.querySelector('[data-item=CONST0]'),b=document.querySelector('[data-item=COMBO0]');return getComputedStyle(a.querySelector('.late-reward-effect-label')).color===getComputedStyle(b.querySelector('.late-reward-effect-label')).color&&Math.abs(a.querySelector('.late-reward-body').getBoundingClientRect().top-b.querySelector('.late-reward-body').getBoundingClientRect().top)<1})()"));


assert.ok(await ev("!document.querySelector('#ogFormulaPopup .og-popup-value')"));
assert.equal(await ev("OGFormulaPrefab.resolveReference('relic-26').page"),'V');
await ev("OGFormulaPrefab.close()");
assert.equal(await ev("document.querySelectorAll('#late-origin-tree .late-tab-count').length"),0);
assert.equal(await ev("document.querySelectorAll('.late-polish-costs,.late-relic-empty,.late-primordial-card').length"),0);
await evalSet('primordialVeteran','2.53');
assert.equal(await ev("OGSimulationSettings.veteran().count"),74);
await evalSet('simStartPreset','full-map');
assert.equal(await ev("OGSimulationSettings.nova().timeFlow"),await ev("OGSimulationSettings.veteran().flow"));
await evalSet('simStartPreset','primordial');
assert.ok(await ev("OGSimulationSettings.nova().fromStart&&OGSimulationSettings.nova().universeMode==='primordial'&&Math.abs(OGSimulationSettings.nova().timeFlow-2.5285011617731374)<1e-12"));
await evalSet('primordialVeteran','3.00');
assert.equal(await ev("OGSimulationSettings.veteran().count"),369);
await evalSet('primordialVeteran','3.01');
assert.ok(await ev("OGSimulationSettings.nova().timeFlow===1&&document.querySelector('#primordialVeteranResult').classList.contains('invalid')"));
await evalSet('primordialVeteran','2.53');await evalSet('simStartPreset','full-map');
assert.equal(await ev("OGSimulationSettings.nova().timeFlow"),await ev("OGSimulationSettings.veteran().flow"));
assert.deepEqual(await ev("[getComputedStyle(document.querySelector('#view-multiverse')).getPropertyValue('--late').trim(),getComputedStyle(document.querySelector('#view-freeze')).getPropertyValue('--late').trim(),getComputedStyle(document.querySelector('#lateVIShards')).color,getComputedStyle(document.querySelector('#lateVIIHeat')).color]"),['#57d98c','#a7ddff','rgb(239, 207, 119)','rgb(243, 161, 125)']);
await ev("document.querySelector('.late-volume-tabs button:first-child').click();document.querySelector('[data-object-index=\"4:7\"]').click()");
assert.equal(await ev("document.querySelector('.late-object-effect').textContent"),'起源获取 ×2');
assert.equal(await ev("document.querySelector('#orbitalSection h1').textContent"),'轨道');
assert.equal(await ev("document.querySelector('#starSection h2').textContent"),'星图');
 assert(await ev("(()=>{const a=OGSimulationSettings.achievement(),s=OGSimulationSettings.common();return a.count===284&&a.multiplier===OGAchievementEffects.snapshot.multiplier&&s.achievements===0&&s.achievementMultiplier===1&&OGOrbitProduction.achievementKinds.every(k=>OGOrbitProduction.achievementFactor(s.achievementEffects,k)===1)&&!document.querySelector('#snAchievements,#snAchievementMultiplier,#og-pocket-snAchievements,#og-pocket-snAchievementMultiplier')})()"));
assert.equal(await ev("document.querySelectorAll('[data-late-era] .late-config-grid,[data-late-config]').length"),0);
assert.equal(await ev("typeof globalThis.OGLateEraDraft"),'undefined');
for(const [view,ids] of [['genesis',['lateVEnergy','lateVOrigin','lateVTotalOrigin','lateVTotalGenesis','lateVTime']],['multiverse',['lateVIEnergy','lateVIShards','lateVITotalShards','lateVITime']],['freeze',['lateVIIEnergy','lateVIIHeat','lateVIITotalHeat','lateVIITotalFreeze','lateVIITime']]]){
 assert.deepEqual(await ev("[...document.querySelectorAll('#view-"+view+" .og-resource-strip strong')].map(e=>e.id)"),ids);
}
assert.equal(await ev("document.querySelectorAll('#late-origin-tree-pane-1 .late-node').length"),12);
assert.deepEqual(await ev("[...document.querySelectorAll('.late-law-row')].map(r=>[r.firstElementChild.textContent,...[...r.querySelectorAll('button')].map(b=>Number(b.dataset.lawIndex))])"),[['A',0,1,2,3,4,5],['B',6,7,8,9,10,11]]);
assert.equal(await ev("document.querySelectorAll('.late-crown-stage').length"),3);
assert.equal(await ev("Array.from({length:10},(_,i)=>hasTranslation('LATE_E_NATURE_'+i)).every(Boolean)"),true);
await ev("document.querySelector('[data-view-target=blackhole]').click();OGFormulaPrefab.openSection('simulation')");
assert(await ev("!!document.querySelector('#ogFormulaPopup .og-unified-simulator')"));
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('[data-full-section=simulation]').click()");
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&!!document.querySelector('#ogFullSim .og-unified-simulator')&&!!document.querySelector('.og-control-simulation [data-shared-panel-view] #og-pocket-snPlay')"));
await ev("OGFormulaPrefab.openSection('automation')");
assert(await ev("!document.querySelector('#ogFormulaPopup').hidden&&!!document.querySelector('#ogFormulaPopup .og-unified-automation')&&!!document.querySelector('#ogFullSim .og-unified-simulator')"));
await ev("OGFormulaPrefab.close()");
assert.equal(await ev("document.querySelectorAll('#snFlow').length"),0);
await c('Page.reload');await wait(1000);
assert(await ev("!!document.querySelector('#view-simulation .og-unified-automation')&&!!document.querySelector('#view-simulation .og-unified-simulator')"));
 assert(await ev("(()=>{const a=OGSimulationSettings.achievement(),s=OGSimulationSettings.common();return a.count===284&&a.multiplier===OGAchievementEffects.snapshot.multiplier&&s.achievements===0&&s.achievementMultiplier===1&&OGOrbitProduction.achievementKinds.every(k=>OGOrbitProduction.achievementFactor(s.achievementEffects,k)===1)&&!document.querySelector('#snAchievements,#snAchievementMultiplier,#og-pocket-snAchievements,#og-pocket-snAchievementMultiplier')})()"));
for(const code of ['en','ja','zh']){
 await evalSet('language',code);
 const missing=await ev("[...document.querySelectorAll('[data-late-era] [data-i]')].filter(e=>!hasTranslation(e.dataset.i)).map(e=>e.dataset.i)");
 assert.deepEqual(missing,[]);
 const formulaErrors=await ev("OGGenesisFormulas.groups().flatMap(g=>g.get().flatMap(b=>b.lines.flatMap(f=>{try{katex.renderToString(f,{throwOnError:true,strict:false});return []}catch(e){return [g.id+': '+e.message]}})))");
 assert.deepEqual(formulaErrors,[]);

}
console.log('PASS era navigation, preview tabs, locale keys, resource strips, law rows, complete acceleration/nature lists, shared Simulation view and fixed achievement snapshot');
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=blackhole]').click()");
const clicks=await ev(`(()=>{
 const S=OGSimulationSession,old=S.mode(),base=S.frame(),B=OGBlackHole,commands=[];let f={...base,blackhole:{...B.defaults(),born:true,mass:100,peak:100,dm:'1000000'}};
 S.register('research-dblclick',{getState:()=>({started:true,cursor:1}),getFrame:()=>f,play(){},pause(){},reset(){},seek(){}});S.select('research-dblclick');S.publish();
 const branch=ogNovaControls.branch;
 ogNovaControls.branch=cmd=>{commands.push(cmd);const r=SupernovaModel.simulate({resume:f,seconds:0,blackholeEnabled:true,manual:cmd,gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false});f=r.points.at(-1);S.publish()};
 const n=(tier,i)=>document.querySelector('[data-bh-node="'+tier+':'+i+'"]');
 const dbl=(tier,i)=>{n(tier,i).click();n(tier,i).click();n(tier,i).dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))};
 n(1,0).click();const single=commands.length;
 dbl(1,4);const locked=commands.length;
 dbl(1,0);dbl(1,0);dbl(2,0);dbl(2,4);dbl(2,5);
 const out={single,locked,commands,owned1:f.blackhole.research1,owned2:f.blackhole.research2};
 ogNovaControls.branch=branch;S.select(old);return out
})()`);
assert.equal(clicks.single,0);assert.equal(clicks.locked,0);
assert.deepEqual(clicks.commands.map(x=>[x.tier,x.index]),[[1,0],[2,0],[2,4]]);
assert.deepEqual(clicks.owned1,[0]);assert.deepEqual(clicks.owned2,[0,4]);
console.log('PASS research I/II double-click, single-click inspect, prerequisites, duplicate and exclusive purchase guards');
await ev("OGFormulaPrefab.close();document.querySelector('[data-view-target=genesis]').click()");
const shot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(p.join(os.tmpdir(),'og-late-era-v-preview.png'),Buffer.from(shot.data,'base64'));
await ev("document.querySelector('[data-view-target=multiverse]').click();document.querySelector('.late-multi-panel > .late-tabs button').click();document.querySelector('[data-distortion=\\\"0\\\"] [data-delta=\\\"1\\\"]').click();document.querySelector('[data-distortion=\\\"0\\\"] [data-delta=\\\"1\\\"]').click();document.querySelector('[data-distortion=\\\"0\\\"] [data-delta=\\\"1\\\"]').click();document.querySelector('.late-multi-panel').scrollIntoView()");
await wait(150);
const distShot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(p.join(os.tmpdir(),'og-late-era-distortions.png'),Buffer.from(distShot.data,'base64'));
await ev("document.querySelector('.late-multi-panel > .late-tabs button:nth-child(3)').click();document.querySelector('.late-multi-panel').scrollIntoView()");
await wait(150);
const constShot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(p.join(os.tmpdir(),'og-late-era-constants.png'),Buffer.from(constShot.data,'base64'));
await ev("document.querySelector('.late-multi-panel > .late-tabs button').click();document.querySelector('.late-dist-clear').click()");
await ev("document.querySelector('[data-view-target=multiverse]').click();document.querySelector('.late-observatory-panel').scrollIntoView()");
await ev("document.querySelector('.late-volume-tabs button:first-child').click();document.querySelector('#late-observatory .late-tabs button:first-child').click()");
for(const w of [1440,1024,768,390,320]){
 await c('Emulation.setDeviceMetricsOverride',{width:w,height:844,deviceScaleFactor:1,mobile:w<751});await wait(100);
 const bounds=await ev("(()=>{const g=document.querySelector('.late-catalog-with-effects'),cs=[...g.querySelectorAll('.late-object')];return {count:cs.length,inside:cs.every(b=>{const e=b.querySelector('.late-object-inline-effect'),r=b.getBoundingClientRect(),q=e.getBoundingClientRect();return q.width>0&&q.height>0&&q.left>=r.left-1&&q.right<=r.right+1&&q.bottom<=r.bottom+1}),aligned:[0,1,2,3,4,5,6,7].every(i=>{const ys=[...g.querySelectorAll('.late-catalog-column')].map(c=>c.querySelectorAll('.late-object')[i].getBoundingClientRect().top);return Math.max(...ys)-Math.min(...ys)<1}),width:document.documentElement.scrollWidth,viewport:innerWidth}})()");
 assert(bounds.count===40&&bounds.inside&&bounds.aligned&&bounds.width<=bounds.viewport+1,JSON.stringify({w,...bounds}));
}
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
console.log('PASS Volume I inline effects in three locales and aligned responsive cells at 320–1440px');

await wait(150);
const obsShot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(p.join(os.tmpdir(),'og-late-era-observatory.png'),Buffer.from(obsShot.data,'base64'));
await ev("document.querySelector('#late-observatory .late-tabs button:nth-child(2)').click();document.querySelector('.late-observatory-panel').scrollIntoView()");
await wait(150);
const routeShot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(p.join(os.tmpdir(),'og-late-era-probe.png'),Buffer.from(routeShot.data,'base64'));

await ev("document.querySelector('[data-view-target=false-vacuum]').click()");
assert.equal(await ev("document.querySelector('#view-false-vacuum').hidden"),false);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-type small').length"),0);
assert.equal(await ev("document.querySelectorAll('#falseVacuum [data-i=FV_HEAVY_RELIC_NOTE],#falseVacuum [data-i=FV_SNAPSHOT]').length"),0);
for(const w of [1440,1024,768,390,320]){
 await c('Emulation.setDeviceMetricsOverride',{width:w,height:844,deviceScaleFactor:1,mobile:w<751});
 await wait(60);
 const bounds=await ev("(()=>{const p=document.querySelector('.fv-collision-card'),m=document.querySelector('.fv-combos'),r=p.getBoundingClientRect(),g=m.getBoundingClientRect();return {inside:g.left>=r.left&&g.right<=r.right+1&&g.bottom<=r.bottom+1,cells:[...m.querySelectorAll('.fv-combo-cell')].every(e=>{const b=e.getBoundingClientRect();return b.left>=g.left-1&&b.right<=g.right+1&&b.width>0}),width:document.documentElement.scrollWidth,viewport:innerWidth}})()");
 assert(bounds.inside&&bounds.cells&&bounds.width<=bounds.viewport+1,JSON.stringify({w,...bounds}));
}
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
console.log('PASS X collision matrix contained at 320–1440px');

assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-type').length"),6);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-layer').length"),8);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-combo-cell').length"),15);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-research-card').length"),12);
assert.equal(await ev("document.querySelectorAll('#falseVacuum [data-fv-rewrite]').length"),4);
assert.equal(await ev("document.querySelector('[data-fv-rewrite=heat] .fv-rewrite-factor').textContent"),'×0.8 / ×1.25');
await ev("document.querySelector('[data-fv-rewrite=heat]').click();OGFormulaPrefab.open('X','rewrite:heat')");
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"X|rewrite:heat\"]');return b?.querySelector('.og-named-equation')?.dataset.tex.includes(t('CF_HEAT_GAIN'))&&b.querySelector('.og-named-equation').dataset.tex.includes('0.8')&&b.querySelector('.og-named-equation').dataset.tex.includes('1.25')&&!!b.querySelector('.og-tree-locate')})()"));
await ev("OGFormulaPrefab.open('combined','heat')");
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|heat\"]'),e=[...b.querySelectorAll('.og-formula-link')].find(e=>e.textContent.replace(/\\s/g,'')===t('LATE_HEAT_PER_RUNG').replace(/\\s/g,''));if(!e)return false;e.click();return true})()"));
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|heat\"] [data-source-group=\"rewrite:heat\"]');return b?.closest('.og-equation-row').querySelector('.og-equation-value')?.textContent.includes('0.8')})()"));
assert.equal(await ev("document.querySelector('[data-fv-rewrite=time-flow] .fv-rewrite-factor').textContent"),'×0.8 / ×1.25');
await ev("document.querySelector('[data-fv-rewrite=time-flow]').click();OGFormulaPrefab.open('X','rewrite:time-flow')");
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"X|rewrite:time-flow\"]');return b?.querySelector('.og-named-equation')?.dataset.tex.includes(t('SN_TIME_FLOW'))&&b.querySelector('.og-named-equation').dataset.tex.includes('0.8')&&b.querySelector('.og-named-equation').dataset.tex.includes('1.25')&&!!b.querySelector('.og-tree-locate')})()"));
await ev("OGFormulaPrefab.open('X','vacuum:0')");
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"X|vacuum:0\"]');return [...b.querySelectorAll('.og-named-equation')].every(e=>e.dataset.tex.includes('\\\\frac{')&&e.dataset.tex.includes(t('FV_LAYER_NUMBER'))&&e.dataset.tex.includes('}{8}')&&e.dataset.tex.includes('\\\\ge\\\\mathrm{IV}'))})()"));
await ev("OGFormulaPrefab.close()");

assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-valley').length"),6);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .late-tabs button').length"),0);
assert.deepEqual(await ev("[...document.querySelectorAll('#falseVacuum .fv-research-valley')].map(e=>e.querySelectorAll('.fv-research-card').length)"),[1,2,3,3,3]);
assert.equal(await ev("document.querySelectorAll('#falseVacuum .fv-research-blank').length"),3);
assert.equal(await ev("typeof OGFalseVacuumData.effectFraction"),"undefined");
await ev("document.querySelectorAll('#falseVacuum .fv-type')[5].click()");
assert.equal(await ev("document.querySelector('#falseVacuum .fv-type-detail p').textContent"),await ev("t('FV_EFFECT_5')"));
console.log('PASS X read-only reference, six types, eight layers, fifteen combinations, twelve research slots and source-backed shop');
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
for(const view of ['genesis','multiverse','freeze','false-vacuum']){
 await ev("document.querySelector('[data-view-target="+view+"]').click()");
 await wait(100);
 const width=await ev("({w:document.documentElement.scrollWidth,v:innerWidth})");
 assert.ok(width.w<=width.v+1,JSON.stringify({view,...width}));
 const n=await ev("document.querySelectorAll('#view-"+view+" .late-tabs button').length");
 for(let i=0;i<n;i++){
  await ev("document.querySelectorAll('#view-"+view+" .late-tabs button')["+i+"].click()");
  const w=await ev("({w:document.documentElement.scrollWidth,v:innerWidth})");
  assert.ok(w.w<=w.v+1,JSON.stringify({view,tab:i,...w}));
 }

}
assert.deepEqual(errors,[]);console.log('PASS mobile width and browser error checks');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
