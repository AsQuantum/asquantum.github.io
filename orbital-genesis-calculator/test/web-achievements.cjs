const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19691','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19691/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
const data=await ev("(()=>{const d=OGAchievementData;return {coverage:d.coverage(),tiers:d.totals.map((_,i)=>d.items.filter(x=>x.tier===i+1).length),ids:new Set(d.items.map(x=>x.id)).size,unknown:d.items.filter(x=>x.reward===null).length,nav:[...document.querySelectorAll('.app-nav button')].map(x=>x.dataset.viewTarget)}})()");
assert.equal(data.coverage.total,284);assert.deepEqual(data.tiers,[23,22,23,22,194]);assert.equal(data.ids,284);assert.equal(data.unknown,0);assert.equal(data.coverage.complete,284);assert.equal(data.nav.indexOf('achievements')+1,data.nav.indexOf('orbital'));
console.log('Achievement coverage',data);
assert.equal(data.coverage.icons,284);assert.equal(data.coverage.iconsDetailed,284);
const catalogue=await ev("(()=>{const d=OGAchievementData;return {titles:new Set([...d.items,...d.mementos].filter(a=>a.reward.title).map(a=>a.reward.title)).size,orbit:d.items.filter(a=>a.reward.kind==='allOrbit').reduce((n,a)=>n*a.reward.value,1),styles:['tier','mono','gradient'].map(k=>d.items.filter(a=>a.iconStyle===k).length),none:d.items.filter(a=>a.reward.kind==='none').length}})()");
assert.equal(catalogue.titles,56);assert.equal(catalogue.orbit.toFixed(2),'952.18');assert.deepEqual(catalogue.styles,[90,111,83]);assert.equal(catalogue.none,4);
assert(await ev("OGAchievementData.items[46].icon==='star7rim'&&OGAchievementData.items[46].iconEvidence.second===29.45&&!OGAchievementData.items[46].iconReview"));

const shapes=await ev("(()=>{const d=OGAchievementData;return [d.items[74].icon,d.items[74].reward.value,d.items[74].condition,d.items[74].tier,d.items[74].evidence.source,d.items.slice(108,144).filter(a=>a.ex).length,d.items.every(a=>a.icon!==null)]})()");
assert.deepEqual(shapes,['star5',1.04,'抵达奇点10次',4,'image(20261208-144757).webp',5,true]);

assert(await ev("OGAchievementData.items.every(a=>!a.reviewName&&a.condition&&a.reward)"));
await ev("document.querySelector('[data-view-target=achievements]').click()");
assert.equal(await ev("document.querySelector('#view-achievements').hidden"),false);
assert.equal(await ev("document.querySelectorAll('#achievementCatalog .ach-card').length"),36);
assert(await ev("(()=>{const h=document.querySelector('#achievementCatalog');return !h.textContent.includes('280 / 284')&&h.querySelector('.ach-summary-multiplier strong').textContent==='×952.18'&&[...h.querySelectorAll('.ach-card')].every(b=>b.querySelector('svg').dataset.icon===OGAchievementData.items.find(a=>a.id===b.dataset.achievementId).icon)})()"));
const geometry=await ev("(()=>{const a=document.querySelector('[data-achievement-id=ach-002] svg'),b=document.querySelector('[data-achievement-id=ach-001] svg');return [a.querySelector('polygon').getAttribute('points').split(' ').length,b.querySelectorAll('polygon').length]})()");assert.deepEqual(geometry,[8,2]);
const corrected=await ev("(()=>{const h=document.querySelector('#achievementCatalog');const read=id=>{const svg=h.querySelector('[data-achievement-id='+id+'] svg');return [svg.dataset.icon,svg.querySelector('polygon').getAttribute('points').split(' ').length]};return [read('ach-022'),read('ach-034'),read('ach-012')]})()");
assert.deepEqual(corrected,[['star7ring',14],['star6ring',12],['star7',14]]);

