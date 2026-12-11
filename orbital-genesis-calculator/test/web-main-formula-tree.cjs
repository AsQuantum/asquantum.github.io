const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19563','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19563/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);



const E=async expression=>ev(expression);
const root='#ogFullFormula [data-root-formula=energy]';
const click=async selector=>{await wait(100);const r=await E("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)throw Error('missing '+ "+JSON.stringify(selector)+");e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...r});await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...r});await wait(80)};
const mathClick=async (container,name)=>{
 await wait(140);
 const info=await E("(()=>{const root=document.querySelector("+JSON.stringify(container)+");const e=[...root.querySelectorAll('.og-formula-link')].find(x=>x.textContent.replace(/\\s/g,'')==="+JSON.stringify(name.replace(/\s/g,''))+");if(!e)throw Error('missing math link: '+"+JSON.stringify(name)+");e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...info});await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...info});await wait(100);
};
await E("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");
assert.equal(await E("document.querySelectorAll('#ogFullFormula [data-formula-page=combined]').length"),0);
assert.equal(await E("document.querySelectorAll('#ogFullFormula select,#ogFullFormula [data-formula-page]').length"),0);
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch,#ogFullFormula .og-equation-sheet:not(.og-tree-direct-sources)').length"),0);
assert.deepEqual(await E("[...document.querySelectorAll('#ogFullFormula [data-main-root]')].map(e=>e.dataset.mainRoot)"),['energy','dust','cores','dark','origin','shards','heat','vacuum-energy','clock','achievement-mechanism','term:pulse','term:conj','term:well','catalog:I:orbits','catalog:I:upgrades','orbit-mechanism','catalog:II:stars','catalog:II:constellations','collapse-mechanism','catalog:III:elements','catalog:III:anomalies','catalog:III:milestones','cap','catalog:IV:upgrades','catalog:IV:research1','catalog:IV:research2','catalog:IV:stages','catalog:IV:trials','void-mechanism','catalog:V:tree','catalog:V:relics','relic-mechanism','genesis-mechanism','catalog:VI:distortions','catalog:VI:constants','catalog:VI:combinations','catalog:VI:tree','catalog:VI:nature','catalog:VI:catalog','catalog:VI:probe','observation-mechanism','multiverse-mechanism','catalog:VII:laws','freeze-mechanism','catalog:VIII:heavy','catalog:IX:crown','catalog:X:vacuum','catalog:X:decay','catalog:X:research','catalog:X:mechanism']);
assert.equal(await E("document.querySelectorAll('#ogFullFormula [data-root-formula]').length"),1);
assert(await E("(()=>{const f=document.querySelector('[data-root-formula=energy] > .og-formula'),rows=f.querySelectorAll('.og-named-equation');return rows.length===1&&rows[0].dataset.tex.includes(t('OR_ENERGY_S'))&&!rows[0].dataset.tex.includes(t('MAIN_GAME_STEP'))&&f.classList.contains('og-main-single-line')&&rows[0].dataset.tex.includes(t('OR_CORE_PULSE_AUTO_CLICK'))&&!rows[0].classList.contains('og-equation-fragmented')})()"));
console.log('root links',await E("[...document.querySelectorAll('#ogFullFormula .og-formula-link')].map(x=>x.textContent)"));
await mathClick(root+' > .og-formula',await E("orbitName(0)"));
assert(await E("document.querySelector('[data-tree-key=\"orbit-chain|0|count\"] .og-tree-locate')!==null"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"orbit-chain|0|count\"]');return [...b.querySelectorAll(':scope > .og-formula .og-formula-link')].some(e=>e.textContent.replace(/\\s/g,'')===t('MAIN_ORBIT_UPGRADE_PRICE').replace(/\\s/g,''))})()"));
const sparkSelector='[data-tree-key="orbit-chain|0|count"] > .og-formula';
assert(await E("(()=>{const rows=[...document.querySelector("+JSON.stringify(sparkSelector)+").querySelectorAll('.og-named-equation')];return rows.length===4&&rows[3].dataset.tex.includes(t('MAIN_INITIAL_ORBIT_GROWTH'))&&rows[3].dataset.tex.endsWith('='+OG_ORBITAL_DATA.growth[0])&&rows[1].dataset.tex.includes(t('OR_FORMULA_TERMS_29'))&&rows[1].dataset.tex.includes('=1')&&rows[2].dataset.tex.includes(t('MAIN_INITIAL_ORBIT_PRICE'))&&rows[2].dataset.tex.endsWith('=10')})()"));
const sparkRelated='[data-tree-key="orbit-chain|0|count"] > .og-formula:last-of-type';
assert(await E("(()=>{const b=document.querySelector("+JSON.stringify(sparkSelector)+");return ![...b.querySelectorAll('.og-formula-link')].some(e=>e.textContent.replace(/\\s/g,'')===t('MAIN_INITIAL_ORBIT_PRICE').replace(/\\s/g,''))})()"));
await mathClick(sparkRelated,await E("t('OR_SOURCE_DISPLAY_FREQUENCY')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|term:frequency\"]')!==null"));
await mathClick(sparkRelated,await E("t('MAIN_ORBIT_UPGRADE_PRICE')"));
assert(await E("document.querySelector('[data-tree-key=\"orbit-price\"]')!==null"));
await mathClick(sparkRelated,await E("t('MAIN_ORBIT_UPGRADE_PRICE')"));
assert(await E("document.querySelector('[data-tree-key=\"orbit-price\"]')===null"));
assert(await E("(()=>{const f=document.querySelector("+JSON.stringify(sparkSelector)+");const txt=f.textContent.replace(/\\s/g,'');return !txt.includes(t('MAIN_ORBIT_PER_TURN',{NAME:orbitName(1)}).replace(/\\s/g,''))&&!txt.includes(t('MAIN_ORBIT_TURNS',{NAME:orbitName(1)}).replace(/\\s/g,''))&&!txt.includes(t('OR_COST_POWER').replace(/\\s/g,''))})()"));
assert(await E("(()=>{const f=document.querySelector("+JSON.stringify(sparkSelector)+"),tex=f.querySelector('.og-named-equation').dataset.tex,slash=String.fromCharCode(92),scope='_{'+slash+'text{'+orbitName(1)+'}}';return tex.includes(slash+'sum_{k=1}^{n'+scope+'}')&&tex.includes(t('OR_SOURCE_DISPLAY_FREQUENCY'))&&tex.includes(orbitName(0)+t('OR_S_2'))&&!tex.includes(slash+'Delta')&&!tex.includes(t('MAIN_GAME_STEP'))})()"));
await mathClick(sparkRelated,await E("t('MAIN_ORBIT_UPGRADE_PRICE')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"orbit-price\"]'),tex=b?.querySelector('.og-named-equation').dataset.tex;return tex&&tex.includes(t('MAIN_ORBIT_UPGRADE_PRICE'))&&tex.includes(t('MAIN_INITIAL_ORBIT_PRICE'))&&tex.includes(t('OR_ORBIT_SHORT'))&&!tex.includes(orbitName(0))})()"));
await mathClick('[data-tree-key="orbit-price"] > .og-formula',await E("t('SN_ORBIT_COST_GROWTH')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"orbit-growth\"]');return b&&b.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_INITIAL_ORBIT_GROWTH'))&&[...b.querySelectorAll(':scope > .og-equation-sheet [data-factor-era]')].map(e=>e.dataset.factorEra).join(',')==='III,VI'&&!b.querySelector('.og-tree-locate')})()"));
await mathClick('[data-tree-key="orbit-growth"] > .og-formula',await E("t('MAIN_INITIAL_ORBIT_GROWTH')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"orbit-table|MAIN_INITIAL_ORBIT_GROWTH\"]');return [...b.querySelectorAll('.og-named-equation')].map(e=>Number(e.dataset.tex.split('=').pop())).join(',')===OG_ORBITAL_DATA.growth.join(',')})()"));
assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"orbit-price\"]');return ![...r.querySelectorAll(':scope > .og-formula .og-formula-link')].some(e=>e.textContent.replace(/\\s/g,'')===t('MAIN_ORBIT_PURCHASE_COUNT').replace(/\\s/g,''))})()"));
await E("document.querySelector('[data-tree-key=\"orbit-growth\"] [data-source-group=\"anomaly:2\"]').click()");
assert(await E("document.querySelector('[data-tree-key=\"III|anomaly:2\"] .og-tree-locate')"));
await mathClick('[data-tree-key="III|anomaly:2"]',await E("t('SN_CHALLENGE_TARGET_ENERGY')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|challenge:goal\"]');return b&&b.querySelector('.og-named-equation').dataset.tex===OGNovaFormulas.challengeGoalLine()})()"));
await mathClick('[data-tree-key="combined|challenge:goal"] > .og-formula',await E("t('MAIN_CHALLENGE_INITIAL_EXP')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|challenge:initial\"]');return b&&[...b.querySelectorAll('.og-named-equation')].map(e=>Number(e.dataset.tex.split('=10^{').pop().replace('}',''))).join(',')===SupernovaModel.goals.join(',')})()"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|challenge:goal\"]');const e=b?.querySelector('.og-named-equation');return e&&e.dataset.tex.includes(t('MAIN_CHALLENGE_MINUTES'))&&!e.dataset.tex.includes(t('MAIN_CHALLENGE_GAME_TIME'))&&!e.querySelector('[data-formula-target-key=\"combined|challenge:clock\"]')})()"));



await E("document.querySelector('[data-tree-key=\"orbit-growth\"] [data-source-group=\"element:Al\"]').click()");
assert(await E("document.querySelector('[data-tree-key=\"III|element:Al\"] .og-formula')!==null"));
await mathClick(sparkSelector,await E("t('OR_SOURCE_DISPLAY_FREQUENCY')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:frequency\"]'),tex=b?.querySelector('.og-named-equation').dataset.tex;return tex&&tex.includes(t('OR_FORMULA_TERMS_29')+'}_{'+String.fromCharCode(92)+'text{'+t('OR_ORBIT_SHORT')+'}}')&&!tex.includes(orbitName(1))})()"));
await mathClick('[data-tree-key="combined|term:frequency"] > .og-formula',await E("t('OR_FORMULA_TERMS_29')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"orbit-periods\"]'),rows=[...b.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return rows.length===8&&rows[0].includes(orbitName(0))&&rows[1].includes(orbitName(1))})()"));

for(let i=0;i<7;i++){
 const selector='[data-tree-key="orbit-chain|'+i+'|count"] > .og-formula';
 assert(await E("document.querySelector("+JSON.stringify(selector)+")!==null"));
 const upper=i+1;
 await mathClick(selector,await E("orbitName("+i+")+t('OR_S_2')"));
 await mathClick('[data-tree-key="orbit-chain|'+upper+'|rate"] > .og-formula',await E("orbitName("+upper+")"));
}
assert(await E("document.querySelector('[data-tree-key=\"orbit-chain|7|count\"] .og-formula')!==null"));
assert.deepEqual(await E("[...document.querySelectorAll('#ogFullFormula .katex-error')].map(e=>({tex:e.textContent,error:e.title}))"),[]);
await mathClick(root+' > .og-formula',await E("orbitName(0)"));
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),0);
await E("OGFormulaPrefab.inspectMainFormula('V|origin-tree:ACCEL:1')");
 assert(await E("(()=>{const b=document.querySelector('[data-search-target=\"V|origin-tree:ACCEL:1\"]');return b.querySelector('.og-named-equation').dataset.tex===OGFormulaSchema.tex(t('LATE_RELIC_EFFECT_orbitSpeed'))+String.fromCharCode(92)+'times 2'&&b.querySelector('.katex-html [data-formula-target-key=\"combined|term:revolution\"]')&&!b.querySelector('.og-tree-reference-buttons')})()"));
 await E("OGFormulaPrefab.inspectMainFormula('combined|mass')");
