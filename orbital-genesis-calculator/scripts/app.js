/* Language preference; simulation controls persist their own settings. */
$('language').addEventListener('change',()=>{lang=$('language').value;safeStorage.setItem('og-lang',lang);translate()});
