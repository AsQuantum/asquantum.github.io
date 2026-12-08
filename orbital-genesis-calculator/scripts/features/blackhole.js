(function(){
'use strict';
const M=globalThis.OGBlackHole,root=document.getElementById('bhRoot');
document.getElementById('bhAutomationOpen')?.addEventListener('click',()=>globalThis.OGSimulationSession?.openAutomation('void'));
const sci=x=>x===-Infinity?'0':x>=4||x<=-3?OGWide.formatLog(x):OGWide.formatSimulationValue(10**x,lang),resource=x=>sci(M.log(x));
let s=M.defaults(),sel=[0,0],selectedElement=null;
function setText(id,v){const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v}
function syncState(){const frame=globalThis.OGSimulationSession?.frame();const state=globalThis.OGSimulationSession?.state()||{};s={...M.defaults(),...(frame?.blackhole||{})};s.challenge=frame?.challenge??null;s.trialPeak=frame?.peak==null?s.energy:OGWide.log(OGWide.max(1,frame.peak));s.canInteract=!!state.started&&globalThis.ogSimulationMode!=='case';if(frame?.energy!=null)s.energy=OGWide.log(OGWide.max(1,frame.energy));if(frame?.cores!=null&&!frame.blackhole)s.cores=M.storeLog(OGWide.log(frame.cores));const time=Math.max(0,Math.round((state.cursor||0)*1000));setText('bhEnergy',frame?.energy==null?'—':OGWide.cmp(frame.energy,0)===0?'0':sci(s.energy));setText('bhDark',resource(s.dm));setText('bhDarkTotal',resource(s.earned));setText('bhSingularities',Number(frame?.totalSingularities??s.singularities??0).toLocaleString(lang));setText('bhTime',String(Math.floor(time/60000)).padStart(2,'0')+':'+String(Math.floor(time/1000)%60).padStart(2,'0')+'.'+String(time%1000).padStart(3,'0'));}
function markSelection(){const key=globalThis.ogBlackholeSelectedItem?.();for(const e of root.querySelectorAll('[data-bh-formula-key]')){const on=e.dataset.bhFormulaKey===key&&(selectedElement?.isConnected&&selectedElement.dataset.bhFormulaKey===key?e===selectedElement:e===root.querySelector('[data-bh-formula-key="'+key+'"]'));e.classList.toggle('bh-inspected',on);if(e.getAttribute('aria-pressed')!==String(on))e.setAttribute('aria-pressed',String(on))}}
function key(e){if(e.nodeType!==1)return '';return e.id||e.dataset.bhNode&&'node:'+e.dataset.bhNode||e.dataset.bhAction&&'action:'+e.dataset.bhAction||e.dataset.bhFormulaKey&&'item:'+e.dataset.bhFormulaKey||''}
function compatible(a,b){return a.nodeType===b.nodeType&&(a.nodeType!==1||(a.tagName===b.tagName&&key(a)===key(b)))}
function patch(a,b){
 if(a.nodeType===3||a.nodeType===8){if(a.data!==b.data)a.data=b.data;return}
 if(a.nodeType!==1)return;
 // Selection/focus decoration is controller-owned.
 for(const attr of [...a.attributes])if(!b.hasAttribute(attr.name)&&!['aria-pressed'].includes(attr.name))a.removeAttribute(attr.name);
 for(const attr of b.attributes){let v=attr.value;if(attr.name==='class')for(const cls of ['bh-inspected','og-formula-flash'])if(a.classList.contains(cls))v+=' '+cls;if(a.getAttribute(attr.name)!==v)a.setAttribute(attr.name,v)}
 patchChildren(a,b);
}
function patchChildren(parent,desired){
 let cur=parent.firstChild;
 for(const target of [...desired.childNodes]){
  if(cur&&compatible(cur,target)){patch(cur,target);cur=cur.nextSibling;continue}
  // Reuse keyed nodes if a conditional control was inserted or removed.
  const k=key(target);let match=k?[...parent.childNodes].find(e=>e!==cur&&compatible(e,target)):null;
  if(match){parent.insertBefore(match,cur);patch(match,target);cur=match.nextSibling}
  else if(cur&&!key(cur)&&!k&&cur.nodeType===target.nodeType){const next=cur.nextSibling;parent.replaceChild(target.cloneNode(true),cur);cur=next}
  else parent.insertBefore(target.cloneNode(true),cur);
 }
 while(cur){const next=cur.nextSibling;cur.remove();cur=next}
}
let lastMarkup='';
function render(){syncState();const markup=OGBlackholePanels.render(s,sel);if(markup===lastMarkup){markSelection();return}lastMarkup=markup;const template=document.createElement('template');template.innerHTML=markup;patchChildren(root,template.content);markSelection()}

function inspect(key,open=false,element=null){selectedElement=element;globalThis.ogSelectBlackholeItem?.(key);markSelection();globalThis.OGFormulaPrefab?.selectCurrent('IV')}
globalThis.ogInspectBlackholeItem=inspect;
globalThis.ogInspectBlackholeResearch=(i,j,open=false)=>{sel[i-1]=j;globalThis.ogSelectBlackholeFormula?.(i,j);render();globalThis.OGFormulaPrefab?.selectCurrent('IV')};
root.addEventListener('click',e=>{
 const r=e.target.closest('[data-bh-node]');if(r){const [i,j]=r.dataset.bhNode.split(':').map(Number);globalThis.ogInspectBlackholeResearch(i,j);return}
 const action=e.target.closest('[data-bh-action]');if(action){if(action.disabled)return;const [kind,a,b]=action.dataset.bhAction.split(':');const commands={singularity:{kind:'singularity'},upgrade:{kind:'bhUpgrade',index:+a},buy:{kind:'bhResearch',tier:+a,index:+b},feed:{kind:'bhFeed'},burst:{kind:'bhBurst'},trial:{kind:'bhTrial',index:+a},finish:{kind:'bhTrialFinish'},exit:{kind:'bhTrialExit'},redefine:{kind:'bhRedefine'}};if(commands[kind]){globalThis.ogNovaControls?.branch(commands[kind]);render()}return}
 if(e.target.closest('button'))return;
 const item=e.target.closest('[data-bh-formula-key]');if(item){inspect(item.dataset.bhFormulaKey,false,item);return}
 const group=e.target.closest('[data-bh-inspect]')||e.target.closest('.bh-panel');if(group){const i=group.dataset.bhInspect==null?['bhProgressPanel','bhMainPanel','bhFeedingPanel','bhResearch2Panel','bhTrialsPanel'].indexOf(group.id):Number(group.dataset.bhInspect);if(i>=0){globalThis.ogSelectBlackholeGroup?.(i);markSelection();globalThis.OGFormulaPrefab?.selectCurrent('IV')}}
});
// Double-click a research node to purchase, using the same validated command
// as its detail button. A single click remains inspection-only.
root.addEventListener('dblclick',e=>{
 const r=e.target.closest('[data-bh-node]');if(!r)return;
 const [tier,index]=r.dataset.bhNode.split(':').map(Number);syncState();
 if(s.canInteract&&s.born&&M.canResearch(s,tier,index)){globalThis.ogNovaControls?.branch({kind:'bhResearch',tier,index});render()}
});
root.addEventListener('keydown',e=>{if(e.target.matches('[data-bh-inspect],[data-bh-formula-key]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}});
document.addEventListener('og:view',e=>{if(e.detail==='blackhole')render()});
let previousFrame=null;document.addEventListener('og:simulation-frame',()=>{if(!document.getElementById('view-blackhole').hidden){const next=globalThis.OGSimulationSession?.frame();if(next!==previousFrame){previousFrame=next;render()}else syncState()}});
document.addEventListener('og:language',()=>{render()});
globalThis.ogBlackHoleState=()=>{syncState();return JSON.parse(JSON.stringify(s))};
render();
})();
