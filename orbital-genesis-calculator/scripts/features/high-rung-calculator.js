/* Independent incremental high-rung calculation; no live simulation mutation. */
(function(){
'use strict';
function mount(parent,{node,label,note,strip,target,relicRange,power,onChange=()=>{}}){
 note(parent,'HIGH_RUNG_NOTE');
 const info=node('p','late-note high-rung-progress',parent);info.setAttribute('aria-live','polite');
 const stat=node('div','high-rung-stats',parent),chart=node('div','late-optimal-chart high-rung-chart',parent),wrap=node('div','late-history-scroll high-rung-scroll',parent),table=node('table','late-history-table high-rung-table',wrap),head=node('tr','',node('thead','',table)),body=node('tbody','',table);
 const tableTools=node('div','high-rung-table-tools',parent);
 parent.insertBefore(tableTools,wrap);
 const autoScroll=node('button','late-action high-rung-auto-scroll',tableTools);
 autoScroll.type='button';autoScroll.id='highRungAutoScroll';
 label(autoScroll,'HIGH_RUNG_AUTO_SCROLL');
 const previewInfo=node('p','late-note',parent);parent.insertBefore(previewInfo,wrap);previewInfo.hidden=true;
 let previewEnabled=false;
 function setPreview(enabled){previewEnabled=enabled;if(run){run.options.cyclePreview=enabled;run.cyclePreview=null}render()}
 let follow=true,lastScrollRows=-1;
 try{follow=localStorage.getItem('og-high-rung-auto-scroll')!=='false'}catch{}
 function scrollToEnd(force=false){if(!follow||!wrap.clientHeight)return;if(force||lastScrollRows!==body.rows.length){wrap.scrollTop=wrap.scrollHeight;lastScrollRows=body.rows.length}}
 function syncScroll(){autoScroll.setAttribute('aria-pressed',String(follow));scrollToEnd(true)}
 autoScroll.onclick=()=>{follow=!follow;try{localStorage.setItem('og-high-rung-auto-scroll',String(follow))}catch{}syncScroll()};
 syncScroll();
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
  const whole=Math.floor(v+1e-8),d=Math.floor(whole/86400),h=Math.floor(whole%86400/3600),m=Math.floor(whole%3600/60),s=v<60?Math.round(v*100)/100:whole%60;
  return [[d,'HIGH_RUNG_DAY'],[h,'HIGH_RUNG_HOUR'],[m,'HIGH_RUNG_MINUTE'],[s,'HIGH_RUNG_SECOND']].filter(([n],i)=>n||i===3).map(([n,k])=>timeFormat.format(n)+t(k)).join(' ');
 };
 const formatRequirement=v=>OGGenesisBonuses.formatRequirement(v);
 const valid=()=>Number.isInteger(Number(target.value))&&Number(target.value)>=1&&Number(target.value)<=1000;
 const signature=()=>JSON.stringify([Number(target.value),power(),Number(relicRange.value),OGSimulationSettings.achievement()]);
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
 // Chart uses log(1+t) so sub-second early rungs remain visible after days.
 // Update only on newly completed rungs (or language/target changes).
 let chartKey='';
 function drawChart(){
  const rows=run?.rows??[],key=lang+'/'+(run?.key??'')+'/'+rows.length;
  if(key===chartKey)return;chartKey=key;chart.replaceChildren();chart.hidden=!rows.length;
  if(!rows.length)return;
  label(chart,'HIGH_RUNG_CHART','h3');
  const legend=node('div','high-rung-chart-legend',chart);
  label(legend,'HIGH_RUNG_TOTAL','span','high-rung-total-key');
  label(legend,'HIGH_RUNG_DURATION','span','high-rung-duration-key');
  const ns='http://www.w3.org/2000/svg',W=720,H=265,l=90,r=22,top=16,bottom=43;
  const make=(tag,attrs={},txt=null,host=null)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==null)e.textContent=txt;if(host)host.append(e);return e};
  const svg=make('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':t('HIGH_RUNG_CHART')},null,chart);
  const maximum=Math.max(1,rows.at(-1).elapsed),logScale=maximum>=100;
  const transform=v=>logScale?Math.log10(1+v):v;
  const peak=transform(maximum),step=logScale?Math.max(.5,Math.ceil(peak/5*2)/2):Math.max(.25,Math.ceil(peak/4*4)/4),upper=Math.ceil(peak/step)*step;
  const hi=Math.max(1,rows.at(-1).rung),xx=n=>l+n/hi*(W-l-r),yy=v=>H-bottom-transform(v)/upper*(H-bottom-top);
  const axisTime=v=>{const n=v>=86400?v/86400:v>=3600?v/3600:v>=60?v/60:v,k=v>=86400?'HIGH_RUNG_DAY':v>=3600?'HIGH_RUNG_HOUR':v>=60?'HIGH_RUNG_MINUTE':'HIGH_RUNG_SECOND';return numberFormat.format(Number(n.toPrecision(2)))+t(k)};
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
  for(const v of rows){
   const g=make('g',{'data-rung':v.rung},null,svg);
   make('circle',{cx:xx(v.rung),cy:yy(v.elapsed),r:rows.length>150?1.8:3,class:'late-opt-chart-point'},null,g);
   make('circle',{cx:xx(v.rung),cy:yy(v.duration),r:rows.length>150?1.5:2.5,class:'high-rung-duration-point'},null,g);
   make('title',{},t('LATE_RUNG')+' '+v.rung+' · '+t('HIGH_RUNG_DURATION')+' '+rowText(v).duration+' · '+t('HIGH_RUNG_TOTAL')+' '+rowText(v).elapsed,g);
  }
  if(logScale)label(chart,'HIGH_RUNG_LOG_SCALE','p','late-note');
 }
 // UI refresh is independent of the next worker submission. Keep DOM
 // nodes stable; only format progress at most four times per second.
 let paintTimer=null,paintAt=-Infinity,statValues=null,paintedRows=0;
 const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
 function render(all=false){
  if(paintTimer!==null){clearTimeout(paintTimer);paintTimer=null}
  paintAt=performance.now();
  setText(info,t(status)+(run?' · '+t('HIGH_RUNG_PROGRESS')+' '+run.rung+' / '+run.options.maxRung+' · '+t('HIGH_RUNG_ACCEL_CYCLES')+' '+(run.acceleratedCount??0):''));
  previewInfo.hidden=!previewEnabled;
  if(previewEnabled){
   const v=run?.cyclePreview,range=x=>x?.map(y=>y??'—').join('–')??'—';
   setText(previewInfo,!v?t('HIGH_RUNG_CYCLE_PREVIEW_WAIT'):!v.ok?t('HIGH_RUNG_CYCLE_PREVIEW_REJECT')+': '+v.why:t('HIGH_RUNG_CYCLE_PREVIEW')+' · '+t('LATE_RUNG')+' '+(v.rung+1)+' · '+t('HIGH_RUNG_TOTAL')+' '+formatTime(v.at)+' · '+t('HIGH_RUNG_CYCLE_SAFE')+' '+v.safe+'/'+v.horizon+' · '+t('HIGH_RUNG_CYCLE_ELEMENT')+' '+range(v.events.element.range)+' · '+t('HIGH_RUNG_DISK')+' '+range(v.events.disk)+' · '+t('HIGH_RUNG_CYCLE_GENESIS')+' '+range(v.events.genesis)+' · '+v.ms.toFixed(1)+' ms');
  }
  if(run){
   const fields=[['HIGH_RUNG_TOTAL',formatTime(run.elapsed)],['HIGH_RUNG_CURRENT',formatTime(run.roundAge)],['HIGH_RUNG_POWER',numberFormat.format(Number(run.power.toFixed(2)))],['HIGH_RUNG_INITIAL_DISK',String(run.initialDisk)],['HIGH_RUNG_DISK',String(run.disk)]];
   if(!statValues){statValues=[...strip(stat,fields).querySelectorAll('strong')]}
   else fields.forEach(([,v],i)=>setText(statValues[i],v))
  }else if(statValues){stat.replaceChildren();statValues=null}
  if(all||paintedRows>(run?.rows.length??0)){body.replaceChildren();paintedRows=0}
  if(run)while(paintedRows<run.rows.length)renderRow(run.rows[paintedRows++]);
  drawChart();scrollToEnd(all);onChange();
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
   Object.assign(run,{frame:v.frame,rung:v.rung,elapsed:v.elapsed,roundAge:v.roundAge,power:v.power,disk:v.disk,initialDisk:v.initialDisk,acceleratedCount:(run.acceleratedCount??0)+(v.acceleratedCount??0)});
   if(previewEnabled&&v.cyclePreview&&(v.cyclePreview.ok||!run.cyclePreview?.ok))run.cyclePreview=v.cyclePreview;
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
   const p=power(),profile=OGGenesisRuntime.profile(Number(relicRange.value)),initial=OGGenesisRuntime.inheritedPower(profile,p);
   chartKey='';run={key,options:{lateProfile:profile,power:p,maxRung:Number(target.value),achievementEffects:OGSimulationSettings.achievement(),cyclePreview:previewEnabled},frame:null,rows:[{rung:0,duration:0,elapsed:0}],elapsed:0,rung:0,roundAge:0,power:initial.startingPower,disk:initial.initialDisk,initialDisk:initial.initialDisk,slice:2};
  }
  running=true;status='HIGH_RUNG_RUNNING';const id=++generation;render(fresh);schedule(id);
 }
 function reset(){run=null;lastScrollRows=-1;chartKey='';halt('HIGH_RUNG_IDLE')}
 const pause=()=>{if(running)halt('HIGH_RUNG_STOPPED')};
 // When the tab or its outer view becomes visible, follow the latest row.
 const resize=new ResizeObserver(()=>scrollToEnd(true));resize.observe(wrap);
 target.addEventListener('input',reset);
 document.addEventListener('og:distortion-draft',()=>{if(run&&run.key!==signature())reset();else render()});
 relicRange.addEventListener('input',()=>{if(run&&run.key!==signature())reset();else render()});
 document.addEventListener('og:language',()=>render(true));render();
 return Object.freeze({begin,pause,reset,setPreview,state:()=>({running,resumable:!!run&&status==='HIGH_RUNG_STOPPED'&&run.key===signature(),hasResult:!!run,valid:valid()})});
}
globalThis.OGHighRungCalculator=Object.freeze({mount});
})();
