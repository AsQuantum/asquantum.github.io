const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports=(root,html)=>{
 const emit=(dir,name,ext,body)=>{
  const hash=crypto.createHash('sha256').update(body).digest('hex').slice(0,16);
  const rel=dir+'/'+name+'-'+hash+'.'+ext;
  if(process.argv.includes('--check')){
   if(!fs.existsSync(path.join(root,rel))||fs.readFileSync(path.join(root,rel),'utf8')!==body)throw Error('Stale asset '+rel);
  }else fs.writeFileSync(path.join(root,rel),body);
  return rel;
 };
 // Keep vendor scripts and top-level strict scripts isolated.
 let group=[],n=0;
 const flush=()=>{
  if(!group.length)return '';
  const body=group.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n;\n');
  group=[];
  return '<script defer src="'+emit('scripts','production-'+(++n),'js',body)+'"></script>';
 };
 html=html.replace(/(?:<script defer src="[^"]+"><\/script>\s*)+/g,block=>{
  let out='';
  for(const m of block.matchAll(/<script defer src="([^"]+)"><\/script>/g)){
   const f=m[1],s=fs.readFileSync(path.join(root,f),'utf8');
   if(!f.startsWith('scripts/')||/^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*['"]use strict['"]/.test(s)){out+=flush()+m[0];continue;}
   group.push(f);
   if(group.length>=20)out+=flush();
  }
  return out+flush()+'\n';
 });
 html=html.replace(/(?:<link rel="stylesheet" href="styles\/[^"]+">\s*)+/g,block=>{
  const files=[...block.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  const body=files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
  return '<link rel="stylesheet" href="'+emit('styles','production','css',body)+'">\n';
 });
 return html;
};
