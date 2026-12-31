/* Independent incremental high-rung calculation; no live simulation mutation. */
(function(){
'use strict';
// Simplified mass/phase forecast, never used by the tick simulator.
// All future stages are ordinary universes with fixed current disk,
// saturated spin and capped mass/time elements. Freeze the actual last
// completed Genesis point to the source-derived 39-tick high-rung energy slope.
function massParameters(frame,profile){
 const B=globalThis.OGBlackHole,G=globalThis.OGGenesisBonuses,E=globalThis.OGSupernovaProgression;
 if(!B||!G||!E||!frame?.blackhole||!frame.genesis||!profile)return null;
 const s=frame.blackhole;
 if(B.derive(s).stage!==8||s.trial!==-1||!Number.isFinite(s.levels[0]))return null;
 const plain={...s,extraPower:profile.power,swallowed:0,trial:-1,extraSpin:1,massBonus:profile.massBonus*E.elementEffect('U',E.maxLevel('U')),massEffectMultiplier:1};
 const d=B.derive(plain),p=Number.isFinite(plain.fixedPower)?d.p:d.p+4;
 const flow=1.25*1.2*E.elementEffect('Ar',E.maxLevel('Ar'))*G.timeFlowFromOrigin(frame.genesis.totalOrigin)*profile.flow*(plain.research1.includes(3)?1.5:1);
 const g=plain.k*plain.massBonus*flow*p*(plain.research2.includes(4)?1.25:1),q=G.massRetention(),r=G.requirementGrowth;
 // First local singularity delays the physical clock by two seconds.
 // Automatic radiation burst at 1: derive the dormant duration from
 // the existing exponential radiation law, on the base 50ms grid.
 const dt=B.MASS_TICK_SECONDS,decay=Math.LN2/d.halfLife,eq=d.radiationMultiplier/decay;
 if(!(eq>1&&dt>0&&d.active>0&&d.dormant>0))return null;
 const ceil=x=>Math.ceil((x-1e-9)/dt),floor=x=>Math.floor((x+1e-9)/dt),threshold=Math.log1p(1/(eq-1))/decay;
 // If the natural dormant phase ends before the burst, use its full
 // duration as the simplified phase schedule instead.
 const rad=t=>-eq*Math.expm1(-decay*t);
 const firstSleep=Math.min(d.dormant,ceil(threshold)*dt);
 const firstRemaining=d.active+(firstSleep>=threshold?rad(firstSleep)/4:0);
 function phase(remaining){
  const activeGrid=ceil(remaining),overshoot=activeGrid*dt-remaining;
  const sleepGrid=Math.min(Math.max(0,ceil(threshold-overshoot)),Math.max(0,ceil(d.dormant-overshoot)));
  const slept=overshoot+sleepGrid*dt;
  return {A:floor(remaining)*dt,L:(activeGrid+sleepGrid)*dt,next:d.active+(slept>=threshold?rad(slept)/4:0)};
 }
 const first=phase(firstRemaining);
 // Bounded warm-up of the phase map (not a function of simulated time).
 // Use its steady-grid estimate, not a claim of exact phase recurrence.
 let steady=first;for(let i=0;i<8;i++)steady=phase(steady.next);
 const asymptote=globalThis.OGDistortionAnalytic.calculate(OGMultiverseSelection.empty(),p);
 const result={g,q,r,p,energyPerMass:asymptote.K0,A:steady.A,L:steady.L,firstA:first.A,firstL:first.L,initialDelay:2+firstSleep};
 return Object.values(result).every(Number.isFinite)&&g>0&&p>0&&q>=0&&q<=1&&r>1&&steady.A>0&&steady.L>=steady.A?result:null;
}
// N is a number of future Genesis rungs, not elapsed time or ticks.
// A single rung is inverted in O(1). Cumulative time is the sum of those
// same rung durations, not a second (averaged) growth law.
function massStep(anchor,N,m){
 if(!Number.isSafeInteger(N)||N<1||!m)return null;
 const {H,mass,elapsed,nextRequirementLog=H*m.r}=anchor,{g,q,r,A,L,firstA,firstL,initialDelay,energyPerMass}=m;
 if(![H,mass,elapsed,nextRequirementLog,g,q,r,A,L,firstA,firstL,initialDelay,energyPerMass].every(Number.isFinite)||H<=0||mass<=0||nextRequirementLog<=0||g<=0||q<0||q>1||r<=1||A<=0||firstA<=0||L<A||firstL<firstA||energyPerMass<=0)return null;
 // Asymptotic log-energy/log-mass slope from the same 40-step orbit
 // feedback model as distortion analysis. Anchor the additive term to the
 // last observed Genesis (do not freeze its finite-rung ratio).
 const massAt=requirement=>mass+(requirement-H)/energyPerMass;
 const requirementLog=nextRequirementLog*Math.pow(r,N-1),massLog=massAt(requirementLog),previous=N===1?mass:massAt(nextRequirementLog*Math.pow(r,N-2));
 const delta=massLog-q*previous;
 if(delta<0)return null;
 const u=delta/g,x=u-firstA,j=x>0?Math.max(0,Math.ceil(x/A)-1):0;
 // Integrate dm/dt = g in active intervals and 0 during rests,
 // then invert at the first instant the target mass is reached.
 const duration=initialDelay+u+(x>0?firstL-firstA+j*(L-A):0);
 if(![massLog,requirementLog,duration].every(Number.isFinite))return null;
 return {rung:anchor.rung+N,massLog,requirementLog,duration};
}
function* massPoints(anchor,N,m){
 if(!Number.isSafeInteger(N)||N<1||!Number.isFinite(anchor?.elapsed))return;
 let elapsed=anchor.elapsed;
 for(let n=1;n<=N;n++){
  const step=massStep(anchor,n,m);
  if(!step)break;
  elapsed+=step.duration;
  if(!Number.isFinite(elapsed))break;
  yield {...step,elapsed};
 }
}
// Standalone cumulative lookup uses the same sequence as the chart.
function massPoint(anchor,N,m){
 let last=null;
 for(const point of massPoints(anchor,N,m))last=point;
 return last&&last.rung===anchor.rung+N?last:null;
}
function predict(rows,target,frame,profile){
 const last=rows.at(-1),prior=rows.at(-2),m=massParameters(frame,profile);
 if(!m||!last||!prior||!Number.isInteger(target)||target<=last.rung||last.rung<=21||!Number.isFinite(last.massLog)||!Number.isFinite(last.elapsed)||!(prior.massLog>=90))return null;
 // Do not extrapolate the first mass/phase unlock spike. The condition
 // is a heuristic admission threshold, not a mathematical error bound.
 const H=Number(last.requirementLog),nextRequirementLog=Number(OGGenesisBonuses.requirementLog(last.rung,profile.requirement));
 if(!(H>0&&last.massLog>=90&&last.duration>=m.initialDelay))return null;
 const anchor={rung:last.rung,H,nextRequirementLog,mass:last.massLog,elapsed:last.elapsed},future=Array.from(massPoints(anchor,target-last.rung,m));
 if(!future.length)return null;
 return {rows:future,kind:'mass',from:last.rung,to:last.rung,parameters:m,complete:future.at(-1).rung===target};
}
function mount(parent,{node,label,note,strip,target,relicRange,power,onChange=()=>{}}){
 note(parent,'HIGH_RUNG_NOTE');
 const info=node('p','late-note high-rung-progress',parent);info.setAttribute('aria-live','polite');
 const stat=node('div','high-rung-stats',parent),chart=node('div','late-optimal-chart high-rung-chart',parent),wrap=node('div','late-history-scroll high-rung-scroll',parent),table=node('table','late-history-table high-rung-table',wrap),head=node('tr','',node('thead','',table)),body=node('tbody','',table);
 const tableTools=node('div','high-rung-table-tools',parent);
 parent.insertBefore(tableTools,wrap);
 const predictionBody=node('tbody','high-rung-prediction-body',table);predictionBody.hidden=true;
 const predictionToggle=node('button','late-action high-rung-prediction-toggle',tableTools);
 predictionToggle.type='button';predictionToggle.id='highRungPredictionToggle';predictionToggle.disabled=true;predictionToggle.setAttribute('aria-expanded','false');
 label(predictionToggle,'HIGH_RUNG_PRED_EXPAND');
 let showPrediction=false,forecastData=null,paintedForecast=null,paintedForecastLanguage=null;
 const autoScroll=node('button','late-action high-rung-auto-scroll',tableTools);
 autoScroll.type='button';autoScroll.id='highRungAutoScroll';
 label(autoScroll,'HIGH_RUNG_AUTO_SCROLL');
 let follow=true,lastScrollRows=-1;
 try{follow=localStorage.getItem('og-high-rung-auto-scroll')!=='false'}catch{}
 function scrollToEnd(force=false){if(!follow||!wrap.clientHeight)return;if(force||lastScrollRows!==body.rows.length){
  const last=body.lastElementChild;
  wrap.scrollTop=showPrediction&&last?Math.max(0,last.getBoundingClientRect().bottom-wrap.getBoundingClientRect().bottom+wrap.scrollTop):wrap.scrollHeight;
  lastScrollRows=body.rows.length;
 }}
 function syncScroll(){autoScroll.setAttribute('aria-pressed',String(follow));scrollToEnd(true)}
 autoScroll.onclick=()=>{follow=!follow;try{localStorage.setItem('og-high-rung-auto-scroll',String(follow))}catch{}syncScroll()};
 syncScroll();
 predictionToggle.onclick=()=>{
  showPrediction=!showPrediction;
  renderPrediction();
  if(!showPrediction)scrollToEnd(true);
 };
 for(const k of ['LATE_RUNG','HIGH_RUNG_REQUIREMENT','HIGH_RUNG_DURATION','HIGH_RUNG_TOTAL'])label(head,k,'th');
 const worker=OGForecastRunner('high-rung');let run=null,status='HIGH_RUNG_IDLE',running=false,generation=0;
 let formatLanguage=null,numberFormat=null,timeFormat=null,rowTextCache=new WeakMap();
 function refreshFormats(){
  if(formatLanguage===lang)return;
  formatLanguage=lang;numberFormat=new Intl.NumberFormat(lang);timeFormat=new Intl.NumberFormat(lang,{maximumFractionDigits:2});rowTextCache=new WeakMap();
 }
 const formatTime=v=>{
  refreshFormats();
  if(!Number.isFinite(v))return '—';
  if(v>=31536000*1000)return new Intl.NumberFormat(lang,{notation:'scientific',maximumFractionDigits:2}).format(v/31536000)+t('HIGH_RUNG_YEAR');
  if(v>=31536000)return timeFormat.format(v/31536000)+t('HIGH_RUNG_YEAR');
  const whole=Math.floor(v+1e-8),d=Math.floor(whole/86400),h=Math.floor(whole%86400/3600),m=Math.floor(whole%3600/60),s=v<60?Math.round(v*100)/100:whole%60;
  return [[d,'HIGH_RUNG_DAY'],[h,'HIGH_RUNG_HOUR'],[m,'HIGH_RUNG_MINUTE'],[s,'HIGH_RUNG_SECOND']].filter(([n],i)=>n||i===3).map(([n,k])=>timeFormat.format(n)+t(k)).join(' ');
 };
 const formatRequirement=v=>OGGenesisBonuses.formatRequirement(v);
 const valid=()=>Number.isInteger(Number(target.value))&&Number(target.value)>=1&&Number(target.value)<=1000;
 const signature=()=>JSON.stringify([Number(target.value),power(),Number(relicRange.value),OGSimulationSettings.achievement(),document.getElementById('simStartPreset')?.value]);
 function rowText(r){
  refreshFormats();let v=rowTextCache.get(r);
  if(!v){
   v={requirement:r.rung?formatRequirement(r.requirementLog):'—',duration:formatTime(r.duration),elapsed:formatTime(r.elapsed)};
   rowTextCache.set(r,v);
  }
  return v;
 }
 function renderRow(r){
  const tr=node('tr','',body);tr.dataset.rung=r.rung;
  const v=rowText(r);
  for(const value of [r.rung,v.requirement,v.duration,v.elapsed])node('td','',tr,String(value));
 }
 function renderPrediction(){
  const available=!!forecastData?.rows.length;
  predictionToggle.disabled=!available;
  predictionToggle.setAttribute('aria-expanded',String(available&&showPrediction));
  predictionToggle.textContent=t(available&&showPrediction?'HIGH_RUNG_PRED_COLLAPSE':'HIGH_RUNG_PRED_EXPAND');
  predictionBody.hidden=!(available&&showPrediction);
  if(predictionBody.hidden){if(predictionBody.childElementCount)predictionBody.replaceChildren();paintedForecast=null;return}
  if(paintedForecast===forecastData&&paintedForecastLanguage===lang)return;
  predictionBody.replaceChildren();
  const heading=node('tr','high-rung-prediction-heading',predictionBody),cell=node('td','',heading,t('HIGH_RUNG_PRED_ROWS'));cell.colSpan=4;
  for(const v of forecastData.rows){
   const tr=node('tr','high-rung-prediction-row',predictionBody);tr.dataset.predictionRung=v.rung;
   // Nominal condition; future random universe traits are not predicted.
   const req=v.requirementLog;
   for(const value of [v.rung,formatRequirement(req),formatTime(v.duration),formatTime(v.elapsed)])node('td','',tr,String(value));
  }
  paintedForecast=forecastData;paintedForecastLanguage=lang;
 }
 // Chart uses log(1+t) so sub-second early rungs remain visible after days.
 // Update only on newly completed rungs (or language/target changes).
 let chartKey='';
 function drawChart(){
  const rows=run?.rows??[],key=lang+'/'+(run?.key??'')+'/'+rows.length+'/'+(run?.disk??'');
  if(key===chartKey)return;chartKey=key;chart.replaceChildren();chart.hidden=!rows.length;
  if(!rows.length){forecastData=null;return}
  label(chart,'HIGH_RUNG_CHART','h3');
  const legend=node('div','high-rung-chart-legend',chart);
  label(legend,'HIGH_RUNG_TOTAL','span','high-rung-total-key');
  label(legend,'HIGH_RUNG_DURATION','span','high-rung-duration-key');
  const forecast=predict(rows,run?.options.maxRung??0,run?.frame,run?.options.lateProfile),future=forecast?.rows??[],lastActual=rows.at(-1),lastFuture=future.at(-1);
  forecastData=forecast;
  if(forecast)label(legend,'HIGH_RUNG_PREDICTION','span','high-rung-prediction-key');
  refreshFormats();
  const ns='http://www.w3.org/2000/svg',W=720,H=265,l=90,r=22,top=16,bottom=43;
  const make=(tag,attrs={},txt=null,host=null)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==null)e.textContent=txt;if(host)host.append(e);return e};
  const svg=make('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':t('HIGH_RUNG_CHART')},null,chart);
  const maximum=Math.max(1,lastActual.elapsed,lastFuture?.elapsed??0),logScale=maximum>=100;
  const transform=v=>logScale?Math.log10(1+v):v;
  const peak=transform(maximum),step=logScale?Math.max(.5,Math.ceil(peak/5*2)/2):Math.max(.25,Math.ceil(peak/4*4)/4),upper=Math.ceil(peak/step)*step;
  const hi=Math.max(1,lastActual.rung,lastFuture?.rung??0),xx=n=>l+n/hi*(W-l-r),yy=v=>H-bottom-transform(v)/upper*(H-bottom-top);
  const axisTime=v=>{const n=v>=31536000?v/31536000:v>=86400?v/86400:v>=3600?v/3600:v>=60?v/60:v,k=v>=31536000?'HIGH_RUNG_YEAR':v>=86400?'HIGH_RUNG_DAY':v>=3600?'HIGH_RUNG_HOUR':v>=60?'HIGH_RUNG_MINUTE':'HIGH_RUNG_SECOND';return (n>=1e6?new Intl.NumberFormat(lang,{notation:'scientific',maximumFractionDigits:1}).format(n):numberFormat.format(Number(n.toPrecision(2))))+t(k)};
  for(let j=0;j<=Math.round(upper/step);j++){
   const v=j*step,raw=logScale?10**v-1:v,y=H-bottom-v/upper*(H-bottom-top);
   make('line',{x1:l,x2:W-r,y1:y,y2:y,class:'late-opt-chart-grid'},null,svg);
   make('text',{x:l-9,y:y+4,'text-anchor':'end',class:'late-opt-chart-label'},axisTime(raw),svg);
  }
  const xstep=Math.max(1,Math.ceil(hi/8));
  for(const n of [...new Set([...Array.from({length:Math.floor(hi/xstep)+1},(_,i)=>i*xstep),hi])]){
   make('text',{x:xx(n),y:H-bottom+19,'text-anchor':'middle',class:'late-opt-chart-label'},n,svg);
  }
  make('text',{x:(l+W-r)/2,y:H-5,'text-anchor':'middle',class:'late-opt-chart-label'},t('LATE_RUNG'),svg);
  for(const [key,cls] of [['elapsed','late-opt-chart-line high-rung-total-line'],['duration','late-opt-chart-line high-rung-duration-line']]){
   make('path',{d:rows.map((v,i)=>(i?'L':'M')+xx(v.rung)+','+yy(v[key])).join(' '),class:cls},null,svg);
  }
  if(forecast){
   const path=[lastActual,...future];
   for(const [key,cls] of [['elapsed','late-opt-chart-line high-rung-total-line'],['duration','late-opt-chart-line high-rung-duration-line']]){
    const p=make('path',{d:path.map((v,i)=>(i?'L':'M')+xx(v.rung)+','+yy(v[key])).join(' '),class:cls+' high-rung-forecast-line','data-forecast':key},null,svg);
    make('title',{},t('HIGH_RUNG_PREDICTION')+' · '+t(key==='elapsed'?'HIGH_RUNG_TOTAL':'HIGH_RUNG_DURATION')+' · '+lastFuture.rung+' · '+formatTime(lastFuture[key]),p);
   }
   make('line',{x1:xx(lastActual.rung),x2:xx(lastActual.rung),y1:top,y2:H-bottom,class:'high-rung-forecast-boundary'},null,svg);
   const g=make('g',{'data-forecast-rung':lastFuture.rung},null,svg);
   make('circle',{cx:xx(lastFuture.rung),cy:yy(lastFuture.elapsed),r:3,class:'late-opt-chart-point'},null,g);
   make('circle',{cx:xx(lastFuture.rung),cy:yy(lastFuture.duration),r:3,class:'high-rung-duration-point'},null,g);
   make('title',{},t('HIGH_RUNG_PREDICTION')+' · '+lastFuture.rung+' · '+t('HIGH_RUNG_DURATION')+' '+formatTime(lastFuture.duration)+' · '+t('HIGH_RUNG_TOTAL')+' '+formatTime(lastFuture.elapsed),g);
  }
  for(const v of rows){
   const g=make('g',{'data-rung':v.rung},null,svg);
   make('circle',{cx:xx(v.rung),cy:yy(v.elapsed),r:rows.length>150?1.8:3,class:'late-opt-chart-point'},null,g);
   make('circle',{cx:xx(v.rung),cy:yy(v.duration),r:rows.length>150?1.5:2.5,class:'high-rung-duration-point'},null,g);
   make('title',{},t('LATE_RUNG')+' '+v.rung+' · '+t('HIGH_RUNG_DURATION')+' '+rowText(v).duration+' · '+t('HIGH_RUNG_TOTAL')+' '+rowText(v).elapsed,g);
  }

 }
 // UI refresh is independent of the next worker submission. Keep DOM
 // nodes stable; only format progress at most four times per second.
 let paintTimer=null,paintAt=-Infinity,statValues=null,paintedRows=0;
 const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function render(all=false){
  if(paintTimer!==null){clearTimeout(paintTimer);paintTimer=null}
  paintAt=performance.now();
  setText(info,t(status)+(run?' · '+t('HIGH_RUNG_PROGRESS')+' '+run.rung+' / '+run.options.maxRung:''));
  if(run){
   const fields=[['HIGH_RUNG_TOTAL',formatTime(run.elapsed)],['HIGH_RUNG_CURRENT',formatTime(run.roundAge)],['HIGH_RUNG_POWER',numberFormat.format(Number(run.power.toFixed(2)))],['HIGH_RUNG_INITIAL_DISK',String(run.initialDisk)],['HIGH_RUNG_DISK',String(run.disk)]];
   if(!statValues){statValues=[...strip(stat,fields).querySelectorAll('strong')]}
   else fields.forEach(([,v],i)=>setText(statValues[i],v))
  }else if(statValues){stat.replaceChildren();statValues=null}
  if(all||paintedRows>(run?.rows.length??0)){body.replaceChildren();paintedRows=0}
  if(run)while(paintedRows<run.rows.length)renderRow(run.rows[paintedRows++]);
  drawChart();renderPrediction();scrollToEnd(all);onChange();
 }
 function queueRender(){
  if(paintTimer!==null)return;
  paintTimer=setTimeout(()=>{paintTimer=null;render()},Math.max(0,250-(performance.now()-paintAt)));
 }
 function halt(next){generation++;worker.cancel();running=false;status=next;render()}
 function schedule(id){
  if(!running||id!==generation)return;
  const started=performance.now(),options={...run.options,resume:run.frame,elapsed:run.elapsed,sliceSeconds:run.slice};
  const ok=worker.submit(options,v=>{
   if(!running||id!==generation)return;
   Object.assign(run,{frame:v.frame,rung:v.rung,elapsed:v.elapsed,roundAge:v.roundAge,power:v.power,disk:v.disk,initialDisk:v.initialDisk});
   for(const row of v.rows)run.rows.push(row);
   // Larger simulation-time slices in fast sections reduce worker round
   // trips; the wall-time target still limits ordinary response latency.
   run.slice=Math.min(300,Math.max(.25,run.slice*250/Math.max(50,performance.now()-started)));
   if(v.complete||v.limit){halt(v.complete?'HIGH_RUNG_DONE':'HIGH_RUNG_LIMIT');return}
   schedule(id);if(running&&id===generation)queueRender();
  },()=>halt('HIGH_RUNG_LIMIT'));
  if(!ok)halt('HIGH_RUNG_LIMIT');
 }
 function begin(){
  if(!valid())return;
  const key=signature();
  const fresh=!run||run.key!==key||status!=='HIGH_RUNG_STOPPED';
  if(fresh){
   showPrediction=false;
   const p=power(),profile=OGGenesisRuntime.profile(Number(relicRange.value)),initial=OGGenesisRuntime.inheritedPower(profile,p);
   chartKey='';run={key,options:{startPreset:document.getElementById('simStartPreset')?.value,lateProfile:profile,power:p,maxRung:Number(target.value),achievementEffects:OGSimulationSettings.achievement()},frame:null,rows:[{rung:0,duration:0,elapsed:0}],elapsed:0,rung:0,roundAge:0,power:initial.startingPower,disk:initial.initialDisk,initialDisk:initial.initialDisk,slice:2};
  }
  running=true;status='HIGH_RUNG_RUNNING';const id=++generation;render(fresh);schedule(id);
 }
 function reset(){run=null;showPrediction=false;lastScrollRows=-1;chartKey='';halt('HIGH_RUNG_IDLE')}
 const pause=()=>{if(running)halt('HIGH_RUNG_STOPPED')};
 // When the tab or its outer view becomes visible, follow the latest row.
 const resize=new ResizeObserver(()=>scrollToEnd(true));resize.observe(wrap);
 target.addEventListener('input',reset);
 document.addEventListener('og:distortion-draft',()=>{if(run&&run.key!==signature())reset();else render()});
 document.getElementById('simStartPreset')?.addEventListener('change',reset);
 relicRange.addEventListener('input',()=>{if(run&&run.key!==signature())reset();else render()});
 document.addEventListener('og:language',()=>render(true));render();
 return Object.freeze({begin,pause,reset,state:()=>({running,resumable:!!run&&status==='HIGH_RUNG_STOPPED'&&run.key===signature(),hasResult:!!run,valid:valid()})});
}
globalThis.OGHighRungCalculator=Object.freeze({mount,predict,massParameters,massPoint});
})();
