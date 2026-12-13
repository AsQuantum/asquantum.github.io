/* Orbital workbench: interactive formula inspector and sampled simulation replay. */
(function(){
'use strict';
const W=OGWide,data=OG_STAR_DATA,model=OrbitalModel,all=data.cost.map((_,i)=>i),adj=all.map(i=>data.edges.filter(e=>e.includes(i)).map(e=>e[0]===i?e[1]:e[0])),cost=s=>[...s].reduce((v,i)=>v+data.cost[i],0),groupIds=OG_STAR_GROUPS;
const {gameMinutesTex,ft,sf,ef,lev,af,flag,activeFlag,anomalyOrbit,challengePower,heatPower,costPower,sparkRateTex,orbitRateTex,upgradeParam,starParam,active,mulFactor,addFactor,val,benefit,touchParam,anomalyParam,rewardParam,ruleParam,doneFlag,rewardMul,rewardAdd,ruleMul,upgradeFormula,nodeFormula,costTex}=OGOrbitalFormulas;
const svgNS='http://www.w3.org/2000/svg',svg=(tag,a,p)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(p)p.append(e);return e},el=(tag,cls,text,p)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;if(p)p.append(e);return e};
const automationPrefs=OGAutomationPreferences.load(safeStorage),gameAuto=automationPrefs.game,initialAuto=automationPrefs.initial,caseAutomation=automationPrefs.replay,setInitialBuy=automationPrefs.setInitialBuy;
 let started=false;
