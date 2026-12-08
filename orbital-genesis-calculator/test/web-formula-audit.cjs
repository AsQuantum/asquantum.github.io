const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19528','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19528/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

// Audit the actual canonical tree, rather than the removed popup select menus.
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#ogFullControlTabs [data-full-section=formula]').click();OGFormulaPrefab.open('combined','energy')");
const catalog=[];
let count=0;
for(const locale of ['zh','en','ja']){
 await ev("document.querySelector('#language').value="+JSON.stringify(locale)+";document.querySelector('#language').dispatchEvent(new Event('change'))");
 const audit=await ev("OGFormulaPrefab.mainFormulaAudit()");
 for(const name of ['unreachableDefinitions','missingTargets','unresolved','errors','unregisteredAttachments','unreachableRegisteredDefinitions','unresolvedAliases','pocketMissing','currentMissing'])assert.deepEqual(audit[name],[],locale+' '+name);
 assert.equal(audit.directoryRoots,49);
 assert.equal(audit.definitions,audit.reachableFromDirectory);
 const keys=await ev("OGFormulaPrefab.mainFormulaKeys()");
 for(let i=0;i<keys.length;i+=24){
  const rows=await ev("(()=>{const known=new Set(OGFormulaPrefab.mainFormulaKeys()),locatable=new Set(OGFormulaPrefab.mainFormulaLocatableKeys());return "+JSON.stringify(keys.slice(i,i+24))+".map(key=>{if(!OGFormulaPrefab.inspectMainFormula(key))return {key,error:'cannot open'};const root=document.querySelector('#ogFullFormula [data-search-target]');if(root?.dataset.searchTarget!==key)return {key,error:'wrong target'};return {key,title:root.querySelector('h3')?.textContent,lines:[...root.querySelectorAll('.og-named-equation')].map(x=>x.dataset.tex),desc:[...root.querySelectorAll('.og-popup-description')].map(x=>x.textContent),links:[...root.querySelectorAll('[data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey),missingLinks:[...root.querySelectorAll('[data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey).filter(k=>!known.has(k)),nonLeafButtons:[...root.querySelectorAll('button[data-formula-target-key]')].map(x=>x.dataset.formulaTargetKey).filter(k=>!locatable.has(k)),mathErrors:[...root.querySelectorAll('.katex-error')].map(x=>x.title||x.textContent)};})})()");
  for(const row of rows){
   assert(!row.error,locale+' '+row.key+' '+row.error);
   assert(row.title,locale+' '+row.key+' missing title');
   assert.deepEqual(row.mathErrors,[],locale+' '+row.key);
   assert.deepEqual(row.missingLinks,[],locale+' '+row.key);
   assert.deepEqual(row.nonLeafButtons,[],locale+' '+row.key+' computed definition rendered as button');
   assert(row.lines.every(x=>!/(?:FLOW_|OF_|BH_F_|BH_R1_|SN_[A-Z_]+|OR_SOURCE_)[A-Z_]+/.test(x)),locale+' '+row.key+' untranslated formula');
   if(locale==='zh')catalog.push(row);
   count++;
  }
 }
 console.log('PASS canonical definitions',locale,keys.length);
}
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
for(const [era,group,key] of [
 ['I','orbEnergyFormula','combined|energy'],['I','orbCommonFormula','combined|orbit-mechanism'],['I','orbTimeFormula','combined|clock'],['I','orbRewardFormula','combined|dust'],['III','snCoreFormula','combined|cores'],['III','snRecordFormula','combined|cap'],['IV','1','combined|void-mechanism'],['IV','2','combined|void-mechanism'],['IV','currency','combined|dark'],['V','relic:general','combined|relic-mechanism'],['V','origin:reward','combined|origin'],['VI','shards','combined|shards'],['VIII','heavy:overview','combined|catalog:VIII:heavy'],['IX','crown:overview','combined|catalog:IX:crown']
]){
 await ev("OGFormulaPrefab.open("+JSON.stringify(era)+","+JSON.stringify(group)+")");
 assert.equal(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula]').dataset.pocketFormula"),key,era+' '+group);
}
assert.equal(await ev("document.querySelectorAll('#ogFormulaPopup .og-formula-index,#ogFormulaPopup [data-formula-menu]').length"),0);
if(process.env.OG_WRITE_FORMULA_CATALOG){
 let out='# 规范公式目录（由实际网页共享公式树导出）\n\n此目录由 test/web-formula-audit.cjs 从当前公式树导出。候选与未接入机制仍以模型文档为准。\n\n';
 for(const row of catalog.filter(x=>/^(I|II|III|IV)\|/.test(x.key)||x.key.startsWith('combined|'))){
  out+='### '+row.key+' · '+row.title+'\n\n';
  if(row.desc.length)out+=row.desc.join('；')+'\n\n';
  if(row.lines.length)out+=row.lines.map(v=>'$$\n'+v+'\n$$').join('\n\n')+'\n\n';
  if(row.links.length)out+='关联定义：'+[...new Set(row.links)].join('、')+'\n\n';
 }
 fs.mkdirSync(p.resolve('research/doc/engineering/generated'),{recursive:true});
 fs.writeFileSync(p.resolve('research/doc/engineering/generated/FORMULA-CATALOG-I-IV.md'),'{% raw %}\n'+out.trimEnd()+'\n{% endraw %}\n','utf8');
}
assert.deepEqual(errors,[]);
console.log('PASS',count,'canonical localized renders; legacy opens route to shared roots');

