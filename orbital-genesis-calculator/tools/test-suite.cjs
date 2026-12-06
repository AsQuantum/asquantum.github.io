/* Run Node model and Chrome regression tests without spawning console windows. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'test');
const filters=process.argv.slice(2),files=fs.readdirSync(dir).filter(f=>f.endsWith('.cjs')&&(filters.length?filters.some(s=>f.startsWith(s)):true)).sort();
let passed=0;const failed=[];
for(const f of files){
 const r=spawnSync(process.execPath,[path.join(dir,f)],{cwd:root,encoding:'utf8',windowsHide:true,timeout:240000,maxBuffer:8*1024*1024});
 const code=r.status??1;console.log((code===0?'PASS ':'FAIL ')+f);
 if(code===0)passed++;else{failed.push(f);console.log((r.stdout||'').slice(-3000),(r.stderr||'').slice(-3000),r.error?.message||'')}
}
console.log(JSON.stringify({passed,total:files.length,failed}));process.exitCode=failed.length?1:0;
