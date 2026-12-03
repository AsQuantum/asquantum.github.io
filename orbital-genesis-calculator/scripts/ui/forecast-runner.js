/* Latest-only prediction queue; local file URLs keep the bounded synchronous fallback. */
(function(){
globalThis.OGForecastRunner=function(kind){
 let worker=null,version=0;
 const cancel=()=>{version++;if(worker){worker.terminate();worker=null}};
 function submit(options,done,failed){cancel();if(!/^https?:$/.test(location.protocol)||typeof Worker==='undefined')return false;
 const id=version;try{worker=new Worker(new URL('scripts/models/forecast-worker.js',document.baseURI));const current=worker;
 const finish=(value,error)=>{if(id!==version)return;current.terminate();worker=null;if(error)failed(error);else done(value)};
 current.onmessage=({data})=>finish(data.result,data.error);current.onerror=e=>{e.preventDefault();finish(null,e.message||'worker failed')};current.postMessage({kind,options});return true}catch{cancel();return false}
 }
 return {submit,cancel};
};
})();
