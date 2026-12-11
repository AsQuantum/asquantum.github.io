/* Independent VI analytic calculator. */
(function(){
'use strict';
const host=document.getElementById('distortionAnalytic');if(!host)return;
const A=OGDistortionAnalytic,G=OGGenesisBonuses,inheritanceSum=()=>G.massRetentionSources.map(x=>x.hundredths/100).join("+"),zero=()=>Array(8).fill(0);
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

const fmt=x=>Number(x).toFixed(6),ratio=x=>'×'+Number(x).toFixed(4);
const math=s=>katex.renderToString(s,{throwOnError:false,output:'htmlAndMathml',displayMode:true});
const pairs=OGLateEraData.comboPairs,quads=[[0,2,6,7],[1,3,4,5]];
// Numeric substitution is shown for every plan. Symbols in the derivation
// are explained by localized game-facing labels, not presented as inputs.
const qtex=n=>Number(n.toFixed(6)).toString();
const mult=(...v)=>v.join('\\times ');
const frac=(a,b)=>'\\frac{'+a+'}{'+b+'}';

const textTex=x=>'\\text{'+String(x).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
const labelTex=k=>textTex(t(k));
const distTex=i=>textTex(debuffName(i));
const mul=xs=>xs.filter(x=>x!=='1').join('\\times ')||'1';
const factor=(d,i)=>d[i]?distTex(i):'1';
const normal=k=>labelTex(k)+'_{'+labelTex('DA_NORMAL_SCOPE')+'}';
const distorted=k=>labelTex(k)+'_{'+labelTex('DA_DISTORTED_SCOPE')+'}';
const levelFactor=(d,i)=>distTex(i)+'_{\\mathrm{Lv}'+d[i]+'}';
function gameEquations(a,d){
 const m=labelTex('BH_UI_MASS'),q=labelTex('LATE_FORMULA_MASS_INHERIT'),flow=labelTex('SN_TIME_FLOW'),bonus=labelTex('BH_F_MBONUS'),power=labelTex('BH_F_POWER');
 const E=labelTex('STAR_ENERGY')+'_{'+labelTex('LATE_REQUIREMENT')+'}';
 const K0=a.K0,KD=a.K,p=Math.max(1,P-2*d[5]),inherit=a.q*a.s;
 const factors=[d[2]?'0.85^{'+d[2]+'}':'1',d[6]?'0.85^{'+d[6]+'}':'1',d[5]?frac(String(p),String(P)):'1'];
 const speed=factors.some(x=>x!=='1')?'\\times'+frac('1',mul(factors)):'';
 const mass=(d[7]?qtex(a.d)+'\\times ':'')+frac(qtex(K0),qtex(KD));
 const first=frac(qtex(a.k)+'\\times '+mass+'-'+qtex(inherit),qtex(a.k)+'-'+qtex(a.q))+speed;
 const same=frac(mass+'\\times('+qtex(a.k)+'-'+qtex(inherit)+')',qtex(a.k)+'-'+qtex(a.q))+speed;
 const growth=[frac('d\\log_{10}('+m+')','dt')+'='+frac('0.00021','\\ln 10')+'\\times '+flow+'\\times '+bonus];
 if(d[2]||d[5])growth.push(distorted('SN_TIME_FLOW')+'='+mul([normal('SN_TIME_FLOW'),d[2]?levelFactor(d,2):'1',d[5]?frac(String(p),String(P)):'1']));
 if(d[5])growth.push(distorted('BH_F_POWER')+'=\\max(1,'+P+'-2\\times '+d[5]+')='+p);
 if(d[6])growth.push(distorted('BH_F_MBONUS')+'='+normal('BH_F_MBONUS')+'\\times '+levelFactor(d,6));
 return {K0,KD,inherit,first,same,growth,ret:[
 normal('LATE_FORMULA_MASS_INHERIT')+'='+inheritanceSum()+'='+qtex(a.q),
 distorted('LATE_FORMULA_MASS_INHERIT')+'='+normal('LATE_FORMULA_MASS_INHERIT')+(d[3]?'\\times '+levelFactor(d,3)+'='+qtex(a.q)+'\\times '+qtex(a.s):'')+'='+qtex(inherit),
 '\\log_{10}('+labelTex('MAIN_INITIAL_MASS')+')=\\log_{10}('+labelTex('MAIN_PREVIOUS_FINAL_MASS')+')\\times '+q
 ],endpoint:[
 'K_{40}=\\lim_{n\\to\\infty}'+frac('\\log_{10}('+labelTex('STAR_ENERGY')+')_{\\mathrm{peak}}','\\log_{10}('+m+')'),
 'K_{'+labelTex('DA_NORMAL_SCOPE')+'}='+qtex(K0)+'\\qquad K_{'+labelTex('DA_DISTORTED_SCOPE')+'}='+qtex(KD),
 '\\log_{10}('+m+')_{'+labelTex('LATE_REQUIREMENT')+'}\\approx '+frac('\\log_{10}('+E+')','K')
 ]};
}
function formulaRefs(items){return '<div class="da-formula-refs">'+items.map(([key,k])=>'<button type="button" data-da-ref="'+key+'">'+t(k)+'</button>').join('')+'</div>'}
function eqSection(k,lines,note,links=[]){return '<section class="da-equation-section"><h4>'+t(k)+'</h4>'+lines.map(namedBlock).join('')+'<p class="mini">'+t(note)+'</p>'+formulaRefs(links)+'</section>'}
function ruleTex(d,i){
 const level=distTex(i)+'_{'+textTex(t('CF_CURRENT_LEVEL'))+'}';
 const f=M.effects(d),value=[f.priceGrowthMultiplier,f.energyExponent,f.timeMultiplier,f.initialMassLogMultiplier,f.massEffectExponent,-f.powerReduction,f.massGrowthMultiplier,f.genesisRequirementMultiplier][i];
 return distTex(i)+'='+M.effectTex(i,level)+'='+M.effectTex(i,String(d[i]))+'\\approx '+qtex(value);
}
function derivation(){
 const tier=labelTex('OR_FORMULA_TERMS_8'),growth=labelTex('SN_ORBIT_COST_GROWTH');
 return [
 'a_i='+frac('\\log_{10}(2.4)','10\\times0.95^2\\times\\log_{10}(r_i)'),
 'z=1.05\\times '+distTex(1),
 'B(x)='+frac('z a_1x+\\sum_{i=2}^{8}a_ix^i',distTex(0)),
 'H_{39}=[x^{38}]'+frac('1','(1-x)(1-B(x))'),
 '\\beta=z\\times(1.25\\times '+distTex(4)+'+0.05)',
 'K_{40}='+frac('\\beta H_{39}','1-0.12\\times0.7\\times zH_{39}')
 ].map(x=>'<div class="da-derivation-line">'+math(x)+'</div>').join('');
}
function namedEq(name,tex){return math(labelTex(name)+'='+tex)}
function namedBlock(tex){return '<div class="da-named-equation">'+math(tex)+'</div>'}

function timeTex(a,same){
 const h=qtex(a.h),q=qtex(a.q),k=qtex(a.k),s=qtex(a.s),v=qtex(a.v);
 return frac(same?mult(h,'('+k+'-'+mult(q,s)+')'):mult(k,h)+'-'+mult(q,s),mult('('+k+'-'+q+')',v))+'\\approx '+qtex(same?a.same:a.first);
}
function plainTime(a,same){
 const h=qtex(a.h),q=qtex(a.q),k=qtex(a.k),s=qtex(a.s),v=qtex(a.v);
 return (same?h+' × ('+k+' − '+q+' × '+s+')':'('+k+' × '+h+' − '+q+' × '+s+')')+' / (('+k+' − '+q+') × '+v+')';
}
function details(a,d){
 const n=qtex,rest=n(a.rest),first=n(a.a[0]),z=n(1.05*a.u),f=gameEquations(a,d);
 return [
  ['SN_ORBIT_COST_GROWTH','r_i='+A.r.join(', '),A.r.join(', ')],
  ['OR_FORMULA_TERMS_8','2.4','2.4'],
  ['DA_DERIVED_ORBIT','a_i='+frac('\\log_{10}(2.4)','10\\times0.95^2\\times\\log_{10}(r_i)'),a.a.map(fmt).join(', ')],
  ['DA_DERIVED_Z','1.05\\times '+n(a.u),z],
  ['DA_DERIVED_H','H_{39}=[x^{38}]'+frac('1','(1-x)(1-B(x))'),fmt(a.H)],
  ['DA_DERIVED_B',mult(z,'(1.25\\times'+n(a.w)+'+0.05)'),fmt(a.B)],
  ['DA_DERIVED_K',frac(n(a.B0)+'\\times '+n(a.H0),'1-0.0882\\times '+n(a.H0))+';\\quad'+frac(n(a.B)+'\\times '+n(a.H),'1-'+n(a.rho)),fmt(f.K0)+' / '+fmt(f.KD)],
  ['LATE_FORMULA_MASS_INHERIT','('+inheritanceSum()+')\\times '+n(a.s),n(f.inherit)],
  ['DA_RUNG_GROWTH',n(a.k),n(a.k)],
  ['BH_F_POWER','\\max(1,'+P+'-2\\times'+d[5]+')',String(Math.max(1,P-2*d[5]))],
  ['LATE_REQUIREMENT',M.effectTex(7,String(d[7])),n(a.d)],
  ['DA_FIRST_SHORT',f.first,ratio(a.first)],
  ['DA_SAME_SHORT',f.same,ratio(a.same)]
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
  inspectionHome.insertBefore(inspectionPanel,host.querySelector('.da-proof'));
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
 const a=A.calculate(d,P),f=gameEquations(a,d);
 host.querySelector('[data-da-inspect-title]').textContent=inspectName(d);
 host.querySelector('[data-da-inspect-members]').innerHTML=d.map((lv,i)=>lv?dbBadge(i,lv):'').join('');
 host.querySelector('[data-da-inspect-results]').innerHTML=mode==='custom'?'':[['DA_FIRST_SHORT',a.first],['DA_SAME_SHORT',a.same]].map(([k,v])=>'<div><small>'+t(k)+'</small><strong>'+ratio(v)+'</strong></div>').join('');
 host.querySelector('[data-da-inspect-close]').hidden=mode==='custom';
 const c=A.conditions(d,P);
 host.querySelector('[data-da-inspect-equations]').innerHTML=[
  eqSection('DA_VERIFIED_CONDITIONS',[
   labelTex('BH_F_POWER')+'='+qtex(c.power),
   frac(labelTex('SN_PROGRESS_TIME_FLOW')+'_{D}',labelTex('SN_PROGRESS_TIME_FLOW')+'_{0}')+'='+qtex(c.capFlowRatio),
   frac(labelTex('BH_UI_MASS')+'_{D}\\prime',labelTex('BH_UI_MASS')+'_{0}\\prime')+'='+qtex(c.massGrowthRatio),
   labelTex('LATE_FORMULA_MASS_INHERIT')+'='+qtex(c.initialMassRetention),
   'C_i(t)=a_i\\frac{r_i^{n_i(t)}-r_i^{n_i(0)}}{r_i-1}',
   'E(t)=E(0)+\\sum_{k=0}^{t-1}Q(k)-\\sum_iC_i(t)',
   '\\boldsymbol N(t)=(I+A)^t\\boldsymbol N(0)+\\sum_{j=1}^t(I+A)^{t-j}\\Delta\\boldsymbol n(j)'
  ],'DA_VERIFIED_CONDITIONS_NOTE',[['combined|cap:flow','SN_PROGRESS_TIME_FLOW'],['combined|mass','BH_UI_MASS']]),
  eqSection('LATE_FORMULA_MASS_INHERIT',f.ret,'DA_RETENTION_NOTE',[['combined|mass:retention','LATE_FORMULA_MASS_INHERIT'],['combined|mass:initial','MAIN_INITIAL_MASS']]),
  eqSection('DA_MASS_DERIVATIVE',f.growth,'DA_GROWTH_NOTE',[['combined|mass','BH_UI_MASS'],['combined|clock:flow','SN_TIME_FLOW'],['combined|term:power','BH_F_POWER']]),
  eqSection('DA_TARGET_MASS',f.endpoint,'DA_K_NOTE',[['combined|requirement','LATE_REQUIREMENT'],['combined|tier:base','OR_FORMULA_TERMS_8'],['combined|term:mass','massEffectLabel']]),
  eqSection('DA_TIME_MULTIPLIER',[labelTex('DA_FIRST_SHORT')+'='+f.first+'\\approx '+qtex(a.first),labelTex('DA_SAME_SHORT')+'='+f.same+'\\approx '+qtex(a.same)],'DA_TIME_NOTE')
 ].join('');
 host.querySelector('[data-da-rules]').innerHTML=d.map((l,i)=>l?'<div class="da-rule-link">'+math(ruleTex(d,i))+'</div>':'').join('');
 host.querySelector('[data-da-formulas]').innerHTML=details(a,d).map(([k,tex,v])=>'<tr><td><strong class="da-label">'+t(k)+'</strong><div class="da-math">'+math(tex)+'</div></td><td>'+v+'</td></tr>').join('');

}
function chooseMode(next){
 mode=next;inspection=null;
 host.querySelectorAll('[data-da-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.daTab===mode)));
 host.querySelectorAll('[data-da-pane]').forEach(p=>p.hidden=p.dataset.daPane!==mode);
 showInspection();
}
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
 host.querySelector('[data-da-derivation]').innerHTML=derivation();
 host.querySelector('[data-da-weights]').innerHTML=formulaRefs([['combined|tier:base','OR_FORMULA_TERMS_8'],['orbit-price','MAIN_ORBIT_UPGRADE_PRICE'],['combined|dust:gain','CF_DUST_GAIN'],['combined|term:dust','STAR_DUST'],['combined|term:mass','massEffectLabel']]);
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
host.addEventListener('click',e=>{
 const ref=e.target.closest('[data-da-ref]');if(ref){OGFormulaPrefab.open('VI','multiverse-mechanism');OGFormulaPrefab.inspectMainFormula(ref.dataset.daRef);return}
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