assert.equal(await E("document.querySelector('[data-root-formula]').dataset.searchTarget"),'combined|mass');
assert(await E("(()=>{const r=document.querySelector('[data-search-target=\"combined|mass\"]'),tex=r.querySelector('.og-named-equation').dataset.tex;return tex.startsWith('\\\\frac{d')&&tex.includes('}{dt}=0.00021')&&tex.includes(t('SN_TIME_FLOW'))&&tex.includes(t('BH_F_MBONUS'))&&!tex.includes(t('MAIN_GAME_STEP'))&&!tex.includes(t('CF_MASS_GAIN'))&&!tex.includes(t('CF_DELTA_TIME'))&&!tex.includes(t('OR_FORMULA_TERMS_26'))&&!tex.includes('cases')&&!tex.includes(t('OR_SOURCE_OTHERWISE'))&&!tex.includes(t('CF_ACTIVE_FLAG'))})()"));
await mathClick('[data-search-target=\"combined|mass\"] > .og-formula',await E("t('BH_F_MBONUS')"));
assert(await E("document.querySelector('[data-search-target=\"combined|mass\"] [data-source-group=\"element:U\"]')!==null"));
await mathClick('[data-search-target=\"combined|mass\"] > .og-formula',await E("t('SN_TIME_FLOW')"));
await click('[data-tree-key="combined|clock:flow"] [data-term-link=power]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:power\"]');return b&&!b.querySelector(':scope > .og-formula')&&!b.querySelector('.og-tree-branch')&&b.querySelector('[data-source-group=\"item:disk\"]')&&b.querySelector('[data-source-group=\"research:1:7\"]')&&b.querySelector('[data-source-group=\"item:trial:4\"]')&&b.querySelector('.og-equation-start .katex')&&b.querySelector('.og-equation-start').textContent.includes(t('BH_F_POWER'))&&!b.querySelector('.og-equation-start').textContent.includes(t('BH_TRIAL_4'))&&!b.querySelector('.og-equation-start').textContent.includes(t('OF_OUTSIDE_CHALLENGE'))&&!b.querySelector('.og-equation-start').textContent.includes(t('BH_F_ACTIVE_FLOW'))&&!b.querySelector('.og-equation-start').textContent.includes(t('BH_UI_ACCRETION_DISK'))})()"));
assert.deepEqual(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:power\"]');return [...b.querySelectorAll('[data-factor-era]')].map(e=>e.dataset.factorEra)})()"),['IV','V','VI']);
const diskPreview=await E("document.querySelector('[data-tree-key=\"combined|term:power\"] [data-source-group=\"item:disk\"]').closest('.og-equation-row').querySelector('.og-equation-value').dataset.previewTex");
await click('[data-tree-key="combined|term:power"] [data-source-group="item:disk"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"IV|item:disk\"]');return b&&[...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.split('=')[1]==="+JSON.stringify(diskPreview)+"&&e.dataset.tex.includes(t('BH_F_POWER'))&&e.dataset.tex.endsWith(t('BH_F_DISK')+'}'))})()"));
await click('[data-tree-key="combined|term:power"] [data-source-group="1"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:power\"] .og-tree-branch');return b&&b.querySelector('.og-named-equation')&&b.textContent.includes('300')})()"));

await E("OGFormulaPrefab.inspectMainFormula('combined|requirement')");
assert(await E("document.querySelector('[data-search-target=\"combined|requirement\"] .og-named-equation').dataset.tex.includes('1.11')"));
await mathClick('[data-search-target=\"combined|requirement\"] > .og-formula',await E("t('LATE_REQUIREMENT')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|requirement:factor\"]');return b.querySelectorAll('.og-equation-row').length===17&&b.querySelector('[data-source-group=\"constant:0\"]').querySelector('sub').textContent===t('LATE_REQUIREMENT')&&b.querySelector('[data-source-group=\"relic:39\"]').closest('.og-equation-row').querySelector('.og-equation-value').dataset.previewTex.includes('0.98')})()"));
await click('[data-tree-key="combined|requirement:factor"] [data-source-group="polish"]');
assert(await E("document.querySelector('[data-tree-key=\"combined|requirement:polish\"] .og-named-equation').dataset.tex.includes('0.997')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|requirement:factor\"]');return [...b.querySelectorAll('[data-source-group^=\"constant:\"]')].every(e=>e.closest('.og-equation-row').dataset.effectId==='VI|'+e.dataset.sourceGroup+'|genesis-requirement'&&e.closest('.og-equation-row').querySelector('.og-equation-value').dataset.previewTex==='0.98')})()"));
await click('[data-tree-key="combined|requirement:factor"] [data-source-group="constant:0"]');
assert(await E("(()=>{const rows=[...document.querySelector('[data-tree-key=\"VI|constant:0\"]').querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex);return rows.length===2&&rows[1].includes(t('LATE_REQUIREMENT'))&&rows[1].endsWith(String.fromCharCode(92)+'times 0.98')})()"));

