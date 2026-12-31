const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19647','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19647/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

const expected={
 zh:{countdown:['32分14秒','1天1时1分1秒','0秒','1分0秒','25分0秒','1时0分5秒'],duration:['10分钟','3分钟','4小时','1天2时'],elapsed:['4时25分','1天2时','4时5秒','0秒']},
 en:{countdown:['32m 14s','1d 1h 1m 1s','0s','1m 0s','25m 0s','1h 0m 5s'],duration:['10min','3min','4h','1d 2h'],elapsed:['4h 25m','1d 2h','4h 5s','0sec']},
 ja:{countdown:['32分14秒','1日1時1分1秒','0秒','1分0秒','25分0秒','1時0分5秒'],duration:['10分','3分','4時間','1日2時'],elapsed:['4時25分','1日2時','4時5秒','0秒']},
 ko:{countdown:['32분 14초','1일 1시간 1분 1초','0초','1분 0초','25분 0초','1시간 0분 5초'],duration:['10분','3분','4시간','1일 2시간'],elapsed:['4시간 25분','1일 2시간','4시간 5초','0초']}
};
for(const [code,values] of Object.entries(expected)){
 await ev("setLanguage("+JSON.stringify(code)+")");
 assert.deepEqual(await ev("[1934,90061,0,59.999,1500,3605].map(v=>OGTime.countdown(v))"),values.countdown);
 assert.deepEqual(await ev("[600,180,14400,93600].map(v=>OGTime.duration(v))"),values.duration);
 assert.deepEqual(await ev("[15900,93600,14405,0].map(v=>OGTime.duration(v))"),values.elapsed);
 const year={zh:['1年','1年2天4时25分','1年0天0时0分0秒'],en:['1yr','1yr 2d 4h 25m','1yr 0d 0h 0m 0s'],ja:['1年','1年2日4時25分','1年0日0時0分0秒'],ko:['1년','1년 2일 4시간 25분','1년 0일 0시간 0분 0초']}[code];
 assert.deepEqual(await ev("[OGTime.duration(31536000),OGTime.duration(31536000+2*86400+15900),OGTime.countdown(31536000)]"),year);
 assert.equal(await ev("OGTime.playback(86400)"),'1'+await ev("t('HIGH_RUNG_DAY')")+' 00:00:00.000');
 assert.equal(await ev("OGTime.duration(null)"),'—');
 assert.equal(await ev("OGTime.playback(67.89)"),'01:07.890');
}
await c('Emulation.setTimezoneOverride',{timezoneId:'Asia/Shanghai'});
assert.equal(await ev("OGTime.localDateTime(Date.UTC(2026,11,31,18,30,45))"),'2027-01-01 02:30:45');
await c('Emulation.setTimezoneOverride',{timezoneId:'America/Los_Angeles'});
assert.equal(await ev("OGTime.localDateTime(Date.UTC(2026,11,31,18,30,45))"),'2026-12-31 10:30:45');
await c('Emulation.setTimezoneOverride',{timezoneId:'Asia/Shanghai'});
await ev("setLanguage('en')");
await ev("document.querySelector('[data-view-target=multiverse]').click()");await wait(200);
const state=await ev("(()=>{const s=document.querySelector('.late-observatory-side');return {forecast:s.querySelector('.late-transient-schedule')?.textContent,detail:!!s.querySelector('.late-object-detail'),above:!!document.querySelector('.late-observatory-panel > .late-transient-schedule')}})()");
assert(state.detail&&state.forecast&&!state.above);assert(!state.forecast.includes('NaN'));assert(await ev("document.querySelector('.late-transient-schedule').textContent.includes(OGTime.duration(OGSourceObservation.data.transients.boostSec))"));
assert(await ev("!document.querySelector('.late-transient-forecast').open"));
assert(await ev("(()=>{const e=[...document.querySelectorAll('.late-transient-schedule .late-status')].find(x=>x.firstElementChild.dataset.i==='SOURCE_TRANSIENT_BOOST_DURATION');return e&&e.querySelector('strong').textContent.includes('10')})()"));
await ev("document.querySelector('.late-transient-forecast summary').click()");await wait(100);
assert(await ev("(()=>{const list=document.querySelectorAll('.late-transient-entry');return list.length===OGSourceObservation.transientSchedule(Date.now(),49).upcoming.filter(e=>e.start<Date.now()+86400000).length&&list.length>0})()"));
assert(await ev("(()=>{const now=Date.now(),rows=[...document.querySelectorAll('.late-transient-entry strong')],events=OGSourceObservation.transientSchedule(now,49).upcoming.filter(e=>e.start<now+86400000);return rows.every((el,i)=>el.textContent===t(events[i].nameKey)+' ×'+events[i].boost.toFixed(1))})()"));
assert(await ev("(()=>{const list=[...document.querySelectorAll('.late-transient-entry small')],now=Date.now(),events=OGSourceObservation.transientSchedule(now,49).upcoming.filter(e=>e.start<now+86400000);return list.length===events.length&&list.every((el,i)=>el.textContent===OGTime.localDateTime(events[i].start)&&el.title==='Asia/Shanghai')})()"));
await ev("document.querySelectorAll('#late-observatory > .late-tabs button')[1].click();document.querySelector('[data-probe-index=\"7\"]').click()");
assert(await ev("(()=>{const s=document.querySelector('.late-observatory-side .late-object-detail');return s.textContent.includes(t('LATE_PROBE_7'))&&!document.querySelector('.late-probe-selected')})()"));
await ev("document.querySelectorAll('#late-observatory > .late-tabs button')[0].click()");
assert(await ev("document.querySelector('.late-observatory-side .late-object-detail').textContent.includes(t('LATE_OBJECT_0_0'))"));
assert.deepEqual(await ev("[...document.querySelectorAll('.late-observatory-panel .late-rarity-legend .late-rarity')].map(x=>getComputedStyle(x).backgroundColor)"),['rgb(209, 217, 237)','rgb(107, 230, 204)','rgb(179, 140, 255)','rgb(255, 199, 92)']);
assert(await ev("!document.querySelector('.late-object-detail').textContent.includes(t('SOURCE_OBSERVATION_BASE_CHANCE'))"));

