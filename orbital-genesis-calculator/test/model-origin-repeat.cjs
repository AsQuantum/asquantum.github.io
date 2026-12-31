const assert=require('node:assert/strict');
const R=require('../scripts/models/origin-repeat.js');
for(const [i,l,display] of [[0,34,'4.78e+10'],[0,36,'1.55e+11'],[0,37,'2.79e+11'],[1,20,'2.73e+10'],[1,22,'1.71e+11'],[1,23,'4.26e+11']])assert.equal(R.nextCost(i,l).toExponential(2),display);
assert.equal(R.nextCost(0,0),100);assert.equal(R.nextCost(1,0),300);
assert.ok(Number.isFinite(R.logCost(1,10000)));
console.log('PASS repeatable prices match all six rounded samples');

assert.equal(R.bonus(0,2),10000);
assert.equal(R.bonus(1,2),1.44);
assert.equal(R.totalCost(0,22)+R.totalCost(1,13),81432340);
const b=R.buyCheapest(1000);
assert.deepEqual(b.levels,[3,1]);
assert.ok(b.balance>=0&&b.balance<Math.min(...b.levels.map((v,i)=>R.nextCost(i,v))));
assert.deepEqual(b.purchases.map(x=>x.i),[0,0,1,0]);
assert.deepEqual(R.buyCheapest(1000,[0,0],1).levels,[1,0]);
console.log('PASS repeat effects, cumulative prices, source integer prices and cheapest candidate');

const single=R.buyOne(1000,[0,0],1);assert.deepEqual(single.levels,[0,1]);assert.equal(single.balance,700);
assert.deepEqual(R.buyOne(299,[0,0],1).levels,[0,0]);assert.equal(R.buyOne(299,[0,0],1).balance,299);
console.log('PASS specified repeat purchase and insufficient balance');

assert.equal(R.buyCheapest(1e100).purchases.length,64);assert.equal(R.buyCheapest(1000,[0,0],64,900).balance,900);