assert(await E("(()=>{const tex=document.querySelector('[data-tree-key=\"VI|constant:0\"] .og-named-equation').dataset.tex;return tex.includes('10^{15}')&&tex.includes(t('MAIN_CONSTANT_EFFECT'))&&!tex.includes('1000000000000000')})()"));
await mathClick('[data-tree-key="VI|constant:0"] > .og-formula',await E("t('MAIN_CONSTANT_EFFECT')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|constant:power\"]'),tex=b.querySelector('.og-named-equation').dataset.tex;return tex.includes(t('LATE_MULTI_2'))&&tex.includes(t('LATE_LAW_5'))&&!tex.includes(t('GAME_RESONANCE_FLAG'))&&!tex.includes(t('GAME_CONSTANT_LAW_FLAG'))})()"));
await mathClick('[data-tree-key="combined|constant:power"] > .og-formula',await E("t('LATE_MULTI_2')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VI|tree:2\"]');return b.querySelector('.og-named-equation').dataset.tex.endsWith(String.fromCharCode(92)+'times 1.5')&&b.querySelector('.og-tree-locate')})()"));
await mathClick('[data-tree-key="combined|constant:power"] > .og-formula',await E("t('LATE_LAW_5')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VII|law:5\"]'),rows=[...b.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex);return rows.length===2&&rows[0].endsWith(String.fromCharCode(92)+'times 2')&&rows[1].endsWith('-2')&&b.querySelector('.og-tree-locate')})()"));
await click('[data-main-root="orbit-mechanism"]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=orbit-mechanism]'),rows=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(x=>x.dataset.tex);return rows.length===4&&rows.some(x=>x.includes(t('MAIN_ORBIT_UPGRADE_PRICE')))&&rows.some(x=>x.includes(t('OR_SOURCE_DISPLAY_FREQUENCY')))&&!rows.some(x=>x.includes(t('MAIN_WELL_PRICE')))})()"));
await mathClick('[data-root-formula=orbit-mechanism]',await E("t('SN_ORBIT_COST_GROWTH')"));
assert(await E("document.querySelector('[data-tree-key=\"orbit-growth\"]')!==null"));
await click('[data-main-root="term:conj"]');
await E("document.querySelector('[data-root-formula=\"term:conj\"] [data-formula-target-key=\"combined|term:conjCharge\"]').click()");
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:conjCharge\"]');return b&&b.querySelector('.og-equation-start').dataset.tex.includes('45'+String.fromCharCode(92)+','+String.fromCharCode(92)+'mathrm{s}')&&b.querySelector('.og-equation-row')})()"));
await click('[data-root-formula="term:conj"] [data-formula-target-key="combined|term:conjEnergy"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:conjEnergy\"]');return b&&b.querySelector('[data-formula-target-key=\"II|star1\"]')&&b.querySelector('[data-source-group=\"element:He\"]')&&b.querySelector('[data-formula-target-key=\"combined|achievement:alignment\"]')&&b.querySelector('.og-named-equation').dataset.tex.includes('(3+')&&!b.textContent.includes(t('OR_CONJ_ACTIVE_BADGE'))&&!b.textContent.includes(t('OR_SOURCE_OTHERWISE'))})()"));
await click('[data-tree-key="combined|term:conjEnergy"] [data-source-group="element:He"]');
assert(await E("!!document.querySelector('[data-tree-key=\"III|element:He\"] [data-provenance-era=III]')"));
await click('[data-main-root="term:well"]');
assert(await E("[...document.querySelectorAll('[data-root-formula=\"term:well\"] .og-named-equation')].some(x=>x.dataset.tex.includes(t('MAIN_WELL_PRICE')))"));
await mathClick('[data-root-formula="term:well"]',await E("t('SN_A0')"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=\"term:well\"] [data-tree-key=\"III|anomaly:0\"]');return r&&r.querySelector('[data-provenance-era=III]')&&r.querySelector('.og-tree-locate')})()"));
await click('[data-main-root=void-mechanism]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=void-mechanism]'),lines=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return !!r.querySelector('[data-formula-target-key=\"combined|double:max\"]')&&lines.some(x=>x.includes('0.3')&&x.includes('2\\\\,\\\\mathrm{s}'))&&lines.some(x=>x.includes('0.999'))&&lines.some(x=>x.includes('sum_')&&x.includes(t('MAIN_CORES')))&&lines.some(x=>x.includes('frac{d')&&x.includes(t('BH_UI_MASS')))&&lines.some(x=>x.includes(t('BH_F_ACTIVE')))&&lines.some(x=>x.includes(t('BH_F_SLEEP')))&&!lines.some(x=>x.includes(t('BH_F_TOTAL')))})()"));



assert(await E("(()=>{const r=document.querySelector('[data-root-formula=void-mechanism]');return !r.querySelector(':scope > .og-equation-sheet')&&[...r.querySelectorAll(':scope > .og-formula .og-formula-link')].some(x=>x.textContent.replace(/\\s/g,'')===t('BH_F_POWER').replace(/\\s/g,''))})()"));
await mathClick('[data-root-formula=void-mechanism]',await E("t('BH_F_POWER')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:power\"]');return b&&b.querySelector('.og-equation-start').textContent.includes(t('BH_F_POWER'))&&b.querySelector('[data-source-group=\"item:disk\"]')})()"));
await click('[data-main-root=genesis-mechanism]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=genesis-mechanism]'),lines=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return lines.some(x=>x.includes(t('LATE_AUTO_GENESIS'))&&x.includes(t('LATE_REQUIREMENT'))&&!x.includes('10^{90}')&&!x.includes('0.9'))&&lines.some(x=>x.includes('1.11')&&x.includes('1000'))&&lines.some(x=>x.includes('1000')&&x.includes(t('LATE_TOTAL_ORIGIN')))})()"));
assert(await E("(()=>{const b=document.querySelector('[data-root-formula=genesis-mechanism]'),row=[...b.querySelectorAll(':scope > .og-formula .og-named-equation')].find(e=>e.dataset.tex.includes(t('MAIN_PREVIOUS_FINAL_MASS')));return row&&row.dataset.tex.includes(t('LATE_FORMULA_MASS_INHERIT'))&&!row.dataset.tex.includes(t('DEBUFF_NAME_3'))&&row.querySelector('[data-formula-target-key=\"combined|mass:retention\"]')})()"));
await click('[data-root-formula=genesis-mechanism] [data-formula-target-key="combined|mass:retention"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|mass:retention\"]');return b.querySelectorAll('.og-equation-row').length===5&&['origin-tree:INHERIT:3','origin-tree:ACCEL:7','combo:0','combo:2','distortion:3'].every(k=>b.querySelector('[data-source-group=\"'+k+'\"]'))&&b.querySelector('.og-equation-start').textContent.includes(t('DEBUFF_NAME_3'))})()"));
await click('[data-tree-key="combined|mass:retention"] [data-source-group="distortion:3"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VI|distortion:3\"]');return [...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes(t('LATE_FORMULA_MASS_INHERIT')))})()"));
await click('[data-tree-key="combined|mass:retention"] .og-tree-branch-title');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=genesis-mechanism]');const keys=[...r.querySelectorAll('[data-formula-target-key]')].map(e=>e.dataset.formulaTargetKey);return [...r.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes(t('OR_FORMULA_TERMS_17'))&&e.dataset.tex.includes(t('LATE_INHERIT_6'))&&e.dataset.tex.includes(t('LATE_RELIC_38')))&&['II|star31','II|star33','II|star34','V|origin-tree:INHERIT:6','V|relic:38'].every(k=>keys.includes(k))})()"));
await mathClick('[data-root-formula=genesis-mechanism]',await E("t('LATE_INHERIT_6')"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=genesis-mechanism] [data-tree-key=\"V|origin-tree:INHERIT:6\"]');return r&&[...r.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes('10^{15}'))})()"));
await mathClick('[data-root-formula=genesis-mechanism]',await E("t('LATE_REQUIREMENT')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|requirement\"] .og-named-equation').dataset.tex.includes('1.11')"));
await click('[data-main-root=collapse-mechanism]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=collapse-mechanism]'),lines=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return lines.some(x=>x.includes(t('MAIN_AUTO_COLLAPSE'))&&x.includes('300')&&!x.includes('>0'))})()"));
await click('[data-main-root=freeze-mechanism]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=freeze-mechanism]'),lines=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return lines.some(x=>x.includes(t('FREEZE_BASE_HOURLY'))&&x.includes('3600')&&x.includes(t('MAIN_FREEZE_REQUIRED')))&&lines.some(x=>x.includes(t('FREEZE_BASE_HOURLY'))&&x.includes(String.fromCharCode(92)+'ge50')&&x.includes(String.fromCharCode(92)+'ge15'))})()"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=freeze-mechanism]');return !r.querySelector('.og-popup-description')&&r.querySelector('.og-main-formula-subheading').textContent===t('MAIN_AUTO_FREEZE_CANDIDATE')})()"));
await mathClick('[data-root-formula=freeze-mechanism]',await E("t('MAIN_FREEZE_REQUIRED')"));
assert(await E("(()=>{const b=[...document.querySelectorAll('[data-tree-key]')].find(e=>e.dataset.treeKey==='combined|heat:required');return !!b&&b.textContent.includes(t('MAIN_FREEZE_REQUIRED'))})()"));
await mathClick('[data-root-formula=freeze-mechanism]',await E("t('LATE_LAW_6')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VII|law:6\"]');return b&&b.querySelector('.og-named-equation').dataset.tex.endsWith('=0.1')&&b.querySelector('.og-tree-locate')})()"));

