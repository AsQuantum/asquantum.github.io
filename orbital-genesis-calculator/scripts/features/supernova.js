/* III workbench, playback and research inspector. */
(function(){
'use strict';
const W=OGWide,$n=id=>document.getElementById(id),model=SupernovaModel,els=OG_NOVA_ELEMENTS,colors={non:'#6be7d9',noble:'#c5adf7',alkali:'#f1a594',earth:'#efd080',transition:'#e4d08e',post:'#9ad5c8',semi:'#99b5ed',halogen:'#9bd3eb',actinide:'#f28bb3',late:'#c4a8e8'};
let started=false,result=null,frame=null,cursor=0,playing=false,raf=0,last=0,lastPaint=0,speed=5,picked=null,pickedAnomaly=null,lastFormula={kind:'element',id:'H'},chart=null,horizon=0;
try{const v=JSON.parse(safeStorage.getItem('og-nova-formula-selection')||'null');if(v?.kind==='element'&&els.some(e=>e.symbol===v.id)){lastFormula=v}else if(v?.kind==='anomaly'&&Number.isInteger(v.id)&&v.id>=0&&v.id<8){lastFormula=v}}catch{}
function rememberFormula(){safeStorage.setItem('og-nova-formula-selection',JSON.stringify(lastFormula))}
const name=e=>t(e.nameKey),fmt=n=>OGWide.formatSimulationValue(n,lang);
// All anomaly energy labels read the same thresholds used by the model.
const anomalyUnlock=i=>t('SN_ANOMALY_UNLOCK',{ENERGY:'e'+model.unlocks[i]});
const anomalyExponent=i=>frame?.challenge===i?(frame.challengeGoalExponent??model.goals[i]):model.goals[i];
const anomalyGoal=i=>{const exp=anomalyExponent(i);return t('SN_ANOMALY_GOAL',{ENERGY:exp===null?'—':Math.pow(10,exp).toExponential(2).replace('e+','e')})};
const anomalyRelief=i=>{if(frame?.challenge!==i)return '';const age=frame.challengeGameAge??0,remaining=model.challengeReliefStart-age;return remaining>0?t('SN_CHALLENGE_RELIEF_COUNTDOWN',{SECONDS:Math.ceil(remaining)}):t(model.goals[i]-anomalyExponent(i)>=model.challengeReliefMax?'SN_CHALLENGE_RELIEF_MAX':'SN_CHALLENGE_RELIEF_REDUCED',{ORDERS:(model.goals[i]-anomalyExponent(i)).toFixed(1),RATE:model.challengeReliefPerMinute})};
const stamp=sec=>{const ms=Math.max(0,Math.round(sec*1000));return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const text=(id,v)=>{$n(id).textContent=v},el=(tag,cls,str,root)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==null&&str!==undefined)e.textContent=str;if(root)root.append(e);return e};
function paintUnusedCore(){text('snBoost',t('SN_UNUSED_CORE_PANEL',{BOOST:fmt(W.pow(W.add(1,frame?.cores??0),.3))}));}
const tx=k=>'\\text{'+t(k)+'}',nf=(e,tail='')=>tail?'{\\text{'+name(e)+'}_{\\text{'+tail.trim()+'}}}':'\\text{'+name(e)+'}',levelTail=()=>t("SN_LEVEL_2");
globalThis.ogExtraFormulaLinks=()=>Object.fromEntries(els.flatMap(e=>[[name(e),['element',e.symbol]],[name(e)+levelTail(),['element',e.symbol]]]));
globalThis.ogInspectElement=symbol=>{if(!els.some(e=>e.symbol===symbol))return;document.querySelector('[data-view-target="supernova"]').click();select(symbol);globalThis.OGFormulaPrefab?.selectCurrent('III','current');requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.($n('snDetail')))};
globalThis.ogInspectAnomaly=i=>{if(!Number.isInteger(i)||i<0||i>7)return;document.querySelector('[data-view-target="supernova"]').click();picked=null;pickedAnomaly=i;lastFormula={kind:'anomaly',id:i};rememberFormula();paintElements();paintAnomalySelection();detail();globalThis.OGFormulaPrefab?.selectCurrent('III','current');requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.($n('snAnomalies').children[i]))};
 function select(symbol){picked=symbol;if(symbol){lastFormula={kind:'element',id:symbol};rememberFormula()}pickedAnomaly=null;paintElements();paintAnomalySelection();detail();if(symbol)globalThis.OGFormulaPrefab?.selectCurrent('III')}
