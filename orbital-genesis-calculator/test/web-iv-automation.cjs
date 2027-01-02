const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19456','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19456/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
await ev("document.querySelector('[data-view-target=simulation]').click();document.querySelector('#simAutoGameTab').click();document.querySelector('#simAutoBasicTab').click()");
assert.equal(await ev("document.querySelector('#orbGameAutoGrid').children.length"),10);
assert.equal(await ev("document.querySelector('#simInitialAutoGrid').children.length"),10);
assert.equal(await ev("document.querySelector('#orbGameAutoGrid [data-iv-auto-key]').dataset.ivAutoKey"),'singularity');
await ev("document.querySelector('#simAutoVoidTab').click()");
assert(await ev("document.querySelector('#simAutoBasicPanel').hidden&&!document.querySelector('#simAutoVoidPanel').hidden"));
assert.deepEqual(await ev("[...document.querySelectorAll('#simVoidAutoGrid [data-iv-auto-key]')].map(e=>e.dataset.ivAutoKey)"),['upgrades','research','burst','feed','trials']);
assert(await ev("[...document.querySelectorAll('[data-iv-auto-key]')].every(e=>e.dataset.gameUnlocked==='false')"));
const changes=await ev("(()=>{const keys=[...document.querySelectorAll('[data-iv-auto-key]')].map(e=>e.dataset.ivAutoKey);return keys.map(k=>{const q=()=>document.querySelector('[data-iv-auto-key='+k+']');const old=q().getAttribute('aria-pressed');q().click();return [k,old,q().getAttribute('aria-pressed')]})})()");
assert(changes.every(x=>x[1]!==x[2]));
const prefs=await ev("ogLowerAutomation().automation.blackhole");
for(const [k,,v] of changes)assert.equal(prefs[k],v==='true');
assert.equal(await ev("Object.hasOwn(ogLowerAutomation().automation.initial,'blackhole')"),false);
await ev("document.querySelector('#simAutoInitialTab').click()");
assert(await ev("document.querySelector('#simGameAutoPanel').hidden&&!document.querySelector('#simInitialAutoPanel').hidden"));
const initialToggle="document.querySelector('#simInitialAutoGrid [data-initial-auto-key=singularity]')";
assert.equal(await ev(initialToggle+".getAttribute('aria-pressed')"),'true');
assert.equal(await ev(initialToggle+".getAttribute('aria-label')"),await ev("t('SIM_FIRST_AUTO_SINGULARITY')"));
assert.equal(await ev(initialToggle+".dataset.gameUnlocked"),'false');
const firstLocks=await ev("(()=>{const f=OGSimulationSession.frame(),out=[];for(const available of [false,true,false]){ogProjectNova({...f,initialSingularityAvailable:available,blackhole:{...OGBlackHole.defaults(),born:false}},f.time);const b=document.querySelector('[data-initial-auto-key=singularity]');out.push(b.closest('.og-auto-box').querySelector('.og-auto-status').textContent)}ogProjectNova(f,f.time);return out})()");
assert.deepEqual(firstLocks,[await ev("t('SIM_INITIAL_LOCKED')"),await ev("t('SIM_INITIAL_UNLOCKED')"),await ev("t('SIM_INITIAL_LOCKED')")]);
const bhBuy="document.querySelector('[data-initial-auto-key=blackholeBuy]')";
assert.equal(await ev(bhBuy+".getAttribute('aria-pressed')"),'true');
const purchaseHandoff=await ev(`(()=>{const f=OGSimulationSession.frame(),out=[];for(const [born,mass,peak] of [[false,0,0],[true,0,0],[true,1,1],[true,1.5,1.5],[true,2,2],[true,.5,2]]){ogProjectNova({...f,blackhole:{...OGBlackHole.defaults(),born,mass,peak}},f.time);const q=k=>document.querySelector(k),b=q('[data-initial-auto-key=blackholeBuy]');out.push([b.closest('.og-auto-box').querySelector('.og-auto-status').textContent,b.dataset.gameUnlocked,q('[data-iv-auto-key=upgrades]').dataset.gameUnlocked,q('[data-iv-auto-key=research]').dataset.gameUnlocked])}ogProjectNova(f,f.time);return out})()`);
const locked=await ev("t('SIM_INITIAL_LOCKED')"),unlocked=await ev("t('SIM_INITIAL_UNLOCKED')"),taken=await ev("t('SIM_INITIAL_TAKEN_OVER')");
assert.deepEqual(purchaseHandoff,[[locked,'false','false','false'],[unlocked,'false','false','false'],[await ev("t('SIM_INITIAL_PARTIAL_TAKEOVER')"),'false','true','false'],[await ev("t('SIM_INITIAL_PARTIAL_TAKEOVER')"),'false','true','false'],[taken,'true','true','true'],[taken,'true','true','true']]);
await ev(bhBuy+".click()");assert.equal(await ev("ogLowerAutomation().automation.initial.blackholeBuy"),false);