await click('[data-main-root=multiverse-mechanism]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=multiverse-mechanism]'),lines=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return lines.some(x=>x.includes('1+0.3')&&x.includes(t('MAIN_ORIGIN_DISTORTION_BONUS')))&&lines.some(x=>x.includes('1+0.1')&&x.includes(t('MAIN_SHARD_DISTORTION_BONUS')))})()"));


assert(await E("(()=>{const r=document.querySelector('[data-root-formula=multiverse-mechanism]'),tex=[...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex).join(' ');return !tex.includes(t('MAIN_DISTORTION_ACTIVE_COUNT'))&&!tex.includes(t('MAIN_DISTORTION_PAIR_LEVEL'))&&!tex.includes('\\\\Rightarrow')&&tex.includes(t('CF_DIST_LEVEL_SUM'))})()"));
await click('[data-main-root="cap"]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=cap]');return [...r.querySelectorAll(':scope > .og-formula .og-named-equation')].some(e=>e.dataset.tex.includes(t('MAIN_NOVA_RECORD_EXP'))&&e.dataset.tex.includes(t('OR_FORMULA_TERMS_18'))&&e.dataset.tex.includes(t('SN_MANUAL_NOVA')))})()"));

assert.equal(await E("document.querySelector('[data-main-root=cap]').textContent"),await E("t('MAIN_NOVA_MECHANISM')"));
assert.equal(await E("document.querySelectorAll('[data-root-formula=cap] [data-formula-target-key=\"V|origin-tree:INHERIT:8\"]').length"),1);
await E("document.querySelector('[data-root-formula=cap] [data-formula-target-key=\"V|origin-tree:INHERIT:8\"]').click()");
assert(await E("document.querySelector('[data-tree-key=\"V|origin-tree:INHERIT:8\"] .og-named-equation').dataset.tex.endsWith('=100')"));
await E("document.querySelector('[data-root-formula=cap] [data-formula-target-key=\"V|origin-tree:INHERIT:8\"]').click()");

assert.equal(await E("document.querySelectorAll('[data-root-formula=cap] > .og-formula .og-named-equation').length"),13);
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=cap]');return [...r.querySelectorAll(':scope > .og-formula .og-named-equation')].some(e=>e.dataset.tex===OGNovaFormulas.challengeGoalLine())})()"));

await mathClick('[data-root-formula=cap] > .og-formula',await E("t('MAIN_CAP_VALUE')"));
 assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"combined|cap:value\"]'),eq=r.querySelector(':scope > .og-formula'),tex=eq.querySelector('.og-named-equation').dataset.tex;return eq.querySelectorAll('.og-named-equation').length===1&&tex.includes(t('MAIN_CAP_VALUE'))&&tex.includes(t('SN_RAW_CAP_TERM'))&&!eq.querySelector('.katex-error')})()"));
 await mathClick('[data-tree-key="combined|cap:value"] > .og-formula',await E("t('SN_RAW_CAP_TERM')"));
 await mathClick('[data-tree-key="combined|cap:raw"] > .og-formula',await E("t('MAIN_CAP_GROWTH')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|cap:rate\"] .og-formula').textContent.includes('1.02')"));
 await click('[data-tree-key="combined|cap:rate"] [data-formula-target-key="combined|cap:flow"]');
assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"combined|cap:flow\"]');return r&&r.querySelectorAll('.og-named-equation').length===1&&r.querySelector('.og-named-equation').dataset.tex.includes('\\\\frac')&&r.querySelector('[data-formula-target-key=\"combined|clock:flow\"]')&&r.querySelector('[data-formula-target-key=\"combined|phase:flow\"]')&&!r.querySelector('.og-equation-sheet')})()"));
 assert(await E("(()=>{const r=document.querySelector('[data-root-formula=cap]');return [...r.querySelectorAll(':scope > .og-formula .og-named-equation')].some(e=>e.dataset.tex.includes(t('MAIN_CAP_RESERVE'))&&e.dataset.tex.includes(t('SN_RAW_CAP_TERM'))&&e.dataset.tex.includes(t('MAIN_CAP_VALUE')))})()"));


 assert(await E("document.querySelector('[data-tree-key=\"combined|cap:raw\"] .og-formula').textContent.includes('16')"));
await mathClick('[data-tree-key="combined|cap:raw"] > .og-formula',await E("t('MAIN_GAME_STEP')"));
assert(await E("document.querySelector('[data-tree-key=\"game-step\"] .og-formula').textContent.includes('0.05')"));
await click('[data-main-root=cores]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=cores]');return r.querySelectorAll(':scope > .og-formula .og-named-equation').length===1&&!r.querySelector('[data-formula-target-key=\"combined|nova-record\"]')})()"));
await mathClick('[data-root-formula=cores] > .og-formula',await E("t('MAIN_CAP_VALUE')"));
assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'cores');
assert(await E("document.querySelector('[data-root-formula=cores] [data-tree-key=\"combined|cap:value\"]')!==null"));
 await mathClick('[data-tree-key="combined|cap:value"] > .og-formula',await E("t('SN_RAW_CAP_TERM')"));
 await mathClick('[data-tree-key="combined|cap:raw"] > .og-formula',await E("t('MAIN_CAP_GROWTH')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|cap:rate\"] .og-formula').textContent.includes('1.02')"));

