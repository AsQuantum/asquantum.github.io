const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19549','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19549/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);



await ev("document.querySelector('#simStartPreset').value='normal-full';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}))");
await wait(300);
assert.equal(await ev("OGSimulationSettings.nova().startPreset"),'normal-full');
assert(await ev("!!OGSimulationSettings.nova().lateProfile"));
const result=await ev(`new Promise((resolve,reject)=>{const p=OGSimulationSettings.nova(),a={...p,seconds:60,nextDistortions:[1,1,0,1,0,1,0,0],automation:{...p.automation,genesis:{genesis:true,repeat:true,freeze:false}}},r=OGForecastRunner('nova');if(!r.submit(a,x=>{r.cancel();const f=x.points.at(-1);resolve({rung:f.genesis.rung,mass:f.blackhole.mass,genesis:x.events.filter(e=>e.kind==='genesis'&&e.rung===49)})},e=>{r.cancel();reject(Error(e))}))reject(Error('worker unavailable'))})`);
assert(result.rung>=49,JSON.stringify(result));assert.deepEqual(result.genesis[0].nextDistortions,[1,1,0,1,0,1,0,0]);

const timing=await ev(`(()=>{const p=OGSimulationSettings.nova(),a={...p,seconds:2,automation:{...p.automation,genesis:{genesis:true,repeat:false,freeze:false}}},r=SupernovaModel.simulate(a);return {times:r.events.filter(e=>e.kind==='genesis').slice(0,20).map(e=>e.time),opts:{auto:p.automation.genesis,timeFlow:p.timeFlow},bonus:[...document.querySelectorAll('.late-bonus-row b')].map(x=>x.textContent),stage:[...document.querySelectorAll('.late-freeze-stage')].map(x=>x.classList.contains('is-current'))}})()`);
console.log('actual UI configuration timing',JSON.stringify(timing));
assert.equal(timing.times.length,20);assert(Math.abs(timing.times[19]-1)<1e-9);
assert.deepEqual(timing.stage,[true,false,false]);assert(timing.bonus.every(x=>x!=='—'));

await ev("for(const [k,v] of [['genesis',true],['repeat',true],['freeze',false]]){const b=document.querySelector('[data-genesis-auto-key='+k+']');if((b.getAttribute('aria-pressed')==='true')!==v)b.click()}ogNovaControls.speed(60);ogNovaControls.reset()");
for(let i=0;i<50;i++){if(await ev("ogNovaControls.getState().computedEnd>=6"))break;await wait(100)}
const pre=await ev("ogNovaControls.getState()");
await ev("ogNovaControls.play()");
await wait(500);
const playback=await ev("(()=>{const f=ogNovaControls.getFrame(),s=ogNovaControls.getState();ogNovaControls.pause();return {state:s,rung:f.genesis.rung}})()");
console.log('60x playback',JSON.stringify({pre,playback}));
assert(playback.rung>=20,JSON.stringify(playback));
assert.equal(playback.state.speed,60);
await ev("document.querySelector('#simStartPreset').value='normal-inherited';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}))");
assert.equal(await ev("document.querySelector('#simPriorRungField')"),null);
assert(await ev("(()=>{const o=OGSimulationSettings.nova(),f=OGGenesisRuntime.initial(o.lateProfile,o);return !Object.hasOwn(o,'priorRung')&&f.priorRung===OGGenesisBonuses.freezeRequiredRung(o.lateProfile.freeze)})()"));
assert.equal(await ev("document.querySelector('#lateDistPower')"),null);

await ev("document.querySelector('#freezeOptimalPower').value='100';document.querySelector('#freezeOptimalPower').dispatchEvent(new Event('input'))");
assert.equal(await ev("Number(document.querySelector('#daPower').value)"),100);
assert.equal(await ev("Number(document.querySelector('#daPower').min)"),32.6);
assert.equal(await ev("Number(document.querySelector('#freezeOptimalPower').min)"),32.6);
await ev("document.querySelector('#daPower').value='20';document.querySelector('#daPower').dispatchEvent(new Event('change'))");
assert.equal(await ev("OGDistortionDraft.snapshot().power"),32.6);
assert.equal(await ev("Number(document.querySelector('#freezeOptimalPower').value)"),32.6);
await ev("document.querySelector('#freezeOptimalPower').value='100';document.querySelector('#freezeOptimalPower').dispatchEvent(new Event('change'))");

