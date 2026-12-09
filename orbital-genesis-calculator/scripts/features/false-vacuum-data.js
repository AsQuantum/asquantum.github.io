/* X reference-only research records, in screenshot layout order. */
globalThis.OGFalseVacuumData=Object.freeze({
 valleys:Object.freeze([["wall1"],["nucleation1","voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"],[]].map(Object.freeze)),
 researchLayout:Object.freeze([[null,"wall1",null],["nucleation1",null,"voice"],["nucleation2","wall2","collision"],["nucleation3","reserve","stability"],["memory","wall3","foreknowledge"]].map(Object.freeze)),
 rewrites:Object.freeze([Object.freeze({id:'heat',scope:'heat',attribute:'CF_HEAT_GAIN',factors:Object.freeze([0.8,1.25])}),Object.freeze({id:'time-flow',scope:'time-flow',attribute:'SN_TIME_FLOW',factor:1.25,factors:Object.freeze([1.25])})]),
 depths:Object.freeze(['I','II','III','IV','V','VI','VII','VIII']),
 base:Object.freeze({minutes:45,slots:2,warningSeconds:12,effectMinutes:30,wallEnergy:1}),
 research:Object.freeze([{"id": "nucleation1", "energy": 550, "heat": 250}, {"id": "nucleation2", "energy": 2400, "heat": 450}, {"id": "nucleation3", "energy": 10000, "heat": 700}, {"id": "memory", "energy": 50000, "heat": 500}, {"id": "wall1", "energy": 350, "heat": 150}, {"id": "wall2", "energy": 2800, "heat": 350}, {"id": "reserve", "energy": 6000, "heat": 250}, {"id": "wall3", "energy": 90000, "heat": 900}, {"id": "voice", "energy": 400, "heat": 150}, {"id": "collision", "energy": 2200, "heat": 300}, {"id": "stability", "energy": 8000, "heat": 350}, {"id": "foreknowledge", "energy": 30000, "heat": 200}].map(Object.freeze)),
 crystalReward:Object.freeze({base:4,bonus:1,thresholdExponent:330}),
 crystalRewardAtLog10:log10Dust=>{const {base,bonus,thresholdExponent}=OGFalseVacuumData.crystalReward;return base+bonus*Number(log10Dust>=thresholdExponent)},
 ashReward:count=>1+Math.floor(Math.log2(1+Math.max(0,count))),
 wallMultiplier:level=>1.25**Math.max(0,Math.min(3,level))
});