await click('[data-main-root=dark]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=dark]');const line=r.querySelector('.og-named-equation').dataset.tex;return line.includes(t('MAIN_DARK_MULT'))&&!line.includes(t('CF_GOLD_LEVEL'))&&!line.includes(t('BH_R1_6'))})()"));
await mathClick('[data-root-formula=dark] > .og-formula',await E("t('MAIN_DARK_MULT')"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=dark]');const au=r.querySelector('[data-source-group=\"element:Au\"]'),res=r.querySelector('[data-source-group=\"research:1:6\"]');if(!au||!res)return false;const v=au.closest('.og-equation-row').querySelector('.og-equation-value');return v.scrollWidth<=v.clientWidth&&v.querySelector('.katex')})()"));
await click('[data-root-formula=dark] [data-source-group="element:Au"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"III|element:Au\"]');return b&&b.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_DARK_MULT'))})()"));
await click('[data-main-root=dust]');
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=dust]');return [...r.querySelectorAll(':scope > .og-formula .og-named-equation')].length===2&&[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].some(e=>e.dataset.tex.includes(t('CF_REWARD_ENERGY_LOG'))&&e.dataset.tex.includes(t('MAIN_BEFORE_RESET'))&&e.dataset.tex.includes(t('OR_COLLAPSE_ACTION')))})()"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=dust]'),eq=r.querySelector(':scope > .og-formula'),tex=eq.querySelector('.og-named-equation').dataset.tex;return tex.includes(t('MAIN_RESOURCE_PASSIVE'))&&tex.includes(t('OR_COLLAPSE_ACTION'))&&tex.includes(t('LATE_RELIC_EFFECT_passiveDust'))&&eq.querySelectorAll('.katex-html .og-formula-link').length===2&&!r.querySelector(':scope > .og-tree-references')})()"));
await mathClick('[data-root-formula=dust] > .og-formula',await E("t('LATE_RELIC_EFFECT_passiveDust')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|dust:passive\"] [data-source-group=\"milestone-110\"]')!==null"));
await click('[data-root-formula=dust] [data-formula-target-key="combined|dust:gain"]');
assert(await E("(()=>{const tex=document.querySelector('[data-tree-key=\"combined|dust:gain\"] .og-named-equation').dataset.tex;return tex.includes(t('CF_REWARD_ENERGY_LOG'))&&tex.includes(t('MAIN_BEFORE_RESET'))&&tex.includes(t('OR_COLLAPSE_ACTION'))})()"));
for(const id of ['cores']){
 await click('[data-main-root='+id+']');
 assert(await E("(()=>{const tex=document.querySelector('[data-root-formula="+id+"] .og-named-equation').dataset.tex;return tex.includes(t('CF_REWARD_ENERGY_LOG'))&&tex.includes(t('MAIN_BEFORE_RESET'))&&tex.includes(t("+JSON.stringify(id==='cores'?'SN_MANUAL_NOVA':'OR_COLLAPSE_ACTION')+"))&&!tex.includes(t('CF_PEAK_ENERGY'))})()"));
 assert(await E("(()=>{const r=document.querySelector('[data-root-formula="+id+"]');return [...r.querySelectorAll(':scope > .og-formula .og-named-equation')].every(e=>!e.dataset.tex.includes('=0\\\\quad'))})()"));

}
await click('[data-main-root=dark]');
await E("document.querySelector('[data-root-formula=dark] .og-tree-branch-title')?.click()");
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=dark]'),tex=r.querySelector('.og-named-equation').dataset.tex;return tex.includes(t('MAIN_MAX_ENERGY'))&&tex.includes(t('BH_UI_SINGULARITY'))&&tex.includes('Double.MaxValue')&&tex.includes('^3')&&tex.includes(t('MAIN_BEFORE_RESET'))&&!tex.includes(t('CF_PEAK_ENERGY'))&&!r.textContent.includes(t('CF_HORIZON_RATIO'))&&!tex.includes('cases')})()"));
await click('[data-main-root=shards]');
 assert(await E("(()=>{const r=document.querySelector('[data-root-formula=shards]'),lines=[...r.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return lines.length===4&&lines[0].includes('lfloor')&&lines[0].includes(t('MAIN_SHARD_CUMULATIVE'))&&lines[1].includes(t('OR_FORMULA_TERMS_23'))&&lines[1].includes(t('HIGH_RUNG_HOUR'))&&lines[2].includes('15')&&lines[2].includes(t('MAIN_SHARD_DISTORTION_BONUS'))&&lines[3].includes('50')&&!lines.join(' ').includes(t('CF_DIST_LEVEL_SUM'))})()"));
assert(await E("!document.querySelector('[data-root-formula=shards] > .og-tree-references')"));
await mathClick('[data-root-formula=shards] > .og-formula',await E("t('MAIN_SHARD_DISTORTION_BONUS')"));
assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"combined|dist:shards\"]');return r&&r.querySelector('.og-named-equation').dataset.tex.includes('1+0.1')&&r.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_SHARD_DISTORTION_BONUS'))})()"));
await mathClick('[data-root-formula=shards] > .og-formula',await E("t('MAIN_SHARD_DISTORTION_BONUS')"));
assert(await E("!document.querySelector('[data-root-formula=shards] .og-tree-branch')"));
await mathClick('[data-root-formula=shards] > .og-formula',await E("t('MAIN_SHARD_DISTORTION_BONUS')"));
await mathClick('[data-tree-key="combined|dist:shards"] > .og-formula',await E("t('MAIN_DISTORTION_REWARD_MULT')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|dist:reward\"] [data-source-group=\"tree:1\"]')!==null&&document.querySelector('[data-tree-key=\"combined|dist:reward\"] [data-source-group=\"law:3\"]')!==null"));
await mathClick('[data-tree-key="combined|dist:shards"] > .og-formula',await E("t('CF_DIST_LEVEL_SUM')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|dist:sum\"]')&&!document.querySelector('[data-tree-key=\"combined|dist:reward\"]')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|dist:sum\"] > .og-formula').querySelectorAll('.katex-html .og-formula-link').length===8"));
assert(await E("document.querySelector('[data-tree-key=\"combined|dist:sum\"] > .og-formula').querySelectorAll('.og-named-equation').length===1"));
for(const i of [0,1,2,3,4,5,6,7]){
 await mathClick('[data-tree-key="combined|dist:sum"] > .og-formula',await E("debuffName("+i+")"));
 assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VI|distortion:"+i+"\"]');if(!b)return false;const rows=[...b.querySelectorAll('.og-named-equation')].map(e=>e.dataset.tex);return rows.length===2&&!rows[0].includes('B_i')&&rows[0].includes(t('CF_CURRENT_LEVEL'))&&rows[1].includes('mapsto')&&!b.querySelector('.katex-error')})()"));
}

await click('[data-main-root=clock]');
await mathClick('[data-root-formula=clock] > .og-formula',await E("t('SN_TIME_FLOW')"));
assert(await E("document.querySelector('[data-root-formula=clock] [data-source-group=\"element:Ar\"]')!==null"));
assert(!await E("document.querySelector('[data-root-formula=clock]').textContent.includes('解锁时')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|clock:flow\"]');const row=g=>b.querySelector('[data-source-group=\"'+g+'\"]').closest('.og-equation-row');return row('element:Ar').querySelector('.og-equation-value .katex')&&row('genesis:bonus').querySelector('.og-equation-value .katex')&&!b.querySelector('.og-equation-operator')&&[...b.querySelectorAll('.og-equation-value')].some(e=>e.dataset.previewTex==='1.25')})()"));
const arPreview=await E("document.querySelector('[data-tree-key=\"combined|clock:flow\"] [data-source-group=\"element:Ar\"]').closest('.og-equation-row').querySelector('.og-equation-value').dataset.previewTex");
await click('[data-tree-key="combined|clock:flow"] [data-source-group="element:Ar"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"III|element:Ar\"]');return [...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.split('=')[1]==="+JSON.stringify(arPreview)+"&&e.dataset.tex.includes('_{\\\\text{'+t('CF_CURRENT_LEVEL')+'}}'))})()"));
await click('[data-tree-key="combined|clock:flow"] [data-source-group="genesis:bonus"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"V|genesis:bonus\"]');return b&&b.querySelector('.og-formula')&&b.textContent.includes('1000')&&!b.querySelector('.katex-error')})()"));
const genesisSelector='[data-tree-key="V|genesis:bonus"] > .og-formula';
 assert(await E("(()=>{const b=document.querySelector("+JSON.stringify(genesisSelector)+");const rows=[...b.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex);return rows.length===2&&rows[0].endsWith(OGGenesisFormulas.bonusRhs('all-orbits'))&&rows[1].endsWith(OGGenesisFormulas.bonusRhs('time-flow'))})()"));
await mathClick(genesisSelector,await E("t('LATE_TOTAL_ORIGIN')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|origin:cumulative\"]');return b&&b.querySelector('.og-named-equation').dataset.tex===OGGenesisFormulas.cumulativeOriginLine()})()"));
await click('[data-tree-key="combined|origin:cumulative"] [data-formula-target-key="combined|origin"]');
 assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'clock');
 assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"combined|origin\"]');return r&&r.querySelector('.og-named-equation').dataset.tex.includes('=')&&!r.querySelector('.og-named-equation').dataset.tex.includes('\\\\approx')&&![...r.querySelectorAll(':scope > .og-tree-references .og-tree-link')].some(x=>x.textContent===t('CF_SHARDS'))})()"));



await E("OGFormulaPrefab.inspectMainFormula('combined|term:energy-multiplier')");
await E("document.querySelector('[data-root-formula] .og-tree-branch-title')?.click()");
await click('[data-search-target="combined|term:energy-multiplier"] [data-formula-target-key="combined|term:orbit-multiplier"]');
await click('[data-tree-key="combined|term:orbit-multiplier"] [data-formula-target-key="combined|term:tier"]');
assert(await E("(()=>{const tex=document.querySelector('[data-tree-key=\"combined|term:tier\"] .og-named-equation').dataset.tex;return tex.includes('}_{'+String.fromCharCode(92)+'text{'+t('OR_ORBIT_SHORT')+'}}')&&tex.includes('lfloor')&&tex.includes(t('MAIN_ORBIT_PURCHASE_COUNT'))&&!tex.includes(orbitName(0))&&!tex.includes(t('OF_TIER_LEVEL')+'}')})()"));
await mathClick('[data-tree-key="combined|term:tier"] > .og-formula',await E("t('OR_FORMULA_TERMS_8')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|tier:base\"]');return b&&!b.textContent.includes(t('MAIN_TIER_INCREMENT'))&&b.querySelector('[data-source-group=\"element:Na\"]')&&b.querySelector('[data-source-group=\"anomaly:6\"]')&&!b.querySelector('.katex-error')})()"));

