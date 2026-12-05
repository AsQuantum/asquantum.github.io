/* Reset-cycle statistics are game-clock values, not playback cursor times. */
(function(){
const format=v=>{if(v==null||!Number.isFinite(Number(v)))return '—';const n=Math.max(0,Number(v)),sec=t('OR_S');if(n<60)return n.toFixed(1)+' '+sec;const m=Math.floor(n/60),h=Math.floor(m/60);return (h?h+' '+t('RESET_TIME_HOUR')+' ':'')+(m%60)+' '+t('RESET_TIME_MINUTE')+(h?'':' '+Math.floor(n%60)+' '+sec)};
function paint(prefix,age,best){for(const [suffix,value] of [['Age',age],['Best',best]]){const e=document.getElementById(prefix+suffix);if(e)e.textContent=format(value)}}
function markup(age,best){return '<div class="og-reset-timers"><span>'+t('SN_NOVA_AGE')+' <b>'+format(age)+'</b></span><span>'+t('SN_NOVA_BEST')+' <b>'+format(best)+'</b></span></div>'}
globalThis.OGResetTimers=Object.freeze({format,paint,markup});
})();