await ev("(()=>{const b=[...document.querySelectorAll('#view-multiverse .late-tabs button')].find(x=>x.textContent===t('LATE_CONSTANTS'));b.click();document.querySelector('.late-constant-columns [data-item=\"COMBO0\"]').click()})()");
assert(await ev("document.querySelector('.late-constant-detail .og-resource-value[data-resource=\"shards\"]').textContent==='100'"));
assert(await ev("!document.querySelector('.late-polish-rules').open"));
await ev("document.querySelector('.late-polish-rules summary').click()");
assert(await ev("document.querySelector('.late-polish-rules').open"));
assert.deepEqual(await ev("[...document.querySelectorAll('.late-polish-rules [data-resource=shards]')].map(e=>e.textContent)"),['45','30','15','80','120']);
assert.deepEqual(await ev("[...document.querySelectorAll('.late-polish-rules [data-resource=heat]')].map(e=>e.textContent)"),['4000','6000']);
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await ev("OGFormulaPrefab.open('combined','observation:chance')");await wait(100);
 assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|observation:chance\"]');return b&&b.querySelectorAll('.og-named-equation').length===4&&!b.querySelector('.katex-error')&&b.querySelector('[data-formula-target-key=\"combined|collection:observation\"]')})()"),locale);
}
await ev("document.querySelector('[data-view-target=genesis]').click()");
assert.deepEqual(await ev("[...document.querySelectorAll('.late-relic-legend .late-rarity')].map(x=>getComputedStyle(x).backgroundColor)"),['rgb(209, 217, 237)','rgb(122, 199, 255)','rgb(255, 199, 92)']);
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await ev("OGFormulaPrefab.open('combined','relic:offers')");await wait(100);
 assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\\\"combined|relic:offers\\\"]');return b&&b.querySelectorAll('.og-named-equation').length===20&&!b.querySelector('.katex-error')&&b.querySelector('[data-formula-target-key=\\\"combined|collection:relic-speed\\\"]')})()"),locale);
}
await ev("OGFormulaPrefab.open('combined','relic-mechanism')");await wait(100);
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|relic-mechanism\"]');return b&&!b.querySelector('.katex-error')&&b.querySelector('[data-formula-target-key=\"combined|collection:relic-max-level\"]')&&!b.querySelector('[data-formula-target-key=\"combined|relic:offers\"]')&&!b.querySelector('[data-formula-target-key=\"combined|relic:general\"]')&&b.textContent.includes(t('SOURCE_RELIC_WEIGHT'))})()"));
await ev("OGFormulaPrefab.open('combined','relic:discovery-cap')");await wait(100);
assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|relic:discovery-cap\"]');return b&&!b.querySelector('.katex-error')&&b.querySelector('[data-formula-target-key=\"VIII|heavy:Lv\"]')})()"));
await ev("document.querySelector('[data-view-target=events]').click()");
assert.deepEqual(await ev("[...document.querySelectorAll('[data-event-season]')].map(x=>x.dataset.eventSeason)"),['halloween','christmas']);
assert(await ev("(()=>{const p=document.querySelector('#winterEvents>.event-console-panel');return p.querySelector(':scope>.late-panel-head .late-kicker').textContent==='01'&&p.previousElementSibling.matches('.late-tabs')&&p.previousElementSibling.querySelectorAll('[data-event-season]').length===2&&p.querySelector(':scope>.late-tabs [data-event-season]')===null&&p.querySelector(':scope>.late-tabs')!==null})()"));
assert.deepEqual(await ev("[...document.querySelectorAll('[data-event-season]')].map(x=>x.textContent)"),await ev("['2026 '+t('HW_TITLE'),'2026 '+t('EV_CHRISTMAS')]"));
await ev("document.querySelector('[data-event-season=christmas]').click()");
assert.equal(await ev("getComputedStyle(document.querySelector('#view-events')).getPropertyValue('--late').trim()"),'#a8dbff');
await ev("document.querySelector('[data-winter-panel=scope]').click()");
assert.equal(await ev("document.querySelectorAll('[data-winter-object]').length"),12);
const selectedPalette=async selector=>ev(`(()=>{const e=document.querySelector('${selector}[aria-pressed=true]');const s=getComputedStyle(e);return {background:s.backgroundColor,border:s.borderColor,color:s.color,active:e.classList.contains('active')}})()`);
const scopePalette=await selectedPalette('[data-winter-object]');
assert.equal(scopePalette.active,false);assert.equal(scopePalette.border,'rgb(255, 219, 153)');

