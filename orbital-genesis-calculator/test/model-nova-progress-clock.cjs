'use strict';
const assert=require('node:assert/strict');
require('../scripts/models/star-data.js');require('../scripts/models/orbital.js');require('../scripts/models/blackhole.js');require('../scripts/models/supernova.js');
const N=SupernovaModel,E=OGSupernovaProgression,B=OGBlackHole,W=OGWide;
const automation={blackhole:{singularity:false,upgrades:false,research:false,feed:false,burst:false,trials:false},linked:true,groups:[false,false],orbits:Array(8).fill(false),well:false,upgrade:false,conjunction:false,collapse:false,stars:false,initial:{buy:false,conjunction:false,collapse:false,stars:false,fastBurst:false}};
const cfg={fromStart:true,timeFlow:1,autoElements:false,autoChallenges:false,autoCollapse:false,autoStars:false,gameNova:false,blackholeEnabled:true,automation};
const f=r=>r.points.at(-1),base=f(N.simulate({...cfg,seconds:0}));
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,JSON.stringify({a,b}));
let cases=0;
for(const power of [3,10,100,1000])for(const active of [false,true])for(const research of [false,true]){
 const blackhole={...B.defaults(),born:true,active,remaining:60,phaseDuration:60,localSingularities:1,singularities:30,fixedPower:power,research1:research?[3,8]:[8],research2:[],energyPeak:0};
 const seed={...base,cap:100,capRaw:100,capReserve:0,capFloor:50,record:306,milestoneRecord:306,completedChallenges:Array.from({length:8},(_,i)=>i),starNodes:Array.from({length:37},(_,i)=>i),levels:{Ar:10},blackhole};
 const factors=B.timeFactors(blackhole);
 const actualPower=factors.find(([k])=>k==='timeBlackhole')[1];
 assert.equal(actualPower,active?power:1);
 const result=f(N.simulate({...cfg,seconds:2,resume:seed,higherEffects:{timeFactors:[['origin',2]]}}));
 const expected=100+2*1.02/60*1.25*1.5*1.2*2*(research?1.5:1);
 near(result.capRaw,expected);
 near(E.progressTimeFlow(42*actualPower,factors),42);
 cases++;
}
console.log('PASS '+cases+' uncapped active/dormant power and research clock cases');
