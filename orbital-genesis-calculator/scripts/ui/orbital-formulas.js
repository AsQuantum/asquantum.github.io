/* Readable, localized mathematical labels; underlying equations remain unchanged. */
(function(){
const terms={
 en:['All output boost','Energy boost','Orbit speed','Well boost','Conjunction boost','Conjunction speed','Charge time','Active time','Tier base','Tier boost','Dust boost','Well cost','Cost growth','Orbit limit','Star count','Total dust','Dust balance','Initial energy','Energy','Peak energy','Collapse reward','Collapse count','Well level','Game time','Clock boost','Time flow','Extra time flow','Purchase count','Orbit count','Orbit period','Output rate','Next cost','Total purchases','Initial upgrades','Previous upgrades','Orbit index','Speed bonus','Game step'],
 zh:['全轨道产出倍率','能量倍率','公转速度','重力井倍率','连珠能量倍率','连珠速度','充能时间','持续时间','阶层底数','阶层倍率','星尘倍率','重力井花费','花费增长率','轨道上限','节点数','累计星尘','星尘余额','初始能量','能量','峰值能量','坍缩奖励','坍缩次数','重力井等级','游戏时间','时钟座倍率','时间流速','额外时间流速','购买次数','轨道数量','公转周期','生产速率','下一级花费','总购买次数','初始强化','上轮强化','轨道序号','额外速度倍率','游戏步长'],
 ja:['全軌道倍率','エネルギー倍率','公転速度','重力井戸倍率','整列倍率','整列速度','充填時間','持続時間','階層底数','階層倍率','星屑倍率','重力井戸費用','費用増加率','軌道上限','ノード数','累計星屑','星屑残高','初期エネルギー','エネルギー','最大エネルギー','崩壊報酬','崩壊回数','重力井戸Lv','ゲーム時間','時計座倍率','時間速度','追加時間流速','購入回数','軌道数','公転周期','生産速度','次の費用','総購入回数','初期強化','前回の強化','軌道番号','追加速度倍率','時間刻み']
};
const keys=['M_{\\mathrm{all}}','M_E','G','G_{\\mathrm{well}}','M_{\\mathrm{conj}}','M_{\\mathrm{conj,speed}}','T_{\\mathrm{charge}}','T_{\\mathrm{active}}','B_{\\mathrm{base}}','B_i','M_{\\mathrm{dust}}','C_{\\mathrm{well}}','b_{\\mathrm{well}}','i_{\\max}','N_{\\mathrm{stars}}','S_{\\mathrm{total}}','S','E_0','E','H','D','r','L','t','c','\\tau','\\tau_{\\mathrm{base}}','n_i','N_i','P_i','R_i','C_i','\\sum n_i','U_{\\mathrm{initial}}','U_{\\mathrm{previous}}','i','K_i','\\Delta t'];
const groups={Lyra:'STAR_LYRA',Pyxis:'STAR_PYXIS',Fornax:'STAR_FORNAX',Clock:'STAR_CLOCK',Phoenix:'STAR_PHOENIX'};
const txt=s=>'\\text{'+s+'}';
function localize(tex,orbit=null){
 const loc=OG_LOCALES[lang],words=terms[lang]||terms.en,d=new Map(keys.map((k,i)=>[k,txt(words[i])]));
 for(let n=0;n<37;n++){d.set('I_'+n,txt(loc.stars[n]));d.set('I_{'+n+'}',txt(loc.stars[n]))}
 for(let n=0;n<10;n++){d.set('U_'+n,txt(loc.upgradeNames[n]));d.set('U_{'+n+'}',txt(loc.upgradeNames[n]))}
 for(const [a,b] of Object.entries(groups))d.set('I_{\\mathrm{'+a+'}}',txt(t(b)));
 const amount=lang==='en'?' count':lang==='ja'?'数':'数量',rate=lang==='en'?' / s':'/秒';
 d.set('N_0',txt(loc.orbitNames[0]+amount));d.set('R_0',txt(words[18]+rate));
 d.set('M_{\\mathrm{speed}}',txt(words[5]));d.set('C(L)',txt(words[11]));d.set('b',txt(words[12]));
 d.set('\\Delta E',txt(lang==='en'?'Energy gain':lang==='ja'?'エネルギー増加':'能量增加'));
 d.set('\\Delta N_{i-1}',txt(orbit>0?loc.orbitNames[orbit-1]+(lang==='en'?' gain':lang==='ja'?'増加量':'增加量'):lang==='en'?'Lower orbit gain':lang==='ja'?'下位軌道増加':'下一级轨道增加'));
 d.set('\\frac{dS}{dt}',txt(lang==='en'?'Dust / s':lang==='ja'?'星屑/秒':'星尘/秒'));
 if(orbit!==null){d.set('N_i',txt(loc.orbitNames[orbit]+amount));d.set('R_i',txt((orbit===0?words[18]:loc.orbitNames[orbit-1])+rate))}
 // Match complete symbols, not letters inside LaTeX commands or text groups.
 const sorted=[...d.keys()].sort((a,b)=>b.length-a.length);
 let result='',pos=0,priorNamed=false;
 while(pos<tex.length){
  if(tex.startsWith('\\text{',pos)||tex.startsWith('\\mathrm{',pos)){
   const end=tex.indexOf('}',pos);result+=tex.slice(pos,end+1);pos=end+1;priorNamed=false;continue
  }
  let k=sorted.find(x=>tex.startsWith(x,pos));
  if(k){if(priorNamed)result+='\\cdot ';result+=d.get(k);pos+=k.length;priorNamed=true;continue}
  if(tex[pos]==='\\'){const c=tex.slice(pos).match(/^\\[A-Za-z]+|^\\./)?.[0]||'\\';result+=c;pos+=c.length;priorNamed=false;continue}
  result+=tex[pos++];priorNamed=false
 }
 return result
}
function chunks(tex){
 let result=[],start=0,depth=0;
 for(let i=0;i<tex.length;i++){
  const c=tex[i];if(c==='{')depth++;else if(c==='}')depth--;
  if(depth!==0||i===start)continue;
  const operator=c==='='||c==='+'||c===';'||c==='('||c===','||tex.startsWith('\\times',i)||tex.startsWith('\\cdot',i);
  if(operator){result.push(tex.slice(start,i));start=i}
 }
 result.push(tex.slice(start));return result.filter(x=>x.trim())
}
function attachLinks(root){
 const loc=OG_LOCALES[lang],links=new Map(),words=terms[lang]||terms.en;
 loc.stars.forEach((v,i)=>links.set(v,['star',i]));
 loc.upgradeNames.forEach((v,i)=>links.set(v,['upgrade',i]));
 loc.orbitNames.forEach((v,i)=>{links.set(v,['orbit',i]);links.set(v+(lang==='en'?' count':lang==='ja'?'数':'数量'),['orbit',i]);});
 for(const [i,id] of [[3,'gravity'],[4,'conjunction'],[5,'conjunction'],[6,'conjunction'],[7,'conjunction'],[11,'gravity'],[12,'gravity'],[20,'collapse'],[21,'collapse'],[22,'gravity']])links.set(words[i],['mechanic',id]);
 for(const k of Object.values(groups))links.set(t(k),['group',k]);
 for(const [name,target] of Object.entries(globalThis.ogExtraFormulaLinks?.()||{}))links.set(name,target);
 const orbit=Number(root.closest('.og-named-equation')?.dataset.orbit??root.dataset.orbit);
 if(Number.isInteger(orbit)&&orbit>=0&&orbit<loc.orbitNames.length){
  for(const i of [0,2,9,27,29,31,36])links.set(words[i],['orbit',orbit]);
  const rate=lang==='en'?' / s':'/秒';
  links.set((orbit===0?words[18]:loc.orbitNames[orbit-1])+rate,['orbit',orbit]);
 }
 const labels=[...root.querySelectorAll('.katex-html .mord.text')];
 for(const span of labels){
  const target=links.get(span.textContent.replace(/\s+/g,' ').trim());if(!target||span.closest('.og-formula-link'))continue;
  // KaTeX superscript/subscript lists must retain their native inline layout.
  // If an element has a level suffix, outline the entire atom including the subscript.
  let atom=span;
  if(target[0]==='element'){for(let p=span.parentElement;p&&p!==root&&!p.classList.contains('base');p=p.parentElement){if(p.classList.contains('mord')&&p.querySelector('.msupsub')&&p.textContent.match(/等级|Lv|level/)){atom=p;break}}}
  if(atom.closest('.og-formula-link'))continue;
  atom.classList.add('og-formula-link');atom.setAttribute('role','button');atom.tabIndex=0;atom.setAttribute('aria-label',atom.textContent);
  const go=e=>{e.preventDefault();e.stopPropagation();if(target[0]==='element')globalThis.ogInspectElement?.(target[1]);else globalThis.ogInspectOrbital?.(...target)};
  atom.addEventListener('click',go);atom.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go(e)});
 }
}
globalThis.ogLinkFormulaTerms=attachLinks;
function applyEquation(row,tex){
 row.replaceChildren();
 const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=renderTex(tex);row.append(piece);attachLinks(row);
}
function fitEquation(row){
 const tex=row.dataset.tex;
 if(!tex||!row.isConnected||row.clientWidth===0)return;
 applyEquation(row,tex);
 if(row.scrollWidth<=row.clientWidth+2)return;
 row.replaceChildren();
 for(const c of chunks(tex)){
  const piece=document.createElement('span');piece.className='og-math-piece';piece.innerHTML=renderTex(c);row.append(piece);
 }
 row.classList.add('og-equation-fragmented');attachLinks(row);
}
const equationObserver=new ResizeObserver(entries=>{for(const {target} of entries){const width=target.clientWidth;if(width&&Number(target.dataset.fitWidth)!==width){target.dataset.fitWidth=width;target.classList.remove('og-equation-fragmented');fitEquation(target)}}});
globalThis.releaseOrbitalEquations=function(root){root.querySelectorAll('.og-named-equation').forEach(row=>equationObserver.unobserve(row));delete root.dataset.equationsKey};
globalThis.renderOrbitalEquations=function(root,lines,orbit=null){
 const key=JSON.stringify([lang,orbit,lines]);if(root.dataset.equationsKey===key&&root.querySelector('.og-named-equation'))return;
 releaseOrbitalEquations(root);root.dataset.equationsKey=key;
 root.replaceChildren();root.classList.add('og-readable-formula');
 for(const line of lines.filter(Boolean)){
  const row=document.createElement('div');row.className='og-named-equation';row.dataset.tex=localize(line,orbit);if(orbit!==null)row.dataset.orbit=orbit;
  row.setAttribute('aria-label',row.dataset.tex.replace(/\\text\{([^}]+)\}/g,'$1'));
  applyEquation(row,row.dataset.tex);root.append(row);
  fitEquation(row);row.dataset.fitWidth=row.clientWidth;equationObserver.observe(row);
 }
};
})();
