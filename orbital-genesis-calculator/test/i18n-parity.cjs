'use strict';
const assert=require('node:assert/strict');
for(const f of ['en-us','zh-cn','jp','ko-kr'])require('../scripts/i18n/'+f+'.js');
require('../scripts/i18n/achievement-locales.js');
const base=Object.keys(OG_LOCALES.en).sort(),token=s=>[...new Set(s.match(/\{[A-Z_0-9]+\}/g)||[])].sort();
for(const [lang,map] of Object.entries(OG_LOCALES)){
 assert.deepEqual(Object.keys(map).sort(),base,lang+' key parity');
 for(const key of base){assert.deepEqual(token(map[key]),token(OG_LOCALES.en[key]),lang+':'+key);assert(!/<\/?(?:nobr|sub)>/i.test(map[key]),lang+':'+key+' game markup')}
 const ach=OGAchievementLocales[lang];assert.equal(Object.keys(ach.names).length,352);assert.equal(Object.keys(ach.conditions).length,343);
}
console.log('PASS four locales',base.length,'keys each, variable placeholders and no game rich-text leakage');
