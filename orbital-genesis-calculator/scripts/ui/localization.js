const languageCodes=['en','zh','ja','ko'];
const urlLanguage=()=>new URL(location.href).searchParams.get('lang');
const savedLanguage=()=>safeStorage.getItem('og-lang');
function validLanguage(value){return languageCodes.includes(value)}
let lang=validLanguage(urlLanguage())?urlLanguage():validLanguage(savedLanguage())?savedLanguage():'en';
// URLs carry the visible language, while the existing local preference handles bare links.
function syncLanguageUrl(){
 const url=new URL(location.href);
 if(url.searchParams.get('lang')===lang&&url.searchParams.getAll('lang').length===1)return;
 url.searchParams.set('lang',lang);
 history.replaceState(history.state,'',url.href);
}
function setLanguage(next){
 if(!validLanguage(next))return;
 lang=next;safeStorage.setItem('og-lang',lang);syncLanguageUrl();translate();
}
function restoreLanguageFromUrl(){
 const next=urlLanguage();
 if(validLanguage(next)&&next!==lang)setLanguage(next);
 else syncLanguageUrl();
}
safeStorage.setItem('og-lang',lang);syncLanguageUrl();
const htmlTranslationKeys=new Set(["eyebrow","title","intro","badge1","badge2","general","equations","equationNote","constants","gravityOnly","bonusLabel","bonusGuide","sparkSub","sparkLabel","sparkGuide","bhSub","direct","timeMethod","bhExponent","totalExponent","startLevel","endLevel","elapsed","minGenesis","calculators","debuffTab","freezeTab","debuffHeading","debuffExplain","name","effects","gameEstimate","modelEstimate","heavyModel","heavyIntro","heavySub","layers","heavyCaveat","heavyCompare","freezeSettings","freezeStart","freezeMax","rewardBase","rewardStep","resetOverhead","effectiveR","freezeAssumptions","freezeBest","endAt","totalReward","totalTime","efficiency","footer","directDesc","timeDesc","invalid","seconds","minutes","best","assumed","empirical","single","double","quad","none","bhHint","sparkHint","bonusHint","orderExplain","step1","step2","step3","step4","qTreeLabel","qMultiLabel","qHelp","growthHelp","powerLabel","growthLabel","accelLabel","kappaLabel","applyKappa","ratioHelp","fitHelp","kGuide","inheritStep","kInlineLabel","constantSidebar","bhBonusLabel","qCombinedLabel","interceptLabel","addObservation","applyBhFit","fitBhHeading","fitBhHelp","freezePriorGenesis","freezePriorHint","massEffectLabel","timeModelNote","kObsLabel","timeFlowLabel","sparkPurpose"]);
function tIn(language,key,params={}){const value=OG_LOCALES[language]?.[key]??OG_LOCALES.en[key]??key;const all={...I18N_VALUES[key],...params};return value.replace(/\{([A-Z_0-9]+)\}/g,(_,k)=>String(all[k]??"{"+k+"}"))}
function uiSeparator(){return lang==='en'?' — ':' · '}
function t(key,params={}){return tIn(lang,key,params)}
function hasTranslation(key){return Object.hasOwn(OG_LOCALES[lang],key)||Object.hasOwn(OG_LOCALES.en,key)}
function localeList(prefix,length,language=lang){return Array.from({length},(_,i)=>tIn(language,prefix+"_"+i))}
function starName(i){return t("STAR_NAME_"+i)}
function orbitName(i){return t("ORBIT_NAME_"+i)}
function upgradeName(i){return t("UPGRADE_NAME_"+i)}
function debuffName(i){return t("DEBUFF_NAME_"+i)}
function translate(){
 document.documentElement.lang=lang==='zh'?'zh-CN':lang;
 document.querySelectorAll("[data-i]").forEach(el=>{const key=el.dataset.i;if(!hasTranslation(key))return;if(htmlTranslationKeys.has(key))el.innerHTML=t(key);else el.textContent=t(key)});
 document.querySelectorAll('[data-i-aria],[data-i-title]').forEach(el=>{if(el.dataset.iAria)el.setAttribute('aria-label',t(el.dataset.iAria));if(el.dataset.iTitle)el.title=t(el.dataset.iTitle)});
 $('language').value=lang;$('gameVersionBadge').textContent=t('GAME_VERSION');
 if(!$('resetData').classList.contains('armed'))$('resetDataText').textContent=t('RESET_DATA');
 updateTooltips();
 document.dispatchEvent(new CustomEvent('og:language',{detail:lang}));
}
