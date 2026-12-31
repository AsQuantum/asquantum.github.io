/* III: cap growth, record and challenge formulas. */
(function(){
'use strict';
const define=(group,factory)=>OGFormulaModules.registerDefinition({key:'combined|'+group,factory});
const n=(api,key)=>api.tex(t(key));
const equation=(api,group,label,builders,extra={})=>api.definition('combined|'+group,t(label),()=>[api.equationBlock({title:t(label),lines:builders.map(x=>typeof x==='string'?x:api.semantic(x)),...extra})]);
const novaFlow=api=>n(api,'SN_TIME_FLOW')+'_{'+n(api,'SN_MANUAL_NOVA')+'}';
const nextGate=api=>n(api,'SOURCE_GATE')+'_{'+n(api,'SOURCE_NEXT')+'}';
define('cap:gate',api=>equation(api,'cap:gate','CF_NEXT_GATE',[nextGate(api)+'=50+32\\times '+n(api,'SN_COMPLETED_ANOMALY_COUNT')]));
define('cap:flow',api=>equation(api,'cap:flow','SN_PROGRESS_TIME_FLOW',[ref=>novaFlow(api)+'=\\frac{'+ref(n(api,'SN_TIME_FLOW'),api.ref('combined|clock:flow'))+'}{'+ref(n(api,'BH_F_ACTIVE_FLOW'),api.ref('combined|phase:flow'))+'}']));
define('cap:rate',api=>equation(api,'cap:rate','MAIN_CAP_GROWTH',[ref=>n(api,'MAIN_CAP_GROWTH')+'=1.02\\times'+ref(novaFlow(api),api.ref('combined|cap:flow'))]));
define('cap:raw',api=>equation(api,'cap:raw','SN_RAW_CAP_TERM',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_NEW')+'}=\\max('+n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_OLD')+'},\\min('+ref(nextGate(api),api.ref('combined|cap:gate'))+'+16,\\max(40,'+n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'SN_RECORD_OLD')+'})+\\frac{'+ref(n(api,'MAIN_CAP_GROWTH'),api.ref('combined|cap:rate'))+'}{60}\\times '+ref(n(api,'MAIN_GAME_STEP'),api.ref('game-step'))+'))']));
define('cap:reserve',api=>equation(api,'cap:reserve','MAIN_CAP_RESERVE',[ref=>n(api,'MAIN_CAP_RESERVE')+'=\\max(0,'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-'+ref(n(api,'MAIN_CAP_VALUE'),api.ref('combined|cap:value'))+')']));
define('cap:value',api=>equation(api,'cap:value','MAIN_CAP_VALUE',[ref=>n(api,'MAIN_CAP_VALUE')+'=\\max(50,\\min('+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+','+ref(nextGate(api),api.ref('combined|cap:gate'))+'))']));
define('cap:inherit',api=>equation(api,'cap:inherit','MAIN_CAP_INHERITANCE',[ref=>n(api,'SN_RAW_CAP_TERM')+'_{'+n(api,'MAIN_NEXT_GENESIS')+'}=40+\\frac{'+ref(n(api,'SN_RAW_CAP_TERM'),api.ref('combined|cap:raw'))+'-40}{2}']));
define('nova-record',api=>{
 const m=k=>n(api,k),record=m('MAIN_NOVA_RECORD_EXP'),inherit=ref=>ref(m('LATE_INHERIT_8'),api.ref('V|origin-tree:INHERIT:8'));
 return equation(api,'nova-record','MAIN_NOVA_RECORD_EXP',[
  ref=>record+'_{'+m('SN_RECORD_NEW')+'}=\\max('+record+'_{'+m('SN_RECORD_OLD')+'},\\min(\\log_{10}('+OGFormulaNotation.effectiveRewardEnergy((v,k)=>ref(v,api.ref(k)))+'),'+ref(m('MAIN_CAP_VALUE'),api.ref('combined|cap:value')) +'))',
  ref=>record+'_{'+m('MAIN_INITIAL_RECORD')+'}=\\max(0,'+inherit(ref)+')'
 ]);
});
define('challenge:initial',api=>equation(api,'challenge:initial','MAIN_CHALLENGE_INITIAL_EXP',SupernovaModel.goals.map((v,i)=>ref=>n(api,'MAIN_CHALLENGE_INITIAL_EXP')+'_{'+ref(n(api,'SN_A'+i),api.ref('III|anomaly:'+i))+'}=10^{'+v+'}')));
define('challenge:goal',api=>equation(api,'challenge:goal','SN_CHALLENGE_TARGET_ENERGY',[ref=>OGNovaFormulas.challengeGoalLine(ref(n(api,'MAIN_CHALLENGE_INITIAL_EXP'),api.ref('combined|challenge:initial')))]));
define('cap',api=>api.definition('combined|cap',t('CF_CAP_GROWTH'),()=>['nova-record','cap:rate','cap:gate','cap:raw','cap:value','cap:reserve','cap:inherit','automation:nova','challenge:goal'].flatMap(id=>{
 const target=api.ref('combined|'+id);return target.get().map(b=>({...b,definitionContext:target}));
})));
})();