// Seven-sided polygons and seven-point stars must never collapse to hexagons or squares.
await ev("(()=>{const h=document.querySelector('#achievementCatalog');for(let i=0;i<4;i++)h.querySelector('.ach-pager button:last-child').click()})()");
const geometry7=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),d=OGAchievementData;const points=name=>{const a=d.items.find(x=>x.name===name);return h.querySelector('[data-achievement-id='+a.id+'] svg polygon').getAttribute('points').split(' ').length};return [points('多元的旅人'),points('最初之光'),points('特质收藏家'),points('三十个天体')]})()");
assert.deepEqual(geometry7,[7,14,4,8]);
await ev("(()=>{const h=document.querySelector('#achievementCatalog');for(let i=0;i<4;i++)h.querySelector('.ach-pager button:first-child').click()})()");
const audit=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),d=OGAchievementData,seen=new Set(),bad=[];for(let p=0;p<8;p++){for(const b of h.querySelectorAll('.ach-card')){const a=d.items.find(x=>x.id===b.dataset.achievementId),svg=b.querySelector('svg');seen.add(a.id);if(svg.dataset.icon!==a.icon||svg.dataset.iconStyle!==a.iconStyle||!!svg.querySelector('linearGradient')!==(a.iconStyle==='gradient')||!svg.querySelector('polygon,path,ellipse,circle:nth-of-type(2)'))bad.push(a.id)}if(p<7)h.querySelector('.ach-pager button:last-child').click()}for(let p=0;p<7;p++)h.querySelector('.ach-pager button:first-child').click();return {seen:seen.size,bad}})()");assert.deepEqual(audit,{seen:284,bad:[]});
console.log('PASS all 284 SVGs, explicit colour styles, reward product and title count');

await ev("(()=>{const h=document.querySelector('#achievementCatalog');for(let i=0;i<4;i++)h.querySelector('.ach-pager button:first-child').click()})()");


await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
const detail=await ev("(()=>{const d=document.querySelector('#achievementCatalog .ach-detail'),a=d.querySelector('.ach-detail-heading').getBoundingClientRect(),b=d.querySelector('.ach-detail-fields').getBoundingClientRect(),c=d.querySelector('.ach-detail-content').getBoundingClientRect();return {left:a.left,right:b.left,width:c.width,condition:!!d.querySelector('.ach-detail-heading [data-field=ACH_CONDITION]'),reward:d.querySelector('[data-field=ACH_REWARD] strong').textContent,title:!!d.querySelector('[data-field=ACH_TITLE]')}})()");
assert(detail.right>detail.left&&detail.width<=861&&detail.condition);assert.equal(detail.reward,'所有轨道产出 ×1.01');assert(!detail.title);
await ev("document.querySelector('#achievementCatalog [data-achievement-id=ach-024]').click()");
assert.equal(await ev("document.querySelector('#achievementCatalog [data-field=ACH_TITLE] strong').textContent"),'见习观测者');
console.log('PASS compact achievement detail and optional titles');

await ev("document.querySelector('#achievementCatalog .ach-pager button:last-child').click()");
assert.equal(await ev("document.querySelector('#achievementCatalog .ach-card').dataset.achievementId"),'ach-037');
await ev("OGFormulaPrefab.open('A')");
 assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"combined|achievement-mechanism\"]')&&!document.querySelector('.ach-pocket-catalog')"));
 const tabs=await ev("[...document.querySelectorAll('#ogFormulaPopup [data-formula-page]')].map(x=>x.dataset.formulaPage)");
 assert.equal(tabs.indexOf('A')+1,tabs.indexOf('I'));
 await ev("document.querySelector('#achievementCatalog [data-achievement-id=ach-037]').click();document.querySelector('#ogFormulaPopup [data-formula-page=current]').click()");
 assert(await ev("!!document.querySelector('#ogFormulaPopup [data-pocket-formula=\"A|ach-037\"]')"));