function milestones(){
 const root=$n('snMilestones');root.replaceChildren();
 model.milestones.forEach((exp,i)=>{const d=el('div','sn-milestone',null,root);d.dataset.exp=exp;el('i','',null,d);const b=el('div','',null,d);const label=el('b','','e'+exp,b);label.title=t('SN_MILESTONE_PREFIX')+exp;el('span','',t('SN_M'+i),b);d.tabIndex=0;d.setAttribute('role','button');const inspect=()=>globalThis.OGFormulaPrefab?.showReference('milestone-'+exp);d.addEventListener('click',inspect);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}})});
}
function drawPeriodic(){
 const root=$n('snPeriodic');root.replaceChildren();
 const occupied=new Set(els.map(e=>e.row+':'+e.col));
 for(let row=1;row<=7;row++)for(let col=1;col<=18;col++){
  if((row===1&&col!==1&&col!==18)||(row<=3&&row>1&&col>2&&col<13)||occupied.has(row+':'+col))continue;
  const b=el('div','sn-empty-element',null,root);b.style.setProperty('--col',col);b.style.setProperty('--row',row);b.setAttribute('aria-hidden','true');
 }
 for(const e of els){
  const b=el('button','sn-element'+(!e.effectKey&&e.category!=='late'?' unknown':''),null,root);b.type='button';b.dataset.symbol=e.symbol;b.style.setProperty('--col',e.col);b.style.setProperty('--row',e.row);b.style.setProperty('--element',colors[e.category]);b.setAttribute('aria-label',name(e)+' ('+e.symbol+')');el('small','',e.z,b);el('strong','',e.symbol,b);el('span','sn-level','',b);b.addEventListener('click',()=>select(e.symbol));
 }
 const lg=$n('snLegend');lg.replaceChildren();for(const [key,color] of Object.entries(colors)){const b=el('span','',null,lg);el('i','',null,b).style.background=color;el('span','',t('SN_CAT_'+key.toUpperCase()),b)}
 const ar=$n('snAnomalies');ar.replaceChildren();for(let i=0;i<8;i++){
  const card=el('article','sn-anomaly',null,ar),h=el('button','sn-anomaly-select',null,card);h.type='button';h.dataset.anomaly=i;
  const heading=el('div','sn-anomaly-heading',null,h),title=el('div','sn-anomaly-title',null,heading);
  el('strong','',t('SN_A'+i),title);if(lang!=='en')el('small','sn-anomaly-alias',tIn('en','SN_A'+i).toUpperCase(),title);
  const statusGroup=el('div','sn-anomaly-state',null,heading);el('span','sn-anomaly-status',t('SN_ANOMALY_UNOBSERVED'),statusGroup);
  el('small','sn-anomaly-rule',t('SN_ANOMALY_RULE')+'  '+t('SN_A'+i+'_RULE'),h);el('small','sn-anomaly-reward',t('SN_ANOMALY_REWARD')+'  '+t('SN_A'+i+'_REWARD'),h);
  const relief=el('small','sn-anomaly-relief',anomalyRelief(i),statusGroup);relief.hidden=frame?.challenge!==i;relief.title=relief.textContent;
  const footer=el('div','sn-anomaly-values',null,h);el('span','sn-anomaly-unlock',anomalyUnlock(i),footer);el('span','sn-anomaly-goal',anomalyGoal(i),footer);
  h.addEventListener('click',()=>{picked=null;pickedAnomaly=i;lastFormula={kind:'anomaly',id:i};rememberFormula();paintElements();paintAnomalySelection();detail();globalThis.OGFormulaPrefab?.selectCurrent('III')});
  const action=el('button','sn-challenge-action',t('SN_CHALLENGE_ENTER'),card);action.type='button';action.dataset.challenge=i;action.hidden=true;
  const recommended=el('small','og-reset-recommendation sn-anomaly-recommendation',t('RESET_RECOMMENDED'),statusGroup);recommended.hidden=true;
  const hint=el('small','sn-anomaly-gate-hint',t('SN_ANOMALY_GATE_RECOMMEND',{EXP:model.gates[i]}),statusGroup);hint.hidden=true;
  const progress=el('div','sn-challenge-progress',null,card);progress.setAttribute('role','progressbar');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');el('i','',null,progress);action.addEventListener('click',()=>branch({kind:frame?.challenge===i?'exit':'challenge',index:i}));
 }
 paintAnomalySelection();
}
$n('snPeriodic').addEventListener('click',e=>{if(!e.target.closest('.sn-element'))select(null)});
$n('snDetail').addEventListener('click',e=>{if(picked&&!e.target.closest('button,a,input,select,textarea,summary,[role=button],[data-formula-key],[data-formula-ref]'))select(null)});
function lockLabel(lock){
 if(!lock)return '';
 const words=localeList("SN_UNLOCK_LABELS",4);
 if(lock.kind==='unknown')return words[2];
 if(lock.kind==='challenge'&&lock.remaining!=null)return t("SN_UNLOCK_AFTER_P0_MORE_ANOMALIES",{P0:lock.remaining})+(lock.certain?'':words[3]);
 if(lock.kind==='element')return t('SN_ELEMENT_PREREQUISITE',{NAME:name(els.find(e=>e.symbol===lock.symbol)),SYMBOL:lock.symbol})+(lock.certain?'':words[3]);
 const req=t('SN_A'+lock.index);
 return words[1]+req+(lock.certain?'':words[3]);
}
function paintElements(){
 let count=0;for(const b of $n('snPeriodic').querySelectorAll('.sn-element')){
  const e=els.find(e=>e.symbol===b.dataset.symbol),l=frame?.levels[e.symbol]||0,c=model.costs[e.cost]?.(l),max=e.max!==null&&l>=e.max,locked=started?model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]):null,ready=started&&!!frame&&!locked&&!max&&c!=null&&W.cmp(frame.cores,c)>=0;
  if(e.category==='late'){
   count++;b.classList.add('owned','maxed','sn-superheavy-complete');b.classList.remove('unknown','locked','challenge-locked','affordable','unaffordable');b.classList.toggle('picked',pickedAnomaly===null&&e.symbol===picked);b.setAttribute('aria-pressed',String(pickedAnomaly===null&&e.symbol===picked));b.querySelector('.sn-level').textContent='✓';b.title=name(e)+uiSeparator()+t('MAIN_HEAVY_COMPLETED');continue;
  }
  if(l>0)count++;b.classList.toggle('locked',!!locked);b.classList.toggle('challenge-locked',locked?.kind==='challenge');b.classList.toggle('owned',l>0);b.classList.toggle('affordable',ready);b.classList.toggle('unaffordable',started&&!ready&&!locked);b.classList.toggle('maxed',max);b.classList.toggle('picked',pickedAnomaly===null&&e.symbol===picked);b.setAttribute('aria-pressed',String(pickedAnomaly===null&&e.symbol===picked));b.querySelector('.sn-level').textContent=l?'Lv'+l:'';
  b.title=name(e)+uiSeparator()+(locked?lockLabel(locked):max?t('SN_MAX_LEVEL'):c!=null?t('SN_TERM_COST')+': '+fmt(c):t('SN_PRICE_PENDING'));
 }
 text('snElementCount',count+' / '+els.length)
}
function paintAnomalySelection(){
 for(const b of $n('snAnomalies').querySelectorAll('.sn-anomaly-select')){const on=Number(b.dataset.anomaly)===pickedAnomaly;b.setAttribute('aria-pressed',String(on));b.closest('.sn-anomaly').classList.toggle('picked',on)}
}
function elementValue(symbol,l){
 const c=frame?.cores||0,r=frame?.record||40,a=OGSimulationSettings.common().achievementEffects.count;
 const m={H:()=>W.pow(2,l),He:()=>1+.5*l,C:()=>W.pow(2,l),O:()=>1+.1*l,Ne:()=>(1+.02*l)**a,Al:()=>1-.01*l,Si:()=>l?10**(2*l):0,S:()=>1-.08*l,Cl:()=>(1+l)**2,Ar:()=>1+.05*l,Fe:()=>W.pow(1.5,l),Ni:()=>Math.max(1,r-39)**(.5*l),Ag:()=>W.pow(W.add(1,c),.1*l),U:()=>1+.1*l,Au:()=>1+l,Cu:()=>l,Na:()=>.02*l,Mg:()=>2*l,N:()=>l,Ca:()=>.02*l,K:()=>4*l,Li:()=>.85**l};
 if(!m[symbol])return null;
 const unit=['Cu','Mg','N','Ca','Na','K','Si'].includes(symbol)?'':'×';
 return (symbol==='Si'?t('STAR_DUST')+' ':unit)+fmt(m[symbol]());
}
globalThis.ogCurrentNovaFormula=()=>OGNovaFormulas.detail(lastFormula.kind,lastFormula.id);
globalThis.ogCurrentNovaFormulaId=()=> 'III|'+lastFormula.kind+':'+lastFormula.id;
function detail(){
 const e=els.find(e=>e.symbol===picked);$n('snDetailContent').hidden=!e;$n('snNoSelection').hidden=!!e;text('snNoSelectionTitle',t('SN_SELECT_AN_ELEMENT_TO_INSPECT_EFFECTS_AND_COST'));text('snNoSelectionHint',t('SN_NO_SELECTION_HINT'));text('snCategoryCaption',t('SN_CATEGORIES'));if(!e)return;const l=frame?.levels[picked]||0;const tile=$n('snTile');text('snAtomicNumber',e.z);text('snAtomicSymbol',e.symbol);text('snAtomicName',name(e));tile.style.setProperty('--element',colors[e.category]);$n('snDetailContent').style.setProperty('--element',colors[e.category]);text('snCategoryCaption',(t("SN_CATEGORIES")));$n('snEvidence').hidden=!!e.effectKey;text('snElementName',t('SN_CAT_'+e.category.toUpperCase()));text('snElementLevel','Lv '+l+' / '+(e.max===Infinity?'∞':e.max??'—'));text('snEvidence',t(e.effectKey?'SN_EFFECT_KNOWN':'SN_PENDING'));text('snEffect',e.effectKey?t(e.effectKey,e.effectParams):t('SN_PENDING_FORMULAS'));const v=elementValue(e.symbol,l),next=elementValue(e.symbol,l+1);text('snEffectValues',v===null?'':(l>0?(t("SN_CURRENT"))+v:'')+(l<model.maxLevel(e.symbol)?' → '+(t("SN_NEXT"))+next:''));
 if(e.category==='late'){
  $n('snEvidence').hidden=true;text('snElementLevel',t('MAIN_HEAVY_COMPLETED'));text('snEffect',t('LATE_ELEMENT_'+e.symbol));text('snEffectValues','');text('snElementCost',t('MAIN_HEAVY_COMPLETED'));$n('snSynthesize').hidden=true;$n('snSynthesize').disabled=true;return;
 }
 const locked=started?model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]):null;let c=locked?lockLabel(locked):e.max!==null&&l>=e.max?t('SN_MAX_LEVEL'):e.cost?t('SN_TERM_COST')+': '+fmt(model.costs[e.cost](l))+' '+t('SN_CORES'):t('SN_PRICE_PENDING');
 text('snElementCost',c);const btn=$n('snSynthesize');btn.textContent=t('SN_SYNTHESIZE')+uiSeparator()+name(e);btn.hidden=!!locked||!e.cost||l>=model.maxLevel(e.symbol);btn.disabled=!started||!frame||!!locked||!e.cost||l>=model.maxLevel(e.symbol)||W.cmp(frame.cores,model.costs[e.cost](l))<0;
}

