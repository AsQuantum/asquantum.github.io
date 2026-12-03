function calculatedGrowthLog10(){const k=val('kObs'),p=val('power'),tau=val('currentTau');return k>0&&p>0&&tau>0?k*p*tau:NaN;}
function derivedUpdate(){
 $('qDisplay').textContent='q = '+format(val('qCombined'),5);
 const p=val('power'),k=val('kObs'),g=calculatedGrowthLog10();
 $('growthDisplay').textContent='P_max = '+format(p,6)+' · K_final = '+(Number.isFinite(k)&&val('currentTau')>0?format(k*val('currentTau'),10):'—')+' · v = '+(Number.isFinite(g)?'10^'+format(g,7):'—');
 $('targetParams').textContent='k = '+format(val('k'),8)+' · k_bonus = '+format(val('k_bonus'),8);
 $('growthPreview').textContent=(t('LEGACY_TEXT_000'))+(Number.isFinite(g)?g.toFixed(6):'—');
}
function recalc(){applyTimeCalibration();derivedUpdate();computeDebuffs();computeFreeze();}
if(!safeStorage.getItem('og-qCombined') && safeStorage.getItem('og-qTree'))safeStorage.setItem('og-qCombined',String((Number(safeStorage.getItem('og-qTree'))||0)+(Number(safeStorage.getItem('og-qMulti'))||0)));
if(safeStorage.getItem('og-bonus')&&!safeStorage.getItem('og-k_bonus'))safeStorage.setItem('og-k_bonus',safeStorage.getItem('og-bonus'));

if(safeStorage.getItem('og-freezeCalTau')!==null){const oldTau=safeStorage.getItem('og-freezeCalTau'),oldCurrent=safeStorage.getItem('og-currentTau');if(oldCurrent===oldTau)safeStorage.setItem('og-currentTau','1');safeStorage.removeItem('og-freezeCalTau');}
document.querySelectorAll('input:not([type=checkbox]):not([data-orbital]):not([data-orbital-ui])').forEach(el=>{const key='og-'+el.id;if(safeStorage.getItem(key)!==null)el.value=safeStorage.getItem(key);el.addEventListener('input',()=>{safeStorage.setItem(key,el.value);if(['freezeCalLevel','freezeCalMinutes','freezeCalPower','freezeCalMassEffect','timeCalPrior','k','k_bonus','qCombined'].includes(el.id))pendingUserCalibration=true;recalc();});el.addEventListener('blur',()=>{const v=arithmetic(el.value);if(Number.isFinite(v)){el.value=String(Number(v.toPrecision(12)));safeStorage.setItem(key,el.value);recalc();}});});

$('language').addEventListener('change',()=>{lang=$('language').value;safeStorage.setItem('og-lang',lang);translate()});
function scientificLog10(raw){
 const expr=String(raw).trim();const evaluated=arithmetic(expr);if(Number.isFinite(evaluated)&&evaluated>0)return Math.log10(evaluated);const m=expr.match(/^([+]?(?:\d+(?:\.\d*)?|\.\d+))(?:[eE]([+-]?\d+))?$/);
 if(!m)return NaN;
 const coefficient=Number(m[1]);if(!(coefficient>0))return NaN;
 const exponent=Number(m[2]||0);if(!Number.isFinite(exponent))return NaN;
 return Math.log10(coefficient)+exponent;
}

let orbitalSection=safeStorage.getItem('og-orbital-section')==='map'?'map':'orbit';
function setView(view){
 const views=['parameters','orbital','supernova','multiverse','freeze'];if(!views.includes(view))view='parameters';
 document.querySelectorAll('[data-view]').forEach(el=>{el.hidden=el.dataset.view!==view});
 document.querySelectorAll('[data-view-target]').forEach(el=>{const active=el.dataset.viewTarget===view&&(!el.dataset.orbitalSection||el.dataset.orbitalSection===orbitalSection);el.classList.toggle('active',active);el.setAttribute('aria-current',active?'page':'false')});
 $('freezePanel').classList.toggle('hidden',view!=='freeze');
 $('debuffPanel').classList.toggle('hidden',view!=='multiverse');
 safeStorage.setItem('og-view',view);
 if(view==='freeze')requestAnimationFrame(()=>{computeFreeze();syncFreezeScrollSize()});
 document.dispatchEvent(new CustomEvent('og:view',{detail:view}));
}
function setTab(tab){setView(tab==='debuff'?'multiverse':tab)}
document.querySelectorAll('[data-view-target]').forEach(el=>el.addEventListener('click',()=>{const wasOrbital=!$('view-orbital').hidden;if(el.dataset.orbitalSection){orbitalSection=el.dataset.orbitalSection;safeStorage.setItem('og-orbital-section',orbitalSection)}setView(el.dataset.viewTarget);if(el.dataset.orbitalSection==='map'){requestAnimationFrame(()=>{const y=$('starSection').getBoundingClientRect().top+window.scrollY-document.querySelector('.app-header').getBoundingClientRect().height-12;window.scrollTo({top:Math.max(0,y),behavior:'smooth'})})}else window.scrollTo({top:0,behavior:wasOrbital&&el.dataset.orbitalSection==='orbit'?'smooth':'instant'})}));
document.querySelectorAll('input:not([type=checkbox]):not([data-orbital]):not([data-orbital-ui])').forEach(input=>input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur();const v=arithmetic(input.value);if(Number.isFinite(v)){input.value=String(Number(v.toPrecision(12)));if(input.id)safeStorage.setItem('og-'+input.id,input.value);if(['freezeCalLevel','freezeCalMinutes','freezeCalPower','freezeCalMassEffect','timeCalPrior','k','k_bonus','qCombined'].includes(input.id))pendingUserCalibration=true;recalc()}}}));

