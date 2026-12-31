/* Independent VI analytic calculator. */
(function(){
'use strict';
const host=document.getElementById('distortionAnalytic');if(!host)return;
const A=OGDistortionAnalytic,zero=()=>Array(8).fill(0);
const M=OGMultiverseSelection;
const minPower=32.6;
let L=zero(),P=100;
try{L=M.normalize(JSON.parse(safeStorage.getItem('og-next-distortions')||'null'))}catch{}
const savedPower=Number(safeStorage.getItem('og-distortion-power'));
if(Number.isFinite(savedPower)&&savedPower>0)P=Math.max(minPower,savedPower);
const draft=Object.freeze({
 minPower,snapshot:()=>({levels:L.slice(),power:P}),
 update({levels=L,power=P}={}){
  if(!Number.isFinite(power))return false;
  power=Math.max(minPower,power);
  if(!A.calculate(levels,power))return false;
  if(power===P&&levels.every((v,i)=>v===L[i]))return true;
  L=levels.slice();P=power;
  safeStorage.setItem('og-next-distortions',JSON.stringify(L));
  safeStorage.setItem('og-distortion-power',String(P));
  document.dispatchEvent(new CustomEvent('og:distortion-draft',{detail:draft.snapshot()}));
  return true;
 }
});
globalThis.OGDistortionDraft=draft;
let cycleResult=null,cycleStatus='DA_CYCLE_NOT_RUN';
const cycleRung=host.querySelector('#daCycleRung');
const cycleKey=()=>JSON.stringify([P,L,Number(cycleRung.value),OGSimulationSettings.achievement()]);
function invalidateCycle(){cycleResult=null;cycleStatus='DA_CYCLE_NOT_RUN';renderCycle();}

const ratio=x=>'×'+Number(x).toFixed(4);
const pairs=OGLateEraData.comboPairs,quads=[[0,2,6,7],[1,3,4,5]];
// Calculator-specific ratios are displayed once; game effects link to the
// canonical formula definitions using the same semantic-math renderer.
const qtex=n=>Number(Number(n).toPrecision(9)).toString();
const mult=(...v)=>v.join('\\times ');
const frac=(a,b)=>'\\frac{'+a+'}{'+b+'}';
const textTex=OGFormulaSchema.tex;
const labelTex=k=>textTex(t(k));
const scoped=(k,scope)=>t(k)+' · '+t(scope);
const valueTex=(name,v)=>textTex(name)+'\\,('+qtex(v)+')';
const game=(ref,key,name,v)=>ref(v===undefined?textTex(name):valueTex(name,v),{key});
const prop=(ref,id,k,v)=>game(ref,'combined|'+id,t(k),v);
const dist=(ref,d,i,v)=>game(ref,'VI|distortion:'+i,debuffName(i)+' Lv'+d[i],v);
const local=(k,v)=>valueTex(t(k),v);
const normal=(ref,id,k,v)=>game(ref,'combined|'+id,scoped(k,'DA_NORMAL_SCOPE'),v);
const distorted=(ref,id,k,v)=>game(ref,'combined|'+id,scoped(k,'DA_DISTORTED_SCOPE'),v);
const equation=build=>OGFormulaSchema.semantic(build);
function renderLines(root,lines){
 root.replaceChildren();
 for(const line of lines){
  const row=document.createElement('div');row.className='da-named-equation';
  row.innerHTML=renderSemanticTex(line.linkedTex);
  for(const span of row.querySelectorAll('.katex-html [class*="og-semantic-ref-"]')){
   const id=[...span.classList].find(c=>/^og-semantic-ref-\d+$/.test(c));
   const target=id&&line.targets[Number(id.slice('og-semantic-ref-'.length))];
   if(!target)continue;
   span.dataset.daRef=target.key;span.classList.add('og-formula-link');span.setAttribute('role','button');span.tabIndex=0;span.setAttribute('aria-label',span.textContent);
  }
  root.append(row);
 }
}
function section(root,key,lines,note=null){
 const box=document.createElement('section');box.className='da-equation-section';
 const h=document.createElement('h4');h.textContent=t(key);box.append(h);
 const body=document.createElement('div');renderLines(body,lines);box.append(body);
 if(note){const p=document.createElement('p');p.className='mini';p.textContent=t(note);box.append(p)}
 root.append(box);
}
function renderInspection(root,a,d){
 root.replaceChildren();
 const c=A.conditions(d,P),name=labelTex,req=ref=>prop(ref,'requirement','DA_RUNG_GROWTH',a.k),
  q=ref=>normal(ref,'mass:retention','LATE_FORMULA_MASS_INHERIT',a.q),
  qd=ref=>distorted(ref,'mass:retention','LATE_FORMULA_MASS_INHERIT',c.initialMassRetention),
  h=()=>local('DA_TARGET_MASS_RATIO',a.h),v=()=>local('DA_GROWTH_RATIO',a.v),
  K0=()=>valueTex(scoped('DA_SLOPE','DA_NORMAL_SCOPE'),a.K0),KD=()=>valueTex(scoped('DA_SLOPE','DA_DISTORTED_SCOPE'),a.K);
 section(root,'DA_TIME_MULTIPLIER',[
  equation(ref=>name('DA_FIRST_SHORT')+'='+frac(req(ref)+'\\times '+h()+'-'+qd(ref),'('+req(ref)+'-'+q(ref)+')\\times '+v())+'\\approx '+qtex(a.first)),
  equation(ref=>name('DA_SAME_SHORT')+'='+frac(h()+'\\times ('+req(ref)+'-'+qd(ref)+')','('+req(ref)+'-'+q(ref)+')\\times '+v())+'\\approx '+qtex(a.same))
 ],'DA_TIME_NOTE');
 section(root,'DA_TARGET_MASS',[
  equation(ref=>name('DA_TARGET_MASS_RATIO')+'='+mult(dist(ref,d,7,a.d),frac(K0(),KD()))+'='+qtex(a.h)),
  equation(ref=>name('DA_SLOPE')+'='+mult(local('DA_DERIVED_B',a.B),local('DA_DERIVED_H',a.H))+'='+qtex(a.K)),
  equation(ref=>name('DA_DERIVED_B')+'='+mult(local('DA_DERIVED_Z',a.z),'('+prop(ref,'term:mass','massEffectLabel',a.massExponent)+'\\times '+dist(ref,d,4,a.w)+'+'+game(ref,'IV|research:2:10',t('DA_MASS_RESEARCH'),a.massResearch)+')')+'='+qtex(a.B))
 ],'DA_K_NOTE');
 section(root,'LATE_FORMULA_MASS_INHERIT',[
  equation(ref=>qd(ref)+'='+mult(q(ref),dist(ref,d,3,a.s)))
 ],'DA_RETENTION_NOTE');
 section(root,'DA_MASS_DERIVATIVE',[
  equation(ref=>frac('d\\log_{10}('+prop(ref,'mass','BH_UI_MASS')+')','dt')+'='+mult(frac(qtex(OGBlackHole.MASS_GROWTH_NATURAL),'\\ln 10'),prop(ref,'clock:flow','SN_TIME_FLOW'),prop(ref,'mass:growth-factor','BH_F_MBONUS'))),
  equation(ref=>name('DA_GROWTH_RATIO')+'='+mult(dist(ref,d,2,c.capFlowRatio),dist(ref,d,6,a.massGrowthMultiplier),frac(distorted(ref,'term:power','BH_F_POWER',c.power),normal(ref,'term:power','BH_F_POWER',P)))+'='+qtex(a.v)),
  equation(ref=>distorted(ref,'term:power','BH_F_POWER',c.power)+'=\\max(1,'+normal(ref,'term:power','BH_F_POWER',P)+'+'+dist(ref,d,5,-a.powerReduction)+')')
 ],'DA_GROWTH_NOTE');
 const active=d.flatMap((lv,i)=>lv?[i]:[]);
 if(active.length)section(root,'LATE_DISTORTION',active.map(i=>equation(ref=>{
  const values=[a.p,a.u,c.capFlowRatio,a.s,a.w,-a.powerReduction,a.massGrowthMultiplier,a.d];
  return dist(ref,d,i,values[i])+'='+M.effectTex(i,String(d[i]));
 })));
 const proof=document.createElement('details');proof.className='da-formula-details';
 const summary=document.createElement('summary');summary.textContent=t('DA_DERIVATION');proof.append(summary);
 const body=document.createElement('div');renderLines(body,derivation(a,d));proof.append(body);
 const note=document.createElement('p');note.className='mini';note.textContent=t('DA_FEEDBACK_NOTE');proof.append(note);root.append(proof);
}
function derivation(a,d){
 return [
  equation(ref=>'a_i='+frac('\\log_{10}('+prop(ref,'tier:base','OR_FORMULA_TERMS_8',a.tierBase)+')','10\\times '+game(ref,'orbit-growth',t('SN_ORBIT_COST_GROWTH'),a.priceExponent)+'\\times\\log_{10}(r_i)')),
  equation(ref=>'r_i='+game(ref,'orbit-growth',t('SN_ORBIT_COST_GROWTH'))+'\\quad ('+A.r.map(qtex).join(',\\;')+')'),
  equation(ref=>'z='+mult(game(ref,'III|anomaly:4',t('DA_HEAT_EXPONENT'),a.heatExponent),dist(ref,d,1,a.u))+'='+qtex(a.z)),
  equation(ref=>'B(x)='+frac('za_1x+\\sum_{i=2}^{8}a_ix^i',dist(ref,d,0,a.p))),
  equation(ref=>'H_{39}=[x^{38}]'+frac('1','(1-x)(1-B(x))')+'='+qtex(a.H)),
  equation(ref=>'K_{40}=\\beta H_{39}='+mult(qtex(a.B),qtex(a.H))+'='+qtex(a.K))
 ];
}
function chosenRow(members,name=null){
 const title=name||debuffName(members[0]);
 return '<tr class="da-matrix-plan-row"><th scope="row"><div class="da-matrix-name">'+(name?'<strong>'+title+'</strong><div class="da-plan-members">'+members.map(i=>dbBadge(i)).join('')+'</div>':dbBadge(members[0]))+'</div></th>'+[1,2,3,4].map(lv=>{
  const d=zero();members.forEach(i=>d[i]=lv);const a=A.calculate(d,P);
  return '<td><button type="button" class="da-plan" data-da-plan="'+d.join(',')+'" aria-pressed="false" aria-label="'+title+' Lv '+lv+' · '+t('DA_FIRST_SHORT')+' '+ratio(a.first)+' · '+t('DA_SAME_SHORT')+' '+ratio(a.same)+'"><strong>'+ratio(a.first)+'</strong><span>'+ratio(a.same)+'</span></button></td>';
 }).join('')+'</tr>';
}
let mode='single',inspection=null;
const inspectionPanel=host.querySelector('[data-da-inspector]'),inspectionHome=inspectionPanel.parentNode;
function detachInspector(){
 if(inspectionPanel.closest('.da-inspect-row')){
  const row=inspectionPanel.closest('.da-inspect-row');
  inspectionHome.insertBefore(inspectionPanel,host.querySelector('.da-cycle-check'));
  row.remove();
 }
}
function inspectName(d){
 const active=d.flatMap((lv,i)=>lv>0?[i]:[]);
 const i=[...pairs,...quads].findIndex(m=>m.length===active.length&&m.every(j=>active.includes(j)));
 return i>=0?debuffName(8+i):active.length===1?debuffName(active[0]):t(active.length?'DA_TAB_CUSTOM':'LATE_DIST_NO_DISTORTION');
}
function showInspection(){
 const d=mode==='custom'?L:inspection;
 const panel=inspectionPanel;
 detachInspector();panel.hidden=!d;
 host.querySelectorAll('[data-da-plan]').forEach(b=>b.setAttribute('aria-pressed',String(!!d&&mode!=='custom'&&b.dataset.daPlan===d.join(',')&&b.closest('[data-da-pane]').dataset.daPane===mode)));
 if(!d)return;
 if(mode!=='custom'){
  const button=host.querySelector('[data-da-pane="'+mode+'"] [data-da-plan="'+d.join(',')+'"]');
  if(button){
   const row=document.createElement('tr'),cell=document.createElement('td');
   row.className='da-inspect-row';cell.colSpan=5;row.append(cell);
   button.closest('tr').after(row);cell.append(panel);
  }
 }
 const a=A.calculate(d,P);
 host.querySelector('[data-da-inspect-title]').textContent=inspectName(d);
 host.querySelector('[data-da-inspect-members]').innerHTML=d.map((lv,i)=>lv?dbBadge(i,lv):'').join('');
 host.querySelector('[data-da-inspect-results]').innerHTML=mode==='custom'?'':[['DA_FIRST_SHORT',a.first],['DA_SAME_SHORT',a.same]].map(([k,v])=>'<div><small>'+t(k)+'</small><strong>'+ratio(v)+'</strong></div>').join('');
 host.querySelector('[data-da-inspect-close]').hidden=mode==='custom';
 renderInspection(host.querySelector('[data-da-inspect-equations]'),a,d);
}
function chooseMode(next){
 mode=next;inspection=null;
 host.querySelectorAll('[data-da-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.daTab===mode)));
 host.querySelectorAll('[data-da-pane]').forEach(p=>p.hidden=p.dataset.daPane!==mode);
 showInspection();OGPageRoute.changed('multiverse','distortion');
}
OGPageRoute.register('multiverse','distortion',{read:()=>[mode],apply:parts=>{if(parts.length!==1||!['single','pair','quad','custom'].includes(parts[0]))return false;chooseMode(parts[0]);return true},anchor:()=>document.getElementById('distortionAnalyticTitle').closest('.og-analysis-heading')});
function renderCycle(){
 const output=host.querySelector('[data-da-cycle-output]'),status=host.querySelector('[data-da-cycle-status]');
 const valid=cycleResult&&cycleResult.key===cycleKey();
 output.hidden=!valid;
 status.textContent=t(valid?'DA_CYCLE_COMPLETE':cycleStatus);
 if(!valid)return;
 const a=cycleResult.value;
 const rows=[['DA_CYCLE_NORMAL',a.normal,1],['DA_FIRST',a.first,a.firstRatio],['DA_SAME',a.same,a.sameRatio]];
 const fixed=x=>Number(x).toFixed(2);
 host.querySelector('[data-da-cycle-rows]').innerHTML=rows.map(([key,row,r],i)=>{
  const st=a.stats[i];
  return '<tr><td>'+t(key)+'</td><td>'+fixed(row.time)+'</td><td>'+ratio(r)+'</td><td>'+fixed(row.actualStart)+'</td><td>'+fixed(row.end)+'</td><td>'+st.total+'</td><td>'+st.reward+'</td><td>'+st.time+'</td><td>'+(st.lastAge===null?'—':fixed(st.lastAge))+'</td><td>'+row.novas+'</td></tr>';
 }).join('');
 host.querySelector('[data-da-cycle-history-note]').textContent=t(a.sameHistory?'DA_CYCLE_HISTORY_NOTE':'DA_CYCLE_FIRST_RUNG');
}
let tableKey='';
function render(){
 const a=A.calculate(L,P),used=L.filter(x=>x>0).length;if(!a)return;

 host.querySelector('[data-da-slots]').textContent=used+' / 4';
 host.querySelector('[data-da-pickers]').innerHTML=L.map((l,i)=>'<label class="da-picker" style="--db-accent:'+dbColors[i]+'"><span>'+debuffName(i)+'</span><select data-da-level="'+i+'" aria-label="'+t('A11Y_DEBUFF_LEVEL',{NAME:debuffName(i)})+'">'+[0,1,2,3,4].map(v=>'<option value="'+v+'" '+(l===v?'selected':'')+' '+(!l&&used>=4&&v>0?'disabled':'')+'>'+v+'</option>').join('')+'</select></label>').join('');
 host.querySelector('[data-da-result]').innerHTML=[['DA_FIRST',a.first],['DA_SAME',a.same]].map(([k,v])=>'<div><small>'+t(k)+'</small><strong>'+ratio(v)+'</strong></div>').join('');
 const key=JSON.stringify([P,lang]);
 if(key!==tableKey){
  detachInspector();tableKey=key;
  host.querySelector('[data-da-singles]').innerHTML=Array.from({length:8},(_,i)=>chosenRow([i])).join('');
  host.querySelector('[data-da-combos]').innerHTML=pairs.map((m,i)=>chosenRow(m,debuffName(8+i))).join('');
  host.querySelector('[data-da-quads]').innerHTML=quads.map((m,i)=>chosenRow(m,debuffName(16+i))).join('');
 }
 showInspection();renderCycle();
}
const inp=host.querySelector('#daPower');inp.min=minPower;inp.value=P;
inp.addEventListener('input',()=>{const v=Number(inp.value);if(inp.value.trim()&&Number.isFinite(v)&&v>=minPower)draft.update({power:v})});
inp.addEventListener('change',()=>{const v=Number(inp.value);if(inp.value.trim()&&Number.isFinite(v))draft.update({power:v});inp.value=P});
host.addEventListener('change',e=>{if(e.target.matches('[data-da-level]')){const next=L.slice();next[+e.target.dataset.daLevel]=+e.target.value;draft.update({levels:next})}});
function openFormulaRef(ref){return OGFormulaNavigation.jump(ref.dataset.daRef,{host:'pocket'})}
host.addEventListener('keydown',e=>{const ref=e.target.closest('[data-da-ref]');if(ref&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openFormulaRef(ref)}});
host.addEventListener('click',e=>{
 const ref=e.target.closest('[data-da-ref]');if(ref){openFormulaRef(ref);return}
 const tab=e.target.closest('[data-da-tab]');if(tab){chooseMode(tab.dataset.daTab);return}
 const plan=e.target.closest('[data-da-plan]');if(plan){
  const next=plan.dataset.daPlan.split(',').map(Number);
  inspection=inspection&&inspection.join(',')===next.join(',')?null:next;
  showInspection();return;
 }
 if(e.target.closest('[data-da-inspect-close]')){inspection=null;showInspection()}
});
host.querySelector('[data-da-clear]').addEventListener('click',()=>draft.update({levels:zero()}));
cycleRung.addEventListener('input',invalidateCycle);
host.querySelector('[data-da-cycle-run]').addEventListener('click',()=>{
 const n=Number(cycleRung.value);
 if(!Number.isInteger(n)||n<50||n>100){cycleStatus='DA_CYCLE_INVALID';renderCycle();return}
 try{const value=OGGenesisCycleSeries.compare({P,n,distortion:L.slice(),achievementEffects:OGSimulationSettings.achievement()});cycleResult={key:cycleKey(),value};cycleStatus='DA_CYCLE_COMPLETE'}
 catch(error){cycleResult=null;cycleStatus='DA_CYCLE_LIMIT';console.warn('Genesis research comparison:',error)}
 renderCycle();
});
document.addEventListener('og:distortion-draft',()=>{if(!inp.value.trim()||Number(inp.value)!==P)inp.value=P;invalidateCycle();render()});
document.addEventListener('og:language',render);render();
})();