await ev("document.querySelector('#ogFormulaPopup [data-formula-page=I]').click()");
assert.equal(await ev("!!document.querySelector('.ach-pocket-catalog')"),false);
await ev("OGFormulaPrefab.open('A')");
for(const [width,mobile] of [[1440,false],[390,true]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile});
 for(const language of ['zh','en','ja','ko']){
 await ev("document.querySelector('#language').value='"+language+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 await wait(100);
 const layout=await ev("(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('.ach-card')].some(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1),pocket:!!document.querySelector('#ogFormulaPopup [data-pocket-formula]')&&!document.querySelector('.ach-pocket-catalog')}))()");
 assert(layout.scroll<=layout.width+1);assert(!layout.overflow);assert(layout.pocket);
 }
}
await ev("[...document.querySelectorAll('#achievementCatalog .ach-controls button')].find(b=>b.textContent===t('ACH_MEMENTO')).click()");
const memorial=await ev("(()=>{const d=OGAchievementData,p=document.querySelector('#achievementCatalog');return {count:d.items.length,mem:d.mementos.length,excluded:d.mementos.every(a=>!a.countsTowardTotal&&a.ex&&a.observedAchieved&&a.reward.kind==='title'),cards:p.querySelectorAll('.ach-ex-card').length,icons:p.querySelectorAll('.ach-ex-card svg').length,pocket:document.querySelectorAll('.ach-pocket-catalog .ach-ex-card').length,alignment:d.items.find(a=>a.name==='一线连珠').reward.kind}})()");assert.deepEqual(memorial,{count:284,mem:3,excluded:true,cards:3,icons:3,pocket:0,alignment:'alignment'});
console.log('PASS separate mementos and shared SVG emblems');
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
const categories=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),d=OGAchievementData;const cat=id=>h.querySelector('[data-ach-category='+id+']').click();const ids=()=>[...h.querySelectorAll('.ach-card')].map(b=>b.dataset.achievementId);cat('title');const first=ids(),firstName=h.querySelector('.ach-name').textContent,clock=h.querySelectorAll('.ach-title-clock').length,detail=h.querySelector('.ach-source-name').textContent;h.querySelector('.ach-pager button:last-child').click();const second=ids(),pocket=document.querySelectorAll('.ach-pocket-catalog .ach-title-card').length,seasonal=h.querySelectorAll('.ach-season-grid .ach-card').length;cat('all');const all=ids();return {buttons:[...h.querySelectorAll('[data-ach-category]')].map(b=>b.dataset.achCategory),titles:first.length+second.length,unique:new Set([...first,...second]).size,firstName,clock,detail,pocket,seasonal,disjoint:all.every(id=>d.items.some(a=>a.id===id))&&[...first,...second].every(id=>id.startsWith('title-')),sources:d.titles.every(a=>[...d.items,...d.mementos].some(b=>b.id===a.sourceId&&b.reward.title===a.name)),mementos:d.mementos.length}})()");
assert.deepEqual(categories.buttons,['all','memento','title']);assert.equal(categories.titles,65);assert.equal(categories.unique,65);assert.equal(categories.firstName,'苍穹记录者');assert(categories.clock>0);assert.equal(categories.detail,'二百个天体');assert.equal(categories.pocket,0);assert.equal(categories.seasonal,9);assert(categories.disjoint&&categories.sources);assert.equal(categories.mementos,3);
console.log('PASS separate achievement, memento and title catalogues, original title order and glyphs');
await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'))");
const finalLayout=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),cat=id=>h.querySelector('[data-ach-category='+id+']').click(),heights=()=>[...h.querySelectorAll('.ach-card')].map(b=>b.getBoundingClientRect().height),header=()=>[...h.querySelectorAll('.ach-summary [data-ach-tier] .ach-summary-value')].map(b=>b.textContent);const a=heights(),stats=header();h.querySelectorAll('.ach-summary-tier')[1].click();const tier=h.querySelectorAll('.ach-card').length;cat('memento');const b=heights(),afterGrid=h.querySelector('.ach-grid').compareDocumentPosition(h.querySelector('.ach-memento-intro'))&Node.DOCUMENT_POSITION_FOLLOWING,stable=JSON.stringify(header())===JSON.stringify(stats);cat('title');const c=heights();h.querySelector('.ach-pager button:last-child').click();const seasonal=heights();h.querySelector('[data-achievement-id=title-season-01]').click();const seasonDetail=h.querySelector('.ach-condition-text').textContent;const clean=!h.querySelector('.ach-source,.ach-recording,.ach-stats')&&!h.textContent.includes('未确认')&&!h.textContent.includes('录像')&&!h.textContent.includes('录入');cat('all');return {stats,tier,stable,afterGrid:!!afterGrid,heights:[...new Set([...a,...b,...c,...seasonal])],seasonDetail,clean}})()");
assert.deepEqual(finalLayout.stats,['284','23','22','23','22','194']);assert.equal(finalLayout.tier,22);assert(finalLayout.stable&&finalLayout.afterGrid&&finalLayout.clean);assert.deepEqual(finalLayout.heights,[72]);assert.equal(finalLayout.seasonDetail,'季节活动中获得的称号。不计入数量。');
console.log('PASS fixed summary, tier navigation, identical card heights and seasonal titles');
const localized=await ev("(()=>{const d=OGAchievementData;return ['en','ja','ko'].map(l=>[Object.keys(d.localizedNames[l]).length,[...d.items,...d.mementos,...d.titles,...d.seasonalTitles].every(a=>!!d.localizedNames[l][a.id])])})()");
assert.deepEqual(localized,[[352,true],[352,true],[352,true]]);
const links=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),sel=()=>h.querySelector('.ach-card[aria-pressed=true]').dataset.achievementId,link=()=>h.querySelector('.ach-detail-link').click(),cat=id=>h.querySelector('[data-ach-category='+id+']').click();cat('all');h.querySelector('[data-achievement-id=ach-024]').click();link();const title=sel(),page=h.querySelector('.ach-pager span').textContent;link();const ach=sel();cat('memento');const memo=sel();link();const memTitle=sel();link();const backMemo=sel();cat('title');const ex=h.querySelector('.ach-title-card.ach-ex-card');const mark=ex.querySelector('.ach-ex-mark');const a=mark.getBoundingClientRect(),b=ex.getBoundingClientRect();const corner=getComputedStyle(mark).position==='absolute'&&a.top-b.top<10&&a.left-b.left<12;cat('all');return {title,page,ach,memo,memTitle,backMemo,corner}})()");
assert.equal(links.title,'title-ach-024');assert(links.page.startsWith('2 / 2'));assert.equal(links.ach,'ach-024');assert.equal(links.memo,'ach-memento-001');assert.equal(links.memTitle,'title-ach-memento-001');assert.equal(links.backMemo,links.memo);assert(links.corner);
await ev("OGFormulaPrefab.open('A')");
assert(await ev("getComputedStyle(document.querySelector('#ogFormulaPopup .og-formula-search')).display!=='none'"));
const searchLayout=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),s=h.querySelector('.ach-search'),p=h.querySelector('.ach-pager');return {placeholder:s.placeholder,width:s.getBoundingClientRect().width,pagerRight:p.getBoundingClientRect().left>=s.getBoundingClientRect().right,controls:s.parentElement===p.parentElement}})()");
assert.equal(searchLayout.placeholder,'搜索成就或称号');assert(searchLayout.width<=211&&searchLayout.pagerRight&&searchLayout.controls);
await ev("OGFormulaPrefab.close();window.__achSearch=document.querySelector('#achievementCatalog .ach-search');__achSearch.focus()");
await c('Input.imeSetComposition',{text:'chao',selectionStart:4,selectionEnd:4});
assert(await ev("document.activeElement===__achSearch&&__achSearch===document.querySelector('#achievementCatalog .ach-search')&&__achSearch.achComposing"));
await c('Input.imeSetComposition',{text:'超新星',selectionStart:3,selectionEnd:3});
await c('Input.insertText',{text:'超新星'});
await wait(100);
const ime=await ev("(()=>{const h=document.querySelector('#achievementCatalog');return {value:__achSearch.value,focus:document.activeElement===__achSearch,same:__achSearch===h.querySelector('.ach-search'),names:[...h.querySelectorAll('.ach-name')].map(x=>x.textContent),page:h.querySelector('.ach-pager span').textContent}})()");
assert.equal(ime.value,'超新星');assert(ime.focus&&ime.same&&ime.names.includes('超新星'));assert(ime.page.startsWith('1 /'));
await ev("document.querySelector('#achievementCatalog [data-ach-category=all]').click()");
for(const [l,expected] of [['en','First Spark'],['ja','最初の火花'],['ko','첫 불꽃']]){
 await ev("document.querySelector('#language').value='"+l+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert.equal(await ev("document.querySelector('#achievementCatalog .ach-name').textContent"),expected);
 const localizedPages=await ev("(()=>{const h=document.querySelector('#achievementCatalog'),d=OGAchievementData,seen=[];for(let p=0;p<8;p++){for(const b of h.querySelectorAll('.ach-card')){seen.push(b.querySelector('.ach-name').textContent===d.localizedNames[lang][b.dataset.achievementId])}if(p<7)h.querySelector('.ach-pager button:last-child').click()}h.querySelector('[data-ach-category=all]').click();return [seen.length,seen.every(Boolean)]})()");
 assert.deepEqual(localizedPages,[284,true]);
}
console.log('PASS EN/JA/KO catalogue, bidirectional links, corner EX, compact search and native IME composition');



await ev("OGFormulaPrefab.close()");
await ev("document.querySelector('[data-view-target=false-vacuum]').click()");
const currency=await ev("(()=>{return ['vacuumEnergy','vacuumCrystals','vacuumAsh'].map(id=>{const e=document.getElementById(id),s=getComputedStyle(e),b=getComputedStyle(e,'::before');return [s.color,b.content,b.maskImage.includes('data:image/svg+xml'),parseFloat(b.width)>0]})})()");
assert.deepEqual(currency,[['rgb(213, 225, 237)','""',true,true],['rgb(181, 221, 250)','""',true,true],['rgb(241, 212, 177)','""',true,true]]);
console.log('PASS X currency palette and glyphs');

assert.deepEqual(errors,[]);
console.log('PASS achievement database, navigation, pocket, language, responsive layout');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