assert(!await E("document.querySelector('[data-search-target=\"combined|term:energy-multiplier\"]').textContent.includes('挑战指数')"));
await click('[data-tree-key="combined|term:orbit-multiplier"] [data-formula-target-key="combined|term:specific"]');
const scopes=await E("(()=>{const branch=document.querySelector('[data-tree-key=\"combined|term:specific\"]');return Object.fromEntries([...branch.querySelectorAll('[data-source-group]')].map(e=>[e.dataset.sourceGroup,e.closest('.og-equation-row').querySelector('[data-orbit-scope]')?.dataset.orbitScope]))})()");
await E("OGFormulaPrefab.inspectMainFormula('combined|term:all')");
assert(await E("(()=>{const r=document.querySelector('[data-search-target=\"combined|term:all\"]');return [12,14,15].every(i=>{const a=r.querySelector('[data-source-group=\"relic:'+i+'\"]');return a&&!a.closest('.og-equation-row').querySelector('[data-orbit-scope]')})})()"));
await E("OGFormulaPrefab.inspectMainFormula('combined|term:energy-multiplier')");
await click('[data-search-target="combined|term:energy-multiplier"] [data-formula-target-key="combined|term:orbit-multiplier"]');
await click('[data-tree-key="combined|term:orbit-multiplier"] [data-formula-target-key="combined|term:specific"]');
assert.deepEqual(scopes,{'anomaly:1':'0,1,2,3','object:1:1':'2','object:1:6':'2','object:1:7':'1','object:2:6':'7'});
assert(!await E("document.querySelector('[data-tree-key=\"combined|term:specific\"]').textContent.includes('前四条轨道')"));

await E("OGFormulaPrefab.inspectMainFormula('combined|term:total')");
await click('[data-search-target="combined|term:total"] [data-source-group="anomaly:4"]');
assert(await E("document.querySelector('[data-tree-key=\"III|anomaly:4\"] .og-formula')!==null"));

assert.equal(await E("document.querySelectorAll('[data-root-formula]').length"),1);
assert.equal(await E("document.querySelector('[data-root-formula]').dataset.searchTarget"),'combined|term:total');
await click('[data-main-root="energy"]');
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),0);
await mathClick(root+' > .og-formula',await E("t('OR_TOTAL_MULTIPLIER')"));
 assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'energy');
 assert(await E("document.querySelector('[data-root-formula=energy] [data-tree-key=\"combined|term:total\"] .og-named-equation')!==null"));
 await mathClick(root+' > .og-formula',await E("t('OR_TOTAL_MULTIPLIER')"));
 assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),0);
 await E("OGFormulaPrefab.inspectMainFormula('combined|term:energy-multiplier')");
await E("document.querySelector('[data-root-formula] .og-tree-branch-title')?.click()");
await mathClick('[data-search-target="combined|term:energy-multiplier"] > .og-formula',await E("t('MAIN_ENERGY_OUTPUT')"));
assert(await E("document.querySelector('[data-tree-key=\"combined|term:production\"] [data-source-group=\"element:H\"]')!==null"));
await click('[data-tree-key="combined|term:production"] [data-source-group="star16"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"II|star16\"]');return b&&b.querySelector('.og-named-equation').dataset.tex.includes(t('OR_FORMULA_TERMS_23'))&&b.querySelector('.og-named-equation').dataset.tex.includes(t('MAIN_MAJOR_RESET'))&&b.querySelector('.og-named-equation').dataset.tex.includes('{60}')&&!b.textContent.includes(t('OR_FORMULA_TERMS_24'))})()"));
await click('[data-tree-key="combined|term:production"] [data-source-group="element:H"]');
assert(await E("document.querySelector('[data-tree-key=\"III|element:H\"] .og-formula')!==null"));
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),2);
await click('[data-search-target="combined|term:energy-multiplier"] [data-formula-target-key="combined|term:orbit-multiplier"]');
await click('[data-tree-key="combined|term:orbit-multiplier"] [data-formula-target-key="combined|term:all"]');
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),2);
assert(!await E("document.querySelector('[data-tree-key=\\\"III|element:H\\\"]')!==null"));
await mathClick('[data-search-target="combined|term:energy-multiplier"] > .og-formula',await E("t('MAIN_ENERGY_OUTPUT')"));
assert.equal(await E("document.querySelectorAll('#ogFullFormula .og-tree-branch').length"),1);
await click('[data-tree-key="combined|term:production"] [data-source-group="element:H"]');

assert.equal(await E("document.querySelectorAll('#ogFullFormula select,#ogFullFormula [data-formula-page]').length"),0);
assert(!await E("document.querySelector('#view-simulation').hidden"));
await click('[data-tree-key="III|element:H"] .og-tree-locate');
assert(await E("!document.querySelector('#view-supernova').hidden&&document.querySelector('#snAtomicSymbol').textContent==='H'"));
await E("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");
assert(await E("document.querySelector('[data-tree-key=\"III|element:H\"]')!==null"));
await click('[data-main-root=cores]');
console.log('nova',await E("document.querySelector('#ogFullFormula .og-tree-body').textContent.slice(0,400)"));
const links=await E("[...document.querySelectorAll('#ogFullFormula .og-formula-link')].map(x=>x.textContent)");
const novaName=await E("t('SN_TERM_MULT')");assert(links.some(x=>x.replace(/\s/g,'').includes(novaName.replace(/\s/g,''))));
await E("document.querySelector('[data-root-formula=cores] .og-tree-branch-title')?.click()");
await wait(200);
await mathClick('#ogFullFormula [data-root-formula=cores] > .og-formula',novaName);
assert(await E("document.querySelector('#ogFullFormula .og-tree-branch [data-source-group=\"element:Fe\"]')!==null"));
await click('[data-main-root=energy]');
await mathClick(root+' > .og-formula',await E("t('OR_SOURCE_DISPLAY_FREQUENCY')"));
assert.equal(await E("document.querySelectorAll('[data-root-formula=energy] .og-tree-branch').length"),1);
assert.equal(await E("document.querySelectorAll('[data-root-formula=energy] .og-equation-sheet:not(.og-tree-direct-sources)').length"),0);
await mathClick('[data-tree-key="combined|term:frequency"] > .og-formula',await E("t('SN_TIME_FLOW')"));
assert.equal(await E("document.querySelectorAll('[data-root-formula=energy] .og-tree-branch').length"),2);
assert(await E("document.querySelector('[data-tree-key=\\\"combined|clock:flow\\\"] [data-source-group=\\\"element:Ar\\\"]')!==null"));
await mathClick('[data-tree-key="combined|term:frequency"] > .og-formula',await E("t('GAME_SPECIFIC_SPEED')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:specificSpeed\"]');const scope=g=>b.querySelector('[data-source-group=\"'+g+'\"]').closest('.og-equation-row').querySelector('[data-orbit-scope]').dataset.orbitScope;return scope('upgrade:6')==='4,5,6,7'&&scope('star24')==='6,7'&&scope('relic:7')==='0,1,2,3'&&scope('relic:9')==='4,5,6,7'&&scope('object:1:5')==='2'&&scope('object:2:4')==='7'})()"));
await mathClick('[data-tree-key="combined|term:frequency"] > .og-formula',await E("t('GAME_REVOLUTION_SPEED')"));
assert(!await E("document.querySelector('[data-tree-key=\\\"combined|clock:flow\\\"]')!==null"));

