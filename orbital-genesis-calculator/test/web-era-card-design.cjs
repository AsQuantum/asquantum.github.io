const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19684','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19684/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
for(const [width,height,mobile,padding,size] of [[1440,1000,false,'16px','18px'],[390,844,true,'12px','17px']]){
 await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 for(const [view,card,title] of [
 ['orbital','.og-orbit-section','.og-board-heading>h2'],
 ['orbital','.og-map-panel','.og-panel-title>h2'],
 ['supernova','.sn-milestones-panel','.sn-section-heading>h2'],
 ['blackhole','.bh-panel','.bh-heading h2'],
 ['genesis','.late-panel','.late-panel-head>h2'],
 ['multiverse','.late-panel','.late-panel-head>h2'],
 ['freeze','.late-panel:not(.late-eternity-panel):not(.late-rebirth-panel)','.late-panel-head>h2'],
 ['freeze','.late-eternity-panel','.late-superheavy-card>h3'],
 ['freeze','.late-rebirth-panel','.late-crown-stage>h3'],
 ['false-vacuum','.fv-console-panel','.late-panel-head>h2'],
 ['cosmic-web','.cw-console-panel','.late-panel-head>h2'],
 ['events','.event-console-panel','.late-panel-head>h2']
 ]){
 await ev("document.querySelector('[data-view-target="+view+"]').click()");
 const result=await ev(`(()=>{const card=document.querySelector('#view-${view} ${card}'),title=card?.querySelector('${title}');if(!card||!title)return null;const s=getComputedStyle(card),t=getComputedStyle(title);return {background:s.backgroundColor,image:s.backgroundImage,border:s.borderTopColor,radius:s.borderTopLeftRadius,padding:s.paddingTop,size:t.fontSize,weight:t.fontWeight,color:t.color,line:t.lineHeight,font:t.fontFamily,accent:s.getPropertyValue('--era-card-accent').trim()}})()`);
 console.log(width,view,card,JSON.stringify(result));
 assert(result,view+card);
 const {accent,...actual}=result;
 assert.equal(actual.background,'rgb(16, 15, 32)');assert.equal(actual.image,'none');assert.equal(actual.border,'rgb(44, 40, 62)');assert.equal(actual.radius,'12px');assert.equal(actual.padding,padding);assert.equal(actual.size,card==='.late-eternity-panel'||card==='.late-rebirth-panel'?'15px':size);assert.equal(actual.weight,'650');assert.equal(actual.color,'rgb(242, 239, 250)');
 if(card==='.late-eternity-panel')assert.equal(accent,'#c4a8e8');
 if(card==='.late-rebirth-panel')assert.equal(accent,'#ffc56b');
 }
}
assert.deepEqual(errors,[]);console.log('PASS shared era card desktop and mobile styles');
await c('DOM.enable');await c('CSS.enable');
const cases=[
 ['orbital','.og-upgrade-card','og-acquired','og-picked','rgb(115, 229, 239)'],
 ['supernova','.sn-anomaly','completed','picked','rgb(255, 171, 133)'],
 ['blackhole','.bh-node','owned','selected','rgb(188, 165, 247)']
];
let sharedSuccess;
for(const [view,selector,owned,selected,accent] of cases){
 await ev("document.querySelector('[data-view-target="+view+"]').click()");
 const actual=await ev(`(()=>{let e=document.querySelector('#view-${view} ${selector}.${owned}')||document.querySelector('#view-${view} ${selector}');e.id='era-state-probe';e.classList.remove('${selected}','active','locked');e.classList.add('${owned}');e.disabled=false;return e.className})()`);
 const root=(await c('DOM.getDocument')).root.nodeId;
 const nodeId=(await c('DOM.querySelector',{nodeId:root,selector:'#era-state-probe'})).nodeId;
 const read=()=>ev("(()=>{const e=document.querySelector('#era-state-probe'),s=getComputedStyle(e),a=getComputedStyle(document.createElement('span'));return {bg:s.backgroundColor,border:s.borderColor,outline:s.outlineColor,outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth}})()");
 await wait(300);const base=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
 await wait(300);const hover=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
 await ev("document.querySelector('#era-state-probe').classList.add('"+selected+"')");
 await wait(300);const picked=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
 await wait(300);const pickedHover=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
 console.log(view,actual,{base,hover,picked,pickedHover});
 assert.notEqual(base.bg,hover.bg);
 assert.equal(base.border,picked.border);assert.equal(hover.border,pickedHover.border);assert.equal(hover.border,"rgb(114, 230, 213)");
 if(sharedSuccess)assert.deepEqual([base.bg,base.border,hover.bg,hover.border],sharedSuccess);else sharedSuccess=[base.bg,base.border,hover.bg,hover.border];
 assert.equal(base.bg,picked.bg,'selected state must preserve owned fill');
 assert.equal(hover.bg,pickedHover.bg,'hover must preserve owned tint even when selected');
 assert.equal(picked.outline,accent);assert.equal(picked.outlineWidth,'2px');
 assert.equal(pickedHover.outline,accent);
 assert.notEqual(base.bg,'rgb(21, 52, 56)');
 await ev("document.querySelector('#era-state-probe').removeAttribute('id')");
}
assert.deepEqual(errors,[]);console.log('PASS completion, hover and selection remain independent');
for(const [view,selector,accent] of [
 ['genesis','.late-relic-item','rgb(233, 230, 221)'],
 ['multiverse','.late-object','rgb(87, 217, 140)'],
 ['multiverse','.late-catalog-category[data-catalog-category]','rgb(87, 217, 140)'],
 ['multiverse','.late-route-node','rgb(87, 217, 140)']
]){
 await ev("document.querySelector('[data-view-target="+view+"]').click()");
 const q='#view-'+view+' '+selector;
 await ev(`(()=>{const e=document.querySelector('${q}');e.click();e.id='era-selection-probe';return e.getAttribute('aria-pressed')})()`);
 await wait(300);
 const read=()=>ev("(()=>{const e=document.querySelector('#era-selection-probe'),s=getComputedStyle(e);return {pressed:e.getAttribute('aria-pressed'),border:s.borderTopColor,outline:s.outlineColor,background:s.backgroundColor}})()");
 const selected=await read();
 const root=(await c('DOM.getDocument')).root.nodeId;
 const nodeId=(await c('DOM.querySelector',{nodeId:root,selector:'#era-selection-probe'})).nodeId;
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
 await wait(300);const hover=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
 console.log(view,selector,selected,hover);
 assert.equal(selected.pressed,'true');assert.equal(selected.border,accent);assert.equal(selected.outline,accent);assert.deepEqual(selected,hover);
 await ev("document.querySelector('#era-selection-probe').removeAttribute('id')");
}
assert.deepEqual(errors,[]);console.log('PASS late era selection follows theme, not rarity or reward colors');
await ev("document.querySelector('[data-view-target=freeze]').click()");
const regions=await ev("['#freezeSection','#heavyElementSection','#crownStarSection'].map(q=>getComputedStyle(document.querySelector(q+' .view-index')).color)");
assert.deepEqual(regions,['rgb(167, 221, 255)','rgb(196, 168, 232)','rgb(255, 197, 107)']);
console.log('PASS separate VII/VIII/IX heading accents',regions);
await ev("document.querySelector('[data-view-target=false-vacuum]').click()");
for(const [width,height,mobile] of [[1440,1000,false],[390,844,true],[360,800,true]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
 for(const locale of ['zh','en','ja']){
  await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
  await wait(100);
  const result=await ev("(()=>{const host=document.querySelector('#falseVacuum'),cards=[...host.querySelectorAll('.fv-type,.fv-research-card,.fv-rewrite-card,.fv-valley')];return {w:document.documentElement.scrollWidth,v:innerWidth,heads:host.querySelectorAll('.fv-console-panel>.late-panel-head').length,cols:host.querySelectorAll('.fv-research-valley').length,counts:[...host.querySelectorAll('.fv-research-valley')].map(e=>e.querySelectorAll('.fv-research-card').length),overflow:cards.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),normal:cards.filter(e=>e.getAttribute('aria-pressed')!=='true').every(e=>getComputedStyle(e).backgroundColor==='rgb(25, 23, 42)'&&getComputedStyle(e).borderTopLeftRadius==='8px'),title:[...host.querySelectorAll('.fv-item-name,.fv-item-title>strong')].every(e=>getComputedStyle(e).color==='rgb(242, 239, 250)'&&getComputedStyle(e).fontWeight==='650'&&getComputedStyle(e).fontSize==='13px')}})()");
  console.log('X',width,locale,result);
  assert.equal(result.heads,1);assert.equal(result.cols,5);assert.deepEqual(result.counts,[1,2,3,3,3]);assert(result.w<=result.v+1);assert.deepEqual(result.overflow,[]);assert(result.normal);assert(result.title);
 }
}
for(const selector of ['.fv-type','.fv-research-card','.fv-rewrite-card']){
 await ev("document.querySelector('[data-fv-tab="+(selector==='.fv-research-card'?'research':'bubbles')+"]').click()");
 await ev(`(()=>{const e=document.querySelector('#falseVacuum ${selector}');e.click();e.id='fv-style-probe'})()`);
 await wait(300);
 const read=()=>ev("(()=>{const e=document.querySelector('#fv-style-probe'),s=getComputedStyle(e);return [e.getAttribute('aria-pressed'),s.borderTopColor,s.outlineColor,s.backgroundColor]})()");
 const selected=await read();
 const root=(await c('DOM.getDocument')).root.nodeId;
 const nodeId=(await c('DOM.querySelector',{nodeId:root,selector:'#fv-style-probe'})).nodeId;
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
 await wait(300);const hover=await read();
 await c('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]});
 assert.equal(selected[0],'true');assert.equal(selected[1],'rgb(117, 214, 205)');assert.equal(selected[2],selected[1]);assert.deepEqual(selected,hover);
 await ev("document.querySelector('#fv-style-probe').removeAttribute('id')");
}
assert.deepEqual(errors,[]);console.log('PASS X shared card hierarchy, five research valleys, responsive width, localization and inspection');
await ev("document.querySelector('[data-view-target=multiverse]').click();document.querySelector('.late-multi-panel .late-tabs button').click()");
const palette=await ev("(()=>{const colors=['#eca842','#c9a2e6','#e4d56d','#c8d5e3','#9edfb1','#78a3e9','#9ddfe2','#ec84d5'];return {colors:dbColors,rows:[...document.querySelectorAll('.late-distortion')].map(e=>e.style.getPropertyValue('--dist')),pairs:JSON.stringify(dbPairMembers)===JSON.stringify(OGLateEraData.comboPairs),plus:[...document.querySelectorAll('.late-dist-adjust[data-delta=\"1\"]')].map(e=>getComputedStyle(e).backgroundColor),minus:[...document.querySelectorAll('.late-dist-adjust[data-delta=\"-1\"]')].map(e=>getComputedStyle(e).backgroundColor)}})()");
assert.deepEqual(palette.colors,['#eca842','#c9a2e6','#e4d56d','#c8d5e3','#9edfb1','#78a3e9','#9ddfe2','#ec84d5']);assert.deepEqual(palette.rows,palette.colors);assert(palette.pairs);assert.equal(new Set(palette.plus).size,8);assert.equal(new Set(palette.minus).size,1);
await ev("document.querySelectorAll('.late-multi-panel .late-tabs button')[2].click()");
for(let i=0;i<8;i++){
 const result=await ev(`(()=>{const c=document.querySelector('[data-item=COMBO${i}]');c.click();const s=getComputedStyle(c),a=c.style.getPropertyValue('--reward-a'),b=c.style.getPropertyValue('--reward-b');return {a,b,expected:OGLateEraData.comboPairs[${i}].map(j=>dbColors[j]),gradient:s.backgroundImage,pressed:c.getAttribute('aria-pressed')}})()`);
 assert.deepEqual([result.a,result.b],result.expected);assert.equal(result.pressed,'true');assert(result.gradient.includes('linear-gradient'));console.log('VI pair',i,result.a,result.b);
}
await ev("document.querySelectorAll('.late-multi-panel .late-tabs button')[0].click();OGDistortionDraft.update({levels:[3,0,3,0,0,0,0,0]})");
const pair=await ev("(()=>{const e=document.querySelector('[data-selected-pair=\"0\"]'),c=document.querySelector('[data-eligible-combo=\"0\"]');return {pair:e?.style.getPropertyValue('--pair-a'),other:e?.style.getPropertyValue('--pair-b'),gradient:c&&getComputedStyle(c).backgroundImage}})()");
assert.equal(pair.pair,palette.colors[0]);assert.equal(pair.other,palette.colors[2]);assert(pair.gradient.includes('linear-gradient'));
console.log('PASS distortion palette, constant and pair gradients');
await ev("document.querySelectorAll('.late-multi-panel .late-tabs button')[2].click()");
for(const [width,mobile] of [[1440,false],[1024,false],[760,false],[390,true]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile});
 for(const lang of ['zh','en','ja']){
  await ev("document.querySelector('#language').value='"+lang+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
  await wait(150);
  const layout=await ev("(()=>{const cards=[...document.querySelectorAll('.late-constant-row')],rows=cards.map(e=>{const r=e.getBoundingClientRect(),t=e.querySelector('.late-reward-top').getBoundingClientRect(),s=e.querySelector('.late-reward-source-badges').getBoundingClientRect(),b=e.querySelector('.late-reward-body').getBoundingClientRect(),style=getComputedStyle(e),title=getComputedStyle(e.querySelector('.late-reward-constant-name'));return {y:r.y,h:r.height,head:t.height,source:s.y-r.y,body:b.y-r.y,tint:style.backgroundImage.includes('linear-gradient'),name:title.color,gradient:title.backgroundImage.includes('linear-gradient'),overflow:e.scrollWidth>e.clientWidth+1}});return {rows,overflow:document.documentElement.scrollWidth>innerWidth+1}})()");
  assert.equal(layout.rows.length,16);assert(!layout.overflow);assert(layout.rows.every(r=>!r.overflow&&r.tint));assert(layout.rows.slice(0,8).every(r=>r.name!=='rgb(242, 239, 250)'));assert(layout.rows.slice(8).every(r=>r.gradient));
  if(width>=851){const d=layout.rows.slice(0,8).map((r,i)=>[Math.abs(r.y-layout.rows[i+8].y),Math.abs(r.h-layout.rows[i+8].h),Math.abs(r.body-layout.rows[i+8].body),Math.abs(r.source-layout.rows[i+8].source)]);console.log('VI align',width,lang,d);assert(d.every(x=>x[0]<=1&&x[1]<=1&&x[2]<=1&&x[3]<=1));}
 }
}
console.log('PASS VI constant cards persistent palette, shared header alignment and responsive layout');
await ev("document.querySelectorAll('.late-multi-panel .late-tabs button')[0].click()");
for(const [width,mobile] of [[1440,false],[390,true]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile});
 for(const lang of ['zh','en','ja']){
  await ev("document.querySelector('#language').value='"+lang+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
  for(const levels of [[4,2,1,0,0,0,0,0],[4,0,4,0,0,0,4,0],[4,0,4,0,0,0,4,4]]){
   const result=await ev(`(()=>{const levels=${JSON.stringify(levels)};OGDistortionDraft.update({levels});const host=document.querySelector('.late-draft-scroll'),cards=[...host.querySelectorAll('[data-effect-distortion]')],pairs=[...host.querySelectorAll('[data-selected-pair]')],title=getComputedStyle(host.querySelector('.late-group-title')),expected=OGLateEraData.comboPairs.flatMap((m,j)=>m.every(k=>levels[k]>0)?[j]:[]);return {ids:cards.map(c=>+c.dataset.effectDistortion).sort((a,b)=>a-b),pairs:pairs.map(c=>+c.dataset.selectedPair),expected,expectedIds:[...expected.flatMap(j=>OGLateEraData.comboPairs[j]),...levels.flatMap((l,i)=>l&&!expected.some(j=>OGLateEraData.comboPairs[j].includes(i))?[i]:[])].sort((a,b)=>a-b),standalone:[...host.querySelectorAll('.late-dist-current-list > [data-effect-distortion]')].map(c=>+c.dataset.effectDistortion),order:[...host.querySelector('.late-dist-current-list').children].map(c=>c.hasAttribute('data-selected-pair')?'pair':'single'),gradients:pairs.every(c=>{const title=c.querySelector('.late-selected-pair-title'),t=getComputedStyle(title);return getComputedStyle(c).backgroundImage.includes('linear-gradient')&&t.backgroundImage.includes('linear-gradient')&&t.backgroundClip==='text'&&t.color==='rgba(0, 0, 0, 0)'&&title.getBoundingClientRect().width<c.getBoundingClientRect().width}),noIndividualRewards:!host.querySelector('.late-dist-reward-line'),values:cards.map(c=>c.querySelector('.late-reward-effect-value')?.textContent),borders:cards.map(c=>getComputedStyle(c).borderTopLeftRadius),title:[title.fontSize,title.color,title.fontWeight],overflow:host.scrollWidth>host.clientWidth+1,cardOverflow:cards.some(c=>c.scrollWidth>c.clientWidth+1),rewardCounts:[host.querySelectorAll('[data-eligible-constant]').length,host.querySelectorAll('[data-eligible-combo]').length],expectedRewards:[OGMultiverseSelection.rewards(levels).constants.length,OGMultiverseSelection.rewards(levels).combinations.length]}})()`);
   assert.deepEqual(result.ids,result.expectedIds);assert.deepEqual(result.pairs,result.expected);assert(result.gradients&&result.noIndividualRewards);assert.deepEqual(result.order,[...result.expected.map(()=> 'pair'),...result.standalone.map(()=> 'single')]);assert(result.values.every(Boolean));assert(result.borders.every(x=>x==='8px'));assert.equal(result.title[0],'12px');assert.equal(result.title[2],'600');assert.notEqual(result.title[1],'rgb(242, 239, 250)');assert(!result.overflow&&!result.cardOverflow);assert.deepEqual(result.rewardCounts,result.expectedRewards);
   console.log('VI draft',width,lang,levels.join(''),result.ids,result.pairs,result.values);
  }
 }
}
assert.deepEqual(errors,[]);console.log('PASS VI draft card hierarchy, overlapping pairs, reward counts and responsive layout');
await ev("document.querySelector('[data-view-target=genesis]').click()");
for(const [width,mobile] of [[1440,false],[390,true]]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile});
 for(const lang of ['zh','en','ja']){
  await ev("document.querySelector('#language').value='"+lang+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
  const r=await ev("(()=>{const p=document.querySelector('.late-relic-panel'),read=e=>{const s=getComputedStyle(e);return [s.color,s.fontSize,s.fontWeight]};return {titles:[...p.querySelectorAll('.late-relic-title')].map(read),sets:[...p.querySelectorAll('.late-relic-set-pick')].map(read),rewards:[...p.querySelectorAll('.late-relic-set-reward')].map(read),values:[...p.querySelectorAll('.late-relic-set-reward strong')].map(read),overflow:[...p.querySelectorAll('.late-relic-item,.late-relic-set-reward')].some(e=>e.scrollWidth>e.clientWidth+1)}})()");
  assert.equal(r.titles.length,48);assert.equal(r.sets.length,8);assert.equal(r.rewards.length,24);
  assert(r.titles.every(x=>x[0]==='rgb(201, 203, 215)'&&x[1]===(width<=750?'11px':'12px')&&x[2]==='550'));
  assert(r.sets.every(x=>['rgb(194, 197, 210)','rgb(201, 203, 215)'].includes(x[0])&&x[1]==='13px'));
  assert(r.rewards.every(x=>x[0]==='rgb(115, 220, 177)'&&x[1]==='12px'&&x[2]==='450'));
  assert(r.values.every(x=>x[0]==='rgb(115, 220, 177)'&&x[2]==='600'));assert(!r.overflow);
 }
}
console.log('PASS relic typography, green set rewards and responsive layout');
const rounding=await ev("(()=>{const r=OGRelicEffects;return [r.display(['x','pow',1.1],12,2),r.display(['x','reduction',0.9],12,2),r.display(['x','pow',1.1],12),r.value(['x','pow',1.1],12).amount,[...document.querySelectorAll('.late-relic-number')].every(e=>! /\\.\\d{3,}/.test(e.textContent))]})()");
assert.equal(rounding[0],'×3.14');assert.equal(rounding[1],'−71.76%');assert.equal(rounding[3],1.1**12);assert(rounding[4]);
console.log('PASS display-only relic rounding',rounding);









}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