const words=()=>(localeList("OR_AUTOMATION_LABELS",18)||[]);
let selected=new Set(),previous=new Set(),focused=null,orbitId=null,upgradeId=0,lastUpgradeId=0,mechanic=null,mode='custom',frames=[],frame=null,duration=0,index=0,cursor=0,playing=false,lastTick=0,raf=0,lastPaint=0,graphCursor=null,mapKey='',routeStarts=[],routeStepEnds=[];
const chartSeries=[['energy','#7ce4e9','STAR_ENERGY'],['gameRate','#ad9cff','OR_GAME_RATE'],['dust','#efc477','STAR_DUST']],visibleSeries=new Set(chartSeries.map(x=>x[0]));
const planetColors=['#7ee9ef,#359dac','#e1eaff,#859cbe','#7be7cb,#37a88c','#f6d36c,#c3923e','#ffb87f,#bc7046','#f5a1c9,#a65e91','#c2aaff,#725bb9','#a8d5ff,#4c75ac'],upgradeIcons=['✦','≈','↻','♨','⊕','◷','Ⅲ','⌁','≋','◈'];
const fmt=n=>W.formatSimulationValue(n,lang);
const timeText=s=>{s=Math.max(0,Number(s)||0);const ms=Math.round(s*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const nodesFromMask=m=>all.filter(i=>Math.floor(m/2**i)%2===1);


let formulaSelection={kind:'upgrade',index:0},lastFormulaStar=0,lastFormulaGroup=null;
try{const v=JSON.parse(safeStorage.getItem('og-orbit-formula-selection')||'null');if(v&&((v.kind==='orbit'&&Number.isInteger(v.index)&&v.index>=0&&v.index<8)||(v.kind==='upgrade'&&Number.isInteger(v.index)&&v.index>=0&&v.index<10)||(v.kind==='mechanic'&&['gravity','conjunction','collapse','sources','overdrive'].includes(v.index))))formulaSelection=v;const j=Number(safeStorage.getItem('og-star-formula-selection'));if(Number.isInteger(j)&&j>=0&&j<37)lastFormulaStar=j;const g=safeStorage.getItem('og-star-formula-group');if(groupIds.some(([k])=>k===g))lastFormulaGroup=g}catch{}
function rememberFormula(){safeStorage.setItem('og-orbit-formula-selection',JSON.stringify(formulaSelection));safeStorage.setItem('og-star-formula-selection',String(lastFormulaStar));safeStorage.setItem('og-star-formula-group',lastFormulaGroup||'')}

globalThis.ogCurrentOrbitalFormula=()=>OGOrbitalFormulas.current(formulaSelection);
globalThis.ogCurrentOrbitalFormulaId=()=>formulaSelection.kind==='mechanic'&&formulaSelection.index==='collapse'?'combined|collapse-mechanism':formulaSelection.kind==='mechanic'&&formulaSelection.index==='sources'?'combined|term:total':'I|'+formulaSelection.kind+':'+formulaSelection.index;
globalThis.ogCurrentStarFormulaId=()=>lastFormulaGroup?'II|group:'+lastFormulaGroup:'II|star'+lastFormulaStar;
globalThis.ogCurrentStarFormula=()=>lastFormulaGroup?OGOrbitalFormulas.constellation(lastFormulaGroup):OGOrbitalFormulas.star(lastFormulaStar);
function selectPanel(kind,i,reveal=false){formulaSelection={kind,index:i};rememberFormula();const v=kind==='orbit'?orbitId:kind==='upgrade'?upgradeId:mechanic;orbitId=upgradeId=mechanic=null;focused=null;if(reveal||v!==i){if(kind==='orbit')orbitId=i;else if(kind==='upgrade')upgradeId=i;else mechanic=i}paintPanels();renderMap();globalThis.OGFormulaPrefab?.selectCurrent('I')}
function orbitGlyph(i,host){const [hi,lo]=planetColors[i].split(','),g=svg('svg',{viewBox:'-6 -6 56 56','aria-hidden':'true'},host),circle=(cx,cy,r,fill,opacity=1)=>svg('circle',{cx,cy,r,fill,opacity},g),path=(d,stroke,sw=1.7)=>svg('path',{d,stroke,'stroke-width':sw,fill:'none','stroke-linecap':'round'},g);
 if(i===0){svg('path',{d:'M22 2 L26 17 L42 22 L26 27 L22 42 L17 27 L2 22 L17 17Z',fill:hi},g);circle(22,22,5,'#fff')}
 else if(i===1){circle(21,22,13,lo);circle(16,16,10,hi);circle(25,14,10,'#18263a');circle(35,32,2,hi)}
 else if(i===2){circle(22,22,12,lo);circle(18,16,8,hi,.6);svg('ellipse',{cx:22,cy:22,rx:20,ry:7,stroke:hi,'stroke-width':1.5,fill:'none',transform:'rotate(-25 22 22)'},g)}
 else if(i===3){circle(22,22,17,lo,.22);circle(22,22,12,lo);circle(22,22,8,hi);for(let k=0;k<8;k++){const a=k*Math.PI/4;svg('line',{x1:22+Math.cos(a)*15,y1:22+Math.sin(a)*15,x2:22+Math.cos(a)*20,y2:22+Math.sin(a)*20,stroke:hi,'stroke-width':1.4},g)}}
 else if(i===4){svg('ellipse',{cx:22,cy:22,rx:20,ry:11,stroke:hi,fill:'none','stroke-width':1,transform:'rotate(-25 22 22)'},g);circle(14,25,9,lo);circle(29,17,9,hi);circle(12,22,3,hi,.9)}
 else if(i===5){for(const [x,y,r] of [[22,21,6],[12,14,4],[30,12,4],[31,30,5],[13,32,3],[8,24,2],[27,22,2]]){circle(x,y,r,lo,.8);circle(x,y,r*.55,hi)}}
 else if(i===6){for(const [x,y,r] of [[16,20,11],[26,17,10],[25,28,12],[13,29,7]])circle(x,y,r,lo,.44);path('M6 26 Q15 7 34 14 Q44 27 21 37',hi,2);circle(22,22,3,hi)}
 else{svg('ellipse',{cx:22,cy:22,rx:19,ry:11,fill:lo,opacity:.35,transform:'rotate(-30 22 22)'},g);path('M5 27 C8 5 40 4 38 24 C36 40 9 40 10 23 C12 12 32 11 31 24 C29 31 18 32 17 22',hi,2.2);circle(22,22,4,'#fff')}
 // The outer orbital path is a separate visual layer, driven by sampled game time.
 svg('circle',{cx:22,cy:22,r:24,fill:'none',stroke:hi,'stroke-width':'.8',opacity:'.45',class:'og-orbit-track'},g);
 const turn=svg('g',{class:'og-orbit-turn',transform:'rotate(0 22 22)'},g);
 svg('circle',{cx:22,cy:-2,r:2.4,fill:'#f6ffff',class:'og-orbit-marker'},turn);
}
function renderCards(){
 const orbit=$('orbOrbitCards');orbit.replaceChildren();
 for(let i=0;i<8;i++){
  const row=el('div','og-orbit-row',undefined,orbit);row.dataset.orbit=i;
  const b=el('button','og-orbit-card',undefined,row);b.type='button';b.dataset.orbit=i;
  const name=el('span','og-orbit-identity',undefined,b),c=el('span','og-planet',undefined,name);
  const [hi,lo]=planetColors[i].split(',');c.style.setProperty('--planet-hi',hi);c.style.setProperty('--planet',lo);orbitGlyph(i,c);
  const copy=el('span','og-orbit-copy',undefined,name);el('strong','',orbitName(i),copy);el('b','og-orbit-amount','0',copy);el('small','og-orbit-rate','0 / s',copy);el('small','og-unlock-hint','',copy);
  const tier=el('span','og-orbit-tier-cell',undefined,b);const tierHeader=el('span','og-tier-heading',undefined,tier);el('small','og-orbit-buy','',tierHeader);el('b','og-tier-label','T0',tierHeader);
  const dots=el('span','og-tier-dots',undefined,tier);for(let k=0;k<10;k++)el('i','',undefined,dots);el('small','og-tier-extra','',tier);
  const next=el('button','og-next-buy',undefined,row);next.type='button';el('strong','og-next-label',t('OR_BUY_ONE'),next);el('span','og-orbit-cost','—',next);el('small','og-next-state','',next);next.title=t('OR_NEXT_INSPECT');next.addEventListener('click',()=>{if(!manual('orbit',i))selectPanel('orbit',i)});b.addEventListener('click',()=>selectPanel('orbit',i));
  row.style.setProperty('--orbit-color',hi);row.style.setProperty('--output-color',i===0?'#79f2e5':planetColors[i-1].split(',')[0]);

 }
 const up=$('orbUpgradeCards');up.replaceChildren();
 for(let i=0;i<10;i++){const b=el('button','og-upgrade-card',undefined,up);b.type='button';b.dataset.upgrade=i;el('span','og-upgrade-icon',upgradeIcons[i],b);const copy=el('span','og-upgrade-copy',undefined,b);el('strong','',upgradeName(i),copy);el('small','og-upgrade-price',fmt(model.upgradeCosts[i]),copy);el('span','og-upgrade-state','◇',b);b.addEventListener('click',()=>selectPanel('upgrade',i));b.addEventListener('dblclick',()=>manual('upgrade',i))}
}
const outputUnit=i=>i===0?t('OR_ENERGY_PER_S'):t('OR_OUTPUT_PER_S',{NAME:orbitName(i-1)});
const orbitUnlocked=(f,i)=>i<f.maxorb&&(W.cmp(f.peak,model.base[i])>=0||W.cmp(f.orbits[i],0)>0);
const orbitUnlockHint=(f,i)=>i>=f.maxorb?t('OR_NODE_UNLOCK',{NODE:starName(i===6?0:17)}):t('OR_ENERGY_UNLOCK',{ENERGY:fmt(model.base[i])});
function paintOrbitMotion(){
 if(!frame)return;const next=globalThis.ogSimulationOwner==="supernova"?null:frames[index+1],mix=next&&next.rounds===frame.rounds&&next.time>frame.time?Math.max(0,Math.min(1,(cursor-frame.time)/(next.time-frame.time))):0;
 for(const row of $('orbOrbitCards').children){const i=+row.dataset.orbit,mark=row.querySelector('.og-orbit-turn');if(!mark)continue;
 const a=frame.orbitTurns?.[i]||0,b=next?.orbitTurns?.[i]??a;
 mark.setAttribute('transform','rotate('+(((a+(b-a)*mix)%1)*360)+' 22 22)');
 }
}
let lastSourcePaint=-Infinity,lastSourceLanguage=null,lastSourceFrame=null;
function paintEnergySources(f,source){
 const now=performance.now(),running=playing||globalThis.ogNovaControls?.getState()?.playing;
 if(lastSourceLanguage===lang&&now-lastSourcePaint<1000&&(running||f===lastSourceFrame))return;
 lastSourcePaint=now;lastSourceLanguage=lang;lastSourceFrame=f;
 const revUnit=t('OR_REV_S'),revolution=source.speed,multiplier=source.multiplier;
 $('orbSourceEquationLabel').textContent=t('OR_ENERGY_S')+' =';
 $('orbSourceSpark').textContent=t('OR_SOURCE_SPARK',{VALUE:fmt(f.sourceSpark)})+t('OR_');
 $('orbSourceBoost').textContent=t('OR_SOURCE_BOOST',{VALUE:fmt(multiplier)});
 $('orbSourceOrbitSpeed').textContent=t('OR_ORBIT')+' '+fmt(revolution)+' '+revUnit;
 $('orbSourceBase').textContent=t('OR_CORE_PULSE_AUTO_CLICK')+' +'+fmt(source.core)+' / '+t('OR_S');
 const hidePulse=W.cmp(source.core,0)===0;$('orbSourceBase').hidden=hidePulse;$('orbSourceBase').previousElementSibling.hidden=hidePulse;
 $('orbSourceTotal').textContent='+'+fmt(source.total)+' / '+t('OR_S');
 const label=k=>t('OR_PRODUCTION_FACTOR_LABELS_'+k);
 const parts=items=>{
  const merged=new Map();
  for(const [k,v] of items)if(W.cmp(v,1)!==0)merged.set(k,merged.has(k)?W.mul(merged.get(k),v):v);
  return [...merged].filter(([,v])=>W.cmp(v,1)!==0).map(([k,v])=>label(k)+' ×'+fmt(v)).join(' × ')||'1';
 };
 const factors=source.sourceFactors,power=factors.find(([k])=>k==='challengePower')?.[1]??1,heat=factors.find(([k])=>k==='heat')?.[1]??1;
 const orbitPower=factors.find(([k])=>k==='orbitPower')?.[1]??1;
 let expr=parts(factors.filter(([k])=>!['heat','challengePower','orbitPower'].includes(k)));
 if(orbitPower!==1){const base=W.mul(...factors.filter(([k])=>!['heat','challengePower','orbitPower'].includes(k)).map(([,v])=>v)),orbit=f.sourceOrbitBase??1;expr='('+t('SN_ORBIT_PRODUCTION_MULTIPLIER')+' ×'+fmt(orbit)+') ^'+fmt(orbitPower)+' × '+t('MAIN_ENERGY_OUTPUT')+' ×'+fmt(W.div(base,orbit));}
 if(heat!==1)expr='('+expr+') ^'+fmt(heat);
 if(power!==1)expr='('+expr+' × '+fmt(source.internalSpeed)+') ^'+fmt(power)+' ÷ '+fmt(source.internalSpeed);
 if(source.postSparkSpeed!==1)expr+=' × '+label('sparkSpeed')+' ×'+fmt(source.postSparkSpeed);
 $('orbSourceMultiplierDetail').textContent=t('OR_TOTAL_MULTIPLIER')+' = '+(W.cmp(multiplier,0)===0?'0':expr)+' = ×'+fmt(multiplier);
 $('orbSourceSpeed').textContent=t('OR_REVOLUTION')+' = '+t('OR_BASE')+' 1 '+revUnit+
 (source.speedFactors.some(([,v])=>W.cmp(v,1)!==0)?' × '+parts(source.speedFactors):'')+
 (source.timeFactors.some(([,v])=>W.cmp(v,1)!==0)?' × ['+t('OR_SOURCE_TIME_FACTORS')+'] '+parts(source.timeFactors):'')+' = '+fmt(revolution)+' '+revUnit;
 const chain=$('orbSourceChain');chain.replaceChildren();
 const chainColor=i=>i===0?'#7ee9ef':planetColors[i].split(',')[0];
 for(const i of Array.from({length:8},(_,i)=>7-i).filter(i=>(started||globalThis.ogSimulationOwner==='supernova')&&orbitUnlocked(f,i))){
  const name=el('span','og-source-colored',orbitName(i),chain);name.style.color=chainColor(i);
  el('span','og-source-arrow',' −(',chain);
  const amount=el('span','og-source-colored','+'+fmt(source.rates[i]||0)+' / '+t('OR_S'),chain);amount.style.color=chainColor(i);
  el('span','og-source-arrow',') → ',chain);
 }
 if(chain.childElementCount){const end=el('span','og-source-colored',t('STAR_ENERGY'),chain);end.style.color=chainColor(0)}
 chain.hidden=!chain.childElementCount;
}
function paintPanels(){if(!frame)return;if(upgradeId!==null)lastUpgradeId=upgradeId;paintAutoControl();paintGameAutomation();const f=frame,readOnly=globalThis.ogSimulationMode==='case'||!globalThis.ogNovaControls?.getState()?.started,m=new Set(f.nodes),u=f.upgrades,p=f.purchases,tier=model.rules.tierBase({upgrade:u[4],star:m.has(18),bonus:.02*(f.levels?.Na||0),anomaly:f.completedChallenges?.includes(6),challenge:f.challenge===6}),A=f.active>1e-9;
 const source=model.productionDisplay(f);paintEnergySources(f,source);const compact=fmt;$('orbEnergy').textContent=compact(f.energy);$('orbEnergy').title=fmt(f.energy);$('orbWalletTitle').textContent=t("OR_RESOURCES");$('orbWalletDust').textContent=compact(f.dust||0);$('orbWalletCores').textContent=compact(f.cores||0);$('orbWalletDarkLabel').textContent=t("OR_DARK_MATTER");$('orbWalletOriginLabel').textContent=t("OR_ORIGIN");const dm=f.darkMatter??f.blackhole?.dm,dark=dm==null?null:typeof dm==='string'&&Number.isFinite(Number(dm))&&Number(dm)<1e300?Number(dm):dm;$('orbWalletDark').textContent=dark==null?'—':compact(dark);const origin=f.genesis?.origin??f.origin;$('orbWalletOrigin').textContent=origin==null?'—':compact(origin);$('orbOverdriveValue').textContent='×'+Number(f.overdrive??1).toFixed(2);const odPct=100*Math.max(0,Math.min(1,((f.overdrive??1)-1)/Math.max(.001,(f.overdriveMax??1.1)-1)));$('orbOverdriveBar').style.width=odPct+'%';$('orbCoreTouch').style.setProperty('--core-progress',odPct+'%');syncCoreTouch();$('orbCoreTouch').title=t("OR_TOUCH_CORE_MAX_10_PER_GAME_SECOND");$('orbCoreTouch').setAttribute('aria-label',$('orbCoreTouch').title);$('orbCoreFlow').textContent=t('OR_TIME_2')+' ×'+(typeof source.clock==='number'?source.clock.toFixed(2):fmt(source.clock));$('orbTouchReadout').textContent='+'+fmt(f.autoTouchEnergy||0)+' / '+t("OR_TOUCH");$('orbRate').textContent='+'+fmt(source.total)+' / '+t("OR_S");$('orbDust').textContent=fmt(f.dust);$('orbReward').textContent=fmt(f.totalEarnedDust??f.earned);$('orbReward').previousElementSibling.textContent=t('OR_CUM_DUST');$('orbRound').textContent=fmt(f.totalCollapses??f.rounds);$('orbTime').textContent=timeText(globalThis.ogSimulationOwner==='supernova'?f.time:cursor);$('starLiveTime').textContent=$('orbTime').textContent;$('starLiveDust').textContent=fmt(f.dust);$('starLiveDustRate').textContent='+'+fmt(W.mul(f.passiveDustRate||0,source.clock))+' / '+(t("OR_S"));$('starLiveCount').textContent=displaySets()[0].size+' / 37';
 const chargePercent=A?100:Math.max(0,Math.min(100,100*(1-f.charge/Math.max(.01,f.chargeTotal))));
 $('orbSyzygyStatus').textContent=t(A?'OR_ACTIVE':'OR_CHARGING',{SECONDS:fmt(A?f.active:f.charge)});
 $('orbSyzygyPercent').textContent=A?t('OR_CONJ_ACTIVE_BADGE'):Math.floor(chargePercent)+'%';
 $('orbSyzygyFactor').textContent='×'+fmt(f.conjunctionEnergy);$('orbSyzygySpeed').textContent='×'+fmt(f.conjunctionSpeed);
 const chargeProgress=A?100*f.active/f.duration:chargePercent;$('orbChargeBar').style.width=chargeProgress+'%';$('orbChargeRing').setAttribute('stroke-dasharray',chargeProgress+' 100');
 $('orbSyzygyAction').textContent=A?t('OR_CONJ_ACTIVE_BADGE'):f.charge<=1e-9?t("OR_READY_TO_ACTIVATE"):t('OR_SYZYGY');
 $('orbGravityLevel').textContent='Lv '+fmt(f.gravity);const wellBuy=model.affordableWell(f);$('orbGravityPrice').textContent=fmt(wellBuy.cost);$('orbGravityAction').textContent=t('OR_WELL_BUY',{NUMBER_1:fmt(wellBuy.count||1)});$('orbGravityGain').textContent=t('OR_WELL_GAIN',{PERCENT:fmt(100*(.06+.01*u[7]+.02*m.has(23)+.03*m.has(26)+.01*(f.levels?.N||0)+(f.completedChallenges?.includes(0)?.03:0)))});
 $('orbGravityAction').disabled=readOnly;$('orbSyzygyAction').disabled=readOnly;$('orbGravityFactor').textContent='×'+fmt(f.gravityFactor);$('orbGravityAction').classList.toggle('og-action-ready',W.cmp(f.energy,f.gravityPrice)>=0);$('orbSyzygyAction').classList.toggle('og-action-ready',!A&&f.charge<=1e-9);
 const challengeBlocked=f.challenge!=null,canCollapse=!challengeBlocked&&W.cmp(f.reward,0)>0,recommended=canCollapse&&f.recommended;$('orbCollapseBlocked').hidden=!challengeBlocked;$('starCollapseBlocked').hidden=!challengeBlocked;$('orbCollapseCaption').textContent=canCollapse?'COLLAPSE READY':'LAYER 1 · COLLAPSE';$('orbUniverseCaption').textContent=(t("OR_STATUS"));
 $('orbCollapsePending').hidden=canCollapse;$('orbCollapse').hidden=!canCollapse;$('orbCollapse').disabled=readOnly||challengeBlocked;$('orbCollapse').classList.toggle('og-collapse-ready',canCollapse);$('orbCollapseCard').classList.toggle('og-picked',mechanic==='collapse');
 const sourceCard=document.querySelector('.og-energy-sources');sourceCard.classList.toggle('og-picked',mechanic==='sources');sourceCard.setAttribute('aria-pressed',String(mechanic==='sources'));
 $('orbCollapse').setAttribute('aria-pressed',String(mechanic==='collapse'));$('orbCollapse').title=t('OR_COLLAPSE_INSPECT');
 const collapsePercent=100*Math.max(0,Math.min(1,W.log(W.max(1,f.peak))/12));$('orbCollapseState').textContent=canCollapse?t(recommended?'OR_RECOMMENDED_EST':'OR_COLLAPSE_READY'):collapsePercent.toFixed(1)+'%';$('orbCollapseState').classList.toggle('og-recommended',recommended);
 OGResetTimers.paint('orbCollapse',f.roundGameTime??0,f.bestCollapseGameTime);OGResetTimers.paint('starCollapse',f.roundGameTime??0,f.bestCollapseGameTime);
 $('orbCollapseReward').textContent='+'+fmt(f.reward);$('orbCollapseRecommended').hidden=!recommended;$('starCollapseRecommended').hidden=!recommended;
 $('orbCollapseProgress').style.width=collapsePercent+'%';$('starCollapseProgress').style.width=collapsePercent+'%';$('starCollapseCaption').textContent=canCollapse?'COLLAPSE READY':'NEXT COLLAPSE';$('starCollapsePending').hidden=canCollapse;$('starCollapseAction').hidden=!canCollapse;$('starCollapseAction').disabled=readOnly||challengeBlocked;$('starCollapseGain').textContent='+'+fmt(f.reward);$('starCollapsePercent').textContent=canCollapse?t(recommended?'OR_RECOMMENDED_EST':'OR_COLLAPSE_READY'):collapsePercent.toFixed(1)+'%';$('starCollapsePercent').classList.toggle('og-recommended',recommended);$('starCollapseInfo').textContent=canCollapse?t('OR_COLLAPSE_GAIN',{DUST:fmt(f.reward)}):t('OR_COLLAPSE_THRESHOLD',{ENERGY:fmt(f.peak)});
 $('orbCollapseThreshold').textContent=t('OR_COLLAPSE_ENERGY',{ENERGY:fmt(f.energy)});$('orbCollapseThreshold').title=t('OR_COLLAPSE_THRESHOLD',{ENERGY:fmt(f.peak)});$('orbCollapseStats').textContent=t('OR_COLLAPSE_STATS',{DUST:fmt(f.dust),COUNT:fmt(f.totalCollapses??f.rounds)});const dustExponent=.5+.1*m.has(20)+.02*(f.levels?.Ca||0);$('orbCollapseDustBoost').textContent=t('OR_COLLAPSE_DUST_BOOST',{BOOST:fmt(W.pow(W.add(1,f.dust),dustExponent)),EXP:Number(dustExponent.toFixed(2)).toString()});
 $('orbCoreMechanic').classList.toggle('og-picked',mechanic==='overdrive');$('orbCoreMechanic').setAttribute('aria-pressed',String(mechanic==='overdrive'));$('orbSyzygy').classList.toggle('og-picked',mechanic==='conjunction');$('orbSyzygy').classList.toggle('og-sim-active',A);$('orbGravity').classList.toggle('og-picked',mechanic==='gravity');$('orbGravity').classList.toggle('og-sim-active',f.gravity>0);
 $('orbBuyAll').disabled=readOnly||(!f.prices.some((v,i)=>i<f.maxorb&&W.cmp(v,f.energy)<=0)&&!wellBuy.count);$('orbBuyAll').textContent=t("OR_BUY_ALL");
 $('orbCount').textContent=model.base.filter((_,i)=>orbitUnlocked(f,i)).length+' / 8';$('orbUpgradeCount').textContent=t('OR_UPGRADE_COUNT',{COUNT:u.reduce((a,b)=>a+b,0)});
 for(const row of $('orbOrbitCards').children){const i=+row.dataset.orbit,locked=!orbitUnlocked(f,i),b=row.querySelector('.og-orbit-card'),next=row.querySelector('.og-next-buy'),owned=W.cmp(f.orbits[i],0)>0,buy=model.affordableOrbit(f,i),affordable=!locked&&buy.count>0,n=p[i],T=model.rules.tierCount(n);
 row.hidden=false;row.classList.toggle('og-locked',locked);row.classList.toggle('og-producing',!locked&&owned);row.classList.toggle('og-sim-active',!locked&&owned);row.classList.toggle('og-picked',i===orbitId);b.setAttribute('aria-pressed',String(i===orbitId));b.classList.toggle('og-picked',i===orbitId);
 b.querySelector('.og-orbit-amount').textContent=locked?'':fmt(f.orbits[i]);b.querySelector('.og-orbit-buy').textContent=t('OR_PURCHASED',{COUNT:fmt(n)});b.querySelector('.og-orbit-tier-cell').title=t('OR_PURCHASED',{COUNT:fmt(n)});
 b.querySelector('.og-tier-label').textContent='T'+fmt(T);b.querySelector('.og-tier-extra').textContent='×'+fmt(model.rules.tierMultiplier(tier,n));
 [...b.querySelectorAll('.og-tier-dots i')].forEach((dot,k)=>dot.classList.toggle('on',k<(typeof n==='string'?(/^\d+$/.test(n)?Number(BigInt(n)%10n):0):n%10)));
 b.querySelector('.og-orbit-rate').textContent=locked?orbitUnlockHint(f,i):'+'+fmt(source.rates[i]||0)+' '+outputUnit(i);
 b.querySelector('.og-unlock-hint').textContent='';
 next.querySelector('.og-orbit-cost').textContent=locked?'':fmt(buy.cost);
 next.disabled=!affordable||readOnly;next.classList.toggle('og-affordable',affordable);next.querySelector('.og-next-label').textContent=locked?t("OR_LOCKED"):(t("OR_BUY"))+' ×'+(buy.count?fmt(buy.count):1);next.querySelector('.og-next-state').textContent='';next.setAttribute('aria-label',locked?t('OR_ORBIT_LOCKED'):next.querySelector('.og-next-label').textContent+uiSeparator()+fmt(buy.cost));next.title=locked?t('OR_ORBIT_LOCKED'):affordable?t('OR_READY_TO_BUY'):t('OR_WAIT_ENERGY');

 }
 for(const b of $('orbUpgradeCards').children){const i=+b.dataset.upgrade;b.classList.toggle('og-acquired',!!u[i]);b.classList.toggle('og-affordable',!u[i]&&W.cmp(f.energy,model.upgradeCosts[i])>=0);b.classList.toggle('og-picked',i===upgradeId);b.setAttribute('aria-pressed',String(i===upgradeId));b.querySelector('.og-upgrade-price').textContent=u[i]?t('OR_UPGRADE_ACTIVE'):fmt(model.upgradeCosts[i]);b.querySelector('.og-upgrade-state').textContent=u[i]?'✓':W.cmp(f.energy,model.upgradeCosts[i])>=0?'＋':'◇'}
 $('orbUpgradeInspect').hidden=false;$('orbUpgradeInspect').classList.remove('og-inspect-empty');$('orbUpgradePurchase').style.visibility='';const inspected=lastUpgradeId;$('orbUpgradeInspectName').textContent=upgradeName(inspected);$('orbUpgradeInspectEffect').textContent=t("UPGRADE_EFFECT_"+(inspected));const inspectBuy=$('orbUpgradePurchase');inspectBuy.textContent=u[inspected]?t('OR_UPGRADE_ACTIVE'):words()[13]+uiSeparator()+fmt(model.upgradeCosts[inspected]);inspectBuy.disabled=readOnly||!!u[inspected]||W.cmp(f.energy,model.upgradeCosts[inspected])<0;
 paintOrbitMotion();
}
function displaySets(){return frame?[new Set(frame.nodes),new Set(frame.previous)]:[selected,previous]}
function nodeGroup(i){return groupIds.find(x=>i>=x[1]&&i<=x[2])}
function renderConstellations(m){const root=$('starConstellations');root.replaceChildren();const pole=el('div','og-constellation og-polaris',undefined,root);pole.dataset.constellation='polaris';pole.tabIndex=0;pole.setAttribute('role','button');pole.style.setProperty('--constellation',data.colors[0]);const ph=el('div','og-constellation-head',undefined,pole);el('span','og-constellation-symbol','●',ph);const pn=el('strong','',starName(0),ph);el('span','og-constellation-latin','POLARIS',pn);el('small','',m.has(0)?'1/1':'0/1',ph);for(let k=0;k<groupIds.length;k++){const [key,a,b]=groupIds[k],count=all.filter(i=>i>=a&&i<=b&&m.has(i)).length,total=b-a+1,complete=count===total,row=el('div','og-constellation'+(complete?' og-complete':''),undefined,root);row.dataset.constellation=key;row.tabIndex=0;row.setAttribute('role','button');row.classList.toggle('og-constellation-picked',lastFormulaGroup===key);row.setAttribute('aria-pressed',String(lastFormulaGroup===key));row.style.setProperty('--constellation',data.colors[a]);const head=el('div','og-constellation-head',undefined,row);el('span','og-constellation-symbol','●',head);const cn=el('strong','',t(key),head);el('span','og-constellation-latin',['LYRA','PYXIS','FORNAX','HOROLOGIUM','PHOENIX'][k],cn);el('small','',count+'/'+total,head);el('p','',((complete?t("OR_COMPLETE"):t("OR_INCOMPLETE")))+t("CONSTELLATION_EFFECT_"+(k)),row)}}

function renderNode(){const [m,p]=displaySets(),i=focused;renderConstellations(m);$('starSelectedDetail').hidden=i===null;$('starDetailDock').hidden=i===null;$('starLegend').hidden=i!==null;
 $('starSelection').textContent=t('STAR_SUMMARY',{COUNT:m.size,COST:cost(m),TOTAL:cost(new Set(all)),PREVIOUS:p.size});

 if(i===null){$('starFocusLabel').textContent=t('OR_SELECT_NODE');$('starToggleNode').disabled=true;return}
 const g=nodeGroup(i);$('starNodeIcon').style.setProperty('--star',data.colors[i]);$('starDetailDock').style.setProperty('--star',data.colors[i]);$('starNodeGroup').textContent=(g?t(g[0]):t('OR_NODE_ROOT'));$('starNodeName').textContent=starName(i);$('starFocusLabel').textContent='';$('starNodeCost').textContent=t('OR_COST_LABEL',{COST:fmt(data.cost[i])});$('starNodeDetail').textContent=t("STAR_EFFECT_"+(i));
 const designation=data.designations[i];$('starNodeDesignation').textContent=designation||(t("OR_DESIGNATION_UNVERIFIED"));$('starNodeStatus').textContent=m.has(i)?(t("OR_OWNED_2")||'Owned'):words()[i===0||adj[i].some(j=>m.has(j))?13:14];
 const b=$('starToggleNode'),canBuy=starPurchaseActive();b.textContent=words()[m.has(i)?12:13];b.disabled=!canBuy||m.has(i)||W.cmp(frame?.dust??0,data.cost[i])<0||(i!==0&&!adj[i].some(j=>m.has(j)));
}
let mapLang='';let novaProjection=null;
function focusNode(i){if(i!==null){lastFormulaStar=i;lastFormulaGroup=null;rememberFormula()}focused=i;orbitId=upgradeId=mechanic=null;$('starMessage').textContent='';paintPanels();renderMap();if(i!==null)globalThis.OGFormulaPrefab?.selectCurrent('II')}
function renderMap(force=false){const [m,p]=displaySets(),simulated=started||globalThis.ogSimulationOwner==='supernova'&&!!globalThis.ogNovaControls?.getState()?.started,key=lang+':'+simulated+':'+starPurchaseActive()+':'+[...m].join(',')+':'+[...p].join(',')+':'+focused+':'+lastFormulaGroup+':'+all.filter(i=>(frame?.dust??0)>=data.cost[i]).join(',');
 if(!force&&key===mapKey)return;mapKey=key;const root=$('starMap');
 if(force||mapLang!==lang||!root.querySelector('svg')){mapLang=lang;root.replaceChildren();const canvas=svg('svg',{viewBox:'60 72 850 575',role:'group','aria-label':t('STAR_MAP')},root);
 for(let i=0;i<95;i++){const x=65+((i*109.17+30)%838),y=78+((i*71.51+15)%560);svg('circle',{cx:x,cy:y,r:i%9===0?1.1:.45,fill:'#b9d9f5',opacity:i%9===0?.45:.16},canvas)}
 const [cx,cy]=data.positions[0];for(const r of [64,128,192,256,320,384,448])svg('circle',{cx,cy,r,class:'og-map-guide',fill:'none'},canvas);for(let a=0;a<360;a+=30){const rad=a*Math.PI/180;svg('line',{x1:cx,y1:cy,x2:cx+550*Math.cos(rad),y2:cy+550*Math.sin(rad),class:'og-map-radial'},canvas)}
 for(const [a,b] of data.edges){const x=data.positions[a],y=data.positions[b];svg('line',{x1:x[0],y1:x[1],x2:y[0],y2:y[1],class:'og-star-edge','data-a':a,'data-b':b,style:'--edge-star:'+data.colors[b]},canvas)}
 for(const [x,y,key,n,latin] of [[235,345,'STAR_LYRA',1,'LYRA'],[760,340,'STAR_PYXIS',8,'PYXIS'],[174,590,'STAR_FORNAX',15,'FORNAX'],[735,477,'STAR_CLOCK',22,'HOROLOGIUM'],[620,574,'STAR_PHOENIX',29,'PHOENIX']]){const label=svg('text',{x,y,class:'og-star-label','text-anchor':'middle',style:'--group-color:'+data.colors[n]},canvas);svg('tspan',{x,dy:0},label).textContent=t(key);svg('tspan',{x,dy:15,class:'og-map-latin'},label).textContent=latin;}
 for(const i of all){const [x,y]=data.positions[i],name=starName(i),g=svg('g',{class:'og-star-node','data-node':i,transform:'translate('+x+' '+y+')',role:'button',tabindex:0,'aria-label':name+uiSeparator()+data.cost[i],'aria-pressed':'false',style:'--star:'+data.colors[i]},canvas);
 svg('title',{},g).textContent=name+uiSeparator()+data.cost[i]+uiSeparator()+t("STAR_EFFECT_"+(i));svg('circle',{r:i===0?17:12,class:'og-star-ring'},g);svg('circle',{r:3,class:'og-star-unowned-dot'},g);svg('path',{d:'M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z',class:'og-star-core'},g);svg('circle',{r:i===0?22:16,class:'og-star-focus'},g);svg('text',{y:i===0?27:20,...([11,23,24].includes(i)?{x:-19,y:3,'text-anchor':'end'}:{})},g).textContent=data.cost[i];svg('circle',{r:15,fill:'transparent'},g);
 g.addEventListener('click',e=>{e.stopPropagation();focusNode(i)});g.addEventListener('dblclick',e=>{e.stopPropagation();e.preventDefault();focusNode(i);manual('star',i)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusNode(i)}})}
 }
 for(const line of root.querySelectorAll('.og-star-edge'))line.classList.toggle('og-on',m.has(+line.dataset.a)&&m.has(+line.dataset.b));
 for(const g of root.querySelectorAll('.og-star-node')){const i=+g.dataset.node,own=m.has(i);g.classList.toggle('og-owned',own);const reachable=!own&&(i===0||adj[i].some(j=>m.has(j)));g.classList.toggle('og-reachable',reachable);g.classList.toggle('og-available',simulated&&reachable&&W.cmp(frame?.dust??0,data.cost[i])>=0);g.classList.toggle('og-snapshot',p.has(i));g.classList.toggle('og-focused',i===focused);g.setAttribute('aria-pressed',String(i===focused))}
 renderNode();
}
function starPurchaseActive(){return globalThis.ogSimulationMode!=='case'&&!!globalThis.ogNovaControls?.getState()?.started}
function toggleNode(){if(focused!==null&&starPurchaseActive())manual('star',focused)}
function eventLabel(f){if(f.event==='collapseBuy')return t('OR_EVENT_COLLAPSE_BUY',{ROUND:f.collapseRound,DUST:fmt(f.gain),COUNT:f.purchased.length});if(f.event==='collapse')return t('OR_EVENT_COLLAPSE',{DUST:fmt(f.gain)});if(f.event==='buy')return t('OR_EVENT_BUY',{NODE:starName(f.bought)});if(f.event==='manual')return words()[11]+uiSeparator()+f.manualKind;if(f.event==='complete')return t('OR_EVENT_COMPLETE');return t('OR_EVENT_ROUND',{ROUND:f.rounds+1})}
function buildRoute(){
 const automation=caseAutomation;
 const config=OGSimulationSettings.caseReplay();
 const result=SupernovaModel.simulate({fromStart:true,...config,seconds:3600*2.53/config.timeFlow,route:OG_BEST_ROUTE.rounds,automation,policy:'off',gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false});
 const stages=result.events.filter(e=>e.kind==='collapseBuy');routeStepEnds=stages.map(e=>e.time);routeStarts=stages.map((_,i)=>i?routeStepEnds[i-1]:0);
 $('orbRouteTime').textContent=timeText(result.elapsed);
 const timeline=result.points;if(result.halt==='complete')timeline.push({...timeline.at(-1),event:'complete'});
 return timeline;
}
function setFrames(f,position=0,light=false){pause(true);frames=f;duration=f[f.length-1]?.time||0;cursor=Math.min(duration,Math.max(0,position));$('orbTimeline').min=Math.round((frames[0]?.time||0)*1000);$('orbTimeline').max=Math.round(duration*1000);if(!light){mapKey='';drawChart()}seek(cursor)}
const {paintAutoControl,paintGameAutomation}=createOGAutomationPanel({prefs:automationPrefs,getFrame:()=>frame,onChange:()=>changeAutomation(),planetColors});
 globalThis.ogRefreshAutomationPanel=()=>{paintAutoControl();paintGameAutomation()};
const saveLinkedAuto=automationPrefs.save;
globalThis.ogGameStarState=()=>gameAuto.stars;
globalThis.ogGenesisAutoState=kind=>!!gameAuto.genesis[kind];
globalThis.ogSetGenesisAuto=(kind,v)=>{if(!(kind in gameAuto.genesis)||globalThis.ogSimulationMode==='case')return;gameAuto.genesis[kind]=!!v;saveLinkedAuto();changeAutomation();document.dispatchEvent(new Event('og:genesis-auto'))};
globalThis.ogSetGameStars=(v,recompute=true)=>{gameAuto.stars=!!v;saveLinkedAuto();paintAutoControl();paintGameAutomation();if(recompute)changeAutomation()};
globalThis.ogFactoryStarState=()=>initialAuto.stars;
globalThis.ogSetFactoryStars=(v,recompute=true)=>{initialAuto.stars=!!v;saveLinkedAuto();paintAutoControl();if(recompute)changeAutomation()};
globalThis.ogLowerAutomation=automationPrefs.snapshot;
function changeAutomation(){paintGameAutomation();if(globalThis.ogSimulationMode!=='case')globalThis.ogNovaControls?.refreshAutomation()}
function canCoreTouch(){return globalThis.ogSimulationMode!=='case'&&!!globalThis.ogNovaControls?.getState()?.playing}
function syncCoreTouch(){$('orbCoreTouch').disabled=!canCoreTouch()}
globalThis.ogSyncCoreTouch=syncCoreTouch;
function floatCoreGain(gain){
 const core=$('orbCoreTouch'),host=core.closest('.og-energy');if(!host)return;
 const a=core.getBoundingClientRect(),b=host.getBoundingClientRect(),n=document.createElement('span');
 n.className='og-core-gain';n.setAttribute('aria-hidden','true');n.textContent='+'+fmt(gain);
 n.style.setProperty('--gain-x',(a.left-b.left+a.width/2)+'px');
 n.style.setProperty('--gain-y',(a.top-b.top+a.height/2)+'px');
 n.style.setProperty('--gain-drift',((host.childElementCount%3)-1)*9+'px');
 host.append(n);n.addEventListener('animationend',()=>n.remove(),{once:true});setTimeout(()=>n.remove(),850);
 const active=host.querySelectorAll('.og-core-gain');if(active.length>12)active[0].remove();
}
$('orbCoreTouch').addEventListener('click',()=>{if(!canCoreTouch())return;const gain=globalThis.ogNovaControls?.coreTouch();if(gain!=null&&W.cmp(gain,0)>0)floatCoreGain(gain)});
function manual(kind,i){
 if(globalThis.ogSimulationMode==='case'||!globalThis.ogNovaControls?.getState()?.started)return false;
 globalThis.ogNovaControls.branch({kind:'lower',action:kind,index:i});return true;
}
function renderRouteSteps(){const root=$('orbRouteSteps');root.replaceChildren();OG_BEST_ROUTE.rounds.slice(0,routeStepEnds.length).forEach((r,i)=>{const b=el('button','',undefined,root);b.type='button';el('strong','',t('OR_ROUTE_STEP',{ROUND:i+1}),b);el('small','',t('OR_ROUTE_STEP_DESC',{TIME:timeText((routeStepEnds[i]??(r.time))-(routeStarts[i]??0)),DUST:fmt(frames.find(f=>f.time===routeStepEnds[i]&&f.event==='collapseBuy')?.gain??r.dust),COUNT:r.bought.length}),b);b.addEventListener('click',()=>{pause();seek(routeStarts[i])})})}
function loadCase(){pause(true);started=false;mode='route';$('orbRouteControls').hidden=false;setFrames(buildRoute());renderRouteSteps();renderNode()}
function renderOutputs(){if(!frame)return;const f=frame,root=$('starResults');const values=[['STAR_ENERGY',f.energy],['OR_PEAK_ENERGY',f.totalPeak??f.peak],['OR_GAME_RATE',f.gameRate],['OR_TOTAL_FLOW',f.flow],['STAR_DUST',f.dust],['STAR_EARNED',f.totalEarnedDust??f.earned],['STAR_REWARD',f.reward],['OR_ROUND',f.totalCollapses??f.rounds]];
 for(const [i,[k,v]] of values.entries()){let item=root.children[i];if(!item){item=el('div','',undefined,root);el('span','',t(k),item);el('b','',undefined,item)}item.dataset.metric=k;item.firstElementChild.textContent=t(k);item.lastElementChild.textContent=fmt(v);item.hidden=v==null||v===0||v==="0"||W.cmp(v,0)===0}
}
function seek(t0){
 if(!frames.length)return;cursor=Math.min(duration,Math.max(frames[0].time,t0));if(cursor>0)started=true;
 let lo=0,hi=frames.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(frames[mid].time<=cursor+1e-9)lo=mid;else hi=mid}
 index=lo;frame=started?frames[lo]:{...frames[0],energy:0,peak:0,totalPeak:0,flow:0,rate:0,gameRate:0,reward:0,recommended:false,gravity:0,active:0,orbits:Array(8).fill(0),purchases:Array(8).fill(0),orbitRates:Array(8).fill(0),orbitTurns:Array(8).fill(0),orbitPhase:Array(8).fill(0),nodes:[],previous:[],sourceSpark:0};
 $('orbTimeline').value=Math.round(cursor*1000);$('orbTimeline').style.setProperty('--timeline-progress',(duration>0?100*cursor/duration:0)+'%');$('orbTimelineLabel').textContent=timeText(cursor)+' / '+timeText(duration);$('orbTimelineEvent').textContent=eventLabel(frame);
 if(!$('view-orbital').hidden){paintPanels();renderMap()}else paintGameAutomation();renderOutputs();globalThis.ogNovaControls?.previewCase(frame);timelineChart.update(cursor,0,duration,frames);
 const selectedRound=routeStarts.reduce((n,start,i)=>cursor+1e-9>=start?i:n,-1);for(let i=0;i<$('orbRouteSteps').children.length;i++){const b=$('orbRouteSteps').children[i],active=i===selectedRound;b.classList.toggle('og-picked',active);b.setAttribute('aria-pressed',String(active))}
 globalThis.OGSimulationSession?.publish();
}
function casePlaybackLabel(on){const label=t(on?'OR_PAUSE':'OR_PLAY');for(const id of ['orbPlay','snPlay'])$(id).textContent=label}
function pause(internal=false){playing=false;globalThis.ogOrbitalPlaying=false;cancelAnimationFrame(raf);casePlaybackLabel(false);globalThis.ogUpdateSimulationLocks?.();if(!internal&&frames.length&&started)seek(cursor)}
function play(){if(globalThis.ogSimulationMode!=='case'){globalThis.ogNovaControls?.play();return}if(!frames.length)return;if(playing){pause();return}if(cursor>=duration)seek(0);started=true;playing=true;globalThis.ogOrbitalPlaying=true;seek(cursor);lastTick=performance.now();lastPaint=0;casePlaybackLabel(true);raf=requestAnimationFrame(tick)}
function tick(now){if(!playing)return;if(document.hidden){lastTick=now;raf=requestAnimationFrame(tick);return}const delta=Math.max(0,(now-lastTick)/1000);lastTick=now;cursor=Math.min(duration,cursor+delta*Number($('orbSpeed').value));if(globalThis.ogSimulationPanelVisible?.())timelineChart.moveCursor(cursor);if(!lastPaint||now-lastPaint>=OGSimulationSession.UI_REFRESH_MS){seek(cursor);lastPaint=lastPaint?now-(now-lastPaint)%OGSimulationSession.UI_REFRESH_MS:now}else if(!$('view-orbital').hidden)paintOrbitMotion();if(cursor>=duration){seek(duration);pause(true);return}raf=requestAnimationFrame(tick)}
const timelineChart=OGTimelineChart($('starCurve'),$('orbChartLegend'),chartSeries);
function userOrbSeek(pos){pause(true);seek(pos)}
function drawChart(){if(frames.length&&globalThis.ogSimulationPanelVisible?.()&&globalThis.ogSimulationMode==='case')timelineChart.draw(frames,duration,cursor,userOrbSeek)}
$('orbUpgradePurchase').addEventListener('click',()=>{manual('upgrade',lastUpgradeId)});
$('orbBuyAll').addEventListener('click',()=>manual('allOrbits'));
function inspectCore(){selectPanel('mechanic','overdrive',true)}
 $('orbCoreMechanic').addEventListener('click',inspectCore);
 $('orbCoreMechanic').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();inspectCore()}});
 const sourcesPanel=document.querySelector('.og-energy-sources');
