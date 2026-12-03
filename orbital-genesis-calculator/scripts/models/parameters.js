const format=(v,d=3)=>Number.isFinite(v)?v.toFixed(d):'—';
function F(n){const k=val('k'),bonus=val('k_bonus');if(n<1)return 0;return 1000*bonus*(n<=20?1:Math.pow(k,n-20));}
// Instant mode: conditions are checked continuously within each fixed window; only the number of settlements per window is capped.
// Stateful simulation: mass continues growing while automation waits.
// Invert the Big Freeze elapsed-time model for g = K_obs * P_max.
// K_obs already includes time flow at measurement. Current tau is a relative correction with measured conditions as 1; do not divide by unknown measured tau.
function simulateFreezeElapsed(reachedLevel,priorReachedLevel,g,intervalMinutes,massEffectOverride){
 if(reachedLevel<0)return 0;
 const q=val('qCombined'),e=massEffectOverride===undefined?val('massEffect'):massEffectOverride;
 if(!(q>=0&&q<=1&&e>0&&g>0&&priorReachedLevel>=0))return NaN;
 // All inputs are reached/current levels. Reaching N means Genesis N-1 just completed.
 // At displayed/current level P, Genesis P-1 was last completed. Its final mass is F(P-1).
 // First inherit once to obtain the initial mass of Genesis P; the Big Freeze reset then inherits that initial mass again into Lv0.
 // Thus the Lv0 starting mass follows F(P-1) * q * q, not merely F(P-1) * q.
 // Reaching N then checks target thresholds F(1)..F(N); F(0)=0 is not an extra Genesis step.
 let massExp=F(priorReachedLevel-1)/e*q,elapsed=0;
 for(let level=1;level<=reachedLevel;level++){
  massExp*=q;
  const required=F(level)/e;
  const dt=Math.max(0,(required-massExp)/g);
  elapsed+=dt;massExp+=g*dt;
 }
 return elapsed;
}

let pendingUserCalibration=false;
function applyTimeCalibration(){
 const zh=lang==='zh';
 $('v128MeasurementTitle').textContent=t('LEGACY_TEXT_045');
 $('v128CurrentTitle').textContent=t('LEGACY_TEXT_046');
 $('bhProportionalAssumption').textContent=t('LEGACY_TEXT_047');
 for(const [id,key] of [['freezeCalLevelLabel','CAL_LEVEL'],['freezeCalMinutesLabel','CAL_MINUTES'],['timeCalPriorLabel','CAL_PRIOR'],['freezeCalPowerLabel','CAL_POWER'],['freezeCalMassEffectLabel','CAL_EFFECT']]){
  const label=$(id)?.querySelector('.cal-label-text');if(label)label.textContent=t(key);
 }
 $('currentTauLabel').firstChild.textContent=t('LEGACY_TEXT_048');
 const end=val('freezeCalLevel'),prior=val('timeCalPrior'),actual=val('freezeCalMinutes'),power=val('freezeCalPower'),measuredE=val('freezeCalMassEffect');
 const shouldFit=pendingUserCalibration;pendingUserCalibration=false;
 const target=actual*60;
 const valid=Number.isInteger(end)&&end>=0&&end<=500&&Number.isInteger(prior)&&prior>=0&&target>0&&power>0&&measuredE>0;
 let fitted=NaN,predicted=NaN;
 if(valid&&shouldFit){
  let lo=1e-14,hi=1;
  let tlo=simulateFreezeElapsed(end,prior,lo,undefined,measuredE),thi=simulateFreezeElapsed(end,prior,hi,undefined,measuredE);
  for(let i=0;i<100&&Number.isFinite(thi)&&thi>target;i++){hi*=2;thi=simulateFreezeElapsed(end,prior,hi,undefined,measuredE);}
  if(Number.isFinite(tlo)&&Number.isFinite(thi)&&tlo>=target&&thi<=target){
   for(let i=0;i<90;i++){
    const mid=(lo+hi)/2,tm=simulateFreezeElapsed(end,prior,mid,undefined,measuredE);
    if(tm>target)lo=mid;else hi=mid;
   }
   const lowTime=simulateFreezeElapsed(end,prior,lo,undefined,measuredE);
   const highTime=simulateFreezeElapsed(end,prior,hi,undefined,measuredE);
   const chosen=Math.abs(lowTime-target)<Math.abs(highTime-target)?lo:hi;
   fitted=chosen/power;
   predicted=simulateFreezeElapsed(end,prior,chosen,undefined,measuredE)/60;
  }
 }
 const result=$('fitBhResult'),detail=$('fitBhDetail');
 if(Number.isFinite(fitted)&&fitted>0){
  $('kObs').value=String(Number(fitted.toPrecision(12)));
  safeStorage.setItem('og-kObs',$('kObs').value);
  result.textContent='K_obs = '+format(fitted,10);
  result.style.color='#34b779';
  detail.textContent='';
 }else if(shouldFit){
  result.textContent=t('LEGACY_TEXT_049');
  result.style.color='#c78a39';
  detail.textContent=t('LEGACY_TEXT_050');
 }else{
  const saved=val('kObs');
  result.textContent='K_obs = '+(Number.isFinite(saved)&&saved>0?format(saved,10):'—');
  result.style.color=Number.isFinite(saved)&&saved>0?'#34b779':'#c78a39';
  detail.textContent='';
 }
 const current=valid?simulateFreezeElapsed(end,prior,val('kObs')*power,undefined,measuredE)/60:NaN;
 $('timeCalResult').textContent=Number.isFinite(current)&&actual>0?(t('LEGACY_TEXT_051'))+format(current,3)+' min · '+(t('LEGACY_TEXT_052'))+format(actual,3)+' min':'—';

}

