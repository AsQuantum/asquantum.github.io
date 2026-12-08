/* X reference-only research records, in screenshot layout order. */
globalThis.OGFalseVacuumData=Object.freeze({
 valleys:Object.freeze([["wall1"],["nucleation1","voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"],[]].map(Object.freeze)),
 depths:Object.freeze(['I','II','III','IV','V','VI','VII','VIII']),
 base:Object.freeze({minutes:45,slots:2,warningSeconds:12,effectMinutes:30,wallEnergy:1}),
 research:Object.freeze([{"id": "nucleation1", "energy": 550, "heat": 250}, {"id": "nucleation2", "energy": 2400, "heat": 450}, {"id": "nucleation3", "energy": 10000, "heat": 700}, {"id": "memory", "energy": 50000, "heat": 500}, {"id": "wall1", "energy": 350, "heat": 150}, {"id": "wall2", "energy": 2800, "heat": 350}, {"id": "reserve", "energy": 6000, "heat": 250}, {"id": "wall3", "energy": 90000, "heat": 900}, {"id": "voice", "energy": 400, "heat": 150}, {"id": "collision", "energy": 2200, "heat": 300}, {"id": "stability", "energy": 8000, "heat": 350}, {"id": "foreknowledge", "energy": 30000, "heat": 200}].map(Object.freeze)),
 wallMultiplier:level=>1.25**Math.max(0,Math.min(3,level)),
 effectFraction:depth=>depth<4?0:Math.min(8,depth)/8
});