await click('[data-tree-key="combined|term:revolution"] [data-term-link=well]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:well\"]'),rows=[...b.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return rows.length===2&&rows[1].includes(t('MAIN_WELL_PRICE'))&&rows[1].includes('1000')})()"));
await mathClick('[data-tree-key="combined|term:well"] > .og-formula',await E("t('OR_FORMULA_TERMS_12')"));
await mathClick('[data-tree-key="combined|well-price-growth"] > .og-formula',await E("starName(27)"));
assert(await E("document.querySelector('[data-tree-key=\"II|star27\"] [data-provenance-era=II]')!==null"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:revolution\"]');return ['well','conjSpeed','overdrive'].every(id=>!!b.querySelector('[data-term-link='+id+']').closest('.og-equation-row').querySelector('.og-equation-value')?.dataset.previewTex)})()"));
await click('[data-tree-key="combined|term:revolution"] [data-term-link=conjSpeed]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:conjSpeed\"]');return b&&b.querySelector('.og-named-equation').dataset.tex.includes('1.25+')&&!b.textContent.includes(t('OR_CONJ_ACTIVE_BADGE'))&&!b.textContent.includes(t('OR_SOURCE_OTHERWISE'))&&!b.querySelector('[data-formula-target-key=\"combined|term:conjEnergy\"]')})()"));
await mathClick('[data-tree-key="combined|term:conjSpeed"] > .og-formula',await E("starName(5)"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"II|star5\"]');return b&&b.querySelector('[data-provenance-era=II]')&&b.querySelector('.og-formula').textContent.includes('0.25')})()"));
await click('[data-tree-key="combined|term:revolution"] [data-term-link=overdrive]');
 assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'energy');


assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|term:overdrive\"]');return b&&!b.querySelector('.katex-error')&&[...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes(t('OR_EFFECT_DECAY'))&&e.dataset.tex.includes('0.05'))&&b.querySelector('[data-formula-target-key=\"combined|overdrive:charge-per-touch\"]')&&b.querySelector('[data-formula-target-key=\"combined|term:overdriveLimit\"]')})()"));
await click('[data-tree-key="combined|term:revolution"] [data-term-link=well]');
const wellSelector='[data-tree-key="combined|term:well"] > .og-formula';
assert(await E("(()=>{const e=document.querySelector("+JSON.stringify(wellSelector)+");return e&&!e.querySelector('.katex-error')&&!e.textContent.includes('cases')&&e.textContent.replace(/\\s/g,'').includes(t('MAIN_WELL_PER_LEVEL').replace(/\\s/g,''))})()"));
await mathClick(wellSelector,await E("t('SN_A0')"));
assert(await E("document.querySelector('[data-tree-key=\"III|anomaly:0\"] .og-formula').textContent.includes('0')"));
await mathClick(wellSelector,await E("t('MAIN_WELL_PER_LEVEL')"));
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"combined|well:per-level\"]');return b&&b.querySelector('[data-source-group=\"anomaly:0\"]')&&b.querySelector('[data-source-group=\"element:N\"]')&&!b.textContent.includes('每级公转速度')})()"));
await click('#ogFullFormula [data-source-group="relic:6"]');
assert(await E("document.querySelector('[data-tree-key=\"V|relic:6\"] .og-formula')!==null"));
await click('[data-tree-key="V|relic:6"] .og-tree-locate');
assert(await E("!document.querySelector('#view-genesis').hidden&&document.querySelector('[data-relic=\"6\"]').getClientRects().length>0"));
await E("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();document.querySelector('[data-main-root=heat]').click()");
assert(!await E("document.querySelector('[data-root-formula=heat]').textContent.includes('15.972')"));
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=heat]'),tex=r.querySelector('.og-named-equation').dataset.tex;return tex.startsWith(String.fromCharCode(92)+'text{'+t('LATE_HEAT')+'}=')&&tex.includes('lfloor')&&tex.includes('rfloor')&&tex.includes(t('MAIN_FREEZE_REQUIRED'))&&tex.includes(t('CF_HEAT_GAIN'))&&!tex.includes(t('LATE_HEAT_PER_RUNG'))})()"));
await mathClick('#ogFullFormula [data-root-formula=heat] > .og-formula',await E("t('MAIN_FREEZE_REQUIRED')"));
assert(await E("document.querySelector('[data-root-formula=heat] [data-source-group=\"law:5\"]')!==null"));

await mathClick('#ogFullFormula [data-root-formula=heat] > .og-formula',await E("t('CF_HEAT_GAIN')"));
await click('#ogFullFormula [data-source-group="law:0"]');
await click('[data-tree-key="VII|law:0"] .og-tree-locate');
assert(await E("!document.querySelector('#view-freeze').hidden&&!document.querySelector('[data-law-index=\"0\"]').closest('.late-tab-pane').hidden"));
await E("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click()");
for(const locale of ['zh','en','ja']){
 await E("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-main-root=energy]').click()");
 assert.equal(await E("document.querySelectorAll('#ogFullFormula .katex-error').length"),0,locale);
 await mathClick(root+' > .og-formula',await E("t('OR_TOTAL_MULTIPLIER')"));
 assert.equal(await E("document.querySelectorAll('#ogFullFormula .katex-error').length"),0,locale+' total');
 await click('[data-main-root=energy]');
 await mathClick(root+' > .og-formula',await E("orbitName(0)"));
 assert(await E("document.querySelector('[data-tree-key=\"orbit-chain|0|count\"]')!==null"));
 if(locale==='zh'){
  assert(await E("document.querySelector('[data-root-formula=energy]').textContent.includes('火花')&&!document.querySelector('[data-root-formula=energy]').textContent.includes('火花数量')&&!document.querySelector('[data-root-formula=energy]').textContent.includes('卫星累计产出')"));
 }
 await click('[data-main-root=cap]');
 assert.equal(await E("document.querySelector('[data-main-root=cap]').textContent"),await E("t('MAIN_NOVA_MECHANISM')"));
 assert.equal(await E("document.querySelectorAll('#ogFullFormula .katex-error').length"),0,locale+' cap');
 assert(await E("(()=>{const x=document.querySelector('[data-root-formula=cap] .og-named-equation').dataset.tex;return (x.match(/log_/g)||[]).length===1&&x.includes(t('MAIN_CAP_VALUE'))})()"));
 const coreName=await E("t('OR_OVERDRIVE')");
 await E("(()=>{const q=document.querySelector('.og-formula-search-input');q.value="+JSON.stringify(coreName)+";q.dispatchEvent(new Event('input'))})()");
 assert.equal(await E("[...document.querySelectorAll('.og-formula-search-hit > span')].filter(e=>e.textContent==="+JSON.stringify(coreName)+").length"),1,locale+' core dedup');
 await E("document.querySelector('.og-formula-search-clear').click()");
 await click('[data-main-root=clock]');
 await mathClick('[data-root-formula=clock] > .og-formula',await E("t('OR_FORMULA_TERMS_26')"));
  assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"VI|primordial:veteran\"]'),rows=[...b.querySelectorAll('.og-named-equation')],rhs=rows[0]?.dataset.tex.split('=')[1];return rows.length===1&&rhs.startsWith('1+')&&rhs.includes('v2.0.0')&&!b.querySelector('.og-popup-description')&&!!b.querySelector('.og-tree-locate')})()"),locale+' veteran formula');
 await click('[data-main-root=cap]');
 const query=await E("t('LATE_MULTI_2')");
 const indexReport=await E("OGFormulaPrefab.mainFormulaAudit()");
 console.log('formula index',locale,JSON.stringify(indexReport));
 assert(indexReport.definitions>300&&indexReport.directoryRoots===50);
 for(const [root,count] of [['catalog:I:orbits',8],['catalog:I:upgrades',10],['catalog:II:stars',37],['catalog:III:elements',28],['catalog:VIII:heavy',6]]){
  await E("document.querySelector('[data-main-root='+CSS.escape("+JSON.stringify(root)+")+']').click()");
  assert.equal(await E("document.querySelectorAll('#ogFullFormula [data-root-formula] .og-tree-reference-buttons [data-formula-target-key]').length"),count,root);
 }
 await E("document.querySelector('[data-main-root=cap]').click()");

