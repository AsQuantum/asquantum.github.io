/* Publish deterministic static assets from ignored build/ to dist/. */
const fs=require('node:fs'),path=require('node:path');
const assetName=/^production-(?:[1-9][0-9]*-[a-f0-9]{16}\.js|[a-f0-9]{16}\.css)$/;
function ensureDir(root,dir){
 fs.mkdirSync(dir,{recursive:true});
 const base=fs.realpathSync(root),actual=fs.realpathSync(dir);
 if(!actual.startsWith(base+path.sep))throw Error('Output directory is outside project: '+dir);
}
function generatedFiles(dir){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile()&&assetName.test(e.name)).map(e=>e.name);
}
function prune(dir,keep){
 for(const name of generatedFiles(dir)){
  if(!keep.has(name))fs.unlinkSync(path.join(dir,name));
 }
}
function same(file,body){return fs.existsSync(file)&&fs.readFileSync(file,'utf8')===body}
function output(root,{html,assets},{check=false,development=false}={}){
 const build=path.join(root,'build'),stage=path.join(build,'dist'),release=path.join(root,'dist'),index=path.join(root,'index.html');
 const names=new Set(assets.keys());
 for(const name of names)if(!assetName.test(name))throw Error('Invalid generated asset: '+name);
 if(check){
  if(!same(index,html))throw Error('index.html is stale; run node tools/build-html.cjs');
  if(!development){
   for(const [name,body] of assets)if(!same(path.join(release,name),body))throw Error('Stale release asset: '+name);
   if(generatedFiles(release).some(name=>!names.has(name)))throw Error('Stale release files; run node tools/build-html.cjs');
  }
  return;
 }
 ensureDir(root,build);ensureDir(root,stage);
 fs.writeFileSync(path.join(build,'index.html'),html,'utf8');
 if(!development){
  // Stage the exact current asset set before touching the live entry point.
  for(const [name,body] of assets)fs.writeFileSync(path.join(stage,name),body,'utf8');
  prune(stage,names);
  ensureDir(root,release);
  for(const [name,body] of assets){
   const target=path.join(release,name);
   if(!same(target,body))fs.copyFileSync(path.join(stage,name),target);
  }
 }
 // All referenced assets now exist. Replace the entry point before pruning old assets.
 if(!same(index,html)){
  const pending=path.join(build,'index-'+process.pid+'.tmp');
  fs.copyFileSync(path.join(build,'index.html'),pending);
  fs.renameSync(pending,index);
 }
 if(!development)prune(release,names);
}
module.exports={output};