await ev("document.querySelector('#freezeOptimalMax').value='65';document.querySelector('.late-optimal-freeze .late-action').click()");
for(let i=0;i<100;i++){if(await ev("document.querySelector('#freezeCalcPrimary').dataset.running==='false'"))break;await wait(100)}
assert.equal(await ev("document.querySelectorAll('.late-optimal-result tbody tr').length"),11);
assert.equal(await ev("document.querySelectorAll('.late-optimal-best').length"),1);
assert(await ev("document.querySelector('#lateVII').lastElementChild.classList.contains('late-optimal-freeze')"));
assert.equal(await ev("document.querySelectorAll('.late-optimal-chart svg g[data-rung]').length"),11);
assert.equal(await ev("document.querySelectorAll('.late-opt-chart-best-point').length"),1);
const bestRung=await ev("OGGenesisRuntime.optimizeFreeze({lateProfile:OGGenesisRuntime.profile(),power:100,maxRung:65,achievementMultiplier:OGSimulationSettings.common().achievementMultiplier}).best.rung");
assert.equal(await ev("document.querySelector('.late-opt-chart-best-point').parentElement.dataset.rung"),String(bestRung));
assert.equal(await ev("Number(document.querySelector('.late-optimal-best td').textContent)"),bestRung);
assert.equal(await ev("document.querySelectorAll('.late-optimal-freeze input[type=number]').length"),3);
assert.equal(await ev("document.querySelectorAll('.freeze-calc-actions .late-action').length"),2);
assert.equal(await ev("document.querySelector('#freezeCalcReset').disabled"),false);
assert.equal(await ev("document.querySelector('#highRungTarget').value"),'100');
assert(await ev("document.querySelector('#highRungTarget').parentElement.hidden"));
assert.equal(await ev("Number(document.querySelector('#freezeOptimalMax').max)"),100);
assert(await ev("!document.querySelector('#freezeOptimalMax').closest('[role=tabpanel]')"));
await ev("document.querySelector('[data-view-target=freeze]').click();document.querySelectorAll('.late-optimal-freeze [role=tab]')[1].click();document.querySelector('#highRungTarget').value='200';document.querySelector('#freezeCalcPrimary').click()");
for(let i=0;i<100;i++){if(await ev("document.querySelectorAll('.high-rung-table tbody tr').length>1"))break;await wait(100)}
assert(await ev("document.querySelectorAll('.high-rung-table tbody tr').length>1"));
assert.equal(await ev("document.querySelector('#highRungAutoScroll').getAttribute('aria-pressed')"),'true');
for(let i=0;i<100;i++){if(await ev("(()=>{const e=document.querySelector('.high-rung-scroll');return e.scrollHeight>e.clientHeight+10})()"))break;await wait(100)}
assert(await ev("(()=>{const e=document.querySelector('.high-rung-scroll');return e.scrollHeight>e.clientHeight+10&&Math.abs(e.scrollHeight-e.clientHeight-e.scrollTop)<2})()"));
await ev("document.querySelector('#highRungAutoScroll').click();document.querySelector('.high-rung-scroll').scrollTop=0");
await wait(400);
assert.equal(await ev("document.querySelector('.high-rung-scroll').scrollTop"),0);
await ev("document.querySelector('#highRungAutoScroll').click()");
assert(await ev("(()=>{const e=document.querySelector('.high-rung-scroll');return Math.abs(e.scrollHeight-e.clientHeight-e.scrollTop)<2})()"));

