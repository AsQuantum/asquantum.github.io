const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');
require('../scripts/models/orbital.js');
require('../scripts/models/blackhole.js');
require('../scripts/models/supernova.js');
require('../scripts/models/genesis-cycle-series.js');
require('../scripts/models/distortion-analytic.js');
require('../scripts/models/genesis-runtime.js');
const R=OGGenesisRuntime,A=OGDistortionAnalytic,M=OGMultiverseSelection;
const P=100,n=65,profile=R.profile(),empty=M.empty();
const base=R.calculationConfig({lateProfile:profile,power:P,achievementEffects:{count:200,multiplier:952.18}});
// Run the calibrated game simulation, not the reduced independent research model.
function run(start,goal,D){
 let f=start,row;
 for(let i=0;i<60;i++){
  const result=SupernovaModel.simulate({...base,lateProfile:{...base.lateProfile,fixedPower:Math.max(1,P-M.effects(D).powerReduction)},resume:f,seconds:300,stopRung:goal,nextDistortions:D,compact:true});
  f=result.points.at(-1);row=result.events.filter(x=>x.kind==='genesis').at(-1)??row;
  if(f.genesis.rung>=goal)return {f,row};
  if(result.limit||!result.elapsed)throw Error(JSON.stringify({goal,reason:result.halt,rung:f.genesis.rung}));
 }
 throw Error('forecast budget');
}
const seed=run(null,49,empty),prior=run(seed.f,n-2,empty),normal=run(prior.f,n,empty);
const baseline=normal.row;
console.log('normal',Object.keys(baseline),baseline);
assert.equal(baseline.roundAge,57.25);
const cases=[
 [[4,0,0,0,0,0,0,0],2.57205,1.39214],
 [[0,0,4,0,0,0,0,0],1.88122,1.87948],
 [[0,4,0,0,4,0,0,0],2.95546,1.49694],
 [[4,0,4,0,0,0,4,4],14.11528,6.11878]
];
for(const [D,expectedFirst,expectedSame] of cases){
 const first=run(prior.f,n,D).row,same=run(seed.f,n,D).row;
 assert.deepEqual(first.appliedDistortions,D);assert.deepEqual(same.appliedDistortions,D);
 const a=first.roundAge/baseline.roundAge,b=same.roundAge/baseline.roundAge;
 assert(Math.abs(a-expectedFirst)<.001,JSON.stringify({D,a,expectedFirst}));
 assert(Math.abs(b-expectedSame)<.001,JSON.stringify({D,b,expectedSame}));
 console.log(JSON.stringify({D,actualFirst:a,actualRepeated:b}));
}
console.log('PASS four source-calibrated distortion comparisons; analytic estimates remain independent.');
