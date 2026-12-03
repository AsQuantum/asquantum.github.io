/* III workbench, playback and research inspector. */
(function(){
'use strict';
const W=OGWide,$n=id=>document.getElementById(id),model=SupernovaModel,els=OG_NOVA_ELEMENTS,colors={non:'#6be7d9',noble:'#c5adf7',alkali:'#f1a594',earth:'#efd080',transition:'#e4d08e',post:'#9ad5c8',semi:'#99b5ed',halogen:'#9bd3eb',actinide:'#f28bb3',late:'#c4a8e8'};
let started=false,result=null,frame=null,cursor=0,playing=false,raf=0,last=0,lastPaint=0,speed=5,picked='H',lastPicked='H',pickedAnomaly=null,chart=null,horizon=0;
const locIndex=()=>['en','zh','ja'].indexOf(lang),name=e=>e.names[locIndex()],fmt=n=>typeof n==='string'?Number(n.split('e')[0]).toFixed(3)+'e'+n.split('e')[1]:!Number.isFinite(n)?'—':Math.abs(n)>=1e5?n.toExponential(3).replace('e+','e'):n.toLocaleString(lang,{maximumFractionDigits:2});
const stamp=sec=>{const ms=Math.max(0,Math.round(sec*1000));return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const text=(id,v)=>{$n(id).textContent=v},el=(tag,cls,str,root)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==null&&str!==undefined)e.textContent=str;if(root)root.append(e);return e};
const tx=k=>'\\text{'+t(k)+'}',nf=(e,tail='')=>tail?'{\\text{'+name(e)+'}_{\\text{'+tail.trim()+'}}}':'\\text{'+name(e)+'}',levelTail=()=>lang==='en'?' level':lang==='zh'?'等级':' Lv';
globalThis.ogExtraFormulaLinks=()=>Object.fromEntries(els.flatMap(e=>[[name(e),['element',e.symbol]],[name(e)+levelTail(),['element',e.symbol]]]));
globalThis.ogInspectElement=symbol=>{if(!els.some(e=>e.symbol===symbol))return;document.querySelector('[data-view-target="supernova"]').click();select(symbol);requestAnimationFrame(()=>$n('snDetail').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'}))};
function select(symbol){picked=symbol;if(symbol)lastPicked=symbol;pickedAnomaly=null;paintElements();paintAnomalySelection();detail()}
function milestones(){
 const root=$n('snMilestones');root.replaceChildren();
 model.milestones.forEach((exp,i)=>{const d=el('div','sn-milestone',null,root);d.dataset.exp=exp;el('i','',null,d);const b=el('div','',null,d);el('b','', 'e'+exp,b);el('span','',t('SN_M'+i),b)});
}
function drawPeriodic(){
 const root=$n('snPeriodic');root.replaceChildren();
 const occupied=new Set(els.map(e=>e.row+':'+e.col));
 for(let row=1;row<=7;row++)for(let col=1;col<=18;col++){
  if((row===1&&col!==1&&col!==18)||(row<=3&&row>1&&col>2&&col<13)||occupied.has(row+':'+col))continue;
  const b=el('div','sn-empty-element',null,root);b.style.setProperty('--col',col);b.style.setProperty('--row',row);b.setAttribute('aria-hidden','true');
 }
 for(const e of els){
  const b=el('button','sn-element'+(!e.effects?' unknown':''),null,root);b.type='button';b.dataset.symbol=e.symbol;b.style.setProperty('--col',e.col);b.style.setProperty('--row',e.row);b.style.setProperty('--element',colors[e.category]);b.setAttribute('aria-label',name(e)+' ('+e.symbol+')');el('small','',e.z,b);el('strong','',e.symbol,b);el('span','sn-level','',b);b.addEventListener('click',()=>select(e.symbol));
 }
 const lg=$n('snLegend');lg.replaceChildren();for(const [key,color] of Object.entries(colors)){const b=el('span','',null,lg);el('i','',null,b).style.background=color;el('span','',t('SN_CAT_'+key.toUpperCase()),b)}
 const ar=$n('snAnomalies');ar.replaceChildren();for(let i=0;i<8;i++){
  const card=el('article','sn-anomaly',null,ar),h=el('button','sn-anomaly-select',null,card);h.type='button';h.dataset.anomaly=i;
  el('strong','',t('SN_A'+i),h);el('small','sn-anomaly-rule',t('SN_ANOMALY_RULE')+' · '+t('SN_A'+i+'_RULE'),h);el('small','sn-anomaly-reward',t('SN_ANOMALY_REWARD')+' · '+t('SN_A'+i+'_REWARD'),h);el('span','',t('SN_A'+i+'_GATE'),h);
  h.addEventListener('click',()=>{pickedAnomaly=i;paintAnomalySelection();detail()});
  const action=el('button','sn-challenge-action',t('SN_CHALLENGE_ENTER'),card);action.type='button';action.dataset.challenge=i;const progress=el('div','sn-challenge-progress',null,card);progress.setAttribute('role','progressbar');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');el('i','',null,progress);action.addEventListener('click',()=>branch({kind:frame?.challenge===i?'exit':'challenge',index:i}));
 }
 paintAnomalySelection();
}
$n('snPeriodic').addEventListener('click',e=>{if(!e.target.closest('.sn-element'))select(null)});
function lockLabel(lock){
 if(!lock)return '';
 const words={en:['Locked','Unlock after','Prerequisite unverified',' (provisional)'],zh:['未解锁','解锁条件：','解锁条件待验证','（推测）'],ja:['未解放','解放条件：','解放条件未確認','（推定）']}[lang];
 if(lock.kind==='unknown')return words[2];
 if(lock.kind==='challenge'&&lock.remaining!=null)return ({zh:'再攻略 '+lock.remaining+' 个异常天体后解锁',en:'Unlock after '+lock.remaining+' more anomalies',ja:'あと '+lock.remaining+' 個の異常天体を攻略すると解放'})[lang]+(lock.certain?'':words[3]);
 const req=lock.kind==='element'?name(els.find(e=>e.symbol===lock.symbol))+' Lv1':t('SN_A'+lock.index);
 return words[1]+req+(lock.certain?'':words[3]);
}
function paintElements(){
 let count=0;for(const b of $n('snPeriodic').querySelectorAll('.sn-element')){
  const e=els.find(e=>e.symbol===b.dataset.symbol),l=frame?.levels[e.symbol]||0,c=model.costs[e.cost]?.(l),max=e.max!==null&&l>=e.max,locked=model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]),ready=!!frame&&!locked&&!max&&c!=null&&W.cmp(frame.cores,c)>=0;
  if(l>0)count++;b.classList.toggle('locked',!!locked);b.classList.toggle('challenge-locked',locked?.kind==='challenge');b.classList.toggle('owned',l>0);b.classList.toggle('affordable',ready);b.classList.toggle('unaffordable',!ready&&!locked);b.classList.toggle('maxed',max);b.classList.toggle('picked',pickedAnomaly===null&&e.symbol===picked);b.setAttribute('aria-pressed',String(pickedAnomaly===null&&e.symbol===picked));b.querySelector('.sn-level').textContent=l?'Lv'+l:'';
  b.title=name(e)+' · '+(locked?lockLabel(locked):max?t('SN_MAX_LEVEL'):c!=null?t('SN_TERM_COST')+': '+fmt(c):t('SN_PRICE_PENDING'));
 }
 text('snElementCount',count+' / '+els.length)
}
function paintAnomalySelection(){
 for(const b of $n('snAnomalies').querySelectorAll('.sn-anomaly-select')){const on=Number(b.dataset.anomaly)===pickedAnomaly;b.setAttribute('aria-pressed',String(on));b.closest('.sn-anomaly').classList.toggle('picked',on)}
}
function anomalyDetail(){
 const i=pickedAnomaly,f=$n('snElementFormula'),done=!!frame?.completedChallenges?.includes(i);
 const label=(zh,en,ja)=>'\\text{'+({zh,en,ja})[lang]+'}';
 const well=label('重力井每级加速','Gravity Well speed per level','重力井のレベル加速'),prod=label('轨道产出倍率','Orbit production multiplier','リング生産倍率'),cost=label('轨道价格增长率','Orbit cost growth','リング価格上昇率'),conj=label('行星连珠倍率','Syzygy multiplier','惑星直列倍率'),energy=label('能量产出倍率','Energy production multiplier','エネルギー生産倍率'),flow=label('时间流速','Time flow','時間の流れ'),tier=label('阶层加成倍率','Tier bonus multiplier','階層ボーナス倍率'),stars=label('已获得星数','Owned stars','取得済みの星数');
 const rewards=[well+'\\mapsto '+well+'+0.03',prod+'\\mapsto 2\\times '+prod+'\\quad('+label('火花至恒星','Spark to Star','火花から恒星')+')',cost+'\\mapsto '+cost+'^{0.95}',conj+'\\mapsto 2\\times '+conj,energy+'\\mapsto '+energy+'^{1.05}',flow+'\\mapsto 1.2\\times '+flow,tier+'\\mapsto '+tier+'+0.1',energy+'\\mapsto '+energy+'\\times 1.2^{'+stars+'}'];
 text('snFormulaTitle',t('SN_A'+i));text('snFormulaDescription',t('SN_ANOMALY_RULE')+' · '+t('SN_A'+i+'_RULE')+' / '+t('SN_ANOMALY_REWARD')+' · '+t('SN_A'+i+'_REWARD'));text('snFormulaStats',t('SN_A'+i+'_GATE')+' · '+({zh:done?'已完成':'未完成',en:done?'Complete':'Incomplete',ja:done?'達成':'未達成'})[lang]);f.hidden=false;
 renderOrbitalEquations(f,i===7?[rewards[i], '1.2^{'+(frame?.starNodes?.length??0)+'}='+fmt(1.2**(frame?.starNodes?.length??0))]:[rewards[i]]);
}
function elementValue(symbol,l){
 const c=frame?.cores||0,r=frame?.record||40,a=Number($n('snAchievements').value)||0;
 const m={H:()=>W.pow(2,l),He:()=>1+.5*l,C:()=>W.pow(2,l),O:()=>1+.1*l,Ne:()=>(1+.02*l)**a,Al:()=>1-.01*l,Si:()=>l?10**(2*l):0,S:()=>1-.08*l,Cl:()=>(1+l)**2,Ar:()=>1+.05*l,Fe:()=>W.pow(1.5,l),Ni:()=>Math.max(1,r-39)**(.5*l),Ag:()=>W.pow(W.add(1,c),.1*l),U:()=>1+.1*l,Au:()=>1+l,Cu:()=>l,Na:()=>.02*l,Mg:()=>2*l,N:()=>l,Ca:()=>.02*l,K:()=>4*l,Li:()=>.85**l};
 if(!m[symbol])return null;
 const unit=['Cu','Mg','N','Ca','Na','K','Si'].includes(symbol)?'':'×';
 return (symbol==='Si'?t('STAR_DUST')+' ':unit)+fmt(m[symbol]());
}
function detail(){
 const e=els.find(e=>e.symbol===lastPicked);$n('snDetailContent').hidden=!e;$n('snNoSelection').hidden=!!e;text('snNoSelection',lang==='zh'?'选择元素以查看效果与合成费用':lang==='ja'?'元素を選択して詳細を表示':'Select an element to inspect effects and cost');if(!e){if(pickedAnomaly!==null)anomalyDetail();else{text('snFormulaTitle','');text('snFormulaDescription',$n('snNoSelection').textContent);text('snFormulaStats','');$n('snElementFormula').hidden=true;releaseOrbitalEquations($n('snElementFormula'));$n('snElementFormula').replaceChildren()}return}const l=frame?.levels[lastPicked]||0;const tile=$n('snTile');text('snAtomicNumber',e.z);text('snAtomicSymbol',e.symbol);text('snAtomicName',name(e));tile.style.setProperty('--element',colors[e.category]);$n('snDetailContent').style.setProperty('--element',colors[e.category]);text('snCategoryCaption',({zh:'元素分类',en:'Categories',ja:'分類'}[lang]));$n('snEvidence').hidden=!!e.effects;text('snElementName',t('SN_CAT_'+e.category.toUpperCase()));text('snFormulaTitle',name(e));text('snElementLevel','Lv '+l+' / '+(e.max===Infinity?'∞':e.max??'—'));text('snEvidence',t(e.effects?'SN_EFFECT_KNOWN':'SN_PENDING'));text('snEffect',e.effects?.[locIndex()]||t('SN_PENDING_FORMULAS'));const v=elementValue(e.symbol,l),next=elementValue(e.symbol,l+1);text('snEffectValues',v===null?'':(l>0?(lang==='zh'?'当前 ':lang==='ja'?'現在 ':'Current ')+v:'')+(l<model.maxLevel(e.symbol)?' → '+(lang==='zh'?'下一级 ':lang==='ja'?'次のLv ':'Next ')+next:''));
 const f=$n('snElementFormula');f.hidden=!e.formula;text('snFormulaDescription',$n('snEffect').textContent);text('snFormulaStats','');
 if(pickedAnomaly!==null){anomalyDetail()}else if(e.formula){
  const expr=e.formula.replace(/L/g,nf(e,levelTail())).replace(/Q/g,tx('SN_TERM_CORES')).replace(/A/g,tx('SN_TERM_ACH')).replace(/R/g,tx('SN_RECORD'));
  const lines=[expr];if(e.cost){const level=nf(e,levelTail()),price={He:'\\lfloor2\\times2.5^{'+level+'}\\rfloor',H:'5^{'+level+'}',C:'3\\times5^{'+level+'}',O:'10\\times2.5^{'+level+'}',K:'3\\times10^{22}\\times3^{'+level+'}',Ni:'10^{29}\\times4^{'+level+'}',Ar:'250\\times4^{'+level+'}',Li:'5\\times3^{'+level+'}',N:'8\\times3^{'+level+'}',Ne:'25\\times3^{'+level+'}',Na:'30\\times3^{'+level+'}',Mg:'40\\times3^{'+level+'}',Si:'80\\times4^{'+level+'}',S:'120\\times3^{'+level+'}',Cl:'4\\times10^{16}\\times3^{'+level+'}',Al:'5\\times10^8\\times4^{'+level+'}',Ca:'8\\times10^{34}\\times4^{'+level+'}',Fe:'20\\times8^{'+level+'}',Cu:'3\\times10^{38}\\times5^{'+level+'}',Ag:'10^4\\times5^{'+level+'}',Au:'10^5\\times6^{'+level+'}',U:'10^6\\times5^{'+level+'}'}[e.cost];if(price)lines.push(tx('SN_TERM_COST')+'='+price)}renderOrbitalEquations(f,lines);
 }else{releaseOrbitalEquations(f);f.replaceChildren()}
 const locked=model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]);let c=locked?lockLabel(locked):e.max!==null&&l>=e.max?t('SN_MAX_LEVEL'):e.cost?t('SN_TERM_COST')+': '+fmt(model.costs[e.cost](l))+' '+t('SN_CORES'):t('SN_PRICE_PENDING');
 text('snElementCost',c);if(pickedAnomaly===null)text('snFormulaStats',[c,$n('snEffectValues').textContent].filter(Boolean).join(' · '));const btn=$n('snSynthesize');btn.textContent=t('SN_SYNTHESIZE')+' · '+name(e);btn.hidden=!!locked||!e.cost||l>=model.maxLevel(e.symbol);btn.disabled=!frame||!!locked||!e.cost||l>=model.maxLevel(e.symbol)||W.cmp(frame.cores,model.costs[e.cost](l))<0;
}
function renderResearch(){
 const exp=tx('SN_TERM_CAP'),peak=tx('SN_TERM_PEAK'),reward=tx('SN_TERM_REWARD'),factor=tx('SN_TERM_MULT'),cores=tx('SN_TERM_CORES');
 renderOrbitalEquations($n('snCoreFormula'),['(1+'+cores+')^{0.3}']);
 const loc=OG_LOCALES[lang],phoenix=t('STAR_PHOENIX'),flow='\\tau',growth=lang==='zh'?'上限指数增长/分钟':lang==='ja'?'上限指数増加/分':'Cap exponent growth / min',entropy=t('SN_A5');
 renderOrbitalEquations($n('snCapFormula'),[
 '\\text{'+growth+'}=1.02\\times'+flow,
 flow+'=\\tau_{\\mathrm{base}}\\times1.25^{I_{28}}\\times(1+0.05'+nf(els.find(e=>e.symbol==='Ar'),levelTail())+')\\times1.2^{\\text{'+entropy+'}}',

 ]);
 renderOrbitalEquations($n('snResearchTex'),[
 reward+'=\\left\\lfloor '+factor+'\\times10^{0.15(\\min(\\log_{10} '+peak+','+exp+')-40)}\\right\\rfloor',
 factor+'=1.5^{'+nf(els.find(e=>e.symbol==='Fe'),levelTail())+'}\\times2^{\\text{'+loc.stars[35]+'}}\\times2^{\\text{'+phoenix+'}}\\times2^{[\\mathrm{e174}]}\\times3^{[\\mathrm{e270}]}\\times2^{[\\mathrm{e290}]}',
 ]);
 renderOrbitalEquations($n('snResetFormula'),['S_0=10^{2L_{\\mathrm{Si}}}\\quad(L_{\\mathrm{Si}}>0)','S_0=0\\quad(L_{\\mathrm{Si}}=0)']);
}

