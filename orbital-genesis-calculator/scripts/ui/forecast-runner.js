/* Latest-only prediction queue; HTTP and local file URLs use independent workers. */
(function(){
globalThis.OGForecastRunner=function(kind){
 let worker=null,version=0,busy=false;
 const cancel=()=>{version++;busy=false;if(worker){worker.terminate();worker=null}};
 function submit(options,done,failed){if(busy)cancel();if(typeof Worker==='undefined')return false;
 const id=++version;try{if(!worker){if(location.protocol==='file:'){
 const script='globalThis.OG_STAR_DATA='+JSON.stringify(globalThis.OG_STAR_DATA)+';globalThis.OG_ORBITAL_DATA='+JSON.stringify(globalThis.OG_ORBITAL_DATA)+';'+ 'globalThis.OGBlackHoleData='+JSON.stringify(globalThis.OGBlackHoleData)+';'+[OGInstallDecimal,OGInstallLayered,OGInstallProgression,OGInstallWide,OGInstallPurchaseMath,OGInstallOrbitProduction,OGInstallSourcePrestige,OGInstallOrbitalRules,OGInstallOrbital,OGInstallSupernovaProgression,OGInstallBlackHole,OGInstallSupernova,OGInstallGenesisBonuses,OGInstallOriginRepeat,OGInstallMultiverseSelection,OGInstallLateProfile,OGInstallAcceleratedCycle,OGInstallGenesisRuntime].map(install=>'('+install.toString()+')();').join('')+'self.onmessage=event=>OGProgression.handleForecast(event,message=>self.postMessage(message));';
 const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 }else worker=new Worker(new URL('scripts/models/forecast-worker.js',document.baseURI));}const current=worker;busy=true;
 const finish=(value,error)=>{if(id!==version)return;busy=false;if(error){cancel();failed(error)}else done(value)};
 current.onmessage=({data})=>finish(data.result,data.error);current.onerror=e=>{e.preventDefault();finish(null,e.message||'worker failed')};current.postMessage({kind,options});return true}catch{cancel();return false}
 }
 return {submit,cancel};
};
})();