assert.equal(await ev("document.querySelectorAll('[data-sky-page]').length"),6);
for(const page of ['N','AUT','SPR','SUM','S','WIN']){
 await ev("document.querySelector('[data-sky-page="+page+"]').click()");
 assert(await ev("document.querySelectorAll('[data-sky-star]').length>0"));
}
assert.equal(await ev("safeStorage.getItem('og-events-sky-page')"),'WIN');
await ev("window.testRealNow=Date.now;Date.now=()=>Date.parse('2026-12-31T06:00:00Z');document.querySelector('[data-sky-page=WIN]').click()");
assert(await ev("!!document.querySelector('[data-santa-route]')&&!!document.querySelector('[data-santa-marker]')"));
const santaStart=await ev("document.querySelector('[data-santa-marker]').getAttribute('transform')");
await ev("Date.now=()=>Date.parse('2026-12-31T06:05:00Z')");await wait(1100);
assert.notEqual(await ev("document.querySelector('[data-santa-marker]').getAttribute('transform')"),santaStart);
await ev("Date.now=()=>Date.parse('2026-12-31T06:16:00Z');document.querySelector('[data-sky-page=WIN]').click()");
assert(await ev("!!document.querySelector('[data-santa-route]')&&!document.querySelector('[data-santa-marker]')"));
await ev("Date.now=window.testRealNow;delete window.testRealNow");