const novaChart=OGTimelineChart($n('snChart'),$n('snChartLegend'),[['energy','#7ce4e9','STAR_ENERGY'],['gameRate','#ad9cff','OR_GAME_RATE'],['cores','#ffad86','SN_CORES'],['novaReward','#d591ed','SN_CURRENT_REWARD']]);
let lastChartDraw=0,novaPlotTimer=0,novaLive=null,novaDebt=0;function plot(){if(!result||$n('view-supernova').hidden)return;if(performance.now()-lastChartDraw<250&&result.points.length>1){novaChart.update(cursor,result.points[0].time,novaEnd(),result.points);return}lastChartDraw=performance.now();novaChart.draw(result.points,novaEnd(),cursor,(pos,source)=>userNovaSeek(pos,source));}
const capPosition=x=>Math.max(0,Math.min(100,(x-40)/266*100));
function paintCap(){
 text('snBarRecord',frame.record?'e'+frame.record.toFixed(1):'—');$n('snReadyBar').style.width=capPosition(frame.cap)+'%';const track=$n('snReadyBar').parentElement;let reserve=track.querySelector('.sn-cap-reserve-fill');if(!reserve){reserve=document.createElement('span');reserve.className='sn-cap-reserve-fill';track.append(reserve)}reserve.style.left=capPosition(frame.cap)+'%';reserve.style.width=(capPosition(frame.cap+Math.max(0,frame.capReserve||0))-capPosition(frame.cap))+'%';
 const root=$n('snCapMarkers');if(!root.children.length){
  for(const [i,x] of model.gates.entries()){const d=el('i','sn-gate-marker',null,root);d.dataset.gate=i;d.style.left=capPosition(x)+'%';d.title='e'+x}
  for(const x of model.milestones){const d=el('i','sn-milestone-marker',null,root);d.dataset.milestone=x;d.style.left=capPosition(x)+'%';d.title='e'+x}
  const record=el('i','sn-record-marker',null,root);record.id='snRecordMarker';
 }
 for(const d of root.querySelectorAll('[data-gate]')){const i=Number(d.dataset.gate);d.classList.toggle('done',frame.completedChallenges.includes(i));d.classList.toggle('next',frame.nextGate===model.gates[i])}
 for(const d of root.querySelectorAll('[data-milestone]'))d.classList.toggle('done',frame.record>=Number(d.dataset.milestone));
 $n('snRecordMarker').style.left=capPosition(frame.cap)+'%';
 const i=model.gates.indexOf(frame.nextGate),blocked=frame.cap>=frame.nextGate-1e-8&&i>=0;$n('snRecordMarker').style.display=blocked||frame.capReserve>0?'block':'';
 text('snGateInfo',(blocked?'🔒 ':'')+t(blocked?'SN_GATE_BLOCKED':'SN_GATE_NEXT',{EXP:frame.nextGate})+(i>=0?' · '+t('SN_A'+i):''));
 $n('snGateInfo').classList.toggle('blocked',blocked);$n('snCapGrowth').title=(lang==='zh'?'按现实分钟（含额外时间流速）：':lang==='ja'?'実時間1分あたり：':'Per real minute (including extra time flow): ')+(blocked||frame.cap>=306?0:read('snGrowth',0,10,1.02)*(started?frame.flow:result.points[0].flow)).toFixed(3);text('snCapReserve',frame.capReserve>0?(lang==='zh'?'储存增长 +':lang==='ja'?'蓄積 +':'Stored growth +')+frame.capReserve.toFixed(1)+' / 16':'');text('snCapGrowth',t('SN_CAP_PER_MIN',{VALUE:(blocked||frame.cap>=306?0:read('snGrowth',0,10,1.02)*(started?frame.flow:result.points[0].flow)/read('snFlow',.01,100,2.53)).toFixed(1)}));
 $n('snManualNova').hidden=!started||globalThis.ogSimulationOwner!=='supernova'||!!globalThis.ogOrbitalSession||W.cmp(frame.novaReward,0)<=0||frame.challenge!==null;$n('snManualNova').disabled=$n('snManualNova').hidden;const pending=$n('snManualNova').hidden,pct=started&&!globalThis.ogOrbitalSession?Math.max(0,Math.min(100,W.log(W.max(1,frame.energy))/40*100)):0;$n('snNovaPending').hidden=!pending;$n('snCurrentStatus').hidden=pending;text('snNovaPendingLabel',({zh:'下一次超新星',en:'Next supernova',ja:'次の超新星'})[lang]);text('snNovaPercent',pct.toFixed(1)+'%');text('snNovaEnergy',t('STAR_ENERGY')+' '+fmt(frame.energy)+' / 1.00e40');$n('snNovaProgress').style.width=pct+'%';$n('snManualNova').dataset.ready=String(!!frame.atCap);
}
function paint(){
 if(!frame)return;
 $n('snFactoryStars').setAttribute('aria-pressed',String(globalThis.ogFactoryStarState?.()??true));$n('snGameStars').checked=globalThis.ogFactoryStarState?.()??true;
 for(const [id,gate] of [['snGameStars',45],['snGameNova',45],['snHydrogen',78]]){const input=$n(id),head=input.closest('.og-auto-head'),locked=frame.record<gate,status=head.querySelector('.og-auto-status');status.hidden=false;status.textContent=locked?t('OR_LOCKED_CONTROL'):({zh:input.checked?'运行中':'已停止',en:input.checked?'Running':'Stopped',ja:input.checked?'稼働中':'停止中'})[lang];status.classList.toggle('is-running',!locked&&input.checked);status.classList.toggle('is-stopped',!locked&&!input.checked);status.classList.toggle('is-locked',locked);$n(id).disabled=frame.record<gate;$n(id).closest('label').hidden=false;$n(id).closest('.og-auto-box').querySelector('[data-milestone-target="'+gate+'"]').hidden=frame.record>=gate;$n(id).setAttribute('aria-label',t(id==='snGameStars'?'SN_GAME_STARS':id==='snGameNova'?'SN_GAME_NOVA':'SN_AUTO_H'));$n(id).closest('label').classList.toggle('sn-locked',frame.record<gate)}

 text('snEnergy',fmt(frame.energy));text('snCumulativeLabel',({zh:'累计新星核',en:'Total nova cores',ja:'累計新星核'})[lang]);text('snEarned',fmt(frame.earnedCores??0));text('snCores',fmt(frame.cores));text('snRecord',frame.record?'e'+frame.record.toFixed(1):'—');text('snTime',stamp(cursor));
 text('snReward','+'+fmt(frame.novaReward));text('snCurrentStatus',t('SN_CURRENT_REWARD')+' +'+fmt(frame.novaReward)+' · '+t(frame.atCap?'SN_AT_CAP':'SN_BELOW_CAP'));text('snNovaCount',String(frame.novaCount||0));text('snNovaAge',(frame.novaAge||0).toFixed(1)+'s');text('snNovaBest',frame.bestNovaTime==null?'—':frame.bestNovaTime.toFixed(1)+'s');text('snCapReward','+'+fmt(frame.capReward));text('snCap','e'+(Math.floor(frame.cap*10+1e-9)/10).toFixed(1));text('snBoost','×'+fmt(W.pow(W.add(1,frame.cores),.3)));text('snCoreBalance',fmt(frame.cores));text('snMilestoneCount',frame.record.toFixed(1)+' · '+model.milestones.filter(x=>frame.record>=x).length+' / 9');paintCap();
 $n('snMilestones').querySelectorAll('.sn-milestone').forEach(m=>m.classList.toggle('on',frame.record>=+m.dataset.exp));
 text('snAnomalyCount',(frame.completedChallenges?.length||0)+' / 8');paintElements();detail();
 [...$n('snAnomalies').children].forEach((d,i)=>{d.classList.toggle('completed',frame.completedChallenges?.includes(i));d.classList.toggle('active',frame.challenge===i);const progress=d.querySelector('.sn-challenge-progress'),pct=Math.max(0,Math.min(100,100*W.log(W.max(1,frame.peak||0))/(model.goals[i]||1)));progress.style.setProperty('--challenge-progress',pct+'%');progress.setAttribute('aria-valuenow',pct.toFixed(1));progress.title=pct.toFixed(1)+'%';const b=d.querySelector('.sn-challenge-action');b.textContent=frame.challenge===i?t('SN_CHALLENGE_EXIT'):frame.completedChallenges.includes(i)?({zh:'再次挑战',en:'Retry',ja:'再挑戦'}[lang]):model.goals[i]===null?t('SN_PENDING'):t('SN_CHALLENGE_ENTER');b.disabled=frame.challenge!==i&&(frame.challenge!==null||frame.record<40||frame.cap<model.unlocks[i]||!started||!!globalThis.ogOrbitalSession||model.goals[i]===null);d.classList.toggle('available',!b.disabled);d.classList.toggle('locked',b.disabled&&!frame.completedChallenges.includes(i));});
 const outputs=$n('snOutputs'),values=[['STAR_ENERGY',frame.energy],['OR_GAME_RATE',frame.gameRate],['OR_TOTAL_FLOW',frame.flow],['SN_CORES',frame.cores],['SN_EARNED_CORES',frame.earnedCores??0],['SN_CURRENT_REWARD',frame.novaReward],['SN_NOVA_COUNT_LABEL',frame.novaCount]];
 for(const [i,[k,v]] of values.entries()){let d=outputs.children[i];if(!d){d=el('div','',null,outputs);el('span','',null,d);el('b','',null,d)}d.firstElementChild.textContent=t(k);d.lastElementChild.textContent=fmt(v)}
 text('snTimelineEvent',frame.challenge!==null&&frame.challenge!==undefined?t('SN_A'+frame.challenge):t('SN_NOVA_ROUND',{COUNT:frame.novaCount}));
 text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));$n('snTimeline').value=Math.round(cursor*1000);$n('snTimeline').style.setProperty('--timeline-progress',((cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time)*100)+'%');
}
function seek(t0){if(!result)return;cursor=Math.max(result.points[0].time,Math.min(t0,result.elapsed));if(cursor>0)started=true;if(cursor-result.points[0].time>3600){const cutoff=cursor-3540;const n=Math.min(result.points.length-1,novaPrefixEnd(result.points,cutoff));if(n){result.points=result.points.slice(n);result.events=result.events.filter(e=>e.time>=result.points[0].time);$n('snTimeline').min=Math.round(result.points[0].time*1000)}}const p=result.points;let lo=0,hi=p.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(p[mid].time<=cursor+1e-9)lo=mid;else hi=mid}frame=started?p[lo]:{...p[0],energy:0,peak:0,flow:1,rate:0,gameRate:0,novaReward:0,capReward:0,novaCount:0,novaAge:0,bestNovaTime:null,atCap:false,challenge:null,waiting:false};if(!$n('view-supernova').hidden){paint();plot()}if(globalThis.ogSimulationOwner==='supernova')globalThis.ogProjectNova?.(frame,cursor)}
globalThis.ogUpdateSimulationLocks=()=>{globalThis.ogSyncCoreTouch?.();const sn=!!globalThis.ogNovaPlaying,orb=!!globalThis.ogOrbitalSession;if(orb){$n('snManualNova').hidden=true;$n('snManualNova').disabled=true;$n('snCurrentStatus').hidden=true;$n('snNovaPending').hidden=false;}for(const [ids,lock] of [[['orbModeCustom','orbModeRoute','starClear','starFull','starSnapshot','starClearSnapshot',],globalThis.ogSimulationOwner==='supernova'],[['snPlay','snQuickPlay','snReset','snTimeline','snManualNova','snSynthesize','snAuto','snFactoryElements','snChallenges','snGameNova','snHydrogen','snGameStars','snFactoryStars','snFlow','snStartCap','snGrowth','snAchievements','snMinutes','snFromStart'],orb]])for(const id of ids){const e=$n(id);if(e){e.inert=lock;e.classList.toggle('og-simulation-locked',lock);if(id==='snFromStart'){e.disabled=lock;const label=e.closest('label');if(label){label.inert=lock;label.classList.toggle('og-simulation-locked',lock)}}}}};
function pause(internal=false){playing=false;globalThis.ogNovaPlaying=false;globalThis.ogUpdateSimulationLocks?.();cancelAnimationFrame(raf);const want=!!novaPending?.want;text('snPlay',t(want?'OR_PAUSE':'OR_PLAY'));text('snQuickPlay',t(want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(want);if(!internal&&!novaPending&&result&&started)seek(cursor)}
function tick(now){if(!playing)return;if(document.hidden){last=now;raf=requestAnimationFrame(tick);return}if(!last)last=now;const delta=Math.max(0,(now-last)/1000);last=now;novaDebt+=delta*speed;
 const deadline=performance.now()+Math.min(10,Math.max(4,delta*1000*.65));
 while(novaLive&&performance.now()<deadline){
  const step=.1/Math.max(.01,novaLive.flow||opts().timeFlow),count=Math.floor((novaDebt+1e-9)/step);if(count<1)break;
  const at=cursor,seconds=Math.min(count,Math.max(1,Math.floor(.25/step)))*step,r=model.simulate({...opts(),resume:novaLive,seconds});
  if(r.elapsed<=0)break;const end=at+r.elapsed,begin=novaPrefixEnd(result.points,at+1e-8),cut=novaPrefixEnd(result.points,end+1e-8),actual=r.points.slice(1).map(f=>({...f,time:at+f.time}));if(cut-begin===actual.length){for(let i=0;i<actual.length;i++)result.points[begin+i]=actual[i]}else result.points.splice(begin,cut-begin,...actual);novaLive=actual.at(-1);cursor=end;novaDebt=Math.max(0,novaDebt-r.elapsed);
  const eb=novaPrefixEnd(result.events,at+1e-8),ee=novaPrefixEnd(result.events,end+1e-8);result.events.splice(eb,ee-eb,...r.events.filter(e=>e.time>1e-8).map(e=>({...e,time:at+e.time})));
  if(cursor>=result.elapsed-1e-8){result.elapsed=cursor;result.limit=false;novaRange()}
  if(r.limit){result.limit=true;seek(cursor);pause();return}
 }
 if(novaEnd()-cursor<=windowSeconds()*.2)extend();if(now-lastPaint>=70){seek(cursor);lastPaint=now}raf=requestAnimationFrame(tick)
}
function play(){if(globalThis.ogOrbitalSession)return;if(novaPending){novaPending.want=!novaPending.want;text('snPlay',t(novaPending.want?'OR_PAUSE':'OR_PLAY'));text('snQuickPlay',t(novaPending.want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(novaPending.want);globalThis.ogSyncCoreTouch?.();return}if(!result)run();if(playing)return pause();if(!result)return;if(cursor>=result.elapsed&&!extend())return;globalThis.ogSimulationOwner='supernova';globalThis.ogNovaPlaying=true;started=true;seek(cursor);novaLive=frame;novaDebt=0;playing=true;globalThis.ogUpdateSimulationLocks?.();last=0;lastPaint=0;text('snPlay',t('OR_PAUSE'));text('snQuickPlay',t('OR_PAUSE'));globalThis.ogSyncLowerPlayback?.(true);raf=requestAnimationFrame(tick)}
const read=(id,min,max,def)=>{const v=Number($n(id).value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
function events(){}
const windowSeconds=()=>read('snMinutes',.1,60,3)*60;
const opts=()=>({...globalThis.ogLowerAutomation?.(),fromStart:$n('snFromStart').checked,timeFlow:read('snFlow',.01,100,2.53),capStart:read('snStartCap',40,290,40),growth:read('snGrowth',0,10,1.02),achievements:read('snAchievements',0,10000,0),policy:$n('snAuto').getAttribute('aria-pressed')==='true'?'cap':'none',gameNova:$n('snGameNova').checked,autoElements:$n('snHydrogen').checked,factoryElements:$n('snFactoryElements').getAttribute('aria-pressed')==='true',autoChallenges:$n('snChallenges').getAttribute('aria-pressed')==='true'});
function sync(){ $n('snTimeline').min=Math.round((result.points[0]?.time||0)*1000);$n('snTimeline').max=Math.round(result.elapsed*1000);events();seek(Math.min(cursor,result.elapsed))}
function run(keep=false){if(globalThis.ogOrbitalSession){if(result&&!started&&result.elapsed>0){seek(0);extend();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;result=model.simulate({...opts(),seconds:0});cursor=0;lastChartDraw=0;sync();extend();return}if(keep&&started&&frame){branch();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;pause();result=model.simulate({...opts(),seconds:0});cursor=0;sync();extend()}
function append(res,at,prefix,oldEvents){result={...res,points:[...prefix,...res.points.map(f=>({...f,time:at+f.time}))],events:[...oldEvents,...res.events.map(e=>({...e,time:at+e.time}))],elapsed:at+res.elapsed};sync()}
function appendFuture(r,at){
 if(!result||(at>cursor+1e-8&&result.elapsed!==at)||at+r.elapsed<=cursor+1e-8)return false;
 if(r.limit){result.limit=true;result.halt=r.halt}
 if(r.elapsed<=0)return false;
 const points=result.points;if(at>cursor+1e-9)points[points.length-1]={...r.points[0],time:at};for(const f of r.points.slice(1))if(at+f.time>cursor+1e-8)points.push({...f,time:at+f.time});
 for(const e of r.events)if(at+e.time>cursor+1e-8)result.events.push({...e,time:at+e.time});
 result.elapsed=at+r.elapsed;if(novaSeekTarget!==null&&(result.elapsed>=novaSeekTarget-.001||result.limit)){const target=novaSeekTarget;novaSeekTarget=null;seek(target)}novaRange();if(!playing&&!$n('view-supernova').hidden){requestAnimationFrame(()=>plot());clearTimeout(novaPlotTimer);novaPlotTimer=setTimeout(()=>{lastChartDraw=0;plot()},300)}return true
}
function userNovaSeek(pos,source){if(globalThis.ogOrbitalSession)return;if(novaPending)novaPending.want=false;pause(true);let restored=false;if(pos>result.elapsed&&source?.at(-1)?.time>=pos){cancelNovaExtension();result.points=source.slice();result.elapsed=result.points.at(-1).time;restored=true}if(pos>0)globalThis.ogSimulationOwner='supernova';if(pos>result.elapsed+.001){novaSeekTarget=pos;extend();return}novaSeekTarget=null;seek(pos);extend(restored)}
function novaEnd(){return Math.max(result?.elapsed||0,novaWindowEnd??0)}
function novaRange(){const e=$n('snTimeline');e.max=Math.round(novaEnd()*1000);e.dataset.computedEnd=Math.round(result.elapsed*1000);e.value=Math.round(cursor*1000);e.style.setProperty('--timeline-progress',(100*(cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time))+'%');text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));novaChart.update(cursor,result.points[0].time,novaEnd(),result.points)}
function extend(force=false){if(!result)return false;if(novaExtending)return true;const window=windowSeconds();if(novaTarget===null){if(!force&&(result.limit||novaEnd()-cursor>window*.2))return false;const state=playing&&novaLive?novaLive:started?result.points[Math.max(0,novaPrefixEnd(result.points,cursor+1e-8)-1)]:result.points[0];result.points.length=novaPrefixEnd(result.points,cursor);result.points.push({...state,time:cursor});result.events.length=novaPrefixEnd(result.events,cursor+1e-8);result.elapsed=cursor;result.limit=false;novaTarget=cursor+window;novaWindowEnd=novaTarget;novaChart.invalidate(cursor);novaRange();lastChartDraw=0;plot();}const at=result.elapsed,state=result.points.at(-1),seconds=Math.min(novaTarget-at,Math.max(8,Math.min(30,speed*.5)));if(seconds<.1/Math.max(.01,state.flow||opts().timeFlow)-1e-8){novaTarget=null;novaRange();return false;}horizon=at+seconds;const options={...opts(),resume:state,seconds};const generation=++novaGeneration;const finish=r=>{if(generation!==novaGeneration)return false;novaExtending=false;const ok=appendFuture(r,at);if((ok||cursor>=at+r.elapsed-1e-8&&r.elapsed>0)&&!result.limit&&result.elapsed<novaTarget-1e-8)setTimeout(()=>{if(generation===novaGeneration)extend()},0);else {novaTarget=null;if(result.limit)novaWindowEnd=result.elapsed;novaRange();}return ok};const localSlice=()=>{const began=performance.now(),slice=Math.min(seconds,novaForecastSlice),r=model.simulate({...options,seconds:slice});novaForecastSlice=Math.max(.1,Math.min(12,slice*2/Math.max(.25,performance.now()-began)));finish(r)};novaExtending=true;if(globalThis.ogOrbitalSession&&at===0){setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}if(novaExtension.submit(options,finish,()=>{if(generation===novaGeneration){setTimeout(()=>{if(generation===novaGeneration)localSlice()},0)}}))return true;setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}
const novaForecast=OGForecastRunner('nova');let novaPending=null;const novaExtension=OGForecastRunner('nova');let novaExtending=false,novaGeneration=0,novaForecastSlice=2,novaTarget=null,novaWindowEnd=null;let novaSeekTarget=null;function cancelNovaExtension(){novaSeekTarget=null;novaTarget=null;novaWindowEnd=null;novaGeneration++;novaExtension.cancel();novaExtending=false}
function novaPrefixEnd(p,at){let lo=0,hi=p.length;while(lo<hi){const mid=(lo+hi)>>1;if(p[mid].time<at-1e-9)lo=mid+1;else hi=mid}return lo}
function branch(manual=null){if(globalThis.ogOrbitalSession||!frame||!result)return;if(started||manual)globalThis.ogSimulationOwner='supernova';
 const at=cursor,input=started?(playing&&novaLive?novaLive:frame):result.points[0];cancelNovaExtension();novaForecast.cancel();novaPending=null;if(manual)started=true;
 const snap=model.simulate({...opts(),resume:input,manual,seconds:0});
 result.points.length=novaPrefixEnd(result.points,at);result.points.push({...snap.points.at(-1),time:at});result.events=result.events.filter(e=>e.time<at);for(const e of snap.events)result.events.push({...e,time:at+e.time});result.elapsed=at;result.limit=false;novaLive=result.points.at(-1);novaDebt=0;lastChartDraw=0;sync();extend();
}
// Persist III configuration independently of I/II. Never persist replay cursor/state.
const snNumberIds=['snFlow','snStartCap','snGrowth','snAchievements','snMinutes'];
for(const id of snNumberIds){
 const e=$n(id),key='og-'+id,v=safeStorage.getItem(key);
 const normalize=x=>{if(x===null||String(x).trim()===''||!Number.isFinite(Number(x)))return null;let n=Math.max(e.min===''?-Infinity:Number(e.min),Math.min(e.max===''?Infinity:Number(e.max),Number(x)));return id==='snAchievements'?Math.floor(n):n};
 const saved=normalize(v);if(saved!==null)e.value=String(saved);
 const persist=commit=>{const n=normalize(e.value);if(n!==null){if(commit)e.value=String(n);safeStorage.setItem(key,n)}else if(commit){e.value=String(normalize(safeStorage.getItem(key))??Number(e.defaultValue));safeStorage.setItem(key,e.value)}};
 e.addEventListener('input',()=>persist(false));e.addEventListener('change',()=>persist(true));
}
for(const id of ['snGameNova','snHydrogen','snFromStart']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.checked=v==='true';e.addEventListener('change',()=>safeStorage.setItem(k,e.checked))}
for(const id of ['snAuto','snFactoryElements','snChallenges']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.setAttribute('aria-pressed',v)}
const speedSelect=$n('snSpeeds'),savedSpeed=safeStorage.getItem('og-snSpeeds');
if([...speedSelect.options].some(o=>o.value===savedSpeed))speedSelect.value=savedSpeed;
speed=Number(speedSelect.value);globalThis.syncStyledSelect?.(speedSelect);
speedSelect.addEventListener('change',()=>safeStorage.setItem('og-snSpeeds',speedSelect.value));
globalThis.ogNovaControls={play,seek:userNovaSeek,branch:manual=>branch(manual),reset:()=>{run();globalThis.ogSimulationOwner=null;globalThis.ogResetLower?.();globalThis.ogUpdateSimulationLocks?.()},speed:v=>{speed=Number(v);$n('snSpeeds').value=String(v);globalThis.syncStyledSelect?.($n('snSpeeds'));safeStorage.setItem('og-snSpeeds',v)},flow:v=>{$n('snFlow').value=String(v);safeStorage.setItem('og-snFlow',v);branch()},window:v=>{$n('snMinutes').value=String(v);safeStorage.setItem('og-snMinutes',v);if(result){cancelNovaExtension();extend(true)}},getFrames:()=>result?.points||[],getState:()=>({cursor,duration:novaEnd(),computedEnd:result?.elapsed||0,speed,flow:$n('snFlow').value,minutes:$n('snMinutes').value,playing:novaPending?.want??playing})};
for(const id of ['snFlow','snStartCap','snGrowth','snAchievements'])$n(id).addEventListener('change',()=>started&&id!=='snStartCap'?branch():run(true));
function setNovaStars(v){globalThis.ogSetFactoryStars?.(v,false);$n('snGameStars').checked=v;$n('snFactoryStars').setAttribute('aria-pressed',String(v));if(cursor>0||started)branch();else run()}
$n('snGameStars').addEventListener('change',()=>setNovaStars($n('snGameStars').checked));$n('snFactoryStars').addEventListener('click',()=>setNovaStars(!globalThis.ogFactoryStarState?.()));
const linkedNovaPairs={snGameNova:'snAuto',snHydrogen:'snFactoryElements'};
function linkNova(game,v){const factory=linkedNovaPairs[game];$n(game).checked=v;$n(factory).setAttribute('aria-pressed',String(v));safeStorage.setItem('og-'+game,v);safeStorage.setItem('og-'+factory,v)}
for(const id of Object.keys(linkedNovaPairs)){linkNova(id,$n(linkedNovaPairs[id]).getAttribute('aria-pressed')==='true');$n(id).addEventListener('change',()=>{linkNova(id,$n(id).checked);if(frame&&cursor>0)branch();else run()})}
$n('snFromStart').addEventListener('change',()=>{if(!started)run()});
$n('snMinutes').addEventListener('change',()=>{if(cursor===0)run();else if(result){cancelNovaExtension();extend(true)}});
$n('snPlay').addEventListener('click',play);$n('snQuickPlay').addEventListener('click',play);$n('snReset').addEventListener('click',()=>globalThis.ogSimulationOwner==='supernova'?globalThis.ogNovaControls.reset():run());$n('snTimeline').addEventListener('change',()=>{if(result&&cursor>=result.elapsed-.01)extend()});let novaDrag=null;$n('snTimeline').addEventListener('pointerdown',()=>{const e=$n('snTimeline');novaDrag={min:Number(e.min),max:Number(e.max),source:result?.points.slice()}});for(const event of ['pointerup','pointercancel','lostpointercapture'])$n('snTimeline').addEventListener(event,()=>{novaDrag=null});$n('snTimeline').addEventListener('input',e=>{const v=Number(e.target.value),target=(novaDrag?novaDrag.min+(v-Number(e.target.min))/Math.max(1,Number(e.target.max)-Number(e.target.min))*(novaDrag.max-novaDrag.min):v)/1000;userNovaSeek(target,novaDrag?.source)});$n('snSpeeds').addEventListener('change',()=>{speed=Number($n('snSpeeds').value)});for(const id of ['snAuto','snFactoryElements','snChallenges'])$n(id).addEventListener('click',()=>{const b=$n(id);b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));safeStorage.setItem('og-'+id,b.getAttribute('aria-pressed'));const game=Object.keys(linkedNovaPairs).find(k=>linkedNovaPairs[k]===id);if(game)linkNova(game,b.getAttribute('aria-pressed')==='true');if(cursor>0)branch();else run()});
$n('snManualNova').addEventListener('click',()=>branch({kind:'supernova'}));$n('snSynthesize').addEventListener('click',()=>branch({kind:'element',symbol:lastPicked}));
for(const link of document.querySelectorAll('.sn-milestone-link'))link.addEventListener('click',()=>{const target=document.querySelector('.sn-milestone[data-exp="'+link.dataset.milestoneTarget+'"]');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('sn-milestone-focus');setTimeout(()=>target.classList.remove('sn-milestone-focus'),1400)}});
 $n('snAutomationJump').addEventListener('click',()=>{$n('snGameAuto').open=true;$n('snGameAuto').scrollIntoView({behavior:'smooth',block:'start'})});
const autoJumpLabel=()=>text('snAutomationJump',({zh:'自动化',en:'Automation',ja:'自動化'})[lang]);autoJumpLabel();
const factoryLabel=()=>text('snFactoryElementsLabel',({zh:'工厂元素自动合成',en:'Factory auto-synthesis',ja:'工場自動元素合成'})[lang]);
factoryLabel();
document.addEventListener('og:language',()=>{autoJumpLabel();factoryLabel();milestones();drawPeriodic();renderResearch();if(result){events();paint();plot()}else{detail();plot()}text('snPlay',t(playing?'OR_PAUSE':'OR_PLAY'));text('snQuickPlay',t(playing?'OR_PAUSE':'OR_PLAY'))});
document.addEventListener('visibilitychange',()=>{last=performance.now();lastPaint=0});
document.addEventListener('og:view',e=>{if(e.detail==='supernova'){if(!result||(globalThis.ogOrbitalSession&&(started||result.elapsed===0)))run();else{paint();plot();if(!playing)extend()}}});
new ResizeObserver(()=>{if(result&&!$n('view-supernova').hidden)plot()}).observe($n('snChart'));
})();
