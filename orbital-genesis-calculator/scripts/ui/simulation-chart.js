/* Shared logarithmic timeline renderer. Cached samples belong to immutable replay frames. */
(function(){
const W=OGWide,cache=new WeakMap(),ns='http://www.w3.org/2000/svg';
const node=(tag,attrs,parent)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e};
const log=(f,k)=>{let m=cache.get(f);if(!m)cache.set(f,m={});if(!(k in m))m[k]=W.log(W.add(1,W.max(0,f[k]??0)));return m[k]};
globalThis.OGTimelineChart=function(root,legend,series){
 const visible=new Set(series.map(x=>x[0]));let last=null,length=0,drawSpan=0,span=0,start=0,cursor=null,config=null,language=null,drawVersion=0,axisStart=null,axisEnd=null,plotLayer=null,plotStart=0,plotSpan=0;
 function time(s){const ms=Math.round(Math.max(0,s)*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
 function update(at,from=start,to=span){start=from;span=to;if(config)config[2]=at;if(cursor){const x=60+Math.max(0,Math.min(1,(at-start)/Math.max(.001,span-start)))*900;cursor.setAttribute('x1',x);cursor.setAttribute('x2',x)}if(axisStart)axisStart.textContent=time(start);if(axisEnd)axisEnd.textContent=time(span);if(plotLayer){const scale=Math.max(.001,plotSpan-plotStart)/Math.max(.001,span-start),shift=60+(plotStart-start)/Math.max(.001,span-start)*900-60*scale;plotLayer.setAttribute('transform','translate('+shift+' 0) scale('+scale+' 1)')}}
 function draw(source,duration,at,onSeek,force=false){config=[source,duration,at,onSeek];if(!force&&last===source&&length===source.length&&drawSpan===duration&&language===lang&&cursor){update(at);return}last=source;length=source.length;drawSpan=duration;span=duration;start=source[0]?.time||0;language=lang;root.replaceChildren();legend.replaceChildren();cursor=null;axisStart=axisEnd=plotLayer=null;
 for(const [k,c,label] of series){const b=document.createElement('button');b.type='button';b.textContent=t(label);b.style.setProperty('color',c,'important');b.setAttribute('aria-pressed',String(visible.has(k)));b.onclick=()=>{if(visible.has(k))visible.delete(k);else visible.add(k);draw(...config,true)};legend.append(b)}
 if(!length)return;
 root.title=({zh:'密集区按像素抽样取峰值；完整数据仍保留于模拟缓存。',en:'Dense regions show sampled per-pixel peaks; full replay data is retained.',ja:'密集部はピクセルごとの最大値を表示。全履歴は保持されます。'})[lang];const svg=node('svg',{viewBox:'0 0 1000 265',role:'img','aria-label':t('STAR_CURVE')},root),enabled=series.filter(([k])=>visible.has(k)),x=f=>60+(f.time-start)/Math.max(.001,span-start)*900;
 const job=++drawVersion,jobLength=length,jobStart=start,jobSpan=span,jobX=f=>60+(f.time-jobStart)/Math.max(.001,jobSpan-jobStart)*900;
 const grid=node('g',{},svg),defs=node('defs',{},svg),clip=node('clipPath',{id:root.id+'-plot-clip'},defs);node('rect',{x:60,y:24,width:900,height:202},clip);const clipped=node('g',{'clip-path':'url(#'+root.id+'-plot-clip)'},svg),layer=node('g',{},clipped);plotLayer=layer;plotStart=jobStart;plotSpan=jobSpan;const samples=new Map();let maximum=1,seriesIndex=0,i=0,buckets=new Map(),stride=Math.max(1,Math.ceil(jobLength/3600));
 function sampleFrame(){
  if(job!==drawVersion||!svg.isConnected)return;
  const deadline=performance.now()+3;
  while(seriesIndex<enabled.length&&performance.now()<deadline){
   const [k]=enabled[seriesIndex];
   if(i>=jobLength){const indices=[];for(const b of buckets.values())indices.push(...(b.count>4?[b.max]:[...new Set([b.first,b.min,b.max,b.last])]));indices.sort((a,b)=>a-b);samples.set(k,indices);seriesIndex++;i=0;buckets=new Map();continue}
   const f=source[i],v=log(f,k);
   if(Number.isFinite(v)){maximum=Math.max(maximum,v);const id=Math.min(899,Math.floor(jobX(f)-60)),b=buckets.get(id);if(!b)buckets.set(id,{first:i,last:i,min:i,max:i,count:1});else{b.count++;b.last=i;if(v<log(source[b.min],k))b.min=i;if(v>log(source[b.max],k))b.max=i}}
   i=Math.min(jobLength,i===jobLength-1?jobLength:Math.min(jobLength-1,i+stride));
  }
  if(seriesIndex<enabled.length){requestAnimationFrame(sampleFrame);return}
  for(let j=0;j<=4;j++){const y=225-j*190/4;node('line',{x1:60,y1:y,x2:960,y2:y,stroke:'#2d4059'},grid);node('text',{x:50,y:y+4,'text-anchor':'end',fill:'#a5bbd2','font-size':11},grid).textContent='10^'+(j*maximum/4).toFixed(1)}
  let lineIndex=0;function paintLine(){if(job!==drawVersion||!svg.isConnected)return;if(lineIndex>=enabled.length)return;const [k,c]=enabled[lineIndex++];node('polyline',{points:samples.get(k).map(i=>jobX(source[i])+','+(225-log(source[i],k)/maximum*190)).join(' '),fill:'none',stroke:c,'stroke-width':1.35},layer);requestAnimationFrame(paintLine)}requestAnimationFrame(paintLine)
 }
 requestAnimationFrame(sampleFrame);
 cursor=node('line',{x1:60,y1:24,x2:60,y2:225,stroke:'#f1f6ff','stroke-width':1.2},svg);update(at);

 axisStart=node('text',{x:60,y:247,fill:'#aec6dc','font-size':11},svg);axisEnd=node('text',{x:960,y:247,'text-anchor':'end',fill:'#aec6dc','font-size':11},svg);axisStart.textContent=time(start);axisEnd.textContent=time(span);
 root.onpointerdown=e=>{if(e.button!==0)return;root.setPointerCapture(e.pointerId);drag(e)};const drag=e=>{const r=root.querySelector('svg')?.getBoundingClientRect();if(!r?.width)return;config[3](start+Math.max(0,Math.min(1,((e.clientX-r.left)/r.width*1000-60)/900))*(span-start))};root.onpointermove=e=>{if(root.hasPointerCapture(e.pointerId))drag(e)};root.onpointerup=e=>{if(root.hasPointerCapture(e.pointerId)){drag(e);root.releasePointerCapture(e.pointerId)}};root.onpointercancel=e=>{if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId)};root.style.touchAction='pan-y';
 }
 return {draw,update};
};
})();
