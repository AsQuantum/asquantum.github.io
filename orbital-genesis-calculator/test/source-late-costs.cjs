const assert=require('node:assert/strict');
require('../scripts/source-model/late-costs.js');
const d=globalThis.OGSourceLateCosts;assert.equal(d.LATE_INHERIT_4.cost,40);assert.equal(d.LATE_INHERIT_4.genesis,20);assert.deepEqual(d.LATE_INHERIT_4.requires,['LATE_INHERIT_1','LATE_INHERIT_2','LATE_INHERIT_3']);assert.equal(d.LATE_REPEAT_A.ratio,1.8);assert.equal(d.LATE_MULTI_0.cost,60);assert.equal(d.LATE_LAW_0.cost,4);assert.equal(d.LATE_REBIRTH_2.cost,1287);assert.equal(Object.keys(d).length,61);console.log('PASS source late unlock costs');
