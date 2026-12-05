/* Worker uses the same layer registry and pure models as the UI. */
importScripts('star-data.js','orbital-data.js','progression.js','orbital.js','supernova-data.js','supernova-progression.js','blackhole.js','supernova.js');
self.onmessage=event=>OGProgression.handleForecast(event,message=>self.postMessage(message));