assert.equal(await ev("document.querySelectorAll('.high-rung-table thead th').length"),4);
assert.equal(await ev("document.querySelectorAll('.high-rung-chart svg path').length"),2);
assert.equal(await ev("document.querySelectorAll('.high-rung-chart svg g[data-rung]').length"),await ev("document.querySelectorAll('.high-rung-table tbody tr').length"));
await ev("document.querySelector('#freezeCalcPrimary').click()");
const count=await ev("document.querySelectorAll('.high-rung-table tbody tr').length");
await ev("globalThis.__savedHighRow=document.querySelector('.high-rung-table tbody tr');globalThis.__savedHighStat=document.querySelector('.high-rung-stats strong')");
await wait(400);assert.equal(await ev("document.querySelectorAll('.high-rung-table tbody tr').length"),count);
assert.equal(await ev("document.querySelector('#freezeCalcPrimary span').textContent"),await ev("t('HIGH_RUNG_RESUME')"));
await ev("document.querySelector('#freezeCalcPrimary').click()");
for(let i=0;i<100;i++){if(await ev("document.querySelectorAll('.high-rung-table tbody tr').length>"+count))break;await wait(100)}
assert(await ev("document.querySelectorAll('.high-rung-table tbody tr').length>"+count));
assert(await ev("__savedHighRow===document.querySelector('.high-rung-table tbody tr')&&__savedHighStat===document.querySelector('.high-rung-stats strong')"));
await ev("document.querySelectorAll('.late-optimal-freeze [role=tab]')[0].click()");
assert.equal(await ev("document.querySelector('#freezeCalcPrimary').dataset.running"),'false');
const pausedCount=await ev("document.querySelectorAll('.high-rung-table tbody tr').length");await wait(400);
assert.equal(await ev("document.querySelectorAll('.high-rung-table tbody tr').length"),pausedCount);
await ev("document.querySelectorAll('.late-optimal-freeze [role=tab]')[1].click()");
assert.equal(await ev("document.querySelector('#freezeCalcPrimary span').textContent"),await ev("t('HIGH_RUNG_RESUME')"));
await ev("document.querySelector('#freezeCalcReset').click()");
assert.equal(await ev("document.querySelectorAll('.high-rung-table tbody tr').length"),0);
assert.equal(await ev("document.querySelectorAll('.late-optimal-result tbody tr').length"),11);
await ev("document.querySelector('#highRungTarget').value='3';document.querySelector('#highRungTarget').dispatchEvent(new Event('input'));document.querySelector('#freezeCalcPrimary').click()");
for(let i=0;i<100;i++){if(await ev("document.querySelector('#freezeCalcPrimary').dataset.running==='false'"))break;await wait(100)}
assert.equal(await ev("document.querySelectorAll('.high-rung-table tbody tr').length"),4);
assert(await ev("document.querySelector('.high-rung-progress').textContent.includes(t('HIGH_RUNG_DONE'))"));
await ev("document.querySelectorAll('.late-optimal-freeze [role=tab]')[0].click()");
assert.equal(await ev("document.querySelector('#freezeOptimalMax').value"),'65');
assert(await ev("document.querySelector('#highRungTarget').parentElement.hidden"));
assert.equal(await ev("document.querySelectorAll('.late-optimal-result tbody tr').length"),11);



