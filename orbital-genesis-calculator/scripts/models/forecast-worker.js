/* Worker uses the same layer registry and pure models as the UI. */
importScripts('../../vendor/decimal/install.js','../../vendor/break-eternity/install.js','star-data.js','orbital-data.js','progression.js','wide.js','orbit-production.js','orbital-rules.js','orbital.js','supernova-data.js','supernova-progression.js','blackhole-data.js','blackhole.js','supernova.js','genesis-bonuses.js','origin-repeat.js','multiverse-selection.js','late-profile.js','accelerated-cycle.js','genesis-runtime.js');
self.onmessage=event=>OGProgression.handleForecast(event,message=>self.postMessage(message));
