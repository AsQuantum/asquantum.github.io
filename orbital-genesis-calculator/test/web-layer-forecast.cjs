const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),http=require('node:http'),assert=require('node:assert/strict');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'og-layer-worker-'));
 const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=19561','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 const server=http.createServer((req,res)=>{try{const file=path.resolve('.'+new URL(req.url,'http://localhost').pathname);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});
 let ws;
 try{
  await new Promise(r=>server.listen(19562,'127.0.0.1',r));
  let list;for(let i=0;i<60;i++){try{list=await(await fetch('http://127.0.0.1:19561/json/list')).json();break}catch{await wait(150)}}
  ws=new WebSocket(list.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0,pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m.result);pending.delete(m.id)}};
  const call=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
  await call('Page.enable');
  for(const url of [pathToFileURL(path.resolve('index.html')).href,'http://127.0.0.1:19562/index.html']){
   await call('Page.navigate',{url});await wait(1000);
   for(const kind of ['orbital','nova']){
    const expression=`new Promise((resolve,reject)=>{
      const kind=${JSON.stringify(kind)},options={seconds:4,timeFlow:1,fromStart:true,autoChallenges:false,autoElements:false,autoStars:false};
      const expected=OGProgression.forecast(kind,options),runner=OGForecastRunner(kind);
      if(!runner.submit(options,r=>{runner.cancel();resolve(JSON.stringify(r)===JSON.stringify(expected))},e=>reject(Error(e))))reject(Error('worker unavailable'));
      })`;
    const result=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    assert.equal(result.result?.value,true,kind+' '+url+' '+JSON.stringify(result.exceptionDetails));
   }
   console.log('PASS shared worker/local exact parity',url.startsWith('file:')?'file/blob':'HTTP');
  }
 }finally{server.close();ws?.close();chrome.kill();await wait(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}
})().catch(e=>{console.error(e);process.exitCode=1});
