/* Shared initial / in-game automation preferences. No DOM or simulator clock. */
(function(){
'use strict';
const ivDefaults=()=>({singularity:true,upgrades:true,research:true,feed:true,burst:true,trials:true});
function load(storage){
 const get=k=>storage.getItem(k)!=='false',game={orbits:Array(8).fill(true),groups:[true,true],well:true,upgrade:true,conjunction:true,collapse:true,stars:true};
 try{const a=JSON.parse(storage.getItem('og-game-auto')||'null');if(a&&a.orbits?.length===8&&a.groups?.length===2)Object.assign(game,a)}catch{}
 game.stars=game.stars??true;
 game.genesis=Object.fromEntries(['genesis','repeat','freeze'].map(k=>[k,typeof game.genesis?.[k]==='boolean'?game.genesis[k]:true]));
 const legacyFastBurst=game.blackhole?.fastBurst!==false;
 game.blackhole=Object.fromEntries(Object.entries(ivDefaults()).map(([k,v])=>[k,typeof game.blackhole?.[k]==='boolean'?game.blackhole[k]:v]));
 const buy=get('og-factory-buy'),initial={buy,groups:[buy,buy],orbits:Array(8).fill(true),well:buy,upgrade:buy,conjunction:get('og-factory-conjunction'),collapse:get('og-auto-collapse'),stars:get('og-factory-stars'),singularity:true,blackholeBuy:true,fastBurst:legacyFastBurst};
 try{const a=JSON.parse(storage.getItem('og-initial-automation')||'null');if(a&&a.groups?.length===2&&a.orbits?.length===8)Object.assign(initial,a)}catch{}
 function setInitialBuy(v){initial.buy=!!v;initial.groups=[!!v,!!v];initial.orbits=Array(8).fill(true);initial.well=initial.upgrade=!!v}
 initial.fastBurst=typeof initial.fastBurst==='boolean'?initial.fastBurst:legacyFastBurst;
 setInitialBuy(initial.buy);
 const replay={blackhole:Object.fromEntries(Object.keys(ivDefaults()).map(k=>[k,false])),linked:true,initialFallback:true,groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:false,initial:{buy:true,conjunction:true,collapse:false,stars:false,singularity:false,blackholeBuy:false,fastBurst:false}};
 function save(){storage.setItem('og-game-auto',JSON.stringify(game));storage.setItem('og-initial-automation',JSON.stringify(initial));storage.setItem('og-auto-collapse',initial.collapse);storage.setItem('og-factory-buy',initial.buy);storage.setItem('og-factory-conjunction',initial.conjunction);storage.setItem('og-factory-stars',initial.stars)}
 function snapshot(){return {automation:{...game,blackhole:{...game.blackhole},genesis:{...game.genesis},groups:game.groups.slice(),orbits:game.orbits.slice(),initial:{...initial,groups:initial.groups.slice(),orbits:initial.orbits.slice()},factoryBuy:initial.buy,factoryConjunction:initial.conjunction,initialFallback:true,linked:true},autoStars:initial.stars,autoCollapse:initial.collapse}}
 return {game,initial,replay,save,snapshot,setInitialBuy};
}
globalThis.OGAutomationPreferences=Object.freeze({load});
})();