const novaLocks=await ev("(()=>{const f=OGSimulationSession.frame(),out=[];for(const [record,reward,challenge] of [[0,0,null],[0,4,null],[0,0,null],[44,4,0],[45,0,null]]){ogProjectNova({...f,milestoneRecord:record,record,novaReward:reward,challenge},f.time);const b=document.querySelector('[data-initial-auto-key=nova]'),g=document.querySelector('[data-game-auto-key=nova]');out.push([b.closest('.og-auto-box').querySelector('.og-auto-status').classList.contains('is-locked'),b.dataset.gameUnlocked,g.dataset.gameUnlocked])}ogProjectNova(f,f.time);return out})()");
assert.deepEqual(novaLocks,[[true,'false','false'],[false,'false','false'],[true,'false','false'],[true,'false','false'],[true,'true','true']]);

// Verify the actual rendered initial/game handoff immediately after first singularity.
const handoff=await ev("(()=>{const f=OGSimulationSession.frame(),out=[];for(const [mass,peak] of [[0,0],[.9999,.9999],[1,1],[.5,1]]){ogProjectNova({...f,blackhole:{...OGBlackHole.defaults(),born:true,mass,peak}},f.time);out.push([...document.querySelectorAll('[data-initial-auto-key=singularity],[data-iv-auto-key=singularity]')].map(x=>x.dataset.gameUnlocked))}ogProjectNova(f,f.time);return out})()");
assert.deepEqual(handoff,[['true','true'],['true','true'],['true','true'],['true','true']]);