const novaChart=OGTimelineChart($n('snChart'),$n('snChartLegend'),[['energy','#7ce4e9','STAR_ENERGY'],['gameRate','#ad9cff','OR_GAME_RATE'],['dust','#efc477','STAR_DUST'],['cores','#ffad86','SN_CORES'],['darkMatter','#c8a5fa','OR_DARK_MATTER'],['genesis.origin','#f1f1ef','LATE_ORIGIN']]);
let lastChartDraw=0,novaPlotTimer=0,novaLive=null,novaDebt=0,novaBufferedIV=false;const workspaceVisible=()=>!!globalThis.ogSimulationPanelVisible?.()&&globalThis.ogSimulationMode!=='case';function plot(){if(!result||!workspaceVisible())return;if(performance.now()-lastChartDraw<250&&result.points.length>1){novaChart.update(cursor,result.points[0].time,novaEnd(),result.points);return}lastChartDraw=performance.now();novaChart.draw(result.points,novaEnd(),cursor,pos=>userNovaSeek(pos));}
const capPosition=x=>Math.max(0,Math.min(100,(x-40)/266*100));
function paintCap(){
 text('snBarRecord',frame.record?'e'+frame.record.toFixed(2):'—');$n('snReadyBar').style.width=capPosition(frame.cap)+'%';
 const root=$n('snCapMarkers');if(!root.children.length){
  for(const [i,x] of model.gates.entries()){const d=el('i','sn-gate-marker',null,root);d.dataset.gate=i;d.style.left=capPosition(x)+'%';d.title=t('SN_MILESTONE_PREFIX')+x}
  for(const x of model.milestones){const d=el('i','sn-milestone-marker',null,root);d.dataset.milestone=x;d.style.left=capPosition(x)+'%';d.title=t('SN_MILESTONE_PREFIX')+x}
  const record=el('i','sn-record-marker',null,root);record.id='snRecordMarker';
 }
 for(const d of root.querySelectorAll('[data-gate]')){const i=Number(d.dataset.gate);d.classList.toggle('done',frame.completedChallenges.includes(i));d.classList.toggle('next',frame.nextGate===model.gates[i])}
 for(const d of root.querySelectorAll('[data-milestone]'))d.classList.toggle('done',frame.milestoneRecord>=Number(d.dataset.milestone));
 $n('snRecordMarker').style.left=capPosition(frame.cap)+'%';
 const i=model.gates.indexOf(frame.nextGate),blocked=frame.cap>=frame.nextGate-1e-8&&i>=0;$n('snRecordMarker').style.display=blocked?'block':'';
 text('snGateInfo',i<0?t('SN_ALL_GATES_OPEN'):(blocked?'🔒 ':'')+t(blocked?'SN_GATE_BLOCKED':'SN_GATE_NEXT',{EXP:frame.nextGate})+uiSeparator()+t('SN_A'+i));
 $n('snGateInfo').classList.toggle('blocked',blocked);$n('snCapGrowth').title=(t("SN_PER_REAL_MINUTE_INCLUDING_EXTRA_TIME_FLOW"))+(blocked||frame.cap>=306?0:read('snGrowth',0,10,1.02)*(started?frame.flow:result.points[0].flow)).toFixed(3);$n('snCapGrowth').hidden=frame.cap>=306||blocked;text('snCapGrowth',t('SN_CAP_PER_MIN',{VALUE:(frame.cap>=306?0:read('snGrowth',0,10,1.02)*(started?frame.flow:result.points[0].flow)/OGSimulationSettings.common().timeFlow).toFixed(1)}));
 $n('snNovaBlocked').hidden=frame.challenge==null;$n('snManualNova').hidden=!started||globalThis.ogSimulationOwner!=='supernova'||!!globalThis.ogOrbitalSession||W.cmp(frame.novaReward,0)<=0||frame.challenge!==null;$n('snManualNova').disabled=$n('snManualNova').hidden;const pending=$n('snManualNova').hidden,pct=started&&!globalThis.ogOrbitalSession?Math.max(0,Math.min(100,W.log(W.max(1,frame.energy))/40*100)):0;$n('snNovaPending').hidden=!pending;$n('snCurrentStatus').hidden=pending;text('snNovaPendingLabel',t("SN_NEXT_SUPERNOVA"));text('snNovaPercent',pct.toFixed(1)+'%');text('snNovaEnergy',t('STAR_ENERGY')+' '+fmt(frame.energy)+' / 1.00e40');$n('snNovaProgress').style.width=pct+'%';$n('snManualNova').dataset.ready=String(!!frame.novaRecommended);$n('snNovaRecommended').hidden=pending||!frame.novaRecommended;
}
 function paintAutomation(){if(!frame)return;
$n('snFactoryStars').setAttribute('aria-pressed',String(globalThis.ogFactoryStarState?.()??true));$n('snGameStars').checked=globalThis.ogGameStarState?.()??true;
 for(const [id,gate] of [['snGameStars',45],['snGameNova',45],['snHydrogen',78]]){const input=$n(id),head=input.closest('.og-auto-head'),locked=frame.milestoneRecord<gate,status=head.querySelector('.og-auto-status');status.hidden=false;const wait=!locked&&input.checked&&id==='snGameNova'&&(frame.waitingSingularity||frame.waitingHorizon||frame.challenge!=null||frame.blackhole?.trial>=0);status.textContent=locked?t('OR_LOCKED_CONTROL'):wait?t(frame.challenge!=null||frame.blackhole?.trial>=0?'SN_WAIT_CHALLENGE':frame.waitingFirstSingularity?'SN_WAIT_FIRST_SINGULARITY':frame.waitingHorizon?'SN_WAIT_HORIZON':frame.climbingGenesis?'SN_CLIMB_GENESIS':'SN_WAIT_SINGULARITY'):(input.checked?t("OR_RUNNING"):t("OR_STOPPED"));status.classList.toggle('is-waiting',!!wait);status.classList.toggle('is-running',!locked&&input.checked&&!wait);status.classList.toggle('is-stopped',!locked&&!input.checked);status.classList.toggle('is-locked',locked);input.disabled=false;input.dataset.gameUnlocked=String(!locked);$n(id).closest('label').hidden=false;$n(id).closest('.og-auto-box').querySelector('[data-milestone-target="'+gate+'"]').hidden=frame.milestoneRecord>=gate;$n(id).setAttribute('aria-label',t(id==='snGameStars'?'SN_GAME_STARS':id==='snGameNova'?'SN_GAME_NOVA':'SN_AUTO_H'));$n(id).closest('label').classList.toggle('sn-locked',frame.milestoneRecord<gate)}


 }
 function paintOutputs(){if(!frame)return;const outputs=$n('snOutputs'),values=[['STAR_ENERGY',frame.energy],['OR_PEAK_ENERGY',frame.totalPeak??frame.peak],['OR_GAME_RATE',frame.gameRate],['OR_TOTAL_FLOW',frame.flow],['STAR_DUST',frame.dust],['OR_CUM_DUST',frame.totalEarnedDust??frame.earned],['STAR_REWARD',frame.reward],['OR_ROUND',frame.totalCollapses??frame.rounds],['SN_CORES',frame.cores],['SN_EARNED_CORES',frame.earnedCores??0],['SN_CURRENT_REWARD',frame.novaReward],['SN_NOVA_COUNT_LABEL',frame.novaCount],['OR_DARK_MATTER',frame.blackhole?frame.blackhole.dm:0],['BH_TOTAL_DARK',frame.blackhole?frame.blackhole.earned:0],['BH_UI_MASS',frame.blackhole?.born?W.fromLogValue(frame.blackhole.mass):0],['BH_TOTAL_SINGULARITIES',frame.totalSingularities??frame.blackhole?.singularities??0]];
 if(frame.genesis)values.push(['LATE_ORIGIN',frame.genesis.origin,'origin'],['LATE_TOTAL_ORIGIN',frame.genesis.totalOrigin,'origin'],['LATE_GENESIS_COUNT',frame.genesis.totalGenesis,'origin-count'],['LATE_RUNG',frame.genesis.rung]);
 for(const [i,[k,v,resource]] of values.entries()){let d=outputs.children[i];if(!d){d=el('div','',null,outputs);el('span','',null,d);el('b','',null,d)}d.dataset.metric=k;d.firstElementChild.textContent=t(k);d.lastElementChild.textContent=fmt(v);d.lastElementChild.classList.toggle('og-resource-value',!!resource);if(resource)d.lastElementChild.dataset.resource=resource;else delete d.lastElementChild.dataset.resource;d.hidden=v==null||v===0||v==="0"||W.cmp(v,0)===0}
 for(let i=values.length;i<outputs.children.length;i++)outputs.children[i].hidden=true;
 }