assert(await E("(()=>{const lines=OGCombinedFormulas.conjunctionActiveLines();return lines.length===2&&lines[1].includes('=1.25+')&&lines[1].includes(starName(5))})()"));

 assert.deepEqual(indexReport.errors,[],locale+' formula index errors');
 assert.deepEqual(indexReport.unresolved,[],locale+' unresolved indexed references');

 await E("(()=>{const q=document.querySelector('.og-formula-search-input');q.value="+JSON.stringify(query)+";q.dispatchEvent(new Event('input'))})()");
 assert(await E("document.querySelector('[data-formula-search-key=\"VI|tree:2\"]')!==null"),locale+' search result');
 await click('[data-formula-search-key="VI|tree:2"]');
 assert(await E("(()=>{const b=document.querySelector('[data-root-formula=search]');return b?.dataset.searchTarget==='VI|tree:2'&&b.querySelector('.og-named-equation').dataset.tex.endsWith(String.fromCharCode(92)+'times 1.5')&&b.querySelector('.og-tree-locate')})()"),locale+' search preview');
 await E("document.querySelector('.og-formula-search-clear').click()");
 assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'cap');
 await E("(()=>{const q=document.querySelector('.og-formula-search-input');q.value='__not_a_formula_9132__';q.dispatchEvent(new Event('input'))})()");
 assert.equal(await E("document.querySelector('.og-formula-search-empty').textContent"),await E("t('MAIN_FORMULA_NO_MATCH')"));
 await E("document.querySelector('.og-formula-search-clear').click()");


}
await click('[data-main-root=energy]');
await E("document.querySelector('[data-root-formula] .og-tree-branch-title')?.click()");
assert(await E("(()=>{const r=document.querySelector('[data-root-formula=energy]');const tex=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex).join(' ');return tex.includes(t('OR_CORE_PULSE_AUTO_CLICK'))&&!tex.includes(t('MAIN_MANUAL_CLICK'))})()"));
await mathClick(root+' > .og-formula',await E("t('OR_CORE_PULSE_AUTO_CLICK')"));
assert.equal(await E("document.querySelector('[data-root-formula]').dataset.rootFormula"),'energy');
 assert(await E("(()=>{const r=document.querySelector('[data-tree-key=\"combined|pulse:combined\"]'),rows=[...r.querySelectorAll(':scope > .og-formula .og-named-equation')].map(e=>e.dataset.tex);return rows.length===1&&rows[0].includes(t('OR_CORE_PULSE_AUTO_CLICK'))&&rows[0].includes(t('SN_TIME_FLOW'))&&r.querySelector('[data-formula-target-key=\"combined|pulse:base\"]')&&r.querySelector('[data-formula-target-key=\"combined|pulse:auto\"]')&&!rows[0].includes(t('MAIN_MANUAL_CLICK_LIMIT'))})()"));
 await click('[data-tree-key="combined|pulse:combined"] [data-formula-target-key="combined|pulse:auto"]');
 await click('[data-tree-key="combined|pulse:auto"] [data-formula-target-key="combined|term:auto"]');
await click('[data-tree-key="combined|term:auto"] [data-source-group="element:Cu"]');
assert(await E("(()=>{const b=document.querySelector('[data-tree-key=\"III|element:Cu\"]');return b&&![...b.querySelectorAll('.og-named-equation')].some(e=>e.dataset.tex.includes('\\\\min(5,'))})()"));
await click('[data-main-root=energy]');
await E("document.querySelector('.og-formula-float').click()");
assert(await E("!document.querySelector('#ogFormulaPopup').hidden&&!document.querySelector('#ogFullFormula').hidden&&document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula==='energy'"));
await E("OGFormulaPrefab.open('combined','energy')");
assert(await E("document.querySelector('#ogFormulaPopup [data-formula-page=combined]').classList.contains('active')&&document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula==='energy'"));
for(const locale of ['zh','en','ja']){
 await E("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('V','genesis:bonus')");
 assert(await E("(()=>{const root=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"V|genesis:bonus\"]');return root&&[...root.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex).join('|')===OGGenesisFormulas.bonusLines().join('|')&&root.querySelectorAll('[data-formula-target-key=\"combined|origin:cumulative\"]').length===2})()"));
 await E("document.querySelector('#ogFormulaPopup [data-formula-target-key=\"combined|origin:cumulative\"]').click()");
 assert(await E("document.querySelector('#ogFormulaPopup [data-tree-key=\"combined|origin:cumulative\"]')&&document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula==='energy'"));
 await E("document.querySelector('#ogFormulaPopup [data-formula-target-key=\"combined|origin:cumulative\"]').click()");
 assert(await E("!document.querySelector('#ogFormulaPopup [data-tree-key=\"combined|origin:cumulative\"]')"));
 await E("OGFormulaPrefab.open('V','origin-tree:REPEAT:1')");
 assert(await E("(()=>{const root=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"V|origin-tree:REPEAT:1\"]'),rows=[...root.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex),effects=OGGenesisFormulas.repeatEffects(1);return rows.length===2&&rows[0].includes(effects[0].rhs)&&rows[1]===effects[1].lhs+'='+effects[1].rhs&&root.querySelector('[data-formula-target-key=\"combined|origin:multiplier\"]')})()"));
}
await E("OGFormulaPrefab.open('V','genesis:bonus')");
await E("document.querySelector('#ogFormulaPopup [data-formula-target-key=\"combined|origin:cumulative\"]').click()");

await E("document.querySelector('[data-view-target=orbital]').click()");
assert(await E("!document.querySelector('#ogFormulaPopup').hidden"));
await E("document.querySelector('[data-view-target=simulation]').click()");
assert(await E("!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula==='energy'"));
assert(await E("document.querySelector('#ogFormulaPopup [data-tree-key=\"combined|origin:cumulative\"]')!==null"));
await c('Page.reload');await wait(1500);
assert(await E("!document.querySelector('#ogFormulaPopup').hidden&&!document.querySelector('#view-simulation').hidden&&document.querySelector('#ogFullFormula [data-root-formula]').dataset.rootFormula==='energy'&&document.querySelector('#ogFormulaPopup [data-pocket-formula=\"V|genesis:bonus\"]')"));

await E("OGFormulaPrefab.open('III','snRecordFormula')");
assert.equal(await E("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),'combined|cap');
assert.equal(await E("document.querySelectorAll('#ogFormulaPopup [data-formula-target-key=\"V|origin-tree:INHERIT:8\"]').length"),1);
const checkCurrent=async (expression,key)=>{
 await E(expression);
 assert.equal(await E("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),key);
};
await E("document.querySelector('[data-view-target=multiverse]').click();OGFormulaPrefab.open('VI','current')");
await checkCurrent("document.querySelectorAll('[data-distortion] .late-dist-button')[3].click()",'VI|distortion:3');
await checkCurrent("document.querySelector('[data-item=CONST2]').click()",'VI|constant:2');
await checkCurrent("document.querySelector('[data-item=COMBO4]').click()",'VI|combo:4');
await checkCurrent("document.querySelector('[data-i=LATE_NATURE_2].late-node').click()",'VI|nature:2');
await checkCurrent("document.querySelector('.late-node [data-i=LATE_MULTI_3]').closest('button').click()",'VI|tree:3');
await checkCurrent("document.querySelectorAll('.late-object')[7].click()",'VI|object:0:7');
await checkCurrent("document.querySelectorAll('.late-volume')[1].click();document.querySelectorAll('.late-object')[7].click()",'combined|catalog:VI:catalog');
assert(await E("!document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-tree-locate')&&document.querySelectorAll('.late-volume')[1].getAttribute('aria-pressed')==='true'&&document.querySelectorAll('#ogFormulaPopup [data-pocket-formula] .og-catalog-grid [data-formula-target-key]').length===45"));
await checkCurrent("document.querySelectorAll('[data-probe-index]')[7].click()",'VI|probe:destination:7');
await E("document.querySelector('[data-view-target=freeze]').click()");
await checkCurrent("document.querySelectorAll('[data-law-index]')[4].click()",'VII|law:4');
await checkCurrent("document.querySelector('[data-superheavy=Og]').click()",'VIII|heavy:Og');
await checkCurrent("document.querySelectorAll('[data-crown-stage]')[1].click()",'IX|crown:reward:1');
const finalAudit=await E("OGFormulaPrefab.mainFormulaAudit()");
console.log('FINAL AUDIT',JSON.stringify(finalAudit));
assert.deepEqual(finalAudit.pocketMissing,[]);assert.deepEqual(finalAudit.currentMissing,[]);
assert.deepEqual(finalAudit.errors,[]);assert.deepEqual(finalAudit.unresolved,[]);
await E("OGFormulaPrefab.close()");
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(200);
assert(await E("document.documentElement.scrollWidth<=innerWidth+1"));
await E("document.querySelector('[data-view-target=orbital]').click();OGFormulaPrefab.open('combined','energy')");
assert(await E("document.querySelector('#ogFormulaPopup [data-formula-page=combined]').classList.contains('active')&&document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula==='combined|energy'"));
assert.deepEqual(errors,[]);console.log('PASS recursive main formula, leaf locator, preserved selection and expansion, three locales, mobile, independent and canonical pocket');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
