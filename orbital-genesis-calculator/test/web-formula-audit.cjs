const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19528','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19528/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('I','orbCommonFormula')");
const readCurrent=()=>ev("(()=>({title:[...document.querySelectorAll('#ogFormulaPopup .og-popup-block h3')].map(e=>e.textContent),lines:[...document.querySelectorAll('#ogFormulaPopup .og-popup-body .og-named-equation')].map(e=>e.dataset.tex),related:[...document.querySelectorAll('#ogFormulaPopup [data-related-ref]')].map(e=>[e.dataset.relatedRef,e.textContent,e.title]),notes:[...document.querySelectorAll('#ogFormulaPopup .og-formula-evidence')].map(e=>e.textContent),desc:[...document.querySelectorAll('#ogFormulaPopup .og-popup-block>.og-popup-description')].map(e=>e.textContent),errorDetails:[...document.querySelectorAll('#ogFormulaPopup .katex-error')].map(e=>[e.textContent,e.title]),errors:document.querySelectorAll('#ogFormulaPopup .katex-error').length}))()");
// All advertised links must resolve, with the same owner as the navigation.
const unresolved=await ev("(()=>{const f=OGOrbitalFormulas,n=OGNovaFormulas,items=[...Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})),...Array.from({length:10},(_,i)=>f.current({kind:'upgrade',index:i})),...['sources','gravity','conjunction','collapse','overdrive'].map(index=>f.current({kind:'mechanic',index})),...Array.from({length:37},(_,i)=>f.star(i)),...f.constellationKeys.map(k=>f.constellation(k)),...OG_NOVA_ELEMENTS.map(e=>n.detail('element',e.symbol)),...Array.from({length:8},(_,i)=>n.detail('anomaly',i)),...ogBlackholeFormulaGroups().filter(g=>g.id!=='current').flatMap(g=>g.get())];return items.flatMap(b=>(b.related||[]).filter(r=>!OGFormulaPrefab.resolveReference(r.ref,b)).map(r=>[b.title,r.ref]))})()");
assert.deepEqual(unresolved,[]);
await ev("OGFormulaPrefab.open('IV','research:1:0')");
assert(await ev("(()=>{const a=document.querySelector('[data-related-ref=energy-research]');return a?.dataset.relatedPage==='I'&&a.dataset.relatedGroup==='orbEnergyFormula'&&a.closest('.og-related-section').querySelector('.og-related-path').textContent.includes(t('OR_ENERGY_SOURCES'))})()"));
await ev("document.querySelector('[data-related-ref=energy-research]').click()");
await wait(150);
assert(await ev("document.querySelector('[data-formula-ref=energy-research]').classList.contains('og-formula-flash')"));
await ev("ogInspectOrbital('orbit',7);OGFormulaPrefab.open('I','current')");
await ev("globalThis.coreCard=document.querySelector('#orbCoreMechanic');coreCard.click();globalThis.coreDetail=document.querySelector('#ogFormulaPopup .og-popup-block');globalThis.coreMutations=[];globalThis.coreObserver=new MutationObserver(m=>coreMutations.push(...m));coreObserver.observe(document.querySelector('#ogFormulaPopup .og-popup-body'),{childList:true,subtree:true});coreCard.click();coreCard.click()");
await wait(200);
assert(await ev("(()=>{coreObserver.disconnect();return coreCard.classList.contains('og-picked')&&!coreCard.classList.contains('og-formula-flash')&&coreDetail===document.querySelector('#ogFormulaPopup .og-popup-block')&&coreMutations.length===0})()"));
// Real pointer clicks on captions must open the themed popup, not the native picker.
for(const [page,group] of [['I','orbCommonFormula'],['II','star0'],['III','snCoreFormula'],['IV','1']]){
 await ev("OGFormulaPrefab.open('"+page+"','"+group+"')");
 const count=await ev("document.querySelectorAll('.og-formula-menu-caption').length");
 for(let i=0;i<count;i++){
  const hit=await ev("(()=>{const e=document.querySelectorAll('.og-formula-menu-caption')["+i+"];const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  for(const type of ['mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{type,...hit,button:'left',clickCount:1});
  assert(await ev("(()=>{const e=document.querySelectorAll('.og-formula-menu')["+i+"],s=e.querySelector('select'),b=e.querySelector('.og-select-trigger');return getComputedStyle(s).display==='none'&&b.getAttribute('aria-expanded')==='true'&&!document.getElementById(b.getAttribute('aria-controls')).hidden})()"),page+':'+i);
  for(const type of ['mousePressed','mouseReleased'])await c('Input.dispatchMouseEvent',{type,...hit,button:'left',clickCount:1});
  assert(await ev("!document.querySelector('.og-select-popup:not([hidden])')"),page+':'+i+' close');
 }
}
console.log('PASS native select hidden, formula caption pointer clicks I–IV');
// Group membership, missing translation and rapid select lifecycle regression.
for(const language of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+language+"';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('II','star17')");
 assert(await ev("(()=>{const s=document.querySelector('[data-formula-menu=OF_INDEX_STARS]'),groups=[...s.querySelectorAll('optgroup')];return groups.length===6&&groups.map(g=>g.children.length).join(',')==='1,7,7,7,7,8'&&groups[0].label===t('OF_STAR_ROOT')&&OG_STAR_GROUPS.every(([key,a,b],i)=>groups[i+1].label===t(key)&&[...groups[i+1].children].every((o,j)=>o.value==='star'+(a+j)))&&t('OR_FORMULA_TERMS_30')!=='OR_FORMULA_TERMS_30'})()"));
 await ev("ogInspectOrbital('star',17);OGFormulaPrefab.open('II','current')");
 assert(await ev("(()=>{const a=document.querySelector('[data-related-ref=orbit-rate]');return a?.textContent===t('OR_FORMULA_TERMS_30')&&!a.title.includes('OF_ORBIT_RATE')})()"));
}
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('II','star0')");
assert(await ev("(()=>{const s=document.querySelector('[data-formula-menu=OF_INDEX_STARS]'),trigger=s.parentElement.querySelector('.og-select-trigger');for(let i=1;i<37;i++){s.value='star'+i;s.dispatchEvent(new Event('change',{bubbles:true}));if(s!==document.querySelector('[data-formula-menu=OF_INDEX_STARS]')||trigger!==s.parentElement.querySelector('.og-select-trigger')||trigger.textContent!==starName(i))return false}return true})()"));
assert(await ev("(()=>{for(let i=0;i<12;i++){for(const [p,g] of [['I','orbCommonFormula'],['II','star15'],['III','element:Li'],['IV','research:1:0']]){OGFormulaPrefab.open(p,g);const s=[...document.querySelectorAll('#ogFormulaPopup .og-formula-index')];if(!s.length||!s.every(e=>e.classList.contains('og-select-native')&&e.parentElement.querySelector('.og-select-trigger')))return false}}return true})()"));
await ev("OGFormulaPrefab.open('II','star0');document.querySelector('[data-formula-menu=OF_INDEX_STARS]').parentElement.querySelector('.og-select-trigger').click()");
assert(await ev("(()=>{const p=document.querySelector('.og-select-popup:not([hidden])');return p?.querySelectorAll('.og-select-group').length===6&&p.querySelectorAll('.og-select-option').length===37})()"));
await ev("globalThis.staleMenuOption=document.querySelector('.og-select-popup:not([hidden]) .og-select-option');OGFormulaPrefab.open('I','orbEnergyFormula');staleMenuOption.click()");
assert(await ev("document.querySelector('[data-formula-page=I]').classList.contains('active')"));
await wait(100);
assert(await ev("!document.querySelector('.og-select-popup:not([hidden])')"));
// Challenge constraints belong to the shared equations; details define active
// and neutral parameters, not duplicate equations or live challenge state.
assert(await ev("(()=>{const f=OGOrbitalFormulas,n=OGNovaFormulas,rows=Object.fromEntries(f.references().flatMap(b=>b.refs.map((id,i)=>[id,b.lines[i]]))),bh=Object.fromEntries(ogBlackholeFormulaGroups().filter(g=>!g.category&&g.id!=='current').flatMap(g=>g.get()).flatMap(b=>b.refs.map((id,i)=>[id,b.lines[i]])));return ['conj-energy','conj-speed','overdrive-factor','overdrive-charge'].every(id=>rows[id].includes(t('SN_A3'))&&rows[id].includes(t('SN_CHALLENGE_PARAMETER')))&&!rows['touch-energy'].includes(t('SN_A3'))&&rows['well-factor'].includes(t('SN_A0'))&&rows['orbit-limit'].includes(t('SN_A1'))&&rows['orbit-limit'].includes(starName(17))&&bh['bh-power'].includes(t('BH_TRIAL_4'))&&bh['bh-power'].includes('min')&&bh['bh-mass-growth'].includes(t('BH_TRIAL_1'))&&n.anomaly(3)[0].endsWith('=0')&&n.anomaly(3).some(l=>l.includes(t('OF_OUTSIDE_CHALLENGE')))&&f.related('orbit-rate')[0].label===t('OR_FORMULA_TERMS_30')})()"));
const catalog=[];
async function add(section,id,action){
 await ev(action);const v=await readCurrent();
 assert.equal(v.errors,0,section+' '+id+JSON.stringify(v.errorDetails));
 assert(v.lines.every(x=>!/\b(?:FLOW_|OF_|BH_F_|BH_R1_|SN_[A-Z_]+|OR_SOURCE_)/.test(x)),section+' '+id+JSON.stringify(v.lines));
 catalog.push({section,id,...v});
}
assert(await ev("(()=>{const r=OGOrbitalFormulas.references();return r.length===6&&!r.some(b=>b.id==='orbPurchaseFormula')&&r.find(b=>b.id==='orbCommonFormula').refs.includes('tier-base')&&r.find(b=>b.id==='orbCommonFormula').refs.includes('tier-boost')&&!r.some(b=>b.refs.some(x=>/^(orbit-cost|cost-power|aluminium-price|cost-heavy-|well-cost|well-ratio|upgrade-cost)/.test(x)))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every(b=>b.refs.includes('orbit-cost')&&b.refs.includes('cost-power'))&&f.current({kind:'mechanic',index:'gravity'}).refs.includes('well-cost')&&Array.from({length:10},(_,i)=>f.current({kind:'upgrade',index:i})).every(b=>b.lines.some(x=>x.includes(t('OF_UPGRADE_COST'))))})()"));
await ev("OGFormulaPrefab.open('I','orbPurchaseFormula')");
assert(await ev("!document.querySelector('option[value=orbPurchaseFormula]')&&document.querySelector('[data-formula-menu=OF_MENU_COMMON]').value==='orbEnergyFormula'"));
assert(await ev("(()=>{const f=OGOrbitalFormulas.timeFlowLines(),g=OGOrbitalFormulas.references();return !f[0].includes(t('OR_FORMULA_TERMS_26'))&&f[1].includes(t('OF_SIM_FLOW'))&&f[1].includes(t('OR_FORMULA_TERMS_26'))&&g.find(b=>b.id==='orbTimeFormula').refs.includes('simulation-flow')})()"));
await ev("OGFormulaPrefab.open('I','orbEnergyFormula')");
await ev("(()=>{const a=[...document.querySelectorAll('[data-formula-ref=total-rate] .og-formula-link')].find(e=>e.textContent.replace(/⋅/g,'·').includes(t('OR_CORE_PULSE_AUTO_CLICK')));if(!a)throw Error('missing core pulse link');a.click()})()");
await wait(150);
assert(await ev("document.querySelector('[data-formula-ref=core-pulse]').classList.contains('og-formula-flash')"));
await ev("OGFormulaPrefab.open('I','orbTimeFormula')");
assert(await ev("(()=>{const b=OGOrbitalFormulas.references().find(x=>x.id==='orbTimeFormula');return b.lines.length===3&&b.lines[0].includes(t('BH_TRIAL_0'))&&b.lines[0].includes(t('BH_R1_3'))&&!b.lines[0].includes(t('FLOW_STAR'))&&!b.lines[0].includes(t('OR_FORMULA_TERMS_26'))})()"));
await ev("(()=>{const a=[...document.querySelectorAll('[data-formula-ref=time-flow] .og-formula-link')].find(e=>e.textContent.includes(t('BH_TRIAL_0')));if(!a)throw Error('missing Frozen Time link');a.click()})()");
await wait(200);
assert(await ev("!document.querySelector('#view-blackhole').hidden&&ogBlackholeSelectedItem()==='trial:0'&&document.querySelector('[data-bh-formula-key=\"trial:0\"]').classList.contains('bh-inspected')&&document.querySelector('#ogFormulaPopup h3').textContent===t('BH_TRIAL_0')"));
assert(await ev("(()=>{const r=OGOrbitalFormulas.references(),e=r.find(x=>x.id==='orbEnergyFormula');return e.lines.length===14&&e.refs.includes('nova-core-boost')&&e.refs.slice(0,2).join(',')==='total-rate,source-total'&&['ES_TIER','ES_STAR','ES_CONSTELLATION','ES_ACHIEVEMENT','ES_ORIGIN','ES_UPGRADE','ES_ELEMENT','ES_ANOMALY','ES_RESEARCH','ES_ACCRETION','ES_TRIAL','ES_DUST','ES_MASS'].every(k=>e.lines[1].includes(t(k)))&&r.every(x=>x.lines.every(l=>!['OR_SOURCE_REAL_RATE','OR_SOURCE_INTERNAL_RATE','OR_SOURCE_INTERNAL_CORE_RATE','OR_SOURCE_INTERNAL_SPARK_RATE','OR_SOURCE_INTERNAL_FREQUENCY','FLOW_BASE_OUTPUT'].some(k=>l.includes(t(k)))))})()"));
// Main official buckets must link to definitions, which in turn link to specific cards.
for(const [key,id] of Object.entries({STAR:'energy-stars',CONSTELLATION:'energy-constellations',UPGRADE:'energy-upgrades',ELEMENT:'energy-elements',ANOMALY:'energy-anomalies',RESEARCH:'energy-research',ACCRETION:'energy-accretion',TRIAL:'energy-trials',DUST:'energy-dust'})){
 await ev("OGFormulaPrefab.open('I','orbEnergyFormula')");
 assert(await ev("(()=>{const a=[...document.querySelectorAll('[data-formula-ref=source-total] .og-formula-link')].find(e=>e.getAttribute('aria-label').startsWith(t('ES_"+key+"')));if(!a)return false;a.click();return true})()"),key);
 await wait(100);
 assert(await ev("document.querySelector('[data-formula-ref="+id+"]').classList.contains('og-formula-flash')"),id);
}
await ev("OGFormulaPrefab.open('I','orbEnergyFormula')");
assert(await ev("(()=>{const a=[...document.querySelectorAll('[data-formula-ref=energy-accretion] .og-formula-link')].find(e=>e.getAttribute('aria-label').startsWith(t('ES_STAGE_30')));if(!a)return false;a.click();return true})()"));
await wait(150);
assert(await ev("!document.querySelector('#view-blackhole').hidden&&ogBlackholeSelectedItem()==='stage:4'"));
assert(await ev("(()=>{const r=OGOrbitalFormulas.references(),e=r.find(x=>x.id==='orbEnergyFormula'),o=r.find(x=>x.id==='orbCommonFormula');return e.lines[1].includes(t('SN_A4'))&&!e.refs.includes('energy-reward-exponent')&&!JSON.stringify(e.lines).includes(t('OF_BASE_DUST_EXP'))&&o.lines[o.refs.indexOf('tier-boost')].includes(t('OF_TIER_LEVEL'))&&!JSON.stringify(o.lines).includes(t('OF_TIER_SIZE'))&&!JSON.stringify(o.lines).includes(t('OF_BASE_TIER_BONUS'))&&o.refs.includes('tier-level')&&o.lines[o.refs.indexOf('tier-level')].includes('10')&&Array.from({length:8},(_,i)=>OGOrbitalFormulas.current({kind:'orbit',index:i})).every(b=>!b.lines.some(x=>x.includes(t('OF_TIER_LEVEL'))))})()"));
for(const lang of ['zh','en','ja']){
 await ev("document.querySelector('#language').value='"+lang+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 for(const [prefix,index,kind] of [['upgrade',6,'upgrade'],['star',24,'star']]){
  await ev("OGFormulaPrefab.open('I','orbCommonFormula')");
  const pt=await ev("(()=>{const row=document.querySelector('[data-formula-ref=outer-orbit-speed]'),links=[...row.querySelectorAll('.og-formula-link')],e=links.filter(x=>x.getAttribute('aria-label').startsWith("+prefix+"Name("+index+"))).at(-1);if(!e)throw Error('missing '+ "+prefix+"Name("+index+")+' from '+links.map(x=>x.getAttribute('aria-label')).join(';'));e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:document.elementFromPoint(x,y)?.closest('.og-formula-link')===e}})()");
  assert(pt.hit,lang+' last case '+kind);
  await c('Input.dispatchMouseEvent',{type:'mousePressed',x:pt.x,y:pt.y,button:'left',buttons:1,clickCount:1});await c('Input.dispatchMouseEvent',{type:'mouseReleased',x:pt.x,y:pt.y,button:'left',buttons:0,clickCount:1});await wait(120);
  assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent==="+prefix+"Name("+index+")"),lang+' click '+kind);
 }
}
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
assert(await ev("(()=>{const f=OGOrbitalFormulas,b=f.current({kind:'mechanic',index:'gravity'}),r=b.lines[b.refs.indexOf('well-ratio')],star=f.star(27).lines;return r.includes('10')&&r.includes(starName(27))&&r.includes(t('OR_FORMULA_TERMS_12'))&&!r.includes('cases')&&star[0].endsWith('=0.7')&&star[1].includes(t('OR_FORMULA_TERMS_12'))})()"));
await ev("ogInspectOrbital('mechanic','gravity');OGFormulaPrefab.open('I','current')");
assert(await ev("(()=>{const e=[...document.querySelectorAll('[data-formula-ref=well-ratio] .og-formula-link')].find(x=>x.getAttribute('aria-label').startsWith(starName(27)));if(!e)return false;e.click();return true})()"));
await wait(150);
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===starName(27)"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every((b,i)=>b.lines.includes(f.costTex(i))&&b.refs.includes('orbit-cost')&&b.refs.includes('cost-power')&&!b.lines.some(l=>l.includes(t('OF_BASE_COST'))||l.includes(t('OF_COST_GROWTH'))))})()"));
await ev("OGFormulaPrefab.open('I','orbCommonFormula')");
assert(await ev("(()=>{const r=document.querySelector('[data-formula-ref=tier-boost]');const e=[...r.querySelectorAll('.og-formula-link')].find(x=>x.getAttribute('aria-label')===t('OF_TIER_LEVEL'));if(!e)return false;e.click();return true})()"));
await wait(150);
assert(await ev("document.querySelector('[data-formula-ref=tier-level]').classList.contains('og-formula-flash')"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every((b,i)=>b.lines.length===3&&b.refs.join(',')==='orbit-period,orbit-cost,cost-power'&&b.related.some(x=>x.ref==='orbit-frequency')&&b.production.index===i-1&&b.related.some(x=>x.ref==='outer-orbit-speed')===(i>=4))})()"));
for(const i of [0,7]){
 await ev("ogInspectOrbital('orbit',"+i+");OGFormulaPrefab.open('I','current')");
 for(const ref of [i===0?'total-rate':'orbit-rate','orbit-per-turn','orbit-frequency','tier-boost','tier-level']){
  await ev("document.querySelector('[data-related-ref="+ref+"]').click()");
  await wait(120);
  assert(await ev("document.querySelector('[data-formula-ref="+ref+"]').classList.contains('og-formula-flash')"),ref);
  await ev("OGFormulaPrefab.open('I','current')");
 }
 await ev("document.querySelector('[data-production-target]').click()");
 await wait(100);
 assert(await ev(i===0?"document.querySelector('[data-formula-ref=total-rate]')!==null":"ogCurrentOrbitalFormula().orbit===6&&document.querySelector('#ogFormulaPopup h3').textContent===orbitName(6)"));
}
await ev("OGFormulaPrefab.open('I','orbCommonFormula')");
assert(await ev("document.querySelectorAll('.og-formula-index').length===4&&[...document.querySelectorAll('.og-formula-index option')].filter(o=>o.value).length===27"));
for(const id of ['orbit:7','upgrade:3']){
 await ev("(()=>{const s=[...document.querySelectorAll('.og-formula-index')].find(e=>[...e.options].some(o=>o.value='"+id+"'));s.value='"+id+"';s.dispatchEvent(new Event('change'))})()");
 assert(await ev("!!document.querySelector('.og-formula-locate')&&!document.querySelector('.katex-error')"));
}
await ev("document.querySelector('.og-formula-locate').click()");
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup h3').textContent===upgradeName(3)"));
assert(await ev("(()=>{const f=OGOrbitalFormulas,r=f.references(),g=f.current({kind:'mechanic',index:'gravity'});return !r.some(x=>x.id==='orbGravityFormula')&&g.related.map(x=>x.ref).join(',')==='well-factor,well-level-speed'&&['well-factor','well-level-speed'].every(ref=>OGFormulaPrefab.resolveReference(ref).group==='orbCommonFormula')})()"));
await ev("OGFormulaPrefab.open('I','mechanic:gravity');document.querySelector('[data-related-ref=well-factor]').click()");
await wait(150);
assert(await ev("document.querySelector('[data-formula-menu=OF_MENU_COMMON]').value==='orbCommonFormula'&&document.querySelector('[data-formula-ref=well-factor]').classList.contains('og-formula-flash')"));
await ev("OGFormulaPrefab.open('I','orbGravityFormula')");
assert(await ev("document.querySelector('[data-formula-menu=OF_MENU_COMMON]').value==='orbCommonFormula'&&document.querySelector('[data-formula-menu=OF_INDEX_UPGRADES]').options.length===11&&[...document.querySelectorAll('[data-formula-menu=OF_INDEX_MECHANICS] option')].map(o=>o.value).filter(Boolean).join(',')==='mechanic:overdrive,mechanic:gravity,mechanic:conjunction'"));
await ev("OGFormulaPrefab.open('II','group:STAR_FORNAX')");
assert(await ev("document.querySelectorAll('.og-formula-index').length===2&&[...document.querySelectorAll('.og-formula-index option')].filter(o=>o.value).length===42"));
await ev("document.querySelector('.og-formula-locate').click()");
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('[data-constellation=STAR_FORNAX]').classList.contains('og-constellation-picked')"));
// Mechanic browsing and direct selection share one detail; core touch remains separate.
await ev("OGFormulaPrefab.open('I','mechanic:overdrive')");
const coreIndexed=await readCurrent();
assert(await ev("document.querySelector('[data-formula-menu=OF_INDEX_MECHANICS]').value==='mechanic:overdrive'&&document.querySelectorAll('#ogFormulaPopup .og-named-equation').length===0&&document.querySelectorAll('#ogFormulaPopup [data-related-ref]').length===7"));
await ev("document.querySelector('#ogFormulaPopup .og-formula-locate').click()");
assert(await ev("document.querySelector('#orbCoreMechanic').classList.contains('og-picked')&&document.querySelector('#orbCoreMechanic').getAttribute('aria-pressed')==='true'"));
await ev("document.querySelector('#orbCoreMechanic').click()");
assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&document.querySelector('#ogFormulaPopup h3').textContent===t('OR_OVERDRIVE')&&!document.querySelector('[data-i=OR_OVERDRIVE_PENDING]')"));
assert.deepEqual(coreIndexed.lines,(await readCurrent()).lines);
await ev("document.querySelector('#ogFormulaPopup [data-related-ref=core-pulse]').click()");
await wait(150);
assert(await ev("document.querySelector('#ogFormulaPopup [data-formula-ref=core-pulse]').classList.contains('og-formula-flash')"));
assert(await ev("(()=>{const g=OGOrbitalFormulas.references().find(x=>x.id==='orbTouchFormula');return g.lines.length===7&&!g.lines.some(x=>['OF_BASE_CORE_RATE','OF_MIN_TOUCH','OF_TOUCH_COEFFICIENT','OF_BASE_OVERDRIVE_CAP','OF_BASE_TOUCH_CHARGE','OF_BASE_DECAY'].some(k=>x.includes(t(k))))})()"));
for(const id of await ev('OGOrbitalFormulas.references().map(b=>b.id)'))await add('I 轨道·通用',id,"OGFormulaPrefab.open('I','"+id+"')");
for(const id of ['sources','gravity','conjunction','collapse','overdrive'])await add('I 轨道·机制',id,"ogInspectOrbital('mechanic','"+id+"');OGFormulaPrefab.open('I','current')");
for(let i=0;i<8;i++)await add('I 轨道·产出与价格',String(i),"ogInspectOrbital('orbit',"+i+");OGFormulaPrefab.open('I','current')");
for(let i=0;i<10;i++)await add('I 轨道·强化',String(i),"ogInspectOrbital('upgrade',"+i+");OGFormulaPrefab.open('I','current')");
for(let i=0;i<37;i++)await add('II 星图',String(i),"ogInspectOrbital('star',"+i+");OGFormulaPrefab.open('II','current')");
for(const key of await ev('OGOrbitalFormulas.constellationKeys'))await add('II 星座',key,"ogInspectOrbital('group','"+key+"');OGFormulaPrefab.open('II','current')");
await ev("OGFormulaPrefab.open('III','snCoreFormula')");
assert(await ev("(()=>{const r=OGNovaFormulas.references(),b=r[0];return r.length===2&&b.refs.join(',')==='nova-reward,nova-reward-factor'&&r[1].id==='snRecordFormula'&&r[1].title===t('SN_NOVA_PROGRESS_FORMULAS')&&r[1].refs.join(',')==='nova-record,nova-start-dust,nova-cap-growth,nova-cap,nova-reserve'&&OGFormulaPrefab.resolveReference('nova-core-boost').page==='I'&&OGFormulaPrefab.resolveReference('nova-core-boost').group==='orbEnergyFormula'&&r[1].refs.every(id=>OGFormulaPrefab.resolveReference(id).group==='snRecordFormula')&&b.refs.every(id=>OGFormulaPrefab.resolveReference(id).group==='snCoreFormula')&&document.querySelectorAll('.og-formula-index').length===4&&[...document.querySelectorAll('.og-formula-index option')].filter(o=>o.value).length===47})()"));
for(const [id,kind,key] of [['element:Si','element','Si'],['element:Fe','element','Fe'],['anomaly:7','anomaly',7]]){
 await ev("OGFormulaPrefab.open('III','"+id+"')");
 const before=await readCurrent();
 await ev("document.querySelector('.og-formula-locate').click()");
 const after=await readCurrent();
 assert.deepEqual(before.lines,after.lines);
 assert.deepEqual(before.title,after.title);
 assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')&&!document.querySelector('#ogFormulaPopup .og-popup-value')"));
 if(kind==='element')assert(await ev("document.querySelector('#snAtomicSymbol').textContent==='"+key+"'"));
 else assert(await ev("document.querySelector('[data-anomaly=\"7\"]').closest('.sn-anomaly').classList.contains('picked')"));
}
await ev("OGFormulaPrefab.open('III','snRecordFormula')");
await ev("(()=>{const r=document.querySelector('[data-formula-ref=nova-cap-growth]');const e=[...r.querySelectorAll('.og-formula-link')].find(x=>x.getAttribute('aria-label')===t('OF_SIM_FLOW'));if(!e)throw Error('missing time link');e.click()})()");
await wait(150);
assert(await ev("document.querySelector('[data-formula-ref=simulation-flow]').classList.contains('og-formula-flash')"));
await ev("OGFormulaPrefab.open('III','snCoreFormula')");
await ev("(()=>{const r=document.querySelector('[data-formula-ref=nova-reward-factor]');const e=[...r.querySelectorAll('.og-formula-link')].find(x=>x.getAttribute('aria-label').startsWith(t('ELEMENT_FE_NAME')));if(!e)throw Error('missing iron link');e.click()})()");
await wait(150);
assert(await ev("document.querySelector('#snAtomicSymbol').textContent==='Fe'&&document.querySelector('#ogFormulaPopup h3').textContent===t('ELEMENT_FE_NAME')"));
for(const [era,expected] of [['I',27],['II',42],['III',47]]){
 await ev("OGFormulaPrefab.open('"+era+"','"+({I:'orbCommonFormula',II:'star15',III:'element:Si'}[era])+"')");
 assert(await ev("(()=>{const s=[...document.querySelectorAll('.og-formula-index')],v=s.flatMap(e=>[...e.options].map(o=>o.value).filter(Boolean));return v.length==="+expected+"&&new Set(v).size===v.length&&s.filter(e=>e.value).length===1&&!document.querySelector('#ogFormulaPopup .og-popup-groups button:not(.og-select-trigger)')})()"),era);
}
for(const exp of [40,45,58,78,110,174,206,270,290])await add('III 超新星·里程碑',String(exp),"OGFormulaPrefab.open('III','milestone-"+exp+"')");
 for(const id of ['snCoreFormula','snRecordFormula'])await add('III 超新星·通用',id,"OGFormulaPrefab.open('III','"+id+"')");
