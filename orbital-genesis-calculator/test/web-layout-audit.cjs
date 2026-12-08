const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19521','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19521/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);




await ev("document.querySelector('#language').value='zh';document.querySelector('#language').dispatchEvent(new Event('change'));document.querySelector('.app-nav [data-view-target=orbital]').click();OGFormulaPrefab.openSection('automation')");
for(const width of [850,550,360]){
 await ev("(()=>{const el=document.querySelector('#ogFormulaPopup');el.style.maxWidth='none';el.style.maxHeight='none';el.style.width='"+width+"px';el.style.left='20px';el.style.top='20px';el.style.height='590px'})()");
 await wait(150);
 const measurements=[];
 for(const section of ['automation','simulation','formula']){
  await ev("document.querySelector('[data-section="+section+"]').click()");
  await wait(100);
  const q=await ev("(()=>{const pane=document.querySelector('.og-control-pane:not([hidden])'),r=pane.getBoundingClientRect(),child=pane.querySelector('.og-unified-automation,.og-unified-simulator')||pane.querySelector('.og-popup-pages'),st=getComputedStyle(child),tabs=child.querySelector('.og-mode-switch'),ts=tabs&&getComputedStyle(tabs);return {width:r.width,client:pane.clientWidth,scroll:pane.scrollWidth,content:child.getBoundingClientRect().width,border:st.borderTopWidth,padding:st.paddingLeft,bg:st.backgroundColor,shadow:st.boxShadow,tabBorder:ts?.borderTopWidth,tabPad:ts?.paddingLeft,tabBg:ts?.backgroundColor,tabX:child.getBoundingClientRect().left-r.left}})()");
  console.log(width,section,q);measurements.push(q);
  assert(q.scroll<=q.client+2,JSON.stringify(q));
  if(section!=='formula'){assert(q.border==='0px'&&q.padding==='0px'&&q.shadow==='none'&&q.tabBorder==='0px'&&q.tabPad==='0px');}
 }
 assert(Math.max(...measurements.map(x=>x.width))-Math.min(...measurements.map(x=>x.width))<1);assert(Math.abs(measurements[0].width-(width-34))<2);assert(Math.max(...measurements.map(x=>x.content))-Math.min(...measurements.map(x=>x.content))<2);
}
await ev("document.querySelector('#ogFormulaPopup').style.width='850px';document.querySelector('#ogFormulaPopup').style.height='590px';document.querySelector('[data-section=automation]').click()");
for(const [view,label] of [['orbital','I&II'],['supernova','III'],['blackhole','IV'],['multiverse','VII'],['freeze','VIII']]){
 await ev("document.querySelector('[data-quick-view="+view+"]').click()");
 assert(await ev("!document.querySelector('[data-view="+view+"]').hidden&&document.querySelector('[data-quick-view="+view+"]').classList.contains('active')&&!document.querySelector('#ogFormulaPopup').hidden&&document.querySelector('[data-section=automation]').classList.contains('active')"));
}
await ev("document.querySelector('[data-quick-view=blackhole]').click();document.querySelector('[data-section=formula]').click();document.querySelector('[data-bh-node=\"1:4\"]').click()");
assert(await ev("!document.querySelector('#bhRoot').textContent.match(/待验证|待核实|拟合|待验|尚未|仅展示/)&&document.querySelector('#ogFormulaPopup [data-pocket-formula=\"IV|research:1:4\"] .og-named-equation').dataset.tex.includes(t('BH_UI_SINGULARITY'))&&!document.querySelector('#ogFormulaPopup .og-formula-evidence')"));
await ev("document.querySelector('[data-bh-node=\"1:11\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup h3').textContent===t('BH_R1_11')&&!document.querySelector('#bhRoot').textContent.includes('尚未确认')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
await ev("document.querySelector('[data-bh-inspect=\"1\"]').click()");
assert(await ev("document.querySelector('#ogFormulaPopup [data-pocket-formula] .og-named-equation')&&!document.querySelector('#ogFormulaPopup .katex-error')"));
for(const locale of ['en','ja','zh']){
 await ev("document.querySelector('#language').value='"+locale+"';document.querySelector('#language').dispatchEvent(new Event('change'))");
 assert(await ev("!document.querySelector('#bhRoot').textContent.match(/待验证|待核实|拟合|待验|尚未|unverified|not yet verified|provisional|candidate fit|未検証|未確認|近似モデル/i)&&!document.querySelector('#ogFormulaPopup .katex-error')"));
}

await ev("document.querySelector('#ogFormulaPopup').style.width='850px';document.querySelector('#ogFormulaPopup').style.height='590px';document.querySelector('#ogFormulaPopup').style.left='20px';document.querySelector('#ogFormulaPopup').style.top='20px'");
const dir=p.resolve('research/video-evidence/ui-layout-dec05');if(process.env.OG_CAPTURE_UI)fs.mkdirSync(dir,{recursive:true});
if(process.env.OG_CAPTURE_UI)for(const section of ['automation','simulation','formula']){
 await ev("OGFormulaPrefab.openSection('"+section+"')");
 await wait(100);
 const r=await ev("(()=>{const r=document.querySelector('#ogFormulaPopup').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()");
 const png=await c('Page.captureScreenshot',{format:'png',clip:r,fromSurface:true});fs.writeFileSync(p.join(dir,section+'.png'),Buffer.from(png.data,'base64'));
}
await ev("OGFormulaPrefab.openSection('automation');document.querySelector('#ogFormulaPopup').style.height='320px'");
await wait(200);
const compact=await ev("({compact:document.querySelector('#ogFormulaPopup').classList.contains('og-compact'),height:document.querySelector('.og-control-pane:not([hidden])').clientHeight})");
console.log('compact',compact);assert(compact.compact&&compact.height>=80);
await ev("OGFormulaPrefab.close()");
for(const view of await ev("[...document.querySelectorAll('.app-nav [data-view-target]')].map(e=>e.dataset.viewTarget)")){
 await ev("document.querySelector('.app-nav [data-view-target="+view+"]').click()");
 await wait(120);
 const q=await ev("({viewport:innerWidth,document:document.documentElement.scrollWidth})");console.log('desktop',view,q);assert(q.document<=q.viewport+1);
}
await c('Emulation.setDeviceMetricsOverride',{width:400,height:850,deviceScaleFactor:1,mobile:true});await wait(200);
for(const section of ['automation','simulation','formula']){
 await ev("OGFormulaPrefab.openSection('"+section+"')");
 await wait(100);
 assert(await ev("document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('.og-control-pane:not([hidden])').scrollWidth<=document.querySelector('.og-control-pane:not([hidden])').clientWidth+1"));
}
await ev("document.querySelector('[data-quick-view=orbital]').click()");
assert(await ev("!document.querySelector('#view-orbital').hidden&&document.querySelector('#ogFormulaPopup').hidden"));
for(const view of await ev("[...document.querySelectorAll('.app-nav [data-view-target]')].map(e=>e.dataset.viewTarget)")){
 await ev("document.querySelector('.app-nav [data-view-target="+view+"]').click()");
 await wait(120);
 const q=await ev("({viewport:innerWidth,document:document.documentElement.scrollWidth})");console.log('mobile',view,q);assert(q.document<=q.viewport+1);
}
assert.deepEqual(errors,[]);console.log('flat workspace, shared widths, quick navigation, IV evidence separation and mobile OK');
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});