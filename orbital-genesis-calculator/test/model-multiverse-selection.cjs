const assert=require('node:assert/strict');
require('../scripts/features/late-era-data.js');require('../scripts/models/multiverse-selection.js');
const S=OGMultiverseSelection,pairs=OGLateEraData.comboPairs;
let valid=0,checks=0;
for(let n=0;n<5**8;n++){let v=n;const a=Array.from({length:8},()=>{const k=v%5;v=Math.floor(v/5);return k});if(a.filter(x=>x>0).length>4){assert(!S.valid(a));continue}valid++;assert(S.valid(a));const r=S.rewards(a);assert.deepEqual(r.constants,a.flatMap((x,i)=>x>=3?[i]:[]));assert.deepEqual(r.combinations,pairs.flatMap((p,i)=>p.every(j=>a[j]>=3)?[i]:[]));for(let i=0;i<8;i++)for(const d of [-1,1]){const b=a.slice();b[i]+=d;const ok=b[i]>=0&&b[i]<=4&&b.filter(x=>x>0).length<=4;assert.equal(S.canAdjust(a,i,d),ok);assert.deepEqual(S.adjust(a,i,d),ok?b:a);checks++}}
assert.deepEqual(S.normalize([4,4,4,4,4,0,0,0]),S.empty());
console.log('PASS',valid,'valid selections,',checks,'adjustments, all constant and pair thresholds');

assert.ok(Math.abs(S.rewardScale()-3.15)<1e-12);
assert.equal(S.rewardScale({treeI:false,treeII:false,probeFive:false,law:false}),1);
const sample=[0,0,0,0,0,0,0,2],preview=S.removalPreview(sample,7);
assert.ok(Math.abs(preview.before.origin-2.89)<1e-12);
assert.ok(Math.abs(preview.before.shards-1.63)<1e-12);
assert.deepEqual(preview.after,{levels:0,origin:1,shards:1});
assert.deepEqual(sample,[0,0,0,0,0,0,0,2]);
assert.equal(S.removalPreview(sample,0),null);
assert.equal(S.shardAccrual(3600),15);
console.log('PASS reward sources and immutable removal preview');

const mixed=S.rewardMultipliers([3,4,0,0,0,0,0,0]);assert.equal(mixed.levels,7);assert.ok(Math.abs(mixed.origin-7.615)<1e-12);assert.ok(Math.abs(mixed.shards-3.205)<1e-12);