// The shared III automation display must distinguish each waiting reason and its own switch.
const novaStatuses=await ev("(()=>{const f=OGSimulationSession.frame(),b=()=>document.querySelector('[data-game-auto-key=nova]'),out=[];if(b().getAttribute('aria-pressed')!=='true')b().click();for(const code of [1,2,4,5,6,7,8,9,10,0]){ogProjectNova({...f,record:306,milestoneRecord:306,challenge:null,autoNovaHoldCode:code,blackhole:{...OGBlackHole.defaults(),born:code!==4}},f.time);out.push([b().closest('.og-auto-box').querySelector('.og-auto-status').textContent,t(code?'SN_HOLD_'+code:'OR_RUNNING')])}b().click();ogProjectNova({...f,record:306,milestoneRecord:306,challenge:null,autoNovaHoldCode:7,blackhole:{...OGBlackHole.defaults(),born:true}},f.time);out.push([b().closest('.og-auto-box').querySelector('.og-auto-status').textContent,t('OR_STOPPED')]);b().click();ogProjectNova(f,f.time);return out})()");
assert.ok(novaStatuses.every(([actual,expected])=>actual===expected),JSON.stringify(novaStatuses));
// Render genuine model frames for the four-stage table, not hand-written flags.
const tableUI=await ev(`(()=>{
 const S=OGSimulationSession,old=S.mode(),base=S.frame(),M=SupernovaModel,B=OGBlackHole,all=Array.from({length:8},(_,i)=>i),out=[];
 let frame=base;
 S.register('four-stage-ui',{getState:()=>({started:true,cursor:0}),getFrame:()=>frame,play(){},pause(){},reset(){},seek(){}});
 S.select('four-stage-ui');document.querySelector('[data-view-target=blackhole]').click();
 const nova=()=>document.querySelector('[data-game-auto-key=nova]'),sing=()=>document.querySelector('[data-iv-auto-key=singularity]'),status=b=>b.closest('.og-auto-box').querySelector('.og-auto-status').textContent;
 const set=(q,v)=>{if((q().getAttribute('aria-pressed')==='true')!==v)q().click()};
 const savedNova=nova().getAttribute('aria-pressed')==='true',savedSing=sing().getAttribute('aria-pressed')==='true';
 for(const stage of [1,2,3,4])for(const high of [false,true])for(const singOn of [false,true])for(const novaOn of [false,true]){
  set(nova,novaOn);set(sing,singOn);
  const seed=M.simulate({seconds:0,fromStart:true,blackholeEnabled:true}).points[0],energy=high?(stage===4?'1e400':Number.MAX_VALUE):1e100;
  const resume={...seed,record:274,milestoneRecord:274,cap:306,completedChallenges:stage===1?all.slice(0,7):all,energy,peak:energy,prePurchaseEnergy:energy,novaGameAge:300,blackhole:{...B.defaults(),born:stage>=3,singularities:stage>=3?1:0,followNovaCycle:stage>=3,novaSinceSingularity:stage>=3?1:0,research1:stage===4?[8]:[],dm:'1e100',singularityGameAge:1}};
  frame=M.simulate({resume,seconds:0,blackholeEnabled:true,gameNova:novaOn,automation:{blackhole:{singularity:singOn},initial:{singularity:false}}}).points[0];
  ogProjectNova(frame,0);S.publish();
  const hold=stage<=2?(high?4:0):stage===3?(high&&singOn?5:0):singOn?7:8;const expectedNova=!novaOn?'OR_STOPPED':hold?'SN_HOLD_'+hold:'OR_RUNNING';
  const recommendation=document.querySelector('.bh-singularity-action .og-reset-recommendation');
  out.push({stage,high,singOn,novaOn,nova:status(nova()),expectedNova:t(expectedNova),sing:status(sing()),expectedSing:stage<3?null:t(singOn?'OR_RUNNING':'OR_STOPPED'),unlocked:sing().dataset.gameUnlocked,recommended:!!recommendation&&!recommendation.hidden,expectedRecommended:stage<4&&high});
 }
 set(nova,savedNova);set(sing,savedSing);S.select(old);document.querySelector('[data-view-target=simulation]').click();ogProjectNova(base,base.time);return out;
})()`);
for(const x of tableUI){assert.equal(x.nova,x.expectedNova,JSON.stringify(x));if(x.expectedSing!==null)assert.equal(x.sing,x.expectedSing,JSON.stringify(x));assert.equal(x.unlocked,String(x.stage>=3),JSON.stringify(x));assert.equal(x.recommended,x.expectedRecommended,JSON.stringify(x));}
console.log('PASS 32 rendered four-stage combinations');


await ev(initialToggle+".click()");
assert.equal(await ev("ogLowerAutomation().automation.initial.singularity"),false);
// Actual rendered switch values must reach the live simulator, not just preferences.
const offFirst=await ev("(()=>{const o=OGSimulationSettings.nova(),M=SupernovaModel;const base=M.simulate({...o,seconds:0,blackholeEnabled:true,fromStart:true,universeMode:'primordial',startPreset:'primordial',lateProfile:null}).points[0];const seed={...base,energy:Number.MAX_VALUE,peak:Number.MAX_VALUE,prePurchaseEnergy:Number.MAX_VALUE,record:274,milestoneRecord:274,cap:274,completedChallenges:[0,1,2,3,4,5,6],blackhole:{...base.blackhole,born:false,singularityGameAge:10}};const cfg={...o,seconds:.05/o.timeFlow,resume:seed,blackholeEnabled:true,universeMode:'primordial',startPreset:'primordial',lateProfile:null,automation:{...o.automation,blackhole:{...o.automation.blackhole,singularity:true}}};const r=M.simulate(cfg);return {initial:cfg.automation.initial.singularity,game:cfg.automation.blackhole.singularity,first:r.events.some(e=>e.kind==='singularity')};})()");
assert.deepEqual(offFirst,{initial:false,game:true,first:false});