await ev("document.querySelector('[data-winter-object=ngc2237]').click()");
assert(await ev("document.querySelector('#winterEvents').textContent.includes(t('EV_FILTER'))"));
assert.equal(await ev("document.querySelectorAll('[data-event-point]').length"),1);
await ev("document.querySelector('[data-winter-object=hexagon]').click()");
assert.equal(await ev("document.querySelectorAll('[data-event-point]').length"),6);
await ev("document.querySelector('[data-winter-object=comet46p]').click()");
assert.equal(await ev("document.querySelectorAll('[data-event-point]').length"),3);
await ev("document.querySelector('[data-winter-panel=board]').click()");
await ev("document.querySelector('[data-event-tab=lights]').click()");
assert.equal(await ev("document.querySelectorAll('[data-light-string]').length"),10);
await ev("document.querySelector('[data-light-string=arm]').click()");
const boardPalette=await selectedPalette('[data-light-string]');assert.equal(boardPalette.border,'rgb(168, 219, 255)');assert.notEqual(boardPalette.border,scopePalette.border);
assert(await ev("document.querySelector('#winterEvents').textContent.includes(t('EV_PREVIOUS'))"));
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert(await ev("document.querySelector('#winterEvents').textContent.includes(t('EV_STRING_9'))"));
 await ev("OGFormulaPrefab.open('VIII','heavy:Lv')");await wait(100);
 assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\"VIII|heavy:Lv\"]');return b&&!b.querySelector('.katex-error')&&b.querySelectorAll('.og-named-equation').length>=2})()"),locale);
}
await ev("document.querySelector('[data-event-tab=ornaments]').click()");
assert.equal(await ev("document.querySelectorAll('[data-ornament-id]').length"),12);
assert.deepEqual(await selectedPalette('[data-ornament-id]'),boardPalette);
await ev("document.querySelector('[data-event-tab=santa]').click()");
assert.equal(await ev("document.querySelectorAll('[data-calendar-day]').length"),23);
assert.deepEqual(await selectedPalette('[data-calendar-day]'),boardPalette);
assert(await ev("!!document.querySelector('[data-santa-schedule]')"));
await ev("document.querySelector('[data-event-tab=lights]').click()");
await ev("document.querySelector('[data-event-season=halloween]').click()");
assert.equal(await ev("getComputedStyle(document.querySelector('#view-events')).getPropertyValue('--late').trim()"),'#ff8a2a');
assert.deepEqual(await ev("[...document.querySelectorAll('[data-event-tab]')].map(e=>e.dataset.eventTab)"),['board','sky','farm']);
await ev("document.querySelector('[data-event-tab=board]').click()");
assert.equal(await ev("document.querySelectorAll('[data-halloween-road]').length"),10);
assert(await ev("getComputedStyle(document.querySelector('[data-halloween-road]')).display==='flex'"));
assert.deepEqual(await ev("[...document.querySelectorAll('[data-halloween-shop]')].map(e=>e.dataset.halloweenShop)"),['bat','relic','ghost','corn','sweet','moon']);
assert.equal(await ev("document.querySelector('.ev-hw-daily-grid').children.length"),8);
assert.equal(await ev("safeStorage.getItem('og-events-season')"),'halloween');
await ev("document.querySelector('[data-event-tab=sky]').click()");
assert.equal(await ev("document.querySelectorAll('[data-halloween-object]').length"),8);
await ev("document.querySelector('[data-event-tab=farm]').click()");
assert.equal(await ev("document.querySelectorAll('[data-halloween-crop]').length"),11);
await ev("document.querySelector('[data-event-season=christmas]').click()");
assert.equal(await ev("document.querySelectorAll('[data-light-string]').length"),10);
await ev("document.querySelector('[data-event-season=halloween]').click()");
await ev("document.querySelector('[data-event-tab=farm]').click()");
await c('Page.reload');await wait(1000);
assert.equal(await ev("document.querySelector('[data-event-season][aria-selected=true]').dataset.eventSeason"),'halloween');
assert.equal(await ev("document.querySelector('[data-event-tab][aria-selected=true]').dataset.eventTab"),'farm');

await ev("document.querySelector('[data-view-target=freeze]').click()");
assert(await ev("(()=>{const e=document.querySelector('[data-crown-stage=\"1\"]');return [...e.querySelectorAll('.late-rule-line')].some(x=>x.firstElementChild.dataset.i==='SOURCE_CROWN_IGNITION_TIME'&&x.querySelector('b').textContent.length>4)})()"));
assert(await ev("(()=>{const c=[...document.querySelectorAll('.late-crown-stage')];return c.every(e=>{const r=e.querySelector('.late-crown-readout');return r.clientWidth>e.clientWidth*.8&&[...r.children].every(x=>x.clientHeight<55)})})()"));

await wait(100);
assert(await ev("(()=>{const e=document.querySelector('[data-crown-jet]');return e&&e.textContent.includes('30')&&e.textContent.includes('5%')&&e.textContent.includes('10%')&&!e.querySelector('.og-formula-trigger')})()"));
assert(await ev("(()=>{const e=document.querySelector('[data-crown-work=way]');const s=e.querySelector('select');s.value='6';s.dispatchEvent(new Event('change'));return s.options.length===6&&e.querySelector('.crown-level-result [data-resource=heat]').textContent==='6,834'})()"));
for(const locale of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'));OGFormulaPrefab.open('IX','crown-jet-mechanism')");
 await wait(100);
 assert(await ev("(()=>{const b=document.querySelector('#ogFormulaPopup [data-pocket-formula=\u0022combined|crown-jet-mechanism\u0022]');return b&&!b.querySelector('.katex-error')&&b.querySelectorAll('.og-named-equation').length===5})()"),locale);
}
assert.equal(errors.length,0);console.log('PASS observatory sidebar, shared probe detail, future countdown, purchase and polish UI, four-language formula');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