// Existing provider-level formula constraints (independent of the old UI).
assert(await ev("(()=>{const f=OGOrbitalFormulas,n=OGNovaFormulas,rows=Object.fromEntries(f.references().flatMap(b=>b.refs.map((id,i)=>[id,b.lines[i]]))),bh=Object.fromEntries(ogBlackholeFormulaGroups().filter(g=>!g.category&&g.id!=='current').flatMap(g=>g.get()).flatMap(b=>b.refs.map((id,i)=>[id,b.lines[i]])));return ['conj-energy','conj-speed','overdrive-factor','overdrive-charge'].every(id=>rows[id].includes(t('SN_A3'))&&rows[id].includes(t('SN_CHALLENGE_PARAMETER')))&&!rows['touch-energy'].includes(t('SN_A3'))&&rows['well-factor'].includes(t('SN_A0'))&&rows['orbit-limit'].includes(t('SN_A1'))&&rows['orbit-limit'].includes(starName(17))&&bh['bh-power'].includes(t('BH_TRIAL_4'))&&bh['bh-power'].includes('max(1,3+')&&bh['bh-mass-growth'].includes(t('BH_TRIAL_1'))&&n.anomaly(3)[0].endsWith('=0')&&n.anomaly(3).some(l=>l.includes(t('OF_OUTSIDE_CHALLENGE')))&&f.related('orbit-rate')[0].label===t('OR_FORMULA_TERMS_30')})()"));
assert(await ev("(()=>{const r=OGOrbitalFormulas.references();return r.length===6&&!r.some(b=>b.id==='orbPurchaseFormula')&&r.find(b=>b.id==='orbCommonFormula').refs.includes('tier-base')&&r.find(b=>b.id==='orbCommonFormula').refs.includes('tier-boost')&&!r.some(b=>b.refs.some(x=>/^(orbit-cost|cost-power|aluminium-price|cost-heavy-|well-cost|well-ratio|upgrade-cost)/.test(x)))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every(b=>b.refs.includes('orbit-cost')&&b.refs.includes('cost-power'))&&f.current({kind:'mechanic',index:'gravity'}).refs.includes('well-cost')&&Array.from({length:10},(_,i)=>f.current({kind:'upgrade',index:i})).every(b=>b.lines.some(x=>x.includes(t('OF_UPGRADE_COST'))))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas.timeFlowLines(),g=OGOrbitalFormulas.references();return !f[0].includes(t('OR_FORMULA_TERMS_26'))&&f[1].includes(t('OF_SIM_FLOW'))&&f[1].includes(t('OR_FORMULA_TERMS_26'))&&g.find(b=>b.id==='orbTimeFormula').refs.includes('simulation-flow')})()"));
assert(await ev("(()=>{const b=OGOrbitalFormulas.references().find(x=>x.id==='orbTimeFormula');return b.lines.length===3&&b.lines[0].includes(t('BH_TRIAL_0'))&&b.lines[0].includes(t('BH_R1_3'))&&!b.lines[0].includes(t('FLOW_STAR'))&&!b.lines[0].includes(t('OR_FORMULA_TERMS_26'))})()"));
assert(await ev("(()=>{const r=OGOrbitalFormulas.references(),e=r.find(x=>x.id==='orbEnergyFormula');return e.lines.length===14&&e.refs.includes('nova-core-boost')&&e.refs.slice(0,2).join(',')==='total-rate,source-total'&&['ES_TIER','ES_STAR','ES_CONSTELLATION','ES_ACHIEVEMENT','ES_ORIGIN','ES_UPGRADE','ES_ELEMENT','ES_ANOMALY','ES_RESEARCH','ES_ACCRETION','ES_TRIAL','ES_DUST','ES_MASS'].every(k=>e.lines[1].includes(t(k)))&&r.every(x=>x.lines.every(l=>!['OR_SOURCE_REAL_RATE','OR_SOURCE_INTERNAL_RATE','OR_SOURCE_INTERNAL_CORE_RATE','OR_SOURCE_INTERNAL_SPARK_RATE','OR_SOURCE_INTERNAL_FREQUENCY','FLOW_BASE_OUTPUT'].some(k=>l.includes(t(k)))))})()"));
assert(await ev("(()=>{const r=OGOrbitalFormulas.references(),e=r.find(x=>x.id==='orbEnergyFormula'),o=r.find(x=>x.id==='orbCommonFormula');return e.lines[1].includes(t('SN_A4'))&&!e.refs.includes('energy-reward-exponent')&&!JSON.stringify(e.lines).includes(t('OF_BASE_DUST_EXP'))&&o.lines[o.refs.indexOf('tier-boost')].includes(t('OF_TIER_LEVEL'))&&!JSON.stringify(o.lines).includes(t('OF_TIER_SIZE'))&&!JSON.stringify(o.lines).includes(t('OF_BASE_TIER_BONUS'))&&o.refs.includes('tier-level')&&o.lines[o.refs.indexOf('tier-level')].includes('10')&&Array.from({length:8},(_,i)=>OGOrbitalFormulas.current({kind:'orbit',index:i})).every(b=>!b.lines.some(x=>x.includes(t('OF_TIER_LEVEL'))))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas,b=f.current({kind:'mechanic',index:'gravity'}),r=b.lines[b.refs.indexOf('well-ratio')],star=f.star(27).lines;return r.includes('10')&&r.includes(starName(27))&&r.includes(t('OR_FORMULA_TERMS_12'))&&!r.includes('cases')&&star[0].endsWith('=0.7')&&star[1].includes(t('OR_FORMULA_TERMS_12'))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every((b,i)=>b.lines.includes(f.costTex(i))&&b.refs.includes('orbit-cost')&&b.refs.includes('cost-power')&&!b.lines.some(l=>l.includes(t('OF_BASE_COST'))||l.includes(t('OF_COST_GROWTH'))))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas;return Array.from({length:8},(_,i)=>f.current({kind:'orbit',index:i})).every((b,i)=>b.lines.length===3&&b.refs.join(',')==='orbit-period,orbit-cost,cost-power'&&b.related.some(x=>x.ref==='orbit-frequency')&&b.production.index===i-1&&b.related.some(x=>x.ref==='outer-orbit-speed')===(i>=4))})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas,r=f.references(),g=f.current({kind:'mechanic',index:'gravity'});return !r.some(x=>x.id==='orbGravityFormula')&&g.related.map(x=>x.ref).join(',')==='well-factor,well-level-speed'&&['well-factor','well-level-speed'].every(ref=>OGFormulaPrefab.resolveReference(ref).group==='orbCommonFormula')})()"));
assert(await ev("(()=>{const g=OGOrbitalFormulas.references().find(x=>x.id==='orbTouchFormula');return g.lines.length===7&&!g.lines.some(x=>['OF_BASE_CORE_RATE','OF_MIN_TOUCH','OF_TOUCH_COEFFICIENT','OF_BASE_OVERDRIVE_CAP','OF_BASE_TOUCH_CHARGE','OF_BASE_DECAY'].some(k=>x.includes(t(k))))})()"));
assert(await ev("(()=>{const g=ogBlackholeFormulaGroups().filter(x=>!x.category&&x.id!=='current');return g.map(x=>x.id).join(',')==='1,2,currency'&&g.every(x=>x.get().every(b=>!b.refs.some(r=>['bh-progress','bh-segment','bh-peak','bh-mass-index'].includes(r))))&&g[0].title===t('BH_F_G1')&&g[2].get()[0].refs.includes('bh-horizon')})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas,n=OGNovaFormulas;return Array.from({length:10},(_,i)=>f.current({kind:'upgrade',index:i})).every(b=>b.related.length)&&Array.from({length:37},(_,i)=>f.star(i)).every(b=>b.related.length)&&f.constellationKeys.every(k=>f.constellation(k).related.length)&&OG_NOVA_ELEMENTS.filter(e=>e.formula).every(e=>n.detail('element',e.symbol).related.length)&&Array.from({length:8},(_,i)=>n.detail('anomaly',i)).every(b=>b.related.length)})()"));
assert(await ev("(()=>{const all=ogBlackholeFormulaGroups().filter(g=>g.id!=='current'),before=JSON.stringify(all.map(g=>g.get())),old=ogBlackHoleState;try{globalThis.ogBlackHoleState=()=>{throw Error('formula read live state')};return JSON.stringify(all.map(g=>g.get()))===before}finally{globalThis.ogBlackHoleState=old}})()"));
assert(await ev("(()=>{const f=OGOrbitalFormulas,g=f.current({kind:'mechanic',index:'gravity'}),c=f.current({kind:'mechanic',index:'conjunction'}),b=f.references().find(x=>x.id==='orbCommonFormula');return g.lines.length===2&&g.related.some(x=>x.ref==='well-level-speed')&&c.lines.length===0&&c.related.length===4&&b.lines[b.refs.indexOf('well-level-speed')].includes('0.06')&&!b.lines.some(x=>x.includes(t('OF_BASE_WELL_SPEED')))})()"));
assert(await ev("OGNovaFormulas.references().length===2&&!OGNovaFormulas.references().some(b=>b.lines.includes(OGOrbitalFormulas.timeFlowLines()[0]))&&OGNovaFormulas.references()[1].lines.some(x=>x.includes(t('OF_SIM_FLOW')))&&!ogBlackholeFormulaGroups().find(g=>g.id==='1').get()[0].lines.includes(OGOrbitalFormulas.timeFlowLines()[0])"));
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
