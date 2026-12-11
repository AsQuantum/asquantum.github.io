/* Shared logarithmic timeline renderer. Cached samples belong to immutable replay frames. */
(function(){
const W=OGWide,cache=new WeakMap(),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs,parent)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e};
const log=(f,k)=>{let m=cache.get(f);if(!m)cache.set(f,m={});if(!(k in m))m[k]=W.log(W.add(1,W.max(0,((k==='genesis.origin'?f.genesis?.origin:f[k])??0))));return m[k]};
globalThis.OGTimelineChart=function(root,legend,series){
 const visible=new Set(series.map(x=>x[0]));let last=null,length=0,drawSpan=0,span=0,start=0,cursor=null,config=null,language=null,drawVersion=0,axisStart=null,axisEnd=null,cursorLabel=null,plotLayer=null,plotStart=0,plotSpan=0,front=null,svg=null,tail=null,frontMax=1,frontSeries=[],latestSource=null,dragDomain=null,dragX=null,dragSource=null,invalidAt=null;
 function time(s){const ms=Math.round(Math.max(0,s)*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
 // Smooth cursor movement is cheap and independent of the 150 ms model/HUD
 // publication cadence and the asynchronous curve resampling jobs.
 function moveCursor(at){if(config)config[2]=at;if(cursor){const x=60+Math.max(0,Math.min(1,(at-start)/Math.max(.001,span-start)))*900;cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);if(cursorLabel){cursorLabel.setAttribute('x',Math.max(60,Math.min(960,x)));cursorLabel.setAttribute('text-anchor',x<100?'start':x>920?'end':'middle');const label=time(at);if(cursorLabel.textContent!==label)cursorLabel.textContent=label}}}
 function update(at,from=start,to=span,source=latestSource){latestSource=source;start=from;span=to;moveCursor(at);if(axisStart)axisStart.textContent=time(start);if(axisEnd)axisEnd.textContent=time(span);if(plotLayer){const scale=Math.max(.001,plotSpan-plotStart)/Math.max(.001,span-start),shift=60+(plotStart-start)/Math.max(.001,span-start)*900-60*scale;plotLayer.setAttribute('transform','translate('+shift+' 0) scale('+scale+' 1)')}if(front&&invalidAt!==null){const rect=front.querySelector('clipPath rect');if(rect)rect.setAttribute('width',Math.max(0,Math.min(900,900*(invalidAt-start)/Math.max(.001,span-start))))}paintTail(at)}
 function paintTail(at){
  if(!tail||!latestSource||!front)return;
  if(at<=plotSpan){if(tail.childNodes.length)tail.replaceChildren();return}tail.replaceChildren();
  const data=latestSource;let lo=0,hi=data.length;while(lo<hi){const m=(lo+hi)>>1;if(data[m].time<plotSpan)lo=m+1;else hi=m}const first=Math.max(0,lo-1);lo=first;hi=data.length;while(lo<hi){const m=(lo+hi)>>1;if(data[m].time<=at)lo=m+1;else hi=m}const end=lo;if(end<=first)return;
  const stride=Math.max(1,Math.ceil((end-first)/360));for(const [k,c] of frontSeries){const points=[];for(let j=first;j<end;j+=stride){const f=data[j];points.push((60+(f.time-start)/Math.max(.001,span-start)*900)+','+(225-Math.min(frontMax,log(f,k))/frontMax*190))}const f=data[end-1];const y=225-Math.min(frontMax,log(f,k))/frontMax*190;points.push((60+(f.time-start)/Math.max(.001,span-start)*900)+','+y);points.push((60+(at-start)/Math.max(.001,span-start)*900)+','+y);node('polyline',{points:points.join(' '),fill:'none',stroke:c,'data-series':k,'stroke-width':1.35},tail)}
 }
 function invalidate(at){drawVersion++;invalidAt=at;tail?.replaceChildren();last=null;length=0;update(at)}
 function draw(source,duration,at,onSeek,force=false){config=[source,duration,at,onSeek];latestSource=source;if(!force&&last===source&&length===source.length&&drawSpan===duration&&language===lang&&cursor){update(at);return}last=source;length=source.length;drawSpan=duration;span=duration;start=source[0]?.time||0;const rebuildLegend=language!==lang||legend.children.length!==series.length;language=lang;if(rebuildLegend){legend.replaceChildren();
 for(const [k,c,label] of series){const b=document.createElement('button');b.type='button';b.dataset.series=k;b.textContent=t(label);b.style.setProperty('color',c,'important');b.setAttribute('aria-pressed',String(visible.has(k)));b.onclick=()=>{if(visible.has(k))visible.delete(k);else visible.add(k);draw(...config,true)};legend.append(b)}}else for(let i=0;i<series.length;i++)legend.children[i].setAttribute('aria-pressed',String(visible.has(series[i][0])));
 if(!length){drawVersion++;root.replaceChildren();front=svg=cursor=axisStart=axisEnd=plotLayer=tail=cursorLabel=null;return;}
 root.title=t("UI_DENSE_REGIONS_SHOW_SAMPLED_PER_PIXEL_PEAKS_FULL_REPLAY_");if(!svg){svg=node('svg',{viewBox:'0 0 1000 265',role:'img','aria-label':t('STAR_CURVE')},root);tail=node('g',{'data-live-tail':''},svg);cursor=node('line',{x1:60,y1:24,x2:60,y2:225,stroke:'#f1f6ff','stroke-width':1.2},svg);cursorLabel=node('text',{x:60,y:16,fill:'#f1f6ff','font-size':12,'font-weight':600,'data-current-time':''},svg);axisStart=node('text',{x:60,y:247,fill:'#aec6dc','font-size':11},svg);axisEnd=node('text',{x:960,y:247,'text-anchor':'end',fill:'#aec6dc','font-size':11},svg)}const enabled=series.filter(([k])=>visible.has(k)),x=f=>60+(f.time-start)/Math.max(.001,span-start)*900;
 const job=++drawVersion,jobLength=length,jobStart=start,jobSpan=span,jobX=f=>60+(f.time-jobStart)/Math.max(.001,jobSpan-jobStart)*900;
 const back=document.createElementNS(ns,'g'),grid=node('g',{},back),defs=node('defs',{},back),clipId=root.id+'-plot-clip-'+job,clip=node('clipPath',{id:clipId},defs);node('rect',{x:60,y:24,width:900,height:202},clip);const clipped=node('g',{'clip-path':'url(#'+clipId+')'},back),layer=node('g',{},clipped);const samples=new Map();let maximum=1,seriesIndex=0,i=0,buckets=new Map(),stride=Math.max(1,Math.ceil(jobLength/3600));
 function sampleFrame(){
  if(job!==drawVersion||!svg.isConnected)return;
  const deadline=performance.now()+3;
  while(seriesIndex<enabled.length&&performance.now()<deadline){
   const [k]=enabled[seriesIndex];
   if(i>=jobLength){const indices=[];for(const b of buckets.values())indices.push(...(b.count>4?[b.max]:[...new Set([b.first,b.min,b.max,b.last])]));indices.sort((a,b)=>a-b);samples.set(k,indices.map(i=>source[i]).filter(Boolean));seriesIndex++;i=0;buckets=new Map();continue}
   const f=source[i];if(!f){return}const v=log(f,k);
   if(Number.isFinite(v)){maximum=Math.max(maximum,v);const id=Math.min(899,Math.floor(jobX(f)-60)),b=buckets.get(id);if(!b)buckets.set(id,{first:i,last:i,min:i,max:i,count:1});else{b.count++;b.last=i;if(v<log(source[b.min],k))b.min=i;if(v>log(source[b.max],k))b.max=i}}
   i=Math.min(jobLength,i===jobLength-1?jobLength:Math.min(jobLength-1,i+stride));
  }
  if(seriesIndex<enabled.length){requestAnimationFrame(sampleFrame);return}
  for(let j=0;j<=4;j++){const y=225-j*190/4;node('line',{x1:60,y1:y,x2:960,y2:y,stroke:'#2d4059'},grid);node('text',{x:50,y:y+4,'text-anchor':'end',fill:'#a5bbd2','font-size':11},grid).textContent='10^'+(j*maximum/4).toFixed(1)}
  let lineIndex=0;function paintLine(){if(job!==drawVersion||!svg.isConnected)return;if(lineIndex>=enabled.length){if(front)front.replaceWith(back);else svg.insertBefore(back,tail);front=back;invalidAt=null;frontMax=maximum;frontSeries=enabled;plotLayer=layer;plotStart=jobStart;plotSpan=jobSpan;update(config[2]);return;}const [k,c]=enabled[lineIndex++];node('polyline',{points:samples.get(k).map(f=>jobX(f)+','+(225-log(f,k)/maximum*190)).join(' '),fill:'none',stroke:c,'data-series':k,'stroke-width':1.35},layer);requestAnimationFrame(paintLine)}requestAnimationFrame(paintLine)
 }
 requestAnimationFrame(sampleFrame);
 update(at);
 const drag=e=>{const r=root.querySelector('svg')?.getBoundingClientRect();if(!r?.width||!dragDomain||dragX===e.clientX)return;dragX=e.clientX;const [from,to]=dragDomain;config[3](from+Math.max(0,Math.min(1,((e.clientX-r.left)/r.width*1000-60)/900))*(to-from),dragSource)};
 root.onpointerdown=e=>{if(e.button!==0)return;dragDomain=[start,span];dragSource=latestSource?.slice();dragX=null;root.setPointerCapture(e.pointerId);drag(e)};
 root.onpointermove=e=>{if(root.hasPointerCapture(e.pointerId))drag(e)};
 root.onpointerup=e=>{if(root.hasPointerCapture(e.pointerId)){drag(e);root.releasePointerCapture(e.pointerId)}dragDomain=null;dragX=null;dragSource=null};
 root.onpointercancel=e=>{if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId);dragDomain=null;dragX=null;dragSource=null};
 root.ogSeekFraction=f=>{if(config)config[3](start+Math.max(0,Math.min(1,f))*(span-start),latestSource)};
  root.style.touchAction='pan-y';
 }
 return {draw,update,invalidate,moveCursor};
};
})();