function paint(){
 if(!frame)return;
   paintAutomation();text('snEnergy',fmt(frame.energy));text('snCumulativeLabel',t("SN_TOTAL_NOVA_CORES"));text('snEarned',fmt(frame.earnedCores??0));text('snCores',fmt(frame.cores));text('snRecord',fmt(frame.novaCount??0));text('snTime',stamp(globalThis.ogSimulationMode==='case'?frame.time:cursor));
 text('snReward','+'+fmt(frame.novaReward));text('snCurrentStatus',t('SN_CURRENT_REWARD')+' +'+fmt(frame.novaReward)+uiSeparator()+t(frame.challenge!=null||frame.blackhole?.trial>=0?'SN_WAIT_CHALLENGE':frame.waitingFirstSingularity?'SN_FIRST_SINGULARITY_HINT':frame.waitingHorizon?'SN_WAIT_HORIZON':frame.climbingGenesis?'SN_CLIMB_GENESIS':frame.waitingSingularity?'SN_WAIT_SINGULARITY':frame.atCap?'SN_AT_CAP':'SN_BELOW_CAP'));text('snNovaCount',String(frame.novaCount||0));OGResetTimers.paint('snNova',frame.novaGameAge??0,frame.bestNovaGameTime);text('snCapReward','+'+fmt(frame.capReward));text('snCap','e'+(Math.floor(frame.cap*10+1e-9)/10).toFixed(1));paintUnusedCore();text('snCoreBalance',fmt(frame.cores));text('snMilestoneCount',(frame.milestoneRecord??0).toFixed(1)+uiSeparator()+model.milestones.filter(x=>frame.milestoneRecord>=x).length+' / 9');paintCap();
 $n('snMilestones').querySelectorAll('.sn-milestone').forEach(m=>m.classList.toggle('on',frame.milestoneRecord>=+m.dataset.exp));
 text('snAnomalyCount',(frame.completedChallenges?.length||0)+' / 8');paintElements();detail();
 [...$n('snAnomalies').children].forEach((d,i)=>{
  const active=frame.challenge===i,done=frame.completedChallenges?.includes(i),observed=frame.cap>=model.unlocks[i]||done||active;
  d.classList.toggle('completed',!!done);d.classList.toggle('active',active);d.classList.toggle('locked',!observed);
  d.querySelector('.sn-anomaly-goal').textContent=anomalyGoal(i);
  const relief=d.querySelector('.sn-anomaly-relief');relief.hidden=!active;relief.textContent=anomalyRelief(i);relief.title=relief.textContent;
  const progress=d.querySelector('.sn-challenge-progress'),pct=active?Math.max(0,Math.min(100,100*W.log(W.max(1,frame.energy))/Math.max(1e-9,anomalyExponent(i)||1))):0;
  progress.style.setProperty('--challenge-progress',pct+'%');progress.setAttribute('aria-valuenow',pct.toFixed(1));progress.title=pct.toFixed(1)+'%';
  const status=d.querySelector('.sn-anomaly-status');status.textContent=active?t('SN_ANOMALY_ACTIVE',{PERCENT:Math.floor(pct)}):done?t('SN_CHALLENGE_DONE'):observed?t('SN_ANOMALY_UNCHALLENGED'):t('SN_ANOMALY_UNOBSERVED');
  const b=d.querySelector('.sn-challenge-action');b.textContent=active?t('SN_CHALLENGE_EXIT'):done?t('SN_RETRY'):t('SN_CHALLENGE_ENTER');
  b.hidden=!observed||(!active&&frame.challenge!==null)||model.goals[i]===null;b.disabled=globalThis.ogSimulationMode==='case'||(!active&&(!started||!!globalThis.ogOrbitalSession||b.hidden));
  const recommend=started&&!b.hidden&&!b.disabled&&model.challengeRecommended(i,frame.cap,frame.completedChallenges??[],frame.challenge);d.querySelector('.sn-anomaly-recommendation').hidden=!recommend;d.classList.toggle('recommended',recommend);d.querySelector('.sn-anomaly-gate-hint').hidden=!observed||done||active||recommend;
   d.classList.toggle('available',!b.disabled&&!b.hidden);d.classList.toggle('has-action',!b.hidden);
 });
   paintOutputs();
 text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));$n('snTimeline').value=Math.round(cursor*1000);$n('snTimeline').style.setProperty('--timeline-progress',((cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time)*100)+'%');
}
function seek(t0){if(!result)return;cursor=Math.max(result.points[0].time,Math.min(t0,result.elapsed));if(cursor>0)started=true;if(OGTimeline.trimHistory(result,cursor))$n('snTimeline').min=Math.round(result.points[0].time*1000);const p=result.points,lo=OGTimeline.indexAt(p,cursor+1e-9);frame=started?p[lo]:{...p[0],energy:0,peak:0,totalPeak:0,totalEarnedDust:0,flow:0,rate:0,gameRate:0,novaReward:0,capReward:0,novaCount:0,totalCollapses:0,totalSingularities:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,roundGameTime:0,bestCollapseGameTime:null,atCap:false,novaRecommended:false,challenge:null,waiting:false};if(!$n('view-supernova').hidden)paint();if(workspaceVisible()){paintAutomation();paintOutputs();text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));$n('snTimeline').value=Math.round(cursor*1000);$n('snTimeline').style.setProperty('--timeline-progress',(100*(cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time))+'%');plot()}if(globalThis.ogSimulationOwner==='supernova')globalThis.ogProjectNova?.(frame,cursor);globalThis.OGSimulationSession?.publish()}
globalThis.ogUpdateSimulationLocks=()=>{globalThis.ogSyncCoreTouch?.();const sn=!!globalThis.ogNovaPlaying,orb=!!globalThis.ogOrbitalSession;if(orb){$n('snManualNova').hidden=true;$n('snManualNova').disabled=true;$n('snCurrentStatus').hidden=true;$n('snNovaPending').hidden=false;}for(const [ids,lock] of [[['snPlay','snReset','snTimeline','snManualNova','snSynthesize','snAuto','snFactoryElements','snChallenges','snFactoryStars','snStartCap','snGrowth','snMinutes','snFromStart'],orb]])for(const id of ids){const e=$n(id);if(e){e.inert=lock;e.classList.toggle('og-simulation-locked',lock);if(id==='snFromStart'){e.disabled=lock;const label=e.closest('label');if(label){label.inert=lock;label.classList.toggle('og-simulation-locked',lock)}}}}};
function pause(internal=false){playing=false;globalThis.ogNovaPlaying=false;globalThis.ogUpdateSimulationLocks?.();cancelAnimationFrame(raf);const want=!!novaPending?.want;text('snPlay',t(want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(want);if(!internal&&!novaPending&&result&&started)seek(cursor)}
function tick(now){if(!playing)return;if(document.hidden){last=now;raf=requestAnimationFrame(tick);return}if(!last)last=now;const delta=Math.max(0,(now-last)/1000);last=now;novaDebt+=delta*speed;
 const deadline=performance.now()+Math.min(10,Math.max(4,delta*1000*.65));
 const configuration=opts(),baseStep=OrbitalModel.dt/Math.max(.01,configuration.timeFlow);
 while(novaLive&&performance.now()<deadline){
  // IV can be reset-heavy. Replay authoritative worker frames instead of calculating
  // the same interval twice. A branch invalidates future frames before interaction.
  if(!scheduledRequests.length&&novaLive.blackhole?.born&&result.elapsed>cursor+baseStep-1e-8){
   if(!novaBufferedIV){novaBufferedIV=true;cancelNovaExtension();extend(true)}
   const target=Math.min(result.elapsed,cursor+novaDebt),next=OGTimeline.sample(result.points,target+1e-9);
   if(next.time>cursor+1e-9){novaDebt=Math.max(0,novaDebt-(next.time-cursor));cursor=next.time;novaLive=next}
   if(result.limit&&cursor>=result.elapsed-1e-8){seek(cursor);pause();return}
   if(!novaExtending&&result.elapsed-cursor<=windowSeconds()*.2)extend();
   break;
  }
  const step=baseStep,count=Math.floor((novaDebt+1e-9)/step);if(count<1)break;
  const at=cursor,requests=scheduledRequests.slice(),seconds=(requests.length?1:Math.min(count,Math.max(1,Math.floor(.25/step))))*step,r=model.simulate({...configuration,resume:novaLive,seconds,manualPurchases:requests.filter(isPurchase),manualResets:requests.filter(OGProgression.isManualReset)});
   if(r.elapsed>0&&requests.length){
    scheduledRequests.splice(0,requests.length);
    // Cancel forecast only when an actual scheduled command mutated the state.
    if(r.events.some(e=>e.requestId!=null)){
     cancelNovaExtension();novaForecast.cancel();
     result.points.length=novaPrefixEnd(result.points,at+1e-8);result.events.length=novaPrefixEnd(result.events,at+1e-8);result.elapsed=at;result.limit=false;
     novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;novaChart.invalidate(at);lastChartDraw=0;
     for(const e of r.events)if(e.kind==='bhResearch'&&e.tier===2&&e.index>=4&&e.index<=7&&e.requestId!=null){
      const choices=OGSimulationSettings.nova().researchChoices;choices[e.index<6?0:1]=e.index;safeStorage.setItem('og-bh-research-choices',JSON.stringify(choices));
     }
    }
   }
  if(r.elapsed<=0)break;const segment=OGTimeline.replaceLiveSegment(result,r,at);novaLive=segment.frame;cursor=segment.end;novaDebt=Math.max(0,novaDebt-r.elapsed);
  if(r.halt==='primordialGenesis'){
    // Terminal Genesis is now a settled manual command, not a UI branch.
    primordialEnd=cursor;cancelNovaExtension();novaForecast.cancel();novaPending=null;pause(true);
    result.points.length=novaPrefixEnd(result.points,cursor);result.points.push({...novaLive,time:cursor});
    result.events=result.events.filter(e=>e.time<=cursor+1e-9);
    result.elapsed=cursor;result.limit=true;novaWindowEnd=cursor;lastChartDraw=0;
    novaChart.invalidate(cursor);sync();novaRange();return;
   }
   if(cursor>=result.elapsed-1e-8){result.elapsed=cursor;result.limit=false;novaRange()}
  if(r.limit){result.limit=true;seek(cursor);pause();return}
 }
 if(!novaExtending&&(novaTarget!==null||novaEnd()-cursor<=windowSeconds()*.2))extend();if(workspaceVisible())novaChart.moveCursor(cursor);if(!lastPaint||now-lastPaint>=OGSimulationSession.UI_REFRESH_MS){seek(cursor);lastPaint=lastPaint?now-(now-lastPaint)%OGSimulationSession.UI_REFRESH_MS:now}raf=requestAnimationFrame(tick)
}
function play(){if(primordialEnd!==null)return;if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls?.play();return}if(globalThis.ogOrbitalSession)return;if(novaPending){novaPending.want=!novaPending.want;text('snPlay',t(novaPending.want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(novaPending.want);globalThis.ogSyncCoreTouch?.();return}if(!result||novaAutomationDirty)run();if(playing)return pause();if(!result)return;if(cursor>=result.elapsed&&!extend())return;globalThis.ogSimulationOwner='supernova';globalThis.ogNovaPlaying=true;started=true;seek(cursor);novaLive=frame;cursor=novaLive.time;novaDebt=0;novaBufferedIV=!!frame?.blackhole?.born;playing=true;globalThis.ogUpdateSimulationLocks?.();last=0;lastPaint=0;text('snPlay',t('OR_PAUSE'));globalThis.ogSyncLowerPlayback?.(true);raf=requestAnimationFrame(tick)}
const read=OGSimulationSettings.number,windowSeconds=OGSimulationSettings.windowSeconds,opts=OGSimulationSettings.nova;
function events(){}
function sync(){ $n('snTimeline').min=Math.round((result.points[0]?.time||0)*1000);$n('snTimeline').max=Math.round(result.elapsed*1000);events();seek(Math.min(cursor,result.elapsed))}
let novaAutomationDirty=false,primordialEnd=null,lastCoreTick=-Infinity;
 const scheduledRequests=[];let purchaseSequence=0;
function run(keep=false){if(!keep)scheduledRequests.length=0;lastCoreTick=-Infinity;primordialEnd=null;novaBufferedIV=false;if(!globalThis.ogOrbitalSession)novaAutomationDirty=false;if(globalThis.ogOrbitalSession){if(result&&!started&&result.elapsed>0){seek(0);extend();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;result=model.simulate({...opts(),seconds:0});cursor=0;lastChartDraw=0;sync();extend();return}if(keep&&started&&frame){branch();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;pause();result=model.simulate({...opts(),seconds:0});cursor=0;sync();extend()}
function append(res,at,prefix,oldEvents){result={...res,points:[...prefix,...res.points.map(f=>({...f,time:at+f.time}))],events:[...oldEvents,...res.events.map(e=>({...e,time:at+e.time}))],elapsed:at+res.elapsed};sync()}
function appendFuture(r,at){
 if(!OGTimeline.appendForecast(result,r,at,cursor))return false;
 if(novaSeekTarget!==null&&(result.elapsed>=novaSeekTarget-.001||result.limit)){const target=novaSeekTarget;novaSeekTarget=null;seek(OGTimeline.sample(result.points,target+1e-9).time)}novaRange();if(!playing&&workspaceVisible()){requestAnimationFrame(()=>plot());clearTimeout(novaPlotTimer);novaPlotTimer=setTimeout(()=>{lastChartDraw=0;plot()},300)}return true
}
// A backward seek is a new timeline branch, not a replay of the abandoned
// forecast. A drag may hold an old snapshot array; never restore it after rewinding.
const abandonedSeekSources=new WeakSet();
function rewindNova(pos,source){
 if(source)abandonedSeekSources.add(source);
 const state=OGTimeline.sample(result.points,Math.max(result.points[0].time,pos)+1e-9),at=state.time;
 cancelNovaExtension();novaForecast.cancel();novaPending=null;
 result.points=result.points.slice(0,novaPrefixEnd(result.points,at));
 result.points.push(state);
 result.events=result.events.filter(e=>e.time<=at+1e-9);
 result.elapsed=at;result.limit=false;result.halt=null;
 novaLive=state;novaDebt=0;novaBufferedIV=false;lastChartDraw=0;
 novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;
 novaChart.invalidate(at);seek(at);novaRange();extend();
}
function userNovaSeek(pos,source){
 if(globalThis.ogOrbitalSession||!result)return;
 scheduledRequests.length=0;lastCoreTick=-Infinity;
 const wasTerminal=primordialEnd!==null;
 if(wasTerminal){if(pos>=primordialEnd-1e-9)return;primordialEnd=null;result.limit=false;result.events=result.events.filter(e=>e.kind!=='primordialGenesis');source=null;}
 if(novaAutomationDirty){run();source=null;}
 if(novaPending)novaPending.want=false;pause(true);
 if(pos<cursor-1e-9||wasTerminal){
  globalThis.ogSimulationOwner='supernova';rewindNova(pos,source);return;
 }
 let restored=false;
 if(pos>result.elapsed&&source&&!abandonedSeekSources.has(source)&&source.at(-1)?.time>=pos){
  cancelNovaExtension();result.points=source.slice();result.elapsed=result.points.at(-1).time;restored=true;
 }
 if(pos>0)globalThis.ogSimulationOwner='supernova';
 if(pos>result.elapsed+.001){novaSeekTarget=pos;extend(true);return}
 novaSeekTarget=null;seek(OGTimeline.sample(result.points,pos+1e-9).time);extend(restored);
}
function novaEnd(){return Math.max(result?.elapsed||0,novaWindowEnd??0)}
function novaRange(){const e=$n('snTimeline');e.max=Math.round(novaEnd()*1000);e.dataset.computedEnd=Math.round(result.elapsed*1000);e.value=Math.round(cursor*1000);e.style.setProperty('--timeline-progress',(100*(cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time))+'%');text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));novaChart.update(cursor,result.points[0].time,novaEnd(),result.points)}
function continueForecastRange(){novaRange();lastChartDraw=0;plot()}
function extend(force=false){if(!result||primordialEnd!==null)return false;if(novaExtending)return true;const window=windowSeconds();if(novaTarget===null){if(!force&&(result.limit||novaEnd()-cursor>window*.2))return false;if(!force&&novaBufferedIV&&playing&&novaLive?.blackhole?.born&&result.elapsed>cursor+1e-8){novaTarget=Math.max(result.elapsed,cursor+window);novaWindowEnd=novaTarget;continueForecastRange()}else{const state=playing&&novaLive?novaLive:OGTimeline.sample(result.points,cursor+1e-9);cursor=state.time;result.points.length=novaPrefixEnd(result.points,cursor);result.points.push(state);result.events.length=novaPrefixEnd(result.events,cursor+1e-8);result.elapsed=cursor;result.limit=false;novaTarget=cursor+window;novaWindowEnd=novaTarget;novaChart.invalidate(cursor);continueForecastRange()}}const at=result.elapsed,state=result.points.at(-1),seconds=Math.min(novaTarget-at,state.blackhole?.born?Math.max(2,Math.min(6,speed*.1)):Math.max(8,Math.min(30,speed*.5)));if(seconds<OrbitalModel.dt/Math.max(.01,opts().timeFlow)-1e-8){novaTarget=null;novaRange();return false;}horizon=at+seconds;const options={...opts(),resume:state,seconds};const generation=++novaGeneration;const finish=r=>{if(generation!==novaGeneration)return false;novaExtending=false;const ok=appendFuture(r,at);if((ok||cursor>=at+r.elapsed-1e-8&&r.elapsed>0)&&!result.limit&&result.elapsed<novaTarget-1e-8)setTimeout(()=>{if(generation===novaGeneration)extend()},0);else {novaTarget=null;if(result.limit)novaWindowEnd=result.elapsed;novaRange();}return ok};const localSlice=()=>{const began=performance.now(),slice=Math.min(seconds,novaForecastSlice),r=model.simulate({...options,seconds:slice});novaForecastSlice=Math.max(.1,Math.min(12,slice*2/Math.max(.25,performance.now()-began)));finish(r)};novaExtending=true;if(globalThis.ogOrbitalSession&&at===0){setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}if(novaExtension.submit(options,finish,()=>{if(generation===novaGeneration){setTimeout(()=>{if(generation===novaGeneration)localSlice()},0)}}))return true;setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}
const novaForecast=OGForecastRunner('nova');let novaPending=null;const novaExtension=OGForecastRunner('nova');let novaExtending=false,novaGeneration=0,novaForecastSlice=2,novaTarget=null,novaWindowEnd=null;let novaSeekTarget=null;function cancelNovaExtension(){novaSeekTarget=null;novaTarget=null;novaWindowEnd=null;novaGeneration++;novaExtension.cancel();novaExtending=false}
const novaPrefixEnd=OGTimeline.prefixEnd;
// A touch is a mutation of the current settled simulation tick, not a playback
// command. Preserve simulation debt and let playback fill a missing IV buffer.
function coreTouch(){
 if(!playing||!novaLive||!result||globalThis.ogOrbitalSession||primordialEnd!==null)return null;
 const config=opts(),tick=Math.round(cursor*Math.max(.01,config.timeFlow)/OrbitalModel.dt);
 if(tick-lastCoreTick<2)return null;
 const at=cursor,snap=model.simulate({...config,resume:novaLive,manual:{kind:'lower',action:'touch'},seconds:0});
 const event=snap.events.find(e=>e.kind==='lower'&&e.action==='touch');
 if(!event)return null;
 lastCoreTick=tick;
 const next=snap.points.at(-1);
 // At an energy cap or below wide-number precision a touch can be a no-op.
 // An overdrive-only change still affects future production.
 const energyChanged=W.cmp(next.energy,novaLive.energy)!==0;
 const chargeChanged=(next.overdriveCharge??0)!==(novaLive.overdriveCharge??0);
 const peakChanged=W.cmp(next.peak,novaLive.peak)!==0||W.cmp(next.totalPeak??0,novaLive.totalPeak??0)!==0;
 if(!energyChanged&&!chargeChanged&&!peakChanged&&snap.events.length===1)return null;
 const gain=W.cmp(next.energy,novaLive.energy)>0?W.sub(next.energy,novaLive.energy):0;
 cancelNovaExtension();novaForecast.cancel();
 result.points.length=novaPrefixEnd(result.points,at);
 result.points.push({...next,time:at});
 result.events=result.events.filter(e=>e.time<=at);
 for(const e of snap.events)result.events.push({...e,time:at+e.time});
 result.elapsed=at;result.limit=false;novaLive=result.points.at(-1);
 novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;novaAutomationDirty=false;
 novaChart.invalidate(at);lastChartDraw=0;lastPaint=0;
 // Do not synchronously redraw the chart or restart RAF for every click.
 return gain;
}
function isPurchase(q){return !!q&&(['element','bhUpgrade','bhResearch','originRepeat'].includes(q.kind)||q.kind==='lower'&&['orbit','allOrbits','upgrade','well','wellMax','star'].includes(q.action))}
function scheduleCommand(q){
 const key=OGProgression.commandKey(q);
 if(!scheduledRequests.some(r=>r.purchaseKey===key))scheduledRequests.push({...q,purchaseKey:key,requestId:++purchaseSequence});
 return true;
}
function branch(manual=null){if(globalThis.ogSimulationMode==='case'||globalThis.ogOrbitalSession||!frame||!result||manual&&!started)return;
 if(primordialEnd!==null)return;
 if(isPurchase(manual)||OGProgression.isManualReset(manual))return scheduleCommand(manual);
 if(started||manual)globalThis.ogSimulationOwner='supernova';
 const input=playing&&novaLive?novaLive:OGTimeline.sample(result.points,cursor+1e-9),at=input.time;
 const snap=model.simulate({...opts(),resume:input,manual,seconds:0});
 // A rejected immediate action has no future effect. Configuration changes
 // (manual=null) always invalidate the forecast, even without a game event.
 if(manual&&!snap.events.length)return false;
 cancelNovaExtension();novaForecast.cancel();novaPending=null;if(manual)started=true;cursor=at;
 // Store only successful explicit path purchases or redefinition, never speculative replay.
 if(manual?.kind==='bhRedefine'&&snap.events.some(e=>e.kind==='bhRedefine'))safeStorage.removeItem('og-bh-research-choices');
 else if(manual?.kind==='bhResearch'&&manual.tier===2&&manual.index>=4&&manual.index<=7&&snap.events.some(e=>e.kind==='bhResearch')){
  const choices=OGSimulationSettings.nova().researchChoices;choices[manual.index<6?0:1]=manual.index;
  safeStorage.setItem('og-bh-research-choices',JSON.stringify(choices));
 }

 result.points.length=novaPrefixEnd(result.points,at);result.points.push({...snap.points.at(-1),time:at});result.events=result.events.filter(e=>e.time<=at+1e-9);for(const e of snap.events)result.events.push({...e,time:at+e.time});result.elapsed=at;result.limit=false;novaLive=result.points.at(-1);novaDebt=0;lastChartDraw=0;novaAutomationDirty=false;
 // Establish the replacement forecast before rendering. extend() with
 // an explicit target does not truncate again or synchronously rebuild
 // the chart; even a slow or failing paint cannot prevent submission.
 novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;
 extend();
 novaChart.invalidate(at);sync();novaRange();

}
// Persist III configuration independently of I/II. Never persist replay cursor/state.
const snNumberIds=['snMinutes'];
for(const id of snNumberIds){
 const e=$n(id),key='og-'+id,v=safeStorage.getItem(key);if(!e)continue;
 const normalize=x=>{if(x===null||String(x).trim()===''||!Number.isFinite(Number(x)))return null;let n=Math.max(e.min===''?-Infinity:Number(e.min),Math.min(e.max===''?Infinity:Number(e.max),Number(x)));return n};
 const saved=normalize(v);if(saved!==null)e.value=String(saved);
 const persist=commit=>{const n=normalize(e.value);if(n!==null){if(commit)e.value=String(n);safeStorage.setItem(key,n)}else if(commit){e.value=String(normalize(safeStorage.getItem(key))??Number(e.defaultValue));safeStorage.setItem(key,e.value)}};
 e.addEventListener('input',()=>{persist(false)});e.addEventListener('change',()=>persist(true));
}
for(const id of ['snGameNova','snHydrogen']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.checked=v==='true';e.addEventListener('change',()=>safeStorage.setItem(k,e.checked))}
for(const id of ['snAuto','snFactoryElements','snChallenges']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.setAttribute('aria-pressed',v)}
const speedSelect=$n('snSpeeds'),savedSpeed=safeStorage.getItem('og-snSpeeds');
if([...speedSelect.options].some(o=>o.value===savedSpeed))speedSelect.value=savedSpeed;
speed=Number(speedSelect.value);globalThis.syncStyledSelect?.(speedSelect);
speedSelect.addEventListener('change',()=>safeStorage.setItem('og-snSpeeds',speedSelect.value));
globalThis.ogNovaControls={play,pause:()=>{if(novaPending)novaPending.want=false;pause()},seek:userNovaSeek,branch:manual=>branch(manual),coreTouch,refreshAutomation:refreshNovaAutomation,invalidateAutomation:()=>{if(primordialEnd===null)novaAutomationDirty=true;},reset:()=>{globalThis.ogOrbitalSession=false;globalThis.ogSimulationOwner='supernova';globalThis.ogResetLower?.();run();globalThis.ogUpdateSimulationLocks?.()},suspend:()=>{scheduledRequests.length=0;cancelNovaExtension();novaForecast.cancel();novaPending=null;pause(true)},ensure:()=>{if(!result)run();else{seek(cursor);if(!playing)extend()}},refreshView:()=>{lastChartDraw=0;if(result)seek(cursor)},previewCase:f=>{if(globalThis.ogSimulationMode!=='case'||!f||$n('view-supernova').hidden)return;started=false;frame=f;if(!$n('view-supernova').hidden)paint()},speed:v=>{speed=Number(v);$n('snSpeeds').value=String(v);globalThis.syncStyledSelect?.($n('snSpeeds'));safeStorage.setItem('og-snSpeeds',v)},window:v=>{$n('snMinutes').value=String(v);safeStorage.setItem('og-snMinutes',v);if(result){cancelNovaExtension();extend(true)}},getFrame:()=>frame,getFrames:()=>result?.points||[],getState:()=>({pendingPurchases:scheduledRequests.filter(isPurchase).length,pendingResets:scheduledRequests.filter(OGProgression.isManualReset).length,primordialCompleted:primordialEnd!==null,pending:!!novaPending?.want,cursor,duration:novaEnd(),computedEnd:result?.elapsed||0,speed,flow:OGSimulationSettings.common().timeFlow,minutes:$n('snMinutes').value,playing:novaPending?.want??playing,started})};


function refreshNovaAutomation(){if(primordialEnd!==null)return;if(globalThis.ogOrbitalSession){novaAutomationDirty=true;if(frame&&!$n('view-supernova').hidden)paint();return}novaAutomationDirty=false;if(cursor>0||started)branch();else run()}
$n('snGameStars').addEventListener('change',()=>{globalThis.ogSetGameStars?.($n('snGameStars').checked,false);refreshNovaAutomation()});
$n('snFactoryStars').addEventListener('click',()=>{globalThis.ogSetFactoryStars?.(!globalThis.ogFactoryStarState?.(),false);refreshNovaAutomation()});
for(const id of ['snGameNova','snHydrogen'])$n(id).addEventListener('change',refreshNovaAutomation);
$n('snFromStart').addEventListener('change',()=>{if(!started)run()});
$n('snMinutes').addEventListener('change',()=>{if(cursor===0)run();else if(result){cancelNovaExtension();extend(true)}});
$n('snPlay').addEventListener('click',play);$n('snReset').addEventListener('click',()=>globalThis.ogSimulationOwner==='supernova'?globalThis.ogNovaControls.reset():run());$n('snTimeline').addEventListener('change',()=>{if(result&&cursor>=result.elapsed-.01)extend()});let novaDrag=null;$n('snTimeline').addEventListener('pointerdown',()=>{const e=$n('snTimeline');novaDrag={min:Number(e.min),max:Number(e.max)}});for(const event of ['pointerup','pointercancel','lostpointercapture'])$n('snTimeline').addEventListener(event,()=>{novaDrag=null});$n('snTimeline').addEventListener('input',e=>{const v=Number(e.target.value),target=(novaDrag?novaDrag.min+(v-Number(e.target.min))/Math.max(1,Number(e.target.max)-Number(e.target.min))*(novaDrag.max-novaDrag.min):v)/1000;userNovaSeek(target)});$n('snSpeeds').addEventListener('change',()=>{speed=Number($n('snSpeeds').value)});for(const id of ['snAuto','snFactoryElements','snChallenges'])$n(id).addEventListener('click',()=>{const b=$n(id);b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));safeStorage.setItem('og-'+id,b.getAttribute('aria-pressed'));if(cursor>0)branch();else run()});
$n('snManualNova').addEventListener('click',()=>branch({kind:'supernova'}));$n('snSynthesize').addEventListener('click',()=>{if(picked)branch({kind:'element',symbol:picked})});
for(const link of document.querySelectorAll('.sn-milestone-link'))link.addEventListener('click',()=>{const target=document.querySelector('.sn-milestone[data-exp="'+link.dataset.milestoneTarget+'"]');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('sn-milestone-focus');setTimeout(()=>target.classList.remove('sn-milestone-focus'),1400)}});


const factoryLabel=()=>text('snFactoryElementsLabel',t("SN_INITIAL_AUTO_SYNTHESIS"));
factoryLabel();paintUnusedCore();
document.addEventListener('og:language',()=>{paintUnusedCore();factoryLabel();milestones();drawPeriodic();if(result&&globalThis.ogSimulationMode!=='case'){events();if(!$n('view-supernova').hidden)paint();else if(workspaceVisible()&&frame){paintAutomation();paintOutputs()}plot()}else{detail();plot()}text('snPlay',t(playing?'OR_PAUSE':'OR_PLAY'))});
document.addEventListener('visibilitychange',()=>{last=performance.now();lastPaint=0});
document.addEventListener('og:view',e=>{if(e.detail==='supernova'){if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls?.refresh();return}if(!result||(!globalThis.ogOrbitalSession&&novaAutomationDirty)||(globalThis.ogOrbitalSession&&(started||result.elapsed===0)))run();else{paint();plot();if(!playing)extend()}}});
new ResizeObserver(()=>{if(result&&workspaceVisible())plot()}).observe($n('snChart'));
})();
