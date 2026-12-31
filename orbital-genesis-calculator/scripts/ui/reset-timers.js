/* Reset-cycle statistics are game-clock values, not playback cursor times. */
(function(){
const format=v=>OGTime.duration(v);
function paint(prefix,age,best){for(const [suffix,value] of [['Age',age],['Best',best]]){const e=document.getElementById(prefix+suffix);if(e)e.textContent=format(value)}}
function markup(age,best){return '<div class="og-reset-timers"><span>'+t('SN_NOVA_AGE')+' <b>'+format(age)+'</b></span><span>'+t('SN_NOVA_BEST')+' <b>'+format(best)+'</b></span></div>'}
globalThis.OGResetTimers=Object.freeze({format,paint,markup});
})();
