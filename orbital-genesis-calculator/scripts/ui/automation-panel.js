/* Render and bind the same automation panel wherever the workspace hosts it. */
(function(){
'use strict';
globalThis.createOGAutomationPanel=function({prefs,getFrame,onChange,planetColors}){
 const $=id=>document.getElementById(id),model=OrbitalModel,gameAuto=prefs.game,initialAuto=prefs.initial,caseAutomation=prefs.replay,setInitialBuy=prefs.setInitialBuy,words=()=>localeList('OR_AUTOMATION_LABELS',18);
 const el=(tag,cls,str,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;if(parent)parent.append(e);return e};
function paintAutoControl(){
 $('orbFactoryStars').setAttribute('aria-pressed',String(initialAuto.stars));$('orbFactoryStarsLabel').textContent=t("OR_INITIAL_AUTO_BUY_STARS");
 const b=$('orbAutoCollapse');b.disabled=false;b.setAttribute('aria-pressed',String(initialAuto.collapse));
 b.querySelector('[data-i]').textContent=words()[9];$('orbAutoCollapseHint').textContent=words()[10];
 $('orbFactoryBuy').setAttribute('aria-pressed',String(initialAuto.buy));$('orbFactoryBuyLabel').textContent=words()[8];$('orbFactoryConjunction').setAttribute('aria-pressed',String(initialAuto.conjunction));$('orbFactoryConjunctionLabel').textContent=t("OR_INITIAL_AUTO_SYZYGY")||'Initial auto-syzygy';
}
function paintGameAutomation(){const frame=getFrame();
 const root=$('orbGameAuto'),m=frame?.nodes||[],record=frame?.milestoneRecord??0,w=words(),unlocked=(kind,i)=>model.automationUnlocked(kind,record,m,i,frame?.novaCount??0);
 const read=id=>$(id).type==='checkbox'?$(id).checked:$(id).getAttribute('aria-pressed')==='true';
 const write=(id,value)=>{const e=$(id);if(e.type==='checkbox')e.checked=value;else e.setAttribute('aria-pressed',String(value));safeStorage.setItem('og-'+id,String(value))};
 const inCase=globalThis.ogSimulationMode==='case';
 const bh=frame?.blackhole,singularityUnlocked=globalThis.OGBlackHole.singularityAutoUnlocked(bh),novaBlocked=frame?.challenge!=null||bh?.trial>=0,peakMass=bh?Math.max(bh.mass??0,bh.peak??0):0,initialNovaAvailable=!!frame&&!novaBlocked&&OGWide.cmp(frame.novaReward??0,0)>0;
 const key=JSON.stringify([lang,inCase,frame?.autoNovaHoldCode,!!bh?.born,!!frame?.waitingSingularity,!!frame?.waitingFirstSingularity,!!frame?.waitingHorizon,novaBlocked,initialNovaAvailable,!!frame?.initialSingularityAvailable,!!frame?.firstAutoNovaPending,!!frame?.climbingGenesis,!!frame?.genesis,!!bh?.originAutoSingularity,(bh?.singularities??0)>0,peakMass>=1,peakMass>=2,peakMass>=3,!!bh?.recommended,m,record>=40,record>=45,(frame?.novaCount??0)>=10,record>=78,!!frame?.waiting,gameAuto,initialAuto,...['snGameNova','snHydrogen','snAuto','snFactoryElements','snChallenges'].map(read)]);
 if(root.dataset.key===key)return;root.dataset.key=key;

 const refresh=()=>{prefs.save();paintAutoControl();onChange()};
 for(const initial of [false,true]){
  const prefs=inCase?(initial?caseAutomation.initial:caseAutomation):(initial?initialAuto:gameAuto),panel=$(initial?'simInitialAutoGrid':'orbGameAutoGrid');panel.replaceChildren();
  const box=(kind,title,on,cb,{gate=null,index=0,orbits=null}={})=>{
   const row=el('div','og-auto-box',undefined,panel),head=el('div','og-auto-head',undefined,row);el('strong','',title,head);
   const takeover=initial?(kind==='buy'?[unlocked('orbit',0),unlocked('orbit',4),unlocked('well'),unlocked('upgrade')]:kind==='blackholeBuy'?[OGBlackHole.voidAutomationUnlocked(bh,1),OGBlackHole.voidAutomationUnlocked(bh,2)]:null):null,partial=!!takeover&&takeover.some(Boolean)&&!takeover.every(Boolean);
   const controls=el('div','og-auto-control',undefined,head),available=kind==='blackholeBuy'?OGBlackHole.voidAutomationUnlocked(bh,2):kind==='fastBurst'?!!bh?.earlyRadiationAutomation&&OGBlackHole.radiationAutoUnlocked(bh):kind==='singularity'?singularityUnlocked:kind==='buy'?(unlocked('orbit',0)&&unlocked('orbit',4)&&unlocked('well')&&unlocked('upgrade')):kind==='challenge'||unlocked(kind,index),locked=!initial&&!available||initial&&((kind==='nova'&&!available&&!initialNovaAvailable)||((kind==='fastBurst'||kind==='blackholeBuy')&&!bh?.born)||(kind==='singularity'&&!available&&!frame?.initialSingularityAvailable)),taken=initial&&available&&kind!=='challenge'&&!(kind==='singularity'&&frame?.firstAutoNovaPending),initialLocked=initial&&!taken&&(!on||locked),waiting=(kind==='singularity'&&initial&&!!frame?.firstAutoNovaPending||kind==='collapse'&&!!frame?.waiting||kind==='nova'&&!!frame?.autoNovaHoldCode)&&on&&!locked&&!taken;
   el('span','og-auto-status '+(locked||taken||initialLocked?'is-locked':waiting?'is-waiting':on?'is-running':'is-stopped'),taken?t('SIM_INITIAL_TAKEN_OVER'):partial?t('SIM_INITIAL_PARTIAL_TAKEOVER'):initialLocked?t('SIM_INITIAL_LOCKED'):locked?w[14]:waiting?(kind==='nova'?t('SN_HOLD_'+frame.autoNovaHoldCode):w[17]):t(initial?'SIM_INITIAL_UNLOCKED':on?'OR_RUNNING':'OR_STOPPED'),controls);
   if(partial){const labels=kind==='buy'?[w[2],w[3],w[4],w[5]]:[t('SIM_AUTO_BH_UPGRADES'),t('SIM_AUTO_BH_RESEARCH')];controls.title=labels.map((label,i)=>label+'：'+t(takeover[i]?'SIM_INITIAL_TAKEN_OVER':'SIM_INITIAL_UNLOCKED')).join('\n');}
   const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(on));toggle.dataset[initial?'initialAutoKey':'gameAutoKey']=kind==='orbit'?'group-'+(index<4?0:1):kind;toggle.dataset.gameUnlocked=String(available);el('span','og-switch-indicator',undefined,toggle);
   toggle.disabled=inCase;toggle.onclick=()=>{if(inCase)return;cb(!on);refresh()};
   if(orbits){const options=el('div','og-auto-options',undefined,row);for(const i of orbits){const b=el('button','og-auto-toggle og-auto-orbit',orbitName(i),options);b.type='button';b.setAttribute('aria-pressed',String(prefs.orbits[i]));b.setAttribute('aria-label',orbitName(i));b.dataset[initial?'initialAutoKey':'gameAutoKey']='orbit-'+i;b.dataset.groupEnabled=String(on);b.dataset.gameUnlocked=String(available);b.style.setProperty('--auto-color',planetColors[i].split(',')[0]);b.disabled=inCase;b.onclick=()=>{if(inCase)return;prefs.orbits[i]=!prefs.orbits[i];refresh()}}}
   if(locked&&gate!==null){const milestone=gate>=40,link=el('button','og-auto-gate-link og-auto-lock',milestone?'e'+gate:starName(gate),row);link.type='button';if(milestone)link.onclick=()=>{document.querySelector('[data-view-target=supernova]')?.click();const target=document.querySelector('.sn-milestone[data-exp="'+gate+'"]');if(target)globalThis.ogFlashFormulaTarget?.(target)};else{link.dataset.unlockNode=gate;link.onclick=()=>globalThis.ogInspectOrbital('star',gate)}}
  };
  if(initial)box('buy',t('SIM_INITIAL_BUY'),prefs.buy,setInitialBuy);
  else for(let g=0;g<2;g++)box('orbit',w[2+g],prefs.groups[g],v=>prefs.groups[g]=v,{gate:8+g,index:g*4,orbits:Array.from({length:4},(_,i)=>i+g*4)});
  for(const [k,gate,i] of [['well',10,4],['upgrade',11,5],['conjunction',2,6],['collapse',11,7]])if(!initial||!['well','upgrade'].includes(k))box(k,k==='collapse'?t(initial?'SIM_INITIAL_AUTO_COLLAPSE':'SIM_OPTIMAL_AUTO_COLLAPSE'):w[i],prefs[k],v=>prefs[k]=v,{gate});
  box('stars',t('OR_AUTOMATIC_STAR_PURCHASE'),prefs.stars,v=>prefs.stars=v,{gate:45});
  const nova=initial?'snAuto':'snGameNova',elements=initial?'snFactoryElements':'snHydrogen';
  box('nova',t(initial?'SIM_INITIAL_AUTO_NOVA':'SIM_OPTIMAL_AUTO_NOVA'),!inCase&&read(nova),v=>write(nova,v),{gate:initial?40:45});
  box('elements',t('SN_AUTO_H'),!inCase&&read(elements),v=>write(elements,v),{gate:78});
  if(initial)box('challenge',t('SN_AUTO_CHALLENGES'),!inCase&&read('snChallenges'),v=>write('snChallenges',v));
   if(initial){box('singularity',t('SIM_FIRST_AUTO_SINGULARITY'),!inCase&&!!prefs.singularity,v=>prefs.singularity=v);box('blackholeBuy',t('SIM_INITIAL_BH_BUY'),!inCase&&!!prefs.blackholeBuy,v=>prefs.blackholeBuy=v);box('fastBurst',t('SIM_AUTO_BH_FAST_BURST'),!inCase&&!!prefs.fastBurst,v=>prefs.fastBurst=v);}
 }
 // IV uses the same preference store and session frame; never creates a separate clock.
 const iv=inCase?caseAutomation.blackhole:gameAuto.blackhole;
 for(const [id,items] of [['orbGameAutoGrid',[['singularity','SIM_AUTO_BH_SINGULARITY',0]]],['simVoidAutoGrid',[['upgrades','SIM_AUTO_BH_UPGRADES',1],['research','SIM_AUTO_BH_RESEARCH',2],['burst','SIM_AUTO_BH_BURST',bh?.earlyRadiationAutomation?0:3],['feed','SIM_AUTO_BH_FEED',1],['trials','SIM_AUTO_BH_TRIALS',0]]]]){
  const panel=$(id);if(id!=='orbGameAutoGrid')panel.replaceChildren();
  for(const [kind,label,gate] of items){
   const row=el('div','og-auto-box',undefined,panel),head=el('div','og-auto-head',undefined,row),title=t(label);el('strong','',title,head);
   const controls=el('div','og-auto-control',undefined,head),available=kind==='singularity'?singularityUnlocked:kind==='burst'?OGBlackHole.radiationAutoUnlocked(bh):OGBlackHole.voidAutomationUnlocked(bh,gate),on=!!iv[kind];
   el('span','og-auto-status '+(!available?'is-locked':on?'is-running':'is-stopped'),!available?w[14]:t(on?'OR_RUNNING':'OR_STOPPED'),controls);
   const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.dataset.ivAutoKey=kind;toggle.dataset.gameUnlocked=String(available);toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(on));toggle.disabled=inCase;el('span','og-switch-indicator',undefined,toggle);
   toggle.onclick=()=>{if(inCase)return;iv[kind]=!on;refresh()};
   if(!available){const link=el('button','og-auto-gate-link og-auto-lock',kind==='singularity'?t('BH_AUTO_SINGULARITY_UNLOCK'):gate?'e'+gate:t('BH_UI_SINGULARITY'),row);link.type='button';link.onclick=()=>{document.querySelector('[data-view-target=blackhole]')?.click();const target=document.querySelector(gate?'.bh-stage[data-bh-formula-key="stage:'+(gate-1)+'"]':'[data-bh-formula-key="singularity"]');if(target)globalThis.ogFlashFormulaTarget?.(target)}}
  }
 }

 // V/VII automation is available only for the full-unlock runtime.
 const late=$('simGenesisAutoGrid');late.replaceChildren();
 for(const [kind,label] of [['genesis','SIM_IMMEDIATE_AUTO_GENESIS'],['repeat','CF_AUTO_REPEAT'],['freeze','LATE_AUTO_FREEZE']]){
  const row=el('div','og-auto-box',undefined,late),head=el('div','og-auto-head',undefined,row),title=t(label);
  el('strong','',title,head);const controls=el('div','og-auto-control',undefined,head);
  el('span','og-auto-status'+(frame?.genesis?'':' is-locked'),t(frame?.genesis?(gameAuto.genesis[kind]?'OR_RUNNING':'OR_STOPPED'):'CF_AUTO_NOT_MODELED'),controls);
  const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.dataset.genesisAutoKey=kind;
  toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(!!gameAuto.genesis[kind]));toggle.disabled=inCase;
  el('span','og-switch-indicator',undefined,toggle);
  toggle.onclick=()=>{if(inCase)return;gameAuto.genesis[kind]=!gameAuto.genesis[kind];refresh();paintGameAutomation();document.dispatchEvent(new Event('og:genesis-auto'))};
 }

}

 return {paintAutoControl,paintGameAutomation};
};
})();
