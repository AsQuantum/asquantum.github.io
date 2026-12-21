/* Build a static entry point with zero runtime network requests for HTML modules.
 * node tools/build-html.cjs [--check] */
const fs=require('node:fs'),path=require('node:path');
const prestige=require('../scripts/ui/prestige-action.js');
const root=path.resolve(__dirname,'..'),src=path.join(root,'html');
function expand(name,stack=[]){
 if(stack.includes(name))throw Error('Circular HTML include: '+[...stack,name].join(' -> '));
 const file=path.resolve(src,name);if(!file.startsWith(src+path.sep))throw Error('Invalid include '+name);
 return fs.readFileSync(file,'utf8').replace(/<!-- @include ([a-z0-9/_-]+\.html) -->/g,(_,child)=>expand(child,[...stack,name]));
}
function metric(id,label,kind,initial){
 const labelMarkup=label.startsWith('#')?'<span id="'+label.slice(1)+'"></span>':'<span data-i="'+label+'"></span>';
 return '<div class="og-resource-cell">'+labelMarkup+'<strong id="'+id+'" class="og-resource-value" data-resource="'+kind+'">'+initial+'</strong></div>';
}
function resetTimers(prefix){return '<div class="og-reset-timers"><span><span data-i="SN_NOVA_AGE"></span> <b id="'+prefix+'Age">—</b></span><span><span data-i="SN_NOVA_BEST"></span> <b id="'+prefix+'Best">—</b></span></div>'}
let result=expand('index.html').replace(/<!-- @prestige (.*?) -->/g,(_,json)=>prestige.markup(JSON.parse(json))).replace(/<!-- @reset-timers ([A-Za-z0-9]+) -->/g,(_,prefix)=>resetTimers(prefix)).replace(/<!-- @metric ([A-Za-z0-9]+) ([#A-Za-z0-9_]+) ([a-z-]+) ([^<>]*?) -->/g,(_,id,label,kind,initial)=>metric(id,label,kind,initial)),out=path.join(root,'index.html');
// Preserve classic-script boundaries: each source is compressed independently,
 // then adjacent compatible scripts are grouped without renaming globals.
 if(!process.argv.includes('--development')) result=require('./production-assets.cjs')(root,result);
if(process.argv.includes('--check')){if(fs.readFileSync(out,'utf8')!==result){console.error('index.html is stale; run node tools/build-html.cjs');process.exitCode=1}else console.log('HTML modules match index.html')}
else{fs.writeFileSync(out,result,'utf8');console.log('Built index.html')}