await ev("document.querySelector('#freezeOptimalMax').value='72';document.querySelector('#freezeOptimalMax').dispatchEvent(new Event('input'));document.querySelector('#highRungTarget').value='222';document.querySelector('#highRungTarget').dispatchEvent(new Event('input'))");
await c('Page.reload');await wait(1500);
assert.equal(await ev("document.querySelector('#freezeOptimalMax').value"),'72');
assert.equal(await ev("document.querySelector('#highRungTarget').value"),'222');
await ev("localStorage.setItem('og-sim-prior-rung','62')");
await c('Page.reload');await wait(1500);
assert.equal(await ev("document.querySelector('#simStartPreset').value"),'normal-inherited');
assert(await ev("(()=>{const o=OGSimulationSettings.nova(),f=OGGenesisRuntime.initial(o.lateProfile,o);return !Object.hasOwn(o,'priorRung')&&f.priorRung===OGGenesisBonuses.freezeRequiredRung(o.lateProfile.freeze)})()"));
assert.equal(await ev("document.querySelector('#simPriorRungField')"),null);
await ev("document.querySelector('#simStartPreset').value='normal-full';document.querySelector('#simStartPreset').dispatchEvent(new Event('change',{bubbles:true}))");
await c('Page.reload');await wait(1500);
assert.equal(await ev("document.querySelector('#simStartPreset').value"),'normal-full');
assert.equal(await ev("document.querySelector('#simPriorRungField')"),null);
assert(await ev("document.querySelector('#lateVII .late-freeze-panel [data-i=LATE_SIM_RECORDED_AT]')!==null"));
const rendered=await ev(`(()=>{const p=OGSimulationSettings.nova(),o={...p,seconds:160,automation:{...p.automation,genesis:{genesis:true,repeat:true,freeze:true}}},r=SupernovaModel.simulate(o),f=r.points.at(-1),old=OGSimulationSession;globalThis.OGSimulationSession={...old,frame:()=>f,state:()=>({started:true,cursor:r.elapsed})};document.dispatchEvent(new Event('og:simulation-frame'));const rows=[...document.querySelectorAll('#lateVII .late-freeze-panel tbody tr')].map(x=>x.cells.length);globalThis.OGSimulationSession={...old,frame:()=>r.points[0],state:()=>({started:true,cursor:0})};document.dispatchEvent(new Event('og:simulation-frame'));const empty=document.querySelector('#lateVII .late-freeze-panel tbody td')?.colSpan;globalThis.OGSimulationSession=old;document.dispatchEvent(new Event('og:simulation-frame'));return {count:f.totalFreezes,rows,empty}})()`);
assert(rendered.count>0,JSON.stringify(rendered));assert(rendered.rows.every(x=>x===6));assert.equal(rendered.empty,6);

const bound=await ev(`(()=>{const original=OGSimulationSession,base=SupernovaModel.simulate({...OGSimulationSettings.nova(),seconds:.05}).points.at(-1),f={...base,genesis:{...base.genesis,progress:.4,origin:1234}};globalThis.OGSimulationSession={...original,frame:()=>f,state:()=>({started:true,playing:true,cursor:1})};document.querySelector('[data-view-target=orbital]').click();ogProjectNova(f,1);OGFormulaPrefab.open('V');document.dispatchEvent(new Event('og:simulation-frame'));const result={dial:document.querySelector('.late-genesis-progress-dial').getAttribute('aria-valuenow'),bar:document.querySelector('.late-genesis-info .late-progress i').style.width,wallet:document.querySelector('#orbWalletOrigin').textContent,hud:document.querySelector('#ogHud-origin').textContent};globalThis.OGSimulationSession=original;OGFormulaPrefab.close();return result})()`);
assert.equal(bound.dial,'40');assert.equal(bound.bar,'40%');assert.equal(Number(bound.wallet.replaceAll(',','')),1234);assert.equal(Number(bound.hud.replaceAll(',','')),1234);

const direction=await ev(`(()=>{const old=OGSimulationSession,base=SupernovaModel.simulate({...OGSimulationSettings.nova(),seconds:0}).points.at(-1),dial=document.querySelector('.late-genesis-progress-dial'),bar=document.querySelector('.late-genesis-info .late-progress i');document.querySelector('[data-view-target=genesis]').click();let f;globalThis.OGSimulationSession={...old,frame:()=>f,state:()=>({started:true,playing:true,cursor:1})};function paint(progress,log,round){f={...base,totalGenesis:round,genesis:{...base.genesis,progress,peakGenesis:OGWide.from(log)}};document.dispatchEvent(new Event('og:simulation-frame'));return [getComputedStyle(dial).transitionDuration,getComputedStyle(bar).transitionDuration,bar.style.width]}const first=paint(.4,400,1),rise=paint(.7,700,1),fall=paint(.1,100,2),riseAgain=paint(.2,200,2),rewind=paint(.15,150,2);globalThis.OGSimulationSession=old;return {first,rise,fall,riseAgain,rewind}})()`);
assert.deepEqual(direction.rise,['0.12s','0.12s','70%']);assert.deepEqual(direction.fall,['0s','0s','10%']);assert.deepEqual(direction.riseAgain,['0.12s','0.12s','20%']);assert.deepEqual(direction.rewind,['0s','0s','15%']);
assert.deepEqual(errors,[]);console.log('PASS full-unlock settings, local worker Genesis, inherited preset and no duplicate power input',result.rung);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
