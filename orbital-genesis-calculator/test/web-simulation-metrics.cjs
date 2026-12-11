const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19537','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19537/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('[data-view-target=simulation]').click();ogNovaControls.window(.1);ogNovaControls.speed(1)");
for(let i=0;i<80;i++){if(await ev("document.querySelectorAll('#snChart polyline').length===6&&ogNovaControls.getState().computedEnd>=5.9"))break;await wait(50)}
const series=await ev("[...document.querySelectorAll('#snChartLegend button')].map(e=>[e.textContent,getComputedStyle(e).color])");
assert.equal(series.length,6);assert.deepEqual(series.at(-2),['暗物质','rgb(200, 165, 250)']);assert.deepEqual(series.at(-1),['起源','rgb(241, 241, 239)']);
assert.equal(await ev("document.querySelectorAll('#snChart polyline[stroke=\"#c8a5fa\"]').length"),1);
const palette=await ev("(()=>{const q=id=>getComputedStyle(document.getElementById(id)).color;return [q('orbRound'),q('snRecord'),q('bhSingularities'),q('orbWalletDust'),q('orbWalletCores'),q('bhDark')]})()");
assert.deepEqual(palette.slice(0,3),['rgb(239, 196, 119)','rgb(255, 173, 134)','rgb(200, 165, 250)']);
const metrics=await ev("(()=>{const d=document.querySelector('#snOutputs');return [...d.children].map(e=>[e.dataset.metric,getComputedStyle(e.querySelector('b')).color])})()");
const map=Object.fromEntries(metrics);
for(const [keys,color] of [[['STAR_DUST','OR_CUM_DUST','STAR_REWARD','OR_ROUND'],'rgb(239, 196, 119)'],[['SN_CORES','SN_EARNED_CORES','SN_CURRENT_REWARD','SN_NOVA_COUNT_LABEL'],'rgb(255, 173, 134)'],[['OR_DARK_MATTER','BH_TOTAL_DARK','BH_UI_MASS','BH_TOTAL_SINGULARITIES'],'rgb(200, 165, 250)']])for(const key of keys)assert.equal(map[key],color,key);
assert.equal(await ev("document.querySelector('[data-metric=BH_TOTAL_SINGULARITIES] span').textContent"),'累计奇点');
// Exact zero cards are hidden, including late-era counters and repeat levels.
assert.equal(await ev("[...document.querySelectorAll('#snOutputs [data-metric]')].filter(e=>e.querySelector('b').textContent==='0').every(e=>e.hidden&&getComputedStyle(e).display==='none')"),true);
// Check the nested origin field against a nonzero balance and a reset to zero,
// using the same renderer and switch. Cumulative origin must not be plotted.
await ev("(()=>{const r=document.createElement('div'),l=document.createElement('div');r.id='originChartTest';l.id='originLegendTest';document.body.append(r,l);globalThis.__originChart=OGTimelineChart(r,l,[['genesis.origin','#f1f1ef','LATE_ORIGIN']]);__originChart.draw([{time:0,genesis:{origin:0,totalOrigin:1000}},{time:1,genesis:{origin:99,totalOrigin:1000}},{time:2,genesis:{origin:0,totalOrigin:1000}}],2,0,()=>{})})()");
for(let i=0;i<80;i++){if(await ev("!!document.querySelector('#originChartTest polyline')"))break;await wait(30)}
assert.equal(await ev("document.querySelector('#originChartTest polyline').getAttribute('points')"),'60,225 510,35 960,225');
await ev("document.querySelector('#originLegendTest button').click()");
for(let i=0;i<80;i++){if(!await ev("!!document.querySelector('#originChartTest polyline')"))break;await wait(30)}
assert.equal(await ev("!!document.querySelector('#originChartTest polyline')"),false);
await ev("document.querySelector('#originChartTest').remove();document.querySelector('#originLegendTest').remove()");
// Wait until the whole forecast has finished, then watch the actual chart cursor.
await ev("globalThis.__chartX=[];globalThis.__chartWatch=new MutationObserver(()=>{const e=document.querySelector('#snChart svg [data-current-time]');if(e)__chartX.push([performance.now(),e.textContent])});__chartWatch.observe(document.querySelector('#snChart'),{subtree:true,attributes:true,characterData:true,childList:true});ogNovaControls.play()");
await wait(1100);
const cadence=await ev("(()=>{ogNovaControls.pause();__chartWatch.disconnect();return {unique:new Set(__chartX.map(x=>x[1])).size,frames:__chartX.length}})()");
assert.ok(cadence.unique>=20,JSON.stringify(cadence));
console.log('PASS dark matter chart, all 16 metric colors and smooth cursor',cadence);
// Inject a separate IV-local count; HUD must read the simulation lifetime total.
await ev("(()=>{const S=OGSimulationSession;const f={...S.frame(),totalSingularities:43,blackhole:{...OGBlackHole.defaults(),born:true,singularities:7}};S.register('metric-test',{getState:()=>({started:true,cursor:0}),getFrame:()=>f,play(){},pause(){},reset(){},seek(){}});S.select('metric-test');document.querySelector('[data-view-target=blackhole]').click();S.publish()})()");
assert.equal(await ev("document.querySelector('#bhSingularities').textContent"),'43');
assert.deepEqual(errors,[]);console.log('PASS cumulative singularity HUD');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
