const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),p=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');const wait=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{const profile=fs.mkdtempSync(p.join(os.tmpdir(),'og-test-'));const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19495','--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore',windowsHide:true});let ws;try{let a;for(let i=0;i<50;i++){try{a=await(await fetch('http://127.0.0.1:19495/json/list')).json();break}catch{await wait(200)}}ws=new WebSocket(a.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)};const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async(expression)=>{let r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};await c('Runtime.enable');await c('Page.enable');await c('Page.navigate',{url:pathToFileURL(p.resolve('index.html')).href});await wait(1500);
for(const [view,minutes,chart,timeline,reset] of [['orbital','snMinutes','snChart','snTimeline','snReset'],['supernova','snMinutes','snChart','snTimeline','snReset']]){
 await ev("OGFormulaPrefab.openSection('simulation');document.querySelector('[data-view-target="+view+"]').click();document.querySelector('#"+minutes+"').value=.1;document.querySelector('#"+minutes+"').dispatchEvent(new Event('change'))");
 for(let i=0;i<200&&!(await ev("Number(document.querySelector('#"+timeline+"').dataset.computedEnd)>=5900&&document.querySelector('#"+chart+" svg')"));i++)await wait(25);
 await ev("document.querySelector('#"+chart+"').scrollIntoView({block:'center',behavior:'instant'})");await wait(500);
 const r=await ev("(()=>{const r=document.querySelector('#"+chart+" svg').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()");
 const point=f=>({x:r.x+r.w*(.06+.9*f),y:r.y+r.h*.4});
 await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...point(.85)});
 const first=await ev("({cursor:Number(document.querySelector('#"+timeline+"').value),end:Number(document.querySelector('#"+timeline+"').max)})");
 console.log(view,r,first,await ev("document.elementFromPoint("+point(.85).x+","+point(.85).y+")?.outerHTML.slice(0,200)"));assert(first.cursor>=4950&&first.cursor<=5250);assert(Math.abs(first.end-first.cursor-6000)<10);
 await c('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,...point(.95)});
 await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,...point(.95)});
 // A drag may seek into a forecast that was invalidated by the preceding
 // cursor move. Wait for the new branch to settle, never import old frames.
 for(let i=0;i<200&&!(await ev("Number(document.querySelector('#"+timeline+"').value)>=5550"));i++)await wait(25);
 const final=await ev("({cursor:Number(document.querySelector('#"+timeline+"').value),end:Number(document.querySelector('#"+timeline+"').max)})");
 assert(final.cursor>=5550&&final.cursor<=5850,JSON.stringify(final));assert(final.end>=first.end&&final.end<=11900,JSON.stringify(final));
 console.log(view,first,final);
 await ev("document.querySelector('#"+reset+"').click()");
}
assert.deepEqual(errors,[]);
}finally{ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}})().catch(e=>{console.error(e);process.exitCode=1});