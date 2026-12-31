const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19658','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19658/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);

await c('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
await ev("OGFormulaPrefab.open('combined','energy')");
await wait(250);
for(const [w,h] of [[710,650],[400,300],[520,400]]){
 await ev(`(()=>{const p=document.querySelector('#ogFormulaPopup');p.style.width='${w}px';p.style.height='${h}px'})()`);await wait(100);
 const result=await ev(`(()=>{const p=document.querySelector('#ogFormulaPopup');p.style.width='${w}px';p.style.height='${h}px';p.style.maxHeight='880px';p.style.maxWidth='1420px';const pane=p.querySelector('.og-control-formulas'),body=pane.querySelector('.og-popup-body');const scroll=p.classList.contains('og-compact')?p:pane;scroll.scrollTop=0;const a={height:scroll.clientHeight,scrollHeight:scroll.scrollHeight,overflow:getComputedStyle(scroll).overflowY,bodyHeight:body.clientHeight};scroll.scrollTop=scroll.scrollHeight;return {...a,scrollTop:scroll.scrollTop,bottom:scroll.getBoundingClientRect().bottom,bodyBottom:body.getBoundingClientRect().bottom}})()`);
 assert(result.height>=150&&result.bodyHeight>0&&result.scrollHeight>=result.height,JSON.stringify(result));
 if(result.scrollHeight>result.height){assert(result.overflow==='auto'&&result.scrollTop>0,JSON.stringify(result));assert(result.bodyBottom<=result.bottom+2,JSON.stringify(result))}
 console.log(w,h,result);
}

for(const section of ['automation','simulation']){
 await ev(`(()=>{OGFormulaPrefab.openSection('${section}');const p=document.querySelector('#ogFormulaPopup');p.style.height='300px'})()`);await wait(100);
 assert(await ev(`(()=>{const p=document.querySelector('#ogFormulaPopup'),body=p.querySelector('.og-control-${section}');return p.classList.contains('og-compact')&&getComputedStyle(p).overflowY==='auto'&&getComputedStyle(body).overflowY==='visible'})()`));
 await ev("document.querySelector('#ogFormulaPopup').style.height='650px'");await wait(100);
 assert(await ev(`(()=>{const p=document.querySelector('#ogFormulaPopup'),body=p.querySelector('.og-control-${section}');return !p.classList.contains('og-compact')&&getComputedStyle(p).overflowY==='hidden'&&getComputedStyle(body).overflowY==='auto'})()`));
}
assert.equal(errors.length,0);console.log('PASS pocket formulas scroll at three window sizes, other panes preserved');

}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});
