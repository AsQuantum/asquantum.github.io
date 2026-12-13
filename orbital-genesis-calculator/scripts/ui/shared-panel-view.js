/* Interactive projection of a live panel; one controller, one simulation state. */
(function(){
'use strict';
function create(source,host,prefix){
 let sourceOf=new WeakMap(),copyOf=new WeakMap();
 let root=null,observer=null,raf=0,drag=null;
 const id=v=>prefix+v;
 const skip=n=>n.nodeType===1&&n.matches('.og-select-trigger');
 function syncAttrs(a,b){
  const wanted=new Map();
  for(const {name,value} of a.attributes){
   let v=value;
   if(name==='id'){wanted.set('data-mirror-id',v);v=id(v)}
   else if(['for','aria-controls','aria-labelledby','aria-describedby','aria-owns','list','form'].includes(name))v=v.split(/\s+/).map(id).join(' ');
   else if(name==='href'||name==='xlink:href'){if(v.startsWith('#'))v='#'+id(v.slice(1))}
   else if(v.includes('url(#'))v=v.replace(/url\(#([^)]+)\)/g,(_,x)=>'url(#'+id(x)+')');
   wanted.set(name,v);
  }
  if(a===source)wanted.set('data-shared-panel-view','');
  for(const {name} of [...b.attributes])if(!wanted.has(name))b.removeAttribute(name);
  for(const [name,v] of wanted)if(b.getAttribute(name)!==v)b.setAttribute(name,v);
 }
 function syncNode(a){
  let b=copyOf.get(a);
  if(!b){b=a.cloneNode(false);copyOf.set(a,b);sourceOf.set(b,a)}
  if(a.nodeType!==1){if(b.nodeValue!==a.nodeValue)b.nodeValue=a.nodeValue;return b}
  syncAttrs(a,b);
  let cursor=b.firstChild;
  const nextContent=n=>{while(n&&skip(n))n=n.nextSibling;return n};
  cursor=nextContent(cursor);
  for(const child of a.childNodes){
   if(skip(child))continue;
   const next=syncNode(child);
   if(next!==cursor)b.insertBefore(next,cursor);
   cursor=nextContent(next.nextSibling);
  }
  while(cursor){const next=nextContent(cursor.nextSibling);cursor.remove();cursor=next}
  if(a.matches('input,select,textarea')){
   if(b.value!==a.value)b.value=a.value;
   if(a.tagName==='INPUT'&&b.checked!==a.checked)b.checked=a.checked;
   if(a.tagName==='INPUT'&&b.indeterminate!==a.indeterminate)b.indeterminate=a.indeterminate;
   if(a.tagName==='SELECT')globalThis.syncStyledSelect?.(b);
  }
  return b;
 }
 function sync(){raf=0;if(root)syncNode(source)}
 function schedule(){if(root&&!raf)raf=requestAnimationFrame(sync)}
 function mount(){
  if(root){sync();return}
  root=syncNode(source);host.append(root);
  root.querySelectorAll('select').forEach(select=>globalThis.OGThemeSelect?.enhance(select));
  observer=new MutationObserver(schedule);observer.observe(source,{subtree:true,childList:true,attributes:true,characterData:true});
  document.addEventListener('og:simulation-frame',schedule);document.addEventListener('og:language',schedule);
 }
 function unmount(){
  if(!root)return;
  observer.disconnect();observer=null;cancelAnimationFrame(raf);raf=0;
  document.removeEventListener('og:simulation-frame',schedule);document.removeEventListener('og:language',schedule);
  root.remove();root=null;drag=null;sourceOf=new WeakMap();copyOf=new WeakMap();
 }
 function relay(e){
  if(!root?.contains(e.target))return;
  const a=sourceOf.get(e.target);if(!a||!source.contains(a))return;
  if(e.type==='input'||e.type==='change'){
   if(!a.matches('input,select,textarea'))return;
   a.value=e.target.value;if(a.tagName==='INPUT')a.checked=e.target.checked;
   a.dispatchEvent(new Event(e.type,{bubbles:true}));schedule();return;
  }
  if(e.type==='toggle'&&a.tagName==='DETAILS'){if(a.open!==e.target.open)a.open=e.target.open;schedule();return}
  if(e.type==='click'){
   const control=e.target.closest('button,[role="button"],a'),target=sourceOf.get(control);
   if(!target||!source.contains(target))return;
   e.preventDefault();e.stopPropagation();target.click();schedule();
  }else if(e.type==='keydown'&&e.target.matches('button,[role="tab"]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   const forwarded=new KeyboardEvent('keydown',{key:e.key,bubbles:true,cancelable:true});
   if(!a.dispatchEvent(forwarded))e.preventDefault();schedule();
  }
 }
 for(const type of ['click','input','change','toggle','keydown'])host.addEventListener(type,relay,true);
 function seek(e,chart){
  const original=sourceOf.get(chart),rect=chart.querySelector('svg')?.getBoundingClientRect();
  if(rect?.width&&original?.ogSeekFraction)original.ogSeekFraction(((e.clientX-rect.left)/rect.width*1000-60)/900);
  schedule();
 }
 host.addEventListener('pointerdown',e=>{
  if(e.button!==0||!root?.contains(e.target))return;
  const chart=e.target.closest('[data-mirror-id="snChart"],[data-mirror-id="starCurve"]');
  if(!chart||!sourceOf.get(chart)?.ogSeekFraction)return;
  e.preventDefault();drag={chart,id:e.pointerId};chart.setPointerCapture(e.pointerId);seek(e,chart);
 });
 host.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)seek(e,drag.chart)});
 for(const type of ['pointerup','pointercancel'])host.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;if(type==='pointerup')seek(e,drag.chart);drag=null});
 return {mount,unmount,sync:schedule};
}
globalThis.OGSharedPanelView=Object.freeze({create});
})();
