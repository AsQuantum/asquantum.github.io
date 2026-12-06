const path=require('path'),crypto=require('crypto'),{performance}=require('perf_hooks');
const dir=process.argv[2]||path.join(__dirname,'../scripts/models');
for(const f of ['star-data','orbital','blackhole','supernova'])require(path.join(dir,f+'.js'));
require(path.join(__dirname,'../scripts/simulation/automation-preferences.js'));
const O=OrbitalModel,N=SupernovaModel,B=OGBlackHole,W=OGWide;
const pref=OGAutomationPreferences.load({getItem:()=>null,setItem(){}}).snapshot();
const nodes=Array.from({length:37},(_,i)=>i), opts={...pref,timeFlow:2.53,policy:'none',gameNova:false,autoElements:false,factoryElements:false,autoChallenges:false,autoStars:true,autoCollapse:false};
const base=N.simulate({...opts,seconds:0,blackholeEnabled:false}).points[0];
const seed={...base,starNodes:nodes,starPrevious:nodes,record:290,milestoneRecord:290,cap:306,completedChallenges:[0,1,2,3,4,5,6,7],levels:{H:30,Ar:5,Ag:5,Cu:5,Fe:5},cores:1e25,dust:1e32,earned:1e32};
const bh={...B.defaults(),born:true,mass:3,peak:3,active:true,remaining:30,dm:'1000',singularities:1,followNovaCycle:false,research1:[0,1,2,3,4,5,6,7],energyPeak:0};
const high={...seed,blackhole:bh};
const scenarios=[
 ['I/II full map',()=>O.simulate({nodes,previous:nodes,seconds:60,timeFlow:2.53,dust:1e32,earned:1e32})],
 ['III full map',()=>N.simulate({...opts,resume:seed,seconds:60,blackholeEnabled:false})],
 ['IV dormant',()=>N.simulate({...opts,resume:{...high,blackhole:{...bh,active:false,remaining:90}},seconds:60,automation:{...pref.automation,blackhole:{}}})],
 ['IV active',()=>N.simulate({...opts,resume:high,seconds:60,automation:{...pref.automation,blackhole:{}}})],
 ['IV resets',()=>N.simulate({...opts,resume:{...high,blackhole:{...bh,research1:[...bh.research1,8],dm:'1e5'}},seconds:20,policy:'cap',gameNova:true,autoElements:true,factoryElements:true})]
];
for(const [name,run] of scenarios){if(process.env.ONLY&&name!==process.env.ONLY)continue;let times=[],r;for(let i=0;i<4;i++){const t=performance.now();r=run();if(i)times.push(performance.now()-t)}times.sort((a,b)=>a-b);let ms=times[1];console.log(JSON.stringify({name,ms,elapsed:r.elapsed,points:r.points.length,events:r.events?.length??r.collapseTimes?.length??0,hash:crypto.createHash('sha256').update(JSON.stringify(r)).digest('hex'),rate:r.elapsed*1000/ms}));}
