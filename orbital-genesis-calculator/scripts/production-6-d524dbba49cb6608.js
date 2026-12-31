/* Fixed-period high-rung asymptotic model: continuous mass clock, 40 settlement phases. No fitted coefficients. */
(function(root){
'use strict';
if(typeof module!=='undefined'&&typeof require==='function'){require('./orbital-data.js');require('./orbital-rules.js');require('./supernova-progression.js');require('./blackhole.js');require('./multiverse-selection.js');require('./genesis-bonuses.js');require('./orbit-chain-integral.js')}
const M=root.OGMultiverseSelection;
const G=root.OGGenesisBonuses,R=root.OGOrbitalRules,E=root.OGSupernovaProgression,BH=root.OGBlackHole,k=G.requirementGrowth,q=G.massRetention(),r=root.OG_ORBITAL_DATA.growth;
const tierBase=R.tierBase({upgrade:1,star:true,bonus:E.elementEffect('Na',E.maxLevel('Na')),anomaly:true});
const priceExponent=.95*E.elementEffect('Al',E.maxLevel('Al')),heatExponent=1.05;
const massState={...BH.defaults(),mass:1,peak:90,research1:[10],research2:[10]},massExponent=Number(BH.energyEffects(massState).massEffect),massResearch=Number(BH.energyEffects(massState).energyBonus)-Number(BH.energyEffects({...massState,research2:[]}).energyBonus);
const a=r.map(x=>Math.log10(tierBase)/(10*priceExponent*Math.log10(x))),rest=a.slice(1).reduce((x,y)=>x+y,0);
const cycleSteps=40;
// Stardust reward caps the energy logarithm at Double.MaxValue.
// Its contribution is subleading in the high-mass limit.
// H_j = [x^(j-1)] 1 / ((1-x)*(1-sum_i b_i*x^i)).
// The first tick is nova recovery, leaving 39 causal production steps.
function feedback(p,u){
 const z=heatExponent*u,b=a.map((v,i)=>v*(i===0?z:1)/p),H=[0];
 for(let j=1;j<cycleSteps;j++)H[j]=1+b.reduce((v,c,i)=>v+c*(H[j-i-1]??0),0);
 const h=H[cycleSteps-1];
 return {H:h,A:1-1/h,b};
}
const normal=feedback(1,1),A0=normal.A,B0=heatExponent*(massExponent+massResearch),K0=B0*normal.H;
function calculate(L,P=100){
 if(!M.valid(L)||!Number.isFinite(P)||P<1)return null;
 const f=M.effects(L),p=f.priceGrowthMultiplier,u=f.energyExponent,w=f.massEffectExponent,d=f.genesisRequirementMultiplier,s=f.initialMassLogMultiplier,v=f.timeMultiplier*f.massGrowthMultiplier*Math.max(1,P-f.powerReduction)/P;
 const f40=feedback(p,u),A=f40.A,B=heatExponent*u*(massExponent*w+massResearch),K=B*f40.H,h=d*K0/K;
 return {p,u,w,d,s,v,A,B,h,K,K0,z:heatExponent*u,tierBase,priceExponent,heatExponent,massExponent,massResearch,massGrowthMultiplier:f.massGrowthMultiplier,powerReduction:f.powerReduction,H:f40.H,H0:normal.H,cycleSteps,first:(k*h-q*s)/((k-q)*v),same:h*(k-q*s)/((k-q)*v),A0,B0,k,q,a:a.slice(),rest};
}
function conditions(L,P=100){
 if(!M.valid(L)||!Number.isFinite(P)||P<1)return null;
 const f=M.effects(L),power=Math.max(1,P-f.powerReduction);
 return Object.freeze({power,normalPower:P,minimumRung:50,active:true,initialMassRetention:q*f.initialMassLogMultiplier,
  massGrowthRatio:f.timeMultiplier*f.massGrowthMultiplier*power/P,capFlowRatio:f.timeMultiplier,
  priceGrowthMultiplier:f.priceGrowthMultiplier,energyExponent:f.energyExponent,massEffectExponent:f.massEffectExponent,
  requirementMultiplier:f.genesisRequirementMultiplier,diskPurchases:false,autoFeed:false,conditional:true});
}
// Conditional energy projection: explicit purchase impulses and actual
// transfer coefficients are required; no fitted energy/mass ratio.
function projectKnownSchedule({initial,transfer,transfers,ticks,orders=[],prices=[]}){
 const C=root.OGOrbitChainIntegral;
 const result=transfers?C.ledger(initial,transfers,orders):C.fixedLedger(initial,transfer,ticks,orders);
 const cost=prices.reduce((sum,p)=>p.paid===false?sum:C.add(sum,C.purchaseCostLog(p.base,p.ratio,p.start,p.end)),-Infinity);
 const debit=C.add(result.debit,cost),energy=C.subtractLog(result.grossEnergy,debit);
 return {...result,stocks:[energy,...result.stocks.slice(1)],debit,conditional:true};
}
const api=Object.freeze({calculate,conditions,projectKnownSchedule,purchaseThreshold:(...args)=>root.OGOrbitChainIntegral.purchaseThreshold(...args),feedback,cycleSteps,r:Object.freeze(r),a:Object.freeze(a),k,q});
root.OGDistortionAnalytic=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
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

;
/* Source-defined Origin repeatable costs and RepeatPlanFn. */
globalThis.OGInstallOriginRepeat=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGPurchaseMath&&typeof require==='function')require('./purchase-math.js');
const W=OGWide;
const items=Object.freeze([Object.freeze({base:100,growth:1.8,bonus:100}),Object.freeze({base:300,growth:2.5,bonus:1.2})]);
function nextCost(i,level){const a=items[i];if(typeof level==='number'&&level<700){let raw=a.base;for(let j=0;j<level;j++)raw*=a.growth;if(Number.isFinite(raw))return Math.floor(raw+1e-9);}return W.floor(W.mul(a.base,W.integerPow(a.growth,level)))}
function logCost(i,level){const a=items[i];return W.log(nextCost(i,level))}
function logBonus(i,level){return W.log(bonus(i,level))}
function totalCost(i,level){const a=items[i];if(typeof level==='number'&&level<700){let raw=a.base,total=0;for(let j=0;j<level;j++){total+=Math.floor(raw+1e-9);raw*=a.growth;}if(Number.isFinite(total))return total;}return W.mul(a.base/(a.growth-1),W.sub(W.integerPow(a.growth,level),1))}
function bonus(i,level){return W.integerPow(items[i].bonus,level)}
// RepeatPlanFn reserves the next non-repeatable upgrade if any. The full
// simulator preset has those upgrades unlocked, so its reserve is zero.
function buyCheapest(balance,levels=[0,0],limit=64,reserve=0){
 const next=levels.slice(),purchases=[];
 if(W.cmp(balance,reserve)<0)return {balance,levels:next,purchases};
 let remaining=W.sub(balance,reserve),costTotal=0;
 while(purchases.length<Math.min(64,limit)){
  const prices=next.map((l,i)=>nextCost(i,l)),i=W.cmp(prices[0],prices[1])<=0?0:1,cost=prices[i];
  if(W.cmp(cost,remaining)<0||W.cmp(cost,remaining)===0){remaining=W.sub(remaining,cost);costTotal=W.add(costTotal,cost);next[i]=W.intAdd(next[i],1);purchases.push({i,cost});}else break;
 }
 return {balance:W.sub(balance,costTotal),levels:next,purchases};
}
function buyOne(balance,levels,i){
 if(!Number.isInteger(i)||i<0||i>=items.length)throw new RangeError('Invalid Origin repeat item');
 const next=levels.slice(),cost=nextCost(i,next[i]);
 if(W.cmp(balance,cost)<0)return {balance,levels:next,purchases:[]};
 next[i]=W.intAdd(next[i],1);
 return {balance:W.sub(balance,cost),levels:next,purchases:[{i,cost}]};
}
globalThis.OGOriginRepeat=Object.freeze({items,nextCost,logCost,logBonus,totalCost,bonus,buyCheapest,buyOne});
if(typeof module!=='undefined')module.exports=OGOriginRepeat;
};
globalThis.OGInstallOriginRepeat();

;
/* Full-unlock V-VII profile: game effect constants, independent of
 * simulation time and the reduced/asymptotic research engines.
 * Configuration is assembled once on the caller; workers use plain data. */
globalThis.OGInstallLateProfile=function(){
'use strict';
if(typeof require==='function'){
 if(!globalThis.OGWide)require('./wide.js');
 if(!globalThis.OGOrbitProduction)require('./orbit-production.js');
 if(!globalThis.OGGenesisBonuses)require('./genesis-bonuses.js');
 if(!globalThis.OGLateEraData)require('../features/late-era-data.js');
 if(!globalThis.OGRelicEffects)require('./relic-effects.js');
 if(!globalThis.OGUniverseConstants)require('./universe-constants.js');
}
const W=OGWide,OP=OGOrbitProduction,G=OGGenesisBonuses,log=Math.log10;
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
function permanentSources(L=12){
 const R=OGRelicEffects,U=OGUniverseConstants;
 return {all:OP.profileSources(L),
  energy:{tree:10,relic:R.logMultiplier('energy',L),set:R.setLogMultiplier('energy'),h:log(U.effect(1,true,true).main),objects:41},
  speed:{tree:log(2),relic:R.logMultiplier('orbitSpeed',L),set:R.setLogMultiplier('orbitSpeed','allOrbitSpeed'),c:log(U.effect(2,true,true).main),catalog:log(2),objects:[1.5,1.2,1.5,3].map(log).reduce((a,b)=>a+b,0)}};
}
function specificOutputLogs(L=12){
 return [0,2,5,0,0,0,0,3].map((v,i)=>v+OGRelicEffects.orbitLogMultiplier(i,L));
}
function specificSpeedLogs(L=12){
 return [0,0,log(2),0,log(1.5),log(1.5),log(3),log(9)].map((v,i)=>v+OGRelicEffects.logMultiplier(i<4?'innerSpeed':'outerSpeed',L));
}
// The full research reward includes the IV factors x9. The actual
// runtime applies them through BlackHole.derive, not a second time.
function fullOriginBase(L=12){
 const r=OGRelicEffects.multiplier('origin',L),set=OGRelicEffects.setMultiplier('origin');
 return 2*1.5*2*1.5*2*3*r*set*OGUniverseConstants.effect(7,true,true).main*2*1.25*1.5*2*3*2*3;
}
function originBase(L=12){return fullOriginBase(L)/9}
function flow(L=12){return 1.05**L*1.1*1.25*1.1}
function massBonus(L=12){return 2*1.1**L*1.1*1.2}
function powerSources(L=12){
 return [{id:'V|origin-tree:ACCEL:10',value:3},{id:'V|relic:31',value:OGRelicEffects.data()[31][2]*L},{id:'V|relic:35',value:OGRelicEffects.data()[35][2]*L},{id:'V|relic-set:5',effectId:'V|relic-set:5|set:1:power',value:3},{id:'VI|object:0:3',value:1}];
}
// Preserve the historical arithmetic order independently of display order.
function extraPower(L=12){const rows=powerSources(L);return [rows[0],rows[4],...rows.slice(1,4)].reduce((a,x)=>a+x.value,0)}
function syzygyMultiplier(L=12){return 10*OGRelicEffects.multiplier('syzygy',L)*OGUniverseConstants.effect(6,true,true).main}
// Optional inherited-start estimate, not a gameplay law or an event
// solver. Captured from the previous 40-tick asymptotic normal reference.
// An explicit previousMassLog overrides this estimate; keep it out of
// all production and reward expressions.
const estimatedMassEnergyRatio=3.7830374678203467;
function profile(L=12){
 const a=permanentSources(L),relic=k=>OGRelicEffects.multiplier(k,L),set=OGRelicEffects.setMultiplier;
 return {L,displaySources:a,allLog:OP.permanentLog(a.all),energyLog:sum(a.energy),speed:10**sum(a.speed),
 orbitFactors:specificOutputLogs(L).map(W.from),orbitSpeeds:specificSpeedLogs(L).map((x,i)=>10**x/(i>=4?1.5*(i>=6?2:1):1)),flow:flow(L),massBonus:massBonus(L),power:extraPower(L),activeBonus:OGRelicEffects.data()[32][2]*L+OGLateEraData.catalogActiveSeconds,initialEnergy:W.from(Math.max(15,10*L)),initialDust:W.from(3*L),
 dustMultiplier:W.from(OGRelicEffects.logMultiplier('dust',L)+OGRelicEffects.setLogMultiplier('dust')+35),novaMultiplier:W.from(3+OGRelicEffects.logMultiplier('nova',L)+OGRelicEffects.setLogMultiplier('nova')+23+3*OGLateEraData.probeEffects.filter(x=>x==='nova').length+log(3*10*1e3*100*1e4)),darkMultiplier:relic('dark')*set('dark')*1000*10*100,originBase:originBase(L),
 syzygyMultiplier:syzygyMultiplier(L),syzygyCharge:.9**L*.8,syzygyDuration:10+5*L+3,autoTouch:2*L,clickMultiplier:relic('click')*set('click'),overdrive:.2*L+3+.25,passive:.02*L+.30,requirement:{...G.fullRequirement,relicLevel:L},freeze:{...G.fullFreeze},K40:estimatedMassEnergyRatio};
}
globalThis.OGLateProfile=Object.freeze({profile,permanentSources,specificOutputLogs,specificSpeedLogs,fullOriginBase,originBase,flow,massBonus,powerSources,extraPower,syzygyMultiplier,estimatedMassEnergyRatio});
if(typeof module!=='undefined'&&module.exports)module.exports=OGLateProfile;
};
globalThis.OGInstallLateProfile();

;
/* Shared high-rung research coefficients; independent from the I-IV simulator. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){
 require('./orbital-data.js');require('./orbital-rules.js');require('../features/late-era-data.js');require('./relic-effects.js');require('./genesis-bonuses.js');require('./universe-constants.js');require('./multiverse-selection.js');require('./late-profile.js');require('./supernova-progression.js');
}
const OP=OGOrbitProduction,Rules=OGOrbitalRules,E=OGSupernovaProgression,O=OG_ORBITAL_DATA,M=OGMultiverseSelection,G=OGGenesisBonuses,log=Math.log10,ln=Math.LN10;
const zero=M.empty(),sum=a=>a.reduce((x,y)=>x+y,0),pl=a=>sum(a.map(log));
const add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const logex=x=>x>16?x:Math.log(Math.expm1(ln*x))/ln;
const relic=OGRelicEffects.logMultiplier,set=OGRelicEffects.setLogMultiplier;
// Frozen permanent bonuses, derived from existing effect catalogue. Remaining
// dynamic modifiers explicitly passed as log multipliers, not assumed known.
function fullConfig({P=80,L=12,C=1e11,pulse=35,achievement=1,achievementEffects=null,H=0,Ar=10,U=10,Na=5,Al=5,
  energyExtraLog=0,allExtraLog=0,speedExtraLog=0,flowExtra=1,massExtra=1,crown=true, dustLog=0,earnedDustLog=dustLog,coreLog=0,dmLog=0,singularities=0,achievementCount=0,Ag=5,Ca=5,Ni=4,Ne=5,Olevel=10,Nlevel=5,He=10,Cu=5,Li=5,Klevel=5,Mg=5,Slevel=5,syzygy=true,wind=10}={}){
 const all=OP.analytical({L,C,pulse,achievement,achievementEffects,crown,allExtraLog}),allSources=all.sources,permanent=OGLateProfile.permanentSources(L);
 const ach=OP.fromOptions({achievementEffects,achievements:achievementCount,achievementMultiplier:achievement}),af=k=>OP.achievementFactor(ach,k);achievementCount=ach.count;
 const energySources={...permanent.energy,trials:25,stages:25,researchFixed:40,anomaly:37*log(1.2),hydrogen:H*log(2),upgrade:log(2),star15:log(5),star19:2*log(1+add(0,earnedDustLog)),wind:log(wind),dust:(.6+E.elementEffect('Ca',Ca))*add(0,dustLog),cores:(.3+E.elementEffect('Ag',Ag))*add(0,coreLog),nickel:E.elementEffect('Ni',Ni)*log(306-39),neon:achievementCount*log(E.elementEffect('Ne',Ne)),dark:1.5*add(0,dmLog),syzygy:syzygy?pl([5,2,1.5,2,E.elementEffect('He',He),10,af('alignment')])+relic('syzygy',L)+log(OGUniverseConstants.effect(6,true,true).main):0,other:energyExtraLog};
 const speedSources={stars:pl([1.2,Rules.starRevolution({star:true,constellation:true})]),...permanent.speed,achievement:log(af('revolution')),oxygen:log(E.elementEffect('O',Olevel)),singularities:log(1+log(1+singularities)),overdrive:log(1+.1+.1+.1+.04*(Li+Klevel)+.2*L+3+.25),syzygy:syzygy?log(Rules.conjunctionSpeed(true)):0,other:speedExtraLog};
 const c={P,L,C,pulse,achievementEffects:ach,q:.84,flow:1.25*1.2*1.5*Math.sqrt(1+Math.min(1000,C))*1.05**L*1.1*1.25*1.1*(E.elementEffect('Ar',Ar))*flowExtra,
 massBonus:1.25*2*1.1**L*1.1*1.2*(E.elementEffect('U',U))*massExtra,k:.00021/ln,step:.05,
 tier:Rules.tierBase({upgrade:1,star:true,bonus:E.elementEffect('Na',Na),anomaly:true}),Al,wellPerLevel:Rules.wellPerLevel({upgrade:1,star23:true,star26:true,bonus:E.elementEffect('N',Nlevel),anomaly:true}),heat:1.05,initialEnergyLog:Math.max(15,10*L),allLog:all.log,energyLog:sum(Object.values(energySources)),speedLog:sum(Object.values(speedSources)),
 specific:OGLateProfile.specificOutputLogs(L).map((v,i)=>v+(i<4?log(2):0)),
 specificSpeed:OGLateProfile.specificSpeedLogs(L),
 sources:{allSources,energySources,speedSources},requirement:{...G.fullRequirement,relicLevel:L}};
 c.autoClickLog=add(0,log(.005*3*10*(Cu+2*L))+relic('click',L)+set('click')+log(af('click'))-c.specificSpeed[0]);c.syzygy=syzygy;c.syzygyCharge=45*.75*.8*.7*(E.elementEffect('S',Slevel))*.9**L;c.syzygyDuration=8+4+E.elementEffect('Mg',Mg)+10+5*L+3;c.overdriveLimit=.1+.1+.1+.04*(Li+Klevel)+.2*L+3+.25;c.overdriveDecay=.05*.5*.85**Li;return c;
}
function state(D,c){
 if(!M.valid(D)||!(c.P>=1))throw Error('invalid levels/power');
 const f=M.effects(D),p=Math.max(1,c.P-f.powerReduction),dt=c.flow*f.timeMultiplier*p*c.step;
 const price=O.growth.map(x=>log(x)*.95*(E.elementEffect('Al',c.Al))*f.priceGrowthMultiplier),base=O.base.map(log),a=price.map(x=>log(c.tier)/(10*x));
 const z=c.heat*f.energyExponent,alpha=sum(a.slice(1))+z*a[0],beta=z*(1.25*f.massEffectExponent+.05),g=c.k*dt/c.step*c.massBonus*f.massGrowthMultiplier;
 const ci=O.period.map((v,i)=>c.allLog+c.specific[i]+c.speedLog+c.specificSpeed[i]+log(dt/v)-a[i]*base[i]);
 ci[0]=z*(c.allLog+c.energyLog+c.specific[0]-a[0]*base[0])+c.speedLog+c.specificSpeed[0]+log(dt);
 return {f,dt,progressDt:c.flow*f.timeMultiplier*c.step,price,base,a,z,alpha,beta,g,v:g*c.step,ci};
}
const target=(n,D,c)=>G.requirementLog(n,{...c.requirement,distortionLevel:D[7]});
function weak(e,s,c,counts=null){
 const p=counts||s.price.map((r,i)=>Math.max(0,Math.floor((e-s.base[i])/r)+1));
 const well=Math.max(0,Math.floor((e-3)/log(7))+1);
 const speed=log(1+c.wellPerLevel*well),energy=pl([1+.02*sum(p),1+well/10,1+Math.max(0,e)]);
 return {speed,energy};
}
function threshold(n,D,c){
 const s=state(D,c),e=target(n,D,c),w=s.beta*s.v/(1-s.alpha);
 if(!(w>0))throw Error('non-subcritical model');
 const u=weak(e,s,c);let B=log(Math.max(1,(e-s.base[7])/s.price[7])),ss=0;
 for(let i=7;i>=1;i--){ss+=s.a[i]*w;B+=s.ci[i]+u.speed-logex(ss)}
 B+=s.ci[0]+s.z*u.energy+u.speed+c.autoClickLog-logex(w);
 const raw=((1-s.alpha)*e-B)/s.beta;
 return {e,alpha:s.alpha,beta:s.beta,B,raw,m:Math.max(0,raw),g:s.g,w};
}
// m0 is pre-distortion initial mass logarithm, not previous final mass.
function approx(n,D,m0,c){
 const h=threshold(n,D,c),initial=m0*M.effects(D).initialMassLogMultiplier;
 return {...h,m0:initial,time:Math.max(0,h.m-initial)/h.g};
}

// Causal eight-orbit recurrence (all values in log domain). Ignores wallet
// debits, resets, dormancy and phase boundaries, but keeps floor tier and lag.
function climb(n,D,m0,c){
 const s=state(D,c),goal=target(n,D,c),tier=log(c.tier);
 let m=m0*s.f.initialMassLogMultiplier,e=c.initialEnergyLog,N=Array(8).fill(-Infinity),p=Array(8).fill(0),ticks=0;
 function buy(){for(let i=0;i<8;i++){const z=Math.max(0,Math.floor((e-s.base[i])/s.price[i])+1);if(z>p[i]){N[i]=add(N[i],log(z-p[i]));p[i]=z}}}
 buy();
 for(;ticks<2e6&&e<goal;ticks++){
  const old=N.slice(),u=weak(e,s,c,p);
  for(let i=7;i>=1;i--)N[i-1]=add(N[i-1],old[i]+s.ci[i]+u.speed+s.a[i]*s.base[i]+tier*Math.floor(p[i]/10));
  e=add(e,old[0]+s.ci[0]+s.z*u.energy+u.speed+c.autoClickLog+s.z*s.a[0]*s.base[0]+s.z*tier*Math.floor(p[0]/10)+s.beta*m);
  m+=s.v;if(e<goal)buy();
 }
 if(e<goal)throw Error('tick limit');
 return {time:ticks*c.step,m,e,ticks};
}
const single=(i,L=4)=>zero.map((_,j)=>i===j?L:0);
function compare(n,D,c,m0){
 // Reference starting mass supplied by caller; if absent use approximate
 // previous normal threshold only for an explicitly synthetic example.
 const x=m0??c.q*threshold(n-1,zero,c).m,y=c.q*threshold(n-1,D,c).m;
 const N=approx(n,zero,x,c),F=approx(n,D,x,c),S=approx(n,D,y,c);
 const nt=climb(n,zero,x,c),ft=climb(n,D,x,c),st=climb(n,D,y,c);
 return {n,D,x,y,N,F,S,nt,ft,st,first:N.time?F.time/N.time:null,same:N.time?S.time/N.time:null,tickFirst:ft.time/nt.time,tickSame:st.time/nt.time};
}
// Both initial mass inputs are before the current distortion's inheritance penalty.
function predict(n,D,m0,c,{cutoff=10}={}){
 const h=approx(n,D,m0,c);
 if(h.time<cutoff)return {...climb(n,D,m0,c),method:'causal'};
 return {...h,m:h.m,method:'affine'};
}
function ratio(n,D,P,m0,m0D=m0,options={}){
 if(n<50||!Number.isFinite(m0)||m0<0||!Number.isFinite(m0D)||m0D<0)throw Error('requires rung >=50 and nonnegative log mass');
 const c=fullConfig({...options,P}),a=predict(n,zero,m0,c),b=predict(n,D,m0D,c);
 return {normal:a,distorted:b,ratio:a.time>0?b.time/a.time:null};
}
globalThis.OGGenesisCycleEffects=Object.freeze({fullConfig,state,target,threshold,approx,climb,compare,single,predict,ratio});
if(typeof module!=='undefined')module.exports=OGGenesisCycleEffects;
})();

;
/* Exact frozen-coefficient production-chain kernels in base-10 log space.
 * Index 0 = energy; 1..8 = orbit stocks. k[i-1] maps stock i to i-1.
 * No purchases, resets, or nonlinear multiplier updates inside this interval.
 */
(function(){
'use strict';
const log=Math.log10,ln=Math.LN10;
const add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
function propagate(x,k,dt,{mode='continuous',steps=1}={}){
 if(x.length!==9||k.length!==8||!(dt>=0)||!Number.isFinite(dt)||!Number.isInteger(steps)||steps<1||!['continuous','tick'].includes(mode))throw new RangeError('invalid chain interval');
 if(dt===0)return x.slice();
 const ldt=log(dt),out=x.slice();
 for(let i=0;i<8;i++){
  let term=0;
  for(let j=i+1;j<=8;j++){
   const d=j-i;
   if(mode==='tick'&&d>steps)break;
   term+=k[j-1]+ldt-log(d);
   if(mode==='tick')term+=log(steps-d+1)-log(steps);
   out[i]=add(out[i],x[j]+term);
  }
 }
 return out;
}
// Variable-coefficient, synchronous tick kernel. Each entry is the log10
// of the actual transfer per unit stock during this tick (not a rate).
// Entries at -Infinity represent zero transfer. A tick cannot propagate
// along more than one edge. The resulting kernel includes all ordered paths.
function orderedKernel(transfers){
 const G=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>i===j?0:-Infinity));
 for(const k of transfers){
  if(k.length!==8||k.some(x=>!Number.isFinite(x)&&x!==-Infinity))throw new RangeError('invalid tick transfer');
  // Ascending rows ensure G[i+1] still refers to the start of this tick.
  for(let i=0;i<8;i++)for(let j=i+1;j<9;j++)G[i][j]=add(G[i][j],k[i]+G[i+1][j]);
 }
 return G;
}
function applyKernel(G,x){
 if(x.length!==9)throw new RangeError('invalid stock vector');
 return G.map((row,i)=>row.slice(i).reduce((v,g,j)=>add(v,g+x[i+j]),-Infinity));
}
// Evaluate a prescribed synchronous transfer schedule with purchases at
// the end of each tick. No endogenous purchase schedule is inferred here.
// Debit and pulse are in log10 units of their actual amounts.
// Signed energy accounting is kept as separate positive/negative totals;
// never propagate a negative debit through the inventory chain.
function subtractLog(a,b){
 if(b===-Infinity)return a;
 if(b>=a)return -Infinity;
 return a+Math.log(-Math.expm1((b-a)*ln))/ln;
}
function ledger(initial,transfers,orders=[]){
 if(initial.length!==9||orders.some(o=>!Number.isInteger(o.tick)||o.tick<1||o.tick>transfers.length||o.counts.length!==8))throw new RangeError('invalid ledger');
 const n=transfers.length,positive=applyKernel(orderedKernel(transfers),initial);
 let debit=-Infinity;
 // Suffix kernel shared by every purchase impulse at the same tick.
 // For a prescribed variable schedule, input size is O(n).
 const byTick=new Map();
 for(const o of orders){const list=byTick.get(o.tick)??[];list.push(o);byTick.set(o.tick,list);debit=add(debit,o.debit??-Infinity)}
 const G=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>i===j?0:-Infinity));
 for(let k=n;k>=1;k--){
  for(const o of byTick.get(k)??[]){const x=applyKernel(G,[o.pulse??-Infinity,...o.counts]);for(let i=0;i<9;i++)positive[i]=add(positive[i],x[i])}
  const tr=transfers[k-1];
  // Right multiply by the current tick matrix; descending columns
  // preserve the old G[i][j-1] during this multiplication.
  for(let i=0;i<8;i++)for(let j=8;j>i;j--)G[i][j]=add(G[i][j],G[i][j-1]+tr[j-1]);
 }
 return {stocks:[subtractLog(positive[0],debit),...positive.slice(1)],grossEnergy:positive[0],debit};
}
// Fixed per-tick coefficients: binomial finite sum, independent of the
// length of a purchase-free interval. Work depends on impulses, not ticks.
function fixedLedger(initial,transfer,ticks,orders=[]){
 if(!Number.isSafeInteger(ticks)||ticks<0||orders.some(o=>!Number.isInteger(o.tick)||o.tick<1||o.tick>ticks||o.counts.length!==8))throw new RangeError('invalid fixed ledger');
 const at=(x,t)=>t===0?x.slice():propagate(x,transfer,t,{mode:'tick',steps:t});
 const positive=at(initial,ticks);let debit=-Infinity;
 for(const o of orders){const x=at([o.pulse??-Infinity,...o.counts],ticks-o.tick);for(let i=0;i<9;i++)positive[i]=add(positive[i],x[i]);debit=add(debit,o.debit??-Infinity)}
 return {stocks:[subtractLog(positive[0],debit),...positive.slice(1)],grossEnergy:positive[0],debit};
}
// Total expenditure for a fixed geometric price stream, expressed in
// log10. n0 and n1 are purchased levels, not produced inventory.
function purchaseCostLog(base,ratio,n0,n1){
 if(![base,ratio].every(Number.isFinite)||base<=0||ratio<=1||![n0,n1].every(Number.isSafeInteger)||n0<0||n1<n0)throw new RangeError('invalid geometric expenditure');
 const k=n1-n0;if(!k)return -Infinity;
 const r=log(ratio);
 return log(base)+(n1-1)*r+Math.log(-Math.expm1(-k*r*ln)/-Math.expm1(-r*ln))/ln;
}
// After all first-priority purchases have been resolved, each geometric
// stream is a fixed sorted price sequence. The gross-energy threshold
// for one candidate is all earlier paid prices + this candidate's price.
// Return an enclosure on uncertain floating-point ties rather than
// assert a particular integer outcome. The threshold itself does not
// depend on the history of production or purchase ticks.
function purchaseThreshold(streams,index,k){
 if(!Number.isSafeInteger(k)||k<0||!streams[index]||streams.some(x=>!(x.first>0&&x.ratio>1&&Number.isFinite(x.first)&&Number.isFinite(x.ratio))))throw new RangeError('invalid stream');
 const target=streams[index],h=log(target.first)+k*log(target.ratio);
 const lo=[],hi=[];
 for(let i=0;i<streams.length;i++){
  const x=streams[i],a=log(x.first),r=log(x.ratio);
  if(i===index){lo.push(k);hi.push(k);continue}
  const raw=(h-a)/r,eps=32*Number.EPSILON*Math.max(1,Math.abs(h),Math.abs(a),Math.abs(raw*r))/r;
  // At a tie, the exact real count depends on stable rank. In numerical
  // arithmetic a near tie is not assumed to be exact.
  lo.push(Math.max(0,Math.ceil(raw-eps)));
  hi.push(Math.max(0,Math.floor(raw+eps)+1));
 }
 const sum=counts=>counts.reduce((v,n,i)=>streams[i].paid===false?v:add(v,purchaseCostLog(streams[i].first,streams[i].ratio,0,n)),h);
 return {priceLog:h,lowerLog:sum(lo),upperLog:sum(hi),earlierLower:lo,earlierUpper:hi,conditional:true};
}
const api=Object.freeze({propagate,orderedKernel,applyKernel,ledger,fixedLedger,purchaseCostLog,purchaseThreshold,subtractLog,add});
globalThis.OGOrbitChainIntegral=api;
if(typeof module!=='undefined')module.exports=api;
})();

;
/* Shared active-only numerical research engine, 50ms base clock. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){
 require('./genesis-cycle-effects.js');require('./wide.js');require('./progression.js');require('./supernova-progression.js');require('./blackhole.js');require('./orbit-chain-integral.js');
}
const R=OGGenesisCycleEffects,Chain=OGOrbitChainIntegral;
const W=OGWide,E=OGSupernovaProgression;
const O=OG_ORBITAL_DATA,M=OGMultiverseSelection,log=Math.log10,ln=Math.LN10;
const zero=M.empty(),add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const sub=(a,b)=>b===-Infinity?a:b>=a?-Infinity:a+Math.log(-Math.expm1((b-a)*ln))/ln;
const sum=a=>a.reduce(add,-Infinity);
const relic=OGRelicEffects.logMultiplier,set=OGRelicEffects.setLogMultiplier;
function series(first,r,n){
 if(n<=0)return -Infinity;
 return first+(n-1)*r+Math.log(-Math.expm1(-n*r*ln)/-Math.expm1(-r*ln))/ln;
}
// All items cheaper than a conservative common threshold are affordable.
// Remaining individual purchases are settled in ascending order.
function buyWallet(wallet,N,p,s,well=0){
 const counts=Array(8).fill(0);
 if(!Number.isFinite(wallet))return {wallet,counts,well};
 const firsts=s.base.map((v,i)=>({i,v})).filter(x=>p[x.i]===0);if(well===0)firsts.push({i:8,v:3});
 for(const {i,v} of firsts.sort((a,b)=>a.v-b.v||a.i-b.i)){if(v>wallet)break;if(i===8)well++;else{wallet=sub(wallet,v);p[i]++;counts[i]++}}
 const limit=wallet-log(s.price.reduce((a,r)=>a+1/(-Math.expm1(-r*ln)),0))-1e-8;
 const costs=[],prefix=Array(8).fill(0);
 for(let i=0;i<8;i++){
  const first=s.base[i]+p[i]*s.price[i],n=Math.max(0,Math.floor((limit-first)/s.price[i])+1);
  prefix[i]=n;counts[i]+=n;costs.push(series(first,s.price[i],n));
 }
 wallet=sub(wallet,sum(costs));
 for(let i=0;i<8;i++)p[i]+=prefix[i];
 const wr=log(7);well=Math.max(well,Math.floor((limit-3)/wr)+1);
 for(let k=0;k<256;k++){
  const prices=s.price.map((r,i)=>s.base[i]+p[i]*r);
  let i=0;for(let j=1;j<8;j++)if(prices[j]<prices[i])i=j;
  well=Math.max(well,Math.floor((Math.min(wallet,prices[i])-3)/wr)+1);
  if(prices[i]>wallet)break;
  wallet=sub(wallet,prices[i]);p[i]++;counts[i]++;
  if(k===255)throw Error('purchase tail bound exceeded');
 }
 for(let i=0;i<8;i++)if(counts[i])N[i]=add(N[i],log(counts[i]));
 return {wallet,counts,well};
}
// The actual Windbox timer restarts at every lower-layer reset. The fixed
// option is only for the agreed late-rung research simplification.
function windMultiplier(gameAge,c){return c.input.windFixed?1:OGOrbitalRules.windEnergy(gameAge)}
function config(options={}){
 const input={...options},levels=options.elementLevels;
 if(levels)options={...options,H:levels.H||0,Clevel:levels.C||0,He:levels.He||0,Li:levels.Li||0,Nlevel:levels.N||0,Olevel:levels.O||0,Ne:levels.Ne||0,Na:levels.Na||0,Mg:levels.Mg||0,Al:levels.Al||0,Si:levels.Si||0,Slevel:levels.S||0,Ar:levels.Ar||0,Klevel:levels.K||0,Ca:levels.Ca||0,Fe:levels.Fe||0,Ni:levels.Ni||0,Cu:levels.Cu||0,Ag:levels.Ag||0,U:levels.U||0};
 const c=R.fullConfig(options),L=c.L;
 const Clevel=options.Clevel??50,Fe=options.Fe??0,af=k=>OGOrbitProduction.achievementFactor(c.achievementEffects,k);
 const initialDustLog=options.initialDustLog??Math.max(3*L,E.elementEffect('Si',options.Si??5));
 const dustRewardLog=log(2*3*2*2*Math.max(1,100-39))+Clevel*log(2)+relic('dust',L)+set('dust')+30+2+3+log(af('dust'));
 // Fixed Nova reward sources, excluding milestone-dependent x12.
 const novaRewardLog=log(2*2*5)+Fe*log(1.5)+3+relic('nova',L)+set('nova')+18+5+3*OGLateEraData.probeEffects.filter(x=>x==='nova').length+log(3*10*1e3*100*1e4)+log(af('novaCore'));
 return {...c,input,elementLevels:levels?{...levels}:null,autoElements:!!options.autoElements,feedFraction:0,resetEnergyLog:options.resetEnergyLog??c.initialEnergyLog,initialDarkLog:options.initialDarkLog??-Infinity,initialEarnedDarkLog:options.initialEarnedDarkLog??-Infinity,initialSingularities:options.initialSingularities??0,initialDustLog,recordStart:options.recordStart??100,capStart:options.capStart??100,capGrowth:options.capGrowth??1.02,
  dustRewardLog:options.dustRewardLog??dustRewardLog,novaRewardLog:options.novaRewardLog??novaRewardLog,
  dustExp:.6+E.elementEffect('Ca',options.Ca??5),coreExp:.3+E.elementEffect('Ag',options.Ag??5),Ni:options.Ni??4,Si:options.Si??5,
  Cu:options.Cu??5,autoClick:(options.Cu??5)+2*L,novaPolicy:options.novaPolicy??'none',capMax:306,
  // Unknown carry-in balances and late XI bonuses are explicit override inputs.
  energyStart:options.energyStart??c.initialEnergyLog,coreStart:options.coreStart??-Infinity,
  activeOnly:true,overdriveMode:options.overdriveMode??'full',productionMode:options.productionMode??'tick',massFloor:options.massFloor??0,dynamicStages:options.dynamicStages??false};
}
function simulate(n,D,m0,c,{trace=false,maxTicks=2e6,probeTicks=null,pendingNovaAtStart=false,stopAtTarget=false}={}){
 if(probeTicks!==null&&(!Number.isInteger(probeTicks)||probeTicks<1||probeTicks>maxTicks))throw Error("invalid research probe length");
 if(probeTicks!==null)maxTicks=probeTicks;
 if(!Number.isFinite(m0)||m0<0)throw Error('invalid starting mass exponent');
 if(!['tick','integral'].includes(c.productionMode))throw Error('invalid production mode');
 if(!['full','dynamic'].includes(c.overdriveMode))throw Error('invalid overdrive mode');
 let s=R.state(D,c),target=probeTicks===null||stopAtTarget?R.target(n,D,c):Infinity,z=s.z,dt=s.dt,tier=log(c.tier),decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;
 const initialConfig=c,levels=c.elementLevels?{...c.elementLevels}:null;let dm=c.initialDarkLog,dmEarned=c.initialEarnedDarkLog,singularities=c.initialSingularities,pendingNova=pendingNovaAtStart,singAge=0,elementPurchases=0,totalGrowth=0,autoFed=-Infinity,singularityFed=-Infinity;
 let segmentProductionTime=0,segmentDustGain=-Infinity;
 const stockReducer=c.input.stockReducer;let purchaseHistory=[],transferHistory=[];
 const ledger=()=>c.input.ledgerDetail?{productionTime:segmentProductionTime,dustGain:segmentDustGain,dmBefore:dm}:undefined;
 const clearLedger=()=>{segmentProductionTime=0;segmentDustGain=-Infinity;};
 let e=c.energyStart,peak=e,m=m0*s.f.initialMassLogMultiplier,cap=c.capStart,record=c.recordStart,
  dust=c.initialDustLog,earned=dust,core=c.coreStart,N=Array(8).fill(-Infinity),p=Array(8).fill(0),well=0,
  phases=Array(8).fill(0),touchPhase=c.input.initialTouchPhase??0,charge=c.syzygyCharge,active=0,overdrive=0,age=0,gameAge=0,novaAge=0,novas=0,events=[],rows=[],tangent=[],ticks=0,collapseChecks=0,collapseRecommended=0,maxCollapseRatio=0,lastCollapseRatio=0,maxPurchasesPerTick=0,purchaseTicksOver2000=0;
 function buy(){
  // Research-only approximation: total budget ≈ latest pre-buy peak.
  // Reconstruct all paid purchases from the reset seed, not from old wallet.
  if(c.input.peakPurchase){
   const seed=[10,10,10,10,0,0,0,0],p0=seed.slice(),scratch=Array(8).fill(-Infinity);
   const b=buyWallet(peak,scratch,p0,s,0);
   if(p0.some((v,i)=>v<p[i]))throw Error('peak purchase decreased count');
   const count=p0.reduce((v,n,i)=>v+n-p[i],0)+Math.max(0,b.well-well);
   for(let i=0;i<8;i++)if(p0[i]>p[i])N[i]=add(N[i],log(p0[i]-p[i]));
   p=p0;well=Math.max(well,b.well);e=b.wallet;
   maxPurchasesPerTick=Math.max(maxPurchasesPerTick,count);if(count>2000)purchaseTicksOver2000++;
   return;
  }
  // Full star map includes free wells, still gated by the sorted affordable-price stream.
  const previousWell=well,b=buyWallet(e,N,p,s,well);e=b.wallet;well=b.well;
  const count=b.counts.reduce((a,v)=>a+v,0)+well-previousWell;maxPurchasesPerTick=Math.max(maxPurchasesPerTick,count);if(count>2000)purchaseTicksOver2000++;
 }
 function reset(first=false){
  e=first?c.energyStart:c.resetEnergyLog;peak=e;N=Array(8).fill(-Infinity);p=Array(8).fill(0);
  // Existing I model: full previously unlocked star map grants 10 of first four orbits.
  for(let i=0;i<4;i++){N[i]=1;p[i]=10}
  well=0;purchaseHistory=[];transferHistory=[];phases=Array(8).fill(0);age=0;gameAge=0;charge=c.syzygyCharge;active=0;overdrive=c.overdriveMode==='full'?c.overdriveLimit:0;
 }
 function refresh(){c=config({...initialConfig.input,elementLevels:levels??undefined,dmLog:dmEarned,singularities});s=R.state(D,c);z=s.z;dt=s.dt;tier=log(c.tier);decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;}
 function buyElements(){if(!levels||!c.autoElements)return;const st={levels,cores:W.from(core),completedChallenges:[0,1,2,3,4,5,6,7]};const count=E.buyElements(st);if(typeof count!=='number'||!Number.isSafeInteger(count)||Object.values(levels).some(l=>!Number.isSafeInteger(l)))throw new RangeError('Reduced research model exceeds safe integer levels; use full runtime');core=W.log(st.cores);elementPurchases+=count;refresh();}
 reset(true);
 const snap=()=>({t:ticks*c.step,productionAge:age,windMultiplier:windMultiplier(gameAge,c),m,energy:e,peak,cap,capProgress:(cap-c.capStart)/Math.max(1,c.capMax-c.capStart),record,dust,core,purchases:p.slice(),stocks:N.slice(),well,active,charge,overdrive,overdriveLimit:c.overdriveLimit,novas,singularities,dm,dmEarned,elementLevels:levels?{...levels}:null,elementPurchases,totalGrowth,autoFed,singularityFed,pendingNova,collapseChecks,collapseRecommended,maxCollapseRatio,lastCollapseRatio,maxPurchasesPerTick,purchaseTicksOver2000,collapses:0});
 if(trace)rows.push(snap());
 for(;ticks<maxTicks;){
  const pause=c.input.automationPause,paused=!!pause&&ticks>=pause[0]&&ticks<pause[1];
  if(stockReducer){purchaseHistory.push(p.slice());if(purchaseHistory.length>8){purchaseHistory.shift();transferHistory.shift();}N=stockReducer(purchaseHistory,transferHistory);}
  const diag=c.input.tangentDetail?{productionAge:age,windMultiplier:windMultiplier(gameAge,c),energy:e,peak,dust,earned,core,m,stocks:N.slice(),p:p.slice(),well}:null;
  const touches=Math.floor(touchPhase+c.autoClick*dt);touchPhase+=c.autoClick*dt-touches;
  // Research simplification: full overdrive even immediately after a reset.
   // Copper/relic automatic touches still produce discrete energy rewards.
   overdrive=c.overdriveMode==='full'?c.overdriveLimit:Math.min(c.overdriveLimit,Math.max(0,overdrive-c.overdriveDecay*c.step)+.04*touches);
  if(c.syzygy&&active<=0){charge-=dt;if(charge<=0){active=c.syzygyDuration;charge=c.syzygyCharge}}
  const old=N.slice(),speed=c.speedLog-c.sources.speedSources.overdrive+log(1+overdrive)-(active>0?0:c.sources.speedSources.syzygy)+log(OGOrbitalRules.wellFromCoefficient(well,c.wellPerLevel)),
   other=c.energyLog-decay+2*log(1+add(0,earned))+c.dustExp*add(0,dust)+c.coreExp*add(0,core)+.5*c.Ni*log(Math.max(1,record-39))-c.sources.energySources.wind+log(windMultiplier(gameAge,c))-(active>0?0:c.sources.energySources.syzygy)
    +log(OGOrbitalRules.purchaseEnergy(p.reduce((a,b)=>a+b,0)))+log(OGOrbitalRules.wellEnergy(well))+log(1+Math.max(0,e));
  const freq=O.period.map((v,i)=>speed+c.specificSpeed[i]-log(v));
  const cycles=freq.map((f,i)=>{
   const x=10**(f+log(dt))+phases[i],whole=Math.floor(x);
   phases[i]=x-whole;return whole>0?log(whole):-Infinity;
  });
  if(stockReducer)transferHistory.push(cycles.slice(1).map((v,j)=>c.allLog+c.specific[j+1]+tier*Math.floor(p[j+1]/10)+v));
  let next=old.slice();
  for(let i=7;i>=1;i--)next[i-1]=add(next[i-1],old[i]+c.allLog+c.specific[i]+tier*Math.floor(p[i]/10)+cycles[i]);
  const stageCorrection=c.dynamicStages?((m>=30?10:0)+(m>=65?15:0)-25):0;
  const rate=old[0]+z*(c.allLog+other+stageCorrection+c.specific[0]+tier*Math.floor(p[0]/10))+speed+c.specificSpeed[0]+s.beta*m;
  let gain=rate+cycles[0]-freq[0];
  if(touches>0){
   const touch= Math.max(0,rate-c.specificSpeed[0]+log(.005))+log(3*10)+relic('click',c.L)+set('click')+log(OGOrbitProduction.achievementFactor(c.achievementEffects,'click'));
   gain=add(gain,touch+log(touches));
  }
  if(c.productionMode==='integral'){
   const unitRate=z*(c.allLog+other+stageCorrection+c.specific[0]+tier*Math.floor(p[0]/10))+speed+c.specificSpeed[0]+s.beta*m;
   // Use the actual completed turns per tick as the average frequency, so
   // the comparison isolates within-step propagation instead of orbit rounding.
   const k=[unitRate+cycles[0]-freq[0]-log(dt),...Array.from({length:7},(_,j)=>{const i=j+1;return c.allLog+c.specific[i]+tier*Math.floor(p[i]/10)+cycles[i]-log(dt)})];
   const result=Chain.propagate([-Infinity,...old],k,dt);
   let touchGain=-Infinity;
   if(touches>0){const touch=Math.max(0,rate-c.specificSpeed[0]+log(.005))+log(3*10)+relic('click',c.L)+set('click')+log(OGOrbitProduction.achievementFactor(c.achievementEffects,'click'));touchGain=touch+log(touches);}
   gain=add(result[0],touchGain);next=result.slice(1);
  }
  e=add(e,add(log(dt),gain));N=next;peak=Math.max(peak,e);active=Math.max(0,active-dt);
  // Cap grows independently of whether the challenge gates are already cleared.
  cap=Math.min(c.capMax,cap+c.capGrowth*s.progressDt/60);
  if(c.input.ledgerDetail)segmentProductionTime+=dt;
  const passive=.01+.02*c.L+.30+(record>=110?.01:0)+(record>=206?.1:0);
  if(peak>=12){
   const rewardDust=W.log(OGOrbitalRules.dustReward(W.fromLogValue(peak),cap,W.fromLogValue(c.dustRewardLog+log(Math.max(1,record-39)/61))));
   const gainDust=rewardDust+log(passive*dt);
   dust=add(dust,gainDust);earned=add(earned,gainDust);
   if(c.input.ledgerDetail)segmentDustGain=add(segmentDustGain,gainDust);
   lastCollapseRatio=10**(rewardDust-Math.max(dust,earned));maxCollapseRatio=Math.max(maxCollapseRatio,lastCollapseRatio);collapseChecks++;
   if(lastCollapseRatio>=.5||novaAge+c.step>=300)collapseRecommended++;
  }
  if(diag)tangent.push({...diag,producedEnergy:e,producedPeak:peak,producedStocks:N.slice(),producedDust:dust,rate,gain,cycles:cycles.slice(),dt,record,cap,speed});
  ticks++;m+=s.v;totalGrowth+=s.v;age+=dt;gameAge+=c.step;novaAge+=c.step;singAge+=c.step;
  if(peak>=target&&m>=c.massFloor){if(trace)rows.push(snap());break}
  // During the final climb no auto reset. Optional first Nova is a separate
  // scenario for testing the effect of a rising cap, not assumed game policy.
  if(!paused&&c.novaPolicy==='cycle'&&!pendingNova&&e>=Math.log10(Number.MAX_VALUE)){
   const gold=levels?.Au??0,dmBonus=log((!c.dynamicStages||m>=20?2:1)*2*2*4*3*5*2*3*10)+relic('dark',c.L)+set('dark')+log(OGUniverseConstants.effect(5,true,true).main)+OGLateEraData.probeEffects.filter(x=>x==='dark').length*log(1.7);
   const reward=log(3)+3*log(peak/Math.log10(Number.MAX_VALUE))+log(1+gold)+dmBonus+log(Math.min(3,1+singularities/10));
   const dueTime=singAge>=2-1e-9,dueReward=reward>=dm+log(.3)-1e-12;
   if(c.input.singularityTimerOnly?dueTime:OGBlackHole.singularityRecommended({research1:[8],lifeSingularities:Math.max(1,singularities),lifeGeneses:50,dm:OGBlackHole.storeLog(dm),singularityLayerTotal:OGBlackHole.storeLog(dmEarned)},OGBlackHole.storeLog(reward),dueTime?Math.max(2,singAge):singAge)){
    const detail=ledger();dm=add(dm,reward);dmEarned=add(dmEarned,reward);singularities++;core=-Infinity;dust-=2;earned=dust;pendingNova=true;events.push({type:'singularity',t:ticks*c.step,age:singAge,reason:dueTime?'time':'reward',dueReward,reward,dm,dmEarned,m,ledger:detail,...(c.input.eventDetail?{peak,dust,cap,record,touchPhase,levels:levels?{...levels}:null}: {})});singAge=0;novaAge=0;clearLedger();refresh();reset();
    if(trace&&ticks<=200)rows.push(snap());continue;
   }
  }
  if(!paused&&(c.novaPolicy==='one'&&novas===0||c.novaPolicy==='cycle'&&pendingNova)&&E.novaRecommended(W.from(peak),cap,novaAge)){
   const reward=c.novaRewardLog+log((record>=174?2:1)*(record>=270?3:1)*(record>=290?2:1))+.15*(Math.min(peak,cap)-40)+log(1+.1*Math.max(0,peak-cap));
   const detail=ledger();core=add(core,reward);record=Math.max(record,Math.min(e,cap));
   buyElements();dust=Math.max(dust-2,2*c.Si);earned=dust;novas++;pendingNova=false;events.push({type:'nova',t:ticks*c.step,cap,record,reward,m,elementPurchases,ledger:detail,...(c.input.eventDetail?{peak,core,dust,levels:levels?{...levels}:null}: {})});novaAge=0;clearLedger();reset();
  }else if(!paused)buy();
  if(trace&&ticks<=200)rows.push(snap());
 }
 if(probeTicks===null&&(peak<target||m<c.massFloor))throw Error('causal tick limit');
 return {...snap(),time:ticks*c.step,target,events,ledger:ledger(),tangent:c.input.tangentDetail?tangent:undefined,rows:trace?rows:undefined};
}
// Mass-limited diagnostic asymptote. Stardust is capped and contributes
// only a subleading term. Estimate its balance from the capped reward at
// the endpoint over the approximate climb duration; the numerical
// recurrence remains authoritative for this reduced model.
function threshold(n,D,c,m0=0,{record=c.recordStart,core=c.coreStart}={}){
 const s=R.state(D,c),e=R.target(n,D,c),z=s.z,dt=s.dt;
 const a=s.a,alpha=s.alpha;
 const beta=s.beta,w=beta*s.v/(1-alpha);
 if(!(w>0))throw Error('non-subcritical energy feedback');
 const logex=x=>x>16?x:Math.log(Math.expm1(ln*x))/ln;
 const well=Math.max(0,Math.floor((e-3)/log(7))+1),speed=log(OGOrbitalRules.wellFromCoefficient(well,c.wellPerLevel));
 const p=s.price.map((r,i)=>Math.max(1,(e-s.base[i])/r));
 const passive=.01+.02*c.L+.30+(record>=110?.01:0)+(record>=206?.1:0);
 const rewardDust=W.log(OGOrbitalRules.dustReward(W.fromLogValue(e),c.capMax,W.fromLogValue(c.dustRewardLog+log(Math.max(1,record-39)/61))));
 const dustAt=add(c.initialDustLog,rewardDust+log(passive*dt*Math.max(1,e/w)));
 const decay=c.sources.energySources.dust+c.sources.energySources.cores+c.sources.energySources.nickel+c.sources.energySources.star19;
 const other=-decay+2*log(1+add(0,dustAt))+c.dustExp*add(0,dustAt)+c.coreExp*add(0,core)+.5*c.Ni*log(Math.max(1,record-39))
  +log(OGOrbitalRules.purchaseEnergy(p.reduce((a,b)=>a+b,0)))+log(OGOrbitalRules.wellEnergy(well))+log(1+e);
 let B=log(p[7]),ss=0;
 for(let i=7;i>=1;i--){ss+=a[i]*w;B+=s.ci[i]+speed-logex(ss)}
 B+=s.ci[0]+z*other+speed+c.autoClickLog-logex(w);
 const m=(e*(1-alpha)-B)/beta;
 return {e,alpha,beta,w,B,m,g:s.g,time:Math.max(0,m-m0*s.f.initialMassLogMultiplier)/s.g};
}
function predict(n,D,m0,c,{cutoff=10}={}){
 const h=threshold(n,D,c,m0);
 // A Nova changes the state used by the closed form; don't silently ignore it.
 if(h.time<cutoff||c.novaPolicy!=='none')return {...simulate(n,D,m0,c),method:'causal'};
 return {...h,method:'affine'};
}
function ratio(n,D,P,m0,m0D=m0,options={}){
 if(n<50||!M.valid(D)||![m0,m0D].every(x=>Number.isFinite(x)&&x>=0))throw Error('invalid high-rung scenario');
 const c=config({...options,P}),normal=predict(n,zero,m0,c),distorted=predict(n,D,m0D,c);
 return {normal,distorted,ratio:normal.time>0?distorted.time/normal.time:null};
}
globalThis.OGGenesisCycleRound=Object.freeze({config,simulate,windMultiplier,buyWallet,series,add,sub,threshold,predict,ratio});
if(typeof module!=='undefined')module.exports=OGGenesisCycleRound;
})();

;
/* Shared cross-genesis numerical reference; full late bonuses, fixed power. */
(function(){
'use strict';
if(typeof module!=='undefined'&&module.exports){require('./genesis-cycle-round.js');require('./origin-repeat.js')}
const R=OGGenesisCycleEffects,S=OGGenesisCycleRound,M=OGMultiverseSelection;
const zero=M.empty(),Repeat=OGOriginRepeat;
const originBase=L=>OGLateProfile.fullOriginBase(L);

function series(P,{end=80,initial=0,q=.84,massFloor=0,policy='none',distortion=zero,from=50,originRewardBase=0,originStart=undefined,originBalance=0,repeatLevels=[0,0],autoRepeat=false,autoElements=false,initialElements={},...options}={}){
 let C=originStart??options.C??1e11, balance=originBalance,repeat=repeatLevels.slice(),elements={...initialElements};
 if(autoRepeat){const b=Repeat.buyCheapest(balance,repeat);balance=b.balance;repeat=b.levels;}
 let m=initial,elapsed=0;const rows=[];
 for(let n=0;n<=end;n++){
  const D=n>=from?distortion:zero,c=S.config({...options,C,P,pulse:autoRepeat?repeat[0]:options.pulse,massFloor,novaPolicy:policy,dynamicStages:true,autoElements,elementLevels:autoElements?elements:undefined});
  const start=m,threshold=S.threshold(n,D,c,start);
  const a=S.simulate(n,D,start,c);
  elapsed+=a.time;
  const asymptote=(1-threshold.alpha)*threshold.e/threshold.beta;
  const base=originRewardBase==='formula'?originBase(c.L):originRewardBase;
  const reward=OGGenesisBonuses.originReward({base,rung:n,blackHoleMultiplier:a.m>=90?1.5:1,repeatMultiplier:Repeat.bonus(1,autoRepeat?repeat[1]:0),distortionMultiplier:M.rewardMultipliers(D).origin});
  rows.push({n,C,balance,repeat:repeat.slice(),elementStart:autoElements?{...elements}:null,originReward:reward,D:D.slice(),start,actualStart:start*M.effects(D).initialMassLogMultiplier,end:a.m,time:a.time,elapsed,energy:a.peak,req:threshold.e,
   affine:threshold.m,leading:asymptote,relativeToLeading:a.m/asymptote,cap:a.cap,record:a.record,novas:a.novas,singularities:a.singularities,elementPurchases:a.elementPurchases,elementLevels:a.elementLevels,maxPurchasesPerTick:a.maxPurchasesPerTick,purchaseTicksOver2000:a.purchaseTicksOver2000,growth:a.totalGrowth,dmEarned:a.dmEarned,dm:a.dm,core:a.core,dust:a.dust,ledger:a.ledger,events:a.events});
  m=q*a.m;C+=reward;balance+=reward;
  if(autoRepeat){const b=Repeat.buyCheapest(balance,repeat);balance=b.balance;repeat=b.levels;}
  if(autoElements)elements=Object.fromEntries(Object.entries(a.elementLevels||{}).map(([k,l])=>[k,Math.floor(l/2)]));
 }
 return rows;
}
function theoretical(P,n,options={}){
 const c=S.config({...options,P});
 const h=S.threshold(n,zero,c);
 return {m:h.m,leading:(1-h.alpha)*h.e/h.beta,g:h.g,alpha:h.alpha,beta:h.beta};
}

function compare({P=100,n=70,distortion=zero,...options}={}){
 if(!Number.isFinite(P)||P<1||!Number.isInteger(n)||n<50||n>100||!M.valid(distortion))throw new RangeError('invalid research comparison');
 const cfg={...options,end:n,initial:0,originStart:0,autoRepeat:true,autoElements:true,originRewardBase:'formula',policy:'cycle',massFloor:0};
 const normal=series(P,cfg)[n],first=series(P,{...cfg,distortion,from:n})[n],same=series(P,{...cfg,distortion,from:50})[n];
 const timeStats=row=>{const a=row.events.filter(e=>e.type==='singularity');return {total:a.length,time:a.filter(e=>e.reason==='time').length,reward:a.filter(e=>e.reason==='reward').length,lastAge:a.at(-1)?.age??null,at2:a.filter(e=>Math.abs(e.age-2)<1e-8).length};};
 return {normal,first,same,firstRatio:first.time/normal.time,sameRatio:same.time/normal.time,stats:[normal,first,same].map(timeStats),sameHistory:n>50};
}
globalThis.OGGenesisCycleSeries=Object.freeze({series,theoretical,originBase,compare});
if(typeof module!=='undefined')module.exports=OGGenesisCycleSeries;
})();

;
/* Generated by tools/build-accelerated-cycle.cjs; source: research/*.cjs. */
globalThis.OGInstallAcceleratedCycle=function(){
const modules={
"./stable-two-second-cycle.cjs":function(module,exports,require,process){
'use strict';
// Independent reduced cycle map for full-unlock e306 active timer cycles.
// Exact within the existing discrete model where verified; reject all
// unhandled branch changes, including any element or black-hole upgrade.
const A=require('./stable-orbit-recurrence.cjs');
function solve(anchor,cfg,{goal=anchor.genesis?.requirementLog,higherEffectsResolved=null,ceilingGrowth=1.02}={}){
 const W=OGWide,B=OGBlackHole,E=OGSupernovaProgression,R=OGGenesisRuntime,p=cfg.lateProfile;
 const state={...anchor,levels:{...anchor.levels}},bh=structuredClone(anchor.blackhole);
 if(!bh.active||bh.remaining<=2||bh.singularities<20||bh.singularityGameAge!==0||anchor.record!==306||anchor.cap!==306||anchor.cores!==0||anchor.starNodes.length!==37||anchor.completedChallenges.length!==8||!B.horizonUnlocked(bh)||anchor.challenge!==null||bh.trial>=0||bh.novaSinceSingularity!==0)return {ok:false,why:'anchor'};
 // A whole-rung bound is sufficient but not necessary. If it fails,
 // solve the detached candidate and certify its actual cycle peak before committing.
 const globalTimer=B.timerOnlyBefore(bh,state.levels.Au||0,goal);
 let capRaw=E.capRawOf(anchor),lower={...anchor},time=0,H=0,peak=0,nova,feed=0,history=null,novaDetails=null;
 const higher=higherEffectsResolved??R.effects(anchor.genesis,p,cfg.higherEffects);
 const combine=()=>{const a=higher,b=B.effects(bh);return {...a,...b,energyFactors:[...a.energyFactors,...b.energyFactors],timeFactors:[...a.timeFactors,...b.timeFactors],speedFactors:[...a.speedFactors,...b.speedFactors],novaRewardMultiplier:W.mul(a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:null}};
 const opts=()=>E.lowerOptions(state,{automation:cfg.automation,timeFlow:1,achievements:cfg.achievements??0,achievementMultiplier:cfg.achievementMultiplier??1,achievementEffects:cfg.achievementEffects,higherEffects:combine()});
 const clockFactors=()=>[...(higher.timeFactors||[]),...B.timeFactors(bh)];
 const flow=factors=>1.25*(1+.05*(state.levels.Ar||0))*1.2*factors.reduce((v,[,x])=>v*x,1);
 const auto={...cfg.automation.blackhole,fastBurst:!!cfg.automation.initial?.fastBurst,initialBuy:!!cfg.automation.initial?.blackholeBuy};
 const update=()=>{
  state.dust=lower.dust;state.earned=lower.earned;state.totalEarnedDust=lower.totalEarnedDust;state.totalPeak=lower.totalPeak;state.rounds=lower.rounds;
 };
 // Zero-duration reset only; no orbital production or purchase is delegated.
 const reset=from=>OrbitalModel.simulate({...opts(),retained:higher.retainOrbitUpgradesOnHigherReset?from.upgrades.flatMap((v,i)=>v?[i]:[]):[],seconds:0,resume:null,resetFrom:from}).points[0];
 function segment(ticks,terminal=false,untilReset=Infinity){
  if(B.automate(bh,auto))return false;
  const factors=clockFactors(),f=flow(factors),capFlow=E.progressTimeFlow(f,factors),r=A.solve({...opts(),resume:lower},ticks,{discardLast:false,untilReset:process.env.OG_DISABLE_CAUSAL_CONE==='1'?Infinity:untilReset,historyState:history});
  let t0=0;
  for(const t of r.sampleTimes){B.advanceShared(bh,t-t0,1,f);bh.singularityGameAge+=(t-t0);t0=t}
  bh.energyPeak=W.log(W.max(1,r.peak));
  history=r.history??null;lower={...lower,...r};delete lower.rows;delete lower.sampleTimes;delete lower.history;
  capRaw=E.capAt(ticks*.05,capFlow,capRaw,ceilingGrowth,322);time+=ticks*.05;H=Math.max(H,W.log(W.max(1,lower.peak)));peak=W.max(peak,lower.peak);
  update();return true;
 }
 if(!segment(1,true,1))return {ok:false,why:'automation at start'};
 if(H>=goal||!E.atMovingGate(lower.peak,306))return {ok:false,why:'first peak'};
 const multiplier=require('./shared-model-options.cjs').nova(cfg,higher.novaRewardMultiplier??1,B.novaMultiplier(bh));
 nova=E.rewardAt(lower.peak,306,306,state.levels,state.starNodes,multiplier);
 state.cores=W.add(state.cores,nova);state.earnedCores=W.floor(W.add(state.earnedCores??0,nova));
 bh.novaSinceSingularity++;
 if(auto.feed&&B.voidAutomationUnlocked(bh,1)){
  const amount=W.from(B.log(B.autoFeedAmount(bh,state.cores))),fed=W.cmp(state.cores,amount)<0?state.cores:amount;
  if(B.captureCores(bh,fed)){state.cores=W.sub(state.cores,fed);feed=fed}
 }
 if(Object.keys(E.costs).some(k=>(state.levels[k]||0)<E.maxLevel(k)&&!E.elementLock(k,state.levels,state.completedChallenges)&&W.cmp(state.cores,W.floor(E.costs[k](state.levels[k]||0)))>=0))return {ok:false,why:'element'};
 state.novaCount++;bh.massBonus=bh.baseMassBonus*(1+.1*(state.levels.U||0));
 const dustBeforeReset=state.dust,settlementEnergy=lower.prePurchaseEnergy??lower.energy;const inherited=E.startingDust(state.dust,{Si:0});state.dust=E.startingDust(state.dust,state.levels);state.earned=state.dust;
 state.totalEarnedDust=W.add(state.totalEarnedDust,W.sub(state.dust,inherited));novaDetails={gain:nova,retainedStars:true,settlementEnergy,dustBeforeReset,initialDust:state.dust,inheritedDust:inherited,siliconTopUp:W.sub(state.dust,inherited)};state.rounds=0;state.bestCollapseGameTime=null;
 lower=reset({...lower,overdriveCharge:0});bh.energyPeak=W.log(W.max(1,lower.peak));history=null;
 let remaining=39;
 for(const ticks of [10,10,10,9]){
  if(!segment(ticks,ticks===9,remaining))return {ok:false,why:'automation mid-cycle'};
  if(H>=goal)return {ok:false,why:'genesis'};
  if(!globalTimer&&!B.timerOnlyBefore(bh,state.levels.Au||0,Math.max(B.HORIZON_LOG,bh.energyPeak)))return {ok:false,why:'local 30%'};
  remaining-=ticks;
 }
 if(!bh.active||!B.timerReached(bh.singularityGameAge)||bh.energyPeak<B.HORIZON_LOG)return {ok:false,why:'end timer'};
 const gain=B.singularityReward(bh,state.levels.Au||0,Math.max(B.HORIZON_LOG,bh.energyPeak),bh.darkMultiplier??1);
 if(gain===null)return {ok:false,why:'gain'};
 B.settleSingularity(bh,gain,state.cores,true);state.totalSingularities++;
 state.cores=0;state.dust=W.floor(W.mul(lower.dust,.01));state.earned=state.dust;state.rounds=0;state.bestCollapseGameTime=null;state.bestNovaTime=null;state.bestNovaGameTime=null;
 lower=reset(lower);
 const next={...anchor,...lower,bestNovaTime:null,bestNovaGameTime:null,blackhole:{...bh,energy:W.log(W.max(1,lower.energy)),energyPeak:W.log(W.max(1,lower.peak)),cores:'0'},levels:state.levels,cores:0,earnedCores:state.earnedCores,novaCount:state.novaCount,totalSingularities:state.totalSingularities,record:306,milestoneRecord:306,cap:306,capRaw,capReserve:capRaw-306,genesis:anchor.genesis?{...anchor.genesis}:undefined,starNodes:state.starNodes,starPrevious:state.starNodes,completedChallenges:state.completedChallenges};
 return {ok:true,next,H,peak,nova,gain,feed,time,novaDetails,timerProof:globalTimer?'whole-rung':'local-peak'};
}
module.exports={solve};

},
"./stable-orbit-recurrence.cjs":function(module,exports,require,process){
'use strict';
// Independently evaluated full-unlock orbit recurrence. No UI snapshots,
// no child-driver calls. Uses current wide arithmetic for initial parity.
// Fixed segment input; at a parent refresh, use new coefficients.
const fastDirect=require(process.env.OG_WIDE_PREFIX==='1'?'./fast-discrete-prefix-wide.cjs':'./fast-discrete-prefix.cjs'),direct=require('./direct-discrete-prefix.cjs'),makeLog=require('./stable-log-arithmetic.cjs').make,prefixLog=require('./stable-prefix-log.cjs').prefixLog;
const stats={direct:0,fallback:0,transfers:0,skippedTransfers:0,oldDominates:0,newDominates:0,nonDominant:0,historyTicks:0,historyVerified:0,historyFallback:0,maxHistory:0,oldDustDiscard:0,dustCount:0,oldEnergyDiscard:0,energyCount:0,stockPurchaseDiscard:0,stockPurchaseCount:0,transferFast:0,transferSlow:0};
function solve(o,ticks,{trace=false,discardLast=false,untilReset=Infinity,historyState=null}={}){
 o=require('./shared-model-options.cjs').effective(o);
 const W=OGWide,Q=process.env.OG_NUMERIC_LOG==='1'?makeLog(W):{...W,encode:x=>x,materialize:x=>x,numeric:x=>typeof x==='number'},{growth,period,upgradeCosts:uc}=OG_ORBITAL_DATA,f=o.resume;
 if(!f||o.nodes.length!==37||o.challenge!==null||o.challengeRewards.length!==8||o.milestoneRecord!==306||!o.lateBatch||!o.unboundedLateBuy||o.baseTimeFlow!==1||o.energyHardCap!==null||o.productionExponent!==1)throw Error('unsupported');
 const dt=.05*[1.25,o.timeFlow,1.2,...o.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const allprod=OGOrbitProduction.evaluate({nodes:Array.from({length:37},(_,i)=>i),achievementEffects:o.achievementEffects}).early,higherSpeed=o.extraSpeedFactors.reduce((a,[,v])=>W.mul(a,v),1);
 const charge=45*o.conjunctionChargeMultiplier*.8*.7,pricePower=o.priceExponent*.95,growthFactors=growth.map(g=>g**pricePower);
 const anomaly=1.2**37,fastMode=process.env.OG_FAST_PREFIX==='1',geometric=fastMode?growthFactors.map(fastDirect.constants):[],wellGeometric=fastMode?fastDirect.constants(7):undefined;
 const scaledOrbit=o.orbitFactors.map(v=>W.pow(W.mul(o.allOrbitMultiplier,v),1));
 const dm=2*Math.min(5,1+o.rounds/10)*3*2*Math.max(1,o.supernovaRecord-39);
 const passive=o.passiveFraction+o.milestonePassiveFraction;
 let E=f.energy,H=f.peak,S=W.floor(f.dust),earned=W.floor(f.earned),total=W.max(f.totalEarnedDust??0,earned),peak=W.max(W.max(f.totalPeak??0,o.totalPeak),H),rem=f.passiveRemainder||0;
 let L=f.gravity,gp=W.mul(1000,W.pow(7,L)),active=f.active,U=f.upgrades.slice(),ct=f.charge*Math.max(.01,charge*(U[5]?.75:1))/Math.max(.01,f.chargeTotal);
 let phase=f.autoTouchPhase||0,touchCount=f.autoTouchCount||0,over=f.overdriveCharge||0,age=f.roundProductionTime??(f.roundGameTime||0)*(dt/.05),gameAge=f.roundGameTime||0;
 let N=f.orbits.map(Q.encode),n=f.purchases.slice(),prices=f.pricePower!==undefined&&f.pricePower!==pricePower?OG_ORBITAL_DATA.base.map((v,i)=>W.mul(v,W.pow(growth[i],n[i]*pricePower))):f.prices.slice(),ph=f.orbitPhase.slice(),turns=f.orbitTurns.slice(),buys=n.reduce((a,b)=>a+b,0),pre=E,reward=f.reward;
 const historyMode=process.env.OG_HISTORY==='1',transferMode=process.env.OG_TRANSFER_LOG==='1'&&process.env.OG_NUMERIC_LOG==='1';
 const orbitScaleLogs=scaledOrbit.map(Q.log),orbitSpeedLogs=o.orbitSpeeds.map(Q.log),invPeriodLogs=period.map(v=>Math.log10(1/v));
 const stable=e=>e>=512&&e<=1e15;
 // Preserve each original operation's floating grouping. A wide
 // inventory times 1/period has a stable log; the following products
 // must also stay stable. If any intermediate leaves it, replay.
 function transferLog(i,factor,ratio){
  if(!Q.is(N[i])||!Q.is(factor)||!(ratio>0&&Number.isFinite(ratio)))return null;
  let e=-N[i]+invPeriodLogs[i];if(!stable(e))return null;
  e+=-factor;if(!stable(e))return null;
  e+=orbitScaleLogs[i];if(!stable(e))return null;
  e+=orbitSpeedLogs[i];if(!stable(e))return null;
  e+=Math.log10(ratio);return stable(e)?-e:null;
 }
 // A diagonal path stores an exact seed and the ordered operations
 // applied at subsequent ticks. No recombination/reassociation.
 const paths=historyState??N.map(x=>({seed:x,ops:[]}));
 const evaluate=path=>{let x=path.seed;for(const op of path.ops)x=Q.mul(Q.mul(Q.mul(Q.mul(x,op.invPeriod,op.factor),op.scaled),op.speed),op.turns);return x};
 if(historyMode)for(let i=0;i<8;i++){if(Q.materialize(evaluate(paths[i]))!==Q.materialize(N[i]))throw Error('history input '+i)}
 let rows=[],sampleTimes=[],recommended=OrbitalModel.isRecommended(reward,OrbitalModel.recommendationTarget(earned,S,0),gameAge);
 const dustLog=process.env.OG_DUST_LOG==='1';
 const DQ=dustLog?Q:{...W,encode:x=>x,materialize:x=>x,numeric:x=>typeof x==='number'};
 if(dustLog){H=DQ.encode(H);S=DQ.encode(S);earned=DQ.encode(earned);total=DQ.encode(total);peak=DQ.encode(peak);rem=DQ.encode(rem);reward=DQ.encode(reward)}
 const walletMode=process.env.OG_WALLET_LOG==='1';
 const P=walletMode?Q:{...W,encode:x=>x,materialize:x=>x,numeric:x=>typeof x==='number',is:()=>false};
 if(walletMode){E=P.encode(E);pre=E;gp=P.encode(gp);prices=prices.map(P.encode)}
 const rec=()=>DQ.cmp(reward,0)>0&&(DQ.cmp(reward,DQ.numeric(earned)&&DQ.numeric(S)?Math.max(1,Math.ceil(.5*Math.max(0,earned,S))):DQ.max(1,DQ.mul(.5,DQ.max(earned,S))))>=0||gameAge>=300-1e-7);
 const maxOver=()=>.1+.1*U[3]+.1+o.overdriveBonus;
 over=Math.min(maxOver(),Math.max(0,over));
 // Nine sorted price streams plus at most ten one-off upgrades. The
 // geometric prefix yields all bulk counts and total paid cost at once.
 // Scalar boundary remains identical to the existing model's rounding.
 function buy(stockLimit=8){
  const candidates=prices.map((value,k)=>({k,rank:k,value,log:P.log(value),node:{factor:growthFactors[k],geometric:geometric[k]}}));
  for(let i=0;i<10;i++)if(!U[i])candidates.push({k:9+i,rank:8+i,value:uc[i],log:Math.log10(uc[i])});
  candidates.push({k:8,rank:18,value:gp,log:P.log(gp),node:{factor:7,geometric:wellGeometric}});
  const cmp=(a,b)=>P.numeric(a.value)&&P.numeric(b.value)?a.value-b.value||a.rank-b.rank:a.log-b.log||a.rank-b.rank;
  candidates.sort(cmp);
  const head=candidates[0],numeric=P.numeric(E)&&P.numeric(head.value);
  if((numeric?head.value>E:head.log>P.log(E))&&!(numeric&&head.value-E<=1e-12*Math.max(1,head.value)))return;
  let walletLog=P.numeric(E)?null:P.log(E),normalized=false,dirty=false;
  const getLog=()=>walletLog??(walletLog=P.log(E));
  function debit(v,vl){
   if(P.numeric(E)&&P.numeric(v)){E=E>v?E-v:0;walletLog=null;return}
   const wl=getLog();if(wl<=vl){E=0;walletLog=-Infinity;dirty=false;return}
   const next=vl-wl<=-17?wl:wl+Math.log10(1-10**(vl-wl));
   if(next===wl&&normalized)return;
   if(!P.numeric(E)&&next>=300&&Number.isFinite(next)){
    if(walletMode&&next>=512&&next<=1e15){walletLog=next;normalized=true;dirty=true;return}
    const exp=Math.floor(next),center=Math.log10(10**(next-exp));
    if(exp+(center-1e-14)===next&&exp+(center+1e-14)===next){walletLog=next;normalized=true;dirty=true;return}
   }
   E=P.from(next);walletLog=P.is(E)?P.log(E):W.parseLog(E);normalized=next===walletLog;dirty=false;
  }
  const counts=Array(8).fill(0);
  function update(q,value,k){
   q.value=value;q.log=P.log(value);
   if(q.k<8){counts[q.k]+=k;prices[q.k]=value}else{L+=k;gp=value}
  }
  function bulk(){
   if(!candidates.length||candidates.some(q=>q.k>8))return;
   const streams=candidates.map(q=>({...q,paid:q.k!==8})),limit=Number.MAX_SAFE_INTEGER;
   let batch=fastMode?fastDirect.solve(P.log(E),streams,limit):process.env.OG_DIRECT_PREFIX==='1'?direct.solve(P.materialize(E),streams,limit):undefined;
   if(batch===undefined){stats.fallback++;batch=walletMode?prefixLog(P.log(E),streams,limit):OrbitalModel.purchasePrefix(E,streams,limit)}else stats.direct++;
   if(!batch)return;
   if(batch.cost!==-Infinity)debit(P.from(batch.cost),batch.cost);
   candidates.forEach((q,i)=>{const k=batch.counts[i];if(k)update(q,P.from(q.log+k*Math.log10(q.node.factor)),k)});
   candidates.sort(cmp);
  }
  let firstCount=0;
  for(const q of candidates.filter(q=>q.k<8?n[q.k]===0:q.k===8?L===0:true)){
   const numeric=P.numeric(q.value)&&P.numeric(E);
   if((numeric?q.value>E:q.log>getLog())&&!(numeric&&q.value-E<=1e-12*Math.max(1,q.value)))break;
   if(q.k<=8){if(q.k<8)debit(q.value,q.log);update(q,P.mul(q.value,q.node.factor),1)}
   else{candidates.splice(candidates.indexOf(q),1);debit(q.value,q.log);U[q.k-9]=1;if(q.k===14)ct*=.75}
   firstCount++;
  }
  if(firstCount)candidates.sort(cmp);if(dirty){E=P.from(walletLog);dirty=false}
  bulk();
  for(let j=firstCount;j<2000;j++){
   const q=candidates[0];if(!q)break;
   const numeric=P.numeric(q.value)&&P.numeric(E);
   if((numeric?q.value>E:q.log>getLog())&&!(numeric&&q.value-E<=1e-12*Math.max(1,q.value)))break;
   if(q.k<=8){if(q.k<8)debit(q.value,q.log);update(q,P.mul(q.value,q.node.factor),1);candidates.sort(cmp)}
   else{candidates.shift();debit(q.value,q.log);U[q.k-9]=1;if(q.k===14)ct*=.75;bulk()}
  }
  if(dirty)E=P.from(walletLog);
  for(let i=0;i<8;i++)if(counts[i]){
   const k=counts[i];n[i]+=k;buys+=k;if(i>=stockLimit)continue;const prior=N[i];
   if(Q.numeric(N[i])&&Number.isSafeInteger(N[i])&&N[i]<=Number.MAX_SAFE_INTEGER-k)N[i]+=k;
   else for(let j=0;j<k;j++){const v=Q.add(N[i],1);if(v===N[i])break;N[i]=v}
   if(historyMode){stats.stockPurchaseCount++;if(N[i]===prior)stats.stockPurchaseDiscard++;else paths[i]={seed:N[i],ops:[]}}

  }
 }
 for(let k=0;k<ticks;k++){
  const discard=discardLast&&k===ticks-1;
  const remaining=untilReset-k-1,live=Math.min(8,Math.max(1,remaining+1));
  phase+=Math.max(0,o.autoTouchRate)*dt;const touches=Math.floor(phase+1e-10);phase=Math.max(0,phase-touches);touchCount+=touches;
  over=Math.min(maxOver(),Math.max(0,over-.05*.5*o.overdriveDecay*.05)+touches*.04);
  if(active<=1e-9){ct=Math.max(0,ct-dt);if(ct<=1e-9){active=8+4+o.conjunctionDurationBonus;ct=charge*(U[5]?.75:1)}}
  const Rules=OGOrbitalRules,tier=Rules.tierBase({upgrade:U[4],star:true,bonus:o.tierBonus,anomaly:true}),A=active>1e-9,well=Rules.wellFactor({level:L,upgrade:U[7],star23:true,star26:true,bonus:o.wellBonus,anomaly:true});
  const rev=Rules.revolution({well,upgrade:U[2],star:true,constellation:true,element:o.orbitSpeedMultiplier,active:A,conjunctionStar:true,overdrive:1+Math.min(maxOver(),over),higher:higherSpeed,allOrbit:allprod});
  if(rev.wide)throw new RangeError('Reduced recurrence requires finite physical speeds');
  const G=rev.combined,revolution=rev.value;
  const turn=period.map((v,i)=>revolution/v*(U[6]&&i>=4?1.5:1)*(i>=6?2:1)*(o.orbitSpeeds[i]??1)),cycles=Array(8).fill(0);
  for(let i=0;i<(discard?1:live);i++)if(Q.cmp(N[i],0)>0){const advance=dt*turn[i],sum=ph[i]+advance;cycles[i]=Math.floor(sum+1e-10);ph[i]=Math.max(0,sum-cycles[i]);turns[i]+=advance}
  const earnedFactor=(1+DQ.log(DQ.add(1,earned)))**2,dustFactor=dustLog?DQ.pow(DQ.add(1,S),.5+.1+o.dustExponentBonus):Q.pow(Q.add(1,S),.5+.1+o.dustExponentBonus),tier0=Q.pow(tier,Math.floor(n[0]/10));
  let em=Q.mul(U[0]?2:1,U[1]?1+.02*buys:1,5,earnedFactor,dustFactor,1+L/10);
  em=Q.mul(em,o.energyMultiplier,anomaly);
  if(A)em=Q.mul(em,2,o.conjunctionMultiplier,5,2,1.5);
  const w=Rules.windEnergy(gameAge),logmul=U[8]?1+Math.max(0,Q.log(Q.max(E,1))):1;
  let boost=Q.mul(tier0,allprod,em,w,logmul,2);boost=Q.mul(boost,o.allOrbitMultiplier,o.orbitFactors[0]);
  boost=Q.pow(Q.mul(Q.pow(boost,1.05),revolution),1);boost=Q.mul(boost,o.orbitSpeeds[0]);
  if(historyMode){stats.historyTicks++;const v=evaluate(paths[0]);if(Q.materialize(v)!==Q.materialize(N[0]))throw Error('diagonal path mismatch');stats.historyVerified++;stats.maxHistory=Math.max(stats.maxHistory,paths[0].ops.length)}
  const production=Q.mul(N[0],boost);
  let touch=Q.mul(Q.max(1,Q.mul(production,.005)),U[3]?3:1,10);if(o.clickMultiplier!==1)touch=Q.mul(touch,o.clickMultiplier);
  const priorE=E,added=Q.add(dt,Q.mul(touch,touches));
  E=Q.add(E,added);if(cycles[0]>0)E=Q.add(E,Q.mul(production,cycles[0]/turn[0]));
  if(historyMode){stats.energyCount++;let without=added;if(cycles[0]>0)without=Q.add(without,Q.mul(production,cycles[0]/turn[0]));if(Q.materialize(without)===Q.materialize(E))stats.oldEnergyDiscard++}
  E=walletMode?E:Q.materialize(E);
  stats.skippedTransfers+=8-(discard?1:live);
  if(!discard)for(let i=1;i<live;i++){
   stats.transfers++;
   const factor=Q.pow(Q.mul(G,Q.pow(tier,Math.floor(n[i]/10)),U[6]&&i>=4?1.5:1,i>=6?2:1,i<4?2:1),1);
   if(cycles[i]>0){
    const ratio=cycles[i]/turn[i];
    let gain=transferMode?transferLog(i,factor,ratio):null;
    if(gain===null){
     if(transferMode)stats.transferSlow++;
     let rate=Q.mul(N[i],1/period[i],factor);
     rate=Q.mul(rate,scaledOrbit[i]);rate=Q.mul(rate,o.orbitSpeeds[i]);gain=Q.mul(rate,ratio);
    }else stats.transferFast++;
    const old=N[i-1];
    if(process.env.OG_DOMINANCE_STATS==='1'){
     const gap=Q.log(gain)-Q.log(old);
     if(gap>=17)stats.newDominates++;else if(gap<=-17)stats.oldDominates++;else stats.nonDominant++;
    }
    N[i-1]=Q.add(old,gain);
    if(historyMode){
     if(N[i-1]===gain){const path=paths[i];paths[i-1]={seed:path.seed,ops:[...path.ops,{invPeriod:1/period[i],factor,scaled:scaledOrbit[i],speed:o.orbitSpeeds[i],turns:cycles[i]/turn[i]}]}}
     else if(N[i-1]!==old){stats.historyFallback++;paths[i-1]={seed:N[i-1],ops:[]}}
    }
   }
  }
  if(A)active-=dt;H=DQ.max(H,walletMode&&!dustLog?P.materialize(E):E);peak=DQ.max(peak,H);
  // Full-unlock cycle only: use the canonical capped reward, including identical product grouping.
  reward=DQ.encode(Rules.dustReward(DQ.materialize(H),306,W.mul(o.dustMultiplier,dm,U[9]?2:1)));
  if(DQ.cmp(H,1e12)>=0){const raw=DQ.add(rem,DQ.mul(reward,passive*dt)),gain=DQ.floor(raw);rem=DQ.sub(raw,gain);S=DQ.add(S,gain);if(historyMode){stats.dustCount++;if(S===gain)stats.oldDustDiscard++}earned=DQ.add(earned,gain);total=DQ.add(total,gain)}
  gameAge+=.05;age+=dt;pre=E;if(!discard)buy(Math.min(8,Math.max(0,remaining)));
  const oldRecommended=recommended;
  recommended=rec();
  if((k+1)%2===0||k===ticks-1||recommended!==oldRecommended)sampleTimes.push((k+1)*.05);
  if(trace)rows.push({energy:P.materialize(E),prePurchaseEnergy:P.materialize(pre),peak:DQ.materialize(H),dust:DQ.materialize(S),earned:DQ.materialize(earned),gravity:L,purchases:n.slice(),orbits:N.map(Q.materialize),prices:prices.map(P.materialize)});
 }
 return {energy:P.materialize(E),prePurchaseEnergy:P.materialize(pre),peak:DQ.materialize(H),totalPeak:DQ.materialize(peak),dust:DQ.materialize(S),earned:DQ.materialize(earned),totalEarnedDust:DQ.materialize(total),passiveRemainder:DQ.materialize(rem),reward:DQ.materialize(reward),gravity:L,gravityPrice:P.materialize(gp),orbits:N.map(Q.materialize),purchases:n,prices:prices.map(P.materialize),upgrades:U,orbitPhase:ph,orbitTurns:turns,autoTouchPhase:phase,autoTouchCount:touchCount,overdriveCharge:over,active:Math.max(0,active),charge:ct,roundGameTime:gameAge,roundProductionTime:age,rows,sampleTimes,...(historyMode?{history:paths}:{})};
}
module.exports={solve,stats};

},
"./fast-discrete-prefix.cjs":function(module,exports,require,process){
'use strict';
const ln=Math.LN10,eps=1e-7;
const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
function constants(factor){
 const r=Math.log10(factor),den=-Math.expm1(-r*ln);return {r,den,tail:Math.log10(1/den)};
}
// Same guard as the prior direct-edge experiment. Cache only the constant
// geometric factors. Recompute the ordered floating-point sum at each edge.
function solve(B,streams,limit){
 if(!(B>=1e4&&B<1e7)||limit!==Number.MAX_SAFE_INTEGER||!streams.length)return undefined;
 const len=streams.length,c=new Array(len),terms=new Array(len),edges=new Array(len),params=new Array(len);
 let C=1,min=Infinity,n=0,cost=-Infinity;
 for(let i=0;i<len;i++){
  const q=streams[i],v=q.node.geometric??constants(q.node.factor);
  if(!Number.isFinite(q.log)||q.log<0||!(v.r>.05&&Number.isFinite(v.r)))return undefined;
  params[i]=v;min=Math.min(min,q.log);if(q.paid!==false)C+=1/v.den;
 }
 if(B-min<=8)return undefined;
 // Match original C=1+sum(...) grouping, not sum starting at one.
 let sum=0;for(let i=0;i<len;i++)if(streams[i].paid!==false)sum+=1/params[i].den;C=1+sum;
 const x=B-Math.log10(C)-eps;
 if(x<=min-1)return undefined;
 function term(i,k){
  const {r,den,tail}=params[i],a=streams[i].log;
  return k&&streams[i].paid!==false?a+(k-1)*r+(k*r*ln>=40?tail:Math.log10(-Math.expm1(-k*r*ln)/den)):-Infinity;
 }
 for(let i=0;i<len;i++){
  const a=streams[i].log,r=params[i].r,k=Math.max(0,Math.floor((x-a)/r)+1);
  if(!Number.isSafeInteger(k))return undefined;
  c[i]=k;n+=k;terms[i]=term(i,k);if(k&&streams[i].paid!==false)cost=plus(cost,terms[i]);edges[i]=a+k*r;
 }
 if(n<32||n>limit||plus(cost,x)>B-1e-9)return undefined;
 for(let j=0;j<64;j++){
  let edge=Infinity;for(let i=0;i<len;i++)edge=Math.min(edge,edges[i]);
  if(edge>B+eps)return {counts:c,n,cost};
  if(edge>B-eps)return undefined;
  let nextCost=-Infinity,nextN=n;
  for(let i=0;i<len;i++){
   const a=streams[i].log,r=params[i].r,k=c[i],l=Math.max(0,Math.floor((edge-eps-a)/r)+1),h=Math.max(0,Math.floor((edge+eps-a)/r)+1);
   if(l!==k||h!==k+(edges[i]===edge?1:0))return undefined;
   if(h!==k)nextN++;
   if(h&&streams[i].paid!==false)nextCost=plus(nextCost,h===k?terms[i]:term(i,h));
  }
  if(nextN<=n||nextN>limit)return undefined;
  if(plus(nextCost,edge+eps)<=B-1e-9-eps){
   for(let i=0;i<len;i++)if(edges[i]===edge){c[i]++;terms[i]=term(i,c[i]);edges[i]=streams[i].log+c[i]*params[i].r}
   n=nextN;cost=nextCost;continue;
  }
  if(plus(nextCost,edge-eps)>B-1e-9+eps)return {counts:c,n,cost};
  return undefined;
 }
 return undefined;
}
module.exports={solve,constants};

},
"./direct-discrete-prefix.cjs":function(module,exports,require,process){
'use strict';
// Direct discrete event search, equivalent to original prefix predicate
// when both sides of a price edge can be separated with a safe margin.
// Fall back to the original bisection on ambiguous boundaries.
function solve(wallet,streams,limit){
 const W=OGWide,B=W.log(wallet),ln=Math.LN10;
 if(!(B>=1e4&&B<1e7)||limit!==Number.MAX_SAFE_INTEGER||!streams.length)return undefined;
 const a=streams.map(q=>q.log),r=streams.map(q=>Math.log10(q.node.factor)),den=r.map(g=>-Math.expm1(-g*ln)),tail=den.map(d=>Math.log10(1/d));
 if(a.some(v=>!Number.isFinite(v)||v<0)||r.some(g=>!(g>.05&&Number.isFinite(g))))return undefined;
 const eps=1e-7,len=a.length,C=1+den.reduce((v,d,i)=>v+(streams[i].paid===false?0:1/d),0);
 const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
 const counts=x=>a.map((v,i)=>Math.max(0,Math.floor((x-v)/r[i])+1));
 function evalAt(x){
  const c=counts(x),n=c.reduce((v,k)=>v+k,0);let cost=-Infinity;
  if(n>limit)return null;
  for(let i=0;i<len;i++)if(c[i]&&streams[i].paid!==false){
   const k=c[i],g=r[i];cost=plus(cost,a[i]+(k-1)*g+(k*g*ln>=40?tail[i]:Math.log10(-Math.expm1(-k*g*ln)/den[i])));
  }
  return {counts:c,n,cost};
 }
 const x=B-Math.log10(C)-eps;
 if(B-Math.min(...a)<=8||x<=Math.min(...a)-1)return undefined;
 let v=evalAt(x);
 if(!v||v.n<32||plus(v.cost,x)>B-1e-9)return undefined;
 for(let j=0;j<64;j++){
  const edge=Math.min(...a.map((v,i)=>v+v0(i)*r[i]));
  function v0(i){return v.counts[i]}
  if(edge>B+eps)return v;
  if(edge>B-eps)return undefined;
  const l=evalAt(edge-eps),h=evalAt(edge+eps);
  if(!l||!h||l.counts.some((k,i)=>k!==v.counts[i])||h.n<=v.n||h.counts.some((k,i)=>k-v.counts[i]>1))return undefined;
  // Reject clustered edges unless all new counts share exactly one edge.
  // Otherwise a possible intermediate prefix may be missed.
  if(h.counts.some((k,i)=>k>v.counts[i]&&a[i]+v.counts[i]*r[i]!==edge))return undefined;
  if(plus(h.cost,edge+eps)<=B-1e-9-eps){v=h;continue}
  if(plus(h.cost,edge-eps)>B-1e-9+eps)return v;
  return undefined;
 }
 return undefined;
}
module.exports={solve};

},
"./stable-log-arithmetic.cjs":function(module,exports,require,process){
'use strict';
// Private representation of nonnegative resources only. A negative
// finite number encodes a stable wide exponent. External W semantics
// (including mantissa formatting) are unchanged at the boundary.
function make(W){
 const is=x=>typeof x==='number'&&x<0;
 const stable=e=>e>=512&&e<=1e15;
 const log=x=>is(x)?-x:W.log(x);
 const from=e=>stable(e)?-e:W.from(e);
 const encode=x=>{
  if(typeof x!=='string')return x;
  const e=W.log(x);return stable(e)&&W.from(e)===x?-e:x;
 };
 const materialize=x=>is(x)?W.from(-x):x;
 const numeric=x=>typeof x==='number'&&!is(x);
 const cmp=(a,b)=>a===b?0:numeric(a)&&numeric(b)?Math.sign(a-b):Math.sign(log(a)-log(b));
 const add=(a,b)=>{
  if(a===0)return b;if(b===0)return a;
  if(numeric(a)&&numeric(b)&&a+b<1e300)return a+b;
  const x=log(a),y=log(b),m=Math.max(x,y);
  // In this stable range addition with a gap of 17 or more has exactly
  // zero log correction: binary64 rounds 1+1e-17 to one.
  return from(Math.abs(x-y)>=17?m:m+Math.log10(1+10**(-Math.abs(x-y))));
 };
 const sub=(a,b)=>{
  if(numeric(a)&&numeric(b))return a>b?a-b:0;
  if(a===b)return 0;
  const x=log(a),y=log(b);return x<=y?0:from(x+Math.log10(1-10**(y-x)));
 };
 const mul=(...a)=>{
  let x=1,wide=null;
  for(const y of a){
   if(y===0||wide===null&&x===0){x=0;wide=null;continue}
   if(wide===null&&numeric(x)&&numeric(y)&&x*y<1e300){x*=y;continue}
   const e=(wide===null?log(x):wide)+log(y);
   if(stable(e))wide=e;else{x=W.from(e);wide=null}
  }
  return wide===null?x:-wide;
 };
 const pow=(a,b)=>b===0?1:numeric(a)&&a**b<1e300?a**b:from(log(a)*b);
 return {is,log,from,encode,materialize,numeric,cmp,add,sub,mul,pow,floor:a=>numeric(a)?Math.floor(a):a,max:(a,b)=>cmp(a,b)>=0?a:b};
}
module.exports={make};

},
"./stable-prefix-log.cjs":function(module,exports,require,process){
'use strict';
function prefixLog(B,streams,limit){
 const ln=Math.LN10;
 if(!Number.isFinite(B)||!streams.length||limit<2)return null;
 const first=streams.map(q=>q.log),r=streams.map(q=>Math.log10(q.node.factor)),den=r.map(g=>-Math.expm1(-g*ln)),infiniteCost=den.map(d=>Math.log10(1/d));
 const len=first.length;
 const countAt=(x,out=new Array(len))=>{for(let i=0;i<len;i++)out[i]=Math.max(0,Math.floor((x-first[i])/r[i])+1);return out};
 const same=(a,b)=>{for(let i=0;i<len;i++)if(a[i]!==b[i])return false;return true};
 let lo=Math.min(...first)-1,hi=Math.min(B,...first.map((v,i)=>v+limit*r[i])),best=null;
 let upperCounts=countAt(hi),upperCost,upperN,upperRevision=0,checkedBest=null,checkedRevision=-1;
 const discreteGuard=B>=0&&B<1e7&&first.every(v=>Number.isFinite(v)&&v>=0)&&r.every(v=>Number.isFinite(v)&&v>0);
 let lastCounts=null,lastCost=-Infinity,lastN=0;const scratch=new Array(len);
 const plus=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
 // A geometric upper bound narrows the feasible cutoff to a few decades,
 // rather than the entire wallet exponent. Verify the candidate using the
 // original discrete predicate before using it as the lower bracket.
 if(B<1e7&&B>=0&&hi-lo>8){
  const C=1+den.reduce((v,d,i)=>v+(streams[i].paid===false?0:1/d),0);
  const x=Math.min(hi,B-Math.log10(C)-1e-7);
  if(x>lo){
   const counts=countAt(x),n=counts.reduce((a,b)=>a+b,0);
   let cost=-Infinity;
   if(n<=limit){
    for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+(k*g*ln>=40?infiniteCost[i]:Math.log10(-Math.expm1(-k*g*ln)/den[i])))}
    if(plus(cost,x)<=B-1e-9){lo=x;best={counts,n,cost}}
   }
  }
 }
 for(let j=0;j<52;j++){
  const priorLo=lo,priorHi=hi,x=lo+(hi-lo)*.5,counts=countAt(x,scratch);
  let cost,n;
  // Identical discrete purchase counts have identical geometric cost.
  // Only the cutoff reserve changes; keep the original feasibility test.
  if(lastCounts&&same(counts,lastCounts)){cost=lastCost;n=lastN}else{
   n=0;for(let i=0;i<len;i++)n+=counts[i];cost=-Infinity;
   if(n<=limit)for(let i=0;i<counts.length;i++)if(counts[i]&&streams[i].paid!==false){const k=counts[i],g=r[i];cost=plus(cost,first[i]+(k-1)*g+(k*g*ln>=40?infiniteCost[i]:Math.log10(-Math.expm1(-k*g*ln)/den[i])))}
   if(lastCounts)for(let i=0;i<len;i++)lastCounts[i]=counts[i];else lastCounts=counts.slice();lastCost=cost;lastN=n;
  }
  if(n<=limit&&plus(cost,x)<=B-1e-9){lo=x;if(!best||!same(best.counts,counts))best={counts:counts.slice(),n,cost}}else{hi=x;if(!same(upperCounts,counts))upperRevision++;for(let i=0;i<len;i++)upperCounts[i]=counts[i];upperCost=cost;upperN=n}
  // Counts are componentwise monotone in the cutoff. Once both bounds
  // agree, every later feasible midpoint has the same discrete prefix,
  // including identical geometric costs; further bisection cannot change it.
  if(best&&same(best.counts,upperCounts))break;
  // If only one more discrete purchase fits between the two bounds,
  // test that prefix at a conservative lower bound on its first possible
  // cutoff. No need to resolve the continuous reserve threshold itself.
  // Limit the proof to nonnegative price logs below 1e7; 1e-7 is larger
  // than the roundoff in the count boundary and log-sum in this range.
  if(discreteGuard&&best&&upperCost!==undefined&&hi-lo<.1&&(checkedBest!==best||checkedRevision!==upperRevision)){
   checkedBest=best;checkedRevision=upperRevision;
   let next=-1,valid=true;
   for(let i=0;i<len;i++){
    const d=upperCounts[i]-best.counts[i];
    if(d===0)continue;
    if(d!==1||next!==-1){valid=false;break}
    next=i;
   }
   if(valid&&next!==-1&&Number.isSafeInteger(best.counts[next])){
    const edge=first[next]+best.counts[next]*r[next]-1e-7;
    if(upperN>limit||plus(upperCost,edge)>B+1e-7)break;
   }
  }
  // A rounded midpoint may equal one bracket endpoint. If neither
  // endpoint moved, all later deterministic iterations are identical.
  if(lo===priorLo&&hi===priorHi)break;
 }
 return best?.n>=32?best:null;
}

module.exports={prefixLog};

},
"./shared-model-options.cjs":function(module,exports,require,process){
'use strict';
// Coefficients for independent research equations. Never pass effective()
// to the actual simulator, which resolves these modifiers itself.
function effective(o){
 const achievementEffects=OGOrbitProduction.fromOptions(o);
 return {...o,achievementEffects,achievementMultiplier:achievementEffects.multiplier,...OGOrbitProduction.lowerModifiers(o,achievementEffects)};
}
function nova(cfg,...sources){return OGOrbitProduction.novaMultiplier(OGOrbitProduction.fromOptions(cfg),...sources)}
// Full-unlock e306 only. Monotone, bounded passive grant from the canonical reward.
function dustGrantLog(o,peakLog,dt,upgrades){
 const W=OGWide,m=W.mul(o.dustMultiplier,2*3*2*267,upgrades?2:1);
 return W.log(W.mul(OGOrbitalRules.dustReward(W.from(peakLog),306,m),(o.passiveFraction+o.milestonePassiveFraction)*dt));
}
module.exports={effective,nova,dustGrantLog};

},
"./phase-coordinate-sum.cjs":function(module,exports,require,process){
'use strict';
// Use x_j = activeBefore(40*j)/40, not calendar cycle j.
// The scalar mass enclosure becomes affine in x without pulse jitter.
// Dust invariant uses worst possible increment of x (19/40..1 here).
const C=require('./phase-clock-macro.cjs'),M=require('./phase-macro-envelope.cjs'),F=require('./affine-cycle-envelope.cjs'),S=require('./phase-class-sum.cjs'),E=require('./block-end-state.cjs');
const log=Math.log10,T=require('./phase-moments.cjs');
function cubic(a,b,n){const t=n*(n-1)/2,u=t*(2*n-1)/3;return n*a**3+3*a*a*b*t+3*a*b*b*u+b**3*t*t}
function total(r,n,upper){
 if(!n)return -Infinity;
 const g=upper?r.hi.H:r.lo.H,a=upper?g:r.active.H,scale=Math.max(F.val(g,r.x(n-1)),F.val(a,r.x(n-1))),p=r.classes.period,dx=r.x(p);
 let sum=0;
 // Each residue has x_{j+kp}=x_j+k*x_p; closed cubic sum.
 for(let j=0;j<Math.min(n,p);j++){
  const m=1+Math.floor((n-1-j)/p),h=upper||r.classes.set.has(j)?g:a;
  sum+=cubic(F.val(h,r.x(j))/scale,h[1]*dx/scale,m);
 }
 return 3*log(scale)+log(sum);
}
function balance(r,n,upper){
 if(!n)return r.base.r.dm0;
 const b=OGBlackHole.add(r.base.r.dm0,(r.moments?T.total(r,n,upper):total(r,n,upper))+r.base.r.K)+(upper?2e-6:-2e-6);
 return upper?Math.min(b,F.balance(r.base.r,n,true)):Math.max(b,S.balance(r.classBase,n,false));
}
function solve(anchor,cfg,n){
 const classBase=S.solve(anchor,cfg,n);if(!classBase.ok)return classBase;
 const base=classBase.base,s=anchor.blackhole,B=OGBlackHole,d=B.derive(s),clock=C.schedule(s),classes=classBase.classes,x=j=>clock.activeBefore(40*j)/40;
 const flow=E.lowerOptions(anchor,cfg,s,0).flow,rate=d.growth/d.p*(flow/d.p)*2,pmax=d.p+4*(1-d.spin);
 const minShift=classes.minActive/40;
 const phaseMacro={extent:x(n-1),dustShift:[1,minShift],massLo:[s.mass-1e-5,rate*d.p],massHi:[s.mass+rate*pmax+1e-5,rate*pmax]};
 const coarse={...base.coarse,phaseMacro},lo=F.line(anchor,cfg,coarse,false),hi=lo&&F.line(anchor,cfg,coarse,true,lo.D[1]);
 if(!lo||!hi||lo.D[1]<0||hi.D[1]<0)return {ok:false,why:'coordinate invariant'};
 const active=F.cycle(anchor,cfg,{...coarse,phaseMacro:{...phaseMacro,activeLower:true}},false,lo.D,phaseMacro.extent);
 if(!active||active.H[0]<=0||lo.H[0]<=0||hi.H[0]<=0||[lo,hi,active].some(a=>a.H[1]<0))return {ok:false,why:'coordinate line'};
 const r={ok:true,n,safe:base.safe,base,classBase,lo,hi,active,classes,x,minShift};
 r.moments=T.prepare(x,classes);r.dm=[balance(r,n,false),balance(r,n,true)];
 // The earliest event bounds have already been intersected with
 // the coarse bounds. Keeping the earlier coarse cutoff would
 // discard the extra exclusion proof supplied by the tighter model.
 r.coarseSafe=base.safe;const e=events(anchor,cfg,r);r.unrefinedSafe=e.safe;r.eventBounds=refineElement(anchor,cfg,r,e);r.safe=r.eventBounds.safe;
 return r;
}
// A first crossing of an affine line in active-time coordinates is
// invertible on the integer grid. Validate neighbors against the
// original predicate; fall back to bisection on rounding ambiguity.
function affineFirst(clock,line,target,n,classes=null){
 const [a,b]=line,test=j=>F.val(line,clock.activeBefore(40*j)/40)>=target;
 if(!test(n-1))return null;
 let j=0;
 if(!test(0)){
  const k=Math.ceil(40*(target-a)/b),tick=clock.tickForActive(k);
  j=tick===null?-1:Math.ceil(tick/40);
  if(j>0&&j<n&&test(j-1))j--;
  if(j>=0&&j<n&&!test(j))j++;
  if(!(j>=0&&j<n&&test(j)&&(j===0||!test(j-1)))){
   let l=-1,h=n-1;while(h-l>1){const m=l+Math.floor((h-l)/2);if(test(m))h=m;else l=m}j=h;
  }
 }
 if(classes)j+=classes.nextActive[j%classes.period];
 return j<n?j+1:null;
}
function events(anchor,cfg,r){
 if(r.eventBounds)return r.eventBounds;
 const B=OGBlackHole,W=OGWide,P=OGSupernovaProgression;
 const first=(test,active=false)=>{
  if(!test(r.n-1))return null;
  let l=-1,h=r.n-1;while(h-l>1){const m=l+Math.floor((h-l)/2);if(test(m))h=m;else l=m}
  if(active)h+=r.classes.nextActive[h%r.classes.period];
  return h<r.n?h+1:null;
 };
 const earliest=(...a)=>{const v=a.filter(x=>x!==null);return v.length?Math.min(...v):null};
 const latest=(...a)=>{const v=a.filter(x=>x!==null);return v.length?Math.max(...v):null};
 const old=r.base.events,target=anchor.genesis.requirementLog,clock=C.schedule(anchor.blackhole);
 const disk=[first(j=>balance(r,j+1,true)>=B.derive(anchor.blackhole).costs[0]-1e-10),first(j=>balance(r,j+1,false)>=B.derive(anchor.blackhole).costs[0]-1e-10)];
 const h=E.lowerOptions(anchor,cfg,anchor.blackhole,0).h;
 const reward=(line,j,upper)=>{
  const q=W.log(P.rewardAt(W.from(F.val(line.first,r.x(j))),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+(upper?1e-6:-1e-6);
  if(!r.base.coarse.mayAutoFeed)return q;
  return upper?(line.first[1]>=0?F.elementWalletUpper(anchor,cfg,j,q):q):q+log(1-B.AUTO_FEED_FRACTION)-1e-6;
 };
 const price=old.element.price;
 const element=price===undefined?[null,null]:[first(j=>reward(r.hi,j,true)>=price),earliest(first(j=>reward(r.lo,j,false)>=price),first(j=>reward(r.active,j,false)>=price,true))];
 const tick=(line,active)=>{
  const j=affineFirst(clock,line.H,target,r.n,active?r.classes:null);if(j===null)return null;
  const k=line.rows.findIndex(y=>F.val(y,r.x(j-1))>=target);
  return k<0?null:(j-1)*40+k+1;
 };
 const g=[tick(r.hi,false),earliest(tick(r.lo,false),tick(r.active,true))];
 // Intersect independent envelopes; null earliest means excluded
 // through n, null latest means no guaranteed crossing in horizon.
 const lower=(a,b)=>a===null||b===null?null:Math.max(a,b);
 const upper=(a,b)=>earliest(a,b);
 const merge=(a,b)=>[lower(a[0],b[0]),upper(a[1],b[1])];
 const genesisTicks=merge(old.genesisTicks,g),result={element:{...old.element,range:merge(old.element.range,element)},disk:merge(old.disk,disk),genesisTicks,genesis:genesisTicks.map(t=>t===null?null:Math.ceil(t/40))};
 if(price!==undefined)result.element.thresholds={full:F.elementEnergyThreshold(anchor,cfg,price),afterFeed:F.elementEnergyThreshold(anchor,cfg,price,{feed:true})};
 const all=[result.element.range[0],result.disk[0],result.genesis[0]].filter(v=>v!==null);
 result.safe=all.length?Math.min(r.n,Math.max(0,Math.min(...all)-1)):r.n;
 return result;
}
// The first possible element event can be pessimistic because the
// invariant bounds dust at every cycle, including the starting one.
// Query the already-proved preceding endpoint, then compute ONLY
// the next reset's first production tick, not all 40 ticks.
// No actual future snapshot is used; never cross an earlier mutation.
function refineElement(anchor,cfg,r,e,{maxChecks=8}={}){
 const B=OGBlackHole,W=OGWide,P=OGSupernovaProgression,s=anchor.blackhole;
 const result={...e,element:{...e.element,range:e.element.range.slice()}};
 const [initial,latest]=e.element.range;
 if(initial===null||!Number.isFinite(e.element.price)||initial>e.safe+1)return result;
 if(anchor.gravity!==0||anchor.roundProductionTime!==0||anchor.upgrades?.length!==10||!anchor.upgrades.every(x=>x===0)||!anchor.purchases?.every((v,i)=>v===(i<4?10:0))||!anchor.orbits?.every((v,i)=>v===(i<4?10:0)))return result;
 const End=require('./phase-coordinate-end.cjs');
 const firstOther=Math.min(e.disk[0]??Infinity,e.genesis[0]??Infinity);
 let candidate=initial,checks=[];
 for(let count=0;count<maxChecks&&candidate<=r.n&&candidate<firstOther;count++){
  if(latest!==null&&candidate>=latest)break;
  const j=candidate-1;
  const prior=j?End.endpoint(anchor,cfg,r,j,{counterfactual:true}):{mass:[s.mass,s.mass],swallowed:[s.swallowed,s.swallowed],dm:[B.log(s.dm),B.log(s.dm)],earned:[B.log(s.earned),B.log(s.earned)],dust:[W.log(anchor.dust),W.log(anchor.dust)],singularities:s.singularities};
  if(!prior)break;
  const bh={...structuredClone(s),mass:prior.mass[1],peak:Math.max(s.peak,prior.mass[1]),swallowed:prior.swallowed[1],dm:B.storeLog(prior.dm[1]),earned:B.storeLog(prior.earned[1]),singularities:prior.singularities,active:true,radiation:0};
  const {o,h}=E.lowerOptions(anchor,cfg,bh,0);
  const a=F.segment(o,W.log(anchor.energy),[prior.dust[1],0],[W.log(o.energyMultiplier),0],1,0,true,{resetFirst:true});
  if(!a||!Number.isFinite(a.H[0])||a.H[0]<306)break;
  const q=W.log(P.rewardAt(W.from(a.H[0]),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+1e-6;
  const mandatory=cfg.automation?.blackhole?.feed&&B.voidAutomationUnlocked(bh,1)&&B.derive(bh).spin<B.AUTO_FEED_STOP_SPIN-1e-10&&q>=3;
  const wallet=q+(mandatory?log(1-B.AUTO_FEED_FRACTION)+1e-6:0);
  checks.push({cycle:candidate,firstEnergyUpper:a.H[0],rewardLogUpper:q,walletLogUpper:wallet,mandatory});
  if(!(wallet<e.element.price-1e-8))break;
  candidate++;
 }
 result.element.range[0]=candidate>r.n?null:candidate;
 result.element.refinement={initial,checks};
 const all=[result.element.range[0],result.disk[0],result.genesis[0]].filter(v=>v!==null);
 result.safe=all.length?Math.min(r.n,Math.max(0,Math.min(...all)-1)):r.n;
 return result;
}

module.exports={solve,balance,total,events,refineElement,affineFirst};

},
"./phase-macro-envelope.cjs":function(module,exports,require,process){
'use strict';
// Cross-phase coarse affine candidate. Every input is from the anchor.
// The lower/upper time factors deliberately ignore the phase profile
// within each 2s cycle, so this is conservative and may be too wide.
const C=require('./phase-clock-macro.cjs'),E=require('./block-end-state.cjs'),F=require('./affine-cycle-envelope.cjs'),Boundary=require('./stable-saturation-boundary.cjs');
const log=Math.log10;
function solve(anchor,cfg,n){
 // No collapse settlements inside a stable block (including pre-Nova).
 if(cfg.autoCollapse!==false||cfg.automation?.collapse!==false)return {ok:false,why:'collapse'};
 const W=OGWide,B=OGBlackHole,P=OGSupernovaProgression,R=OGGenesisRuntime,s=anchor.blackhole,d=B.derive(s),clock=C.schedule(s);
 if(!clock||n<1||!Number.isSafeInteger(40*n)||s.singularities<20||anchor.cap!==306||anchor.record!==306||anchor.cores!==0||anchor.rounds!==0||anchor.starNodes.length!==37||anchor.completedChallenges.length!==8||anchor.challenge!==null||s.levels[1]!==10||s.levels[2]!==10)return {ok:false,why:'anchor'};
 // The affine research envelope has fixed normal-universe exponents.
 if(anchor.genesis?.distortions?.some(Boolean))return {ok:false,why:'distorted profile'};
 const saturation=Boundary.boundary(anchor,cfg);
 if(!saturation.ok||!saturation.admitted)return {ok:false,why:'saturation mass',saturation};
 const goal=anchor.genesis.requirementLog,base=R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects),flow=E.lowerOptions(anchor,cfg,s,0).flow,rate=d.growth/d.p*(flow/d.p)*.05,pmax=d.p+4*(1-d.spin);
 const duty=clock.steady.activeTicks/clock.period,delta=clock.steady.activeTicks*(1-duty),pad=1e-5;
 const ticks=clock.activeBefore(40*n),massHi=s.mass+rate*pmax*ticks+pad;
 const gain=B.log(B.singularityReward(s,anchor.levels.Au||0,goal,s.darkMultiplier??1));
 const timerWallet=cfg.researchTimerBalanceLog??B.log(s.dm);
 const dm=[B.log(s.dm),B.add(B.log(s.dm),gain+log(n))+pad],earned=[B.log(s.earned),B.add(B.log(s.earned),gain+log(n))+pad];
 const mult=require('./shared-model-options.cjs').nova(cfg,base.novaRewardMultiplier??1,B.novaMultiplier(s));
 const saturatedReward=W.log(P.rewardAt(Number.MAX_VALUE,306,306,anchor.levels,anchor.starNodes,mult));
 const q=[saturatedReward-pad,saturatedReward+pad];
 // With the 10% Nova feed active, the remainder available for
 // production/purchases is >= .9Q (minus rounding). Both feeds add
 // their logarithms, rather than log of their combined amount.
 const mayAutoFeed=!!cfg.automation?.blackhole?.feed&&B.voidAutomationUnlocked(s,1)&&d.spin<B.AUTO_FEED_STOP_SPIN;
 if(mayAutoFeed&&q[0]<3)return {ok:false,why:'small feed'};
 const swallowedHi=s.swallowed+n*q[1]*(mayAutoFeed?2:1)+pad;
 const hi=structuredClone(s);Object.assign(hi,{mass:massHi,peak:Math.max(s.peak,massHi),swallowed:swallowedHi,earned:B.storeLog(earned[1]),dm:B.storeLog(dm[1]),singularities:s.singularities+n,radiation:0});
 if(B.automate(structuredClone(hi),{...cfg.automation.blackhole,upgrades:false,burst:false}))return {ok:false,why:'research'};
 const o=E.lowerOptions(anchor,cfg,hi,0).o,dt=.05*[1.25,o.timeFlow,1.2,...o.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const grant=require("./shared-model-options.cjs").dustGrantLog(o,goal,dt,true);
 const du=Math.max(W.log(anchor.dust),B.add(grant+log(.3901),2*(anchor.levels.Si||0)-2)-log(1-1e-4),2*(anchor.levels.Si||0))+pad;
 const coarse={n,q,mass:[s.mass,massHi],dm,earned,swallowed:[s.swallowed,swallowedHi],mayAutoFeed,du,dl:0,
 phaseMacro:{massLo:[s.mass-rate*d.p*delta-pad,rate*d.p*40*duty],massHi:[s.mass+rate*pmax*(delta+40)+pad,rate*pmax*40*duty]}};
 const r=F.solve(anchor,cfg,coarse);if(!r)return {ok:false,why:'affine'};
 // Establish gross horizon eligibility before using the lower
 // payout from the counterfactual timer recurrence.
 const last=r.lo.lastGross;
 if(!last||Math.min(F.val(last,0),F.val(last,n-1))<B.HORIZON_LOG||Math.min(F.val(r.lo.first,0),F.val(r.lo.first,n-1))<306)return {ok:false,why:'floor'};
 const lowerPeak=Math.min(F.val(r.lo.H,0),F.val(r.lo.H,n-1));
 const gainAt=h=>B.log(B.singularityReward(s,anchor.levels.Au||0,h,s.darkMultiplier??1));
 const ownFloor=gainAt(lowerPeak)-1e-6;
 // When the anchor is the high end of an interval, its lower
 // energy envelope is NOT a lower bound for the actual state.
 // The caller must supply the low-end bound, or use only the horizon.
 const timerGainFloor=cfg.researchTimerGainFloor??(timerWallet<B.log(s.dm)?gainAt(B.HORIZON_LOG)-1e-6:ownFloor);
 const upper=j=>Math.max(F.val(r.hi.H,j),F.val(r.hi.first,j));
 const localGain=gainAt(Math.min(goal,Math.max(upper(0),upper(n-1))));
 let timerProof='initial-wallet';
 if(!(localGain<timerWallet+log(.3)-1e-7)){
  // Gain is cubic in H; the maximum of two affine upper peaks
  // cubed is convex over the positive domain. Subtract the linear
  // wallet floor D0+j*g_min: maximum occurs at an endpoint.
  // Induction: all previous cycles must actually be timer cycles
  // for the wallet floor to hold. Exclude competing events separately.
  const pass=j=>gainAt(upper(j))<B.add(timerWallet,j?timerGainFloor+log(j):-Infinity)+log(.3)-1e-7;
  if(!pass(0)||!pass(n-1))return {ok:false,why:'30%',localGain,timerWallet,timerGainFloor};
  timerProof='cubic-linear endpoints';
 }
 const events=F.events(anchor,cfg,r);
 const next=events.element.range[0],disk=events.disk[0],genesis=events.genesis[0];
 const safe=Math.min(n,next===null?n:next-1,disk===null?n:disk-1,genesis===null?n:genesis-1);
 return {ok:true,safe,events,r,coarse,period:clock.period,timerGainFloor:ownFloor,timerProof,saturation};
}
module.exports={solve};

},
"./phase-clock-macro.cjs":function(module,exports,require,process){
'use strict';
// Clock-only model at the fully unlocked 50 ms base grid. Radiation
// bursts at 1, no phase/half-life/radiation multiplier upgrades.
// Independent of orbit inventory, energy and disk. No forward engine.
const dt=.05,eps=1e-9;
const gridCeil=x=>Math.ceil((x-eps)/dt),gridFloor=x=>Math.floor((x+eps)/dt);
function parameters(s){
 const B=OGBlackHole,d=B.derive(s);
 if(s.trial>=0||s.burstThreshold!==1||!B.radiationAutoUnlocked(s)||!s.active||Math.abs(s.radiation)>1e-9||d.stage!==8)return null;
 const k=Math.LN2/d.halfLife,eq=d.radiationMultiplier/k;
 if(eq<=1)return null;
 return {A:d.active,k,eq,thresholdTime:Math.log1p(1/(eq-1))/k};
}
function fromActive(remaining,p){
 const activeGrid=gridCeil(remaining),activeTicks=gridFloor(remaining),overshoot=activeGrid*dt-remaining;
 const sleepGrid=Math.max(0,gridCeil(p.thresholdTime-overshoot));
 const dormTime=overshoot+sleepGrid*dt;
 const rad=-p.eq*Math.expm1(-p.k*dormTime);
 if(rad<1-1e-10)return null;
 return {activeGrid,activeTicks,sleepGrid,grid:activeGrid+sleepGrid,rad,next:p.A+rad/4,overshoot};
}
// Prove the clock remains in one grid branch via endpoint containment.
// The map on that branch is decreasing and |F'|<=radiationRate/4.
// It need not be exactly at its fixed point for grid counts to repeat.
function invariant(A,p){
 const f=fromActive(A,p);if(!f)return null;
 // A phase need not converge to a 1e-7 fixed-point neighborhood.
 // On a common grid branch the endpoint map is monotone decreasing.
 // The hull of A and F(A), with a small margin, may already be invariant.
 const verify=(lo,hi)=>{
  const a=fromActive(lo,p),b=fromActive(hi,p);
  if(!a||!b||a.activeGrid!==b.activeGrid||a.activeTicks!==b.activeTicks||a.sleepGrid!==b.sleepGrid||b.next<lo||a.next>hi)return null;
  return {lo,hi,...f};
 };
 const radius=1e-7;
 return verify(A-radius,A+radius)??verify(Math.min(A,f.next)-radius,Math.max(A,f.next)+radius);
}
const gcd=(a,b)=>b?gcd(b,a%b):a;
function schedule(s){
 const p=parameters(s);if(!p)return null;
 const first=fromActive(s.remaining,p);if(!first)return null;
 const steady=invariant(first.next,p);if(!steady)return null;
 const period=steady.grid,superTicks=period/gcd(period,40)*40;
 // active tick positions are counted in the same grid, from the
 // beginning of a full phase, excluding the fractional crossing tick.
 const prefix=(n,m,a)=>Math.min(n,a)+Math.max(0,n-m)*0;
 function activeBefore(n){
  if(n<=first.grid)return Math.min(n,first.activeTicks);
  const r=n-first.grid,cycles=Math.floor(r/period),tail=r-cycles*period;
  return first.activeTicks+cycles*steady.activeTicks+Math.min(tail,steady.activeTicks);
 }
 function activeAt(j){return activeBefore(40*(j+1))-activeBefore(40*j)}
 // Invert the integer active-tick prefix. The earliest calendar tick
 // at which at least k complete active ticks have elapsed.
 function tickForActive(k){
  if(!Number.isSafeInteger(k)||k<0)return null;
  if(k<=first.activeTicks)return k;
  if(!steady.activeTicks)return null;
  const left=k-first.activeTicks,q=Math.floor((left-1)/steady.activeTicks);
  const t=first.grid+q*period+left-q*steady.activeTicks;
  return Number.isSafeInteger(t)?t:null;
 }

 return {first,steady,period,superTicks,superCycles:superTicks/40,phaseCount:superTicks/period,activeBefore,activeAt,tickForActive,params:p};
}
function massBounds(anchor,cfg,n,clock,q,{mayFeed=true}={}){
 const B=OGBlackHole,R=OGGenesisRuntime,s=anchor.blackhole,d=B.derive(s),c=d.spinB/300,a=1+c*s.swallowed,pmax=d.p+4*(1-d.spin);
 if(!Number.isSafeInteger(40*n)||n<0||q[0]<0||q[1]<q[0])return null;
 if(!n)return {mass:[s.mass,s.mass],ticks:0};
 const ticks=clock.activeBefore(40*n),mean=ticks/n,discrepancy=clock.steady.activeTicks*(1-clock.steady.activeTicks/clock.period);
 if(clock.first.activeGrid-clock.first.activeTicks!==clock.steady.activeGrid-clock.steady.activeTicks||clock.first.sleepGrid!==clock.steady.sleepGrid)return null;
 function reciprocal(q,upper){
  const b=c*q;if(!b)return ticks/a;
  const integral=t=>Math.log1p(b*t/a)/b;
  // If a Nova feeds at the first tick, later ticks see higher spin.
  // The complete-cycle ending capture bounds it from above. Use the
  // right-shifted integral for the lower reciprocal in that case.
  const shift=!upper&&mayFeed?1:0;
  const total=upper?1/a+integral(n-1):Math.log1p(b*n/(a+b*shift))/b;
  const spread=discrepancy*(1/(a+b*shift)-1/(a+b*(n-1+shift)));
  return Math.max(0,mean*total+(upper?spread:-spread));
 }
 const flow=1.25*(1+.05*(anchor.levels.Ar||0))*1.2*[...R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects).timeFactors,...B.timeFactors(s)].reduce((v,[,x])=>v*x,1);
 const rate=d.growth/d.p*(flow/d.p)*.05;
 const pL=pmax*ticks-4*reciprocal(q[0],true),pU=pmax*ticks-4*reciprocal(q[1],false);
 const pad=Math.max(1e-6,Math.abs(s.mass+rate*pU)*2**-40);
 return {mass:[s.mass+rate*pL-pad,s.mass+rate*pU+pad],ticks,discrepancy,q};
}
function coreBounds(anchor,cfg){
 const B=OGBlackHole,W=OGWide,P=OGSupernovaProgression,R=OGGenesisRuntime,s=anchor.blackhole;
 const higher=R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects);
 const cap=W.log(P.rewardAt(W.from(306),306,306,anchor.levels,anchor.starNodes,require('./shared-model-options.cjs').nova(cfg,higher.novaRewardMultiplier??1,B.novaMultiplier(s))));
 const price=Math.min(...Object.keys(P.costs).filter(k=>(anchor.levels[k]||0)<P.maxLevel(k)&&!P.elementLock(k,anchor.levels,anchor.completedChallenges)).map(k=>W.log(W.floor(P.costs[k](anchor.levels[k]||0)))));
 return Number.isFinite(price)&&price>=cap?[cap-1e-6,price+1e-6]:null;
}
module.exports={schedule,fromActive,invariant,massBounds,coreBounds};

},
"./phase-class-sum.cjs":function(module,exports,require,process){
'use strict';
// Keep the globally valid dust lower invariant, then tighten only the
// energy of pure-active cycles. No inference from replayed rewards.
// Periodic exception offsets are computed once from the phase clock.
const C=require('./phase-clock-macro.cjs'),M=require('./phase-macro-envelope.cjs'),F=require('./affine-cycle-envelope.cjs');
const log=Math.log10,T=require('./phase-moments.cjs');
function classes(clock){
 const period=clock.superCycles,exceptions=[];let minActive=40;
 if(clock.first.grid>clock.period||clock.first.sleepGrid!==clock.steady.sleepGrid||clock.first.activeGrid-clock.first.activeTicks!==clock.steady.activeGrid-clock.steady.activeTicks)return null;
 for(let j=0;j<period;j++){
  const n=clock.activeAt(j);
  if(n!==clock.activeAt(j+period))return null;
  minActive=Math.min(minActive,n);if(n<40)exceptions.push(j);
 }
 const set=new Set(exceptions),nextActive=new Array(period);let next=Infinity;
 for(let j=2*period-1;j>=0;j--){if(!set.has(j%period))next=j;if(j<period)nextActive[j]=next-j;}
 return {period,exceptions,set,minActive,nextActive};
}
// Normalized cubic sum for arithmetic progression j=o+k*p.
function cubic(a,b,n){
 if(n===0)return 0;
 const t=n*(n-1)/2,u=t*(2*n-1)/3,v=t*t;
 return n*a*a*a+3*a*a*b*t+3*a*b*b*u+b*b*b*v;
}
function total(r,n){
 if(r.indexMoments)return T.total(r.indexMoments,n,false);
 const a=r.active.H,g=r.base.r.lo.H,scale=Math.max(F.val(a,n-1),F.val(g,n-1));
 let sum=cubic(a[0]/scale,a[1]/scale,n),mixed=0;
 for(const o of r.classes.exceptions){
  if(o>=n)break;
  const m=1+Math.floor((n-1-o)/r.classes.period);mixed+=m;
  sum+=cubic(F.val(g,o)/scale,g[1]*r.classes.period/scale,m)-cubic(F.val(a,o)/scale,a[1]*r.classes.period/scale,m);
 }
 return 3*log(scale)+log(sum);
}
function balance(r,n,upper){
 if(!n)return r.base.r.dm0;
 if(upper)return F.balance(r.base.r,n,true);
 // Numerical cancellation pad; cannot replace directed rounding.
 return Math.max(F.balance(r.base.r,n,false),OGBlackHole.add(r.base.r.dm0,total(r,n)+r.base.r.K)-2e-6);
}
function solve(anchor,cfg,n){
 const base=M.solve(anchor,cfg,n);if(!base.ok)return base;
 const clock=C.schedule(anchor.blackhole),c=classes(clock);if(!c)return {ok:false,why:'clock alignment'};
 const coarse={...base.coarse,phaseMacro:{...base.coarse.phaseMacro,activeLower:true}};
 const active=F.cycle(anchor,cfg,coarse,false,base.r.lo.D,n-1);
 if(!active||active.H[0]<=0||active.H[1]<0)return {ok:false,why:'active line'};
 const r={ok:true,base,active,classes:c,n,safe:base.safe};
 r.indexMoments={x:j=>j,lo:base.r.lo,active,moments:T.prepare(j=>j,c)};
 r.dm=[balance(r,n,false),balance(r,n,true)];
 return r;
}
module.exports={solve,balance,classes,total};

},
"./phase-moments.cjs":function(module,exports,require,process){
'use strict';
// Prefix moments by phase class. A full period shifts x by dx.
// Nonnegative moment formulas avoid cancellation between classes.
const choose=[[1],[1,1],[1,2,1],[1,3,3,1]];
function prepare(x,classes){
 const p=classes.period,dx=x(p),prefix=[[[0,0,0,0]],[[0,0,0,0]]];
 for(let i=0;i<p;i++){
  const z=x(i),c=classes.set.has(i)?1:0;
  for(let j=0;j<2;j++){const row=prefix[j][i].slice();if(j===c)for(let k=0;k<4;k++)row[k]+=z**k;prefix[j].push(row)}
 }
 return {p,dx,prefix};
}
function moments(m,n,c){
 const q=Math.floor(n/m.p),r=n-q*m.p,z=m.dx,t=q*(q-1)/2;
 const powers=[q,t,t*(2*q-1)/3,t*t].map((v,k)=>v*z**k);
 const full=m.prefix[c][m.p],tail=m.prefix[c][r],out=[];
 for(let k=0;k<4;k++){
  let s=0;for(let j=0;j<=k;j++)s+=choose[k][j]*(full[j]*powers[k-j]+tail[j]*(q*z)**(k-j));
  out[k]=s;
 }
 return out;
}
function cubic(h,m,scale){
 const a=h[0]/scale,b=h[1]/scale;
 return a**3*m[0]+3*a*a*b*m[1]+3*a*b*b*m[2]+b**3*m[3];
}
function total(r,n,upper){
 if(!n)return -Infinity;
 const g=upper?r.hi.H:r.lo.H,a=upper?g:r.active.H,scale=Math.max(g[0]+g[1]*r.x(n-1),a[0]+a[1]*r.x(n-1));
 return 3*Math.log10(scale)+Math.log10(cubic(a,moments(r.moments,n,0),scale)+cubic(g,moments(r.moments,n,1),scale));
}
module.exports={prepare,moments,total};

},
"./affine-cycle-envelope.cjs":function(module,exports,require,process){
'use strict';
// Affine-in-cycle-index envelope, not a fit. Log sums are bounded by
// max + log(k); weak terms use endpoint bounds; price tiers retain
// their linear dependence. Research arithmetic uses conservative pads,
// not directed IEEE rounding. Same scope as the existing block guard.
const E=require('./block-end-state.cjs'),log=Math.log10;
const fixed=a=>[a,0],plus=(...xs)=>xs.some(x=>x[0]===-Infinity)?fixed(-Infinity):[xs.reduce((v,x)=>v+x[0],0),xs.reduce((v,x)=>v+x[1],0)],mul=(x,k)=>k===0?fixed(0):[x[0]*k,x[1]*k];
const val=(x,j)=>x[0]+x[1]*j;
const min=(x,J)=>Math.min(val(x,0),val(x,J)),max=(x,J)=>Math.max(val(x,0),val(x,J));
const seeds=[10,10,10,10,0,0,0,0];
function segment(o,start,dust,massEnergy,ticks,J,upper,{resetFirst=false}={}){
 const W=OGWide,{base,growth,period}=OG_ORBITAL_DATA;
 const ext=(x)=>upper?max(x,J):min(x,J),sgn=upper?1:-1;
 const maximum=(...xs)=>{
  xs=xs.filter(x=>x[0]!==-Infinity);
  if(!xs.length)return fixed(-Infinity);
  if(!upper)return xs.reduce((a,b)=>val(a,J/2)>=val(b,J/2)?a:b);
  const l=Math.max(...xs.map(x=>val(x,0))),r=Math.max(...xs.map(x=>val(x,J)));
  return [l,J?(r-l)/J:0];
 };
 const logsum=(...xs)=>{
  const a=xs.filter(x=>x[0]!==-Infinity);if(!a.length)return fixed(-Infinity);
  const m=maximum(...a);if(!upper)return m;
  // A sum of exponentials of affine residuals is convex; maximum on
  // [0,J] occurs at an endpoint. The chord bounds each term.
  const residual=j=>a.reduce((s,x)=>s+10**Math.min(0,val(x,j)-val(m,j)),0);
  return plus(m,fixed(log(Math.max(1,residual(0),residual(J)))+1e-8));
 };
 const pad=x=>x[0]===-Infinity?x:plus(x,fixed(sgn*Math.max(1e-5,Math.abs(ext(x))*2**-42)));
 const dt=.05*[1.25,o.timeFlow,1.2,...o.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const ls=log(o.achievementMultiplier*1.5*(1+37/25)*1.5),r=growth.map(x=>log(x**(o.priceExponent*.95))),baseLog=base.map(log);
 if(r.some(x=>!(x>.05&&x<2)))return null;
 const speed=log(1.25*1.5*o.orbitSpeedMultiplier*o.extraSpeedFactors.reduce((v,[,x])=>v*x,1));
 const passive=o.passiveFraction+o.milestonePassiveFraction;
 let N=seeds.map(x=>fixed(x?log(x):-Infinity)),counts=seeds.map(fixed),well=fixed(0),H=fixed(start),wallet=fixed(start),D=dust;const rows=[];
 for(let k=0;k<ticks;k++){
  const upgrades=k>0||(upper&&!resetFirst),tier=log(1+(1+.1*(upgrades?1:0)+.1+o.tierBonus+.1));
  const w=Math.max(0,ext(well)),G=speed+log(1+(.06+.01*(upgrades?1:0)+.02+.03+.03+o.wellBonus)*w)+log(upgrades?1.2:1)+(upper?log(1.5*(1+.1+.1+.1+o.overdriveBonus)):0);
  const f=period.map((x,i)=>G-log(x)+log(upgrades&&i>=4?1.5:1)+log(i>=6?2:1)+log(o.orbitSpeeds[i]));
  const bought=Math.max(40,counts.reduce((s,x)=>s+Math.max(0,ext(x)),0));
  const tierTerm=mul(counts[0],tier/10),tierBound=plus(tierTerm,fixed(upper||k===0&&resetFirst?0:-tier));
  const weak=ls+log((upgrades?2:1)*(upgrades?1+.02*bought:1)*5)+2*log(1+Math.max(0,ext(D))+(upper?1:0))+log(1+w/10)+37*log(1.2)+log(2)+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[0])
   +(upper?log(2*o.conjunctionMultiplier*5*2*1.5)+(k===0&&resetFirst?0:1+log(1+Math.max(0,ext(wallet)))):0);
  // D is log10(dust). log10(1+dust) is between D and D+log10(2)
  // for dust>=1. The supplied bounds are in this late regime.
  if(min(D,J)<0)return null;
  const total=plus(tierBound, massEnergy,mul(D,.6+o.dustExponentBonus),fixed(weak+(upper?(.6+o.dustExponentBonus)*log(2):0)));
  const rate=plus(N[0],mul(total,1.05),fixed(G+log(o.orbitSpeeds[0])));
  const touches=upper?Math.ceil(o.autoTouchRate*dt+1e-10)+1:Math.max(0,Math.floor(o.autoTouchRate*dt)-1);
  const passiveTime=upper?dt+10**(-f[0]):Math.max(0,dt-10**(-f[0]));
  const click=touches?plus(maximum(fixed(0),plus(rate,fixed(log(.005)))),fixed(log(upgrades?30:10)+log(o.clickMultiplier)+log(touches))):fixed(-Infinity);
  const gross=pad(logsum(fixed(log(dt)),click,passiveTime?plus(rate,fixed(log(passiveTime))):fixed(-Infinity),upper?wallet:fixed(-Infinity)));
  H=maximum(H,gross);
  const next=N.slice();
  for(let i=1;i<8;i++){
   const turns=upper?10**(f[i]+log(dt))+1:Math.max(0,Math.floor(10**(f[i]+log(dt)))-1);
   if(turns>0)next[i-1]=pad(logsum(N[i-1],plus(N[i],mul(counts[i],tier/10),fixed(ls+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[i])+log(i<4?2:1)+log(turns)+(upper?0:-tier)))));
  }
  // Monotone capped reward: a constant endpoint bound is valid over the affine interval.
  const grant=require("./shared-model-options.cjs").dustGrantLog(o,ext(H),dt,upgrades);
  D=pad(logsum(D,fixed(grant)));
  rows.push({H,D,gross});
  if(k+1===ticks)break;
  if(min(gross,J)<1000||max(gross,J)>=1e12){if(process.env.OG_AFFINE_DEBUG==='1')console.log('gross',upper,k,gross);return null;}
  // Gross wallet already bounds all old purchases; retain previous
  // counts via maximum. Lower gross-8 buys a safe cheap prefix.
  const cut=plus(gross,fixed(upper?Math.max(1e-5,max(gross,J)*2**-42):-8));
  counts=counts.map((x,i)=>maximum(x,plus(mul(plus(cut,fixed(-baseLog[i])),1/r[i]),fixed(upper?2:-3))));
  well=maximum(well,plus(mul(plus(cut,fixed(-3)),1/log(7)),fixed(upper?2:-3)));
  for(let i=0;i<8;i++){
   const c=Math.max(0,ext(counts[i]));
   if(c>0)next[i]=pad(upper?logsum(next[i],fixed(log(c))):maximum(next[i],fixed(log(c))));
  }
  wallet=gross;N=next;
 }
 return {H,D,rows};
}
function prepareCycle(anchor,cfg,coarse,upper){
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole,d=B.derive(s),flow=E.lowerOptions(anchor,cfg,s,0).flow,rate=d.growth/d.p*(flow/d.p);
 const hi=structuredClone(s);
 if(upper){
  hi.mass=coarse.mass[1];hi.peak=Math.max(s.peak,hi.mass);hi.swallowed=coarse.swallowed[1];hi.earned=B.storeLog(coarse.earned[1]);hi.dm=B.storeLog(coarse.dm[1]);hi.singularities+=coarse.n;
 }
 const endP=upper?B.derive(hi).p:d.p,step=2*rate*endP;
 // Optional phase macro: lower time multiplier is the dormant
 // one; upper is full active. Mass lines count the phase duty grid.
 if(coarse.phaseMacro&&!upper&&!coarse.phaseMacro.activeLower)hi.active=false;
 const beta=(s.research1.includes(10)?1.25:1)*(s.massEffectMultiplier??1)+(s.research2.includes(10)?.05:0);
 const mass=coarse.phaseMacro?(upper?coarse.phaseMacro.massHi:coarse.phaseMacro.massLo):[s.mass+(upper?step:0),step];
 const elementLevels=coarse.elementBounds?(upper?coarse.elementBounds.max:coarse.elementBounds.min):anchor.levels;
 const opts=cores=>E.lowerOptions({...anchor,levels:elementLevels},cfg,hi,cores);
 const energy=o=>plus(mul(mass,beta),fixed(W.log(o.energyMultiplier)-beta*hi.mass));
 const start=W.log(anchor.energy),a0=opts(0).o,resetFirst=anchor.gravity===0&&anchor.roundProductionTime===0&&anchor.upgrades?.length===10&&anchor.upgrades.every(x=>x===0)&&anchor.purchases?.every((v,i)=>v===seeds[i])&&anchor.orbits?.every((v,i)=>v===seeds[i]),firstEnergy=energy(a0);
 const q=upper?coarse.q[1]:coarse.elementBounds?-Infinity:coarse.q[0]+(coarse.mayAutoFeed?log(1-B.AUTO_FEED_FRACTION)-1e-6:0),b0=opts(W.from(q)).o;
 // Silicon is tiny in these late blocks. Max is bounded by the
 // affine chord (upper) or by choosing either component (lower).
 const silicon=2*(anchor.levels.Si||0);
 return {a0,b0,start,resetFirst,firstEnergy,nextEnergy:energy(b0),silicon};
}
function cycle(anchor,cfg,coarse,upper,dust,J,prepared=null){
 const {a0,b0,start,resetFirst,firstEnergy,nextEnergy,silicon}=prepared??prepareCycle(anchor,cfg,coarse,upper);
 const a=segment(a0,start,dust,firstEnergy,1,J,upper,{resetFirst});if(!a)return null;
 const after=plus(a.D,fixed(-2));
 if(min(after,J)<silicon){if(process.env.OG_AFFINE_DEBUG==='1')console.log('silicon',upper,after,silicon);return null;}
 const b=segment(b0,start,after,nextEnergy,39,J,upper);if(!b)return null;
 return {H:b.H,D:plus(b.D,fixed(-2)),first:a.H,rows:[a.H,...b.rows.map(x=>x.H)],lastGross:b.rows.at(-1).gross};
}
function line(anchor,cfg,coarse,upper,slopeHint=0){
 const W=OGWide,J=coarse.phaseMacro?.extent??coarse.n-1,d0=W.log(anchor.dust),shiftStep=coarse.phaseMacro?.dustShift?.[upper?1:0]??1;
 const prepared=prepareCycle(anchor,cfg,coarse,upper),evaluate=d=>cycle(anchor,cfg,coarse,upper,d,J,prepared);
 let d=fixed(upper?coarse.du:coarse.dl),r;
 if(!upper){
  for(let i=0;i<12;i++){
   r=evaluate(d);if(!r)return null;
   const shift=[r.D[0]-shiftStep*r.D[1],r.D[1]];
   d=[Math.min(shift[0],d0),shift[1]];
  }
 }else d=[Math.max(d0,coarse.du),slopeHint];
 const error=(d,r)=>upper?Math.max(r.D[0]-val(d,shiftStep),val(r.D,J)-val(d,J+shiftStep),d0-d[0]):Math.max(val(d,shiftStep)-r.D[0],val(d,J+shiftStep)-val(r.D,J),d[0]-d0);
 for(let i=0;i<32;i++){
  r=evaluate(d);if(!r)return null;
  const e=error(d,r);
  if(e<=0){
   if(!upper)return {H:r.H,D:d,end:r.D,first:r.first,rows:r.rows,lastGross:r.lastGross};
   // Shrink intercept while rechecking both endpoints. Keep last
   // accepted candidate; the search never assumes monotonicity.
   let best={H:r.H,D:d.slice(),end:r.D,first:r.first,rows:r.rows,lastGross:r.lastGross},l=d0,h=d[0];
   for(let k=0;k<14;k++){
    const mid=(l+h)/2,x=[mid,d[1]],v=evaluate(x);
    if(v&&error(x,v)<=0){h=mid;best={H:v.H,D:x,end:v.D,first:v.first,rows:v.rows,lastGross:v.lastGross}}else l=mid;
   }
   return best;
  }
  d[0]+=(upper?1:-1)*(3*e+1e-4);
 }
 if(process.env.OG_AFFINE_DEBUG==='1')console.log('invariant',upper,J,d,r);
 return null;
}
// Stable cubic sum in log form. Normalize by a scale so large
// H does not overflow when cubed; only nonnegative slopes accepted.
function cubicLog(h,n){
 const [a,b]=h;if(!(a>0&&b>=0&&n>0))return null;
 const scale=a+b*(n-1),x=a/scale,y=b/scale;
 const s1=n*(n-1)/2,s2=n*(n-1)*(2*n-1)/6,s3=s1*s1;
 return 3*log(scale)+log(n*x**3+3*x*x*y*s1+3*x*y*y*s2+y**3*s3);
}
function solve(anchor,cfg,coarse){
 const B=OGBlackHole,s=anchor.blackhole,n=coarse.n,lo=line(anchor,cfg,coarse,false),hi=lo&&line(anchor,cfg,coarse,true,lo.D[1]);
 if(!lo||!hi){if(process.env.OG_AFFINE_DEBUG==='1')console.log(JSON.stringify({n,lo,hi}));return null;}
 const a=cubicLog(lo.H,n),b=cubicLog(hi.H,n);if(a===null||b===null)return null;
 const K=B.log(B.singularityReward(s,anchor.levels.Au||0,B.HORIZON_LOG,s.darkMultiplier??1))-3*log(B.HORIZON_LOG);
 // At the horizon the raw reward is integer for this full profile;
 // add a conservative margin for wide arithmetic.
 const dm=[B.add(B.log(s.dm),a+K)-1e-6,B.add(B.log(s.dm),b+K)+1e-6];
 return {lo,hi,dm,n,K,dm0:B.log(s.dm),coarseDM:coarse.dm,mayAutoFeed:!!coarse.mayAutoFeed};
}
// Conditional on no preceding state-changing event. At reset the
// core wallet is zero. Each previous cycle contributes at most
// 2*log10(Q) to swallowed; Q is bounded by a nondecreasing line.
// Use the upper bound on PRE-Nova spin, not the post-feed spin.
// At huge Q, ceil/floor error in the 10% feed is covered by padding.
function elementWalletUpper(anchor,cfg,j,qUpper){
 const B=OGBlackHole,s=anchor.blackhole;
 if(!Number.isSafeInteger(j)||j<0||!Number.isFinite(qUpper)||qUpper<3||!cfg.automation?.blackhole?.feed||!B.voidAutomationUnlocked(s,1))return qUpper;
 const d=B.derive(s);
 if(!(d.spin<B.AUTO_FEED_STOP_SPIN)||!(d.spinB>0)||!Number.isFinite(s.swallowed))return qUpper;
 const maxT=s.swallowed+2*j*qUpper;
 const q=maxT*d.spinB/300;
 // margin also covers the one-tick power refresh before the Nova;
 // in this fixed-stage block no other mechanism feeds cores.
 if(q/(1+q)<B.AUTO_FEED_STOP_SPIN-1e-10)return qUpper+log(1-B.AUTO_FEED_FRACTION)+1e-6;
 return qUpper;
}
function elementEnergyThreshold(anchor,cfg,price,{feed=false}={}){
 const W=OGWide,P=OGSupernovaProgression,B=OGBlackHole,h=E.lowerOptions(anchor,cfg,anchor.blackhole,0).h;
 const cap=W.log(P.rewardAt(W.from(306),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier));
 const fraction=feed?1-B.AUTO_FEED_FRACTION:1;
 const delta=price-cap-log(fraction);
 // A price above the maximum reward is unreachable at this fixed
 // configuration, regardless of future energy growth.
 const max=W.log(P.rewardAt(Number.MAX_VALUE,306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+log(fraction);
 const unreachable=price>max+1e-10;
 const energyLog=unreachable?null:delta<=0?306:Math.min(Math.log10(Number.MAX_VALUE),306+10*Math.expm1(Math.LN10*delta));
 return {cap,price,fraction,energyLog,unreachable};
}
function novaRange(anchor,cfg,r,j){
 const W=OGWide,P=OGSupernovaProgression,h=E.lowerOptions(anchor,cfg,anchor.blackhole,0).h;
 const q=[r.lo,r.hi].map((x,i)=>W.log(P.rewardAt(W.from(val(x.first,j)),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+(i?1e-6:-1e-6));
 if(r.mayAutoFeed){q[0]+=log(1-OGBlackHole.AUTO_FEED_FRACTION)-1e-6;if(r.hi.first[1]>=0)q[1]=elementWalletUpper(anchor,cfg,j,q[1]);}
 return q;
}
function balance(r,n,upper){
 if(!n)return r.dm0;
 return OGBlackHole.add(r.dm0,cubicLog(upper?r.hi.H:r.lo.H,n)+r.K)+(upper?1e-6:-1e-6);
}
function crossing(r,price){
 function first(upper){
  if(r.dm0>=price)return 0;
  if(balance(r,r.n,upper)<price)return null;
  let l=0,h=r.n;while(h-l>1){const m=l+Math.floor((h-l)/2);if(balance(r,m,upper)>=price)h=m;else l=m}
  return h;
 }
 return [first(true),first(false)];
}
// All crossings are conditional on the fixed-config counterfactual.
// An event after the earliest actual state mutation is not a forecast.
function firstCross(n,predicate){
 if(!predicate(n-1))return null;
 let l=-1,h=n-1;while(h-l>1){const m=l+Math.floor((h-l)/2);if(predicate(m))h=m;else l=m}
 return h+1;
}
function genesisTicks(r,target){
 return [r.hi,r.lo].map(x=>{
  const j=firstCross(r.n,i=>val(x.H,i)>=target);
  if(j===null)return null;
  const k=x.rows.findIndex(y=>val(y,j-1)>=target);
  return k<0?null:(j-1)*40+k+1;
 });
}
function events(anchor,cfg,r){
 const W=OGWide,B=OGBlackHole,P=OGSupernovaProgression,s=anchor.blackhole;
 const next=Object.keys(P.costs).filter(k=>(anchor.levels[k]||0)<P.maxLevel(k)&&!P.elementLock(k,anchor.levels,anchor.completedChallenges)).map(k=>({k,price:W.log(W.floor(P.costs[k](anchor.levels[k]||0)))})).sort((a,b)=>a.price-b.price)[0];
 const element=next?[firstCross(r.n,j=>novaRange(anchor,cfg,r,j)[1]>=next.price),firstCross(r.n,j=>novaRange(anchor,cfg,r,j)[0]>=next.price)]:[null,null];
 const genesis=[r.hi,r.lo].map(x=>firstCross(r.n,j=>val(x.H,j)>=anchor.genesis.requirementLog));
 const disk=crossing(r,B.derive(s).costs[0]-1e-10);
 return {element:{...next,range:element},genesis,genesisTicks:genesisTicks(r,anchor.genesis.requirementLog),disk};
}
module.exports={solve,segment,cycle,line,cubicLog,val,balance,crossing,novaRange,elementWalletUpper,elementEnergyThreshold,events,genesisTicks};

},
"./block-end-state.cjs":function(module,exports,require,process){
'use strict';
// Research enclosure: approximate outward padding, not formal IEEE
// interval arithmetic. Only the same full-profile active e306 blocks.
const A=require('./full-profile-block-envelope.cjs');
const log=Math.log10,ln=Math.LN10,add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const down=x=>Number.isFinite(x)?x-Math.max(1e-6,Math.abs(x)*2**-43):x,up=x=>Number.isFinite(x)?x+Math.max(1e-6,Math.abs(x)*2**-43):x;
const seed=[10,10,10,10,0,0,0,0];
// A lower count from the gross energy alone: all streams up to
// grossLog-8 cost far less than the wallet. The production bulk search
// has a feasible witness there; subtract two indices for price drift.
// Limit to the verified full-unlock late regime and safe count sizes.
function lowerSegment(o,start,dust,ticks){
 const W=OGWide,{base,growth,period}=OG_ORBITAL_DATA;
 const dt=.05*[1.25,o.timeFlow,1.2,...o.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const ls=log(o.achievementMultiplier*1.5*(1+37/25)*1.5),r=growth.map(x=>log(x**(o.priceExponent*.95))),a=base.map(log);
 const minSpeed=log(1.25*1.5*o.orbitSpeedMultiplier*o.extraSpeedFactors.reduce((v,[,x])=>v*x,1));
 const energy=W.log(o.energyMultiplier)+37*log(1.2),passive=o.passiveFraction+o.milestonePassiveFraction;
 let N=seed.map(x=>x?log(x):-Infinity),n=seed.slice(),well=0,H=start,D=dust;
 let upgrades=false;const rows=[];
 for(let k=0;k<ticks;k++){
  const tier=log(1+(1+.1*(upgrades?1:0)+.1+o.tierBonus+.1));
  const G=minSpeed+log(1+(.06+.01*(upgrades?1:0)+.02+.03+.03+o.wellBonus)*well)+log(upgrades?1.2:1);
  const f=period.map((x,i)=>G-log(x)+log(upgrades&&i>=4?1.5:1)+log(i>=6?2:1)+log(o.orbitSpeeds[i]));
  // Ignore positive conjunction, overdrive, log-wallet and wind
  // contributions. Ordinary upgrades are guaranteed only after a
  // gross wallet of at least e1000 and sufficient bulk prefix reserve.
  const total=tier*Math.floor(n[0]/10)+ls+log((upgrades?2:1)*(upgrades?1+.02*n.reduce((x,y)=>x+y,0):1)*5)+2*log(1+add(0,D))+(.6+o.dustExponentBonus)*add(0,D)+log(1+well/10)+energy+log(2)+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[0]);
  const rate=N[0]+1.05*total+G+log(o.orbitSpeeds[0]),touches=Math.max(0,Math.floor(o.autoTouchRate*dt)-1);
  // Each floor may lose <1 revolution. The relative passive factor
  // uses the minimum frequency; no phase history needed.
  const passiveTime=Math.max(0,dt-10**(-f[0]));
  let gross=log(dt);
  if(touches)gross=add(gross,Math.max(0,rate+log(.005))+log(upgrades?30:10)+log(o.clickMultiplier)+log(touches));
  if(passiveTime>0)gross=add(gross,rate+log(passiveTime));
  gross=down(gross);H=Math.max(H,gross);
  const next=N.slice();
  for(let i=1;i<8;i++){
   const turns=Math.max(0,Math.floor(10**(f[i]+log(dt)))-1);
   if(turns>0)next[i-1]=down(add(N[i-1],N[i]+ls+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[i])+tier*Math.floor(n[i]/10)+log(i<4?2:1)+log(turns)));
  }
  if(H>=12){
   const g=require("./shared-model-options.cjs").dustGrantLog(o,H,dt,upgrades);
   // At these huge resources floor loss is <1 unit; padding covers it.
   D=down(add(D,down(g)));
  }
  rows.push({H,D,gross});
  if(k+1===ticks)break;
  if(gross>=1000&&gross<1e12){
   if(r.some(x=>!(x>.05&&x<2)))return null;
   const cut=gross-8;
   const pn=r.map((v,i)=>Math.max(n[i],Math.floor((cut-a[i])/v)-2));
   if(pn.some(x=>!Number.isSafeInteger(x)))return null;
   for(let i=0;i<8;i++)if(pn[i]>0)next[i]=Math.max(next[i],down(log(pn[i])));
   n=pn;well=Math.max(well,Math.floor((cut-3)/log(7))-2);upgrades=true;
  }
  N=next;
 }
 return {H,D,rows};
}
function lowerOptions(anchor,cfg,bh,cores){
 const W=OGWide,B=OGBlackHole,R=OGGenesisRuntime,E=OGSupernovaProgression,a=R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects),b=B.effects(bh);
 const h={...a,...b,energyFactors:[...a.energyFactors,...b.energyFactors],timeFactors:[...a.timeFactors,...b.timeFactors],speedFactors:[...a.speedFactors,...b.speedFactors],novaRewardMultiplier:require('./shared-model-options.cjs').nova(cfg,a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:null};
 const o=require('./shared-model-options.cjs').effective(E.lowerOptions({...anchor,cores},{automation:cfg.automation,timeFlow:1,achievements:cfg.achievements??0,achievementMultiplier:cfg.achievementMultiplier??1,achievementEffects:cfg.achievementEffects,higherEffects:h}));
 return {o,h,flow:1.25*(1+.05*(anchor.levels.Ar||0))*1.2*h.timeFactors.reduce((v,[,x])=>v*x,1)};
}
function lowerCycle(anchor,cfg,bh,dust){
 const W=OGWide,E=OGSupernovaProgression,silicon=2*(anchor.levels.Si||0),start=W.log(anchor.energy);
 const {o,h}=lowerOptions(anchor,cfg,bh,0),a=lowerSegment(o,start,dust,1);
 if(!a||a.H<306)return null;
 const q=down(W.log(E.rewardAt(W.from(a.H),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier)));
 const b=lowerSegment(lowerOptions(anchor,cfg,bh,W.from(q)).o,start,Math.max(a.D-2,silicon),39);
 if(!b)return null;
 return {H:b.H,q,D:down(b.D-2)};
}
// With auto-feed stopped, S_j is bracketed by S0+j*qLower/Upper.
// P_j=Pmax-4/(1+c*S_j). Integrate the decreasing reciprocal function
// on the left/right of the integer grid to enclose the sum in O(1).
function powerSumBounds(s,d,n,qlo,qhi){
 if(!n)return [0,0];
 const c=d.spinB/300,pmax=d.p+4*(1-d.spin),a=1+c*s.swallowed;
 const sum=(q,upper)=>{
  const b=c*q;
  if(!(b>0))return n/a;
  // For decreasing f, integral(0,n) <= sum f(j) <= f(0)+integral(0,n-1).
  return upper?1/a+Math.log1p(b*(n-1)/a)/b:Math.log1p(b*n/a)/b;
 };
 return [pmax*n-4*sum(qlo,true),pmax*n-4*sum(qhi,false)];
}
function enclosure(anchor,cfg,n,certificate){
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole;
 if(!certificate?.ok||certificate.n!==n)return null;
 const bh=structuredClone(s),flow=lowerOptions(anchor,cfg,s,0).flow;
 // Initial dust lower bound, then a self-consistent lower invariant.
 // d=0 is valid for all late states. Repeated application of a
 // monotone lower map from zero yields an invariant bounded by d0.
 const d0=W.log(W.max(1,anchor.dust));let dl=0,low;
 for(let i=0;i<8;i++){
  low=lowerCycle(anchor,cfg,bh,dl);if(!low)return null;
  const next=Math.min(d0,low.D);if(next<=dl)break;dl=next;
 }
 low=lowerCycle(anchor,cfg,bh,dl);if(!low||low.D<dl)return null;
 const gl=B.log(B.singularityReward(bh,anchor.levels.Au||0,low.H,s.darkMultiplier??1));
 const gu=B.log(B.singularityReward(bh,anchor.levels.Au||0,certificate.H,s.darkMultiplier??1));
 B.advanceShared(bh,2*n,1,flow);
 const d=B.derive(s),rate=d.growth/d.p*(flow/d.p),ps=powerSumBounds(s,d,n,low.q,certificate.q);
 const mass=[Math.max(down(bh.mass),down(s.mass+2*rate*ps[0])),Math.min(up(certificate.massUpper),up(s.mass+2*rate*ps[1]))];
 return {n,lowerPeak:low.H,upperPeak:certificate.H,dust:[low.D,certificate.endDust],dm:[down(add(B.log(s.dm),gl+log(n))),up(add(B.log(s.dm),gu+log(n)))],earned:[down(add(B.log(s.earned),gl+log(n))),up(add(B.log(s.earned),gu+log(n)))],swallowed:[down(s.swallowed+n*low.q),up(s.swallowed+n*certificate.q)],mass,oldMass:[down(bh.mass),up(certificate.massUpper)],singularities:s.singularities+n,remaining:s.remaining-2*n,q:[low.q,certificate.q],dl,du:certificate.du};
}
function upperCycle(anchor,cfg,bh,dust){
 const W=OGWide,E=OGSupernovaProgression,silicon=2*(anchor.levels.Si||0),start=W.log(anchor.energy);
 const {o,h}=lowerOptions(anchor,cfg,bh,0),a=A.upperSegment(o,start,dust,1);
 if(!a||a.H<306)return null;
 const q=up(W.log(E.rewardAt(W.from(a.H),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier)));
 const b=A.upperSegment(lowerOptions(anchor,cfg,bh,W.from(q)).o,start,Math.max(up(a.D-2),silicon),39);
 return b?{H:Math.max(a.H,b.H),q,D:up(b.D-2)}:null;
}
// Refine only K terminal cycles. The skipped prefix still uses a
// single invariant and integrated slow-variable bounds. Neither
// branch is a reconstructed precise snapshot of the true engine.
function refineTail(anchor,cfg,end,K=4){
 const B=OGBlackHole,s=anchor.blackhole,d=B.derive(s),n=end.n,k=Math.min(n,K),skip=n-k;
 const flow=lowerOptions(anchor,cfg,s,0).flow,rate=d.growth/d.p*(flow/d.p);
 const gl=B.log(B.singularityReward(s,anchor.levels.Au||0,end.lowerPeak,s.darkMultiplier??1)),gu=B.log(B.singularityReward(s,anchor.levels.Au||0,end.upperPeak,s.darkMultiplier??1));
 const sum=(v,g,j,edge)=>j?edge(add(B.log(v),g+log(j))):B.log(v);
 const ps=powerSumBounds(s,d,skip,...end.q);
 let x={mass:[down(s.mass+2*rate*ps[0]),up(s.mass+2*rate*ps[1])],dust:skip?[end.dl,end.du]:[OGWide.log(anchor.dust),OGWide.log(anchor.dust)],
  dm:[sum(s.dm,gl,skip,down),sum(s.dm,gu,skip,up)],earned:[sum(s.earned,gl,skip,down),sum(s.earned,gu,skip,up)],
  swallowed:[down(s.swallowed+skip*end.q[0]),up(s.swallowed+skip*end.q[1])]};
 for(let i=skip;i<n;i++){
  const states=[0,1].map(q=>({...structuredClone(s),mass:x.mass[q],peak:Math.max(s.peak,x.mass[q]),swallowed:x.swallowed[q],dm:B.storeLog(x.dm[q]),earned:B.storeLog(x.earned[q]),singularities:s.singularities+i,remaining:s.remaining-2*i}));
  const hi=structuredClone(states[1]);B.advanceShared(hi,2,1,lowerOptions(anchor,cfg,hi,0).flow);
  const a=lowerCycle(anchor,cfg,states[0],x.dust[0]),b=upperCycle(anchor,cfg,hi,x.dust[1]);
  if(!a||!b)return null;
  const gains=[a,b].map((v,q)=>B.log(B.singularityReward(states[q],anchor.levels.Au||0,v.H,s.darkMultiplier??1)));
  const dm=[down(add(x.dm[0],gains[0])),up(add(x.dm[1],gains[1]))],earned=[down(add(x.earned[0],gains[0])),up(add(x.earned[1],gains[1]))];
  x={mass:[down(x.mass[0]+2*rate*B.derive(states[0]).p),up(hi.mass)],dust:[a.D,b.D],dm,earned,swallowed:[down(x.swallowed[0]+a.q),up(x.swallowed[1]+b.q)]};
 }
 for(const key of Object.keys(x)){x[key]=[Math.max(x[key][0],end[key][0]),Math.min(x[key][1],end[key][1])];if(x[key][0]>x[key][1])return null}
 return {...end,...x,skip,refined:k};
}
// Carry interval-valued slow state into another active stable block.
// Reset layout, levels and higher effects are shared; do not create a
// fake point estimate of the skipped economic state.
function carry(anchor,cfg,prior,n){
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole;
 const boundary=q=>({...anchor,dust:W.from(prior.dust[q]),earned:W.from(prior.dust[q]),blackhole:{...structuredClone(s),mass:prior.mass[q],peak:Math.max(s.peak,prior.mass[q]),swallowed:prior.swallowed[q],dm:B.storeLog(prior.dm[q]),earned:B.storeLog(prior.earned[q]),singularities:prior.singularities,remaining:prior.remaining}});
 const lo=boundary(0),hi=boundary(1),cert=A.tightBlock(hi,cfg,n);
 if(!cert.ok)return {ok:false,why:cert.why};
 // Upper-state guard alone cannot establish the 30% rule when the
 // actual initial balance may be smaller.
 const maxGain=B.log(B.singularityReward(hi.blackhole,anchor.levels.Au||0,cert.peakLimit,s.darkMultiplier??1));
 if(maxGain>=prior.dm[0]+log(.3)-1e-7)return {ok:false,why:'timer lower wallet'};
 const lower=enclosure(lo,cfg,n,cert),upper=enclosure(hi,cfg,n,cert);
 if(!lower||!upper)return {ok:false,why:'endpoint'};
 const floor=lowerCycle(lo,cfg,lo.blackhole,Math.min(prior.dust[0],lower.dl));
 if(!floor||floor.H<306)return {ok:false,why:'lower floor'};
 const l=refineTail(lo,cfg,lower,4)??lower,h=refineTail(hi,cfg,upper,4)??upper;
 const next={n:prior.n+n,singularities:prior.singularities+n,remaining:prior.remaining-2*n};
 for(const key of ['mass','dust','dm','earned','swallowed']){
  next[key]=[l[key][0],h[key][1]];
  if(next[key][0]>next[key][1])return {ok:false,why:'empty interval'};
 }
 return {ok:true,next,cert,skipped:Math.max(0,n-4)};
}
module.exports={lowerSegment,lowerCycle,upperCycle,lowerOptions,enclosure,powerSumBounds,refineTail,carry};

},
"./full-profile-block-envelope.cjs":function(module,exports,require,process){
'use strict';
// Upper envelope of actual full-unlock profile, using positive arithmetic.
// Not formal directed-rounding: padded log arithmetic, and assumes the
// existing late purchase loop increases price monotonically as modeled.
const log=Math.log10,ln=Math.LN10,seed=[10,10,10,10,0,0,0,0],add=(a,b)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(10**(-Math.abs(a-b)))/ln;
const plus=(...a)=>a.reduce(add,-Infinity),pad=x=>Number.isFinite(x)?x+Math.max(1e-6,Math.abs(x)*2**-44):x;
function upperSegment(o,start,dust,ticks){
 const W=OGWide,{base,growth,period}=OG_ORBITAL_DATA;
 const dt=.05*[1.25,o.timeFlow,1.2,...o.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const allprod=o.achievementMultiplier*1.5*(1+37/25)*1.5,ls=log(allprod),tier=log(1+(1+.1+.1+o.tierBonus+.1)),price=growth.map(x=>log(x**(o.priceExponent*.95))),b=base.map(log);
 const speed=log(1.25*1.5*o.orbitSpeedMultiplier*1.2*1.5*(1+.1+.1+.1+o.overdriveBonus)*o.extraSpeedFactors.reduce((v,[,x])=>v*x,1));
 const energy=W.log(o.energyMultiplier)+log(37?1.2**37:1),dustFactor=.6+o.dustExponentBonus;
 const grant=H=>require("./shared-model-options.cjs").dustGrantLog(o,H,dt,true);
 let N=seed.map(x=>x?log(x):-Infinity),n=seed.slice(),well=0,H=start,E=start,D=dust;const rows=[];
 for(let k=0;k<ticks;k++){
  const G=speed+log(1+(.06+.01+.02+.03+.03+o.wellBonus)*well);
  const f=period.map((x,i)=>G-log(x)+log(i>=4?1.5:1)+log(i>=6?2:1)+log(o.orbitSpeeds[i]));
  const total=tier*Math.floor(n[0]/10)+ls+log(2*(1+.02*n.reduce((a,b)=>a+b,0))*5)+2*log(1+add(0,D))+dustFactor*add(0,D)+log(1+well/10)+energy+log(2*o.conjunctionMultiplier*5*2*1.5)+log(Math.min(10,1+k*dt/75))+log(1+Math.max(0,E))+log(2)+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[0]);
  const rate=N[0]+1.05*total+G+log(o.orbitSpeeds[0]);
  const touches=Math.ceil(o.autoTouchRate*dt+1e-10)+1;
  const raw=plus(log(dt),Math.max(0,rate+log(.005))+log(30)+log(o.clickMultiplier)+log(touches),rate+add(log(dt),-f[0]));
  E=pad(add(E,raw));H=Math.max(H,E);
  const next=N.slice();
  for(let i=1;i<8;i++){
   // Exact cancellation of turnSpeed in rate * turns/turnSpeed,
   // then upper bound turns <= turnSpeed*dt+1.
   const trans=ls+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[i])+tier*Math.floor(n[i]/10)+log(i<4?2:1)+add(f[i]+log(dt),0);
   next[i-1]=pad(add(N[i-1],N[i]+trans));
  }
  D=pad(add(D,grant(H)));rows.push({H,D});
  if(k+1===ticks)break;
  // A price bought cannot exceed the prebuy wallet. Its total purchase
  // count is bounded by that price index; upper price-count error grows
  // with exponent. Keep a loose extra allowance for floating drift.
  // Restrict to counts whose integer indices are safe binary64.
  const upper=E+Math.max(1e-5,Math.abs(E)*2**-42);
  const pn=price.map((r,i)=>Math.max(n[i],Math.floor((upper-b[i])/r)+2));
  if(pn.some(x=>!Number.isSafeInteger(x)))return null;
  for(let i=0;i<8;i++)if(pn[i]>0)next[i]=pad(add(next[i],log(pn[i])));
  n=pn;well=Math.max(well,Math.floor((upper-3)/log(7))+2);N=next;
 }
 return {H,D,rows,dt};
}
function block(anchor,cfg,n,{peakLimit=anchor.genesis.requirementLog,counterfactual=false}={}){
 const W=OGWide,B=OGBlackHole,R=OGGenesisRuntime,E=OGSupernovaProgression,s=anchor.blackhole,d=B.derive(s),goal=anchor.genesis.requirementLog;
 if(!Number.isSafeInteger(n)||n<1||!s.active||s.remaining<=2*n||s.singularities<20||anchor.cap!==306||anchor.record!==306||anchor.cores!==0||anchor.rounds!==0||anchor.starNodes.length!==37||anchor.completedChallenges.length!==8||anchor.challenge!==null||s.trial>=0||d.spin<B.AUTO_FEED_STOP_SPIN||s.levels[1]!==10||s.levels[2]!==10)return {ok:false,why:'anchor'};
 if(anchor.genesis?.distortions?.some(Boolean))return {ok:false,why:'distorted profile'};
 const bh=structuredClone(s),gain=B.singularityReward(s,anchor.levels.Au||0,peakLimit,s.darkMultiplier??1);
 if(gain===null)return {ok:false,why:'gain'};
 const gl=B.log(gain),dm=B.log(s.dm),dmUpper=pad(add(dm,gl+log(n)));
 if(gl>=dm+log(.3)-1e-7)return {ok:false,why:'30%'};
 if(!counterfactual&&dmUpper>=d.costs[0]-1e-7)return {ok:false,why:'disk'};
 bh.dm=B.storeLog(dmUpper);bh.earned=B.storeLog(pad(add(B.log(s.earned),gl+log(n))));
 bh.swallowed=Infinity;bh.singularities+=n;
 const higher=R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects);
 const combine=()=>{const a=higher,b=B.effects(bh);return {...a,...b,energyFactors:[...a.energyFactors,...b.energyFactors],timeFactors:[...a.timeFactors,...b.timeFactors],speedFactors:[...a.speedFactors,...b.speedFactors],novaRewardMultiplier:require('./shared-model-options.cjs').nova(cfg,a.novaRewardMultiplier??1,b.novaRewardMultiplier??1),dustMultiplier:W.mul(a.dustMultiplier??1,b.dustMultiplier??1),productionExponent:(a.productionExponent??1)*(b.productionExponent??1),energyHardCap:null}};
 const clock=h=>1.25*1.2*(1+.05*(anchor.levels.Ar||0))*h.timeFactors.reduce((v,[,x])=>v*x,1);
 B.advanceShared(bh,2*n,1,clock(combine()));
 if(!bh.active)return {ok:false,why:'phase'};
 // A later peak mass may unlock research; test at the upper state.
 if(B.automate(structuredClone(bh),{...cfg.automation.blackhole,...(counterfactual?{upgrades:false}:{}),fastBurst:!!cfg.automation.initial?.fastBurst,initialBuy:!!cfg.automation.initial?.blackholeBuy}))return {ok:false,why:'automation'};
 const opts=cores=>require('./shared-model-options.cjs').effective(E.lowerOptions({...anchor,cores},{automation:cfg.automation,timeFlow:1,achievements:cfg.achievements??0,achievementMultiplier:cfg.achievementMultiplier??1,achievementEffects:cfg.achievementEffects,higherEffects:combine()}));
 const o=opts(0),dt=clock(combine())*.05,grant=require("./shared-model-options.cjs").dustGrantLog(o,peakLimit,dt,true);
 // Upper dust invariant for a full block: 40 maximal grants and
 // singularity's 99% loss, ignore the extra nova loss for safety.
 const silicon=2*(anchor.levels.Si||0);
 // Two 1% retentions: ((D+g)/100 + Si +39g)/100.
 const d0=W.log(W.max(1,anchor.dust)),g=grant;
 const du=pad(Math.max(d0,plus(g-4,g+log(39)-2,silicon-2)-log(1-1e-4),silicon));
 const start=W.log(anchor.energy);
 // Universal per-tick energy floor from reset gifts, minimum positive
 // factors, minimum current flow. A first-tick nova then follows from
 // the existing full-unlock waiting policy, and timer eligibility at
 // the last tick follows from the same floor. No purchase monotonicity
 // is used for the floor.
 const base=R.effects(anchor.genesis,cfg.lateProfile,cfg.higherEffects),lowBH=B.effects(s);
 const low=require('./shared-model-options.cjs').effective(E.lowerOptions({...anchor,cores:0},{automation:cfg.automation,timeFlow:1,achievements:cfg.achievements??0,achievementMultiplier:cfg.achievementMultiplier??1,achievementEffects:cfg.achievementEffects,higherEffects:{...base,...lowBH,energyFactors:[...base.energyFactors,...lowBH.energyFactors],timeFactors:[...base.timeFactors,...lowBH.timeFactors],speedFactors:[...base.speedFactors,...lowBH.speedFactors],dustMultiplier:base.dustMultiplier}}));
 const lowDt=.05*[1.25,low.timeFlow,1.2,...low.extraTimeFactors.map(x=>x[1])].reduce((a,b)=>a*b,1);
 const lp=low.achievementMultiplier*1.5*(1+37/25)*1.5,lt=1+(1+.1+low.tierBonus+.1);
 const lg=log(1.25*1.5*low.orbitSpeedMultiplier*low.extraSpeedFactors.reduce((v,[,x])=>v*x,1));
 const lrate=1+1.05*(log(lt)+log(lp)+log(5)+W.log(low.energyMultiplier)+37*log(1.2)+log(2)+W.log(low.allOrbitMultiplier)+W.log(low.orbitFactors[0]))+lg+log(low.orbitSpeeds[0]);
 const floor=log(Math.floor(low.autoTouchRate*lowDt))+log(10)+log(low.clickMultiplier)+Math.max(0,lrate+log(.005))-1e-5;
 if(floor<B.HORIZON_LOG)return {ok:false,why:'energy floor',floor};
 const a=upperSegment(o,start,du,1);if(!a)return {ok:false,why:'count range'};
 const q=W.log(E.rewardAt(W.from(a.H),306,306,anchor.levels,anchor.starNodes,combine().novaRewardMultiplier));
 if(!Number.isFinite(q))return {ok:false,why:'nova'};
 const next=Object.keys(E.costs).filter(k=>(anchor.levels[k]||0)<E.maxLevel(k)&&!E.elementLock(k,anchor.levels,anchor.completedChallenges)).map(k=>({k,price:W.log(E.costs[k](anchor.levels[k]||0))})).sort((a,b)=>a.price-b.price)[0];
 const b=upperSegment(opts(W.from(q)),start,Math.max(a.D-2,silicon),39);
 if(!b)return {ok:false,why:'count range'};
 const H=Math.max(a.H,b.H),endDust=b.D-2;
 const info={H,q,du,endDust,next,dmUpper,massUpper:bh.mass,goal,n,floor,peakLimit,upperRows:b.rows,upperFirst:a.H};
 if(H>=peakLimit)return {ok:false,why:'energy upper',...info};
 if(endDust>du)return {ok:false,why:'dust invariant',...info};
 if(!counterfactual&&next&&q>=next.price-1e-7)return {ok:false,why:'element '+next.k,...info};
 // Conditional on horizon eligibility after 2s and the required 1+39
 // event structure (separate lower-bound certificate).
 return {ok:true,...info};
}
// A proposed tighter peak limit must independently pass the same
// first-crossing bound, not merely fit previously observed peaks.
function tightBlock(anchor,cfg,n,{counterfactual=false,peakLimit=anchor.genesis.requirementLog}={}){
 let limit=peakLimit,best=null,last=null;
 for(let i=0;i<8;i++){
  const r=block(anchor,cfg,n,{peakLimit:limit,counterfactual});last=r;
  if(r.ok)best=r;
  if(!Number.isFinite(r.H)||r.H>=limit||r.endDust>r.du)break;
  const next=(r.H+limit)/2;
  if(limit-next<Math.max(1e-5,limit*1e-6))break;
  limit=next;
 }
 return best??last;
}
module.exports={upperSegment,block,tightBlock};

},
"./phase-coordinate-end.cjs":function(module,exports,require,process){
'use strict';
// Interval state at singularity reset. No intermediate point replay.
const C=require('./phase-clock-macro.cjs'),M=require('./phase-coordinate-sum.cjs'),T=require('./phase-moments.cjs'),F=require('./affine-cycle-envelope.cjs'),E=require('./block-end-state.cjs');
const log=Math.log10,ln=Math.LN10;
function phaseAt(s,clock,n){
 const tick=40*n,f=clock.first,p=clock.steady;
 let a,b,k;
 if(tick<f.grid){a=b=s.remaining;k=tick}
 else{a=p.lo;b=p.hi;k=(tick-f.grid)%clock.period}
 const t=k*.05;
 if(t<a)return {active:true,remaining:[a-t,b-t],radiation:[0,0]};
 if(t>=b){
  const d=OGBlackHole.derive(s),rad=x=>-clock.params.eq*Math.expm1(-clock.params.k*x);
  return {active:false,remaining:[d.dormant-(t-a),d.dormant-(t-b)],radiation:[rad(t-b),rad(t-a)]};
 }
 return null;
}
// Separate capped passive-dust envelope, independent of orbit feedback.
 // Same VII admission assumptions: e306, unchanged levels, no competing
 // reset/upgrade. The lower production envelope must certify saturation
 // after BOTH resets. Dormant and maximum active flow bound every tick.
 // All arithmetic is logarithmic; outward padding covers wide rounding
 // and integer floors in this large-reward regime.
function saturatedDust(anchor,cfg,r,n,clock,saturation){
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole,xmax=r.x(n-1),maxH=Math.log10(Number.MAX_VALUE);
 if(!r.lo.rows?.[1]||[r.lo.rows[0],r.lo.rows[1]].some(l=>Math.min(F.val(l,0),F.val(l,xmax))<maxH+1e-5))return null;
 const dormant={...s,active:false},d=B.derive(s),{o,flow}=E.lowerOptions(anchor,cfg,dormant,0);
 const maxPower=d.p+4*(1-d.spin),retained=!!cfg.lateProfile&&anchor.upgrades?.[9]===1;
 const grant=require('./shared-model-options.cjs').dustGrantLog;
 const base=[grant(o,maxH,.05*flow,retained),grant(o,maxH,.05*flow,true)];
 const g=[base[0],base[1]+log(maxPower)];
 if(!g.every(Number.isFinite)||g[0]<20||g[1]<g[0])return null;
 const initial=W.log(anchor.dust),silicon=2*(anchor.levels.Si||0),q=4;
 const pad=j=>1e-5+Math.abs(g[j])*2**-40+n*1e-10;
 // F(x) = max(silicon/100 + post/100, (x+pre+100post)/10000).
 // Apply the geometric sum analytically for the skipped prefix.
 const bulk=(j,count)=>{
  if(!count)return initial;
  const shift=j?1:-1,p=pad(j);
  const pre=g[j]+shift*p,post=pre+log(39),b=B.add(pre,post+2),L=B.add(silicon,post)-2;
  const affine=(v,k)=>k===0?v:B.add(v-q*k,b-log(9999)+Math.log1p(-(10**(-q*k)))/ln);
  return Math.max(affine(initial,count),affine(L,count-1),L)+shift*p;
 };
 // Fully active grid ticks are guaranteed active at production; the
 // fractional transition tick may still use active flow. Count it on the
 // upper side only. No actual future snapshot or production loop.
 const possibleBefore=t=>{
  const a=clock.first,b=clock.steady;
  if(t<=a.grid)return Math.min(t,a.activeGrid);
  const v=t-a.grid;
  return a.activeGrid+Math.floor(v/clock.period)*b.activeGrid+Math.min(v%clock.period,b.activeGrid);
 };
 const power=(i,j)=>{
  if(!saturation)return j?maxPower:d.p;
  if(Number.isFinite(s.fixedPower))return d.p;
  const full=saturation.perUnfed,feed=saturation.perFed,delta=feed-full,[kl,ku]=saturation.fedCycles;
  // Bound the capture available from the start through the end of the
  // cycle; after the first tick a capture may change the active power.
  const m=i+j,k=j?Math.min(m,ku):Math.max(0,kl-(n-m));
  const v=s.swallowed+m*full+k*delta+(j?1:-1)*(saturation.roundingPad+1e-6);
  return Math.max(1,Math.min(maxPower,maxPower-4/(1+d.spinB*Math.max(0,v)/300)));
 };
 const tail=Math.min(n,8),skip=n-tail;
 const one=j=>{
  let value=bulk(j,skip);
  for(let i=skip;i<n;i++){
   const begin=40*i,active=j?possibleBefore:clock.activeBefore,powerNow=power(i,j),sign=j?1:-1;
   const a=active(begin+1)-active(begin),b=active(begin+40)-active(begin+1);
   const pre=base[j]+log(1+(powerNow-1)*a)+sign*pad(j),post=base[j]+log(39+(powerNow-1)*b)+sign*pad(j);
   value=Math.max(B.add(silicon,post)-2,B.add(B.add(value,pre),post+2)-4)+sign*pad(j);
  }
  return value;
 };
 return {dust:[Math.max(bulk(0,n),one(0)),Math.min(bulk(1,n),one(1))],grant:g,certified:true,tail};

}
function endpoint(anchor,cfg,r,n,{counterfactual=false}={}){
 if(n<1||n>r.n||(!counterfactual&&n>r.safe))return null;
 const B=OGBlackHole,W=OGWide,P=OGSupernovaProgression,s=anchor.blackhole,clock=C.schedule(s),h=E.lowerOptions(anchor,cfg,s,0).h;
 const cap=W.log(P.rewardAt(W.from(306),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier)),xmax=r.x(n-1);
 // The reward INPUT saturates at log10(Double.MaxValue), not the
 // energy itself. The clipped log curve is still concave; above the
 // clipping point the tangent is horizontal and its sum is constant.
 const maxH=Math.log10(Number.MAX_VALUE);
 function qline(line,upper){
  const a=line.first[0],b=line.first[1],A=1+.1*(a-306),B=.1*b;
  if(!(a>=306&&A>0&&B>=0&&Number.isFinite(A+B*xmax)))return null;
  const q=x=>cap+log(1+.1*(Math.min(maxH,a+b*x)-306)),x=xmax/2;
  const slope=upper?(a+b*x>=maxH?0:B/((A+B*x)*ln)):xmax?(q(xmax)-q(0))/xmax:0;
  const intercept=upper?q(x)-slope*x:q(0);
  return {intercept:intercept+(upper?1e-6:-1e-6),slope,min:q(0)-1e-6,max:q(xmax)+1e-6};
 }
 const lo=qline(r.lo,false),act=qline(r.active,false),hi=qline(r.hi,true);if(!lo||!act||!hi)return null;
 const a=T.moments(r.moments,n,0),b=T.moments(r.moments,n,1),sum=(l,m)=>l.intercept*m[0]+l.slope*m[1];
 const autoFeed=r.base.coarse.mayAutoFeed;
 let swallowed=[s.swallowed+sum(act,a)+sum(lo,b),s.swallowed+(autoFeed?2:1)*(sum(hi,a)+sum(hi,b))];
 let q=[Math.min(lo.min,act.min),hi.max*(autoFeed?2:1)],saturation=null;
 if([r.lo,r.active].every(l=>Math.min(F.val(l.first,0),F.val(l.first,xmax))>=maxH)){
  const Q=P.rewardAt(Number.MAX_VALUE,306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier);
  saturation=saturatedCapture(s,cfg,Q,n);
  if(saturation){swallowed=saturation.swallowed;q=saturation.q}
 }
 const pad=Math.max(1e-6,swallowed[1]*2**-40,saturation?.roundingPad??0);
 swallowed[0]-=pad;swallowed[1]+=pad;
 const mass=C.massBounds(anchor,cfg,n,clock,q,{mayFeed:saturation?saturation.fedCycles[1]>0:autoFeed});if(!mass)return null;
 const j=n-1,z=r.x(j),oldDust=[Math.max(F.val(r.base.r.lo.end,j),F.val(r.lo.end,z)),Math.min(F.val(r.base.r.hi.end,j),F.val(r.hi.end,z))];
 const dustProof=saturatedDust(anchor,cfg,r,n,clock,saturation),dust=dustProof?[Math.max(oldDust[0],dustProof.dust[0]),Math.min(oldDust[1],dustProof.dust[1])]:oldDust;
 if(dust[0]>dust[1])return null;
 const dm=[M.balance(r,n,false),M.balance(r,n,true)];
 // The same gained amount enters earned and spendable DM; evaluate
 // earned directly from gain bounds, not subtract nearly equal balances.
 const gain=[T.total(r,n,false)+r.base.r.K-2e-6,T.total(r,n,true)+r.base.r.K+2e-6];
 const earned=[B.add(B.log(s.earned),gain[0])-1e-6,B.add(B.log(s.earned),gain[1])+1e-6];
 return {mass:mass.mass,swallowed,dm,earned,dust,phase:phaseAt(s,clock,n),singularities:s.singularities+n,n,q,activeTicks:mass.ticks,saturation,dustProof,oldDust};
}
// Once every first tick exceeds the reward input cap, Q is constant
// until an element or other multiplier changes. At fixed stage/research,
// pre-Nova spin is monotone in captured logarithm. Each fed cycle adds
// log10(1+.1Q) + log10(1+.9Q); later cycles add log10(1+Q).
// No element purchases may occur inside the certified prefix.
function saturatedCapture(s,cfg,Q,n){
 const B=OGBlackHole,W=OGWide,d=B.derive(s),full=B.feedCredit(Q);
 if(!Number.isSafeInteger(n)||n<1||!Number.isFinite(full)||full<3||!Number.isFinite(s.swallowed)||!(d.spinB>0))return null;
 const enabled=!!cfg.automation?.blackhole?.feed&&B.voidAutomationUnlocked(s,1)&&d.spin<B.AUTO_FEED_STOP_SPIN;
 let fed=0,perFed=full,range=[0,0];
 if(enabled){
  const amount=W.fromLogValue(W.logValue(B.autoFeedAmount(s,Q)));
  fed=W.cmp(Q,amount)<0?Q:amount;
  if(W.cmp(fed,0)>0){
   perFed=B.feedCredit(fed)+B.feedCredit(W.sub(Q,fed));
   if(!(perFed>=full&&Number.isFinite(perFed)))return null;
   const threshold=300/d.spinB*B.AUTO_FEED_STOP_SPIN/(1-B.AUTO_FEED_STOP_SPIN);
   // Bound accumulated floating rounding near the single integer switch.
   // The threshold is small for this full-unlock profile; widen rather
   // than claim an exact count when a boundary is numerically ambiguous.
   const tol=Math.max(1e-6,Math.abs(threshold)*2**-40,n*Number.EPSILON*Math.max(threshold,s.swallowed,perFed)*4);
   const count=x=>Math.max(0,Math.min(n,Math.ceil((x-s.swallowed)/perFed)));
   range=[count(threshold-tol),count(threshold+tol)];
  }
 }
 const delta=perFed-full,swallowed=range.map(k=>s.swallowed+n*full+k*delta);
 const q=[range[0]===n?perFed:full,range[1]===0?full:perFed].map((v,i)=>v+(i?1e-6:-1e-6));
 const ne=2*n*Number.EPSILON;const roundingPad=(ne<.5?ne/(1-ne):2*ne)*Math.abs(swallowed[1])+n*1e-8;
 return {rewardLog:W.log(Q),fedCycles:range,perFed,perUnfed:full,swallowed,q,roundingPad};
}
// Fixed work at the end of a macro block. Use integrated slow-state
// endpoints for each local cycle; only propagate the dust interval.
// For a mixed phase, dormant speed is a lower bound and active speed
// is an upper bound. This does not reconstruct any point snapshot.
function refineDust(anchor,cfg,r,n,K=8){
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole,clock=C.schedule(s);
 const end=endpoint(anchor,cfg,r,n);
 if(!end||!clock||r.base.coarse.mayAutoFeed)return null;
 const k=Math.min(n,K),skip=n-k;
 const before=skip?endpoint(anchor,cfg,r,skip):{mass:[s.mass,s.mass],swallowed:[s.swallowed,s.swallowed],dm:[B.log(s.dm),B.log(s.dm)],earned:[B.log(s.earned),B.log(s.earned)],dust:[W.log(anchor.dust),W.log(anchor.dust)],singularities:s.singularities};
 if(!before)return null;
 let prev=before,dust=before.dust.slice(),tightened=0;
 function boundState(e,j,active){
  return {...structuredClone(s),mass:e.mass[j],peak:Math.max(s.peak,e.mass[j]),swallowed:e.swallowed[j],dm:B.storeLog(e.dm[j]),earned:B.storeLog(e.earned[j]),singularities:e.singularities,active,radiation:0};
 }
 for(let i=skip;i<n;i++){
  const next=i+1===n?end:endpoint(anchor,cfg,r,i+1);if(!next)return null;
  const lo=boundState(prev,0,clock.activeAt(i)===40),hi=boundState(next,1,true);
  const a=E.lowerCycle(anchor,cfg,lo,dust[0]),b=E.upperCycle(anchor,cfg,hi,dust[1]);
  if(!a||!b)return null;
  dust=[Math.max(next.dust[0],a.D),Math.min(next.dust[1],b.D)];
  if(dust[0]>dust[1])return null;
  if(dust[1]-dust[0]<next.dust[1]-next.dust[0])tightened++;
  prev=next;
 }
 return {...end,dust,refined:k,tightened};
}
function pair(anchor,cfg,prior,n){
 if(!prior?.phase?.active||prior.phase.radiation[1]!==0)return {ok:false,why:'phase boundary'};
 const W=OGWide,B=OGBlackHole,s=anchor.blackhole;
 const state=i=>({...anchor,dust:W.from(prior.dust[i]),earned:W.from(prior.dust[i]),blackhole:{...structuredClone(s),mass:prior.mass[i],peak:Math.max(s.peak,prior.mass[i]),swallowed:prior.swallowed[i],dm:B.storeLog(prior.dm[i]),earned:B.storeLog(prior.earned[i]),singularities:prior.singularities,remaining:prior.phase.remaining[i],radiation:0,active:true}});
 const lo=state(0),hi=state(1),guarded={...cfg,researchTimerBalanceLog:prior.dm[0]},a=M.solve(lo,guarded,n),b=a.ok?M.solve(hi,{...guarded,researchTimerGainFloor:a.base.timerGainFloor},n):a;
 if(!a.ok||!b.ok)return {ok:false,why:a.ok?b.why:a.why};
 // The next event could occur at any enclosed starting state.
 // Use upper state's energy/DM/cores for the exclusion test, and
 // lower balance for the relative 30% branch (checked by lo.solve).
 const aa=C.schedule(lo.blackhole),bb=C.schedule(hi.blackhole);
 if(!aa||!bb||aa.first.activeTicks!==bb.first.activeTicks||aa.first.grid!==bb.first.grid)return {ok:false,why:'clock split'};
 return {ok:true,lo,hi,a,b,earliest:M.events(hi,cfg,b),latest:M.events(lo,cfg,a)};
}
function carry(anchor,cfg,prior,n){
 const p=pair(anchor,cfg,prior,n);if(!p.ok)return p;
 const {lo,hi,a,b}=p;
 const ev=M.events(hi,cfg,b),safe=Math.min(a.safe,ev.safe);
 if(safe<n)return {ok:false,why:'event',safe};
 const l=endpoint(lo,cfg,a,n),u=endpoint(hi,cfg,b,n);
 if(!l||!u||!l.phase||!u.phase||l.phase.active!==u.phase.active)return {ok:false,why:'endpoint'};
 const next={n:prior.n+n,singularities:prior.singularities+n,phase:{active:l.phase.active,remaining:[l.phase.remaining[0],u.phase.remaining[1]],radiation:[Math.min(...l.phase.radiation,...u.phase.radiation),Math.max(...l.phase.radiation,...u.phase.radiation)]}};
 for(const k of ['mass','swallowed','dm','earned','dust'])next[k]=[l[k][0],u[k][1]];
 return {ok:true,next};
}
module.exports={endpoint,carry,pair,phaseAt,refineDust,saturatedCapture,saturatedDust};

},
"./stable-saturation-boundary.cjs":function(module,exports,require,process){
'use strict';
// Sufficient first-production-tick saturation condition. Do not require
// a high post-purchase wallet: the game records the pre-debit peak.
const E=require('./block-end-state.cjs');
function purchaseBudget(pricePower,freeWell=true){
 const B=OGBlackHole,{base,growth,upgradeCosts}=OG_ORBITAL_DATA,H=B.HORIZON_LOG;
 if(!(pricePower>0&&Number.isFinite(pricePower)))return null;
 const streams=base.map((a,i)=>({a,r:growth[i]**pricePower,paid:true}));
 streams.push({a:1000,r:7,paid:!freeWell});
 let cost=Math.log10(upgradeCosts.reduce((a,b)=>a+b,0));
 const rows=streams.map(({a,r,paid})=>{
  if(!(r>1))throw RangeError('price ratio');
  const lr=Math.log10(r),la=Math.log10(a),n=Math.max(0,1+Math.floor((H-la)/lr));
  if(!Number.isSafeInteger(n))throw RangeError('purchase count');
  const last=n?la+(n-1)*lr:-Infinity;
  const c=n?last+Math.log10(r/(r-1))+Math.log10(-Math.expm1(-n*Math.log(r))):-Infinity;
  if(paid)cost=B.add(cost,c);
  return {n,last,cost:paid?c:-Infinity,paid};
 });
 return {costLog:cost,budgetLog:B.add(cost,H),cap:H,rows};
}
function guard(a,cfg){
 if(cfg.autoCollapse!==false||cfg.automation?.collapse!==false)return 'collapse';
 if(a.record!==306||a.cap!==306||a.rounds!==0||a.challenge!==null||a.blackhole?.trial!==-1||a.starNodes.length!==37||a.completedChallenges.length!==8)return 'anchor';
 if(!OGGenesisRuntime.effects(a.genesis,cfg.lateProfile,cfg.higherEffects).retainOrbitUpgradesOnHigherReset)return 'upgrade retention';
 return null;
}
function boundary(anchor,cfg){
 const W=OGWide,B=OGBlackHole,R=OGOrbitalRules,OP=OGOrbitProduction,s=anchor.blackhole;
 const reject=why=>({ok:false,why});
 const reason=guard(anchor,cfg);if(reason)return reject(reason);
 if(!B.horizonUnlocked(s)||B.derive(s).stage!==8||!anchor.starPrevious.includes(12)||!anchor.starNodes.includes(12)||s.trial!==-1)return reject('reset seed/stage');
 if(!Number.isFinite(s.mass)||!Number.isFinite(s.peak)||s.mass<0)return reject('mass');
 // Hold peak, research, and earned DM fixed. In the admitted block these
 // never decrease. Strip active power, dust, cores, upgrades, conjunction,
 // overdrive, auto-touch and other nonnegative transient contributions.
 const b0={...s,mass:0,active:false},b1={...b0,mass:1};
 const a=E.lowerOptions(anchor,cfg,b0,0),o=a.o;
 const l0=W.log(o.energyMultiplier);
 const exponent=1.05*o.productionExponent;
 const massCoefficient=Number(B.energyEffects(b1).actualMassEffect);
 const slope=(massCoefficient+(s.research2.includes(10)?.05:0))*exponent;
 const dt=.05*a.flow;
 const all=OP.evaluate({nodes:anchor.starNodes,achievementEffects:o.achievementEffects}).early;
 const tier=R.tierBase({upgrade:0,star:true,bonus:o.tierBonus,anomaly:true});
 const rev=R.revolution({well:1,upgrade:false,star:true,constellation:true,element:o.orbitSpeedMultiplier,active:false,overdrive:1,higher:o.extraSpeedFactors.reduce((z,[,v])=>W.mul(z,v),1),allOrbit:all});
 const sparkSpeed=o.orbitSpeeds[0],turn=rev.value/OG_ORBITAL_DATA.period[0]*sparkSpeed;
 if(rev.wide||!Number.isFinite(turn)||!(turn>0&&dt>0&&Number.isFinite(dt)&&slope>0&&Number.isFinite(slope)&&exponent>0&&tier>=1&&o.dustExponentBonus>=-.6))return reject('coefficient');
 if(!(o.wellBonus>=0&&o.conjunctionMultiplier>=1&&o.overdriveBonus>=0))return reject('positive factors');
 // One revolution may be lost to phase/rounding; using dt-1/turn
 // remains valid for zero reset phase and any subsequent phase.
 const span=dt-1/turn;if(!(span>0))return reject('first revolution');
 const constant=1+exponent*(Math.log10(tier)+W.log(all)+Math.log10(5)+l0+37*Math.log10(1.2)+Math.log10(2)+W.log(o.allOrbitMultiplier)+W.log(o.orbitFactors[0]))+Math.log10(rev.value)+Math.log10(sparkSpeed)+Math.log10(span);
 const cap=Math.log10(Number.MAX_VALUE),margin=1e-5;
 const budget=purchaseBudget(o.priceExponent*.95,true);
 if(!budget||!(massCoefficient>0))return reject('budget');
 const saturationMinimumMass=Math.max(0,(cap+margin-constant)/slope);
 const productionBudgetMass=Math.max(0,(budget.budgetLog+margin-constant)/slope);
 // Stronger, deliberately simple admission rule: the mass effect
 // alone must reach the capped-price-prefix budget. Additionally
 // require the first-tick production lower estimate to reach it.
 const massOnlyMinimum=(budget.budgetLog+margin)/massCoefficient;
 const minimumMass=Math.max(massOnlyMinimum,productionBudgetMass);
 const lowerPeak=constant+slope*s.mass-margin;
 return {ok:true,saturated:lowerPeak>=cap,admitted:s.mass>=minimumMass&&lowerPeak>=budget.budgetLog,minimumMass,saturationMinimumMass,productionBudgetMass,massOnlyMinimum,massCoefficient,budget,lowerPeak,cap,constant,slope,dt,turn,margin,assumptions:'dormant, zero dust/cores, reset seed 10, no upgrades/conjunction/auto touch; unchanged stage/research/elements and nondecreasing earned DM'};
}
module.exports={boundary,purchaseBudget,guard};

},
"./phase-disk-transition.cjs":function(module,exports,require,process){
'use strict';
// Conditional interval transition at the first certain disk event.
const M=require('./phase-coordinate-sum.cjs'),End=require('./phase-coordinate-end.cjs');
function solve(anchor,cfg,n){
 const B=OGBlackHole,s=anchor.blackhole,r=M.solve(anchor,cfg,n);
 if(!r.ok)return r;
 const ev=M.events(anchor,cfg,r),[a,b]=ev.disk;
 if(a===null||a!==b||a<1)return {ok:false,why:'disk timing ambiguous',events:ev};
 if([ev.element.range[0],ev.genesis[0]].some(x=>x!==null&&x<=a))return {ok:false,why:'competing event',events:ev};
 if(!cfg.automation.blackhole.upgrades)return {ok:false,why:'automation'};
 const end=End.endpoint(anchor,cfg,r,a,{counterfactual:true});
 if(!end||!end.phase)return {ok:false,why:'endpoint'};
 const cost=B.derive(s).costs[0],newLevel=s.levels[0]+1;
 if(end.dm[0]<cost-1e-10)return {ok:false,why:'lower affordability'};
 const wallet=end.dm.map(x=>B.sub(x,cost));
 if(wallet[1]>=cost+Math.log10(4)-1e-10)return {ok:false,why:'multiple disks'};
 const next={...end,dm:wallet,levels:[newLevel,s.levels[1],s.levels[2]]};
 const nextAnchor={...anchor,blackhole:{...s,levels:next.levels}};
 const maxGain=B.log(B.singularityReward(nextAnchor.blackhole,anchor.levels.Au||0,anchor.genesis.requirementLog,s.darkMultiplier??1));
 const timerGuaranteed=maxGain<next.dm[0]+Math.log10(.3)-1e-9;
 return {ok:true,cycle:a,next,nextAnchor,timerGuaranteed,events:ev,preWallet:end.dm,cost};
}
// First post-purchase recovery cycle, without assuming 2s cadence.
// Upper state uses full 2s active growth, lower freezes mass.
// If the trigger bounds disagree, report an interval, not a fake reset.
// Propagate one recovery cycle only when its first trigger tick is
// unambiguous. All resources stay interval-valued. No fabricated point
// frame, no observed future rewards. Reject competing state changes.
function recovery(anchor,cfg,end,{branch=false,maxBranches=12}={}){
 const E=require('./block-end-state.cjs'),A=require('./full-profile-block-envelope.cjs'),B=OGBlackHole,W=OGWide,P=OGSupernovaProgression;
 if(!end.phase?.active||end.phase.remaining[0]<=2)return {ok:false,why:'phase'};
 const s=anchor.blackhole,make=i=>({...structuredClone(s),levels:end.levels,mass:end.mass[i],peak:Math.max(s.peak,end.mass[i]),swallowed:end.swallowed[i],dm:B.storeLog(end.dm[i]),earned:B.storeLog(end.earned[i]),singularities:end.singularities,remaining:end.phase.remaining[i],radiation:0,active:true});
 const l=make(0),u=make(1);
 if(B.derive(l).spin<B.AUTO_FEED_STOP_SPIN||B.derive(l).stage!==8)return {ok:false,why:'spin or stage'};
 const upper=structuredClone(u);B.advanceShared(upper,2,1,E.lowerOptions(anchor,cfg,u,0).flow);
 const start=W.log(anchor.energy),silicon=2*(anchor.levels.Si||0),sides=[l,upper].map((bh,i)=>{
  const seg=i?A.upperSegment:E.lowerSegment,{o,h}=E.lowerOptions(anchor,cfg,bh,0),a=seg(o,start,end.dust[i],1);
  if(!a||a.H<306)return null;
  const q=W.log(P.rewardAt(W.from(a.H),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+(i?1e-6:-1e-6);
  const b=seg(E.lowerOptions(anchor,cfg,bh,W.from(q)).o,start,Math.max(a.D-2+(i?1e-6:-1e-6),silicon),39);
  return b?{a,b,q}:null;
 });
 if(sides.some(x=>!x))return {ok:false,why:'energy'};
 const price=Math.min(...Object.keys(P.costs).filter(k=>(anchor.levels[k]||0)<P.maxLevel(k)&&!P.elementLock(k,anchor.levels,anchor.completedChallenges)).map(k=>W.log(W.floor(P.costs[k](anchor.levels[k]||0)))));
 if(sides[1].q>=price)return {ok:false,why:'element'};
 const goal=anchor.genesis.requirementLog;
 if(sides[1].a.H>=goal)return {ok:false,why:'genesis at nova'};
 let early=null,late=null;
 const peak=(i,k)=>Math.max(sides[i].a.H,sides[i].b.rows[k].H);
 const gain=(i,k)=>B.log(B.singularityReward(i?u:l,anchor.levels.Au||0,Math.max(B.HORIZON_LOG,peak(i,k)),s.darkMultiplier??1));
 for(let k=0;k<39;k++){
  const lo=sides[0].b.rows[k],hi=sides[1].b.rows[k],tick=k+2;
  if(early===null&&hi.H>=B.HORIZON_LOG&&(tick===40||gain(1,k)>=end.dm[0]+Math.log10(.3)-1e-7))early=tick;
  if(late===null&&lo.gross>=B.HORIZON_LOG&&(tick===40||gain(0,k)>=end.dm[1]+Math.log10(.3)+1e-7))late=tick;
 }
 const q=sides.map(x=>x.q),range=[early,late];
 if(early===null||late===null||early>late)return {ok:false,why:'trigger',range,q};
 if(peak(1,late-2)>=goal)return {ok:false,why:'genesis',range,q};
 if(early!==late&&!branch)return {ok:true,range,q,exact:false};
 if(late-early+1>maxBranches)return {ok:false,why:'branch width',range,q};
 function advanceAt(tick){
  const k=tick-2,dt=tick*.05,pad=1e-6,edge=(v,i)=>v+(i?pad:-pad);
  // A non-timer singularity necessarily paid at least 30% of the
  // spendable balance. Intersect this event constraint with the
  // energy-based lower gain; upper gain remains energy-based.
  const gl=Math.max(gain(0,k),tick<40?end.dm[0]+Math.log10(.3)-1e-10:-Infinity),gu=gain(1,k);
  if(gl>gu)return {impossible:true};
  const gains=[gl,gu],dm=[0,1].map(i=>edge(B.add(end.dm[i],gains[i]),i)),earned=[0,1].map(i=>edge(B.add(end.earned[i],gains[i]),i));
  const nextPrice=B.derive(u).costs[0];
  if(dm[1]>=nextPrice-1e-9)return {why:'next disk'};
  const post=[l,u].map((b,i)=>{
   const x=structuredClone(b);B.advanceShared(x,dt,1,E.lowerOptions(anchor,cfg,b,0).flow);
   x.dm=B.storeLog(dm[i]);x.earned=B.storeLog(earned[i]);x.swallowed+=q[i];x.singularities++;
   return x;
  });
  if(post.some(x=>!x.active)||B.automate(structuredClone(post[1]),cfg.automation.blackhole))return {why:'automation'};
  const next={...end,n:end.n,levels:end.levels.slice(),mass:post.map((x,i)=>edge(x.mass,i)),dm,earned,swallowed:post.map((x,i)=>edge(x.swallowed,i)),dust:sides.map((x,i)=>edge(x.b.rows[k].D-2,i)),phase:{active:true,remaining:end.phase.remaining.map(v=>v-dt),radiation:[0,0]},singularities:end.singularities+1,recoveryTicks:(end.recoveryTicks??0)+tick,q};
  return {tick,next,gain:gains};
 }
 const branches=[];
 for(let tick=early;tick<=late;tick++){
  const r=advanceAt(tick);if(r.impossible)continue;
  if(r.why)return {ok:false,why:r.why,range,q};
  branches.push(r);
 }
 if(!branches.length)return {ok:false,why:'empty branches',range,q};
 if(branches.length===1)return {ok:true,range,q,exact:true,...branches[0],branches};
 return {ok:true,range,q,exact:false,branches};
}
// Same reset count, elapsed tick and discrete levels allow a hull merge.
// Other branches stay separate. This is an over-approximation, not a
// probabilistic sample or a guessed point. Stop rather than discard
// feasible branches when the budget is exhausted.
function mergeStates(states){
 const map=new Map(),keys=['mass','swallowed','dm','earned','dust'];
 for(const e of states){
  const key=JSON.stringify([e.singularities,e.recoveryTicks,e.levels,e.phase.active]);
  const prev=map.get(key);
  if(!prev){map.set(key,structuredClone(e));continue}
  for(const k of keys)prev[k]=[Math.min(prev[k][0],e[k][0]),Math.max(prev[k][1],e[k][1])];
  for(const k of ['remaining','radiation'])prev.phase[k]=[Math.min(prev.phase[k][0],e.phase[k][0]),Math.max(prev.phase[k][1],e.phase[k][1])];
 }
 return [...map.values()];
}
function recoverUntilTimer(anchor,cfg,end,{maxCycles=16,maxStates=128}={}){
 let open=[end],finished=[],history=[];
 for(let step=0;step<maxCycles&&open.length;step++){
  let next=[];
  for(const e of open){
   const r=recovery(anchor,cfg,e,{branch:true,maxBranches:40});
   if(!r.ok)return {ok:false,why:r.why,step,history,open,finished};
   for(const b of r.branches){
    if(b.tick===40)finished.push(b.next);
    else next.push(b.next);
   }
  }
  open=mergeStates(next);finished=mergeStates(finished);
  history.push({step:step+1,open:open.length,finished:finished.length});
  if(open.length+finished.length>maxStates)return {ok:false,why:'state budget',history,open,finished};
 }
 return {ok:open.length===0,why:open.length?'cycle budget':null,history,open,finished};
}
// Locate the next disk across ALL feasible recovery branches.
// Absolute ticks here are measured from the preceding disk purchase.
// Only report a guaranteed next disk when no competing event can
// occur first; never discard a branch with an inconclusive horizon.
function nextDisk(anchor,cfg,states,n){
 const ranges=[];
 for(const e of states){
  const p=End.pair(anchor,cfg,e,n);if(!p.ok)return {ok:false,why:p.why};
  const a=p.earliest.disk[0],b=p.latest.disk[1];
  if(a===null||b===null||a>b)return {ok:false,why:'unbounded disk time',range:[a,b]};
  if([p.earliest.element.range[0],p.earliest.genesis[0]].some(x=>x!==null&&x<=b))return {ok:false,why:'competing event'};
  ranges.push({range:[e.recoveryTicks+40*a,e.recoveryTicks+40*b],cycle:[a,b],recoveryTicks:e.recoveryTicks,singularities:e.singularities});
 }
 if(!ranges.length)return {ok:false,why:'no recovery states'};
 return {ok:true,range:[Math.min(...ranges.map(x=>x.range[0])),Math.max(...ranges.map(x=>x.range[1]))],ranges};
}
module.exports={solve,recovery,recoverUntilTimer,mergeStates,nextDisk};

},
"./phase-genesis-refine.cjs":function(module,exports,require,process){
'use strict';
// Refine a bounded number of conditional candidate cycles without
// recovering a point snapshot or running the original forward engine.
const C=require('./phase-clock-macro.cjs'),M=require('./phase-coordinate-sum.cjs'),End=require('./phase-coordinate-end.cjs'),E=require('./block-end-state.cjs'),A=require('./full-profile-block-envelope.cjs');
const log=Math.log10;
function refine(anchor,cfg,r,{maxCycles=8}={}){
 const W=OGWide,B=OGBlackHole,P=OGSupernovaProgression,s=anchor.blackhole,ev=M.events(anchor,cfg,r),[earliest,latest]=ev.genesisTicks,goal=anchor.genesis.requirementLog;
 if(r.base.coarse.mayAutoFeed)return {ok:false,why:'auto-feed local refinement not supported'};
 if(earliest===null||latest===null)return {ok:false,why:'one-sided'};
 const first=Math.floor((earliest-1)/40),last=Math.floor((latest-1)/40);
 if(last-first+1>maxCycles)return {ok:false,why:'too many candidate cycles'};
 if([ev.disk[0],ev.element.range[0]].some(x=>x!==null&&x<=last+1))return {ok:false,why:'competing event'};
 const clock=C.schedule(s);if(!clock)return {ok:false,why:'clock'};
 const zero={mass:[s.mass,s.mass],swallowed:[s.swallowed,s.swallowed],dm:[B.log(s.dm),B.log(s.dm)],earned:[B.log(s.earned),B.log(s.earned)],dust:[W.log(anchor.dust),W.log(anchor.dust)],singularities:s.singularities};
 const state=(e,j,active)=>({...structuredClone(s),mass:e.mass[j],peak:Math.max(s.peak,e.mass[j]),swallowed:e.swallowed[j],dm:B.storeLog(e.dm[j]),earned:B.storeLog(e.earned[j]),singularities:e.singularities,active,radiation:0});
 let aTick=null,bTick=null,dust=null,checked=0;
 for(let j=first;j<=last;j++){
  const before=j===0?zero:End.endpoint(anchor,cfg,r,j,{counterfactual:true}),after=End.endpoint(anchor,cfg,r,j+1,{counterfactual:true});
  if(!before||!after)return {ok:false,why:'endpoint'};
  if(!dust){
   const tightened=j>0&&j<=r.safe?End.refineDust(anchor,cfg,r,j,8):null;
   dust=tightened?.dust??before.dust;
  }
  const sides=[0,1].map(i=>{
   const bh=i?state(after,1,true):state(before,0,clock.activeAt(j)===40),seg=i?A.upperSegment:E.lowerSegment,{o,h}=E.lowerOptions(anchor,cfg,bh,0),start=W.log(anchor.energy);
   const a=seg(o,start,dust[i],1);
   if(!a||a.H<306)return null;
   const eps=i?1e-6:-1e-6,q=W.log(P.rewardAt(W.from(a.H),306,306,anchor.levels,anchor.starNodes,h.novaRewardMultiplier))+eps;
   const b=seg(E.lowerOptions(anchor,cfg,bh,W.from(q)).o,start,Math.max(a.D-2+eps,2*(anchor.levels.Si||0)),39);
   return b?{rows:[a.H,...b.rows.map(x=>x.H)],D:b.D-2+eps}:null;
  });
  if(sides.some(x=>!x))return {ok:false,why:'local cycle'};
  for(let k=0;k<40;k++){
   if(aTick===null&&sides[1].rows[k]>=goal)aTick=40*j+k+1;
   if(bTick===null&&sides[0].rows[k]>=goal)bTick=40*j+k+1;
  }
  dust=[Math.max(after.dust[0],sides[0].D),Math.min(after.dust[1],sides[1].D)];
  if(dust[0]>dust[1])return {ok:false,why:'dust intersection'};
  checked++;
 }
 if(aTick===null)return {ok:false,why:'upper disagrees'};
 const range=[Math.max(earliest,aTick),bTick===null?latest:Math.min(latest,bTick)];
 if(range[0]>range[1])return {ok:false,why:'empty event interval'};
 return {ok:true,range,original:ev.genesisTicks,checked,exact:range[0]===range[1]};
}
module.exports={refine};

}
},cache={},process={env:Object.freeze({OG_FAST_PREFIX:"1"})};
function require(id){if(cache[id])return cache[id].exports;if(!modules[id])throw Error("Missing accelerated module "+id);const m={exports:{}};cache[id]=m;modules[id](m,m.exports,require,process);return m.exports;}
const C=require("./stable-two-second-cycle.cjs"),M=require("./phase-coordinate-sum.cjs"),E=require("./phase-coordinate-end.cjs");
globalThis.OGAcceleratedCycle=Object.freeze({solve:C.solve,estimate(anchor,cfg,n){if(!Number.isSafeInteger(n)||n<1)return {ok:false,why:"horizon"};try{const r=M.solve(anchor,cfg,n);if(!r.ok)return r;const events=M.events(anchor,cfg,r),safe=Math.min(r.safe,events.safe);return {ok:true,conditional:true,safe,events,endpoint:safe?E.endpoint(anchor,cfg,r,safe):null};}catch(e){return {ok:false,why:String(e.message||e)}}}});
};
OGInstallAcceleratedCycle();

;
/* V–VII coordinator; all production uses the existing I–IV engine. */
globalThis.OGInstallGenesisRuntime=function(){
'use strict';
const W=OGWide,OP=OGOrbitProduction,B=OGBlackHole,G=OGGenesisBonuses,M=OGMultiverseSelection,R=OGOriginRepeat,q=G.massRetention(),range=n=>Array.from({length:n},(_,i)=>i);
// Profiles are ordinary serialized configuration; calculation never
// calls the reduced research engine or a formula presentation module.
if(!globalThis.OGLateProfile&&typeof require==='function')require('./late-profile.js');
if(!globalThis.OGAcceleratedCycle&&typeof require==='function')require('./accelerated-cycle.js');
const profile=L=>OGLateProfile.profile(L);
const natureMode=o=>o.natureEnabled===true||o.startPreset==='normal-nature';
const inheritedMode=o=>['normal-inherited','normal-nature'].includes(o.startPreset);
const natureStep=s=>s.nature===8?2:1;
const nextRung=s=>W.intAdd(s.rung,natureStep(s));
// Game og_data.json traits[].w / traitBal.pity; OGEngine.RollTrait and S2Rnd.
const NATURE_RAW_WEIGHTS=Object.freeze([35,9,9,9,9,9,6,5,4,5]);
const NATURE_WEIGHTS=Object.freeze(NATURE_RAW_WEIGHTS.map(w=>w/100));
const NATURE_RARE_CHANCE=.14;
const NATURE_PITY=10;
function natureRandom(s){
 // Isolated deterministic simulation seed. The game shares s2Seed with other systems.
 let x=(s.natureRng>>>0)||1;
 x^=x<<13;x^=x>>>17;x^=x<<5;
 s.natureRng=x>>>0;
 return (s.natureRng%1000000)/1000000;
}
function drawNature(s){
 if(!s.natureEnabled){s.nature=null;return}
 const pity=(s.natureOrdinaryStreak??0)+1>=NATURE_PITY;
 const rareChance=s.natureRareChance??NATURE_RARE_CHANCE;
 // Custom rareChance is a simulation-only override; retain conditional relative weights.
 const weights=NATURE_RAW_WEIGHTS.map((w,i)=>i<7?(pity?0:w*(1-rareChance)/.86):w*(pity?1:rareChance/.14));
 let u=natureRandom(s)*weights.reduce((a,b)=>a+b,0),pick=-1;
 for(let i=0;i<weights.length;i++){
  if(weights[i]<=0)continue;
  pick=i;u-=weights[i];if(u<=0)break;
 }
 s.nature=pick;
 s.natureOrdinaryStreak=pick>=7?0:(s.natureOrdinaryStreak??0)+1;
 s.natureHistory=[...(s.natureHistory??[]),{nature:s.nature,rung:s.rung,genesis:s.totalGenesis,freeze:s.totalFreezes}].slice(-10);
}
function requirementConfig(s,p){return {...p.requirement,distortionLevel:s.distortions[7],natureMultiplier:s.nature===7?.95:1}}
function target(s,p){return G.requirementLog(s.rung,requirementConfig(s,p))}
function initial(p,o={}){
 const minimum=G.freezeRequiredRung(p.freeze),inherited=inheritedMode(o),n=minimum,explicit=Number.isFinite(o.priorMassLog)&&o.priorMassLog>=0,before=explicit?o.priorMassLog:0;
 const lifetimeGenesisStart=o.lifetimeGenesisStart??(['normal-full','normal-inherited','normal-nature'].includes(o.startPreset)?p.shardUnlockGenesis??50:0);
 const state={lifetimeGenesisStart,natureEnabled:natureMode(o),natureRng:(o.natureSeed??1)>>>0,natureRareChance:Math.max(0,Math.min(1,o.natureRareChance??NATURE_RARE_CHANCE)),nature:null,natureOrdinaryStreak:0,natureHistory:[],rung:0,totalOrigin:0,origin:0,repeat:[0,0],distortions:M.empty(),totalGenesis:0,totalFreezes:0,freezeHistory:[],deepestFreeze:0,fastestFreeze:null,largestFreeze:0,lastFreezeHourly:0,simulationAge:0,shards:0,totalShards:0,shardCarry:0,shardsPaid:0,shardAccountingVersion:4,heat:0,totalHeat:0,cycleAge:0,roundAge:0,roundReadyAge:null,peakGenesis:0,freezeOpportunity:false,freezeOpportunitySeen:false,freezeOpportunityRung:null,lastGenesisTime:null,manualGenesisRemaining:0,seedMassLog:inherited?q*before:0,seedEstimated:inherited&&(!explicit||o.priorMassEstimated===true),priorRung:inherited?n:null,previousMass:inherited?before:null};
 drawNature(state);return state;
}
function effects(s,p,external){
 const d=M.effects(s.distortions);
 // Display decomposition only. The engine uses the same aggregate factors.
 const a=p.displaySources,rows=(source,keys)=>keys.map(([key,label])=>[label,W.from(source[key])]);
 const displayFactorGroups={...external?.displayFactorGroups};
 if(a){
  displayFactorGroups.lateEnergy=rows(a.energy,[['tree','originTree'],['relic','relic'],['set','relicSet'],['h','constant'],['objects','celestial']]);
  displayFactorGroups.lateOrbitSpeed=rows(a.speed,[['tree','originTree'],['relic','relic'],['set','relicSet'],['c','constant'],['catalog','catalog'],['objects','celestial']]);
  displayFactorGroups.lateAllOrbit=[...rows(a.all,[['tree','originTree'],['relic','relic'],['set','relicSet'],['probe','probe'],['G','constant'],['catalog','catalog'],['objects','celestial'],['law','law']]),['origin',G.productionFromOrigin(s.totalOrigin)],['originRepeat',G.originRepeatProduction(s.repeat[0])]];
  displayFactorGroups.lateTime=[['relic',1.05**p.L],['constantCombo',1.1],['law',1.25],['celestial',1.1]];
 }
 return {...external,displayFactorGroups,retainOrbitUpgradesOnHigherReset:true,lateBatch:p.batch!==false,unboundedLateBuy:p.batch!==false&&p.unboundedLateBuy!==false,energyFactors:[...(external?.energyFactors||[]),['lateEnergy',W.from(p.energyLog)]],timeFactors:[...(external?.timeFactors||[]),['genesisTime',G.timeFlowFromOrigin(s.totalOrigin)],['lateTime',p.flow],['distortionTime',d.timeMultiplier],['universeNature',s.nature===3?1.2:1]],speedFactors:[...(external?.speedFactors||[]),['lateOrbitSpeed',p.speed]],allOrbitMultiplier:OP.late({permanentLog:p.allLog,totalOrigin:s.totalOrigin,repeatLevel:s.repeat[0]}),orbitFactors:p.orbitFactors,orbitSpeeds:p.orbitSpeeds,priceExponent:d.priceGrowthMultiplier,productionExponent:(external?.productionExponent??1)*d.energyExponent,dustMultiplier:W.mul(external?.dustMultiplier??1,p.dustMultiplier),novaRewardMultiplier:W.mul(external?.novaRewardMultiplier??1,p.novaMultiplier),initialEnergy:p.initialEnergy,initialDust:p.initialDust,conjunctionMultiplier:p.syzygyMultiplier,conjunctionChargeMultiplier:p.syzygyCharge,conjunctionDurationBonus:p.syzygyDuration,autoTouchRate:p.autoTouch,clickMultiplier:p.clickMultiplier,overdriveBonus:p.overdrive,passiveFractionBonus:p.passive};
}
function bhSeed(s,p,old=null,preferences=null){
 const d=M.effects(s.distortions),mass=old?.mass??s.seedMassLog,choices=B.normalizeResearchChoices(preferences??old?.researchChoices),research2=[...(old?.research2??[0,1,2,3,8,9,10,11]).filter(i=>i<4||i>7),...Object.values(choices)].sort((a,b)=>a-b);
 const seed={...B.defaults(),...old,born:true,mass,peak:mass,dm:String(W.floor(W.mul(old?.dm??0,.25))),earned:String(W.floor(W.mul(old?.dm??0,.25))),singularityLayerTotal:'0',lifeGeneses:W.intAdd(s.lifeGenesesBase??50,s.totalGenesis??0),lifeSingularities:old?.lifeSingularities??1,cores:'0',energyPeak:0,singularities:0,swallowed:0,feeds:0,levels:old?.levels?.slice()??[p.initialDisk??0,10,10],research1:old?.research1?.slice()??range(12),research2,researchChoices:choices,trials:old?.trials?.slice()??range(5),trial:-1,active:false,remaining:0,phaseDuration:0,radiation:0,baseMassBonus:p.massBonus*d.massGrowthMultiplier*(s.nature===2?1.25:1),massBonus:p.massBonus*d.massGrowthMultiplier*(s.nature===2?1.25:1),extraPower:p.power-d.powerReduction,activeBonus:p.activeBonus,massEffectMultiplier:d.massEffectExponent,burstThreshold:p.freeze?.Nh?1:30,earlyRadiationAutomation:!!p.freeze?.Nh,originAutoSingularity:true,fixedPower:p.fixedPower??null,darkMultiplier:p.darkMultiplier*(s.nature===6?10:1),followNovaCycle:true,novaSinceSingularity:1,firstAutoNovaPending:false,massTickCarry:0,singularityGameAge:0,bestSingularityGameTime:null};
 seed.remaining=seed.phaseDuration=B.dynamics(seed).dormant;
 return seed;
}
function lowerSeed(s,p,old=null,preferences=null){
 const half=old?Object.fromEntries(Object.entries(old.levels||{}).map(([k,v])=>[k,W.floor(W.mul(v,.5))])):{};
 // Decay raw progress above e40; the e50 floor applies only to display.
 const inheritedRaw=old?40+(OGSupernovaProgression.capRawOf(old)-40)*.5:50;
 const inheritedCap=Math.max(50,inheritedRaw);
 return {...SupernovaModel.initial({capStart:50}),record:100,milestoneRecord:100,cap:inheritedCap,capRaw:inheritedRaw,capFloor:50,capReserve:0,starNodes:range(37),starPrevious:range(37),completedChallenges:range(8),levels:half,dust:p.initialDust,earned:p.initialDust,totalEarnedDust:old?.totalEarnedDust??0,totalPeak:old?.totalPeak??0,earnedCores:0,totalCollapses:old?.totalCollapses??0,lifeBestCollapseLog:old?.lifeBestCollapseLog??null,totalSingularities:old?.totalSingularities??0,novaCount:old?.novaCount??0,blackhole:bhSeed(s,p,old?.blackhole?{...old.blackhole,mass:W.mul(old.blackhole.mass,q,M.effects(s.distortions).initialMassLogMultiplier)}:null,preferences)};
}
// Genesis owns its own wide-number peak; lower resets do not clear it.
const peakGenesis=(f,s)=>W.max(W.max(s.peakGenesis??0,f?.peak??0),f?.prePurchaseEnergy??0);
const ready=(f,s,p)=>f?.challenge===null&&!(f?.blackhole?.trial>=0)&&W.cmp(W.logValue(W.max(1,peakGenesis(f,s))),target(s,p))>=0;
function reward(f,s,p){return G.originReward({base:p.originBase*(s.nature===1?2:1),rung:s.rung,blackHoleMultiplier:B.originMultiplier(f.blackhole),repeatMultiplier:R.bonus(1,s.repeat[1]),distortionMultiplier:M.rewardMultipliers(s.distortions).origin})}
// Game-like candidate: 50 base hourly or 15 additional rungs; not source-confirmed.
function freezeHourly(heat,seconds){return typeof heat==='number'?Math.floor(3600*heat/Math.max(60,seconds)):W.floor(W.div(W.mul(3600,heat),Math.max(60,seconds)))}
// OGEngine HeatEtaFn and HeatSweetNowFn: compare current and next integer reward rates.
function freezeDecision({rung,minimum,heat,seconds,perRung,nextHeat=G.freezeReward(W.intAdd(rung,1),minimum,perRung),roundAge=0,lastGenesisTime=0,worldSpeed=1,seen=false}){
 const t=Math.max(60,seconds),speed=worldSpeed>0?worldSpeed:1,age=roundAge/speed,last=lastGenesisTime>0?lastGenesisTime/speed:age;
 const eta=Math.max(60,1.2*Math.max(60,last)-age),hourly=freezeHourly(heat,seconds);
 const sweet=W.cmp(heat,1)>=0&&W.cmp(W.mul(nextHeat,t),W.mul(heat,t+eta))<=0;
 return {opportunity:!seen&&sweet,seen:seen||sweet,hourly,eta,sweet};
}
function heatReward(s,p){return G.freezeReward(s.rung,G.freezeRequiredRung(p.freeze),G.heatMultiplier(p.freeze))}
function freezeStateDecision(s,p,cycleAge=s.cycleAge,roundAge=s.roundAge){
 const speed=s.worldSpeed??1,minimum=G.freezeRequiredRung(p.freeze),perRung=G.heatMultiplier(p.freeze);
 if(W.cmp(s.rung,minimum)<0)return {opportunity:false,seen:false,sweet:false};
 return freezeDecision({rung:s.rung,minimum,heat:heatReward(s,p),seconds:(cycleAge??0)/speed,perRung,roundAge:roundAge??0,lastGenesisTime:s.lastGenesisTime??0,worldSpeed:speed,seen:!!s.freezeOpportunitySeen});
}
function updateFreezeLatch(s,p){
 const d=freezeStateDecision(s,p);
 if(d.opportunity)s.freezeOpportunityRung=s.rung;
 else if(d.seen&&s.freezeOpportunityRung==null)s.freezeOpportunityRung=s.freezeOpportunity?s.rung:W.sub(s.rung,1);
 s.freezeOpportunitySeen=d.seen;
 s.freezeOpportunity=d.seen&&W.cmp(s.freezeOpportunityRung,s.rung)===0;
}
// HeatSweetAt is persistent until Freeze. Without a latch, the actual
// comparison can only become less favorable during an unchanged round.
function freezeDue(s,p){
 const minimum=G.freezeRequiredRung(p.freeze);
 return W.cmp(s.rung,minimum)>=0&&(!!s.freezeOpportunitySeen||freezeStateDecision(s,p).sweet);
}
// ShardXFn / ShardTrickleDueFn: unlock by lifetime Genesis count, not rung.
// Before the first eligible settlement time does not enter fractional carry.
const lifetimeGeneses=s=>W.intAdd(s.lifetimeGenesisStart??0,s.totalGenesis??0);
const multiverseOpen=(s,p)=>W.cmp(lifetimeGeneses(s),p.shardUnlockGenesis??50)>=0;
const shardEligible=(s,p)=>W.cmp(W.intAdd(lifetimeGeneses(s),1),p.shardUnlockGenesis??50)>=0;
const shardRoundAge=(s,age=s.roundAge??0)=>s.roundReadyAge==null?age:Math.min(age,s.roundReadyAge);
const rareNature=s=>typeof s.nature==='number'&&s.nature>=7&&s.nature<10;
function shardSettlement(s,p,age=shardRoundAge(s)){
 const carry=s.shardCarry??0;
 if(!shardEligible(s,p))return {pending:carry,gain:0,carry};
 const x=M.settleShards(carry,age,s.distortions,undefined,rareNature(s));
 return {...x,gain:W.max(0,W.sub(x.gain,s.shardsPaid??0))};
}
function shardGain(s,p,age=shardRoundAge(s)){return shardSettlement(s,p,age).gain}
function payShardTrickle(s,p,age=shardRoundAge(s)){
 if(!multiverseOpen(s,p))return;
 const due=Math.floor(15*Math.floor(age/3600+1e-9)*(rareNature(s)?1.5:1)+1e-9),gain=W.max(0,W.sub(due,s.shardsPaid??0));
 if(W.cmp(gain,0)>0){s.shards=W.add(s.shards??0,gain);s.totalShards=W.add(s.totalShards??0,gain);s.shardsPaid=due;}
}
function freezeStatus(s,p){
 const minimum=G.freezeRequiredRung(p.freeze);
 return W.cmp(s.rung,minimum)<0?0:freezeDue(s,p)?2:1;
}
function view(f,s,p,cycleAge,roundAge){
 const need=target(s,p),gain=reward(f,s,p),heat=heatReward(s,p),minimum=G.freezeRequiredRung(p.freeze),freezeStage=freezeStatus(s,p),shard=shardSettlement(s,p,shardRoundAge(s,roundAge));
 return {...f,genesis:{...s,repeat:s.repeat.slice(),distortions:s.distortions.slice(),cycleAge,roundAge,simulationAge:(s.simulationAge??0)+cycleAge-s.cycleAge,requirementConfig:requirementConfig(s,p),requirementLog:need,peakGenesis:peakGenesis(f,s),progress:W.cmp(W.logValue(W.max(1,peakGenesis(f,s))),need)>=0?1:Math.max(0,Number(W.div(W.logValue(W.max(1,peakGenesis(f,s))),need))),ready:ready(f,s,p),reward:gain,production:G.productionFromOrigin(s.totalOrigin),timeFlow:G.timeFlowFromOrigin(s.totalOrigin),nextProduction:G.productionFromOrigin(W.add(s.totalOrigin,gain)),nextTimeFlow:G.timeFlowFromOrigin(W.add(s.totalOrigin,gain))},freeze:{config:p.freeze,heat:s.heat,requiredRung:G.freezeRequiredRung(p.freeze),heatPerRung:G.heatMultiplier(p.freeze),reward:heat,nextReward:G.freezeReward(nextRung(s),minimum,G.heatMultiplier(p.freeze)),ready:W.cmp(heat,0)>0,stage:freezeStage,opportunity:freezeStage===2&&(s.freezeOpportunity||!s.freezeOpportunitySeen),passed:freezeStage===2&&s.freezeOpportunitySeen&&!s.freezeOpportunity,due:freezeDue(s,p),previousHourly:s.lastFreezeHourly??0,currentHourly:freezeHourly(heat,cycleAge/(s.worldSpeed??1)),history:s.freezeHistory??[],deepest:s.deepestFreeze??0,fastest:s.fastestFreeze??null,largest:s.largestFreeze??0,resetRequirementLog:G.requirementLog(0,p.requirement)},multiverse:{shards:s.shards??0,distortions:s.distortions.slice(),reward:shard.gain,carry:s.shardCarry??0,pendingShards:shard.pending,eligible:shardEligible(s,p)},totalShards:s.totalShards??0,totalOrigin:s.totalOrigin,totalGenesis:s.totalGenesis,totalHeat:s.totalHeat,totalFreezes:s.totalFreezes};
}
function simulate(options,child){
 const p=options.lateProfile,prev=options.resume;
 if(!prev&&inheritedMode(options)&&!(Number.isFinite(options.priorMassLog)&&options.priorMassLog>=0))options={...options,priorMassLog:estimatePriorMass(options),priorMassEstimated:true};
 const s=prev?.genesis?{...prev.genesis,repeat:prev.genesis.repeat.slice(),distortions:M.normalize(prev.genesis.distortions)}:initial(p,options);
 s.worldSpeed=options.timeFlow??1;
 if(s.lifetimeGenesisStart==null)s.lifetimeGenesisStart=options.lifetimeGenesisStart??(['normal-full','normal-inherited','normal-nature'].includes(options.startPreset)?p.shardUnlockGenesis??50:0);
 if(s.shardAccountingVersion!==4){if(!shardEligible(s,p))s.shardCarry=0;else s.shardCarry=W.max(0,W.sub(s.shardCarry??0,W.floor(s.shardCarry??0)));s.shardsPaid=s.shardsPaid??0;s.shardAccountingVersion=4;}
 const auto=options.automation?.genesis??{},draft=M.normalize(options.nextDistortions),base=OGProgression.TICK_SECONDS/(options.timeFlow??1),ticks=Math.floor(Math.max(0,options.seconds??300)/base+1e-10);
 const points=[],events=[],pendingPurchases=[...(options.manualPurchases??[])],pendingResets=OGProgression.selectManualResets(options.manualResets),resetAttempts=[];let acceleratedCount=0,preferences=B.normalizeResearchChoices(options.researchChoices??prev?.blackhole?.researchChoices),used=0,frame=prev??null,seed=frame?null:lowerSeed(s,p,null,preferences),limit=false,halt='';
 const latchReady=(f,age)=>{if(s.roundReadyAge==null&&ready(f,s,p))s.roundReadyAge=age};
 const CLIMB_MAX=10,CLIMB_WINDOW=2;
 const armManualGenesis=()=>{s.manualGenesisRemaining=(s.roundReadyAge??s.roundAge)<=CLIMB_WINDOW+1e-9?CLIMB_MAX:0};
 const put=(f,event)=>{s.peakGenesis=peakGenesis(f,s);latchReady(f,s.roundAge);payShardTrickle(s,p);updateFreezeLatch(s,p);const next={...view(f,s,p,s.cycleAge,s.roundAge),time:used*base,...(event?{event}:{})};if(options.compact)points.splice(0,points.length,next);else points.push(next)};
 const record=(kind,extra)=>events.push({time:used*base,kind,...extra});
 const buy=(index)=>{const b=index==null?R.buyCheapest(s.origin,s.repeat):R.buyOne(s.origin,s.repeat,index);s.origin=b.balance;s.repeat=b.levels;return b.purchases.length};
 function freeze(){
  const gain=heatReward(s,p);if(W.cmp(gain,0)<=0)return false;
  const before=s.rung,previousNature=s.nature,previousMass=frame?.blackhole?.mass??seed?.blackhole?.mass??0;
  const duration=s.cycleAge/(s.worldSpeed??1),hourly=freezeHourly(gain,duration),recordDuration=Math.round(Math.max(duration,s.cycleAge)),recordHourly=freezeHourly(gain,recordDuration),entry={number:W.intAdd(s.totalFreezes,1),rung:before,gain,duration:recordDuration,hourly:recordHourly,at:s.simulationAge??0};
  // Immutable bounded record list shared by snapshots; totals cover every completed cycle.
  s.freezeHistory=[...(s.freezeHistory??[]),entry].slice(-8);
  s.deepestFreeze=W.max(s.deepestFreeze??0,before);
  s.fastestFreeze=s.fastestFreeze==null?recordDuration:Math.min(s.fastestFreeze,recordDuration);
  s.largestFreeze=W.max(s.largestFreeze??0,gain);
  s.lastFreezeHourly=recordHourly;
  // Freeze settles elapsed time up to the first readiness, at the current distortion multiplier.
  const shard=shardSettlement(s,p,shardRoundAge(s)),shards=shard.gain;s.shardCarry=shard.carry;s.shardsPaid=0;
  s.shards=W.add(s.shards??0,shards);s.totalShards=W.add(s.totalShards??0,shards);
  s.heat=W.add(s.heat,gain);s.totalHeat=W.add(s.totalHeat,gain);s.totalFreezes=W.intAdd(s.totalFreezes,1);s.rung=0;drawNature(s);s.totalOrigin=G.retainOrigin(s.totalOrigin,true);s.origin=0;s.repeat=[0,0];s.distortions=M.empty();s.cycleAge=0;s.roundAge=0;s.roundReadyAge=null;s.peakGenesis=0;s.freezeOpportunity=false;s.freezeOpportunitySeen=false;s.freezeOpportunityRung=null;s.manualGenesisRemaining=0;
  // Both resets inherit half the elements and q of the mass logarithm.
  // A Genesis and its immediate automatic Freeze share one lower reset.
  if(frame)seed=lowerSeed(s,p,frame,preferences);
  else seed.blackhole=bhSeed(s,p,seed.blackhole,preferences);
  frame=null;
  record('freeze',{gain,shards,shardCarry:s.shardCarry,nature:previousNature,nextNature:s.nature,rung:before,mass:previousMass,initialMass:seed.blackhole.mass,duration,hourly});return true;
 }
 function genesis(){
  if(!frame||!ready(frame,s,p))return false;
  const previousRung=s.rung,previousNature=s.nature,requirementLog=target(s,p),gain=reward(frame,s,p),mass=frame.blackhole.mass,roundAge=s.roundAge,roundReadyAge=shardRoundAge(s),shard=shardSettlement(s,p),shards=shard.gain,applied=s.distortions.slice();
  s.shardCarry=shard.carry;s.shardsPaid=0;
  s.shards=W.add(s.shards??0,shards);s.totalShards=W.add(s.totalShards??0,shards);
  s.totalOrigin=G.creditOrigin(s.totalOrigin,gain);s.origin=W.add(s.origin,gain);s.rung=nextRung(s);s.totalGenesis=W.intAdd(s.totalGenesis,1);s.manualGenesisRemaining=Math.max(0,(s.manualGenesisRemaining??0)-1);s.lastGenesisTime=roundAge;s.roundAge=0;s.roundReadyAge=null;s.peakGenesis=0;
  if(auto.repeat)buy();
  // At fixed heat gain/rung, the source comparison cannot newly become
  // favorable as the cycle duration increases and ETA decreases. Check at
  // each Genesis and restored snapshot; preserve the original sweet rung.
  updateFreezeLatch(s,p);
  const freezing=auto.freeze&&freezeDue(s,p);
  // Every Genesis draws a trait, including when immediately followed by Freeze.
   // The two transactions still share the existing lower-reset/retention rule.
  s.distortions=freezing||!multiverseOpen(s,p)?M.empty():draft.slice();
   drawNature(s);
  seed=lowerSeed(s,p,frame,preferences);frame=null;
  record('genesis',{gain,shards,shardCarry:s.shardCarry,appliedDistortions:applied,previousRung,nature:previousNature,nextNature:s.nature,requirementLog,rung:s.rung,mass,initialMass:seed.blackhole.mass,nextDistortions:s.distortions.slice(),roundAge,roundReadyAge});
  if(freezing)freeze();
  return true;
 }
 function run(count,manual=null){
  const requests=count>0?pendingPurchases.slice():[],resets=count>0?pendingResets.slice():[];
  let consumed=false;
  const onPurchaseBoundary=(items,t)=>{
   if(consumed)return [];
   consumed=true;pendingPurchases.splice(0,requests.length);
   const result=[];
   for(const q of items)if(q.kind==='originRepeat'&&buy(q.index))result.push({kind:'originRepeat',index:q.index??null,requestId:q.requestId});
   return result;
  };
  const r=child({...options,lateProfile:null,seconds:count*base,resume:frame,initialState:seed,blackholeEnabled:true,blackholeInitial:seed?.blackhole??options.blackholeInitial,fromStart:false,researchChoices:preferences,higherEffects:effects(s,p,options.higherEffects),stopEnergyLog:s.roundReadyAge==null?target(s,p):null,onCycleAnchor:options.onCycleAnchor?(f,t)=>options.onCycleAnchor({...f,genesis:{...s,requirementLog:target(s,p)}},used*base+t):null,manual,manualPurchases:requests,manualResets:resets.filter(q=>!["genesis","freeze"].includes(q.kind)),onPurchaseBoundary:requests.length?onPurchaseBoundary:null});
  const offset=used*base,age=s.cycleAge,round=s.roundAge;
  acceleratedCount+=r.acceleratedCount??0;s.peakGenesis=W.max(s.peakGenesis,r.acceleratedPeak??0);
  for(const [i,f] of r.points.entries()){s.peakGenesis=peakGenesis(f,s);latchReady(f,round+f.time*(options.timeFlow??1));payShardTrickle(s,p,shardRoundAge(s,round+f.time*(options.timeFlow??1)));if(options.compact&&i!==r.points.length-1)continue;if(points.length&&f.time===0&&count>0)continue;const next={...view(f,s,p,age+f.time*(options.timeFlow??1),round+f.time*(options.timeFlow??1)),time:offset+f.time};if(options.compact)points.splice(0,points.length,next);else points.push(next)}
  for(const e of r.events)events.push({...e,time:offset+e.time});
  for(const a of r.resetAttempts??[])resetAttempts.push({...a,time:offset+a.time});
  const n=Math.round(r.elapsed/base);used+=n;s.cycleAge+=n*OGProgression.TICK_SECONDS;s.simulationAge=(s.simulationAge??0)+n*OGProgression.TICK_SECONDS;s.roundAge+=n*OGProgression.TICK_SECONDS;frame=r.points.at(-1);preferences=B.normalizeResearchChoices(frame?.blackhole?.researchChoices??preferences);seed=null;limit=r.limit;halt=r.halt;return n;
 }
 const manual=options.manual,high=manual&&['genesis','freeze','originRepeat','removeDistortion'].includes(manual.kind);
 if(!frame||manual&&!high)run(0,high?null:manual);else put(frame);
 if(manual?.kind==='genesis'&&frame&&ready(frame,s,p)){armManualGenesis();if(genesis()){run(0);points.at(-1).event=events.at(-1)?.kind}}
 if(manual?.kind==='freeze'&&freeze()){run(0);points.at(-1).event='freeze'}
 if(manual?.kind==='removeDistortion'&&frame&&s.distortions.some(Boolean)){
  const old=M.effects(s.distortions),before=s.distortions.slice();
  if(Number.isInteger(manual.index)&&manual.index>=0&&manual.index<8)s.distortions[manual.index]=0;
  else s.distortions=M.empty();
  if(before.some((v,i)=>v!==s.distortions[i])){
   const next=M.effects(s.distortions),bh={...frame.blackhole};
   bh.extraPower+=(old.powerReduction-next.powerReduction);
   bh.baseMassBonus=(bh.baseMassBonus??p.massBonus*old.massGrowthMultiplier)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massBonus=(bh.massBonus??bh.baseMassBonus)/old.massGrowthMultiplier*next.massGrowthMultiplier;
   bh.massEffectMultiplier=next.massEffectExponent;
   frame={...frame,blackhole:bh};
   record('removeDistortion',{before,after:s.distortions.slice()});run(0);points.at(-1).event='removeDistortion';
  }
 }
 if(manual?.kind==='originRepeat'&&buy(manual.index)){record('originRepeat',{index:manual.index??null});run(0);points.at(-1).event='originRepeat'}
 // Enabling Auto Freeze on a resumed overdue frame must settle even
 // with zero requested ticks, and before a competing automatic Genesis.
 if(auto.freeze&&freezeDue(s,p)&&freeze()){run(0);points.at(-1).event='freeze'}
 // Repeat automation settles on Genesis only, not on forecast slice or a manual purchase.
 const reachedLimit=()=>Number.isInteger(options.stopRung)&&W.cmp(s.rung,options.stopRung)>=0;
 const manualActive=()=>s.manualGenesisRemaining>0&&(s.roundReadyAge??s.roundAge)<=CLIMB_WINDOW+1e-9;
 while(used<ticks&&!limit&&!reachedLimit()){
  if(auto.freeze&&freezeDue(s,p)&&freeze()){run(0);points.at(-1).event='freeze';halt='';continue}
  if((auto.genesis||manualActive())&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>CLIMB_WINDOW+1e-9){s.manualGenesisRemaining=0;put(frame);}
  const count=pendingPurchases.length||pendingResets.length?1:manualActive()&&!auto.genesis?Math.min(ticks-used,Math.max(1,Math.round((CLIMB_WINDOW-s.roundAge)/OGProgression.TICK_SECONDS))):ticks-used;
  const n=run(count);
  if(n>0&&pendingResets.length){
   const requests=pendingResets.splice(0);
   for(const q of requests.filter(q=>['genesis','freeze'].includes(q.kind))){
    const before=events.length;
    if(q.kind==='genesis'&&frame&&ready(frame,s,p)){armManualGenesis();genesis();}
    else if(q.kind==='freeze')freeze();
    const success=events.length>before;
    resetAttempts.push({kind:q.kind,requestId:q.requestId,time:used*base,success});
    if(success){for(let j=before;j<events.length;j++)events[j].requestId=q.requestId;run(0);points.at(-1).event=events.at(-1)?.kind;halt='';}
   }
  }
  if((auto.genesis||manualActive())&&ready(frame,s,p)&&genesis()){run(0);points.at(-1).event=events.at(-1)?.kind;halt='';continue}
  if(s.manualGenesisRemaining>0&&s.roundAge>CLIMB_WINDOW+1e-9){s.manualGenesisRemaining=0;put(frame)}
  if(n<=0&&!(halt==='external'&&s.roundReadyAge!=null)||halt&&halt!=='external')break;
 }
 return {points,events,elapsed:used*base,limit,acceleratedCount,halt:halt==='external'?'':halt,resetAttempts};
}
// Inherited power is an initial condition, not a fixed-power override.
// Derive the physical baseline from the actual full-unlock seed. Never
// introduce a fictitious negative/positive extraPower to match the input.
function inheritedPower(profile,power){
 if(!Number.isFinite(power)||power<1)throw new RangeError('Invalid starting power');
 // Invert the observed late-game power at full spin, but inherit only
 // the disk. The production calculation starts with natural zero spin.
 const plain={...profile,initialDisk:0,initialSwallowed:0,fixedPower:null};
 const seed=bhSeed(initial(plain),plain),base=B.derive(seed).p,naturalPowerCeiling=Math.round((base+4)*1e8)/1e8;
 const initialDisk=Math.max(0,Math.round(power-naturalPowerCeiling));
 const startingPower=B.derive({...seed,levels:[initialDisk,...seed.levels.slice(1)]}).p;
 return {...plain,initialDisk,startingPower,naturalPowerCeiling};
}
const massEstimates=new Map();
function estimatePriorMass(options){
 const p=options.lateProfile,goal=G.freezeRequiredRung(p.freeze),ach=OP.fromOptions(options);
 const calibrationProfile={...p,batch:true,unboundedLateBuy:true};
 const key=JSON.stringify([calibrationProfile,ach,B.normalizeResearchChoices(options.researchChoices)]);
 if(massEstimates.has(key))return massEstimates.get(key);
 const cfg={...options,lateProfile:calibrationProfile,achievementEffects:ach,startPreset:'normal-full',natureEnabled:false,universeMode:'normal',timeFlow:1,resume:null,manual:null,manualPurchases:[],stopCondition:null,stopEnergyLog:null,onCycleAnchor:null,onPurchaseBoundary:null,nextDistortions:M.empty(),acceleratedCycles:false,compact:true,gameNova:true,autoElements:true,autoStars:true,autoChallenges:false,autoCollapse:false,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,burst:true,feed:true,trials:false},initial:{fastBurst:false},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true}};
 let frame=null;
 for(let i=0;i<12;i++){
  const r=SupernovaModel.simulate({...cfg,resume:frame,seconds:60,stopRung:goal});frame=r.points.at(-1);
  const e=r.events.find(x=>x.kind==='genesis'&&W.cmp(x.rung,goal)>=0);
  if(e){massEstimates.set(key,e.mass);if(massEstimates.size>24)massEstimates.delete(massEstimates.keys().next().value);return e.mass}
  if(r.limit||r.elapsed<=0)break;
 }
 throw new Error('Unable to estimate inherited mass at minimum Freeze rung; supply priorMassLog');
}
function calculationConfig(options){
 return {...options,achievementEffects:OP.fromOptions(options),acceleratedCycles:false,lateProfile:inheritedPower(options.lateProfile,options.power),universeMode:'normal',startPreset:options.startPreset==='normal-nature'?'normal-nature':options.startPreset==='normal-inherited'?'normal-inherited':'normal-full',timeFlow:1,seconds:0,resume:null,manual:null,nextDistortions:M.empty(),gameNova:true,autoElements:true,autoCollapse:false,autoStars:true,autoChallenges:false,automation:{genesis:{genesis:true,repeat:true,freeze:false},blackhole:{singularity:true,upgrades:true,research:true,burst:true,feed:true,trials:false},initial:{fastBurst:false},groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:true,linked:true}};
}
function cycleDiagnostic(enabled,cfg,elapsed){
 let cyclePreview=enabled&&!OGProgression.LEGACY_CYCLE_ENABLED?{ok:false,why:'global-50ms-revalidation',horizon:150,attempts:0}:null,attempts=0;
 const onCycleAnchor=enabled&&OGProgression.LEGACY_CYCLE_ENABLED?(anchor,t)=>{
  if(cyclePreview?.ok||attempts>=3)return;
  attempts++;
  const start=performance.now(),n=150;
  // Diagnostic only: estimates contain intervals, not resumable frames.
  const r=globalThis.OGAcceleratedCycle.estimate(structuredClone(anchor),cfg,n);
  cyclePreview={...r,horizon:n,rung:anchor.genesis.rung,at:elapsed+t,ms:performance.now()-start,attempts};
 }:null;
 return {observe:onCycleAnchor,result:()=>enabled?{cyclePreview}:{}};
}
// Independent resumable calculation, returns only the last snapshot and completed
// rung rows, not the full time series. The caller owns cancellation and scheduling.
function highRungSlice(options){
 const goal=Number(options.maxRung);
 if(!Number.isInteger(goal)||goal<1||goal>1000)throw new RangeError('Invalid target rung');
 const cfg=calculationConfig(options),p=cfg.lateProfile;
 const resume=options.resume??null,elapsed=options.elapsed??0,seconds=Math.min(300,Math.max(.05,options.sliceSeconds??5));
 const preview=cycleDiagnostic(options.cyclePreview===true,cfg,elapsed);
 const result=SupernovaModel.simulate({...cfg,resume,seconds,stopRung:goal,fastTiming:options.fastTiming!==false,compact:options.compact!==false,onCycleAnchor:preview.observe});
 const frame=result.points.at(-1);
 if(!frame)throw Error('No simulation snapshot');
 const rows=result.events.filter(e=>e.kind==='genesis').map(e=>({rung:e.rung,requirementLog:e.requirementLog??G.requirementLog(e.rung-1,p.requirement),duration:e.roundAge,elapsed:elapsed+e.time,massLog:e.mass}));
 const derived=B.derive(frame.blackhole);
 return {frame,rows,elapsed:elapsed+result.elapsed,rung:frame.genesis.rung,roundAge:frame.genesis.roundAge,complete:frame.genesis.rung>=goal,limit:result.limit||(!result.elapsed&&frame.genesis.rung<goal),reason:result.halt,acceleratedCount:result.acceleratedCount??0,...preview.result(),power:derived.p,disk:frame.blackhole.levels[0],initialDisk:p.initialDisk};
}
// Same two-cycle experiment as optimizeFreeze, but with bounded resumable
// chunks. Every candidate is emitted once, and warmup is never counted.
function freezeOptimalSlice(options){
 const cfg=calculationConfig(options),p=cfg.lateProfile,minimum=G.freezeRequiredRung(p.freeze),goal=Number(options.maxRung);
 if(!Number.isInteger(goal)||goal<minimum||goal>100)throw new RangeError('Invalid optimal target');
 const seconds=Math.min(300,Math.max(.05,options.sliceSeconds??2));
 let frame=options.resume??null,phase=options.phase??'warmup',elapsed=options.elapsed??0,simulated=options.simulated??0,rows=[];
 const previousPhase=phase,preview=cycleDiagnostic(options.cyclePreview===true,cfg,simulated);
 const result=SupernovaModel.simulate({...cfg,startPreset:phase==='warmup'?'normal-full':cfg.startPreset,natureEnabled:natureMode(cfg),resume:frame,seconds,stopRung:phase==='warmup'?minimum:goal,fastTiming:options.fastTiming!==false,compact:options.compact!==false,onCycleAnchor:preview.observe});
 frame=result.points.at(-1);simulated+=result.elapsed;
 if(phase==='warmup'&&frame.genesis.rung>=minimum){
  frame=SupernovaModel.simulate({...cfg,resume:frame,manual:{kind:'freeze'},seconds:0,compact:true}).points.at(-1);
  phase='measure';elapsed=0;
 }else if(phase==='measure'){
  for(const e of result.events)if(e.kind==='genesis'&&e.rung>=minimum){
   const time=elapsed+e.time,heat=G.freezeReward(e.rung,minimum,G.heatMultiplier(p.freeze));
   rows.push({rung:e.rung,time,heat,hourly:freezeHourly(heat,time)});
  }
  elapsed+=result.elapsed;
 }
 const complete=phase==='measure'&&frame.genesis.rung>=goal;
 return {frame,phase,elapsed,simulated,rows,rung:frame.genesis.rung,minimum,complete,acceleratedCount:result.acceleratedCount??0,limit:!complete&&(result.limit||result.elapsed<=0&&phase===previousPhase),reason:result.halt,...preview.result()};
}
// Evaluate every reached rung, not only the first local maximum.
function optimizeFreeze(options){
 const cfg=calculationConfig(options),p=cfg.lateProfile,minimum=G.freezeRequiredRung(p.freeze),max=Math.max(minimum,Math.min(100,Math.floor(options.maxRung)||70)),per=G.heatMultiplier(p.freeze);

 let f=null,simulated=0,rows=[],reason=null;
 // Maximum bounded work: report partial range if a long-tail candidate stalls.
 const maxSeconds=21600;
 function cycle(goal,collect){
  let elapsed=0;
  while((f?.genesis?.rung??0)<goal&&simulated<maxSeconds){
   const r=SupernovaModel.simulate({...cfg,startPreset:'normal-full',natureEnabled:natureMode(cfg),resume:f,seconds:Math.min(120,maxSeconds-simulated),stopRung:goal});
   if(collect)for(const e of r.events)if(e.kind==='genesis'&&e.rung>=minimum){
    const time=elapsed+e.time,heat=G.freezeReward(e.rung,minimum,per);
    rows.push({rung:e.rung,time,heat,hourly:freezeHourly(heat,time)});
   }
   f=r.points.at(-1);elapsed+=r.elapsed;simulated+=r.elapsed;
   if(r.limit||r.elapsed<=0){reason=r.halt||'numeric';break}
  }
  return (f?.genesis?.rung??0)>=goal;
 }
 if(!cycle(minimum,false))return {rows,best:null,max,minimum,complete:false,reason:reason||'budget',simulated};
 const freeze=SupernovaModel.simulate({...cfg,resume:f,manual:{kind:'freeze'},seconds:0});
 f=freeze.points.at(-1);const inheritedMass=f.blackhole.mass,inheritedOrigin=f.genesis.totalOrigin;
 const complete=cycle(max,true),best=rows.reduce((a,b)=>!a||b.hourly>a.hourly?b:a,null);
 return {rows,best,max,minimum,complete,reason:complete?null:reason||'budget',simulated,inheritedMass,inheritedOrigin,power:options.power};
}
OGProgression.registerForecast('freeze-optimal',optimizeFreeze);
OGProgression.registerForecast('freeze-optimal-slice',freezeOptimalSlice);
OGProgression.registerForecast('high-rung',highRungSlice);
globalThis.OGGenesisRuntime=Object.freeze({profile,initial,estimatePriorMass,natureStep,drawNature,NATURE_RARE_CHANCE,NATURE_WEIGHTS,effects,lowerSeed,target,simulate,ready,reward,heatReward,shardGain,shardEligible,shardSettlement,freezeStatus,freezeDecision,freezeDue,freezeHourly,optimizeFreeze,freezeOptimalSlice,inheritedPower,calculationConfig,highRungSlice,q});
};
globalThis.OGInstallGenesisRuntime();

;
/* V relic effects use the same expression source as the level slider. */
(function(){
'use strict';
const tx=k=>'\\text{'+t(k)+'}';
let selected=0;
const targets={energy:['total-rate'],click:['click-gain'],overdrive:['overdrive-limit'],autoClick:['core-pulse','overdrive-auto-charge'],allOrbit:['all-output'],orbitSpeed:['orbit-speed'],innerSpeed:['orbit-speed'],outerSpeed:['outer-orbit-speed'],syzygyCharge:['conj-charge'],syzygyDuration:['conj-duration'],orbit:['orbit-rate','orbit-per-turn'],syzygy:['conj-energy','conj-speed'],dust:['reward'],passiveDust:['passive-dust','passive-fraction'],nova:['nova-reward','nova-reward-factor'],flow:['time-flow'],dark:['bh-dm-gain'],power:['bh-power'],active:['bh-active'],mass:['bh-mass-growth'],origin:['bh-origin-gain']};
function detail(i){
 const item=OGRelicEffects.data()[i],title=t('LATE_RELIC_'+i);
 return {title,description:t('LATE_RELIC_EFFECT_'+item[0]),lines:OGFormulaEffects.get('V','relic:'+i).map(e=>e.lhs+'='+e.rhs),refs:['relic-'+i],named:true,related:OGOrbitalFormulas.related(targets[item[0]]||[])};
}
const treeGroups=[['INHERIT',12],['ACCEL',12],['EXPLORE',10],['REPEAT',2],['END',2]];
const treeKey=(g,i)=>g==='REPEAT'?'LATE_REPEAT_'+(i?'B':'A'):'LATE_'+g+'_'+i;
const treeEffect=(g,i)=>g==='REPEAT'?'LATE_E_REPEAT_'+(i?'B':'A'):'LATE_E_'+g+'_'+i;
// Known node formulas; qualitative inheritance/automation rules remain descriptions.
const treeMath={
 INHERIT:{3:[['mass','q_{\\rm tree}=0.75']],4:[['mass','M\\geq 10^{90}'],['origin','O_{\\rm reward}\\geq0.9O_{\\rm peak}']],6:[['initialEnergy','10^{15}']],8:[['','10^{100}']],9:[['','L/2']]},
 ACCEL:{0:[['energy','10^{10}']],1:[['orbitSpeed','2']],2:[['mass','2']],3:[['allOrbit','10^3']],4:[['nova','10^3']],5:[['dark','3']],6:[['allOrbit','10^5']],7:[['mass','\\Delta q=0.05']],8:[['syzygy','10'],['syzygyDuration','+10\\,\\mathrm{s}']],9:[['allOrbit','10^8']],10:[['power','+3']],11:[['allOrbit','10^{12}']]},
 EXPLORE:{0:[['observation','1.25']],3:[['luck','+1']],4:[['observation','1.5']],5:[['','B_{\\rm set}=b_{\\rm set}^{1.5}']],7:[['rareObservation','1.5']],9:[['origin','2']]},
 REPEAT:{0:[['allOrbit',OGOriginRepeat.items[0].bonus+'^{L}']],1:[['origin',OGOriginRepeat.items[1].bonus+'^{L}']]},
 END:{0:[['','2']],1:[['origin','3']]}
};
function repeatEffects(i){
 const a=OGOriginRepeat.items[i],name=tx(treeKey('REPEAT',i)),level=name+'_{'+tx('CF_CURRENT_LEVEL')+'}';
 return [
  {scope:i===0?'all-orbits':'origin',lhs:name+'_{'+tx(i===0?'GAME_ALL_ORBIT':'LATE_ORIGIN')+'}',rhs:a.bonus+'^{'+level+'}'},
  {scope:'price',lhs:name+'_{'+tx('LATE_REPEAT_COST')+'}',rhs:'\\left\\lfloor '+a.base+'\\times '+a.growth+'^{'+level+'}\\right\\rfloor'}
 ];
}
function treeDetail(g,i){
 const k=treeKey(g,i),e=treeEffect(g,i),spec=g==='EXPLORE'&&i===5?[['',tx('LATE_EXPLORE_5')+'=1.5']]:treeMath[g]?.[i]||[];
 const localize=f=>f.replace('q_{\\rm tree}',tx('LATE_FORMULA_MASS_INHERIT')).replace('\\Delta q',tx('LATE_FORMULA_MASS_INHERIT_EXTRA')).replace('M\\geq',tx('LATE_FORMULA_PREV_MASS')+'\\geq').replace('O_{\\rm reward}',tx('LATE_FORMULA_ORIGIN_REWARD')).replace('O_{\\rm peak}',tx('LATE_FORMULA_PEAK_ORIGIN')).replace('B_{\\rm set}',tx('LATE_RELIC_SET_BOOSTED')).replace('b_{\\rm set}',tx('LATE_FORMULA_SET_BASE')).replace(/\bL\b/g,tx(g==='INHERIT'?'LATE_FORMULA_ELEMENT_LEVEL':'LATE_FORMULA_EFFECT_LEVEL'));
 const lines=spec.map(([effect,f])=>{f=localize(f);return f.includes('=')||f.includes('\\geq')?f:(effect?tx('LATE_RELIC_EFFECT_'+effect)+(g==='INHERIT'?'=':/^[+-]/.test(f)?'':'\\times '):'')+f});
 const canonical=OGFormulaEffects.get('V','origin-tree:'+g+':'+i);
 if(canonical.length)lines.splice(0,lines.length,...canonical.map(e=>e.lhs+'='+e.rhs));
 if(!lines.length)lines.push('\\text{'+t(e).replaceAll('%','\\%')+'}');
 return {title:t(k),description:t(e),lines,refs:lines.map((_,j)=>j===0?'origin-tree-'+g.toLowerCase()+'-'+i:null),named:true,related:[...OGOrbitalFormulas.related([...new Set(spec.flatMap(([effect])=>targets[effect]||[]))])]};
}
const fmt=n=>n>=1e3?n.toExponential(6).replace(/\.?0+e/,'e').replace('e+','e'):Number(n.toPrecision(8)).toString();
// Shared pure set-effect RHS, used by both main definitions and pocket.
function setRhs(base){
 const e=Math.log10(base),v=base>=1000&&Number.isInteger(e)?'10^{'+e+'}':String(base);
 return '('+v+')^{'+tx('LATE_EXPLORE_5')+'}';
}
function setDetail(i){
 const rs=OGRelicEffects.sets()[i],effects=OGFormulaEffects.get('V','relic-set:'+i),lines=[],refs=[],related=[];
 rs.forEach(([effect,observed,base],j)=>{
  const pieces=(j+1)*2,record=effects[j];
  lines.push(record.lhs+'='+record.rhs+'\\quad('+pieces+'\\, '+tx('MAIN_SET_PIECES')+')');
  refs.push('relic-set-'+i+'-'+pieces);
  related.push(...OGOrbitalFormulas.related(targets[effect]||[]));
 });
 return {title:t('LATE_RELIC_SET_'+i),description:t('LATE_RELIC_RESONANCE_RULE'),lines,refs,named:true,related};
}
// The main tree, pocket and source previews consume the same RHS definitions.
function bonusRhs(scope,origin=tx('LATE_TOTAL_ORIGIN')){
 return scope==='time-flow'?'\\sqrt{1+\\min(1000,'+origin+')}':'(1+'+origin+')^2';
}
function bonusLine(scope,origin=tx('LATE_TOTAL_ORIGIN')){
 return tx('LATE_GENESIS')+'_{'+tx(scope==='time-flow'?'LATE_FLOW':'GAME_ALL_ORBIT')+'}='+bonusRhs(scope,origin);
}
function bonusLines(){return ['all-orbits','time-flow'].map(scope=>bonusLine(scope))}
function cumulativeOriginLine(reward=OGFormulaNotation.resourceAmount('origin','LATE_GENESIS')){
 const origin=tx('LATE_TOTAL_ORIGIN');
 return origin+'_{'+tx('MAIN_GENESIS_CURRENT')+'}='+origin+'_{'+tx('MAIN_GENESIS_PREVIOUS')+'}+'+reward;
}
function genesisBonus(){
 return {title:t('LATE_FORMULA_GENESIS_BONUS'),lines:[...bonusLines(),cumulativeOriginLine()],
  refs:['genesis-bonus',null,null],named:true,related:[{ref:'genesis-requirement',label:t('LATE_REQUIREMENT')}]};
}
function genesisMechanics(){
 const rung=tx('LATE_RUNG'),factor=tx('LATE_FORMULA_REQUIREMENT_FACTOR'),req=tx('LATE_REQUIREMENT'),level=tx('LATE_RELIC_LEVEL'),c=tx('LATE_FORMULA_CONSTANT_COUNT'),p=tx('LATE_FORMULA_PAIR_CUT_COUNT'),polish=tx('LATE_FORMULA_POLISH_COUNT'),law=tx('LATE_FORMULA_TIME_ARROW_FACTOR'),dist=tx('LATE_FORMULA_VACUUM_LEVEL'),nature=tx('LATE_FORMULA_NATURE_FACTOR');
 return {title:t('LATE_FORMULA_GENESIS_MECHANICS'),description:t('LATE_FORMULA_REQUIREMENT_DESC'),lines:[
 req+'=\\begin{cases}10^{1000\\times '+factor+'}&'+rung+'\\leq20\\\\10^{1000\\times '+factor+'\\times1.11^{'+rung+'-20}}&'+rung+'>20\\end{cases}',
 factor+'=0.98^{'+c+'+'+level+'}\\times0.97^{'+p+'}',
 '\\qquad\\times0.997^{'+polish+'}\\times'+law+'\\times(1+0.05\\times'+dist+')\\times'+nature,
 law+'=\\begin{cases}0.8&\\text{'+t('LATE_FORMULA_LAW_ACTIVE')+'}\\\\1&\\text{'+t('LATE_FORMULA_LAW_INACTIVE')+'}\\end{cases}'
 ],refs:['genesis-requirement',null,null,null,null,null],named:true,related:[{ref:'genesis-bonus',label:t('LATE_FORMULA_GENESIS_BONUS')},{ref:'freeze-requirement',label:t('LATE_FREEZE')}]}
}
function freezeMechanics(){
 const rung=tx('LATE_RUNG'),min=tx('LATE_REQUIRED_RUNG'),mult=tx('LATE_HEAT_PER_RUNG');
 return {title:t('LATE_FREEZE'),description:t('LATE_FREEZE_RULE'),lines:[min+'=60-2\\times'+tx('LATE_FORMULA_CONSTANT_LAW')+'-3\\times'+tx('LATE_FORMULA_HEAT_LAW'),min+'=60-2-3=55',tx('LATE_HEAT')+'=\\lfloor\\max(0,'+rung+'-'+min+'+1)\\times'+mult+'\\rfloor',mult+'=1\\times'+tx('LATE_END_0')+'\\times'+tx('LATE_LAW_0')+'\\times'+tx('LATE_LAW_11'),mult+'\\quad\\times'+tx('ELEMENT_NH_NAME')+'\\times'+tx('ELEMENT_MC_NAME')+'\\times'+tx('ELEMENT_TS_NAME'),mult+'=1\\times2\\times2\\times3\\times1.1^3='+Number(OGGenesisBonuses.heatMultiplier(OGGenesisBonuses.fullFreeze).toFixed(12))],refs:['freeze-requirement',null,null,null],named:true,related:[{ref:'genesis-requirement',label:t('LATE_REQUIREMENT')}]}
}
let mode='relic',setIndex=0,treeGroup='INHERIT',treeIndex=0;
function currentId(){return mode==='set'?'relic-set:'+setIndex:mode==='tree'?'origin-tree:'+treeGroup+':'+treeIndex:mode==='bonus'?'genesis:bonus':mode==='mechanics'?'genesis:mechanics':mode==='freeze'?'freeze:mechanics':'relic:'+selected}
function current(){return mode==='set'?setDetail(setIndex):mode==='tree'?treeDetail(treeGroup,treeIndex):mode==='bonus'?genesisBonus():mode==='mechanics'?genesisMechanics():mode==='freeze'?freezeMechanics():detail(selected)}
function groups(){return [
 {id:'current',title:t('FORMULA_CURRENT'),get:()=>[current()]},
 {id:'genesis:mechanics',title:t('LATE_FORMULA_GENESIS_MECHANICS'),category:'LATE_COMMON_MECHANICS',get:()=>[genesisMechanics()]},
 {id:'freeze:mechanics',title:t('LATE_FREEZE'),category:'LATE_COMMON_MECHANICS',get:()=>[freezeMechanics()]},
 {id:'genesis:bonus',title:t('LATE_FORMULA_GENESIS_BONUS'),category:'LATE_COMMON_MECHANICS',get:()=>[genesisBonus()]},
 ...OGRelicEffects.sets().map((_,i)=>({id:'relic-set:'+i,title:t('LATE_RELIC_SET_'+i),category:'LATE_RELICS',optionGroup:'LATE_RELIC_SET_FORMULA',locate:['relic-set',i],get:()=>[setDetail(i)]})),
 ...OGRelicEffects.data().map((_,i)=>({id:'relic:'+i,title:t('LATE_RELIC_'+i),category:'LATE_RELICS',optionGroup:'LATE_RELIC_SET_'+Math.floor(i/6),locate:['relic',i],get:()=>[detail(i)]})),
 ...treeGroups.flatMap(([g,n])=>Array.from({length:n},(_,i)=>({id:'origin-tree:'+g+':'+i,title:t(treeKey(g,i)),category:'LATE_ORIGIN_TREE',optionGroup:'LATE_'+g,locate:['origin-tree',g+':'+i],get:()=>[treeDetail(g,i)]})))
]}
globalThis.OGGenesisFormulas=Object.freeze({groups,currentId,detail,setRhs,setDetail,repeatEffects,treeDetail,bonusRhs,bonusLine,bonusLines,cumulativeOriginLine,genesisBonus,genesisMechanics,freezeMechanics,setSelection:i=>{mode='relic';selected=i},setLevel:()=>{},setSet:i=>{mode='set';setIndex=i},setTree:(g,i)=>{mode='tree';treeGroup=g;treeIndex=i},setBonus:()=>{mode='bonus'},setMechanics:()=>{mode='mechanics'},setFreeze:()=>{mode='freeze'}});
})();

;
/* Composed formula catalogue. Paths are stable IDs; the existing era detail
 * providers remain the owners of their individual formulas. No simulation
 * state is mutated here. Late-era factors are explicitly preview-only. */
(function(){
'use strict';
const eras=['A','I','II','III','IV','V','VI','VII','VIII','IX','X'];
const tex=s=>'\\text{'+String(s).replace(/[\\{}%_&#$]/g,m=>'\\'+m)+'}';
const path=(era,category,group,title)=>({era,category,group,title});
const up=(i)=>path('I','OF_INDEX_UPGRADES','upgrade:'+i,()=>upgradeName(i));
const star=i=>path('II','OF_INDEX_STARS','star'+i,()=>starName(i));
const con=k=>path('II','OF_INDEX_CONSTELLATIONS','group:'+k,()=>t(k));
const element=s=>path('III','OF_INDEX_ELEMENTS','element:'+s,()=>{const e=OG_NOVA_ELEMENTS.find(x=>x.symbol===s);return s+(e?' · '+t(e.nameKey):'')});
const anomaly=i=>path('III','OF_INDEX_ANOMALIES','anomaly:'+i,()=>t('SN_A'+i));
const research=(i,j)=>path('IV','OF_INDEX_BH_RESEARCH'+i,'research:'+i+':'+j,()=>t('BH_R'+i+'_'+j));
const trial=i=>path('IV','OF_INDEX_BH_TRIALS','item:trial:'+i,()=>t('BH_TRIAL_'+i));
const stage=i=>path('IV','OF_INDEX_BH_STAGES','item:stage:'+i,()=> 'e'+OGBlackHole.milestones[i]);
const tree=(g,i)=>path('V','LATE_ORIGIN_TREE','origin-tree:'+g+':'+i,()=>t('LATE_'+g+'_'+i));
const relic=i=>({...path('V','LATE_RELICS','relic:'+i,()=>t('LATE_RELIC_'+i)),effectId:'V|relic:'+i+'|'+(OGRelicEffects.data()[i][0]==='requirement'?'genesis-requirement':OGRelicEffects.data()[i][0])});
const constant=i=>path('VI','LATE_SINGLE_CONSTANTS','constant:'+i,()=>t('DB_CONSTANT_'+i+'_1'));
const combo=i=>path('VI','LATE_COMBINATIONS','combo:'+i,()=>t('DB_PAIR_CONSTANT_'+i+'_1'));
const distortion=i=>path('VI','LATE_DISTORTION','distortion:'+i,()=>debuffName(i));
const law=i=>path('VII','LATE_LAWS','law:'+i,()=>t('LATE_LAW_'+i));
const nature=i=>path('VI','LATE_NATURE','nature:'+i,()=>t('LATE_NATURE_'+i));
const object=(c,i)=>path('VI','LATE_CATALOG','object:'+c+':'+i,()=>t('LATE_OBJECT_'+c+'_'+i));
const catalogCategory=c=>path('VI','LATE_CATALOG','catalog:'+c,()=>t('LATE_CAT_'+c));
const set=i=>path('V','LATE_RELICS','relic-set:'+i,()=>t('LATE_RELIC_SET_'+i));
const probes=kind=>OGLateEraData.probeEffects.flatMap((v,i)=>v===kind?[path('VI','LATE_PROBE','probe:destination:'+i,()=>t('LATE_PROBE_'+i))]:[]);
const special=(era,group,title)=>path(era,'OF_MENU_COMMON',group,()=>t(title));
const achievement=k=>({ ...path('A','NAV_ACHIEVEMENTS','achievement:'+k,()=>t('ACH_FORMULA_'+({allOrbit:'ALL_ORBIT',alignment:'ALIGNMENT',click:'CLICK',dust:'DUST',novaCore:'NOVA_CORE',revolution:'REVOLUTION'})[k])),rule:()=> '×'+OGAchievementEffects.value(k)});
const veteran=()=>special('VI','primordial:veteran','CF_VETERAN_TITLE');
 const rewrite=r=>({...path('X','FV_COMPLETE_DECAY','rewrite:'+r.id,()=>t(r.attribute)),effectId:'X|rewrite:'+r.id+'|'+r.scope,effectScopeLabel:r.attribute,rule:r.factors.map(v=>'×'+v).join(' / ')});
 const rewritesFor=scope=>OGFalseVacuumData.rewrites.filter(r=>r.scope===scope).map(rewrite);
 const heatRewrites=()=>rewritesFor('heat');
const heavy=s=>path('VIII','LATE_SUPERHEAVY','heavy:'+s,()=>s+' · '+t('ELEMENT_'+s.toUpperCase()+'_NAME'));
const crown=i=>path('IX','LATE_CROWN_STAR','crown:reward:'+i,()=>t('LATE_E_REBIRTH_'+i));
const N=k=>tex(t(k));
 const vacuum=(i,scope)=>({...path('X','FV_TYPES','vacuum:'+i,()=>t('FV_'+i)),effectId:'X|vacuum:'+i+'|'+scope,
 effectScopeLabel:({'time-flow':'SN_TIME_FLOW','all-orbits':'GAME_ALL_ORBIT','heat':'LATE_HEAT','genesis-requirement':'LATE_REQUIREMENT','freeze-required-rung':'MAIN_FREEZE_REQUIRED','relic-max-level':'CF_RELIC_MAX_LEVEL','observation':'LATE_RELIC_EFFECT_observation'})[scope],
 rule:['freeze-required-rung','relic-max-level'].includes(scope)?'+0':'×1'});

const veteranRhs=()=> '1+\\frac{2}{1+\\left(\\frac{50}{'+N('CF_VETERAN_COUNT')+'}\\right)^3}';

const titleOf=s=>typeof s.title==='function'?s.title():t(s.title);
const fullPath=s=>[s.era,t(s.category),titleOf(s)].filter(Boolean).join(' - ');
const relicsFor=(...effects)=>OGRelicEffects.data().flatMap(([effect],i)=>effects.includes(effect)?[relic(i)]:[]);
const setsFor=(...effects)=>OGRelicEffects.sets().flatMap((items,i)=>items.some(([effect])=>effects.includes(effect))?[set(i)]:[]);
const milestone=x=>path('III','SN_MILESTONES','milestone-'+x,()=>t('SN_MILESTONE_PREFIX')+x);
const entries=()=>({
 output:[up(0),up(1),up(8),star(15),star(16),star(19),star(25),...['H','Ne','Ni','Cl','Ag'].map(element),anomaly(7),research(1,0),research(2,2),research(2,5),research(2,8),research(2,10),trial(0),trial(2),stage(4),stage(6)],
 allOrbit:[star(0),star(21),con('STAR_FORNAX')],
 revolution:[up(2),star(22),con('STAR_CLOCK'),element('O'),research(1,4)],
 clock:[star(28),element('Ar'),anomaly(5),research(1,3),special('IV','1','BH_F_POWER'),trial(0),veteran()],
 mass:[element('U'),research(2,4),trial(1)],
 overdrive:[up(3),star(3),star(7),element('Li'),element('K'),element('Cu'),anomaly(3)],
 well:[up(7),star(23),star(26),element('N'),anomaly(0)],
 tier:[up(4),star(18),element('Na'),anomaly(6)],
 conjunction:[up(5),star(1),star(2),star(4),star(5),star(6),con('STAR_LYRA'),element('He'),element('Mg'),element('S'),anomaly(3)],
 dust:[up(9),star(29),star(30),star(32),star(36),con('STAR_PHOENIX'),element('C')],
 dustExp:[star(20),element('Ca')],
 nova:[star(35),con('STAR_PHOENIX'),research(1,2)],
 lateOutput:[tree('ACCEL',0),...relicsFor('energy'),...setsFor('energy'),constant(1),...[[0,7],[1,4],[2,0],[3,0],[4,2]].map(([c,i])=>object(c,i))],
 lateAllOrbit:[crown(1),({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×(1+'+t('LATE_TOTAL_ORIGIN')+')^2'),effectId:'V|genesis:bonus|all-orbits'}),...[3,6,9,11].map(i=>tree('ACCEL',i)),path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:0',()=>t('LATE_REPEAT_A')),...relicsFor('allOrbit'),...setsFor('allOrbit'),...probes('orbit'),constant(0),catalogCategory(1),...[[1,0],[2,3],[4,3]].map(([c,i])=>object(c,i)),law(4),...[1,4,5].map(i=>vacuum(i,'all-orbits')),...rewritesFor('all-orbits')],
 lateRev:[tree('ACCEL',1),...relicsFor('orbitSpeed'),...setsFor('orbitSpeed','allOrbitSpeed'),constant(2),catalogCategory(2),...[[0,2],[2,2],[3,3],[4,1]].map(([c,i])=>object(c,i))],
 lateConj:[tree('ACCEL',8),...relicsFor('syzygy','syzygyCharge','syzygyDuration'),constant(6)],
 lateSpecific:[up(6),star(24),...relicsFor('innerSpeed','outerSpeed'),...[[1,1],[1,5],[1,6],[1,7],[2,4],[2,6]].map(([c,i])=>object(c,i))],
 lateTouch:[...relicsFor('click','autoClick','overdrive'),...setsFor('click','overdrive')],
 lateClock:[special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),relic(26),combo(1),distortion(2),nature(3),object(3,6),law(4),vacuum(0,'time-flow'),vacuum(3,'time-flow'),...rewritesFor('time-flow')],
 lateMass:[tree('ACCEL',2),relic(33),combo(5),distortion(6),nature(2),object(2,7)],
 latePower:[research(1,7),trial(3),trial(4),special('IV','item:disk','BH_UI_ACCRETION_DISK'),tree('ACCEL',10),relic(31),relic(35),set(5),object(0,3),distortion(5)],
 lateExponent:[distortion(1),distortion(4)],
});
const lateNote=()=>t('CF_LATE_NOTE');
function factorSections(kind){
 const a=entries(),roles=[];
 const add=(role,items)=>roles.push(...items.map(item=>({...item,role})));
 if(kind==='energy'){
  add('BASE',[special('I','orbEnergyFormula','OR_ENERGY_S')]);add('CLICK',[path('I','OF_INDEX_MECHANICS','mechanic:overdrive',()=>t('OR_OVERDRIVE'))]);add('WELL',[path('I','OF_INDEX_MECHANICS','mechanic:gravity',()=>t('OR_GRAVITY'))]);add('CONJ',[path('I','OF_INDEX_MECHANICS','mechanic:conjunction',()=>t('OR_SYZYGY'))]);add('CORE',[special('III','snCoreFormula','SN_CORES')]);add('MASS_EFFECT',[research(1,10),trial(1),distortion(4)]);
  add('ENERGY_ONLY',[...a.output,...a.lateOutput]);add('ALL_ORBIT',[...a.allOrbit,...a.lateAllOrbit]);add('SPECIFIC',[anomaly(1),...relicsFor('orbit')]);
  add('SPEED',[...a.revolution,...a.lateRev]);
  add('TIER',a.tier);add('DUST',a.dustExp);
  add('WELL',a.well);add('CLICK',[...a.overdrive,...a.lateTouch,object(3,5)]);
  add('CONJ',[...a.conjunction,...a.lateConj,object(1,3)]);
  add('CLOCK',[...a.clock,...a.lateClock]);
  add('MASS',[...a.mass,...a.lateMass]);
  add('POWER',a.latePower);add('EXP',[anomaly(4),trial(3),distortion(1)]);add('SPECIFIC',a.lateSpecific);
 }else if(kind==='clock'){
  add('CLOCK',[...a.clock,...a.lateClock]);
  add('POWER',a.latePower);
 }else if(kind==='mass'){
  add('CLOCK',[...a.clock,...a.lateClock]);add('MASS',[...a.mass,...a.lateMass]);add('POWER',a.latePower);
 }else if(kind==='cap'){
  add('CLOCK',[...a.clock,...a.lateClock]);add('POWER',a.latePower);add('BASE',[special('III','snRecordFormula','SN_NOVA_PROGRESS_FORMULAS')]);
 }else if(kind==='dust'){
  add('BASE',[special('I','orbRewardFormula','FORMULA_REWARD')]);
  add('REWARD',[achievement('dust'),...a.dust,...relicsFor('dust'),...setsFor('dust'),constant(3),object(0,6),object(1,2)]);add('PASSIVE',[con('STAR_PYXIS'),milestone(110),milestone(206),...relicsFor('passiveDust'),...setsFor('passiveDust')]);
 }else if(kind==='cores'){
  add('BASE',[special('III','snCoreFormula','SN_CORE_NOVA_FORMULAS')]);
  add('REWARD',[achievement('novaCore'),...a.nova,element('Fe'),...[174,270,290].map(milestone),tree('ACCEL',4),...relicsFor('nova'),...setsFor('nova'),constant(4),catalogCategory(0),...probes('nova'),object(0,0),object(0,1),object(0,5),object(3,2),object(3,7)]);
 }else if(kind==='dark'){
  add('BASE',[special('IV','currency','BH_F_CURRENCIES')]);add('REWARD',[element('Au'),research(1,6),research(2,3),research(2,6),stage(3),trial(1),tree('ACCEL',5),...relicsFor('dark'),...setsFor('dark'),constant(5),catalogCategory(3),nature(6),...probes('dark'),object(2,1),object(4,0),object(4,6)]);
 }else if(kind==='origin'){
  add('BASE',[special('V','origin:reward','CF_ORIGIN_REWARD')]);add('REWARD',[research(1,11),research(2,7),research(2,11),stage(7),trial(4),tree('EXPLORE',9),tree('END',1),path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:1',()=>t('LATE_REPEAT_B')),...relicsFor('origin'),...setsFor('origin'),constant(7),nature(1),catalogCategory(4),object(0,4),object(4,4),object(4,7),law(1),heavy('Fl'),crown(0),special('VI','shards','CF_SHARDS')]);
 }else if(kind==='shards'){
  add('BASE',[special('VI','shards','CF_SHARDS')]);add('REWARD',[...Array.from({length:8},(_,i)=>distortion(i)),... [1,6].map(i=>path('VI','LATE_MULTI_TREE','tree:'+i,()=>t('LATE_MULTI_'+i))),path('VI','LATE_PROBE','probe:rank:0',()=>t('LATE_PROBE_RANK_0')),law(3)]);
 }else if(kind==='heat'){
  add('BASE',[special('VII','freeze:mechanics','LATE_FREEZE')]);add('REWARD',[tree('END',0),law(0),law(11),...['Nh','Mc','Ts'].map(heavy),...[0,2,5].map(i=>vacuum(i,'heat')),...heatRewrites()]);add('THRESHOLD',[law(5),law(10),vacuum(2,'freeze-required-rung')]);
 }
 const byKey=new Map();
 for(const item of roles){
  const key=item.era+'|'+item.group;
  if(!byKey.has(key))byKey.set(key,{...item,roles:[]});
  const row=byKey.get(key);if(!row.roles.includes(item.role))row.roles.push(item.role);
 }
 return eras.map(era=>({era,items:[...byKey.values()].filter(item=>item.era===era)}));
}
function factorEffect(item){
 if(item.rule!==undefined)return typeof item.rule==='function'?item.rule():item.rule;
 const g=item.group,era=item.era,L=t('CF_CURRENT_LEVEL');
 if(g==='primordial:veteran')return '1 + 2 / (1 + (50 / '+t('CF_VETERAN_COUNT')+')³)';
 if(g==='genesis:bonus')return item.roles.includes('CLOCK')?'√(1+min(1000, '+t('LATE_TOTAL_ORIGIN')+'))':t('LATE_FORMULA_GENESIS_BONUS_DESC');
 if(era==='V'&&g.startsWith('relic:')){
  const a=OGRelicEffects.data()[Number(g.split(':')[1])];if(!a)return '';
  const [effect,kind,n]=a,level=t('LATE_RELIC_LEVEL'),rule=kind==='pow10'?'×10^('+n+' × '+level+')':kind==='pow'||kind==='reduction'?'×'+n+'^'+level:kind==='addPercent'?'+'+n+'% × '+level:'+'+n+' × '+level+(kind==='seconds'?' s':'');
  return rule;
 }
 if(g==='origin-tree:END:0')return t('LATE_E_END_0');
 if(era==='V'&&g.startsWith('origin-tree:')){
  const [,kind,i]=g.split(':');return kind==='REPEAT'?'×'+OGOriginRepeat.items[Number(i)].bonus+'^'+L:t('LATE_E_'+kind+'_'+i);
 }
 if(era==='V'&&g.startsWith('relic-set:')){
  const i=Number(g.split(':')[1]),wanted=new Set(item.roles.flatMap(r=>({ENERGY:['energy','allOrbit'],ENERGY_ONLY:['energy'],ALL_ORBIT:['allOrbit'],SPEED:['orbitSpeed','allOrbitSpeed'],POWER:['power'],CLICK:['click','autoClick','overdrive'],CONJ:['syzygy','syzygyCharge','syzygyDuration'],MASS:['mass'],REWARD:['dust','nova','dark','origin'],PASSIVE:['passiveDust']})[r]||[]));
  const rules=OGRelicEffects.sets()[i]?.filter(([k])=>wanted.has(k))||[];
  return rules.length?rules.map(([k,observed])=>t('LATE_RELIC_EFFECT_'+k)+' '+observed).join(' · '):'';
 }
 if(era==='VI'&&g.startsWith('constant:')){const i=Number(g.split(':')[1]);return '×'+OGUniverseConstants.format(OGUniverseConstants.base[i])+'^'+t('GAME_CONSTANT_EXP')}
 if(era==='VI'&&g.startsWith('combo:')){const i=Number(g.split(':')[1]);return t('DB_PAIR_CONSTANT_'+i+'_2',{NUMBER_1:dbPairExtra[i]===.02?2:dbPairExtra[i]})}
 if(era==='VI'&&g.startsWith('distortion:')){const i=Number(g.split(':')[1]);return t('DB_LEVEL_RULE_'+i,{VALUE:['5% × '+L,'0.97^'+L,'0.85^'+L,'1 − 0.05 × '+L,'0.95^'+L,'2 × '+L,'0.85^'+L,'5% × '+L][i]})}
 if(era==='VI'&&g.startsWith('nature:'))return t('LATE_E_NATURE_'+g.split(':')[1]);
 if(era==='VI'&&g.startsWith('object:'))return t('LATE_E_OBJECT_'+g.split(':').slice(1).join('_'));
 if(era==='VI'&&g.startsWith('tree:'))return t('LATE_E_MULTI_'+g.split(':')[1]);
 if(era==='VI'&&g.startsWith('catalog:'))return t('LATE_CAT_EFFECT_'+g.split(':')[1]);
 if(era==='VII'&&g.startsWith('law:'))return t('LATE_E_LAW_'+g.split(':')[1]);
 if(era==='X'&&g.startsWith('vacuum:'))return t('FV_EFFECT_'+g.split(':')[1]);
 if(era==='VIII'&&g.startsWith('heavy:'))return t('LATE_ELEMENT_'+g.split(':')[1]);
 if(era==='IX'&&g.startsWith('crown:reward:'))return t('LATE_E_REBIRTH_'+g.split(':')[2]);
 const rules={
 'I|upgrade:0':'×2','I|upgrade:1':'×(1 + 0.02 × '+t('CF_PURCHASES')+')','I|upgrade:2':'×1.2','I|upgrade:3':'×3 · +0.1','I|upgrade:4':'+0.1','I|upgrade:5':'×0.75','I|upgrade:6':'×1.5','I|upgrade:7':'+0.01','I|upgrade:8':'×(1 + log₁₀('+t('STAR_ENERGY')+'))','I|upgrade:9':'×2',
 'II|star0':'×1.5','II|star1':'+2','II|star2':'×0.8','II|star3':'×10 / ×2','II|star4':'+4 s','II|star5':'+0.25','II|star6':'×2','II|star7':'+0.1 / ×0.5','II|star15':'×5','II|star16':'×min(10, 1 + '+t('SN_TIME')+'/60)','II|star18':'+0.1','II|star19':'×(1 + log₁₀(1 + '+t('CF_EARNED_DUST')+'))²','II|star20':'+0.1','II|star21':'×(1 + '+t('CF_STAR_COUNT')+'/25)','II|star22':'×1.25','II|star23':'+0.02','II|star24':'×2','II|star25':'×(1 + '+t('CF_WELL_LEVEL')+'/10)','II|star26':'+0.03','II|star28':'×1.25','II|star29':'×2','II|star30':'×min(5, 1 + '+t('CF_COLLAPSE_COUNT')+'/10)','II|star32':'×3','II|star35':'×2','II|star36':'×max(1, '+t('SN_RECORD')+' − 39)',
 'II|group:STAR_FORNAX':'×1.5','II|group:STAR_CLOCK':'×1.5','II|group:STAR_LYRA':'×1.5 / ×0.7','II|group:STAR_PHOENIX':'×2',
 'III|element:H':'×2^'+L,'III|element:He':'×(1 + 0.5 × '+L+')','III|element:Li':'+0.04 × '+L+' / ×0.85^'+L,'III|element:C':'×2^'+L,'III|element:N':'+0.01 × '+L,'III|element:O':'×(1 + 0.1 × '+L+')','III|element:Ne':'×(1 + 0.02 × '+L+')^'+t('SN_TERM_ACH'),'III|element:Na':'+0.02 × '+L,'III|element:Mg':'+2 s × '+L,'III|element:S':'×(1 − 0.08 × '+L+')','III|element:Ar':'×(1 + 0.05 × '+L+')','III|element:K':'+0.04 × '+L,'III|element:Ca':'+0.02 × '+L,'III|element:Ag':'×(1 + '+t('MAIN_CORES')+')^(0.1 × '+L+')','III|element:Ni':'×max(1, '+t('SN_RECORD')+' − 39)^(0.5 × '+L+')','III|element:Cl':'×(1 + '+L+')²','III|element:Cu':'+'+L+' / s','III|element:U':'×(1 + 0.1 × '+L+')','III|element:Fe':'×1.5^'+L,'III|element:Au':'×(1 + '+L+')',
 'III|anomaly:0':'+0.03','III|anomaly:1':'×2','III|anomaly:3':'×2 / 0','III|anomaly:4':'^1.05 / ^0.75','III|anomaly:5':'×1.2','III|anomaly:6':'+0.1 / ×0.5','III|anomaly:7':'×1.2^'+t('CF_STAR_COUNT'),
 'IV|research:1:2':'×5','IV|research:2:3':'×2','IV|research:2:6':'×4','IV|research:1:11':'×2','IV|research:2:7':'×1.5','IV|research:2:11':'×2','IV|item:stage:3':'×2','IV|item:stage:7':'×1.5','IV|research:1:7':'+2','IV|research:1:10':'^1.25','IV|item:trial:4':t('BH_F_POWER')+' = 1 · '+t('LATE_ORIGIN')+' ×1.5','IV|research:1:3':'×1.5','IV|research:1:4':'×(1 + log₁₀(1 + '+t('BH_UI_SINGULARITY')+'))','IV|research:2:4':'×1.25','IV|research:2:2':'×10^8','IV|research:2:5':'×10^12','IV|research:2:8':'×10^20','IV|research:2:10':'×10^(0.05 × '+t('CF_MASS_LOG')+')','IV|item:stage:4':'×10^10','IV|item:stage:6':'×10^15','IV|item:trial:0':'×0.1 / ×10^10','IV|item:trial:1':'×0 / ^0.5','IV|item:trial:2':'×10^15','IV|item:trial:3':'^0.9','IV|1':'×'+t('BH_F_POWER')
 };
 return rules[era+'|'+g]||'';
}
// Game vocabulary is the identity of a formula, rather than a generic factor letter.
const termKeys={total:'OR_TOTAL_MULTIPLIER','energy-multiplier':'SN_ENERGY_PRODUCTION_MULTIPLIER','orbit-multiplier':'SN_ORBIT_PRODUCTION_MULTIPLIER',production:'MAIN_ENERGY_OUTPUT',all:'GAME_ALL_ORBIT',revolution:'GAME_REVOLUTION_SPEED',frequency:'OR_SOURCE_DISPLAY_FREQUENCY',tier:'ES_TIER',well:'MAIN_WELL_REVOLUTION',conj:'GAME_SYZYGY_MULT',conjEnergy:'GAME_SYZYGY_MULT',conjSpeed:'OR_FORMULA_TERMS_5',conjCharge:'GAME_SYZYGY_CHARGE',conjDuration:'GAME_SYZYGY_DURATION',overdrive:'OR_OVERDRIVE',overdriveLimit:'OF_OVERDRIVE_CAP',overdriveDecay:'OR_EFFECT_DECAY',pulse:'OR_CORE_PULSE_AUTO_CLICK',touch:'OR_TOUCH_ENERGY',click:'LATE_RELIC_EFFECT_click',auto:'MAIN_AUTO_CLICK_FREQUENCY',dust:'OR_FORMULA_TERMS_10',core:'SN_CORE_BOOST',mass:'BH_F_MEF',specific:'GAME_SPECIFIC_OUTPUT',specificSpeed:'GAME_SPECIFIC_SPEED',chain:'CF_UPPER_ORBITS',exponents:'GAME_PRODUCTION_EXPONENT',power:'BH_F_POWER'};
const termName=id=>id==='output-frequency'?t('OR_REVOLUTION')+' · '+t('MAIN_OUTPUT_REVOLUTION_SCOPE'):id==='research-energy'?t('ES_RESEARCH')+' · '+t('MAIN_ENERGY_OUTPUT'):t(termKeys[id]);
const T=id=>tex(termName(id));
const row=(item,rule,condition='GAME_UNLOCKED')=>({...item,rule,condition});
const setRows=(...effects)=>OGRelicEffects.sets().flatMap((items,i)=>{
 const chosen=items.map(([effect,observed,base],j)=>({effect,observed,base,j})).filter(x=>effects.includes(x.effect));
 return chosen.map(({effect,observed,base,j})=>({...row(set(i),()=>base==null?observed:'×'+OGUniverseConstants.format(base)+'^'+t('LATE_EXPLORE_5'),()=>t('LATE_FORMULA_SET_COUNT')+' ≥ '+(2*(j+1))),...(base==null?{}:{effectId:'V|relic-set:'+i+'|set:'+j+':'+effect})}));
});
function termSections(items){
 return eras.map(era=>({era,items:items.filter(x=>x.era===era).map(x=>({...x,roles:x.roles||[]}))})).filter(x=>x.items.length);
}
/* Source catalogue only: expressions live in registered formula definitions. */
function energyTerms(){
 const a=entries();
 const term=(id,items=[])=>({id,title:termName(id),factorSections:termSections(items)});
 return [
 term('total',[]),
 term('production',[
 ...a.output.filter(x=>!['item:trial:0','item:trial:2','research:1:0'].includes(x.group)),
 row(research(1,0),'×(1 + '+t('BH_F_EARNED')+')^1.5'),
 row(trial(0),'×1e10','GAME_COMPLETED'),row(trial(2),'×1e15','GAME_COMPLETED'),
 tree('ACCEL',0),...relicsFor('energy'),...setRows('energy'),constant(1),...[[0,7],[1,4],[2,0],[3,0],[4,2]].map(([c,i])=>object(c,i))
 ]),
 term('all',[
 achievement('allOrbit'),...a.allOrbit,
 ({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×(1+'+t('LATE_TOTAL_ORIGIN')+')^2'),effectId:'V|genesis:bonus|all-orbits'}),...[3,6,9,11].map(i=>tree('ACCEL',i)),({...row(path('V','LATE_ORIGIN_TREE','origin-tree:REPEAT:0',()=>t('LATE_REPEAT_A')),()=> '×'+OGOriginRepeat.items[0].bonus+'^'+t('CF_CURRENT_LEVEL')),effectId:'V|origin-tree:REPEAT:0|all-orbits'}),
 ...relicsFor('allOrbit'),...setRows('allOrbit'),...probes('orbit').map(v=>row(v,'×10')),constant(0),catalogCategory(1),...[[1,0],[2,3],[4,3]].map(([c,i])=>object(c,i)),row(law(4),'×1e10'),crown(1),...[1,4,5].map(i=>vacuum(i,'all-orbits'))
 ]),
 term('revolution',[
 achievement('revolution'),...a.revolution,tree('ACCEL',1),...relicsFor('orbitSpeed'),...setRows('orbitSpeed','allOrbitSpeed'),constant(2),catalogCategory(2),...[[0,2],[2,2],[3,3],[4,1]].map(([c,i])=>object(c,i))
 ]),
 term('frequency',[]),
 term('tier',[...a.tier.filter(x=>x.group!=='anomaly:6'),row(anomaly(6),'+0.1','GAME_COMPLETED'),row(anomaly(6),'×0.5','GAME_ACTIVE')]),
 term('well',[...a.well.filter(x=>x.group!=='anomaly:0'),row(anomaly(0),'+0.03','GAME_COMPLETED'),row(anomaly(0),'=1','GAME_ACTIVE')]),
 term('conj',[achievement('alignment'),row(star(1),'+2'),row(star(6),'×2'),row(con('STAR_LYRA'),'×1.5'),element('He'),row(anomaly(3),'×2','GAME_COMPLETED'),row(tree('ACCEL',8),'×10'),...relicsFor('syzygy'),constant(6)]),
 term('conjSpeed',[star(5)]),
 term('conjCharge',[up(5),star(2),row(con('STAR_LYRA'),'×0.7'),element('S'),...relicsFor('syzygyCharge')]),
 term('conjDuration',[star(4),element('Mg'),row(tree('ACCEL',8),'+10 s'),...relicsFor('syzygyDuration'),object(1,3)]),
 term('overdrive',[row(star(3),'×2'),row(anomaly(3),'=1','GAME_ACTIVE')]),
 term('overdriveLimit',[row(up(3),'+0.1'),row(star(7),'+0.1'),row(element('Li'),'+0.04 × '+t('CF_CURRENT_LEVEL')),element('K'),...relicsFor('overdrive'),...setRows('overdrive'),object(3,5)]),
 term('overdriveDecay',[row(star(7),'×0.5'),row(element('Li'),'×0.85^'+t('CF_CURRENT_LEVEL'))]),
 term('pulse',[]),
 term('touch',[]),
 term('click',[achievement('click'),row(up(3),'×3'),row(star(3),'×10'),...relicsFor('click'),...setRows('click')]),
 term('auto',[row(element('Cu'),'min(5, '+t('CF_CURRENT_LEVEL')+')'),...relicsFor('autoClick')]),
 term('dust',[star(20),element('Ca')]),
 term('core',[]),
 term('mass',[research(1,10),row(trial(1),'×0.5','GAME_ACTIVE'),row(distortion(4),'×0.95^'+t('CF_CURRENT_LEVEL'))]),
 term('specific',[...relicsFor('orbit'),row(anomaly(1),'×2 · '+t('GAME_FIRST_FOUR'),'GAME_COMPLETED'),...[[1,1],[1,6],[1,7],[2,6]].map(([c,i])=>object(c,i))]),
 term('specificSpeed',[row(up(6),'×1.5 · '+t('GAME_ORBITS_5_8')),row(star(24),'×2 · '+t('GAME_ORBITS_7_8')),...relicsFor('innerSpeed','outerSpeed'),object(1,5),object(2,4)]),
 term('exponents',[row(anomaly(4),'×0.75','GAME_ACTIVE'),row(anomaly(4),'^1.05','GAME_COMPLETED'),row(trial(3),'×0.9','GAME_ACTIVE'),row(distortion(1),'×0.97^'+t('CF_CURRENT_LEVEL'))]),
 term('chain',[])
 ];
}
const originalTime=()=>N('OR_FORMULA_TERMS_26');
const activeTermIds=()=>energyTerms().filter(v=>v.id!=='exponents').map(v=>v.id).concat('power','clock');
function conjunctionActiveLine(id,format=(value,item)=>value){
 const terms=energyTerms(),items=terms.find(x=>x.id===id).factorSections.flatMap(sec=>sec.items);
 const name=x=>typeof x.title==='function'?x.title():t(x.title),x=z=>format(tex(name(z)),z);
 if(id==='conjSpeed')return T('conjSpeed')+'=1.25'+items.map(z=>'+'+x(z)).join('');
 const add=items.filter(x=>factorEffect(x).startsWith('+')),mul=items.filter(x=>!add.includes(x));
 return T('conj')+'=(3'+add.map(z=>'+'+x(z)).join('')+')\\times('+mul.map(z=>x(z)+(z.condition==='GAME_COMPLETED'?'_{'+N('SN_ANOMALY_REWARD')+'}':'')).join('\\times ')+')';
}
function conjunctionActiveLines(){return ['conj','conjSpeed'].map(id=>conjunctionActiveLine(id))}
function energyLine({spark=N('OR_SOURCE_SPARK_COUNT'),total=T('total'),frequency=T('frequency')+'_{1}',pulse=T('pulse')}={}){
 return N('OR_ENERGY_S')+'='+spark+'\\times'+total+'\\times'+frequency+'+'+pulse;
}
function powerSources(){return [row(special('IV','item:disk','BH_F_DISK'),()=> '+'+t('CF_CURRENT_LEVEL')),row(special('IV','1','BH_F_SPIN'),()=> '+4 × '+t('BH_F_SPIN')),row(research(1,7),'+2'),row(trial(3),'+1','GAME_COMPLETED'),row(tree('ACCEL',10),'+3'),...relicsFor('power'),...setRows('power'),row(object(0,3),'+1'),row(distortion(5),'−2 × '+t('CF_CURRENT_LEVEL')),row(trial(4),'=1','GAME_ACTIVE')];}
function clockSources(){const a=entries();return [
 ...a.clock.filter(x=>!['primordial:veteran','item:trial:0','1'].includes(x.group)),
 row(special('IV','1','BH_F_POWER'),'×'+t('BH_F_POWER'),'GAME_ACTIVE_PHASE'),row(trial(0),'×0.1','GAME_ACTIVE'),
 ...a.lateClock.filter(x=>!['law:4','genesis:bonus'].includes(x.group)),({...row(special('V','genesis:bonus','LATE_FORMULA_GENESIS_BONUS'),()=> '×√(1+min(1000, '+t('LATE_TOTAL_ORIGIN')+'))'),effectId:'V|genesis:bonus|time-flow'}),row(law(4),'×1.25')
 ];}
function massSources(){return [element('U'),research(2,4),row(trial(1),'×0','GAME_ACTIVE'),...entries().lateMass];}
function freezeSources(){return {required:[row(law(5),'−2'),row(law(10),'−3'),vacuum(2,'freeze-required-rung')],gain:[row(tree('END',0),'×2'),row(law(0),'×2'),row(law(11),'×3'),...['Nh','Mc','Ts'].map(v=>row(heavy(v),'×1.1')),...[0,2,5].map(i=>vacuum(i,'heat')),...heatRewrites()]};}
function outputSources(id,title){
 const all=factorSections(id),byRole={};
 for(const {items} of all)for(const item of items)for(const role of item.roles)if(role!=='BASE')(byRole[role]??=[]).push({...item,roles:[role]});
 const name=id==='cores'?t('SN_TERM_MULT'):id==='dark'?t('BH_UI_DARK_MATTER_GAIN'):id==='origin'?t('BH_UI_ORIGIN_GAIN'):id==='dust'?t('CF_DUST_GAIN'):t('GAME_GAIN_MULT',{NAME:title});
 let sourceLists=Object.entries(byRole).map(([role,items])=>({role,title:role==='REWARD'?name:role==='PASSIVE'?t('CF_PASSIVE_FRACTION'):t('CF_FACTOR_'+role),operation:['PASSIVE','THRESHOLD','POWER'].includes(role)?'add':role==='CLOCK'?'definition':'multiply',sections:termSections(items)}));
 const rewardEffect={dust:'dust',cores:'nova',dark:'dark',origin:'origin'}[id];
 if(rewardEffect)sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.flatMap(v=>{
  if(!v.group.startsWith('relic-set:'))return [v];
  const effect=x.operation==='add'?'passiveDust':rewardEffect;
  return setRows(effect).filter(r=>r.group===v.group).map(r=>({...r,roles:v.roles}));
 })})).filter(sec=>sec.items.length)}));
 if(id==='shards')sourceLists=[{title:t('CF_DIST_REWARD_MULT'),operation:'multiply',sections:termSections([row(path('VI','LATE_MULTI_TREE','tree:1',()=>t('LATE_MULTI_1')),'×1.25'),row(path('VI','LATE_MULTI_TREE','tree:6',()=>t('LATE_MULTI_6')),'×1.5'),row(path('VI','LATE_PROBE','probe:rank:0',()=>t('LATE_PROBE_RANK_0')),'×1.12'),row(law(3),'×1.5')])}];

 if(id==='dark')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group==='research:1:6'?row(v,()=> '×min(3, 1 + '+t('CF_SINGULARITY_COUNT')+'/10)'):v.group==='item:trial:1'?row(v,'×2','GAME_COMPLETED'):v.group.startsWith('probe:destination:')?row(v,'×1.7'):v)})).filter(sec=>sec.items.length)}));
 if(id==='cores')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group.startsWith('probe:destination:')?row(v,'×1000'):v.group.startsWith('milestone-')?row(v,({'milestone-174':'×2','milestone-270':'×3','milestone-290':'×2'})[v.group]):v)}))}));
 if(id==='origin')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group==='shards'?row(v,()=> '×(1 + 0.3 × '+t('CF_DIST_REWARD_MULT')+' × '+t('CF_DIST_LEVEL_SUM')+')'):v.group==='item:trial:4'?row(v,'×1.5','GAME_COMPLETED'):v.group==='heavy:Fl'?row(v,'×2'):v)}))}));
 if(id==='dust')sourceLists=sourceLists.map(x=>({...x,sections:x.sections.map(sec=>({...sec,items:sec.items.map(v=>v.group==='group:STAR_PYXIS'?row(v,'+1%'):v.group==='milestone-110'?row(v,'+1%'):v.group==='milestone-206'?row(v,'+10%'):v)}))}));
 return {name,sourceLists};
}
const mk=(era,id,key,category,lines,description='',extra={})=>({id,title:t(key),category,get:()=>[{title:t(key),named:true,description:typeof description==='function'?description():description,lines:typeof lines==='function'?lines():lines,refs:[era.toLowerCase()+'-'+id.replaceAll(':','-')],...extra}]});
function eraGroups(p){
 if(p==='XI'){const a=OGCosmicWebFormulaEntries.map(([id,key])=>mk('XI','mechanic:'+id,key,'CW_MECHANISM',()=>[]));return [{id:'current',title:t('FORMULA_CURRENT'),get:a[0].get},...a];}
 if(p==='X'){
  const vacua=Array.from({length:6},(_,i)=>({...mk('X','vacuum:'+i,'FV_'+i,'FV_TYPES',()=>[],()=>t('FV_EFFECT_'+i)),locate:['vacuum',i]}));
  const research=OGFalseVacuumData.research.map(r=>({...mk('X','research:'+r.id,'FV_R_'+r.id,'FV_RESEARCH',()=>[],()=>t('FV_R_EFFECT_'+r.id)),locate:['vacuum-research',r.id]}));
  const mechanics=[['energy','FV_RULE_TITLE'],['base','FV_BASE_RULES'],['layers','FV_LAYER']].map(([id,key])=>mk('X','mechanic:'+id,key,'FV_MECHANISM',()=>[]));
  const rewrites=OGFalseVacuumData.rewrites.map(r=>({...mk('X','rewrite:'+r.id,r.attribute,'FV_COMPLETE_DECAY',()=>[],()=>t('FV_REWRITE_NOTE')),locate:['vacuum-rewrite',r.id]}));
  return [{id:'current',title:t('FORMULA_CURRENT'),get:vacua[0].get},...vacua,...rewrites,...research,...mechanics];
 }
 if(p==='VI'){
  const dtex=['1+0.05L','0.97^L','0.85^L','1-0.05L','0.95^L','-2L','0.85^L','1+0.05L'];
  const base=OGUniverseConstants.base;
  const objectEffects=[
   ['3','10','1.5','+1','1.25','10^3','100','10^6'],
   ['3','100','10^3','+3\\,\\mathrm{s}','10^3','2','10^3','100'],
   ['10^{20}','2','1.2','10','3','1.1','10^3','1.2'],
   ['10^{10}','1.1','100','1.5','+3\\,\\mathrm{s}','+25\\%','1.1','10^4'],
   ['3','3','100','100','1.5','1.2','10','2']
  ];
  const natureEffects=['1.2','2','1.25','1.2','2','3','10','0.95','+2','+1'];
  const groups=[
   {...mk('VI','primordial:veteran','CF_VETERAN_TITLE','OF_MENU_COMMON',()=>[originalTime()+'='+veteranRhs()],'',{}),optionGroup:'CF_PRIMORDIAL_MECHANICS'},
   mk('VI','distortion:overview','LATE_DISTORTION','OF_MENU_COMMON',['\\sum_i [L_i>0]\\le4','0\\le L_i\\le4','L_i\\ge3\\Rightarrow C_i','L_i,L_j\\ge3\\Rightarrow C_{ij}'],t('CF_DIST_NOTE')),
   mk('VI','shards','CF_SHARDS','OF_MENU_COMMON',['S=15t_{\\mathrm{hours}}(1+0.315\\sum_i L_i)','B_O=1+0.945\\sum_i L_i','\\rho=1.25\\cdot1.5\\cdot1.12\\cdot1.5=3.15'],t('CF_SHARD_NOTE')),
   ...Array.from({length:8},(_,i)=>({id:'distortion:'+i,title:debuffName(i),category:'LATE_DISTORTION',get:()=>[{title:debuffName(i),named:true,lines:['B_i='+dtex[i]],refs:['vi-distortion-'+i],sources:[constant(i)],note:t('CF_DIST_NOTE')}]})),
   ...base.map((b,i)=>mk('VI','constant:'+i,'DB_CONSTANT_'+i+'_1','LATE_SINGLE_CONSTANTS',[N('GAME_CONSTANT_MAIN')+'=('+String(b).replace(/e\+?(\d+)/,'\\cdot10^{$1}')+')^{'+N('GAME_CONSTANT_EXP')+'}',N('GAME_CONSTANT_EXP')+'=1.5^{'+N('GAME_RESONANCE_FLAG')+'}\\cdot2^{'+N('GAME_CONSTANT_LAW_FLAG')+'}','B_{\\mathrm{requirement}}=0.98'],()=>t('DB_CONSTANT_'+i+'_2',{NUMBER_1:'0.98',NUMBER_2:OGUniverseConstants.format(OGUniverseConstants.effect(i,true,true).main)}),{note:t('LATE_CONST_RULE')})),
   ...Array.from({length:8},(_,i)=>mk('VI','combo:'+i,'DB_PAIR_CONSTANT_'+i+'_1','LATE_COMBINATIONS',()=>['L_'+dbPairMembers[i][0]+'\\ge3,\\quad L_'+dbPairMembers[i][1]+'\\ge3','B='+String(dbPairExtra[i])],()=>t('DB_PAIR_CONSTANT_'+i+'_2',{NUMBER_1:dbPairExtra[i]===.02?2:dbPairExtra[i]}),{note:t('CF_COMBO_NOTE')})),
   ...Array.from({length:7},(_,i)=>mk('VI','tree:'+i,'LATE_MULTI_'+i,'LATE_MULTI_TREE',i===2?['p=1.5']:i===1?['B=1.25']:i===6?['B=1.5']:[],()=>t('LATE_E_MULTI_'+i))),
   ...natureEffects.map((v,i)=>mk('VI','nature:'+i,'LATE_NATURE_'+i,'LATE_NATURE',[v.startsWith('+')?'\\Delta x='+v.slice(1):'B='+v],()=>t('LATE_E_NATURE_'+i),{note:t('LATE_NATURE_RULE')})),
   ...['10^5','10^3','2','5','2'].map((v,c)=>mk('VI','catalog:'+c,'LATE_CAT_'+c,'LATE_CATALOG',['B='+v],()=>t('LATE_CAT_EFFECT_'+c))),
   ...objectEffects.flatMap((row,c)=>row.map((v,i)=>mk('VI','object:'+c+':'+i,'LATE_OBJECT_'+c+'_'+i,'LATE_CATALOG',[v.startsWith('+')?'\\Delta x='+v.slice(1):'B='+v],()=>t('LATE_E_OBJECT_'+c+'_'+i)))),
   ...Array.from({length:4},(_,i)=>({id:'probe:rank:'+i,title:t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),category:'LATE_PROBE',get:()=>[{title:t('MAIN_PROBE_RANK',{LEVEL:(i+1)*5}),named:true,description:t('LATE_PROBE_RANK_'+i),lines:[]}]})),
   ...OGLateEraData.probeEffects.map((kind,i)=>({id:'probe:destination:'+i,title:t('LATE_PROBE_'+i),category:'LATE_PROBE',get:()=>[{title:t('LATE_PROBE_'+i),named:true,description:t('LATE_PROBE_E_'+kind),lines:[]}]})),

  ];
  return [{id:'current',title:t('FORMULA_CURRENT'),get:groups.find(g=>g.id==='distortion:overview').get},...groups];
 }
 if(p==='VII'){
  const laws=[['B_H=2'],['B_O=3'],['B_{\\mathrm{requirement}}=0.8'],['B_{\\mathrm{distortion}}=1.5'],['B_{\\mathrm{orbit}}=10^{10}','B_{\\mathrm{clock}}=1.25'],['p=2','r_{\\min}\\mapsto r_{\\min}-2'],['q=0.1'],['L_{\\max}\\mapsto L_{\\max}+1'],['B_{\\mathrm{obs}}=1.5','B_{\\mathrm{rare}}=1.5'],[],['r_{\\min}\\mapsto r_{\\min}-3'],['B_H=3']];
  const freeze={id:'freeze:mechanics',title:t('LATE_FREEZE'),category:'OF_MENU_COMMON',get:()=>[OGGenesisFormulas.freezeMechanics()]};
  return [{id:'current',title:t('FORMULA_CURRENT'),get:freeze.get},freeze,...laws.map((lines,i)=>mk('VII','law:'+i,'LATE_LAW_'+i,'LATE_LAWS',lines,()=>t('LATE_E_LAW_'+i)))];
 }
 if(p==='VIII'){
  const overview=mk('VIII','heavy:overview','CF_SUPERHEAVY_CRAFT','OF_MENU_COMMON',[
   N('LATE_HEAT')+'\\times1.1^3',N('CF_ORIGIN_REWARD')+'\\times2'
  ],t('LATE_SUPERHEAVY_DESC'));
  const symbols=['Nh','Fl','Mc','Lv','Ts','Og'];
  return [{id:'current',title:t('FORMULA_CURRENT'),get:overview.get},overview,...symbols.map(symbol=>({id:'heavy:'+symbol,title:symbol+' · '+t('ELEMENT_'+symbol.toUpperCase()+'_NAME'),category:'LATE_SUPERHEAVY',get:()=>[OGNovaFormulas.heavyDetail(symbol)]}))];
 }
 if(p==='IX'){
  const overview=mk('IX','crown:overview','LATE_CROWN_STAR','OF_MENU_COMMON',[],t('LATE_CROWN_DESC'));
  const stages=[0,1,2].map(i=>({id:i===2?'crown:stage:2':'crown:reward:'+i,title:t('LATE_CROWN_STAGE_'+i),category:'LATE_CROWN_STAR',get:()=>[{title:t('LATE_CROWN_STAGE_'+i),description:i<2?t('LATE_E_REBIRTH_'+i):'',lines:i===0?[N('CF_ORIGIN_REWARD')+'\\times3']:i===1?[N('LATE_RELIC_EFFECT_allOrbit')+'\\times10^{10}']:[],named:true,refs:[i<2?'ix-crown-'+i:'ix-crown-stage-2']}]}));

  return [{id:'current',title:t('FORMULA_CURRENT'),get:overview.get},overview,...stages];
 }
 return [];
}
function genesisExtra(){
 const max=N('CF_RELIC_MAX_LEVEL'),base=N('CF_RELIC_BASE_LEVEL');
 const sources=[tree('EXPLORE',8),path('VI','LATE_PROBE','probe:rank:2',()=>t('LATE_PROBE_RANK_2')),combo(7),law(7),heavy('Lv'),path('X','FV_TYPES','vacuum:3',()=>t('FV_3'))];
 return [
 mk('V','origin:reward','CF_ORIGIN_REWARD','LATE_COMMON_MECHANICS',[N('CF_ORIGIN_REWARD')+'=\\lfloor(1+0.4\\cdot'+N('LATE_RUNG')+')\\cdot'+N('CF_REWARD_MULT')+'\\rfloor'],t('CF_ORIGIN_NOTE'),{note:t('CF_LATE_NOTE')}),
 mk('V','relic:mechanics','CF_RELIC_MECHANICS','LATE_COMMON_MECHANICS',[
 max+'=5+'+N('LATE_EXPLORE_8')+'+'+N('CF_RELIC_PROBE_LIMIT'),
 '\\qquad+'+N('CF_RELIC_COMBO_LIMIT')+'+'+N('LATE_LAW_7')+'+'+N('CF_RELIC_LV_LIMIT'),
 '\\qquad+'+N('FV_3'),
 N('CF_RELIC_PRE_X_MAX')+'=5+1+1+1+1+1=10',
 max+'=10+2=12'
 ],t('CF_RELIC_MECHANICS_DESC'),{sources})

 ];
}
// Numerical evaluation is separate from the symbolic reference list.
function evaluateAllOrbit(f){return OGOrbitProduction.fromFrame(f)?.value??null}
function evaluateEnergy(f){
 if(!f||!f.sourceFactors?.length)return null;
 const W=OGWide,find=(k,d)=>f.sourceFactors.find(([key])=>key===k)?.[1]??d;
 const all=evaluateAllOrbit(f),hasRoot=all!==null&&f.sourceStarEnergy!==undefined;
 const factors=f.sourceFactors.filter(([k])=>k!=='heat'&&k!=='challengePower'&&k!=='orbitPower'&&(!hasRoot||!['star','constellation','achievement','lateAllOrbit'].includes(k))).map(([,v])=>v);
 const A=hasRoot?W.mul(...factors,all,f.sourceStarEnergy):W.mul(...factors),h=find('heat',1),p=find('challengePower',1),F=f.sourceSpeed??1,T=f.flow??1;
 const op=find('orbitPower',1),adjusted=op===1?A:W.pow(A,op);
 const boost=W.mul(W.mul(W.pow(W.pow(adjusted,h),p),F),f.sourceSparkSpeed??1);
 const rate=W.mul(W.max(0,W.sub(W.add(W.mul(f.sourceSpark??0,boost),f.sourceBase??0),f.sourceDrain??0)),T);
 return {A,allOrbitProduction:all,h,p,F,T,boost,rate};
}
globalThis.OGCombinedFormulas=Object.freeze({eras,eraGroups,genesisExtra,fullPath,entries,evaluateAllOrbit,evaluateEnergy,factorSections,factorEffect,powerSources,freezeSources,clockSources,massSources,outputSources,energyTerms,energyLine,termName,activeTermIds,veteranRhs,conjunctionActiveLines,conjunctionActiveLine});
})();

;
/* Registered item definitions derived from the single stable effect catalogue.
 * This script runs after the game catalogues are loaded. No simulation access. */
(function(){
'use strict';
const R=OGFormulaModules;
const existing=new Set(R.definitionSpecs().map(x=>x.key));
function operand(api,line,label,key){
 const at=line.indexOf('='),token=api.tex(t(label));
 if(at<0||!line.slice(at+1).includes(token))return line;
 return api.semantic(ref=>line.slice(0,at+1)+line.slice(at+1).replaceAll(token,()=>ref(token,api.ref(key))));
}
for(const era of ['V','VI','VII','X']){
 const entries=era==='V'?OGGenesisFormulas.groups():OGCombinedFormulas.eraGroups(era);
 for(const entry of entries){
  const group=entry.id,key=era+'|'+group;
  if(existing.has(key)||!OGFormulaEffects.get(era,group).length)continue;
  R.registerDefinition({key,factory:api=>{
   const e=api.catalog(era).find(x=>x.id===group),title=e.title,category=e.category;
   const set=era==='V'&&group.startsWith('relic-set:'),constant=era==='VI'&&group.startsWith('constant:'),veteran=key==='VI|primordial:veteran',vacuum=era==='X'&&group.startsWith('vacuum:');
   return {...api.item({era,group,title,category,get:()=>{
    const effects=api.effects(era,group),base=e.get()[0],lines=set?base.lines:effects.map(x=>x.lhs+(x.relation??'=')+x.rhs);
    const link=constant?['MAIN_CONSTANT_EFFECT','combined|constant:power']:set?['LATE_EXPLORE_5','V|origin-tree:EXPLORE:5']:null;
    const rows=lines.map((l,i)=>{
     const effect=effects[i],attr=effect&&!veteran?OGFormulaNotation.effectAttribute(api,effect):null;
     if(attr){
      const {lhs,rhs,op,target}=attr,token=link?api.tex(t(link[0])):null;
      return api.semantic(ref=>ref(lhs,target)+op+(token?rhs.replaceAll(token,()=>ref(token,api.ref(link[1]))):rhs));
     }
     return OGFormulaNotation.itemInline(api,link?operand(api,l,...link):l,base.related||[],key);
    });
    return [api.equationBlock({title,lines:rows,effectIds:effects.map(x=>x.id),
     description:set||constant||veteran||key==='V|relic:39'?undefined:base.description,
     showDescription:false,note:veteran||set?undefined:base.note,related:rows.length?[]:base.related,
     links:link?[{name:t(link[0]),target:api.ref(link[1])}]:[]
    })];
   }}),locate:e.locate};
  }});
 }
}
})();

;
/* Catalog item definitions. No renderer-side equation rewriting. */
(function(){
'use strict';
const R=OGFormulaModules,prepare=OGFormulaNotation.prepare;
function explicitOperand(api,line,label,key){
 const token=api.tex(t(label)),eq=line.indexOf('=');
 if(eq<0||!line.slice(eq+1).includes(token))return line;
 return api.semantic(ref=>line.slice(0,eq+1)+line.slice(eq+1).replaceAll(token,()=>ref(token,api.ref(key))));
}
function register(era,group,extra={}){
 const key=era+'|'+group;
 R.registerDefinition({key,factory:api=>{
  const e=api.catalog(era).find(x=>x.id===group),title=e.title,category=e.category;
  return {...api.item({era,group,title,category,get:()=>{
   const blocks=e.get().map(base=>{
    const rows=(base.lines||[]).map((line,i)=>({line:prepare(line,base.named!==false,base.orbit??null),ref:base.refs?.[i]})).filter(x=>x.line!==null);
    const links=(extra.operands||[]).map(([label,key])=>({name:t(label),target:api.ref(key)}));
    const parent=era==='III'&&group.startsWith('element:')?OGSupernovaProgression.elementRequirements(group.slice(8)).prerequisite:null;
    const parentElement=parent&&OG_NOVA_ELEMENTS.find(e=>e.symbol===parent);
    const parentToken=parentElement?api.tex(t(parentElement.nameKey)+' ('+parent+') Lv'):null;
    const unlockPrefix=api.tex(t('SN_ELEMENT_UNLOCK_CONDITION'))+'=';
    const inline=rows.map(x=>OGFormulaNotation.itemInline(api,x.line,base.related||[],key,[
     ...(extra.operands||[]).map(([label,key])=>[api.tex(t(label)),key]),
     ...(parentToken&&x.line.startsWith(unlockPrefix)?[[parentToken,'III|element:'+parent]]:[])
    ]));
    return api.equationBlock({title:base.title||title,lines:inline,refs:rows.map(x=>x.ref),description:base.description,
     showDescription:!!extra.showDescription||!!base.showDescription,sectionLabel:base.mainSectionLabel,
     related:extra.hideRelated||inline.length?[]:base.related||[],note:extra.challenge?undefined:base.note,links});
   });
   if(extra.challenge)blocks.push(api.references(t('SN_CHALLENGE_TARGET_ENERGY'),[api.ref('combined|challenge:goal')]));
   return blocks;
  }}),locate:e.locate};
 }});
}
for(let i=0;i<10;i++)register('I','upgrade:'+i);
for(let i=0;i<37;i++)register('II','star'+i,i===36?{operands:[['MAIN_NOVA_RECORD_EXP','combined|nova-record']]}:i===16?{hideRelated:true}:{});
for(const key of OGOrbitalFormulas.constellationKeys)register('II','group:'+key);
for(const e of OG_NOVA_ELEMENTS){
 if(e.category==='late')continue;
 register('III','element:'+e.symbol,e.symbol==='Ne'?{operands:[['SN_TERM_ACH','combined|achievement:count']]}:e.symbol==='Ni'?{operands:[['MAIN_NOVA_RECORD_EXP','combined|nova-record']]}:['Au','Al'].includes(e.symbol)?{hideRelated:true}:{});
}
for(let i=0;i<8;i++){
 if(i!==4){register('III','anomaly:'+i,{challenge:true});continue;}
 R.registerDefinition({key:'III|anomaly:4',factory:api=>{
  const e=api.catalog('III').find(x=>x.id==='anomaly:4'),title=e.title,n=k=>api.tex(t(k));
  const name=api.tex(title),rule=name+'_{'+n('SN_CHALLENGE_PARAMETER')+'}',reward=name+'_{'+n('SN_ANOMALY_REWARD')+'}';
  const orbit=ref=>ref(n('SN_ORBIT_PRODUCTION_MULTIPLIER'),api.ref('combined|term:orbit-multiplier'))+'_{'+n('OR_ORBIT_SHORT')+'}';
  const energy=ref=>ref(n('OR_TOTAL_MULTIPLIER'),api.ref('combined|term:total'))+'_{'+api.tex(orbitName(0))+'}';
  return {...api.item({era:'III',group:'anomaly:4',title,category:e.category,get:()=>[
   api.equationBlock({title,lines:[
    rule+'=0.75',api.semantic(ref=>orbit(ref)+'\\mapsto ('+orbit(ref)+')^{'+rule+'}'),
    reward+'=1.05',api.semantic(ref=>energy(ref)+'\\mapsto ('+energy(ref)+')^{'+reward+'}')
   ]}),
   api.references(t('SN_CHALLENGE_TARGET_ENERGY'),[api.ref('combined|challenge:goal')])
  ]}),locate:e.locate};
 }});
}

for(const exp of SupernovaModel.milestones)register('III','milestone-'+exp);
for(const symbol of ['Nh','Fl','Mc','Lv','Ts','Og']){
 register('VIII','heavy:'+symbol,{showDescription:true});
 R.registerAlias({key:'III|element:'+symbol,target:'VIII|heavy:'+symbol});
}

// IV trials author their semantic operand links at the source.
for(let i=0;i<5;i++){
 const group='item:trial:'+i,key='IV|'+group;
 R.registerDefinition({key,factory:api=>{
  const e=api.catalog('IV').find(x=>x.id===group),title=e.title,category=e.category;
  return {...api.item({era:'IV',group,title,category,get:()=>{
   const lines=OGBlackholeFormulas.trialEquations(i).filter(build=>prepare(build(value=>value),true)!=null).map(build=>api.semantic(ref=>build((value,key)=>ref(value,api.ref(key)))));
   const rec=OGBlackholeFormulas.trialRecommendation(i);
   return [api.equationBlock({title,lines}),api.equationBlock({title:rec.title,sectionLabel:rec.mainSectionLabel,lines:rec.lines,showDescription:false})];
  }}),locate:e.locate};
 }});
}

// Remaining locatable items: all use the same item contract. A pre-existing
// canonical effect registration takes precedence over a plain item provider.
const existing=new Set(R.definitionSpecs().map(d=>d.key));
for(const [era,entries] of [
 ['IV',ogBlackholeFormulaGroups()],
 ['V',OGGenesisFormulas.groups()],
 ...['VI','VII','IX','X'].map(era=>[era,OGCombinedFormulas.eraGroups(era)])
]){
 for(const e of entries){
  if(!e.category||['OF_MENU_COMMON','LATE_COMMON_MECHANICS','FV_MECHANISM'].includes(e.category))continue;
  if(existing.has(era+'|'+e.id))continue;
  register(era,e.id,era==='IV'&&e.id.startsWith('item:trial:')?{hideRelated:true}:{});
 }
}
})();

;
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

;
/* Source: og_data originAutoNodes, originTreeNodes, laws, heat.lawCostMul; OGEngine availability / cost functions. */
globalThis.OGSourceLateCosts=Object.freeze({"LATE_INHERIT_0":{"cost":5,"currency":"LATE_ORIGIN","requires":[],"genesis":5},"LATE_INHERIT_1":{"cost":10,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_0"],"genesis":7},"LATE_INHERIT_2":{"cost":20,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_0"],"genesis":10},"LATE_INHERIT_3":{"cost":30,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_0"],"genesis":14},"LATE_INHERIT_4":{"cost":40,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_1","LATE_INHERIT_2","LATE_INHERIT_3"],"genesis":20},"LATE_INHERIT_5":{"cost":1,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_6":{"cost":2,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_7":{"cost":4,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_8":{"cost":15,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_9":{"cost":20,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_7"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_10":{"cost":40,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_9","LATE_INHERIT_8"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_INHERIT_11":{"cost":100,"currency":"LATE_ORIGIN","requires":["LATE_INHERIT_10"],"genesis":20,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_0":{"cost":1,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_1":{"cost":3,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_0"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_2":{"cost":6,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_1"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_3":{"cost":10,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_2"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_4":{"cost":20,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_3"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_5":{"cost":35,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_4"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_6":{"cost":60,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_5"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_7":{"cost":100,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_6"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_8":{"cost":200,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_7"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_9":{"cost":400,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_8"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_10":{"cost":800,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_9"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_ACCEL_11":{"cost":1500,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_10"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_0":{"cost":2,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_1":{"cost":6,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_0"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_2":{"cost":12,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_1"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_3":{"cost":25,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_2"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_4":{"cost":50,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_3"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_5":{"cost":100,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_4"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_6":{"cost":200,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_5"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_7":{"cost":400,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_6"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_8":{"cost":800,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_7"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_EXPLORE_9":{"cost":1500,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_8"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_REPEAT_A":{"cost":100,"currency":"LATE_ORIGIN","requires":["LATE_ACCEL_6"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1.8},"LATE_REPEAT_B":{"cost":300,"currency":"LATE_ORIGIN","requires":["LATE_EXPLORE_4"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":2.5},"SOURCE_MULTIVERSE_GATE":{"cost":5,"currency":"SOURCE_SHARDS","requires":[],"genesis":0,"freeze":0,"own16":false,"multiverse":true,"ratio":1},"LATE_MULTI_0":{"cost":60,"currency":"SOURCE_SHARDS","requires":["SOURCE_MULTIVERSE_GATE"],"genesis":0,"freeze":0,"own16":false,"multiverse":true,"ratio":1},"LATE_MULTI_1":{"cost":100,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_0"],"genesis":0,"freeze":0,"own16":false,"multiverse":true,"ratio":1},"LATE_MULTI_2":{"cost":70,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_1"],"genesis":0,"freeze":0,"own16":true,"multiverse":true,"ratio":1},"LATE_MULTI_3":{"cost":200,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_2"],"genesis":0,"freeze":0,"own16":true,"multiverse":true,"ratio":1},"LATE_MULTI_4":{"cost":80,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_2"],"genesis":0,"freeze":0,"own16":true,"multiverse":true,"ratio":1},"LATE_MULTI_5":{"cost":90,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_4"],"genesis":0,"freeze":0,"own16":true,"multiverse":true,"ratio":1},"LATE_MULTI_6":{"cost":100,"currency":"SOURCE_SHARDS","requires":["LATE_MULTI_5"],"genesis":0,"freeze":0,"own16":true,"multiverse":true,"ratio":1},"LATE_END_0":{"cost":500,"currency":"LATE_ORIGIN","requires":[],"genesis":0,"freeze":1,"own16":false,"multiverse":false,"ratio":1},"LATE_END_1":{"cost":3000,"currency":"LATE_ORIGIN","requires":["LATE_END_0"],"genesis":0,"freeze":0,"own16":false,"multiverse":false,"ratio":1},"LATE_LAW_0":{"cost":4,"currency":"LATE_HEAT","requires":[],"crown":0},"LATE_LAW_6":{"cost":4,"currency":"LATE_HEAT","requires":[],"crown":0},"LATE_LAW_1":{"cost":8,"currency":"LATE_HEAT","requires":["LATE_LAW_0"],"crown":0},"LATE_LAW_7":{"cost":13,"currency":"LATE_HEAT","requires":["LATE_LAW_6"],"crown":0},"LATE_LAW_2":{"cost":2,"currency":"LATE_HEAT","requires":["LATE_LAW_1"],"crown":0},"LATE_LAW_8":{"cost":13,"currency":"LATE_HEAT","requires":["LATE_LAW_7"],"crown":0},"LATE_LAW_3":{"cost":22,"currency":"LATE_HEAT","requires":["LATE_LAW_2"],"crown":0},"LATE_LAW_9":{"cost":37,"currency":"LATE_HEAT","requires":["LATE_LAW_8"],"crown":0},"LATE_LAW_4":{"cost":41,"currency":"LATE_HEAT","requires":["LATE_LAW_3"],"crown":0},"LATE_LAW_10":{"cost":41,"currency":"LATE_HEAT","requires":["LATE_LAW_9"],"crown":0},"LATE_LAW_5":{"cost":15,"currency":"LATE_HEAT","requires":["LATE_LAW_4"],"crown":0},"LATE_LAW_11":{"cost":22,"currency":"LATE_HEAT","requires":["LATE_LAW_10","LATE_LAW_5"],"crown":0},"LATE_REBIRTH_0":{"cost":1287,"currency":"LATE_HEAT","requires":["LATE_LAW_5","LATE_LAW_11"],"crown":1},"LATE_REBIRTH_1":{"cost":1287,"currency":"LATE_HEAT","requires":["LATE_REBIRTH_0"],"crown":2},"LATE_REBIRTH_2":{"cost":1287,"currency":"LATE_HEAT","requires":["LATE_REBIRTH_1"],"crown":3}});

;
/* Shared reference-panel prefab for the existing late-era palette. */
(function(){
'use strict';
function el(tag,cls,parent,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;parent?.append(e);return e}
function label(p,key,tag='span',cls=''){const e=el(tag,cls,p,t(key));e.dataset.i=key;return e}
function btn(p,key,fn,cls=''){const e=label(p,key,'button',cls);e.type='button';e.onclick=fn;return e}
function row(p,key,v){const r=el('div','cw-data-row',p);label(r,key);el('strong','',r,v);return r}
const panel=p=>el('section','late-detail cw-panel',p);
function header(p,kicker,key){const h=el('header','late-panel-head',p);el('span','late-kicker',h,kicker);label(h,key,'h2');return h}
function card(p,kicker,key,extra=''){const c=el('section','late-panel'+(extra?' '+extra:''),p);header(c,kicker,key);return c}
function analysisHeading(p,key){const h=el('div','og-analysis-heading',p);label(h,'CONTROL_ANALYSIS_TOOLS','span','og-analysis-kicker');const title=label(h,key,'h2');return {heading:h,title}}

function tabs(p,extra=''){const bar=el('div','late-tabs'+(extra?' '+extra:''),p);bar.setAttribute('role','tablist');return bar}
globalThis.OGReferencePanel=Object.freeze({el,label,btn,row,panel,header,card,analysisHeading,tabs});
})();

;
/* V–VII preview UI. Read-only presentation; no effects applied to I–IV.
 * Never hydrate actual simulation state from late-game recording examples.
 * Numeric data and rules will move into dedicated model modules when validated. */
(function(){
'use strict';
const $=id=>document.getElementById(id),key=(group,i)=>'LATE_'+group+'_'+i;
function node(tag,cls,parent,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(parent)parent.append(e);return e}
function formulaClick(e,p,g){e.tabIndex=0;e.setAttribute('role','button');const action=()=>globalThis.OGFormulaPrefab?.selectCurrent(p,g);e.addEventListener('click',action);e.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();action()}})}
function label(parent,k,tag='span',cls=''){const e=node(tag,cls,parent,t(k));e.dataset.i=k;return e}
function metric(parent,k,value='—'){const e=node('div','late-metric',parent);label(e,k);return node('strong','late-value',e,value)}
function panel(parent,k){const e=node('section','late-panel',parent);e.id=parent.id+'-'+k.toLowerCase();label(e,k,'h2');return e}
function note(parent,k){return label(parent,k,'p','late-note')}
function group(parent,k){return label(parent,k,'h3','late-group-title')}
// Stable route names for each independently visible tab group.
const lateTabRoutes={
 LATE_INHERIT:{prefix:'origin-tree',ids:['inherit','acceleration','exploration','repeat','end'],jump:true},
 LATE_NEXT_UNIVERSE:{prefix:'universe',ids:['next','current','constants','tree','primordial'],primary:true},
 LATE_CATALOG:{prefix:'observatory',ids:['catalog','probe'],jump:true},
 LATE_FREEZE:{prefix:'console',ids:['freeze','laws','history'],primary:true},
 LATE_FREEZE_TAB_OPTIMAL:{prefix:'calculator',ids:['optimal','high'],jump:true}
};
function tabs(parent,items){
 const bar=OGReferencePanel.tabs(parent),content=node('div','late-tab-content',parent),panes=[];
 const spec=lateTabRoutes[items[0][0]],view=parent.closest('[data-view]')?.dataset.view;
 items.forEach(([k,build],i)=>{
  const btn=node('button','',bar);label(btn,k);btn.type='button';btn.role='tab';
  const pane=node('div','late-tab-pane',content);pane.id=parent.id+'-pane-'+i;pane.role='tabpanel';
  btn.setAttribute('aria-controls',pane.id);pane.hidden=i!==0;btn.setAttribute('aria-selected',String(i===0));
  btn.addEventListener('click',()=>{
   for(const [b,p] of panes){p.hidden=p!==pane;b.setAttribute('aria-selected',String(p===pane))}
   if(spec&&view)OGPageRoute.changed(view,spec.prefix);
  });
  panes.push([btn,pane]);build(pane);
 });
 if(spec&&view)OGPageRoute.register(view,spec.prefix,{primary:!!spec.primary,
  read:()=>[spec.ids[panes.findIndex(([,p])=>!p.hidden)]],
  apply:parts=>{const i=spec.ids.indexOf(parts[0]);if(parts.length!==1||i<0||!panes[i])return false;panes[i][0].click();return true},
  anchor:spec.jump?()=>spec.prefix==='calculator'?document.getElementById('freezeOptimalTitle').closest('.og-analysis-heading'):parent.closest('.late-panel'):null});
 return content;
}
function list(parent,items,{grid=false,onSelect=null,onDetail=null}={}){const box=node('div','late-inspect-layout',parent),left=node('div',grid?'late-node-grid':'late-node-list',box),right=node('div','late-detail',box);let selected=-1;
 function pick(i){selected=i;right.replaceChildren();const [k,eff,raw]=items[i];label(right,k,'h3');if(eff)label(right,eff,'p');else if(raw)node('p','',right,raw);else node('p','late-note',right,'—');for(const [j,b] of [...left.children].entries())b.setAttribute('aria-pressed',String(i===j));sourceCost(right,k,{showCost:k!=='LATE_REPEAT_A'&&k!=='LATE_REPEAT_B'});onDetail?.(right,i)}
 items.forEach(([k,eff,raw],i)=>{const b=node('button','late-node',left);b.type='button';b.setAttribute('aria-pressed','false');label(b,k,'strong');if(eff)label(b,eff,'small');else if(raw)node('small','',b,raw);b.onclick=()=>{pick(i);onSelect?.(i)}});
 if(items.length)pick(0);else node('p','late-note',right,'—');
 // The details are dynamic and must follow the active locale.
 document.addEventListener('og:language',()=>{if(selected>=0)pick(selected)});return box}
// Price and unlock conditions from the actual game configuration, not recording estimates.
function sourceCost(parent,k,{showCost=true,requirementKey='LATE_PURCHASE_REQUIREMENT'}={}){const r=globalThis.OGSourceLateCosts?.[k];if(!r)return;
 const add=(title,value)=>{const line=node('div','late-rule-line',parent);label(line,title);node('b','',line,value)};
 if(showCost){const line=node('div','late-rule-line',parent);label(line,'LATE_COST');const b=node('b','og-resource-value',line,r.cost.toLocaleString('en-US'));b.dataset.resource=({LATE_ORIGIN:'origin',SOURCE_SHARDS:'shards',LATE_HEAT:'heat'})[r.currency];b.dataset.resourceLabel=r.currency;b.title=t(r.currency);b.setAttribute('aria-label',t(r.currency)+' '+b.textContent);}
 const prerequisites=[...(r.requires||[])];
 if(r.multiverse&&k!=='SOURCE_MULTIVERSE_GATE'&&!prerequisites.includes('SOURCE_MULTIVERSE_GATE'))prerequisites.push('SOURCE_MULTIVERSE_GATE');
 if(prerequisites.length)add(requirementKey,prerequisites.map(x=>t(x)).join(' / '));
 if(r.genesis)add('LATE_GENESIS_COUNT','≥ '+r.genesis);
 if(r.freeze)add('LATE_FREEZE_COUNT','≥ '+r.freeze);
 if(r.own16)add('LATE_CONST_COUNT','≥ 16');
 if(r.crown)add(requirementKey,t('SOURCE_CROWN_READY',{NUMBER:['①','②','③'][r.crown-1]??r.crown}));
}
function rows(g,n){return Array.from({length:n},(_,i)=>[key(g,i),hasTranslation('LATE_E_'+g+'_'+i)?'LATE_E_'+g+'_'+i:null])}
const count=(parent,k,n)=>metric(parent,k,'— / '+n);
const countPlain=(parent,k)=>metric(parent,k);
function shell(id){return $(id)}
function unknown(parent,k){const e=node('div','late-empty',parent);note(e,k);return e}
function disabled(parent,k){const b=label(parent,k,'button','late-action');b.type='button';b.disabled=true;return b}
function prestige(parent,k,resource){return OGPrestigeAction.mount(parent,{classes:'late-action',title:k,resource,reward:'+0',disabled:true,translate:t})}
function stats(parent,keys){const g=node('div','late-stats',parent);for(const k of keys)metric(g,k);return g}
function dial(parent,k){const box=node('div','late-dial',parent);const core=node('div','late-dial-core',box);node('strong','',core,'—');label(core,k);return box}
function progress(parent,k){label(parent,k,'div','late-progress-label');const bar=node('div','late-progress',parent);node('i','',bar);return bar}
const D=OGLateEraData;
const rewardPrefix=kind=>kind==='CONST'?'DB_CONSTANT':'DB_PAIR_CONSTANT';
function rewardCard(parent,kind,i,{detail=false,members=false}={}){
 const pre=rewardPrefix(kind),c=node('div','late-reward-card',parent);
 const item=dbConstant(pre,i,true,true),color=kind==='CONST'?dbColors[i]:dbPairColors[i];
 c.dataset.rewardKind=kind;c.style.setProperty('--reward-accent',color);
 const [a,b]=kind==='COMBO'?D.comboPairs[i]:[i,i];
 // One source of truth for reward accents and the two endpoints of every pair.
 for(const e of [parent,c]){e.style.setProperty('--reward-a',dbColors[a]);e.style.setProperty('--reward-b',dbColors[b]);e.style.setProperty('--reward-accent',color);}
 parent.dataset.rewardTheme=kind;
 const top=node('div','late-reward-top',c);
 node('span','late-reward-symbol',top,item[0]);
 const info=node('div','late-reward-name',top);
 node('strong','late-reward-constant-name',info,item[1]);
 if(members){
  const sources=node('div','late-reward-sources',top);
  if(kind==='COMBO')node('strong','late-pair-name',info,debuffName(8+i));
  const badges=node('div','late-reward-source-badges',sources);
  for(const j of kind==='COMBO'?D.comboPairs[i]:[i])distortionBadge(badges,j);
 }
 const body=node('div','late-reward-body',c);
 const effect=(name,value)=>{
  const row=node('div','late-reward-main',body);
  node('span','late-reward-effect-label',row,name);
  node('strong','late-reward-effect-value',row,value);
 };
 if(kind==='CONST'){
  const main=OGUniverseConstants.effect(i,true,true);
  const keys=['allOrbit','energy','orbitSpeed','dust','nova','dark','syzygy','origin'];
  effect(t('LATE_RELIC_EFFECT_'+keys[i]),'×'+OGUniverseConstants.format(main.main));
  const req=node('div','late-reward-requirement',body);label(req,'LATE_REQUIREMENT');node('strong','',req,'×0.98');
  if(detail){
   const base=node('div','late-reward-base',body);label(base,'LATE_CONST_BASE');node('strong','',base,'×'+OGUniverseConstants.format(OGUniverseConstants.base[i]));
   const amp=node('div','late-reward-base',body);label(amp,'LATE_CONST_BOTH');node('strong','',amp,'^3');
  }
 }else{
  // Preserve the localized effect label and separate only its numerical value.
  const match=item[2].match(/^(.*?)\s*([+×−-]\s*\d[^\n]*)$/u);
  effect(match?match[1].trim():item[2],match?match[2]:'');
 }
 return c;
}
function distortionBadge(parent,i){
 const c=node('span','late-dist-badge',parent);c.innerHTML=dbBadge(i);return c;
}
function pairBadges(parent,i){
 const pair=node('div','late-combo-pair late-named-pair',parent);
 node('strong','late-pair-name',pair,debuffName(8+i));
 const members=node('div','late-pair-members',pair);
 for(const j of D.comboPairs[i])distortionBadge(members,j);
 return pair;
}
function currentDistortionEffect(parent,i,lv){
 const h=node('div','late-dist-current-head late-reward-top',parent);
 const name=node('div','late-dist-current-name',h);
 const glyph=node('span','late-dist-current-glyph late-reward-symbol',name,dbGlyphs[i]);glyph.setAttribute('aria-hidden','true');
 node('strong','',name,debuffName(i));node('span','late-dist-current-level',h,'Lv '+lv);
 const body=node('div','late-reward-body late-dist-effect-body',parent);
 const effect=node('div','late-dist-current-effect late-reward-main',body);
 if(lv>0){
  const text=dbLevelRule(i,lang,lv),match=text.match(/^(.*?)\s*([+×^−-]\s*\d[^\n]*)$/u);
  node('span','late-reward-effect-label',effect,match?match[1].trim():text);
  if(match)node('strong','late-reward-effect-value',effect,match[2]);
 }else label(effect,'LATE_NO_ACTIVE_DISTORTION');

}

function header(p,kicker,key){return OGReferencePanel.header(p,kicker,key)}
function bar(parent,k){const e=node('div','late-progress-meta',parent);label(e,k);node('strong','',e,'—');const track=node('div','late-progress',parent);node('i','',track);return track}
function status(parent,k,value='—'){const e=node('div','late-status',parent);label(e,k);node('strong','',e,value);return e}
function actions(parent,keys){const a=node('div','late-actions',parent);keys.forEach(k=>disabled(a,k));return a}
function titleless(parent,k,cls=''){const p=panel(parent,k);p.firstElementChild.remove();if(cls)p.classList.add(cls);return p}
function strip(parent,fields){const p=node('div','late-inline-stats',parent);for(const [k,v] of fields)status(p,k,v);return p}
function blankLine(p,k){const a=node('div','late-rule-line',p);label(a,k);node('b','',a,'—');return a}
function textCard(parent,k,eff,cls=''){const c=node('div','late-detail '+cls,parent);label(c,k,'h3');if(eff)label(c,eff,'p');else node('p','late-note',c,'—');return c}
const V=shell('lateV');
const genesis=titleless(V,'LATE_GENESIS','late-genesis-panel');header(genesis,'01 / V','LATE_GENESIS');
const g=node('div','late-genesis-main',genesis),d=dial(g,'LATE_PROGRESS');
const originGlyph=d.querySelector('strong');originGlyph.textContent='';originGlyph.className='og-resource-icon';originGlyph.dataset.resource='origin';originGlyph.setAttribute('aria-hidden','true');d.querySelector('span').remove();d.classList.add('late-genesis-progress-dial');d.setAttribute('role','progressbar');d.setAttribute('aria-valuemin','0');d.setAttribute('aria-valuemax','100');
const detail=node('div','late-genesis-info',g);
const genesisTop=node('div','late-genesis-top',detail);
const genesisSlot=node('div','late-genesis-reset-slot',detail),genesisPending=node('div','late-genesis-pending',genesisSlot);
const genesisProgress=bar(genesisPending,'LATE_PROGRESS'),genesisProgressText=genesisProgress.previousElementSibling.querySelector('strong');genesisProgress.setAttribute('role','progressbar');genesisProgress.setAttribute('aria-valuemin','0');genesisProgress.setAttribute('aria-valuemax','100');
label(genesisPending,'LATE_GENESIS_FLAVOR','p','late-genesis-flavor');
const genesisReady=node('div','late-genesis-ready',genesisSlot);const genesisReadyLabel=label(genesisReady,'LATE_GENESIS_READY','div','late-progress-meta');
const genesisAction=prestige(genesisReady,'LATE_GENESIS','origin');genesisAction.button.onclick=()=>globalThis.ogNovaControls?.branch({kind:'genesis'});
const genesisMeta=node('div','late-genesis-meta',genesisTop);
const genesisAge=blankLine(genesisMeta,'SN_NOVA_AGE').querySelector('b');
const genesisCondition=strip(genesisMeta,[['LATE_RUNG','0'],['LATE_REQUIREMENT','—']]);const genesisConditionValues=genesisCondition.querySelectorAll('strong');
genesisCondition.children[1].tabIndex=0;genesisCondition.children[1].setAttribute('role','button');const showMechanics=()=>{OGGenesisFormulas.setMechanics();OGFormulaPrefab.selectCurrent('V')};genesisCondition.children[1].onclick=showMechanics;genesisCondition.children[1].onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showMechanics()}};
const bonus=node('div','late-bonus-table',detail),bonusValues=[];
for(const k of ['LATE_CURRENT_BONUS','LATE_NEXT_BONUS']){const row=node('div','late-bonus-row',bonus);label(row,k,'strong');bonusValues.push([blankLine(row,'LATE_OUTPUT').querySelector('b'),blankLine(row,'LATE_FLOW').querySelector('b')]);row.tabIndex=0;row.setAttribute('role','button');const choose=()=>{OGGenesisFormulas.setBonus();OGFormulaPrefab.selectCurrent('V')};row.onclick=choose;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}}}

const genesisFooter=node('div','late-genesis-footer',detail);const genesisWallet=node('div','late-genesis-wallet',genesisFooter);label(genesisWallet,'LATE_ORIGIN');const genesisBalance=node('strong','og-resource-value',genesisWallet,'0');genesisBalance.dataset.resource='origin';const genesisCount=blankLine(genesisFooter,'LATE_GENESIS_COUNT').querySelector('b');
const genesisOriginNote=label(detail,'LATE_ORIGIN_NOTE','p','late-note late-origin-note');
const origin=titleless(V,'LATE_ORIGIN_TREE','late-tree-panel');header(origin,'02 / V','LATE_ORIGIN_TREE');

const sub=node('div','late-inner',origin);sub.id='late-origin-tree';
const treeGroups=['INHERIT','ACCEL','EXPLORE','REPEAT','END'];
let repeatUI=null;
function treeSelect(g,i){OGGenesisFormulas.setTree(g,i);OGFormulaPrefab.selectCurrent('V')}
tabs(sub,[
 ['LATE_INHERIT',q=>list(q,rows('INHERIT',12),{onSelect:i=>treeSelect('INHERIT',i)})],
 ['LATE_ACCEL',q=>list(q,rows('ACCEL',12),{onSelect:i=>treeSelect('ACCEL',i)})],
 ['LATE_EXPLORE',q=>list(q,rows('EXPLORE',10),{onSelect:i=>treeSelect('EXPLORE',i)})],
 ['LATE_REPEAT',q=>{
 const R=OGOriginRepeat,W=OGWide;let selected=0,detailFields=null;
 const get=()=>{const f=globalThis.OGSimulationSession?.frame(),state=globalThis.OGSimulationSession?.state()||{};return {available:!!f?.genesis,balance:f?.genesis?.origin??0,levels:f?.genesis?.repeat??[0,0],enabled:!!f?.genesis&&!!state.started&&globalThis.ogSimulationMode!=='case'&&!globalThis.ogOrbitalSession}};
 const fmt=v=>W.formatSimulationValue(v,lang);
 const purchase=(index)=>{const {balance,levels,enabled}=get();if(!enabled)return;const can=index==null?levels.some((v,i)=>W.cmp(balance,R.nextCost(i,v))>=0):W.cmp(balance,R.nextCost(index,levels[index]))>=0;if(can)globalThis.ogNovaControls?.branch(index==null?{kind:'originRepeat'}:{kind:'originRepeat',index})};
 const box=list(q,[['LATE_REPEAT_A','LATE_E_REPEAT_A'],['LATE_REPEAT_B','LATE_E_REPEAT_B']],{onSelect:i=>treeSelect('REPEAT',i),onDetail:(right,i)=>{
  selected=i;
  const lv=node('p','late-note',right),effect=blankLine(right,'LATE_REPEAT_NEXT_EFFECT').querySelector('b');
  const cost=blankLine(right,'LATE_COST').querySelector('b');cost.classList.add('og-resource-value');cost.dataset.resource='origin';
  const acquire=label(right,'LATE_ACQUIRE','button','late-action');acquire.type='button';acquire.onclick=()=>purchase(i);
  detailFields={lv,effect,cost,acquire};if(repeatUI)repeatUI.paint();
 }});
 box.classList.add('late-repeat-layout');
 const left=box.firstElementChild,buttons=[...left.children],fields=buttons.map((b,i)=>{
  b.dataset.originRepeat=i;const rhs=node('span','late-node-values',b),cost=node('strong','og-resource-value',rhs);cost.dataset.resource='origin';const lv=node('small','',rhs);b.ondblclick=()=>purchase(i);return {cost,lv}
 });
 const batch=node('div','late-detail',left),availability=label(batch,'LATE_REPEAT_UNAVAILABLE','p','late-note'),summary=node('div','late-rule-line',batch);label(summary,'LATE_REPEAT_AVAILABLE');const number=node('b','',summary);
 const all=label(batch,'LATE_BUY_ALL','button','late-action');all.type='button';all.onclick=()=>purchase();
 const autoRow=node('div','og-auto-box',batch),head=node('div','og-auto-head',autoRow);label(head,'LATE_AUTO_REPEAT','strong');const controls=node('div','og-auto-control',head),toggle=node('button','og-auto-switch',controls);toggle.type='button';toggle.dataset.originRepeatAuto='';node('span','og-switch-indicator',toggle);toggle.onclick=()=>{globalThis.ogSetGenesisAuto?.('repeat',!globalThis.ogGenesisAutoState?.('repeat'));paint()};label(autoRow,'LATE_REPEAT_AUTO_DESC','small');
 let lastKey=null;
 function paint(){
  const {balance,levels,enabled,available:modeled}=get(),auto=!!globalThis.ogGenesisAutoState?.('repeat');
  const k=JSON.stringify([lang,String(balance),levels.map(String),enabled,modeled,auto,selected]);if(lastKey===k&&detailFields?.lv.textContent)return;lastKey=k;
  availability.hidden=modeled;const prices=levels.map((v,i)=>R.nextCost(i,v)),available=prices.map(v=>modeled&&W.cmp(balance,v)>=0);
  fields.forEach((f,i)=>{f.cost.textContent=modeled?fmt(prices[i]):'—';f.lv.textContent=modeled?'Lv '+levels[i]:'Lv —';buttons[i].classList.toggle('is-affordable',enabled&&available[i])});
  const total=W.intAdd(levels[0],levels[1]);const tab=sub.querySelectorAll('.late-tabs button')[3];if(tab){let lv=tab.querySelector('.late-repeat-tab-level');if(!lv)lv=node('small','late-repeat-tab-level',tab);lv.textContent=modeled?'Lv '+total:'Lv —'}
  if(detailFields){const i=selected,next=W.intAdd(levels[i],1);detailFields.lv.textContent=modeled?'Lv '+levels[i]+' → '+next+' · '+t(available[i]?'LATE_REPEAT_AFFORDABLE':'LATE_REPEAT_INSUFFICIENT'):t('LATE_REPEAT_UNAVAILABLE');detailFields.effect.textContent=modeled?'×'+fmt(R.bonus(i,levels[i]))+' → ×'+fmt(R.bonus(i,next)):'—';detailFields.cost.textContent=modeled?fmt(prices[i]):'—';detailFields.acquire.disabled=!enabled||!available[i]}
  all.disabled=!enabled||!available.some(Boolean);number.textContent=modeled?'0':'—';
  if(available.some(Boolean)){const preview=R.buyCheapest(balance,levels);number.textContent=String(W.add(W.sub(preview.levels[0],levels[0]),W.sub(preview.levels[1],levels[1])))}
  toggle.setAttribute('aria-pressed',String(auto));toggle.setAttribute('aria-label',t('LATE_AUTO_REPEAT'));toggle.disabled=globalThis.ogSimulationMode==='case';
 }
 repeatUI={paint:()=>{lastKey=null;paint()},update:paint};document.addEventListener('og:genesis-auto',paint);paint();
 }],
 ['LATE_END',q=>list(q,rows('END',2),{onSelect:i=>treeSelect('END',i)})]
]);
globalThis.ogInspectOriginTree=id=>{const [g,i]=String(id).split(':');const j=treeGroups.indexOf(g);if(j<0)return;document.querySelector('[data-view-target=genesis]').click();sub.querySelectorAll('.late-tabs button')[j].click();const b=sub.querySelectorAll('.late-tab-pane')[j].querySelectorAll('.late-node')[Number(i)];b?.click();b?.scrollIntoView({block:'nearest'})};

const relic=titleless(V,'LATE_RELIC_EFFECTS','late-relic-panel');header(relic,'03 / V','LATE_RELIC_EFFECTS');OGPageRoute.section('genesis','relics',()=>relic);
const relicInfo=node('div','late-detail late-relic-mechanism',relic);group(relicInfo,'LATE_RELIC_ALTAR');note(relicInfo,'SOURCE_RELIC_DELIVERY_RULE');note(relicInfo,'SOURCE_RELIC_SELECTION_RULE');formulaClick(relicInfo,'combined','relic-mechanism');
const relicControl=node('label','late-relic-slider',relic);
label(relicControl,'LATE_RELIC_LEVEL');const relicRange=node('input','',relicControl);relicRange.type='range';relicRange.min='1';relicRange.max='20';relicRange.step='1';relicRange.id='lateRelicLevel';relicRange.value='12';
const relicLevel=node('strong','',relicControl,'Lv 12');
const relicLegend=node('div','late-rarity-legend late-relic-legend',relic);
const relicRarityKey=r=>r>=2?'LATE_RARITY_3':r===1?'LATE_RARITY_2':'LATE_RARITY_0';
for(const r of [0,1,3]){const item=node('span','',relicLegend);node('i','late-rarity rarity-'+r,item);label(item,relicRarityKey(r))}
const relicRender=[],relicSelect=[];
const relicPage=p=>{
 const sets=node('div','late-relic-sets',p),buttons=[],values=[],levels=[];let selected=0;
 function draw(){const lv=+relicRange.value;buttons.forEach(({b,i})=>{b.setAttribute('aria-pressed',String(selected===i));const dot=b.querySelector('[data-rarity-label]');if(dot)dot.title=t(dot.dataset.rarityLabel)});values.forEach(({e,i})=>e.textContent=OGRelicEffects.display(D.relics[i],lv,2));levels.forEach(e=>e.textContent=' Lv '+lv);sets.querySelectorAll('[data-relic-scope]').forEach(e=>e.textContent=OGRelicEffects.orbitScope(+e.dataset.relicScope).map(orbitName).join(' · ')+' '+t('LATE_RELIC_EFFECT_orbit'))}
 function pick(i=selected){selected=i;sets.querySelectorAll('.late-relic-set-pick').forEach(b=>b.setAttribute('aria-pressed','false'));OGGenesisFormulas.setSelection(i,+relicRange.value);OGFormulaPrefab.selectCurrent('V');draw()}
 for(let set=0;set<8;set++){
  const group=node('section','late-relic-set',sets);group.dataset.relicSet=set;
  const heading=node('div','late-relic-set-title',group);const setButton=label(heading,'LATE_RELIC_SET_'+set,'button','late-relic-set-pick');setButton.type='button';setButton.dataset.setSelect=set;setButton.setAttribute('aria-pressed','false');setButton.onclick=()=>{selected=-1;sets.querySelectorAll('.late-relic-set-pick').forEach(b=>b.setAttribute('aria-pressed',String(b===setButton)));OGGenesisFormulas.setSet(set);OGFormulaPrefab.selectCurrent('V');draw()};
  const grid=node('div','late-relic-grid',group);
  // Original bookshelf: blue/blue/yellow above white/white/white.
  for(const j of [3,4,5,0,1,2]){
   const i=set*6+j,item=D.relics[i],b=node('button','late-relic-item',grid);b.type='button';b.dataset.relic=i;
   const title=node('div','late-relic-title',b);const dot=node('i','late-rarity rarity-'+D.relicRarity[i],title);dot.title=t(relicRarityKey(D.relicRarity[i]));dot.dataset.rarityLabel=relicRarityKey(D.relicRarity[i]);label(title,'LATE_RELIC_'+i);levels.push(node('span','late-relic-lv',title));
   const effect=node('span','late-relic-effect',b);const scope=OGRelicEffects.orbitScope(i);if(scope){const scoped=node('span','',effect);const updateScope=()=>scoped.textContent=scope.map(orbitName).join(' · ')+' '+t('LATE_RELIC_EFFECT_orbit');updateScope();scoped.dataset.relicScope=i;}else label(effect,'LATE_RELIC_EFFECT_'+item[0]);values.push({e:node('strong','late-relic-number',effect),i});b.onclick=()=>pick(i);buttons.push({b,i})
  }
  const rewards=node('div','late-relic-set-rewards',group);
  D.relicSetRewards[set].forEach(([effect,display],j)=>{const row=node('button','late-relic-set-reward',rewards);row.type='button';row.dataset.setPieces=(j+1)*2;const title=node('span','late-set-pieces',row);node('span','',title,String((j+1)*2));label(title,'LATE_RELIC_SET_PIECES');node('span','',row,' · ');label(row,'LATE_RELIC_EFFECT_'+effect);node('strong','',row,' '+display);row.onclick=()=>setButton.click()})
 }
 relicRender.push(draw);relicSelect.push(pick);draw();document.addEventListener('og:language',draw);
};
relicPage(relic);
relicRange.addEventListener('input',()=>{relicLevel.textContent='Lv '+relicRange.value;relicRender.forEach(f=>f());updateResources()});
globalThis.ogInspectRelic=i=>{if(!Number.isInteger(i)||i<0||i>=48)return;document.querySelector('[data-view-target=genesis]').click();relicSelect[0](i);relic.querySelector('[data-relic="'+i+'"]').scrollIntoView({block:'nearest'})};
globalThis.ogInspectRelicSet=i=>{document.querySelector('[data-view-target=genesis]').click();const b=relic.querySelector('[data-set-select="'+i+'"]');b?.click();b?.scrollIntoView({block:'nearest'})};
const VI=shell('lateVI');
const multi=titleless(VI,'LATE_MULTI','late-multi-panel');header(multi,'01 / VI','LATE_MULTI_CONSOLE');

tabs(multi,[
 ['LATE_NEXT_UNIVERSE',p=>{
  const S=OGMultiverseSelection,draft=OGDistortionDraft;let {levels,power}=draft.snapshot();
  const box=node('div','late-inspect-layout late-distortion-layout',p),left=node('div','late-distortions',box),right=node('div','late-detail late-dist-detail',box);let selected=0;
  const buttons=[],controls=[];
  const slots=node('div','late-inline-stats late-slot-status',left),slotValue=node('div','late-status',slots);label(slotValue,'LATE_SLOTS');const slotNumber=node('strong','',slotValue);
  right.classList.add('late-draft-viewport');const scroll=node('div','late-draft-scroll',right);const effectsHost=node('div','late-draft-effects',scroll),rewards=node('div','late-draft-rewards',scroll);
  const footer=node('div','late-panel-footer late-dist-summary',p);
  const totals=node('div','late-dist-summary-grid',footer);
  const head=node('div','late-dist-summary-caption',totals);
  const selectedCount=node('span','',head),powerSource=node('small','late-dist-power-source',head);
  const cells=[];
  function summaryMetric(k){const cell=node('div','late-dist-summary-metric',totals);label(cell,k,'span');const value=node('strong','',cell);cells.push(value);return value}
  summaryMetric('DA_FIRST_SHORT');summaryMetric('DA_SAME_SHORT');summaryMetric('LATE_ORIGIN_BONUS');summaryMetric('LATE_SHARD_BONUS');summaryMetric('SOURCE_GAME_DISTORTION_ESTIMATE');
  const removalRows=Array.from({length:4},()=>({title:node('div','late-dist-summary-caption late-dist-removal-title',totals),values:Array.from({length:5},()=>node('div','late-dist-removal-value',totals))}));
  const clear=label(footer,'LATE_NEXT_NO_DIST','button','late-action late-dist-clear');clear.type='button';
  const multiplier=v=>'×'+(Math.round((v+Number.EPSILON)*100)/100).toFixed(2);
  // The draft estimates the NEXT universe, so remove the CURRENT
  // distortion's power penalty before applying the draft penalty.
  // The independent lower calculator retains its own input.
  function summaryPower(){
   const session=globalThis.OGSimulationSession,f=session?.frame(),b=f?.blackhole;
   if(!session?.state()?.started||!b?.born||!f?.genesis)return {value:power,source:'input'};
   const d=OGBlackHole.spinPower(b,undefined,true).power;
   const reduction=S.effects(f.genesis.distortions).powerReduction;
   const raw=d.override?.id==='fixedPower'?d.value:OGWide.add(d.raw,reduction);
   const value=Number(raw);
   return {value:Number.isFinite(value)?Math.max(1,value):null,source:'simulation'};
  }
  let summaryPowerKey='';
  const timeDisplay=(a,p)=>{const r=p===null?null:OGDistortionAnalytic.calculate(a,p);return r?[multiplier(r.first),multiplier(r.same)]:['—','—']};
  function refreshPower(){if(totals.closest('[hidden]'))return;const p=summaryPower(),key=JSON.stringify(p);if(key!==summaryPowerKey)renderSummary()}

  function renderSummary(){
   const p=summaryPower();summaryPowerKey=JSON.stringify(p);totals.dataset.powerSource=p.source;totals.dataset.power=String(p.value??'');
   const r=S.rewardMultipliers(levels),active=levels.flatMap((lv,i)=>lv>0?[i]:[]);
   selectedCount.textContent=active.length?t('LATE_DIST_SELECTED_COUNT',{COUNT:active.length}):t('LATE_DIST_NO_DISTORTION');
   powerSource.textContent=t(p.source==='simulation'?'DA_POWER_SIMULATION':'DA_POWER_INPUT')+' ('+(p.value==null?'—':Number(p.value.toPrecision(5)))+')';
   powerSource.title=t('DA_MODEL_SCOPE');
   const [first,same]=timeDisplay(levels,p.value);cells[0].title=cells[1].title=t('DA_LEGACY_WARNING')+' · '+t(p.source==='simulation'?'DA_POWER_SIMULATION':'DA_POWER_INPUT')+': '+(p.value??'—');cells[0].textContent=first;cells[1].textContent=same;cells[2].textContent=multiplier(r.origin);cells[3].textContent=multiplier(r.shards);cells[4].textContent=multiplier(S.gameLoopMultiplier(levels));
   removalRows.forEach(({title,values},j)=>{
    const i=active[j],preview=i===undefined?null:S.removalPreview(levels,i);
    title.hidden=!preview;values.forEach(e=>e.hidden=!preview);if(!preview)return;
    title.textContent=t('LATE_DIST_REMOVE_PREVIEW',{NAME:debuffName(i)});title.style.setProperty('--removal-accent',dbColors[i]);
    const before=[...timeDisplay(levels,p.value),multiplier(preview.before.origin),multiplier(preview.before.shards),multiplier(S.gameLoopMultiplier(levels))];
    const after=[...timeDisplay(preview.levels,p.value),multiplier(preview.after.origin),multiplier(preview.after.shards),multiplier(S.gameLoopMultiplier(preview.levels))];
    values.forEach((e,k)=>{e.textContent=before[k]+' → '+after[k];e.dataset.direction=k<2||k===4?'neutral':'loss'});
   });
  }
  function inspect(i){selected=i;effectsHost.replaceChildren();rewards.replaceChildren();
   group(effectsHost,'LATE_SELECTED_DISTORTIONS');
   const active=levels.flatMap((lv,j)=>lv>0?[j]:[]);
   const effects=node('div','late-dist-current-list',effectsHost);
   if(!active.length)label(effects,'LATE_DIST_NO_DISTORTION','p','late-note');
   const matched=D.comboPairs.flatMap((m,j)=>m.every(k=>levels[k]>0)?[j]:[]);
    // Pair order follows the catalog; repeated members are display-only.
    const paired=new Set();
    const effect=(parent,j)=>{
     const section=node('section','late-dist-selected-effect',parent);section.dataset.effectDistortion=j;section.style.setProperty('--dist',dbColors[j]);
     currentDistortionEffect(section,j,levels[j]);return section;
    };
    for(const j of matched){
     const members=D.comboPairs[j],pair=node('section','late-selected-pair',effects);
     pair.dataset.selectedPair=j;
     pair.style.setProperty('--pair-a',dbColors[members[0]]);pair.style.setProperty('--pair-b',dbColors[members[1]]);
     node('div','late-selected-pair-title',pair,debuffName(8+j));
     const body=node('div','late-selected-pair-body',pair);
     for(const k of members){paired.add(k);effect(body,k).dataset.pairMember=k}
    }
    for(const j of active)if(!paired.has(j))effect(effects,j);
    const eligible=S.rewards(levels);
   rewards.hidden=!eligible.constants.length&&!eligible.combinations.length;
   if(eligible.constants.length){
    const region=node('section','late-draft-reward-region',rewards);group(region,'LATE_SINGLE_CONSTANTS');
    const grid=node('div','late-eligible-grid late-draft-reward-grid',region);
    for(const j of eligible.constants){const row=node('div','late-related-combo',grid);row.dataset.eligibleConstant=j;rewardCard(row,'CONST',j,{members:true});formulaClick(row,'VI','constant:'+j)}
   }
   if(eligible.combinations.length){
    const region=node('section','late-draft-reward-region',rewards);group(region,'LATE_COMBINATIONS');
    const grid=node('div','late-eligible-grid late-draft-reward-grid',region);
    for(const j of eligible.combinations){const row=node('div','late-related-combo',grid);row.dataset.eligibleCombo=j;rewardCard(row,'COMBO',j,{members:true});formulaClick(row,'VI','combo:'+j)}
   }
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));renderSummary()}
  function render(){slotNumber.textContent=S.used(levels)+' / '+S.slots;clear.disabled=S.used(levels)===0;controls.forEach(({dots,level,minus,plus},i)=>{level.textContent='Lv '+levels[i];dots.forEach((d,k)=>d.classList.toggle('filled',k<levels[i]));minus.disabled=!S.canAdjust(levels,i,-1);plus.disabled=!S.canAdjust(levels,i,1)});inspect(selected)}
  function commit(a){draft.update({levels:a})}
  for(let i=0;i<8;i++){const row=node('div','late-distortion',left);row.dataset.distortion=i;row.style.setProperty('--dist',dbColors[i]);const b=node('button','late-dist-button',row);b.type='button';distortionBadge(b,i);const dots=node('span','late-dist-dots',b),dotsList=[];for(let k=0;k<S.maxLevel;k++)dotsList.push(node('i','',dots));const level=node('span','late-dist-level',b);b.onclick=()=>{inspect(i);OGFormulaPrefab.selectCurrent('VI','distortion:'+i)};buttons.push(b);
   const minus=node('button','late-dist-adjust',row,'−'),plus=node('button','late-dist-adjust',row,'+');minus.type=plus.type='button';minus.dataset.delta='-1';plus.dataset.delta='1';for(const [button,delta] of [[minus,-1],[plus,1]]){button.setAttribute('aria-label',t('A11Y_DEBUFF_LEVEL',{NAME:debuffName(i)})+' '+button.textContent);button.onclick=()=>{if(S.canAdjust(levels,i,delta)){selected=i;commit(S.adjust(levels,i,delta));OGFormulaPrefab.selectCurrent('VI','distortion:'+i)}}}
   controls.push({dots:dotsList,level,minus,plus})
  }
  clear.onclick=()=>{commit(S.empty());OGFormulaPrefab.selectCurrent('VI','multiverse-mechanism')};render();for(const name of ['og:simulation-frame','og:view'])document.addEventListener(name,refreshPower);document.addEventListener('og:distortion-draft',()=>{({levels,power}=draft.snapshot());render()});document.addEventListener('og:language',()=>{buttons.forEach((b,i)=>{b.querySelector('.late-dist-badge').innerHTML=dbBadge(i);for(const el of [controls[i].minus,controls[i].plus])el.setAttribute('aria-label',t('A11Y_DEBUFF_LEVEL',{NAME:debuffName(i)})+' '+el.textContent)});render()});
 }],
 ['LATE_CURRENT_UNIVERSE',p=>{
  const g=node('div','late-inspect-layout late-current-layout',p),l=node('div','',g),r=node('div','',g),card=node('div','late-detail late-nature-feature',l);const grid=node('div','late-nature-grid',l);
  let selected=0;const buttons=[];
  const actual=label(l,'LATE_NATURE','p','late-note');
   const history=node('div','late-nature-history',l),detail=node('div','late-nature-history-detail',l);
   let historyOffset=0,historyData=[],historyKey='';
   const dots=Array.from({length:10},(_,i)=>{
    const b=node('button','late-nature-dot',history);b.type='button';
    b.onclick=()=>{historyOffset=9-i;paintHistoryDetail()};return b;
   });
   function paintHistoryDetail(){
    const entry=historyData[historyData.length-1-historyOffset];
    dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(9-i===historyOffset&&!!entry)));
    detail.replaceChildren();
    if(!entry){label(detail,'LATE_NATURE_UNAVAILABLE','p');return}
    const title=node('b','',detail);title.textContent=(historyOffset===0?t('LATE_NATURE_NOW'):String(historyOffset)+' '+t('LATE_NATURE_AGO'))+' · '+t(key('NATURE',entry.nature));
    label(detail,'LATE_E_NATURE_'+entry.nature,'p');
   }
   function paintHistory(v){
    const started=!!globalThis.OGSimulationSession?.state()?.started;
    const data=started&&v?.natureEnabled?v.natureHistory??[]:[];
    const signature=lang+':'+JSON.stringify(data);
    if(signature===historyKey)return;
    historyKey=signature;historyData=data;historyOffset=0;
    dots.forEach((b,i)=>{
     const entry=data[data.length-10+i];
     b.disabled=!entry;b.classList.toggle('is-normal',!!entry&&entry.nature<7);b.classList.toggle('is-gold',!!entry&&entry.nature>=7);
     const title=entry?t(key('NATURE',entry.nature)):t('LATE_NATURE_UNAVAILABLE');
     b.title=title;b.setAttribute('aria-label',title);
    });
    paintHistoryDetail();
   }

  function pick(i){selected=i;card.replaceChildren();if(i<0){metric(card,'LATE_NATURE');return}label(card,key('NATURE',i),'h3');label(card,'LATE_E_NATURE_'+i,'p');buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
  for(let i=0;i<10;i++){const b=label(grid,key('NATURE',i),'button','late-node'+(i>=7?' late-rare':'') );b.type='button';b.onclick=()=>{pick(i);globalThis.OGFormulaPrefab?.selectCurrent('VI','nature:'+i)};buttons.push(b)}

  group(r,'LATE_CURRENT_DIST');const current=node('div','late-current-effects',r);
   const remove=disabled(r,'LATE_REMOVE_CURRENT_DIST');remove.onclick=()=>globalThis.ogNovaControls?.branch({kind:'removeDistortion'});
   group(r,'LATE_REQUIREMENT');const calc=node('div','late-detail late-requirement-chain',r);const fields=['LATE_RUNG','LATE_BASE_REQUIREMENT','LATE_CONSTANT_FACTOR','LATE_DIST_FACTOR','LATE_FINAL_REQUIREMENT'].map(k=>blankLine(calc,k).querySelector('b'));
   const shards=blankLine(r,'LATE_SHARD_REWARD').querySelector('b');let previousKey='';
   function refreshCurrent(){
    const f=globalThis.OGSimulationSession?.frame(),v=f?.genesis,levels=v?.distortions??S_EMPTY(),currentKey=lang+':'+levels.join(',');
    const available=!!v?.natureEnabled&&!!globalThis.OGSimulationSession?.state()?.started;
    actual.textContent=available?t('LATE_NATURE')+': '+t(key('NATURE',v.nature)):t('LATE_NATURE_UNAVAILABLE');
    paintHistory(v);
    buttons.forEach((b,i)=>b.classList.toggle('is-current',available&&i===v?.nature));
    if(previousKey!==currentKey){previousKey=currentKey;current.replaceChildren();for(let i=0;i<8;i++)if(levels[i]){const row=node('section','late-dist-selected-effect',current);row.style.setProperty('--dist',dbColors[i]);currentDistortionEffect(row,i,levels[i])}if(!levels.some(Boolean))label(current,'LATE_DIST_NO_DISTORTION','p')}
    remove.disabled=!v||!levels.some(Boolean)||!globalThis.OGSimulationSession?.state()?.started;
    const G=OGGenesisBonuses,rung=v?.rung??0,config=v?.requirementConfig??(OGSimulationSettings.earlyUniverse()?{}:{...G.fullRequirement,relicLevel:Number(relicRange.value)});
    fields[0].textContent=String(rung);fields[1].textContent=G.formatRequirement(G.requirementLog(rung));
    fields[2].textContent='×'+G.requirementMultiplier({...config,distortionLevel:0}).toFixed(5);
    fields[3].textContent='×'+(1+.05*levels[7]).toFixed(2);fields[4].textContent=G.formatRequirement(v?.requirementLog??G.requirementLog(rung,config));
    shards.textContent='+'+OGWide.formatSimulationValue(f?.multiverse?.reward??0,lang);
   }
   function S_EMPTY(){return OGMultiverseSelection.empty()}
   for(const name of ['og:simulation-frame','og:language','og:view'])document.addEventListener(name,refreshCurrent);refreshCurrent();
  pick(0);document.addEventListener('og:language',()=>pick(selected))
 }],
 ['LATE_CONSTANTS',p=>{
  const g=node('div','late-constant-columns',p),l=node('div','late-constant-section',g),r=node('div','late-constant-section',g);group(l,'LATE_SINGLE_CONSTANTS');group(r,'LATE_COMBINATIONS');
  const buttons=[],selected=node('div','late-detail late-constant-detail',p);let current=null;
  const engrave=OGSourceEngraving,ed=engrave.data;
  function price(parent,amount,resource){const b=node('b','og-resource-value',parent,String(amount));b.dataset.resource=resource;return b}
  function pick(kind,i){current=[kind,i];selected.replaceChildren();rewardCard(selected,kind,i,{detail:true,members:true});if(kind==='CONST')note(selected,'LATE_CONST_RULE');
   const bought=node('div','late-rule-line',selected);label(bought,'LATE_USE_SHARDS');price(bought,engrave.engravingCost(kind),'shards');
   const free=node('div','late-rule-line',selected);label(free,'SOURCE_ENGRAVE_FREE');const ids=kind==='CONST'?[i]:ed.pairs[i];node('b','',free,ids.map(j=>debuffName(j)+' Lv'+(kind==='CONST'?ed.constLevel:ed.comboLevel)).join(' + '));
   note(selected,'SOURCE_ENGRAVE_DURATION');buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.item===kind+i)))}

  function drawButton(b,kind,i){b.replaceChildren();rewardCard(b,kind,i,{members:true})}
  for(const [kind,parent] of [['CONST',l],['COMBO',r]]){const list=node('div','late-constant-list',parent);for(let i=0;i<8;i++){const b=node('button','late-constant-row',list);b.type='button';b.dataset.item=kind+i;drawButton(b,kind,i);b.onclick=()=>{pick(kind,i);OGFormulaPrefab.selectCurrent('VI',(kind==='CONST'?'constant:':'combo:')+i)};buttons.push(b)}}
  const polish=node('details','late-detail late-polish-rules',p);p.insertBefore(polish,g);
  function paintPolish(){polish.replaceChildren();const summary=node('summary','late-polish-summary',polish);label(summary,'LATE_POLISH','strong');label(summary,'SOURCE_POLISH_UNLOCK','span');const content=node('div','late-polish-content',polish),table=node('table','late-history-table',content),head=node('tr','',node('thead','',table));
   for(const k of ['LATE_POLISH','SN_ELEMENT_UNLOCK_CONDITION','MAIN_SHARDS','LATE_HEAT'])label(head,k,'th');
   const body=node('tbody','',table);for(let i=0;i<ed.polish.costs.length;i++){const tr=node('tr','',body);node('td','',tr,'★'+(i+1));const rule=node('td','',tr);
    if(i===0)label(rule,'SOURCE_POLISH_FREE_STEPS');else {label(rule,'SOURCE_POLISH_TREE');node('span','',rule,' · '+t('SOURCE_POLISH_COUNTED_FREEZE')+' ≥ '+ed.polish.heat[i]);}
    const shard=node('td','',tr);price(shard,engrave.polishShardCost(i),'shards');
    if(i===0){node('span','',shard,' / ');price(shard,engrave.polishShardCost(i,1),'shards');node('span','',shard,' / ');price(shard,engrave.polishShardCost(i,2),'shards')}
    const heat=node('td','',tr);const v=engrave.polishLatentCost(i,{mainLaws:12});if(v==null)node('span','',heat,'—');else price(heat,v,'heat');
   }note(content,'SOURCE_POLISH_LATENT');note(content,'MAIN_POLISH_STAR1_NOTE');
  }paintPolish();
  pick('CONST',0);document.addEventListener('og:language',()=>{for(const b of buttons){const kind=b.dataset.item.slice(0,-1),i=Number(b.dataset.item.slice(-1));drawButton(b,kind,i)}pick(...current);paintPolish()});
 }],
 ['LATE_MULTI_TREE',p=>{list(p,rows('MULTI',7),{onSelect:i=>OGFormulaPrefab.selectCurrent('VI','tree:'+i)});}],
 ['LATE_PRIMORDIAL',p=>{group(p,'LATE_PRIMORDIAL_CHALLENGES');const challenge=node('div','late-primordial-achievements',p);for(const k of ['LATE_LIGHTSPEED','LATE_UNMOVED','LATE_PRIMORDIAL_TRIALS','LATE_PRIMORDIAL_GENESIS','LATE_PRIMORDIAL_TRIPLE_CROWN'])label(challenge,k,'div','late-detail');
 const card=node('div','late-detail late-veteran',p);group(card,'LATE_VETERAN');const field=node('label','late-veteran-field',card);label(field,'LATE_VETERAN_INPUT');const input=node('input','',field);input.id='primordialVeteran';input.type='number';input.min='1';input.max='3';input.step='.01';input.value=safeStorage.getItem('og-veteran-display')??'2.53';const result=node('div','late-veteran-result',card);result.id='primordialVeteranResult';
 function render(){const v=OGPrimordialVeteran.infer(input.value);result.replaceChildren();result.classList.toggle('invalid',!v.valid);input.setAttribute('aria-invalid',String(!v.valid));if(v.valid){status(result,'LATE_VETERAN_COUNT',String(v.count));status(result,'LATE_VETERAN_ACTUAL','×'+Number(v.flow.toPrecision(12)))}else note(result,'LATE_VETERAN_INVALID')}
 input.addEventListener('focus',()=>OGFormulaPrefab.selectCurrent('VI','primordial:veteran'));input.addEventListener('input',render);input.addEventListener('change',()=>{safeStorage.setItem('og-veteran-display',input.value);render();document.dispatchEvent(new CustomEvent('og:veteran-change'))});document.addEventListener('og:language',render);render();} ]
]);
// Observatory is a separate game panel, with a shared left sidebar and two right-hand tabs.
const obs=titleless(VI,'LATE_OBSERVATORY','late-observatory-panel');header(obs,'02 / VI','LATE_OBSERVATORY');
const obsGrid=node('div','late-observatory-layout',obs),side=node('aside','late-observatory-side',obsGrid),main=node('div','late-observatory-main',obsGrid);main.id='late-observatory';

const volumes=node('div','late-volume-tabs',side),volButtons=[];let volume=0,picked=null,pickedCategory=null;
for(let i=0;i<5;i++){const b=node('button','late-volume',volumes);b.type='button';node('strong','',b,String(i+1));label(b,'LATE_CATALOG_BOOK');b.onclick=()=>{volume=i;picked=null;pickedCategory=null;drawCatalog();showObject(null);OGFormulaPrefab.selectCurrent('VI','catalog:VI:catalog')};volButtons.push(b)}
const objectDetail=node('div','late-detail late-object-detail',side),catalog=node('div','late-catalog-content'),route=node('div','late-route-content');
const transientPanel=node('div','late-detail late-transient-schedule',side);group(transientPanel,'LATE_TRANSIENT');
const transientName=status(transientPanel,'LATE_TRANSIENT'),transientState=status(transientPanel,'LATE_NEXT_TRANSIENT'),transientStart=status(transientPanel,'SOURCE_TRANSIENT_START'),transientDuration=status(transientPanel,'SOURCE_TRANSIENT_DURATION'),transientBoost=status(transientPanel,'SOURCE_TRANSIENT_BOOST'),transientBoostDuration=status(transientPanel,'SOURCE_TRANSIENT_BOOST_DURATION');
const setTransient=(row,value)=>{row.querySelector('strong').textContent=value};
const forecast=node('details','late-transient-forecast',transientPanel);label(forecast,'SOURCE_TRANSIENT_FORECAST','summary');
const forecastList=node('div','late-transient-list',forecast);let forecastKey='';
function refreshTransients(){
 if(document.hidden||$('view-multiverse')?.hidden)return;
 const now=Date.now(),{active,upcoming}=OGSourceObservation.transientSchedule(now,1),event=active??upcoming[0],deadline=active?.end??event?.start,seconds=Math.max(0,Math.ceil(((deadline??now)-now)/1000));
 const state=transientState.firstElementChild;state.dataset.i=active?'SOURCE_TRANSIENT_REMAINING':'LATE_NEXT_TRANSIENT';state.textContent=t(state.dataset.i);
 const fmt=new Intl.DateTimeFormat({zh:'zh-CN',en:'en-GB',ja:'ja-JP',ko:'ko-KR'}[lang]??'en-GB',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
 const dur=v=>[Math.floor(v/3600)+t('SOURCE_TRANSIENT_HOUR'),Math.floor(v%3600/60)+t('SOURCE_TRANSIENT_MINUTE'),v%60+t('SOURCE_TRANSIENT_SECOND')].join(lang==='en'?' ':'');
 setTransient(transientName,event?t(event.nameKey):'—');setTransient(transientState,event?dur(seconds):'—');setTransient(transientStart,event?fmt.format(event.start):'—');setTransient(transientDuration,event?dur((event.end-event.start)/1000):'—');setTransient(transientBoost,event?'×'+event.boost.toFixed(1):'—');setTransient(transientBoostDuration,dur(OGSourceObservation.data.transients.boostSec));
 if(forecast.open){const next=OGSourceObservation.transientSchedule(now,49).upcoming.filter(x=>x.start<now+86400000),key=lang+'|'+fmt.resolvedOptions().timeZone+'|'+next.map(x=>x.slot).join(',');
  if(key!==forecastKey){forecastKey=key;forecastList.replaceChildren();
   for(const e of next){const item=node('div','late-transient-entry',forecastList);node('strong','',item,t(e.nameKey)+' ×'+e.boost.toFixed(1));const time=node('small','',item,fmt.format(e.start)+' – '+fmt.format(e.end));time.title=fmt.resolvedOptions().timeZone;}
   if(!next.length)node('small','late-note',forecastList,t('SOURCE_TRANSIENT_NO_EVENTS'));
  }
 }
}
forecast.addEventListener('toggle',refreshTransients);for(const event of ['og:view','og:language'])document.addEventListener(event,refreshTransients);setInterval(refreshTransients,1000);refreshTransients();
let probePick=null,probeSelected=0;

const objectKey=(c,i)=>'LATE_OBJECT_'+(volume?volume+'_':'')+c+'_'+i;
 const objectEffectKey=(c,i)=>'LATE_E_OBJECT_'+c+'_'+i;
const categoryKey=c=>'LATE_CAT_'+(volume?volume+'_':'')+c;
const volumeRarity=()=>D.catalogVolumesRarity[volume];
function showObject(pair){picked=pair;pickedCategory=null;objectDetail.replaceChildren();if(!pair){label(objectDetail,'LATE_DETAIL','h3');if(!volumeRarity())note(objectDetail,'MAIN_CATALOG_VOLUME_UNVERIFIED');return}const [c,i]=pair,r=volumeRarity()[c][i];const title=node('h3','late-object-title',objectDetail);node('i','late-rarity rarity-'+r,title);label(title,objectKey(c,i));const meta=node('div','late-object-meta',objectDetail);label(meta,categoryKey(c));node('span','',meta,' · ');label(meta,'LATE_RARITY_'+r);if(volume){label(objectDetail,'LATE_CATALOG_NO_EFFECT','p','late-object-description');return}const effect=objectEffectKey(c,i),desc='LATE_D_OBJECT_'+c+'_'+i;if(hasTranslation(effect))label(objectDetail,effect,'span','late-object-effect');else node('p','late-note',objectDetail,'—');if(hasTranslation(desc))label(objectDetail,desc,'p','late-object-description')}
function drawCatalog(){catalog.replaceChildren();volButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===volume)));const rarity=volumeRarity();if(!rarity)note(catalog,'MAIN_CATALOG_VOLUME_UNVERIFIED');const legend=node('div','late-rarity-legend',catalog);for(let i=0;i<4;i++){const item=node('span','',legend);node('i','late-rarity rarity-'+i,item);label(item,'LATE_RARITY_'+i)}const grid=node('div','late-catalog-matrix',catalog);grid.classList.toggle('late-catalog-with-effects',volume===0);
 for(let c=0;c<5;c++){const col=node('div','late-catalog-column',grid),h=node('div','late-catalog-category',col);if(rarity)label(h,categoryKey(c),'strong');else node('strong','',h,'—');if(volume===0){label(h,'LATE_CAT_EFFECT_'+c,'small','late-category-effect');h.dataset.catalogCategory=c;h.setAttribute('aria-pressed',String(pickedCategory===c));formulaClick(h,'VI','catalog:'+c);const selectCategory=()=>{picked=null;pickedCategory=c;catalog.querySelectorAll('.late-object,[data-catalog-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===h)));objectDetail.replaceChildren();label(objectDetail,categoryKey(c),'h3');label(objectDetail,'LATE_CAT_EFFECT_'+c,'strong','late-object-effect')};h.addEventListener('click',selectCategory);h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')selectCategory()})}for(let i=0;i<8;i++){const b=node('button','late-object',col);b.type='button';b.dataset.objectIndex=c+':'+i;if(rarity){const name=node('span','late-object-name',b);node('i','late-rarity rarity-'+rarity[c][i],name);label(name,objectKey(c,i),'span');if(volume===0&&hasTranslation(objectEffectKey(c,i)))label(b,objectEffectKey(c,i),'small','late-object-inline-effect');b.onclick=()=>{catalog.querySelectorAll('.late-object,[data-catalog-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));showObject([c,i]);if(volume===0&&hasTranslation(objectEffectKey(c,i)))OGFormulaPrefab.selectCurrent('VI','object:'+c+':'+i);else OGFormulaPrefab.selectCurrent('VI','catalog:VI:catalog')}}else{node('span','late-object-unknown',b,String(c*8+i+1).padStart(2,'0'));label(b,'LATE_UNKNOWN_OBJECT','small');b.disabled=true}}}
}
function probePanel(p){group(p,'LATE_PROBE_RANKS');const ranks=node('div','late-probe-ranks',p);for(let i=0;i<4;i++){const card=node('div','late-detail',ranks);node('strong','',card,String((i+1)*5));label(card,'LATE_PROBE_RANK_'+i,'small');formulaClick(card,'VI','probe:rank:'+i)}group(p,'LATE_PROBE_ROUTE');const grid=node('div','late-probe-route',p),detail=objectDetail;const buttons=[];function pick(i){probeSelected=i;detail.replaceChildren();node('span','late-kicker',detail,String(i+1).padStart(2,'0')+' / 20');label(detail,'LATE_PROBE_'+i,'h3');label(detail,'LATE_PROBE_E_'+D.probeEffects[i],'p');buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}for(let i=0;i<20;i++){const b=node('button','late-route-node',grid);b.type='button';b.dataset.probeIndex=String(i);node('span','late-route-num',b,String(i+1));label(b,'LATE_PROBE_'+i,'strong');label(b,'LATE_PROBE_E_'+D.probeEffects[i],'small');b.onclick=()=>{pick(i);OGFormulaPrefab.selectCurrent('VI','probe:destination:'+i)};buttons.push(b)}probePick=pick;document.addEventListener('og:language',()=>{if(!route.closest('.late-tab-pane')?.hidden)pick(probeSelected)})}
tabs(main,[['LATE_CATALOG',p=>p.append(catalog)],['LATE_PROBE',p=>{p.append(route);probePanel(route)}]]);
const [catalogTab,probeTab]=main.querySelectorAll(':scope > .late-tabs button');
function restoreCatalog(){volumes.hidden=false;const prev=picked,cat=pickedCategory;if(cat!==null&&volume===0){catalog.querySelector('[data-catalog-category="'+cat+'"]')?.click();return}showObject(prev);if(prev)catalog.querySelector('[data-object-index="'+prev.join(':')+'"]')?.setAttribute('aria-pressed','true')}
catalogTab.addEventListener('click',restoreCatalog);probeTab.addEventListener('click',()=>{volumes.hidden=true;probePick?.(probeSelected)});
drawCatalog();showObject([0,0]);catalog.querySelector('.late-object')?.setAttribute('aria-pressed','true');document.addEventListener('og:language',()=>{drawCatalog();if(!catalog.closest('.late-tab-pane')?.hidden)restoreCatalog()});
function lawGrid(p){
 note(p,'SOURCE_LAW_PURCHASE_RULE');
 const grid=node('div','late-law-grid',p),detail=node('div','late-detail late-law-detail',p),items=rows('LAW',12),buttons=[];let selected=0;
 function pick(i){selected=i;detail.replaceChildren();label(detail,items[i][0],'h3');if(items[i][1])label(detail,items[i][1],'p');else node('p','late-note',detail,'—');sourceCost(detail,items[i][0]);buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
 for(let row=0;row<2;row++){const line=node('div','late-law-row',grid);node('span','late-law-axis',line,row?'B':'A');for(let i=row*6;i<row*6+6;i++){const b=node('button','late-node',line);b.type='button';b.dataset.lawIndex=i;label(b,items[i][0],'strong');b.onclick=()=>{pick(i);OGFormulaPrefab.selectCurrent('VII','law:'+i)};buttons.push(b)}}
 pick(0);document.addEventListener('og:language',()=>pick(selected))
}
const VII=shell('lateVII');let freezeFields=null,freezeHistoryFields=null,freezeHistoryKey='';
// Same outside-the-card era headings as Orbital / Star Map.
function eraHeading(parent,era,key,id){
 const h=node('div','view-heading og-star-heading late-mechanism-heading',parent);h.id=id;h.dataset.lateEra=era;
 node('span','view-index',h,era+' / ORBITAL GENESIS');label(h,key,'h2');return h;
}
const freeze=titleless(VII,'LATE_FREEZE','late-freeze-panel');
header(freeze,'01','LATE_HEAT_ALTAR');
tabs(freeze,[
 ['LATE_FREEZE',p=>{
 const grid=node('div','late-two late-freeze-main',p),a=node('div','late-detail late-heat-reward',grid),b=node('div','late-detail late-freeze-status',grid);
 const heatNumber=node('strong','late-heat-number',a,'+0');label(a,'LATE_HEAT','h3');const heatStats=strip(a,[['LATE_RUNG','0'],['LATE_REQUIRED_RUNG','55'],['LATE_HEAT_PER_RUNG','—']]);note(a,'LATE_FREEZE_RULE');const freezeReset=prestige(a,'LATE_FREEZE','heat'),freezeAction=freezeReset.button;freezeAction.onclick=e=>{e.stopPropagation();globalThis.ogNovaControls?.branch({kind:'freeze'})};
 const stageRows=[];for(const k of ['LATE_FREEZE_NOT_YET','LATE_FREEZE_WAIT','LATE_FREEZE_READY']){const r=node('div','late-freeze-stage',b);node('i','',r);label(r,k);stageRows.push(r)}
 const statusText=node('p','late-freeze-status-text',b),hourlyText=node('p','late-freeze-hourly-text',b);
  const resetRung=blankLine(b,'LATE_RUNG'),baseRequirement=blankLine(b,'LATE_BASE_REQUIREMENT'),constantFactor=blankLine(b,'LATE_CONSTANT_FACTOR'),distFactor=blankLine(b,'LATE_DIST_FACTOR'),requirement=blankLine(b,'LATE_FINAL_REQUIREMENT');
  requirement.classList.add('late-freeze-requirement');
  freezeFields={action:freezeAction,reward:freezeReset.reward,heatNumber,stageRows,statusText,hourlyText,stats:heatStats.querySelectorAll('strong'),requirement:requirement.querySelector('b'),baseRequirement:baseRequirement.querySelector('b'),constantFactor:constantFactor.querySelector('b'),distFactor:distFactor.querySelector('b'),resetRung:resetRung.querySelector('b')};a.tabIndex=0;a.setAttribute('role','button');const choose=()=>{OGGenesisFormulas.setFreeze();OGFormulaPrefab.selectCurrent('VII','freeze:mechanics')};a.onclick=choose;a.onkeydown=e=>{if(e.target===a&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose()}};
 }],
 ['LATE_LAWS',p=>{lawGrid(p);}],
 ['LATE_HISTORY',p=>{
  const stats=strip(p,[['LATE_FREEZE_COUNT','0'],['LATE_DEEPEST','0'],['LATE_FASTEST','0'],['LATE_LARGEST_REWARD','0'],['LATE_TOTAL_HEAT','0']]);
  const wrap=node('div','late-history-scroll',p),table=node('table','late-history-table',wrap),thead=node('thead','',table),tr=node('tr','',thead);
  node('th','',tr,'#');for(const k of ['LATE_RUNG','LATE_HEAT','LATE_CYCLE_TIME','LATE_HOURLY','LATE_SIM_RECORDED_AT'])label(tr,k,'th');
  const body=node('tbody','',table);freezeHistoryFields={stats:stats.querySelectorAll('strong'),body};
 }],

]);
const heavyHeading=eraHeading(VII,'VIII','CF_SUPERHEAVY_CRAFT','heavyElementSection');
OGPageRoute.section('freeze','superheavy-elements',()=>heavyHeading);
const eternity=titleless(VII,'LATE_ETERNITY','late-eternity-panel');eternity.dataset.lateEra='VIII';
const heavySymbols=Object.keys(D.heavyDepths);
note(eternity,'LATE_SUPERHEAVY_DESC');
const heavyGrid=node('div','late-superheavy-grid',eternity);
for(const [i,symbol] of heavySymbols.entries()){
 const card=node('button','late-detail late-superheavy-card',heavyGrid);card.type='button';card.dataset.superheavy=symbol;
 node('small','late-kicker',card,String(113+i));node('strong','late-element-symbol',card,symbol);
 label(card,'ELEMENT_'+symbol.toUpperCase()+'_NAME','h3');
 const condition=node('div','late-superheavy-condition',card);label(condition,'LATE_REQUIRED_RUNG');const value=node('strong','',condition);
 const refresh=()=>{value.textContent=t('MAIN_FREEZE_REQUIRED')+' + '+D.heavyDepths[symbol];condition.title=i>0?t('SN_ELEMENT_UNLOCK_CONDITION')+': '+heavySymbols[i-1]:t('LATE_SUPERHEAVY_DESC')};refresh();document.addEventListener('og:language',refresh);
 label(card,'LATE_ELEMENT_'+symbol,'p');
 card.onclick=()=>{globalThis.OGFormulaPrefab?.selectCurrent('VIII','heavy:'+symbol)};
}
const crownHeading=eraHeading(VII,'IX','LATE_CROWN_STAR','crownStarSection');
OGPageRoute.section('freeze','crown-star',()=>crownHeading);
const rebirth=titleless(VII,'LATE_REBIRTH','late-rebirth-panel');rebirth.dataset.lateEra='IX';
const CROWN=OGSourceCrown.data,crown=node('div','late-crown-stages',rebirth);
const crownDuration=seconds=>{const s=Math.round(seconds);return [Math.floor(s/3600)+t('SOURCE_TRANSIENT_HOUR'),Math.floor(s%3600/60)+t('SOURCE_TRANSIENT_MINUTE'),s%60+t('SOURCE_TRANSIENT_SECOND')].join(lang==='en'?' ':'')};
for(let i=0;i<3;i++){
 const step=node('button','late-detail late-crown-stage',crown);step.type='button';step.dataset.crownStage=String(i+1);
 node('span','late-crown-stage-index',step,String(i+1).padStart(2,'0'));
 const heading=label(step,'LATE_CROWN_STAR','h3');delete heading.dataset.i;heading.textContent=t('LATE_CROWN_STAR')+['①','②','③'][i];
 if(i<2)label(step,'LATE_E_REBIRTH_'+i,'strong','late-crown-reward');
 label(step,'LATE_REBIRTH_'+i,'span');sourceCost(step,'LATE_REBIRTH_'+i,{requirementKey:'SOURCE_CROWN_LAW_REQUIREMENT'});
 const mass=CROWN.stars[i];
 const readout=node('div','late-crown-readout',step);const line=key=>{const row=node('div','late-rule-line',readout);label(row,key);return node('b','',row)};const initial=line('SOURCE_CROWN_SEED_MASS'),goal=line('SOURCE_CROWN_TARGET'),limit=line('SOURCE_CROWN_IGNITION_TIME'),natural=line('SOURCE_CROWN_NATURAL_TIME');
 const refreshTime=()=>{heading.textContent=t('LATE_CROWN_STAR')+['①','②','③'][i];initial.textContent=mass.m0+' '+t('SOURCE_CROWN_SOLAR_MASS');goal.textContent=mass.m1+' '+t('SOURCE_CROWN_SOLAR_MASS');limit.textContent=crownDuration(OGSourceCrown.ignitionSeconds({mass:mass.m0,target:mass.m1}));natural.textContent=crownDuration(OGSourceCrown.ignitionSeconds({mass:mass.m0,target:mass.m1,feed:false}));};refreshTime();document.addEventListener('og:language',refreshTime);

 step.onclick=()=>globalThis.OGFormulaPrefab?.selectCurrent('IX',i<2?'crown:reward:'+i:'crown:stage:2');
}

note(rebirth,'SOURCE_CROWN_ETA_NOTE');
const jet=titleless(rebirth,'SOURCE_CROWN_JET','late-detail');jet.dataset.crownJet='';
label(jet,'SOURCE_CROWN_JET','h3');
const jetStats=node('div','late-inline-stats',jet);
status(jetStats,'SOURCE_CROWN_JET_INTERVAL',String(CROWN.jetSlotS/60)+' '+t('minutes'));
status(jetStats,'SOURCE_CROWN_JET_WINDOW',String(CROWN.jetDurS/60)+' '+t('minutes'));
status(jetStats,'SOURCE_CROWN_JET_MANUAL',String(CROWN.jetBonus*100)+'%');
status(jetStats,'SOURCE_CROWN_JET_AUTO',String(CROWN.jetAuto*100)+'%');

label(jet,'SOURCE_CROWN_JET_SUMMARY','p','late-note');
const jetUpgrades=node('div','late-two',jet);
for(const [kind,title,desc] of [['disk','SOURCE_CROWN_GAS_CLOUD','SOURCE_CROWN_GAS_DESC'],['way','SOURCE_CROWN_JET_CHANNEL','SOURCE_CROWN_CHANNEL_DESC']]){
 const card=node('div','late-detail',jetUpgrades);card.dataset.crownWork=kind;label(card,title,'h3');
 const line=key=>{const row=node('div','late-rule-line',card);label(row,key);return node('b','',row)};
 const per=line('SOURCE_CROWN_PER_EXPANSION');per.textContent=kind==='disk'?'×'+CROWN.works.disk.mul:'+'+CROWN.works.way.add*100+'%';
 const picker=node('div','crown-level-picker',card),left=node('div','crown-level-select',picker),right=node('div','crown-level-result',picker);
 label(left,'SOURCE_CROWN_VIEW_LEVEL');const select=node('select','',left);select.setAttribute('aria-label',t(title));CROWN.works[kind].price.forEach((_,i)=>{const o=node('option','',select,'Lv '+(i+1));o.value=String(i+1)});
 const result=(key,resource)=>{const line=node('div','late-rule-line',right);label(line,key);const value=node('b','',line);if(resource){value.classList.add('og-resource-value');value.dataset.resource=resource}return value};
 const amount=result('SOURCE_CROWN_EXPAND_COST','heat'),effect=result('SOURCE_CROWN_LEVEL_EFFECT'),condition=result('SOURCE_CROWN_UNLOCK');
 function refreshWork(){const x=OGSourceCrown.workLevel(kind,Number(select.value)),star=['①','②','③'][x.star-1];select.setAttribute('aria-label',t(title));amount.textContent=x.cost.toLocaleString('en-US');effect.textContent=kind==='disk'?'×'+Number(OGSourceCrown.growthMultiplier(x.level).toFixed(3)):Number((OGSourceCrown.jetFraction(true,x.level)*100).toFixed(2))+'%';condition.textContent=x.mass>0?t('SOURCE_CROWN_UNLOCK_MASS',{STAR:star,MASS:Number(x.mass.toPrecision(5))}):t('SOURCE_CROWN_UNLOCK_STAR',{STAR:star})}
 select.onchange=refreshWork;document.addEventListener('og:language',refreshWork);refreshWork();
}
document.addEventListener('og:language',()=>{jetStats.children[0].querySelector('strong').textContent=String(CROWN.jetSlotS/60)+' '+t('minutes');jetStats.children[1].querySelector('strong').textContent=String(CROWN.jetDurS/60)+' '+t('minutes')});

// Independent mathematical optimum; does not change the live game-like automation.
const {title:optimalTitle}=OGReferencePanel.analysisHeading(VII,'LATE_FREEZE_OPTIMAL');optimalTitle.id='freezeOptimalTitle';
const optimal=titleless(VII,'LATE_FREEZE_OPTIMAL','late-optimal-freeze');optimal.setAttribute('aria-labelledby',optimalTitle.id);
const sharedInputs=node('div','fields',optimal);
let optPane,highPane;
const optTabs=tabs(optimal,[['LATE_FREEZE_TAB_OPTIMAL',pane=>{optPane=pane}],['LATE_FREEZE_TAB_HIGH',pane=>{highPane=pane}]]);
note(optPane,'LATE_FREEZE_OPTIMAL_NOTE');
function optField(id,k,value,min,max,step,parent=sharedInputs){
 const field=node('div','field',parent),lab=label(field,k,'label');lab.htmlFor=id;
 const input=node('input','',field);input.id=id;input.type='number';input.min=min;input.max=max;input.step=step;input.value=value;return input
}
function savedTarget(id,min,max,fallback){
 const storageKey='og-'+id;
 let saved=null;try{saved=localStorage.getItem(storageKey)}catch{}
 const value=Number(saved),valid=n=>Number.isInteger(n)&&n>=min&&n<=max;
 const input=optField(id,'LATE_FREEZE_OPTIMAL_MAX',saved!==null&&valid(value)?value:fallback,min,max,1);
 input.addEventListener('input',()=>{const n=Number(input.value);if(valid(n))try{localStorage.setItem(storageKey,String(n))}catch{}});
 return input;
}
const optMax=savedTarget('freezeOptimalMax',55,100,70);
const highMax=savedTarget('highRungTarget',1,1000,100);
highMax.parentElement.hidden=true;
const optPower=optField('freezeOptimalPower','BH_F_POWER',OGDistortionDraft.snapshot().power,OGDistortionDraft.minPower,1000000,'any',sharedInputs);
optimal.insertBefore(sharedInputs,optimal.querySelector('.late-tabs'));
// One physical toolbar, dispatching to the selected independent calculator.
const calcActions=node('div','freeze-calc-actions',optimal);
optimal.insertBefore(calcActions,optimal.querySelector('.late-tab-content'));
const calcPrimary=node('button','late-action freeze-calc-primary',calcActions),calcReset=node('button','late-action freeze-calc-reset',calcActions);
calcPrimary.id='freezeCalcPrimary';calcReset.id='freezeCalcReset';calcPrimary.type=calcReset.type='button';
label(calcPrimary,'HIGH_RUNG_START');label(calcReset,'HIGH_RUNG_RESET');
const optStatus=node('p','late-note',optPane),optResult=node('div','late-optimal-result',optPane);
let activeCalc=0,highController=null;
function activeController(){return activeCalc===0?optController:highController}
function renderControls(){
 const c=activeController();if(!c)return;
 const v=c.state(),key=v.running?'HIGH_RUNG_PAUSE':v.resumable?'HIGH_RUNG_RESUME':'HIGH_RUNG_START';
 const caption=calcPrimary.firstElementChild,txt=t(key);
 if(caption.dataset.i!==key)caption.dataset.i=key;
 if(caption.textContent!==txt)caption.textContent=txt;
 const disabled=!v.running&&!v.valid,running=String(v.running),resetDisabled=!v.hasResult&&!v.running;
 if(calcPrimary.disabled!==disabled)calcPrimary.disabled=disabled;
 if(calcPrimary.dataset.running!==running)calcPrimary.dataset.running=running;
 if(calcReset.disabled!==resetDisabled)calcReset.disabled=resetDisabled;
}
const optWorker=OGForecastRunner('freeze-optimal-slice');let optValue=null,optStatusKey='LATE_FREEZE_OPTIMAL_IDLE',optRunState=null,optGeneration=0,optRunning=false;
const optFmt=n=>OGWide.formatSimulationValue(n,lang);
const optInt=n=>Math.floor(n).toLocaleString(lang,{maximumFractionDigits:0});
// Responsive SVG: no simulation timeline or canvas redraw loop required.
function drawOptimalChart(parent,rows,best){
 const chart=node('div','late-optimal-chart',parent);
 label(chart,'LATE_HOURLY','h3');
 const ns='http://www.w3.org/2000/svg',W=720,H=276,l=70,r=22,top=22,bottom=45;
 const make=(tag,attrs={},txt=null,host=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==null)el.textContent=txt;if(host)host.append(el);return el};
 const svg=make('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':t('LATE_HOURLY')+' / '+t('LATE_RUNG')},null,chart);
 const max= Math.max(1,...rows.map(v=>v.hourly)),unit=10**Math.floor(Math.log10(max/4)),step=[1,2,2.5,5,10].map(v=>v*unit).find(v=>v>=max/4)||unit*10,upper=step*4;
 const lo=rows[0].rung,hi=rows.at(-1).rung,xx=n=>lo===hi?(l+W-r)/2:l+(n-lo)/(hi-lo)*(W-l-r),yy=n=>H-bottom-n/upper*(H-bottom-top);
 for(let j=0;j<=4;j++){
  const v=j*step,y=yy(v);
  make('line',{x1:l,x2:W-r,y1:y,y2:y,class:'late-opt-chart-grid'},null,svg);
  make('text',{x:l-10,y:y+4,'text-anchor':'end',class:'late-opt-chart-label'},optFmt(v),svg);
 }
 const stride=Math.max(1,Math.ceil((hi-lo)/8)),ticks=[...new Set([...rows.filter(v=>(v.rung-lo)%stride===0).map(v=>v.rung),hi])];
 for(const n of ticks)make('text',{x:xx(n),y:H-bottom+19,'text-anchor':'middle',class:'late-opt-chart-label'},n,svg);
 make('text',{x:(l+W-r)/2,y:H-6,'text-anchor':'middle',class:'late-opt-chart-label'},t('LATE_RUNG'),svg);
 make('path',{d:rows.map((v,i)=>(i?'L':'M')+xx(v.rung)+','+yy(v.hourly)).join(' '),class:'late-opt-chart-line'},null,svg);
 make('line',{x1:xx(best.rung),x2:xx(best.rung),y1:yy(best.hourly),y2:H-bottom,class:'late-opt-chart-best-guide'},null,svg);
 for(const v of rows){
  const selected=v.rung===best.rung,g=make('g',{'data-rung':v.rung},null,svg);
  make('circle',{cx:xx(v.rung),cy:yy(v.hourly),r:selected?5:3,class:selected?'late-opt-chart-best-point':'late-opt-chart-point'},null,g);
  make('title',{},t('LATE_RUNG')+' '+v.rung+' · '+optFmt(v.time)+' s · '+t('LATE_HEAT')+' '+v.heat+' · '+t('LATE_HOURLY')+' '+optInt(v.hourly),g);
 }
 const bx=xx(best.rung),by=yy(best.hourly);
 make('text',{x:bx,y:Math.max(12,by-11),'text-anchor':bx>W-100?'end':bx<100?'start':'middle',class:'late-opt-chart-best-label'},String(best.rung)+' · '+optInt(best.hourly),svg);
}
let optPaintTimer=null,optPaintAt=-Infinity,optPainted=null,optPaintedRows=0,optPaintedLang=null,optDom=null;
function renderOptimal(){
 if(optPaintTimer!==null){clearTimeout(optPaintTimer);optPaintTimer=null}
 optPaintAt=performance.now();
 const text=t(optStatusKey)+(optRunState?' · '+t(optRunState.phase==='warmup'?'FREEZE_OPT_WARMUP':'HIGH_RUNG_PROGRESS')+' '+optRunState.rung+' / '+(optRunState.phase==='warmup'?optRunState.minimum:optRunState.options.maxRung):'');
 if(optStatus.textContent!==text)optStatus.textContent=text;
 renderControls();
 const count=optValue?.rows.length??0,changed=optPainted!==optValue||optPaintedLang!==lang;
 if(!changed&&optPaintedRows===count)return;
 const scrollTop=optDom?.wrap.scrollTop??0;
 if(changed){optResult.replaceChildren();optDom=null;optPaintedRows=0}
 optPainted=optValue;optPaintedLang=lang;
 if(!optValue?.best)return;
 const v=optValue,b=v.best,fields=[['LATE_FREEZE_OPTIMAL_BEST',String(b.rung)],['LATE_CYCLE_TIME',optFmt(b.time)+' s'],['LATE_HEAT',optFmt(b.heat)],['LATE_HOURLY',optInt(b.hourly)]];
 if(!optDom){
  const values=[...strip(optResult,fields).querySelectorAll('strong')];
  const wrap=node('div','late-history-scroll',optResult),table=node('table','late-history-table',wrap),head=node('tr','',node('thead','',table));
  for(const k of ['LATE_RUNG','LATE_CYCLE_TIME','LATE_HEAT','LATE_HOURLY'])label(head,k,'th');
  optDom={values,wrap,body:node('tbody','',table),chart:null,bestRow:null};
 }else fields.forEach(([,value],i)=>{if(optDom.values[i].textContent!==value)optDom.values[i].textContent=value});
 for(;optPaintedRows<count;optPaintedRows++){
  const r=v.rows[optPaintedRows],tr=node('tr','',optDom.body);
  tr.dataset.rung=r.rung;
  for(const value of [r.rung,optFmt(r.time)+' s',r.heat,optInt(r.hourly)])node('td','',tr,String(value));
 }
 if(optDom.bestRow?.dataset.rung!==String(b.rung)){
  optDom.bestRow?.classList.remove('late-optimal-best');
  optDom.bestRow=optDom.body.querySelector('[data-rung="'+b.rung+'"]');
  optDom.bestRow?.classList.add('late-optimal-best');
 }
 optDom.chart?.remove();
 drawOptimalChart(optResult,v.rows,b);
 optDom.chart=optResult.lastElementChild;optResult.insertBefore(optDom.chart,optDom.wrap);
 if(changed)optDom.wrap.scrollTop=scrollTop;
}
function queueOptimalRender(){
 if(optPaintTimer!==null)return;
 optPaintTimer=setTimeout(()=>{optPaintTimer=null;renderOptimal()},Math.max(0,250-(performance.now()-optPaintAt)));
}
function stopOptimal(key){optGeneration++;optWorker.cancel();optRunning=false;optStatusKey=key;renderOptimal()}
function clearOptimal(){optRunState=null;optValue=null;stopOptimal('LATE_FREEZE_OPTIMAL_IDLE')}
optMax.addEventListener('input',clearOptimal);
 $('simStartPreset')?.addEventListener('change',clearOptimal);
relicRange.addEventListener('input',clearOptimal);
optPower.addEventListener('input',()=>{const power=Number(optPower.value);if(optPower.value.trim()&&Number.isFinite(power)&&power>=OGDistortionDraft.minPower)OGDistortionDraft.update({power})});
optPower.addEventListener('change',()=>{const v=Number(optPower.value);if(optPower.value.trim()&&Number.isFinite(v))OGDistortionDraft.update({power:v});optPower.value=OGDistortionDraft.snapshot().power});
let lastOptPower=OGDistortionDraft.snapshot().power;
document.addEventListener('og:distortion-draft',()=>{const power=OGDistortionDraft.snapshot().power;if(power!==lastOptPower){lastOptPower=power;optPower.value=power;clearOptimal()}});
document.addEventListener('og:language',renderOptimal);
function optSchedule(id){
 if(!optRunning||id!==optGeneration)return;
 const state=optRunState,started=performance.now();
 if(!optWorker.submit({...state.options,resume:state.frame,phase:state.phase,elapsed:state.elapsed,simulated:state.simulated,sliceSeconds:state.slice},v=>{
  if(!optRunning||id!==optGeneration)return;
  Object.assign(state,{frame:v.frame,phase:v.phase,elapsed:v.elapsed,simulated:v.simulated,rung:v.rung,minimum:v.minimum});
  state.slice=Math.min(300,Math.max(.25,state.slice*250/Math.max(50,performance.now()-started)));
  for(const row of v.rows){optValue.rows.push(row);if(!optValue.best||row.hourly>optValue.best.hourly)optValue.best=row}
  if(v.complete||v.limit){stopOptimal(v.complete?'LATE_FREEZE_OPTIMAL_DONE':'LATE_FREEZE_OPTIMAL_PARTIAL');return}
  optSchedule(id);if(optRunning&&id===optGeneration)queueOptimalRender();
 },()=>stopOptimal('LATE_FREEZE_OPTIMAL_ERROR')))stopOptimal('LATE_FREEZE_OPTIMAL_ERROR');
}
function beginOptimal(){
 const maxRung=Number(optMax.value),power=OGDistortionDraft.snapshot().power;
 if(!Number.isInteger(maxRung)||maxRung<55||maxRung>100){optStatusKey='LATE_FREEZE_OPTIMAL_INVALID';renderOptimal();return}
 const options={startPreset:$('simStartPreset').value,lateProfile:OGGenesisRuntime.profile(Number(relicRange.value)),power,maxRung,achievementEffects:OGSimulationSettings.achievement()};
 const key=JSON.stringify([maxRung,power,options.lateProfile.L,options.achievementEffects,options.startPreset]);
 if(!optRunState||optRunState.key!==key||optStatusKey!=='HIGH_RUNG_STOPPED'){
  optRunState={options,key,phase:'warmup',frame:null,elapsed:0,simulated:0,slice:2,rung:0,minimum:OGGenesisBonuses.freezeRequiredRung(options.lateProfile.freeze)};
  optValue={rows:[],best:null};
 }
 optRunning=true;optStatusKey='LATE_FREEZE_OPTIMAL_RUNNING';renderOptimal();optSchedule(++optGeneration);
}
const optController=Object.freeze({begin:beginOptimal,pause:()=>{if(optRunning)stopOptimal('HIGH_RUNG_STOPPED')},reset:clearOptimal,state:()=>({running:optRunning,resumable:!!optRunState&&optStatusKey==='HIGH_RUNG_STOPPED'&&JSON.stringify(optRunState.options.achievementEffects)===JSON.stringify(OGSimulationSettings.achievement()),hasResult:!!optRunState,valid:Number.isInteger(Number(optMax.value))&&Number(optMax.value)>=55&&Number(optMax.value)<=100})});
highController=globalThis.OGHighRungCalculator.mount(highPane,{node,label,note,strip,target:highMax,relicRange,power:()=>OGDistortionDraft.snapshot().power,onChange:renderControls});
calcPrimary.onclick=()=>{const c=activeController();if(c.state().running)c.pause();else c.begin()};
calcReset.onclick=()=>activeController().reset();
for(const [i,b] of [...optimal.querySelectorAll('[role=tab]')].entries())b.addEventListener('click',()=>{
 if(i!==activeCalc)activeController().pause();
 activeCalc=i;optMax.parentElement.hidden=i!==0;highMax.parentElement.hidden=i!==1;renderControls();
});
document.addEventListener('og:language',renderControls);renderOptimal();renderControls();
let bonusPreviewCache=null;
let priorGenesisProgress={pct:0,peak:0,roundKey:null};
function updateResources(){
 const f=globalThis.OGSimulationSession?.frame(),state=globalThis.OGSimulationSession?.state()||{};
 repeatUI?.update();
 const G=OGGenesisBonuses,primordial=OGSimulationSettings.earlyUniverse();
 const rung=f?.genesis?.rung??0;
 const earlyProgress=primordial&&!f?.genesis&&globalThis.ogSimulationMode!=='case'&&!globalThis.ogOrbitalSession?SupernovaModel.primordialGenesis(f):null;
 const ready=!!(f?.genesis?.ready??earlyProgress?.ready)&&!!state.started;genesisAction.button.disabled=!ready||!!state.primordialCompleted;
 genesisReadyLabel.dataset.i=state.primordialCompleted?'LATE_PRIMORDIAL_COMPLETE':'LATE_GENESIS_READY';genesisReadyLabel.textContent=t(genesisReadyLabel.dataset.i);
 genesisAction.reward.hidden=!!earlyProgress;
genesisReady.hidden=!ready;genesisPending.hidden=ready;genesisAction.reward.textContent='+'+OGWide.formatSimulationValue(f?.genesis?.reward??0,lang);genesisAge.textContent=OGResetTimers.format(f?.genesis?.roundAge??(earlyProgress?state.cursor??0:0));
 const level=Number(relicRange.value);
 const config=f?.genesis?.requirementConfig??(primordial?{}:{...G.fullRequirement,relicLevel:level});
 const req=f?.genesis?.requirementLog??earlyProgress?.requirementLog??G.requirementLog(rung,config);
 const ratio=state.started?(f?.genesis?.progress??earlyProgress?.progress??0):0,pct=Math.max(0,Math.min(100,ratio*100)),pctText=pct.toFixed(1)+'%';
 const peak=state.started?f?.genesis?.peakGenesis??0:0,priorPct=priorGenesisProgress.pct,priorPeak=priorGenesisProgress.peak,roundKey=String(f?.totalGenesis??0)+'/'+String(f?.totalFreezes??0);
 const rising=state.started&&state.playing&&priorGenesisProgress.roundKey===roundKey&&OGWide.cmp(peak,priorPeak)>=0&&pct>priorPct;
 if(pct!==priorPct||priorGenesisProgress.roundKey!==roundKey||OGWide.cmp(peak,priorPeak)<0||!state.playing){
  d.classList.toggle('late-progress-rising',!!rising);genesisProgress.classList.toggle('late-progress-rising',!!rising);
 }
 priorGenesisProgress={pct,peak,roundKey};
 genesisProgressText.textContent=pctText;genesisProgress.firstElementChild.style.width=pct+'%';d.style.setProperty('--genesis-progress',pct+'%');
 for(const el of [d,genesisProgress]){el.setAttribute('aria-valuenow',String(pct));el.setAttribute('aria-label',t('LATE_PROGRESS'))}
 genesisConditionValues[0].textContent=String(rung);genesisConditionValues[1].textContent=G.formatRequirement(req);
 const mul=v=>'×'+(OGWide.formatSimulationValue(v,lang));
 genesisOriginNote.dataset.i=f?.genesis?'LATE_ORIGIN_NOTE':earlyProgress?'LATE_PRIMORDIAL_END_NOTE':'LATE_REPEAT_UNAVAILABLE';genesisOriginNote.textContent=t(genesisOriginNote.dataset.i);
 bonus.hidden=!!earlyProgress;genesisFooter.hidden=!!earlyProgress;
 const total=f?.genesis?.totalOrigin??0;genesisBalance.textContent=f?.genesis?OGWide.formatSimulationValue(f.genesis.origin??0,lang):'—';const count=f?.totalGenesis??f?.genesis?.totalGenesis??0;genesisCount.textContent=!f?.genesis?'—':Number.isSafeInteger(count)?String(count):OGWide.formatSimulationValue(count,lang);
 // A stopped/unstarted simulation still has the stage-0 and stage-1 preview.
 let defaultGain=9;if(!primordial&&!f?.genesis){if(bonusPreviewCache?.level!==level){const p=OGGenesisRuntime.profile(level),s=OGGenesisRuntime.initial(p);bonusPreviewCache={level,gain:OGGenesisRuntime.reward({blackhole:OGGenesisRuntime.lowerSeed(s,p).blackhole},s,p)}}defaultGain=bonusPreviewCache.gain}
 const nextTotal=total+(f?.genesis?.reward??defaultGain);
 const values0=[f?.genesis?.production??G.productionFromOrigin(total),f?.genesis?.timeFlow??G.timeFlowFromOrigin(total)],values1=[f?.genesis?.nextProduction??G.productionFromOrigin(nextTotal),f?.genesis?.nextTimeFlow??G.timeFlowFromOrigin(nextTotal)];
 [values0,values1].forEach((v,i)=>v.forEach((x,j)=>{const text=mul(x);if(bonusValues[i][j].textContent!==text)bonusValues[i][j].textContent=text}));
 if(freezeFields){
   freezeFields.action.disabled=!f?.freeze?.ready||!state.started;
  const freezeConfig=f?.freeze?.config??(primordial?{}:G.fullFreeze);
  const preview=G.freezePreview({rung,requirementConfig:config,requirementLog:req,freezeConfig,requiredRung:f?.freeze?.requiredRung,heatPerRung:f?.freeze?.heatPerRung,resetRequirementLog:f?.freeze?.resetRequirementLog??G.requirementLog(0,{...config,distortionLevel:0})});
  const heatText=n=>OGWide.formatSimulationValue(n,lang);
  freezeFields.stats[0].textContent=String(rung);freezeFields.stats[1].textContent=String(preview.minimum);
  freezeFields.stats[2].textContent=heatText(preview.perRung);
  freezeFields.heatNumber.textContent='+'+heatText(Math.floor(preview.reward));freezeFields.reward.textContent=freezeFields.heatNumber.textContent;
  const stage=f?.freeze?.stage??0;
  freezeFields.stageRows.forEach((row,i)=>{row.classList.toggle('is-current',i===stage);row.setAttribute('aria-current',i===stage?'step':'false')});
  const passed=!!f?.freeze?.passed;
  const waitLabel=freezeFields.stageRows[1].querySelector('span');
  waitLabel.dataset.i='LATE_FREEZE_WAIT';waitLabel.textContent=t('LATE_FREEZE_WAIT');
   const opportunityLabel=freezeFields.stageRows[2].querySelector('span');
   const opportunityKey=passed?'LATE_FREEZE_PASSED':'LATE_FREEZE_READY';
   opportunityLabel.dataset.i=opportunityKey;opportunityLabel.textContent=t(opportunityKey);
  const next=f?.freeze?.nextReward??G.freezeReward(rung+1,preview.minimum,preview.perRung);
  freezeFields.statusText.textContent=stage===0?t('LATE_FREEZE_BELOW',{MIN:preview.minimum,RUNG:rung}):t('LATE_FREEZE_NOW_NEXT',{NOW:heatText(preview.reward),NEXT:heatText(next)});
  const previous=heatText(f?.freeze?.previousHourly??0);
  freezeFields.hourlyText.textContent=stage===0?t('LATE_FREEZE_PREVIOUS_ONLY',{PREVIOUS:previous}):t('LATE_FREEZE_CURRENT_HOURLY',{CURRENT:heatText(f?.freeze?.currentHourly??0),PREVIOUS:previous});
  freezeFields.baseRequirement.textContent=G.formatRequirement(G.requirementLog(rung))+' → '+G.formatRequirement(G.requirementLog(0));
  const constant=G.requirementMultiplier({...config,distortionLevel:0});
  freezeFields.constantFactor.textContent='×'+constant.toFixed(5)+' → ×'+constant.toFixed(5);
  freezeFields.distFactor.textContent='×'+(1+.05*(config.distortionLevel??0)).toFixed(2)+' → ×1.00';
  freezeFields.requirement.textContent=G.formatRequirement(preview.requirementLog)+' → '+G.formatRequirement(preview.resetRequirementLog);
  freezeFields.resetRung.textContent=rung+' → 0';
 }
 const fmt=v=>OGWide.formatSimulationValue(v??0,lang);
 const ms=Math.max(0,Math.round((state.cursor||0)*1000)),time=String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
 if(freezeHistoryFields){
  const history=state.started?(f?.freeze?.history??[]):[],stats=state.started?f?.freeze:null;
  const stamp=seconds=>{const ms=Math.max(0,Math.round((seconds??0)*1000));return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
  const key=JSON.stringify([lang,history,stats?.deepest,stats?.fastest,stats?.largest,state.started?f?.totalFreezes:0,state.started?f?.totalHeat:0]);
  if(key!==freezeHistoryKey){
   freezeHistoryKey=key;const {body}=freezeHistoryFields;
   const vals=[state.started?(f?.totalFreezes??0):0,stats?.deepest??0,stamp(stats?.fastest),stats?.largest??0,state.started?(f?.totalHeat??0):0];
   vals.forEach((v,i)=>freezeHistoryFields.stats[i].textContent=typeof v==='string'?v:fmt(v));
   body.replaceChildren();
   if(!history.length){const td=label(node('tr','',body),'LATE_RECORD_EMPTY','td');td.colSpan=6}
   else for(const e of history.slice().reverse()){
    const tr=node('tr','',body);
    for(const v of [e.number,e.rung,fmt(e.gain),stamp(e.duration),fmt(e.hourly),stamp(e.at)])node('td','',tr,String(v))
   }
  }
 }
 const values={lateVOrigin:f?.genesis?.origin,lateVTotalOrigin:f?.genesis?.totalOrigin,lateVTotalGenesis:f?.genesis?.totalGenesis,lateVIShards:f?.multiverse?.shards,lateVITotalShards:f?.totalShards,lateVIIHeat:f?.freeze?.heat,lateVIITotalHeat:f?.totalHeat,lateVIITotalFreeze:f?.totalFreezes};
 for(const era of ['V','VI','VII']){values['late'+era+'Energy']=f?.energy;values['late'+era+'Time']=time}
 for(const [id,value] of Object.entries(values)){const e=$(id);if(e){const v=id.endsWith('Time')?value:value==null&&['lateVOrigin','lateVTotalOrigin','lateVTotalGenesis'].includes(id)?'—':fmt(value);if(e.textContent!==v)e.textContent=v}}
}
$('simStartPreset')?.addEventListener('change',updateResources);document.addEventListener('og:distortion-draft',()=>{if(globalThis.OGSimulationSession?.frame()?.genesis)globalThis.ogNovaControls?.refreshAutomation()});document.addEventListener('og:simulation-frame',updateResources);document.addEventListener('og:view',updateResources);document.addEventListener('og:language',updateResources);updateResources();

})();

;
/* Generated from false-vacuum-estimate.js; analytical per-wall expectations, not a guaranteed route. */
globalThis.OGFalseVacuumEstimateResult=Object.freeze({
  "method": "expected-value",
  "rows": [
    {
      "policy": "none",
      "seconds": 16463.666666666664,
      "vacuum": 2292487.907743999,
      "crystals": 755,
      "ash": 755,
      "pairs": 0,
      "spentVacuum": 3265000,
      "earnedVacuum": 5557487.907743999,
      "spentHeat": 1742,
      "bubbles": 151,
      "research": 12,
      "valley": 5,
      "charges": 0,
      "ripeningProgress": 80
    },
    {
      "policy": "earlyPartial",
      "seconds": 16463.666666666664,
      "vacuum": 3000731.4140960006,
      "crystals": 755,
      "ash": 755,
      "pairs": 10,
      "spentVacuum": 3265000,
      "earnedVacuum": 6265731.4140960025,
      "spentHeat": 1742,
      "bubbles": 151,
      "research": 12,
      "valley": 5,
      "charges": 0,
      "ripeningProgress": 80
    },
    {
      "policy": "earlyAll",
      "seconds": 17363.666666666664,
      "vacuum": 5021948.422496,
      "crystals": 805,
      "ash": 805,
      "pairs": 15,
      "spentVacuum": 3265000,
      "earnedVacuum": 8286948.422496002,
      "spentHeat": 1742,
      "bubbles": 161,
      "research": 12,
      "valley": 5,
      "charges": 0,
      "ripeningProgress": 80
    },
    {
      "policy": "lateAll",
      "seconds": 19163.666666666664,
      "vacuum": 4722382.178443998,
      "crystals": 905,
      "ash": 905,
      "pairs": 15,
      "spentVacuum": 3265000,
      "earnedVacuum": 7987382.178444,
      "spentHeat": 1742,
      "bubbles": 181,
      "research": 12,
      "valley": 5,
      "charges": 0,
      "ripeningProgress": 80
    }
  ]
});

;
/* X: read-only game reference. No production or random outcomes. */
(function(){
'use strict';
const host=document.getElementById('falseVacuum');
const types=['#46e0e8','#ffd060','#ffa064','#7c84ff','#c6e6ff','#f2ecff'].map(color=>({color}));
function el(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e}
function label(parent,k,tag='span',cls=''){const e=el(tag,cls,parent,t(k));e.dataset.i=k;return e}
function resource(p,kind,key,v){const e=el('b','og-resource-value',p,v.toLocaleString('en-US'));e.dataset.resource=kind;e.dataset.resourceLabel=key;e.title=t(key);e.setAttribute('aria-label',t(key)+' '+e.textContent);return e}
function panel(p,key){const c=el('section','fv-panel',p);label(c,key,'h3');return c}
function note(p,key){return label(p,key,'p','late-note')}
// OGVacuumBoard._XTab0..3: bubbles, research, landscape, shop.
const consolePanel=OGReferencePanel.card(host,'01','FV_CONSOLE','fv-console-panel'),tabBar=OGReferencePanel.tabs(consolePanel),tabContent=el('div','late-tab-content',consolePanel),tabs=new Map();
const tabSpecs=[['bubbles','FV_TAB_BUBBLES'],['research','FV_RESEARCH_PANEL'],['landscape','FV_TERRAIN'],['shop','SOURCE_VACUUM_SHOP']];
function selectTab(id){if(!tabs.has(id))id='bubbles';for(const [key,{button,pane}] of tabs){const selected=key===id;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;pane.hidden=!selected;}safeStorage.setItem('og-fv-tab',id);OGPageRoute.changed('false-vacuum');}
for(const [i,[id,key]] of tabSpecs.entries()){
 const button=label(tabBar,key,'button');button.type='button';button.id='fv-tab-'+id;button.setAttribute('role','tab');button.dataset.fvTab=id;
 const pane=el('div','late-tab-pane',tabContent);pane.id='fv-pane-'+id;pane.dataset.fvPane=id;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby',button.id);button.setAttribute('aria-controls',pane.id);
 button.addEventListener('click',()=>selectTab(id));button.addEventListener('keydown',event=>{const k=event.key,j=k==='ArrowLeft'?(i+3)%4:k==='ArrowRight'?(i+1)%4:k==='Home'?0:k==='End'?3:null;if(j!==null){event.preventDefault();const next=tabSpecs[j][0];selectTab(next);tabs.get(next).button.focus();}});
 tabs.set(id,{button,pane});
}
OGPageRoute.register('false-vacuum','',{primary:true,read:()=>[[...tabs].find(([,x])=>!x.pane.hidden)?.[0]||'bubbles'],apply:parts=>{if(parts.length!==1||!tabs.has(parts[0]))return false;selectTab(parts[0]);return true}});
selectTab(safeStorage.getItem('og-fv-tab')||'bubbles');
const bubbles=panel(tabs.get('bubbles').pane,'FV_TYPES'),research=panel(tabs.get('research').pane,'FV_RESEARCH_PANEL'),terrain=panel(tabs.get('landscape').pane,'FV_TERRAIN');
const left=el('section','fv-type-section',bubbles);const bubbleGrid=el('div','fv-bubble-grid',bubbles),right=el('section','fv-mechanic-card fv-right',bubbleGrid);
const slots=el('div','fv-slot-display',left);for(let i=0;i<OGFalseVacuumData.base.slots;i++)el('i','fv-slot',slots);note(left,'FV_SLOT_NOTE');
const typesGrid=el('div','fv-type-grid',left),cards=[];
const info=el('div','late-detail fv-type-detail',left),name=el('strong','',info),effect=el('p','',info);
let chosen=0;
function pick(i){chosen=i;cards.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));name.textContent=t('FV_'+i);effect.textContent=t('FV_EFFECT_'+i);info.style.setProperty('--fv-color',types[i].color)}
types.forEach((x,i)=>{const b=el('button','fv-type',typesGrid);b.type='button';b.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',b);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',b,'×'+3**i);cards.push(b);b.onclick=()=>pick(i)});
function selectType(i){pick(i);globalThis.OGFormulaPrefab?.selectCurrent('X','vacuum:'+i)}
cards.forEach((b,i)=>b.onclick=()=>selectType(i));
globalThis.ogInspectVacuum=i=>{document.querySelector('[data-view-target=false-vacuum]').click();selectTab('bubbles');selectType(Number(i));requestAnimationFrame(()=>{const c=cards[Number(i)];c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
pick(0);
const modes=el('div','fv-mode-row',left);label(modes,'FV_GENERATION','div');label(modes,'FV_COLLISION','div');
label(right,'FV_LAYER','h3');const layers=el('div','fv-layers',right);
OGFalseVacuumData.depths.forEach((x,i)=>{const layer=el('div','fv-layer'+(i>=3?' fv-risk':''),layers,x);layer.title=i>=3?t('FV_RISK'):''});note(right,'FV_LAYER_NOTE');
 const rewardRows=el('div','fv-layer-rewards',right);
 for(const k of ['FV_LAYER_II_REWARD','FV_LAYER_III_REWARD','FV_LAYER_IV_REWARD'])note(rewardRows,k);
const collision=el('section','fv-mechanic-card fv-collision-card',bubbleGrid);
label(collision,'FV_COMBOS','h3');
const matrix=el('div','fv-combos',collision);matrix.setAttribute('role','grid');
function dot(parent,i){const d=el('i','fv-dot',parent);d.style.setProperty('--fv-color',types[i].color);d.title=t('FV_'+i);return d}
const comboLabels=[],headerDots=[];
const corner=el('div','fv-combo-heading',matrix);corner.setAttribute('aria-hidden','true');
for(let i=1;i<6;i++)headerDots.push([dot(el('div','fv-combo-heading',matrix),i),i]);
for(let i=0;i<5;i++){
 headerDots.push([dot(el('div','fv-combo-heading',matrix),i),i]);
 for(let j=1;j<6;j++){
  const cell=el('div',j>i?'fv-combo-cell':'fv-combo-blank',matrix,j>i?'◇':'');
  if(j>i){cell.setAttribute('role','gridcell');cell.title=t('FV_'+i)+' × '+t('FV_'+j);cell.setAttribute('aria-label',cell.title);comboLabels.push([cell,i,j])}
  else cell.setAttribute('aria-hidden','true');
 }
}
note(collision,'FV_COMBO_NOTE');
const rewrites=el('section','fv-mechanic-card',bubbles);label(rewrites,'FV_REWRITES','h3');
const rewriteCards=el('div','fv-rewrite-list',rewrites);
note(rewrites,'FV_REWRITE_NOTE');
for(const r of OGFalseVacuumData.rewrites){
 const b=el('button','late-detail fv-rewrite-card',rewriteCards);b.type='button';b.dataset.fvRewrite=r.id;b.setAttribute('aria-pressed','false');
 label(b,r.attribute,'strong','fv-item-name');
 const row=el('div','fv-rewrite-effect',b);el('span','fv-rewrite-factor',row,r.factors.map(v=>'×'+v).join(' / '));
 b.onclick=()=>{for(const c of rewriteCards.children)c.setAttribute('aria-pressed',String(c===b));globalThis.OGFormulaPrefab?.selectCurrent('X','rewrite:'+r.id)};
}
globalThis.ogInspectVacuumRewrite=id=>{
 document.querySelector('[data-view-target=false-vacuum]').click();selectTab('bubbles');
 const b=[...rewriteCards.children].find(c=>c.dataset.fvRewrite===id);
 b?.click();requestAnimationFrame(()=>{b?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(b)});
};
const researchScroll=el('div','fv-research-scroll',research),researchGrid=el('div','fv-research-grid',researchScroll),researchCards=[];
OGFalseVacuumData.researchLayout.forEach((ids,i)=>{
 const col=el('div','fv-research-valley',researchGrid);col.dataset.valley=String(i+1);col.style.setProperty('--fv-color',types[i].color);
 const head=el('div','fv-research-heading',col);el('i','fv-dot',head);const title=el('span','fv-research-heading-title',head);const number=el('span','fv-research-valley-number',title,t('FV_VALLEY_NUMBER',{NUMBER:i+1}));number.dataset.valleyNumber=String(i+1);label(title,'FV_'+i,'strong');
 for(const [j,id] of ids.entries()){
  if(id===null){const blank=el('div','fv-research-blank',col);blank.setAttribute('aria-hidden','true');blank.dataset.researchRow=String(j+1);continue;}
  const r=OGFalseVacuumData.research.find(x=>x.id===id);
  const c=el('button','late-detail fv-research-card',col);c.type='button';c.dataset.fvResearch=r.id;c.dataset.researchRow=String(j+1);c.setAttribute('aria-pressed','false');
  label(c,'FV_R_'+r.id,'strong','fv-item-name');label(c,'FV_R_EFFECT_'+r.id,'span','fv-research-effect');
  const cost=el('div','fv-research-cost',c);resource(cost,'vacuum','FV_ENERGY',r.energy);resource(cost,'heat','FV_HEAT',r.heat);
  researchCards.push(c);c.onclick=()=>{researchCards.forEach(x=>x.setAttribute('aria-pressed',String(x===c)));globalThis.OGFormulaPrefab?.selectCurrent('X','research:'+r.id)};
 }
});
globalThis.ogInspectVacuumResearch=id=>{document.querySelector('[data-view-target=false-vacuum]').click();selectTab('research');const c=researchCards.find(x=>x.dataset.fvResearch===id);c?.click();requestAnimationFrame(()=>{c?.scrollIntoView({block:'center'});globalThis.ogFlashFormulaTarget?.(c)})};
const totals=el('div','fv-research-total',research);label(totals,'FV_RESEARCH_TOTAL','strong');
const sums=OGFalseVacuumData.research.reduce((a,r)=>[a[0]+r.energy,a[1]+r.heat],[0,0]);
resource(totals,'vacuum','FV_ENERGY',sums[0]);resource(totals,'heat','FV_HEAT',sums[1]);
label(terrain,'FV_VALLEYS','h3');note(terrain,'FV_VALLEY_NOTE');
const chart=el('div','fv-terrain-chart',terrain),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 1100 244');svg.setAttribute('role','img');chart.append(svg);
function svgEl(tag,attrs,parent=svg){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e}
// OGVacuumBoard.Potential; the original scene uses 47 segments between x=.02 and .98.
const landscape=OGFalseVacuumData.terrain,xy=x=>[landscape.plotX+landscape.plotWidth*x,16+landscape.plotHeight*(1-OGFalseVacuumData.potential(x))];
const terrainPoints=Array.from({length:landscape.points},(_,i)=>xy(landscape.first+(landscape.last-landscape.first)*i/(landscape.points-1)));
svgEl('polyline',{points:terrainPoints.map(p=>p.map(v=>v.toFixed(4)).join(',')).join(' '),fill:'none',stroke:'#edf2ff','stroke-opacity':.8,'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round','data-fv-landscape':''});
types.forEach((x,i)=>{
 const [cx,cy]=xy(landscape.centers[i]);const g=svgEl('g',{'data-fv-valley-marker':i+1});
 svgEl('circle',{cx,cy,r:14,fill:x.color,'fill-opacity':.9,stroke:'#0c1527','stroke-width':2},g);
 const tx=svgEl('text',{x:cx,y:cy+5,'text-anchor':'middle',fill:'#101827','font-size':14,'font-weight':'700'},g);tx.textContent=i+1;
 const title=svgEl('title',{},g);title.textContent=t('FV_'+i);
});
document.addEventListener('og:language',()=>{svg.setAttribute('aria-label',t('FV_TERRAIN'));for(const g of svg.querySelectorAll('[data-fv-valley-marker]'))g.querySelector('title').textContent=t('FV_'+(Number(g.dataset.fvValleyMarker)-1));});svg.setAttribute('aria-label',t('FV_TERRAIN'));
const valleys=el('div','fv-valleys',terrain);types.forEach((x,i)=>{const c=el('div','late-detail fv-valley',valleys);c.style.setProperty('--fv-color',x.color);const title=el('span','fv-item-title',c);el('i','fv-dot',title);label(title,'FV_'+i,'strong');el('span','fv-type-factor',c,'×'+3**i);if(i>0){const req=OGFalseVacuumData.digCosts[i-1],line=el('div','fv-research-cost',c);resource(line,'vacuum','FV_ENERGY',req.energy);resource(line,'heat','FV_HEAT',req.heat);const count=el('div','late-rule-line',c);label(count,'SOURCE_VACUUM_DIG_COUNT');el('b','',count,String(req.count))}});
note(terrain,'FV_TERRAIN_NOTE');
const shop=panel(tabs.get('shop').pane,'SOURCE_VACUUM_SHOP'),shopCards=el('div','fv-rewrite-list',shop),D=OGFalseVacuumData;
const params=el('div','late-detail',shop);shop.insertBefore(params,shopCards);
function field(parent,key,tag='select'){
 const row=el('label','late-rule-line',parent);label(row,key);const input=el(tag,'',row);input.style.maxWidth='55%';input.addEventListener('change',updateShop);return input;
}
function options(input,values,formatter=String){const old=input.value;input.replaceChildren();for(const v of values){const o=el('option','',input,formatter(v));o.value=v;}if(values.some(v=>String(v)===old))input.value=old;}
const valley=field(params,'FV_VALLEYS'),wall=field(params,'FV_WALL_ENERGY'),gap=field(params,'FV_SHOP_RUNG_GAP','input'),pairs=field(params,'FV_COMBO_COUNT');
valley.dataset.fvShopValley='';gap.type='number';gap.min='0';gap.max='25';gap.step='1';gap.value='25';
options(valley,[0,1,2,3,4,5],v=>t('FV_VALLEY_NUMBER',{NUMBER:v+1}));valley.value='4';
function available(){const v=+valley.value;const maxWall=v>=4?3:v>=2?2:1,maxPairs=v>=2?v*(v+1)/2:0;options(wall,Array.from({length:maxWall+1},(_,i)=>i),i=>'×'+D.wallMultiplier(i).toFixed(3).replace(/0+$/,'').replace(/\.$/,''));options(pairs,Array.from({length:maxPairs+1},(_,i)=>i));wall.value=String(maxWall);pairs.value=String(maxPairs);}
available();
const fullRow=el('div','late-rule-line',params);label(fullRow,'SOURCE_VACUUM_FULL_NEWEST');const full=resource(fullRow,'vacuum','FV_ENERGY',0);
const cardsShop=[];
for(const [title,desc,key,max] of [['SOURCE_VACUUM_BRACE','SOURCE_VACUUM_BRACE_NOTE','SOURCE_VACUUM_BRACE_COUNT',null],['SOURCE_VACUUM_RIPE','SOURCE_VACUUM_RIPE_NOTE','SOURCE_VACUUM_RIPE_COUNT',4]]){
 const card=el('div','late-detail fv-rewrite-card',shopCards);card.style.cursor='default';label(card,title,'strong');note(card,desc);
 const count=field(card,key,max==null?'input':'select');if(max==null){count.type='number';count.min='0';count.max='2147483647';count.step='1';count.value='0';}else options(count,[0,1,2,3,4]);
 const cost=el('div','late-rule-line',card);label(cost,'SN_TERM_COST');const value=resource(cost,'vacuum','FV_ENERGY',0);value.dataset.fvShopPrice=max==null?'hold':'ripe';count.dataset.fvShopCount=max==null?'hold':'ripe';cardsShop.push({count,value,ripe:max!=null});
}
function setPrice(e,v){e.textContent=v==null?'—':Math.ceil(v).toLocaleString('en-US');e.title=t('FV_ENERGY');e.setAttribute('aria-label',e.title+' '+e.textContent);}
function updateShop(){const v=+valley.value,d=D.fullDecayNewest({valley:v,wallLevel:+wall.value,rungGap:Math.max(0,Math.min(25,Math.floor(Number(gap.value)||0))),pairs:+pairs.value});setPrice(full,Math.floor(d+1e-9));
 for(const c of cardsShop){const n=Math.max(0,Math.floor(Number(c.count.value)||0));setPrice(c.value,c.ripe?D.ripePrice(d,n,v):D.holdPrice(d,n));}}
valley.addEventListener('change',()=>{available();updateShop()});updateShop();
document.addEventListener('og:language',()=>{options(valley,[0,1,2,3,4,5],v=>t('FV_VALLEY_NUMBER',{NUMBER:v+1}));updateShop()});


// A short comparison, separate from the in-game console; no operation-by-operation guide.
const estimateData=OGFalseVacuumEstimateResult;
const {title:estimateTitle}=OGReferencePanel.analysisHeading(host,'FV_CLEAR_ESTIMATE');estimateTitle.id='fvEstimateTitle';
OGPageRoute.section('false-vacuum','clear-estimate',()=>estimateTitle.closest('.og-analysis-heading'));
const estimatePanel=el('section','late-panel fv-estimate-panel',host);estimatePanel.setAttribute('aria-labelledby',estimateTitle.id);
note(estimatePanel,'FV_ESTIMATE_ASSUMPTIONS');
const required=el('div','late-rule-line',estimatePanel);label(required,'SOURCE_VACUUM_DIG_COUNT');el('b','',required,String(D.digCosts.at(-1).count));
const costTotal=items=>items.reduce((sum,item)=>({vacuum:sum.vacuum+item.energy,heat:sum.heat+item.heat}),{vacuum:0,heat:0});
const digCost=costTotal(D.digCosts),researchCost=costTotal(D.research),totalCost={vacuum:estimateData.rows[0].spentVacuum,heat:estimateData.rows[0].spentHeat};
for(const [key,cost] of [['FV_ESTIMATE_DIG_COST',digCost],['FV_ESTIMATE_RESEARCH_COST',researchCost],['FV_ESTIMATE_TOTAL_COST',totalCost]]){
 const row=el('div','late-rule-line',estimatePanel);label(row,key);const amount=el('span','cw-route-costs',row);resource(amount,'vacuum','FV_ENERGY',Math.round(cost.vacuum));resource(amount,'heat','FV_HEAT',Math.round(cost.heat));
}
const estimateScroll=el('div','late-history-scroll',estimatePanel),estimateTable=el('table','late-history-table',estimateScroll);estimateTable.dataset.fvEstimate='';
const estimateHead=el('tr','',el('thead','',estimateTable));for(const key of ['FV_ESTIMATE_POLICY','FV_COMBO_COUNT','FV_ESTIMATE_BUBBLES','FV_ESTIMATE_TIME','FV_ESTIMATE_VE_GAIN','FV_ESTIMATE_VE_REMAIN','FV_CRYSTALS','FV_ASH'])label(estimateHead,key,'th');
const estimateBody=el('tbody','',estimateTable),estimateTimes=[];
function formatEstimateTime(seconds){const n=Math.round(seconds);return Math.floor(n/3600)+t('SOURCE_TRANSIENT_HOUR')+' '+Math.floor(n%3600/60)+t('SOURCE_TRANSIENT_MINUTE')+' '+n%60+t('SOURCE_TRANSIENT_SECOND');}
for(const row of estimateData.rows){
 const tr=el('tr','',estimateBody);tr.dataset.fvEstimatePolicy=row.policy;const title=label(tr,'FV_ESTIMATE_'+row.policy,'td');title.style.textAlign='left';
 el('td','',tr,String(Math.round(row.pairs)));el('td','',tr,String(Math.round(row.bubbles)));const time=el('td','',tr,formatEstimateTime(row.seconds));estimateTimes.push([time,row.seconds]);
 for(const [kind,key,value] of [['vacuum','FV_ESTIMATE_VE_GAIN',row.earnedVacuum],['vacuum','FV_ESTIMATE_VE_REMAIN',row.vacuum],['crystal','FV_CRYSTALS',row.crystals],['ash','FV_ASH',row.ash]])resource(el('td','',tr),kind,key,Math.round(value));
}
document.addEventListener('og:language',()=>{for(const [e,seconds] of estimateTimes)e.textContent=formatEstimateTime(seconds)});
document.addEventListener('og:language',()=>{pick(chosen);for(const e of host.querySelectorAll('[data-resource-label]')){e.title=t(e.dataset.resourceLabel);e.setAttribute('aria-label',e.title+' '+e.textContent)}for(const e of researchGrid.querySelectorAll('[data-valley-number]'))e.textContent=t('FV_VALLEY_NUMBER',{NUMBER:e.dataset.valleyNumber});for(const [i,e] of [...layers.children].entries())e.title=i>=3?t('FV_RISK'):'';for(const [e,i] of headerDots)e.title=t('FV_'+i);for(const [e,i,j] of comboLabels){e.title=t('FV_'+i)+' × '+t('FV_'+j);e.setAttribute('aria-label',e.title)}});
})();
