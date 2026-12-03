const vm=require('node:vm'),fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const original=vm.createContext({}),current=vm.createContext({});
for(const file of ['star-data','orbital','supernova']){const path='scripts/models/'+file+'.js';vm.runInContext(cp.execFileSync('git',['show','527e198:orbital-genesis-calculator/'+path],{encoding:'utf8'}),original);vm.runInContext(fs.readFileSync(path,'utf8'),current)}
const nodes=Array.from({length:37},(_,i)=>i),opts={nodes,previous:nodes,seconds:.3,energyMultiplier:1e80,dust:1e30,earned:1e30,peakLimit:Infinity};
for(const e of [10,1e100,1e290,'1.23456789012345e305','9.99999999999999e500','3.12345678901234e1000']){
 const a=original.OrbitalModel.simulate({...opts,initialEnergy:e}),b=current.OrbitalModel.simulate({...opts,initialEnergy:e});
 assert.equal(JSON.stringify(a),JSON.stringify(b),'purchase mismatch '+e);
}
console.log('exact purchase and wide arithmetic snapshots match reference');
