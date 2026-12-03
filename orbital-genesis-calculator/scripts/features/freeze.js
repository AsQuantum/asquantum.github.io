// v143: free-combination Big Freeze. Work in M_exp=log10(M), not M.
// The measured K_obs remains a no-Debuff reference; the current tau is already
// included in calculatedGrowthLog10(). Pair constant rewards are not modeled.
function freezeComboFactors(levels){
 const on=i=>levels[i]>0, x=i=>on(i)?dbX(i,levels[i]):(i===5?0:1);
 const p=val('power'),rs=val('rs');
 const a=x(1)*x(4)*(1-(on(0)?rs*(1-Math.pow(x(0),-8)):0));
 const h=x(7)/a, s=x(3),v=x(2)*x(6)*(p-x(5))/p;
 return {h,s,v};
}
function freezeComboElapsed(reachedLevel,priorReachedLevel,g,levels,previousSame){
 if(reachedLevel<0)return 0;
 const q=val('qCombined'),e=val('massEffect');
 const {h,s,v}=freezeComboFactors(levels);
 if(!(q>=0&&q<1&&e>0&&g>0&&priorReachedLevel>=0&&h>0&&s>0&&v>0))return NaN;
 // All displayed levels mean CURRENT/reached levels, not the creation just completed.
 // At displayed/current level P, Genesis P-1 was last completed. First inherit q to obtain Genesis P's initial mass,
 // then the Big Freeze reset applies another q on entry to Lv0. Therefore the Lv0 baseline includes q*q.
 // The previousSame factor only models the prior-cycle Debuff state; this cycle's Lv0 reset is still applied in the loop.
 // Reaching N checks F(1)..F(N); do not spend an extra inheritance step on the zero-valued F(0) placeholder.
 let massExp=F(priorReachedLevel-1)/e*q*(previousSame?h:1),elapsed=0;
 for(let level=1;level<=reachedLevel;level++){
  massExp*=q*s;
  const required=h*F(level)/e;
  const dt=Math.max(0,(required-massExp)/(g*v));
  elapsed+=dt;
  massExp+=dt*g*v;
 }
 return elapsed;
}
function freezeSingleLv4Preview(i,prior){
 // Reference: this single Debuff at Lv4 throughout the current Big Freeze cycle.
 // The previous endpoint follows the Big Freeze previous-Debuff mode.
 const levels=Array(8).fill(0);levels[i]=4;
 const g=calculatedGrowthLog10();
 const baseline=freezeComboElapsed(prior,prior,g,Array(8).fill(0),false);
 const current=freezeComboElapsed(prior,prior,g,levels,dbSameInheritance);
 const ratio=baseline>0&&Number.isFinite(current)?current/baseline:NaN;
 return `<small class="db-lv4-preview">Lv4: ${Number.isFinite(ratio)?'×'+format(ratio,3):'—'}</small>`;
}
let freezeCustomExpanded=false;
function renderFreezeInlineCustom(){
 const btn=$('freezeGoCustom'),area=$('freezeInlineCustom');if(!btn||!area)return;
 const zh=lang==='zh';
 btn.textContent=freezeCustomExpanded?(t('LEGACY_TEXT_002')):(t('LEGACY_TEXT_003'));
 btn.setAttribute('aria-expanded',String(freezeCustomExpanded));area.hidden=!freezeCustomExpanded;
 if(!freezeCustomExpanded)return;
 const selected=dbCustomLevels.filter(l=>l>0).length;
 area.innerHTML=`<p class="mini">${t('LEGACY_TEXT_004')}</p><div class="freeze-inline-grid">${dbCustomLevels.map((lv,i)=>`<label class="freeze-inline-item" style="--db-row:${dbColors[i]}"><span>${dbGlyphs[i]} ${names[lang][i]} ${freezeSingleLv4Preview(i,Math.trunc(val('freezePriorGenesis')))}</span><span>Lv <select data-freeze-custom-level="${i}" aria-label="${names[lang][i]} level">${[0,1,2,3,4].map(v=>`<option value="${v}" ${v===lv?'selected':''} ${v>0&&lv===0&&selected>=4?'disabled':''}>${v}</option>`).join('')}</select></span></label>`).join('')}</div><button type="button" class="db-custom-clear" id="freezeInlineClear">${t('LEGACY_TEXT_005')}</button>`;
 area.querySelectorAll('[data-freeze-custom-level]').forEach(el=>el.addEventListener('change',()=>{
  const i=Number(el.dataset.freezeCustomLevel),lv=Number(el.value);
  if(lv>0&&dbCustomLevels[i]===0&&dbCustomLevels.filter(x=>x>0).length>=4){renderFreezeInlineCustom();return;}
  dbCustomLevels[i]=lv;safeStorage.setItem('og-dbCustomLevels',JSON.stringify(dbCustomLevels));renderDebuffsV14();computeFreeze();
 }));
 area.querySelector('#freezeInlineClear')?.addEventListener('click',()=>{dbCustomLevels=Array(8).fill(0);safeStorage.setItem('og-dbCustomLevels',JSON.stringify(dbCustomLevels));renderDebuffsV14();computeFreeze();});
}
function freezeComboSummary(prior){
 const levels=dbCustomLevels,zh=lang==='zh',L=levels.reduce((a,b)=>a+b,0);
 $('freezeComboHeading').textContent=t('LEGACY_TEXT_006');
 $('freezePreviousOff').textContent=t('LEGACY_TEXT_007');
 $('freezePreviousSame').textContent=t('LEGACY_TEXT_008');
 $('freezePreviousOff').classList.toggle('active',!dbSameInheritance);
 $('freezePreviousSame').classList.toggle('active',dbSameInheritance);
 $('freezePreviousExplain').textContent=t('LEGACY_TEXT_009');
 $('freezeComboBadges').innerHTML=levels.some(x=>x>0)?levels.map((l,i)=>l>0?dbBadge(i,l):'').join(''):`<span>${t('LEGACY_TEXT_010')}</span>`;
 $('freezeComboLevels').textContent=(t('LEGACY_TEXT_011'))+L;
 renderFreezeInlineCustom();
 const hint=t('LEGACY_TEXT_012');
 $('freezeRatioHint').dataset.tooltip=hint;$('freezeRatioHint').title=hint;
 const g=calculatedGrowthLog10(),base=freezeComboElapsed(prior,prior,g,Array(8).fill(0),false),actual=freezeComboElapsed(prior,prior,g,levels,dbSameInheritance);
 const ratio=base>0&&Number.isFinite(actual)?actual/base:NaN;
 $('freezeComboRatio').textContent=(t('LEGACY_TEXT_013'))+(Number.isFinite(ratio)?'×'+format(ratio,3):'—');
 return L;
}
function computeDebuffs(){if(typeof renderDebuffsV14==='function')renderDebuffsV14();}
function computeFreeze(){
 const start=Math.trunc(val('freezeStart')),end=Math.trunc(val('freezeMax')),freezePrior=Math.trunc(val('freezePriorGenesis'));
 const body=$('freezeRows');body.replaceChildren();
 if(!(start>=1&&end>=start&&end-start<=300&&freezePrior>=0&&Number.isFinite(freezePrior))){$('bestLevel').textContent=dict[lang].invalid;$('bestDetail').textContent='';return;}
 freezeComboSummary(freezePrior);const g=calculatedGrowthLog10();
 const seconds=n=>freezeComboElapsed(n,freezePrior,g,dbCustomLevels,dbSameInheritance);
 const calibrated=Number.isFinite(seconds(end)),chartPoints=[];
 let reward=0,total=calibrated?seconds(start-1):0,best=null;
 for(let n=start;n<=end;n++){
  const single=val('freezeRewardStep');
  const latentHeatMultiplier=val('freezeRewardMultiplier');
  reward+=single*latentHeatMultiplier; // User-controlled latent-heat reward multiplier; independent of Debuff levels and time/mass calculations.
  if(calibrated)total=seconds(n);
  const rawEff=calibrated&&total>0?3600*reward/total:NaN;
  const eff=Number.isFinite(rawEff)?Math.floor(rawEff):NaN;
  chartPoints.push({n,reward:Math.floor(reward),eff});
  // Optimize using the displayed integer value. Strict > keeps the first level when floored efficiencies tie.
  if(Number.isFinite(eff)&&(!best||eff>best.eff))best={n,reward:Math.floor(reward),total,eff};
  const tr=document.createElement('tr');if(best&&best.n===n)tr.style.background='#1c3a4a';
  for(const cellValue of [`Lv ${n}`,String(Math.floor(reward)),calibrated?format(total/60,2)+' '+t('minutes'):'—',Number.isFinite(eff)?String(eff):'—']){const td=document.createElement('td');td.textContent=cellValue;tr.append(td)}body.append(tr);
 }
 requestAnimationFrame(()=>{drawFreezeChart(chartPoints);syncFreezeScrollSize();});
 $('bestLevel').textContent=best?`Lv ${best.n}`:(t('LEGACY_TEXT_014'));
 $('bestDetail').textContent=best?t("FREEZE_BEST_DETAIL",{RATE:Math.floor(best.eff),REWARD:Math.floor(best.reward),MINUTES:format(best.total/60,2)}):(t('LEGACY_TEXT_015'));
 $('freezeRewardStepLabel').textContent=t('LEGACY_TEXT_016');$('freezeRewardMultiplierLabel').textContent=t('LEGACY_TEXT_017');$('freezeChartTitle').textContent=t('LEGACY_TEXT_018');
}



