/* Same production models as the UI; worker receives serializable snapshots only. */
importScripts('star-data.js','orbital.js','supernova-data.js','supernova.js');
self.onmessage=({data})=>{try{const result=data.kind==='nova'?SupernovaModel.simulate(data.options):OrbitalModel.simulateFactory(data.options);self.postMessage({result})}catch(e){self.postMessage({error:String(e)})}};