for(const symbol of await ev('OG_NOVA_ELEMENTS.map(e=>e.symbol)'))await add('III 超新星·元素',symbol,"ogInspectElement('"+symbol+"');OGFormulaPrefab.open('III','current')");
for(let i=0;i<8;i++)await add('III 超新星·异常天体',String(i),"ogInspectAnomaly("+i+");OGFormulaPrefab.open('III','current')");
await ev("document.querySelector('[data-view-target=blackhole]').click()");
await ev("OGFormulaPrefab.open('IV','1')");
assert(await ev("(()=>{const menus=[...document.querySelectorAll('#ogFormulaPopup .og-formula-index')],ids=menus.flatMap(e=>[...e.options].map(o=>o.value).filter(Boolean));return menus.length===6&&ids.length===44&&new Set(ids).size===44})()"));
assert(await ev("(()=>{const g=ogBlackholeFormulaGroups().filter(x=>!x.category&&x.id!=='current');return g.map(x=>x.id).join(',')==='1,2,currency'&&g.every(x=>x.get().every(b=>!b.refs.some(r=>['bh-progress','bh-segment','bh-peak','bh-mass-index'].includes(r))))&&g[0].title===t('BH_F_G1')&&g[2].get()[0].refs.includes('bh-horizon')})()"));
await ev("OGFormulaPrefab.open('IV','item:stage:0')");
assert(await ev("!document.querySelector('#ogFormulaPopup .og-named-equation')&&document.querySelector('#ogFormulaPopup .og-popup-block').textContent.includes('e1')"));
for(const [id,locate] of [['item:disk','item:disk'],['research:1:3','node:1:3'],['research:2:5','node:2:5'],['item:stage:5','item:stage:5'],['item:trial:1','item:trial:1']]){
 await ev("OGFormulaPrefab.open('IV','"+id+"')");
 const before=await readCurrent();
 await ev("document.querySelector('#ogFormulaPopup .og-formula-locate').click()");
 await wait(80);
 const after=await readCurrent();
 assert.deepEqual(before.lines,after.lines,id);assert.deepEqual(before.title,after.title,id);
 assert(await ev("document.querySelector('[data-formula-page=current]').classList.contains('active')"),id);
}
assert(await ev("(()=>{const f=OGOrbitalFormulas,n=OGNovaFormulas;return Array.from({length:10},(_,i)=>f.current({kind:'upgrade',index:i})).every(b=>b.related.length)&&Array.from({length:37},(_,i)=>f.star(i)).every(b=>b.related.length)&&f.constellationKeys.every(k=>f.constellation(k).related.length)&&OG_NOVA_ELEMENTS.filter(e=>e.formula).every(e=>n.detail('element',e.symbol).related.length)&&Array.from({length:8},(_,i)=>n.detail('anomaly',i)).every(b=>b.related.length)})()"));
for(const [era,id,ref] of [['I','upgrade:6','outer-orbit-speed'],['II','star20','dust-energy-exponent'],['II','star27','well-ratio'],['III','element:Al','cost-power'],['III','element:Fe','nova-reward-factor'],['III','element:Au','bh-dm-gain'],['III','anomaly:4','source-total'],['IV','research:1:2','nova-reward-factor'],['IV','research:1:3','time-flow'],['IV','research:2:5','bh-radiation-gain'],['IV','item:disk','bh-power'],['IV','item:trial:1','bh-mass-effect'],['IV','item:stage:5','bh-spin-speed']]){
 await ev("OGFormulaPrefab.open('"+era+"','"+id+"')");
 assert(await ev("(()=>{const a=document.querySelector('#ogFormulaPopup [data-related-ref="+ref+"]');if(!a)return false;a.click();return true})()"),id+' '+ref);
 await wait(100);
 assert(await ev("document.querySelector('#ogFormulaPopup [data-formula-ref="+ref+"]')?.classList.contains('og-formula-flash')"),id+' '+ref);
}
assert(await ev("(()=>{const all=ogBlackholeFormulaGroups().filter(g=>g.id!=='current'),before=JSON.stringify(all.map(g=>g.get())),old=ogBlackHoleState;try{globalThis.ogBlackHoleState=()=>{throw Error('formula read live state')};return JSON.stringify(all.map(g=>g.get()))===before}finally{globalThis.ogBlackHoleState=old}})()"));
// Gravity/conjunction use canonical shared definitions, not repeated current equations.
assert(await ev("(()=>{const f=OGOrbitalFormulas,g=f.current({kind:'mechanic',index:'gravity'}),c=f.current({kind:'mechanic',index:'conjunction'}),b=f.references().find(x=>x.id==='orbCommonFormula');return g.lines.length===2&&g.related.some(x=>x.ref==='well-level-speed')&&c.lines.length===0&&c.related.length===4&&b.lines[b.refs.indexOf('well-level-speed')].includes('0.06')&&!b.lines.some(x=>x.includes(t('OF_BASE_WELL_SPEED')))})()"));
await ev("OGFormulaPrefab.open('III','element:Li')");
assert(await ev("(()=>{const rows=[...document.querySelectorAll('#ogFormulaPopup .og-named-equation')],r=rows.find(x=>x.dataset.tex.includes('0.85')),links=[...r.querySelectorAll('.og-formula-link')];return links.length===2&&links.every(x=>!x.textContent.includes('0.85'))&&links.some(x=>x.getAttribute('aria-label')===t('ELEMENT_LI_NAME')+t('SN_LEVEL_2'))})()"));
await ev("(()=>{const a=[...document.querySelectorAll('#ogFormulaPopup .og-formula-link')].find(x=>x.getAttribute('aria-label')===t('OR_EFFECT_DECAY'));a.click()})()");
await wait(150);
assert(await ev("document.querySelector('#ogFormulaPopup [data-formula-ref=overdrive-decay]').classList.contains('og-formula-flash')"));
await ev("document.querySelector('[data-view-target=blackhole]').click();document.querySelector('[data-bh-formula-key=power]').click()");
assert.deepEqual(await ev("[...document.querySelectorAll('#bhRoot .bh-inspected')].map(x=>x.dataset.bhFormulaKey)"),['power']);
for(const id of ['1','2','currency'])await add('IV 黑洞·通用',id,"OGFormulaPrefab.open('IV','"+id+"')");
for(const key of await ev("[...new Set([...document.querySelectorAll('#bhRoot [data-bh-formula-key]')].map(e=>e.dataset.bhFormulaKey))]"))await add('IV 黑洞·具体属性',key,"ogInspectBlackholeItem("+JSON.stringify(key)+")");
for(let i=1;i<=2;i++)for(let j=0;j<12;j++)await add('IV 黑洞·暗黑研究 '+i,String(j),"ogInspectBlackholeResearch("+i+","+j+")");
assert(await ev("OGNovaFormulas.references().length===2&&!OGNovaFormulas.references().some(b=>b.lines.includes(OGOrbitalFormulas.timeFlowLines()[0]))&&OGNovaFormulas.references()[1].lines.some(x=>x.includes(t('OF_SIM_FLOW')))&&!ogBlackholeFormulaGroups().find(g=>g.id==='1').get()[0].lines.includes(OGOrbitalFormulas.timeFlowLines()[0])"));
for(const lang of ['en','ja']){
 await ev("document.querySelector('#language').value='"+lang+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 for(const [era,id] of [['I','orbCommonFormula'],['I','orbEnergyFormula'],['III','snCoreFormula'],['III','snRecordFormula'],['III','element:Si'],['III','anomaly:7'],['IV','1'],['IV','2'],['IV','item:trial:4']]){
  await ev("OGFormulaPrefab.open('"+era+"','"+id+"')");let v=await readCurrent();assert.equal(v.errors,0,lang+era+id);
 }
}
for(const entry of catalog.filter(x=>x.section.startsWith('I '))){assert(!entry.lines.some(v=>/已生效|未生效|当前挑战|已完成/.test(v)),entry.id)}
if(process.env.OG_WRITE_FORMULA_CATALOG){
 const file=p.resolve('doc/FORMULA-CATALOG-I-IV.md');
 let out='# I–IV 公式目录（由当前网页公式组件导出）\n\n此目录由 test/web-formula-audit.cjs 从网页实际公式组件导出，不是游戏源码或全部公式已证实的声明。候选、未接入和缺失项目见 [公式核对报告](FORMULA-AUDIT-I-IV.md)。\n\n';
 let last='';for(const x of catalog){
  if(x.section!==last){out+='## '+x.section+'\n\n';last=x.section}
  out+='### '+x.id+' · '+x.title.join(' / ')+'\n\n';
  if(x.desc.some(Boolean))out+=x.desc.filter(Boolean).join('；')+'\n\n';
  if(x.lines.length)out+=x.lines.map(v=>'$$\n'+v+'\n$$').join('\n\n')+'\n\n';else if(!x.related?.length)out+='无数值公式（定性效果、解锁条件或证据缺失）。\n\n';
  if(x.related?.length)out+='相关公式：'+x.related.map(([ref,label,path])=>path+' ('+ref+')').join('；')+'\n\n';
  if(x.notes.length)out+='研究说明：'+x.notes.join('；')+'\n\n';
 }
 fs.writeFileSync(file,'{% raw %}\n'+out.trimEnd()+'\n{% endraw %}\n','utf8');
}
assert.deepEqual(errors,[]);
console.log('formula catalog entries',catalog.length,'equations',catalog.reduce((s,x)=>s+x.lines.length,0),'shared time flow and three locales OK');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