function inspectSources(){selectPanel('mechanic','sources',true)}
sourcesPanel.addEventListener('click',inspectSources);sourcesPanel.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();inspectSources()}});

function inspectConstellation(e){const row=e.target.closest('[data-constellation]');if(!row)return;const k=row.dataset.constellation;if(k==='polaris'){focusNode(0);return}focused=orbitId=upgradeId=mechanic=null;lastFormulaGroup=k;rememberFormula();paintPanels();renderMap();globalThis.OGFormulaPrefab?.selectCurrent('II')}
$('starConstellations').addEventListener('click',inspectConstellation);
$('starConstellations').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.closest('[data-constellation]')){e.preventDefault();inspectConstellation(e)}});
$('starCollapseAction').addEventListener('click',()=>manual('collapse'));$('starMap').addEventListener('click',e=>{if(!e.target.closest('.og-star-node'))focusNode(null)});$('orbCollapseCard').addEventListener('click',e=>{if(e.target.closest('#orbCollapse')&&manual('collapse'))return;selectPanel('mechanic','collapse')});$('orbCollapseCard').addEventListener('keydown',e=>{if(e.target===$('orbCollapseCard')&&['Enter',' '].includes(e.key)){e.preventDefault();selectPanel('mechanic','collapse')}});$('orbSyzygy').addEventListener('click',e=>{if(!e.target.closest('#orbSyzygyAction')||!manual('conjunction'))selectPanel('mechanic','conjunction')});$('orbGravity').addEventListener('click',e=>{if(!e.target.closest('#orbGravityAction')||!manual('wellMax'))selectPanel('mechanic','gravity')});
document.addEventListener('click',e=>{if(!e.target.closest('#view-orbital')||e.target.closest('.og-orbit-card,.og-next-buy,.og-upgrade-card,.og-upgrade-inspect,.og-mechanic,.og-overdrive-readout,.og-collapse-card,.og-energy-sources,.og-constellation,.og-star-node,.og-select-wrap,#ogFormulaPopup,.og-formula-trigger,.og-formula-link,.og-formula-dock,.og-named-equation,#orbGameAuto'))return;if(focused===null&&orbitId===null&&upgradeId===null&&mechanic===null)return;focused=orbitId=upgradeId=mechanic=null;paintPanels();renderMap()});
$('starToggleNode').addEventListener('click',toggleNode);
$('orbAutoCollapse').addEventListener('click',()=>{initialAuto.collapse=!initialAuto.collapse;saveLinkedAuto();paintAutoControl();changeAutomation()});