assert.equal(await ev("ogLowerAutomation().automation.initial.blackholeBuy"),false);
assert.equal(await ev(initialToggle+".closest('.og-auto-box').querySelector('.og-auto-status').textContent"),await ev("t('SIM_INITIAL_LOCKED')"));

assert.equal(await ev("ogLowerAutomation().automation.blackhole.singularity"),changes.find(x=>x[0]==='singularity')[2]==='true');

await ev("document.querySelector('#simAutoGameTab').click()");
await ev("safeStorage.setItem('og-bh-research-choices',JSON.stringify({0:5,1:7,2:8}))");
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{'0':5,'1':7});
await c('Page.reload');await wait(1200);await ev("document.querySelector('[data-view-target=simulation]').click()");
assert(await ev("!document.querySelector('#simAutoVoidPanel').hidden"));
assert.equal(await ev("ogLowerAutomation().automation.initial.singularity"),false);
assert.equal(await ev("ogLowerAutomation().automation.initial.blackholeBuy"),false);
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{'0':5,'1':7});
await ev("safeStorage.setItem('og-bh-research-choices','{}')");
assert.deepEqual(await ev("OGSimulationSettings.nova().researchChoices"),{});

for(const [k,,v] of changes)assert.equal(await ev("document.querySelector('[data-iv-auto-key="+k+"]').getAttribute('aria-pressed')"),v);
for(const code of ['en','zh','ja']){await ev("document.querySelector('#language').value='"+code+"';document.querySelector('#language').dispatchEvent(new Event('change'))");assert(await ev("[...document.querySelectorAll('#simAutoBasicTab,#simAutoVoidTab,#simVoidAutoGrid strong')].every(e=>e.textContent.trim()&&!e.textContent.startsWith('SIM_AUTO_'))"));}
await ev("document.querySelector('[data-view-target=blackhole]').click();document.querySelector('#bhAutomationOpen').click()");assert(await ev("!!document.querySelector('#ogFormulaPopup .og-unified-automation')&&!document.querySelector('#simAutoVoidPanel').hidden"));
// Publish synthetic shared frames; IV updates on each publication, not a 350ms timer.
const refresh=await ev("(()=>{const S=OGSimulationSession,old=S.mode(),f=S.frame();let frame={...f,energy:1e150,blackhole:{...OGBlackHole.defaults(),born:true,mass:100,peak:100,dm:'1000000',remaining:80}};let cursor=0;S.register('iv-render-test',{getState:()=>({started:true,cursor}),getFrame:()=>frame,play(){},pause(){},reset(){},seek(){}});S.select('iv-render-test');const q=j=>document.querySelector('[data-bh-node=\"1:'+j+'\"]');q(4).click();const before={locked:q(4).classList.contains('locked'),disabled:document.querySelector('[data-bh-action=\"buy:1:4\"]').disabled,links:document.querySelectorAll('.bh-research-chain .bh-linked').length};const stable=q(4),samples=[];for(let i=0;i<32;i++){cursor=i*.07;frame={...frame,blackhole:{...frame.blackhole,research1:[0],remaining:80-i*.2}};const t=performance.now();S.publish();samples.push(performance.now()-t);if(document.querySelector('#bhMainPanel .bh-dial-center strong').textContent!==(80-i*.2).toFixed(1)+'s')throw Error('IV frame did not refresh');}const after={locked:q(4).classList.contains('locked'),disabled:document.querySelector('[data-bh-action=\"buy:1:4\"]').disabled,same:stable===q(4),selected:q(4).classList.contains('selected')};samples.sort((a,b)=>a-b);S.select(old);return {before,after,p50:samples[16],p95:samples[30]}})()");
assert.deepEqual(refresh.before,{locked:true,disabled:true,links:8});
assert.deepEqual(refresh.after,{locked:false,disabled:false,same:true,selected:true});
console.log('IV shared frame refresh and research I UI',refresh);
// Exercise actual 60x IV playback with a deterministic active-phase seed and a
// precomputed rolling buffer. Compare the playback cursor AND mass, not UI text alone.
await ev("OGFormulaPrefab.close();document.querySelector('#simStartPreset').value='primordial';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}));ogNovaControls.speed(60);ogNovaControls.window(3)");
await wait(200);
const seedAt=await ev("(()=>{const C=ogNovaControls,M=SupernovaModel,B=OGBlackHole;const at=C.getState().computedEnd+10;let f=M.simulate({seconds:0,blackholeEnabled:true,fromStart:true}).points[0];f={...f,time:at,record:274,milestoneRecord:274,cap:50,completedChallenges:[],blackhole:{...B.defaults(),born:true,active:true,remaining:1000,phaseDuration:1000,singularities:1,mass:0,peak:0}};C.seek(at,[...C.getFrames(),f]);return at})()");
for(let i=0;i<120;i++){if(await ev("ogNovaControls.getState().computedEnd")>=seedAt+125)break;await wait(100)}
assert.ok(await ev("ogNovaControls.getState().computedEnd")>=seedAt+100,'IV forecast buffer prepared');
// UI publishes at a shared real-time cadence, independent of playback speed.
assert.equal(await ev("OGSimulationSession.UI_REFRESH_MS"),250);
await ev("ogNovaControls.speed(1);OGFormulaPrefab.openSection('simulation');globalThis.__uiTimes=[];globalThis.__hudTimes=[];globalThis.__frameWatch=()=>__uiTimes.push(performance.now());document.addEventListener('og:simulation-frame',__frameWatch);globalThis.__hudWatch=new MutationObserver(()=>__hudTimes.push(performance.now()));__hudWatch.observe(document.querySelector('#ogHudEnergy'),{childList:true,characterData:true,subtree:true});ogNovaControls.play()");
await wait(3200);
const cadence=await ev("(()=>{const gaps=a=>a.slice(4,-1).map((v,i)=>a[i+5]-v);const r={frames:gaps(__uiTimes),hud:gaps(__hudTimes),frameCount:__uiTimes.length,hudCount:__hudTimes.length};document.removeEventListener('og:simulation-frame',__frameWatch);__hudWatch.disconnect();ogNovaControls.pause();return r})()");
for(const gaps of [cadence.frames,cadence.hud]){assert.ok(gaps.length>=7,JSON.stringify(cadence));const mean=gaps.reduce((a,b)=>a+b,0)/gaps.length;assert.ok(Math.abs(mean-250)<25,JSON.stringify(cadence));console.log('1x UI mean interval',mean,'ms',gaps.length,'samples')}
console.log('1x shared frame / HUD counts',cadence.frameCount,cadence.hudCount);
await ev("OGFormulaPrefab.close();ogNovaControls.speed(60)");
const before=await ev("(()=>{const C=ogNovaControls;C.play();return {cursor:C.getState().cursor,mass:C.getFrame().blackhole.mass,wall:performance.now()}})()");
await wait(1100);
const after=await ev("(()=>{const C=ogNovaControls;C.pause();return {cursor:C.getState().cursor,mass:C.getFrame().blackhole.mass,wall:performance.now(),flow:C.getState().flow}})()");
const realSpeed=(after.cursor-before.cursor)/((after.wall-before.wall)/1000);
assert.ok(realSpeed>45&&realSpeed<75,JSON.stringify({before,after,realSpeed}));
const expectedMass=(after.cursor-before.cursor)*(.00021/Math.LN10)*3*await ev('OGSimulationSettings.common().timeFlow');assert.ok(Math.abs((after.mass-before.mass)-expectedMass)<.0001,JSON.stringify({before,after,expectedMass}));
console.log('IV buffered playback speed',realSpeed,'mass delta',after.mass-before.mass);
assert.deepEqual(errors,[]);console.log('IV game automation tabs, locks, preferences, initial separation and languages passed');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});