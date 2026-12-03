const languageCodes=['en','zh','ja'];
let lang=languageCodes.includes(safeStorage.getItem('og-lang'))?safeStorage.getItem('og-lang'):'en';
const dict=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].dict]));
const inputHints=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].inputHints]));
const fieldMeta=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].fieldMeta]));
const calibrationHints=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].calibrationHints]));
const names=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].names]));
function t(key,params={}){return String(OG_LOCALES[lang].ui[key]??dict[lang][key]??OG_LOCALES.en.ui[key]??dict.en[key]??key).replace(/\{([A-Z_0-9]+)\}/g,(_,k)=>String(params[k]??'{'+k+'}'))}
function translate(){
 document.documentElement.lang=lang==='zh'?'zh-CN':lang;
 document.querySelectorAll('[data-i]').forEach(el=>{const key=el.dataset.i;if(dict[lang][key]!==undefined)el.innerHTML=dict[lang][key];else if(OG_LOCALES[lang].ui[key]!==undefined)el.textContent=t(key)});
 $('language').value=lang;$('gameVersionBadge').textContent=t('GAME_VERSION');
 if(!$('resetData').classList.contains('armed'))$('resetDataText').textContent=t('RESET_DATA');
 $('freezeTableLabel').textContent=t('DETAIL_RESULTS');$('obsDisclaimer').textContent=t('OBS_DISCLAIMER');
 updateTooltips();applyTimeCalibration();derivedUpdate();computeDebuffs();computeFreeze();
 document.dispatchEvent(new CustomEvent('og:language',{detail:lang}));
}
