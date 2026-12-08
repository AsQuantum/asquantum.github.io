/* III: cap growth, record and challenge formulas. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const equation=(api,group,label,builders,extra={})=>api.definition('combined|'+group,t(label),()=>[api.equationBlock({title:t(label),lines:builders.map(x=>typeof x==='string'?x:api.semantic(x)),...extra})]);
function accumulated(api,ref,includeReserve=true){
 const m=k=>n(api,k),r=(label,key)=>ref(m(label),api.ref(key));
 return m('MAIN_CAP_VALUE')+'_{'+m('SN_RECORD_OLD')+'}+'+(includeReserve?r('MAIN_CAP_RESERVE','combined|cap:reserve'):m('MAIN_CAP_RESERVE'))+'_{'+m('SN_RECORD_OLD')+'}+\\frac{'+r('MAIN_CAP_GROWTH','combined|cap:rate')+'}{60}\\times '+r('MAIN_GAME_STEP','game-step');
}
define('cap:rate',api=>equation(api,'cap:rate','MAIN_CAP_GROWTH',[ref=>n(api,'MAIN_CAP_GROWTH')+'=1.02\\times'+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))]));
define('cap:reserve',api=>equation(api,'cap:reserve','MAIN_CAP_RESERVE',[ref=>n(api,'MAIN_CAP_RESERVE')+'_{'+n(api,'SN_RECORD_NEW')+'}=\\max(0,\\min(16,306-'+n(api,'CF_NEXT_GATE')+','+accumulated(api,ref,false)+'-'+n(api,'CF_NEXT_GATE')+'))']));
define('cap:value',api=>equation(api,'cap:value','MAIN_CAP_VALUE',[ref=>n(api,'MAIN_CAP_VALUE')+'_{'+n(api,'SN_RECORD_NEW')+'}=\\min(306,'+n(api,'CF_NEXT_GATE')+','+accumulated(api,ref)+')']));
define('nova-record',api=>{
 const m=k=>n(api,k),record=m('MAIN_NOVA_RECORD_EXP'),inherit=ref=>ref(m('LATE_INHERIT_8'),api.ref('V|origin-tree:INHERIT:8'));
 return equation(api,'nova-record','MAIN_NOVA_RECORD_EXP',[
  ref=>record+'_{'+m('SN_RECORD_NEW')+'}=\\max('+record+'_{'+m('SN_RECORD_OLD')+'},\\min(\\log_{10}('+m('SN_TRIGGER_ENERGY')+'),'+ref(m('MAIN_CAP_VALUE'),api.ref('combined|cap:value'))+'),'+inherit(ref)+')',
  ref=>record+'_{'+m('MAIN_INITIAL_RECORD')+'}=\\max(0,'+inherit(ref)+')'
 ]);
});
define('challenge:initial',api=>equation(api,'challenge:initial','MAIN_CHALLENGE_INITIAL_EXP',SupernovaModel.goals.map((v,i)=>ref=>n(api,'MAIN_CHALLENGE_INITIAL_EXP')+'_{'+ref(n(api,'SN_A'+i),api.ref('III|anomaly:'+i))+'}='+v)));
define('challenge:clock',api=>equation(api,'challenge:clock','MAIN_CHALLENGE_GAME_TIME',[ref=>n(api,'MAIN_CHALLENGE_GAME_TIME')+'='+n(api,'MAIN_CHALLENGE_REAL_TIME')+'\\times'+ref(n(api,'OR_FORMULA_TERMS_26'),api.ref('VI|primordial:veteran'))]));
define('challenge:goal',api=>equation(api,'challenge:goal','SN_CHALLENGE_TARGET_ENERGY',[ref=>OGNovaFormulas.challengeGoalLine(ref(n(api,'MAIN_CHALLENGE_INITIAL_EXP'),api.ref('combined|challenge:initial')),ref(n(api,'MAIN_CHALLENGE_GAME_TIME'),api.ref('combined|challenge:clock')))]));
define('cap',api=>api.definition('combined|cap',t('CF_CAP_GROWTH'),()=>['nova-record','automation:nova','challenge:goal'].flatMap(id=>{
 const target=api.ref('combined|'+id);return target.get().map(b=>({...b,definitionContext:target}));
})));
})();