$('orbFactoryStars').addEventListener('click',()=>globalThis.ogSetFactoryStars(!initialAuto.stars));
$('orbFactoryConjunction').addEventListener('click',()=>{initialAuto.conjunction=!initialAuto.conjunction;saveLinkedAuto();paintAutoControl();changeAutomation()});
$('orbFactoryBuy').addEventListener('click',()=>{setInitialBuy(!initialAuto.buy);saveLinkedAuto();paintAutoControl();changeAutomation()});
// Workspace owns simulation/case switching.
$('orbPlay').addEventListener('click',play);
$('orbRestart').addEventListener('click',()=>{pause(true);started=false;seek(0)});
$('orbTimeline').addEventListener('input',()=>userOrbSeek(Number($('orbTimeline').value)/1000));
const orbSpeedSelect=$('orbSpeed'),orbSavedSpeed=safeStorage.getItem('og-orbSpeed');
if([...orbSpeedSelect.options].some(o=>o.value===orbSavedSpeed))orbSpeedSelect.value=orbSavedSpeed;
globalThis.syncStyledSelect?.(orbSpeedSelect);
orbSpeedSelect.addEventListener('change',()=>safeStorage.setItem('og-orbSpeed',orbSpeedSelect.value));

document.addEventListener('og:language',()=>{lastSourcePaint=-Infinity;renderCards();paintAutoControl();if(mode==='route'){renderRouteSteps();drawChart();if(frame)seek(cursor)}else if(novaProjection)globalThis.ogProjectNova(novaProjection,novaProjection.time);else renderMap(true);$('orbPlay').textContent=t(playing?'OR_PAUSE':'OR_PLAY')});
function flashFormulaTarget(target){if(!target)return;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});target.classList.remove('og-formula-flash');void target.offsetWidth;target.classList.add('og-formula-flash');clearTimeout(target._ogFlashTimer);target._ogFlashTimer=setTimeout(()=>target.classList.remove('og-formula-flash'),1800)}
globalThis.ogFlashFormulaTarget=flashFormulaTarget;
 globalThis.ogInspectOrbital=function(kind,id){
 if(kind==='ref'&&globalThis.OGFormulaPrefab?.showReference(id))return;
  if(kind==='ref'){const target=document.querySelector('[data-formula-ref="'+id+'"]');if(target){const view=target.closest('[id^="view-"]');if(view?.hidden)document.querySelector('[data-view-target="'+view.id.slice(5)+'"]')?.click();if(view?.id==='view-orbital'){const nav=document.querySelector('[data-orbital-section="orbit"]');if(nav&&!nav.classList.contains('active'))nav.click()}const panel=target.closest('details');if(panel)panel.open=true;requestAnimationFrame(()=>flashFormulaTarget(target))}return}
  if(kind==='card'){const target=$(id),view=target?.closest('[id^="view-"]');if(view?.hidden)document.querySelector('[data-view-target="'+view.id.slice(5)+'"]')?.click();if(view?.id==='view-orbital'){const nav=document.querySelector('[data-orbital-section="orbit"]');if(nav&&!nav.classList.contains('active'))nav.click()}requestAnimationFrame(()=>flashFormulaTarget(target?.hasAttribute('data-formula-anchor')?target:target?.closest('.og-mechanic,.og-core-readout,.og-wallet,.og-energy-sources,.og-collapse-card,.sn-split,.sn-core')||target));return}
  if($('view-orbital').hidden)document.querySelector('[data-view-target="orbital"]')?.click();
  const section=kind==='star'||kind==='group'?'map':'orbit';
 const nav=document.querySelector('[data-orbital-section="'+section+'"]');if(nav&&!nav.classList.contains('active'))nav.click();
 focused=orbitId=upgradeId=mechanic=null;
 if(kind==='star'){focused=id;lastFormulaStar=id;lastFormulaGroup=null}else if(kind==='group'){lastFormulaGroup=id}else if(kind==='orbit'){orbitId=id;formulaSelection={kind,index:id}}else if(kind==='upgrade'){upgradeId=id;formulaSelection={kind,index:id}}else if(kind==='mechanic'){mechanic=id;formulaSelection={kind,index:id}}
 rememberFormula();paintPanels();renderMap();if(['star','group','orbit','upgrade','mechanic'].includes(kind))globalThis.OGFormulaPrefab?.selectCurrent(['star','group'].includes(kind)?'II':'I','current');requestAnimationFrame(()=>{
  const target=kind==='star'?$('starDetailDock'):kind==='group'?document.querySelector('[data-constellation="'+id+'"]'):kind==='orbit'?document.querySelector('.og-orbit-row[data-orbit="'+id+'"]'):kind==='upgrade'?document.querySelector('.og-upgrade-card[data-upgrade="'+id+'"]'):$(id==='gravity'?'orbGravity':id==='conjunction'?'orbSyzygy':id==='overdrive'?'orbCoreMechanic':($('orbCollapse').hidden?'orbCollapsePending':'orbCollapse'));
  flashFormulaTarget(target);
 });
};
globalThis.ogSyncLowerPlayback=on=>{if(globalThis.ogSimulationOwner==='supernova')for(const id of ['orbPlay'])$(id).textContent=t(on?'OR_PAUSE':'OR_PLAY')};
globalThis.ogResetLower=()=>{started=false;cursor=0;};
 globalThis.ogOrbitalCaseControls={enter(){pause(true);globalThis.ogSimulationOwner='orbital';globalThis.ogOrbitalSession=true;loadCase();},leave(){pause(true);started=false;globalThis.ogOrbitalSession=false;mode='custom';frames=[];},play,pause:()=>pause(),seek:userOrbSeek,getFrame:()=>frame,refresh(){if(mode==='route'&&frames.length){seek(cursor);if(globalThis.ogSimulationPanelVisible?.())drawChart()}},reset(){pause(true);started=false;seek(0)},rebuild:()=>loadCase(),getState:()=>({cursor,duration,playing,started,frame,...OGSimulationSettings.caseReplay()})};
 globalThis.ogProjectNova=(f,at)=>{novaProjection={...f,time:at};frame=novaProjection;if(!$('orbOrbitCards').children.length)renderCards();paintAutoControl();paintGameAutomation();if($('view-orbital').hidden)return;paintPanels();paintOrbitMotion();renderMap();renderOutputs();globalThis.ogUpdateSimulationLocks?.()};
 document.addEventListener('visibilitychange',()=>{lastTick=performance.now();lastPaint=0});
document.addEventListener('og:view',e=>{if(e.detail==='orbital'){lastSourcePaint=-Infinity;if(globalThis.ogSimulationOwner==='supernova'&&novaProjection){globalThis.ogProjectNova(novaProjection,novaProjection.time);return}if(globalThis.ogSimulationOwner==='supernova')return;if(mode==='route'&&frames.length)seek(cursor)}});
})();
