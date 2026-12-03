// V14: tabular Debuff models, selectable levels, custom combinations.
const dbBase=[1.05,.97,.85,.95,.95,2,.85,1.05];
const dbPairMembers=[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]];
const dbPairExtra=[.02,1.10,.02,.97,.97,1.10,.97,1];
const dbSingleFormula=[
 String.raw`R_{\mathrm{沉重引力}}=\frac{\frac{k}{1-r_{spark}(1-x_{\mathrm{沉重引力}}^{-8})}-q}{k-q}`,
 String.raw`R_{\mathrm{微光宇宙}}=\frac{\frac{k}{x_{\mathrm{微光宇宙}}}-q}{k-q}`,
 String.raw`R_{\mathrm{迟缓时间}}=\frac{1}{x_{\mathrm{迟缓时间}}}`,
 String.raw`R_{\mathrm{残破星图}}=\frac{k-qx_{\mathrm{残破星图}}}{k-q}`,
 String.raw`R_{\mathrm{元素不足}}=\frac{\frac{k}{x_{\mathrm{元素不足}}}-q}{k-q}`,
 String.raw`R_{\mathrm{短夜}}=\frac{P_{max}}{P_{max}-x_{\mathrm{短夜}}}`,
 String.raw`R_{\mathrm{冷寂连珠}}=\frac{1}{x_{\mathrm{冷寂连珠}}}`,
 String.raw`R_{\mathrm{真空衰变}}=\frac{kx_{\mathrm{真空衰变}}-q}{k-q}`];
const dbPairFormula=[];
const dbQuadFormula=[];
const dbAbbr=['HG','DU','ST','BSM','ES','SN','CC','VD'];
// Model uses effective energy factors from the existing single-debuff equations.
// Model B: all final-energy components scale together under ES and DU; HG acts first on orbital pricing only.
function dbComboModel(levels){
 const k=dbEffectiveK(),q=val('qCombined'),p=val('power'),rs=val('rs'),d=k-q;
 const on=i=>levels[i]>0, x=i=>on(i)?dbX(i,levels[i]):(i===5?0:1);
 const heavy=on(0)?rs*(1-Math.pow(x(0),-8)):0;
 const a=x(1)*x(4)*(1-heavy);
 const target=x(7), start=x(3), speed=x(2)*x(6)*(p-x(5))/p;
 if(!(a>0&&speed>0&&d>0&&p>0&&q>=0&&k>0&&rs>=0&&rs<=1))return NaN;
 // F_n=k F_(n-1), b=log10(M), b_start=q*b_previous_end.
 // Normal baseline: b_previous_end = C*F_(n-1), with C=r_BH/e.
 // Same combo: previous terminal b = C*F_(n-1)*target/a;
 // broken-map start effect x(3) applies after inheritance.
 const distance=dbSameInheritance?target*(k-q*start)/a:(k*target/a-q*start);
 return distance>0?distance/d/speed:0;
}
function dbComboFormula(levels){
 const on=i=>levels[i]>0;
 const X=i=>String.raw`x_{\mathrm{${names.zh[i]}}}`;
 const R=i=>String.raw`R_{\mathrm{${names.zh[i]}}}`;
 const chosen=levels.map((v,i)=>v>0?i:-1).filter(i=>i>=0);
 if(!chosen.length)return String.raw`R=1`;
 // Directly reuse a single-debuff ratio for pure growth-rate/time effects.
 const time=chosen.filter(i=>[2,5,6].includes(i));
 const structural=chosen.filter(i=>![2,5,6].includes(i));
 const timeFactor=time.map(i=>R(i)).join(String.raw`\cdot `);
 if(!structural.length)return String.raw`R_{\mathrm{combo}}=${timeFactor}`;
 const aParts=[];
 if(on(0))aParts.push(String.raw`(1-r_{spark}(1-${X(0)}^{-8}))`);
 if(on(4))aParts.unshift(X(4));
 if(on(1))aParts.unshift(X(1));
 const a=aParts.join(String.raw`\cdot `)||'1';
 const v=on(7)?X(7):'',s=on(3)?X(3):'';
 let numerator;
 if(dbSameInheritance){numerator=String.raw`\frac{${v?`${v}`:''}(k-q${s})}{${a}}`;}
 else{numerator=String.raw`\frac{k${v}}{${a}}-q${s}`;}
 let core=String.raw`\frac{${numerator}}{k-q}`;
 // A single mechanism can be represented by the established single-debuff R.
 if(structural.length===1)core=R(structural[0]);
 return String.raw`R_{\mathrm{combo}}=${core}${timeFactor?String.raw`\cdot ${timeFactor}`:''}`;
}
function readSavedLevels(key, fallback){try{const a=JSON.parse(safeStorage.getItem(key));return Array.isArray(a)&&a.length===8&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=4)?a.map((v,i)=>fallback===4?Math.max(1,v):v):Array(8).fill(fallback)}catch(e){return Array(8).fill(fallback)}}
let dbSameInheritance=safeStorage.getItem('og-dbSameInheritance')==='true';
let dbStageAbove20=safeStorage.getItem('og-dbStageAbove20')!=='false';
const dbEffectiveK=()=>dbStageAbove20?val('k'):1;
let dbPage=Math.max(0,Math.min(3,Number(safeStorage.getItem('og-dbPage'))||0));
let dbLevels=readSavedLevels('og-dbLevels',4);
let dbCustomLevels=readSavedLevels('og-dbCustomLevels',0);
const dbLevelRule=(i,zh,lv=dbLevels[i])=>{const x=dbX(i,lv),f=n=>Number(n).toFixed(2),pct=n=>`${Math.round(n*100)}%`;
 const z=[`轨道价格增长率 +${pct(x-1)}`,`能量产出 ^${f(x)}`,`时间流速 ×${f(x)}`,`黑洞初始质量 ^${f(x)}`,`黑洞质量效果 ^${f(x)}`,`黑洞威力 −${x}`,`每秒质量增长倍率 v ^${f(x)}`,`创世条件 +${pct(x-1)}`];
 const e=[`Orbit price growth rate +${pct(x-1)}`,`Energy production ^${f(x)}`,`Time flow ×${f(x)}`,`Initial black-hole mass ^${f(x)}`,`Black-hole mass effect ^${f(x)}`,`Black-hole power −${x}`,`Mass growth factor v ^${f(x)}`,`Genesis threshold +${pct(x-1)}`];
 const j=[`軌道価格成長率 +${pct(x-1)}`,`エネルギー生産 ^${f(x)}`,`時間流速 ×${f(x)}`,`初期ブラックホール質量 ^${f(x)}`,`ブラックホール質量効果 ^${f(x)}`,`ブラックホールパワー −${x}`,`毎秒質量成長倍率 v ^${f(x)}`,`創世条件 +${pct(x-1)}`];return (zh?z:lang==='ja'?j:e)[i];};
const dbConstantNames=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].constants]));
const dbPairConstantNames=Object.fromEntries(languageCodes.map(k=>[k,OG_LOCALES[k].pairConstants]));
function dbReward(item,color){const safeName=item[1].replaceAll(item[0],`<span class="db-constant-symbol">${item[0]}</span>`);return `<div class="db-reward" style="--constant-color:${color||'#7be8ff'}"><span class="db-reward-icon">${item[0]}</span><div><strong>${safeName}</strong><small>${item[2]}</small></div></div>`}
function dbXDefinition(i,zh){
 const current=dbX(i,dbLevels[i]);
 return `<div class="db-x-definition">x = ${Number(current.toFixed(5))}</div>`;
}
function dbPairLevels(i,zh){return `<div class="db-pair-levels">${dbPairMembers[i].map(j=>`<div class="db-pair-level"><div>${dbBadge(j)}</div><div class="db-per-level">${dbLevelRule(j,zh)}</div><div class="db-level-controls"><span>x = <b>${dbX(j,dbLevels[j]).toFixed(6)}</b></span><label>${t('LEGACY_TEXT_019')} <select data-db-level="${j}">${[1,2,3,4].map(l=>`<option value="${l}" ${dbLevels[j]===l?'selected':''}>${l}</option>`).join('')}</select></label></div></div>`).join('')}</div>`}
const dbLevelCell=(i,zh)=>`<div class="db-level-cell"><div class="db-per-level">${dbLevelRule(i,zh)}</div><label>${t('LEGACY_TEXT_020')} <select data-db-level="${i}">${[1,2,3,4].map(l=>`<option value="${l}" ${dbLevels[i]===l?'selected':''}>${l}</option>`).join('')}</select></label><div class="db-current-x">x = <strong>${dbX(i,dbLevels[i]).toFixed(6)}</strong></div></div>`;
const dbSelect=(selected, options)=>`<select class="db-level">${options.map(([v,t])=>`<option value="${v}" ${String(v)===String(selected)?'selected':''}>${t}</option>`).join('')}</select>`;
function dbX(i,lv){const L=Math.max(1,Math.min(4,Number(lv)||4));const x=i===0?1.05:dbBase[i];switch(i){case 0:case 7:return 1+(x-1)*L;case 1:case 2:case 4:case 6:return Math.pow(x,L);case 3:return 1-(1-x)*L;case 5:return x*L;default:return NaN;}}
function dbSingleFormulaMode(i){
 if(!dbSameInheritance)return dbSingleFormula[i];
 const x=String.raw`x_{\mathrm{${names.zh[i]}}}`;
 const R=String.raw`R_{\mathrm{${names.zh[i]}}}`;
 switch(i){
 case 0:return String.raw`${R}=\frac{1}{1-r_{spark}(1-${x}^{-8})}`;
 case 4:return String.raw`${R}=\frac{1}{${x}}`;
 case 1:case 2:case 6:return String.raw`${R}=\frac{1}{${x}}`;
 case 3:return dbSingleFormula[i];
 case 5:return dbSingleFormula[i];
 case 7:return String.raw`${R}=${x}`;
 }
}
// All single, pair, quad and custom results use the same mass-state model.
// q acts on log10(M), never directly on log10(E). The k-q normalization
// follows only after mapping the previous target to terminal BH mass.
function dbSingles(){
 return dbBase.map((_,i)=>dbComboModel(Array.from({length:8},(_,j)=>i===j?dbLevels[j]:0)));
}
function dbPairs(s){return dbPairMembers.map(m=>dbComboModel(Array.from({length:8},(_,i)=>m.includes(i)?dbLevels[i]:0)));}
function dbNumber(n){return Number.isFinite(n)&&n>0?'×'+n.toFixed(3):'—'}
function dbLocalizedFormula(formula){
 // The validation switch changes both the numeric model and the visible MathML equation.
 // Replace standalone k only (never the k in r_{spark}).
 if(!dbStageAbove20){
  formula=formula.replace(/(?<![A-Za-z])k(?![A-Za-z])/g,'1');

 }
 if(lang==='zh')return formula;
 const english=['HG','DU','ST','BSM','ES','SN','CC','VD'];
 const chinese=['沉重引力','微光宇宙','迟缓时间','残破星图','元素不足','短夜','冷寂连珠','真空衰变'];
 for(let i=0;i<chinese.length;i++)formula=formula.replaceAll(chinese[i],english[i]);
 return formula;
}
function dbRenderMath(){} // Formulas are rendered synchronously using HTML.
const dbColors=['#F2A11B','#B9A0DD','#E9D955','#D3E4ED','#64D9A1','#FF8AB1','#79E0DD','#E78ACB'];
const dbPairColors=['#eebd38','#b1dc99','#b0b5d4','#ec9673','#a0c7f0','#92a5e8','#8ebcbf','#9cdec7'];
const dbGlyphs=['◉','◈','◷','✧','⬡','☾','❄','◎'];
function dbBadge(i,level){const c=dbColors[i];return `<span class="db-badge" style="--db-accent:${c}"><span class="db-glyph">${dbGlyphs[i]}</span><span class="db-badge-name">${names[lang][i]}${level===undefined?'':` <small>Lv${level}</small>`}</span></span>`}
function dbLevelPicker(i,allowZero=false){const levels=allowZero?[0,1,2,3,4]:[1,2,3,4];const lv=allowZero?dbCustomLevels[i]:dbLevels[i];const attr=allowZero?'data-db-custom-level':'data-db-level';const disabled=allowZero&&lv===0&&dbCustomLevels.filter(x=>x>0).length>=4;return `<select class="db-title-level" ${attr}="${i}" aria-label="${names[lang][i]} level">${levels.map(l=>`<option value="${l}" ${lv===l?'selected':''} ${disabled&&l>0?'disabled':''}>${l}</option>`).join('')}</select>`} 
function dbNamedPicker(i){return `<span class="db-inline-name" style="--db-accent:${dbColors[i]}"><span class="db-glyph">${dbGlyphs[i]}</span><strong>${names[lang][i]}</strong><span class="db-lv-word">Lv</span>${dbLevelPicker(i)}</span>`}
function dbComboGradientStyle(members){
 const colors=members.map(i=>dbColors[i]);
 const pct=i=>(100*i/(colors.length-1)).toFixed(3)+'%';
 const colorStops=colors.map((c,i)=>`${c} ${pct(i)}`).join(',');
 const tintStops=colors.map((c,i)=>`color-mix(in srgb,${c} 16%,#0d1a2a) ${pct(i)}`).join(',');
 const softBorderStops=colors.map((c,i)=>`color-mix(in srgb,${c} 45%,#182b3d) ${(100*i/(colors.length-1)).toFixed(3)}%`).join(',');
 return `--db-combo-color-stops:${colorStops};--db-combo-tint-stops:${tintStops};--db-combo-soft-border-stops:${softBorderStops};--db-combo-first:${colors[0]};--db-combo-last:${colors[colors.length-1]};`;
}
function dbComboTitle(i){const members=i<8?dbPairMembers[i]:i===8?[0,2,6,7]:[1,3,4,5];const colors=members.map(j=>dbColors[j]);return `<div class="db-combo-title" style="--db-a:${colors[0]};--db-b:${colors[colors.length-1]};"><strong>${names[lang][8+i]}</strong><div class="db-combo-badges">${members.map(j=>dbNamedPicker(j)).join('')}</div></div>`}


const dbColumnVisibilityKey='og-dbColumnVisibility';
let dbColumnVisibility=(()=>{try{const a=JSON.parse(safeStorage.getItem(dbColumnVisibilityKey)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}})();

function refreshDebuffRowGradients(table){
 if(!table)return;
 for(const row of table.tBodies[0]?.rows||[]){
  const cells=Array.from(row.cells).filter(cell=>!cell.classList.contains('db-col-hidden'));
  const total=cells.reduce((sum,cell)=>sum+cell.getBoundingClientRect().width,0);
  let offset=0;
  for(const cell of cells){
   cell.style.setProperty('--db-row-width',total+'px');
   cell.style.setProperty('--db-cell-offset',offset+'px');
   offset+=cell.getBoundingClientRect().width;
  }
 }
}
function buildDebuffMobileCards(area,headers){
 const table=area.querySelector('.db-scroll-shell table');if(!table)return;
 const cards=document.createElement('div');cards.className='db-mobile-cards';
 Array.from(table.tBodies[0]?.rows||[]).forEach(row=>{
  const card=document.createElement('article');card.className='db-mobile-card';
  // Preserve the combination's member-color CSS variables when cloning the table row.
  card.style.cssText=row.style.cssText;
  if(row.closest('.db-table-page-1'))card.dataset.dbPair='true';
  if(row.closest('.db-table-page-2'))card.dataset.dbQuad='true';
  Array.from(row.cells).forEach((cell,i)=>{
   const field=document.createElement('section');field.className='db-mobile-field';field.dataset.dbColumn=String(i);
   const label=document.createElement('div');label.className='db-mobile-label';label.textContent=headers[i]||'';
   const value=document.createElement('div');value.className='db-mobile-value';
   // Clone original content; preserve reward, name and combination styling.
   Array.from(cell.childNodes).forEach(node=>value.appendChild(node.cloneNode(true)));
   // The formula is measured at its natural MathML width inside a scroll viewport.
   if(cell.querySelector('math')){
    const viewport=document.createElement('div');viewport.className='db-mobile-formula-scroll';
    const content=document.createElement('div');content.className='db-mobile-formula-content';
    while(value.firstChild)content.appendChild(value.firstChild);
    viewport.appendChild(content);value.appendChild(viewport);
   }
   field.append(label,value);card.append(field);
  });cards.append(card);
 });
 area.querySelector('.db-scroll-shell').after(cards);
 return cards;
}
function setupDebuffColumns(area,headers){
 const shell=area.querySelector('.db-scroll-shell');if(!shell)return;
 const bar=document.createElement('div');bar.className='db-columns-bar';
 const toggle=document.createElement('button');toggle.type='button';toggle.className='db-columns-toggle';
 toggle.textContent=t('LEGACY_TEXT_021');toggle.setAttribute('aria-expanded','false');
 const panel=document.createElement('div');panel.className='db-columns-panel';panel.hidden=true;
 const visible=dbColumnVisibility[dbPage]||[];
 const table=shell.querySelector('table');
 const cards=area.querySelector('.db-mobile-cards');
 const media=window.matchMedia('(max-width:640px)');
 function updateLabel(){toggle.textContent=media.matches?(t('LEGACY_TEXT_022')):(t('LEGACY_TEXT_023'))}
 updateLabel();media.addEventListener?.('change',updateLabel);
 function apply(){
  Array.from(table.rows).forEach(row=>Array.from(row.cells).forEach((cell,i)=>cell.classList.toggle('db-col-hidden',i>0&&visible[i]===false)));
  cards?.querySelectorAll('[data-db-column]').forEach(field=>{field.hidden=(+field.dataset.dbColumn)>0&&visible[+field.dataset.dbColumn]===false;});
  const viewport=shell.querySelector('.table-scroll'),top=shell.querySelector('.db-scroll-top'),track=shell.querySelector('.db-scroll-top-track');
  track.style.width=table.scrollWidth+'px';top.scrollLeft=viewport.scrollLeft;refreshDebuffRowGradients(table);
  viewport.dispatchEvent(new Event('scroll'));
 }
 headers.forEach((header,i)=>{
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=i===0||visible[i]!==false;input.disabled=i===0;
  input.addEventListener('change',()=>{visible[i]=input.checked;dbColumnVisibility[dbPage]=visible;safeStorage.setItem(dbColumnVisibilityKey,JSON.stringify(dbColumnVisibility));apply()});
  label.append(input,document.createTextNode(header));panel.append(label);
 });
 toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))});
 bar.append(toggle,panel);shell.parentNode.insertBefore(bar,shell);
 apply();
}
function setupDebuffScroll(area){
 const shell=area.querySelector('.db-scroll-shell');if(!shell)return;
 const viewport=shell.querySelector('.table-scroll'),top=shell.querySelector('.db-scroll-top'),track=shell.querySelector('.db-scroll-top-track');
 const table=viewport.querySelector('table');if(!table)return;
 track.style.width=table.scrollWidth+'px';
 let syncing=false;
 const edges=()=>{const max=viewport.scrollWidth-viewport.clientWidth;shell.classList.toggle('can-left',viewport.scrollLeft>1);shell.classList.toggle('can-right',viewport.scrollLeft<max-1);top.style.visibility=max>1?'visible':'hidden';};
 const sync=(from,to)=>{if(syncing)return;syncing=true;to.scrollLeft=from.scrollLeft;edges();syncing=false;};
 top.addEventListener('scroll',()=>sync(top,viewport),{passive:true});
 viewport.addEventListener('scroll',()=>sync(viewport,top),{passive:true});
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{track.style.width=table.scrollWidth+'px';refreshDebuffRowGradients(table);edges();}):null;
 if(observer){observer.observe(viewport);observer.observe(table);}refreshDebuffRowGradients(table);
 edges();
}
function renderDebuffsV14(){const area=$('dbContent');if(!area)return;$('layersLabel').textContent=t('LEGACY_TEXT_024');const zh=lang==='zh',s=dbSingles(),pairs=dbPairs(s),four=[[0,2,6,7],[1,3,4,5]].map(m=>dbComboModel(Array.from({length:8},(_,i)=>m.includes(i)?dbLevels[i]:0)));
 $('dbStageToggle').textContent=`n > 20 · ${dbStageAbove20?'ON':'OFF'}`;$('dbStageToggle').classList.toggle('active',dbStageAbove20);$('dbStageToggle').setAttribute('aria-pressed',String(dbStageAbove20));$('dbStageDescription').textContent=t(dbStageAbove20?'DB_STAGE_HIGH':'DB_STAGE_LOW');$('dbPreviousOff').textContent=t('LEGACY_TEXT_025');$('dbPreviousSame').textContent=t('LEGACY_TEXT_026');$('dbPreviousOff').classList.toggle('active',!dbSameInheritance);$('dbPreviousSame').classList.toggle('active',dbSameInheritance);const n=names[lang];document.querySelectorAll('.deb-tabs button').forEach((b,i)=>{b.classList.toggle('active',dbPage===i);b.textContent=t(['DB_TAB_SINGLE','DB_TAB_PAIR','DB_TAB_FOUR','DB_TAB_CUSTOM'][i])});
 let rows='';const th=(dbPage===0?['DB_COL_NAME','DB_COL_EFFECT','DB_COL_CONSTANT','DB_COL_EQUATION','DB_COL_RATIO']:dbPage===1?['DB_COL_PAIR','DB_COL_PAIR_CONSTANT','DB_COL_EQUATION','DB_COL_RATIO']:['DB_COL_PLAN','DB_COL_EQUATION','DB_COL_RATIO']).map(k=>t(k));
 if(dbPage===0){rows=s.map((v,i)=>`<tr style="--db-row:${dbColors[i]}"><td>${dbNamedPicker(i)}</td><td>${dbLevelRule(i,zh)}${dbXDefinition(i,zh)}</td><td>${dbLevels[i]>=3?dbReward((dbConstantNames[lang]??dbConstantNames.en)[i],dbColors[i]):(t('LEGACY_TEXT_027'))}</td><td>${dbMath(dbLocalizedFormula(dbSingleFormulaMode(i)))}${i===0?`<small class="db-model-note">${t('LEGACY_TEXT_028')}</small>`:""}</td><td><strong>${dbNumber(v)}</strong></td></tr>`).join('')}
 if(dbPage===1){rows=pairs.map((v,i)=>`<tr style="${dbComboGradientStyle(dbPairMembers[i])}"><td>${dbComboTitle(i)}</td><td>${dbPairMembers[i].every(j=>dbLevels[j]>=3)?dbReward((dbPairConstantNames[lang]??dbPairConstantNames.en)[i],dbPairColors[i]):(t('LEGACY_TEXT_029'))}</td><td>${dbMath(dbLocalizedFormula(dbComboFormula(Array.from({length:8},(_,j)=>dbPairMembers[i].includes(j)?dbLevels[j]:0))))}</td><td><strong>${dbNumber(v)}</strong></td></tr>`).join('')}

 if(dbPage===2){rows=[0,1].map(i=>`<tr style="${dbComboGradientStyle(i===0?[0,2,6,7]:[1,3,4,5])}"><td>${dbComboTitle(8+i)}</td><td>${dbMath(dbLocalizedFormula(dbComboFormula(Array.from({length:8},(_,j)=>(i===0?[0,2,6,7]:[1,3,4,5]).includes(j)?dbLevels[j]:0))))}<div class="db-quad-caveat">${t('LEGACY_TEXT_030')}</div></td><td><strong>${dbNumber(four[i])}</strong></td></tr>`).join('')}

 if(dbPage===3){const chosen=dbCustomLevels.map((l,i)=>l>0?i:-1).filter(i=>i>=0);
 const combo=Array.from({length:8},(_,i)=>`<div class="db-custom-item" style="--db-row:${dbColors[i]}"><div class="db-custom-name">${dbGlyphs[i]} <strong>${names[lang][i]}</strong> <span class="db-lv-word">Lv</span>${dbLevelPicker(i,true)}</div></div>`).join('');
 const matched=[];for(let j=0;j<8;j++)if(dbPairMembers[j].every(i=>chosen.includes(i)))matched.push(j);
 const activeText=chosen.map(i=>names[lang][i]+' Lv'+dbCustomLevels[i]).join(' + ')||(t('LEGACY_TEXT_031'));
 const matchText=matched.map(j=>names[lang][8+j]).join('、')||(t('LEGACY_TEXT_032'));
 area.innerHTML=`<div class="db-custom-grid">${combo}</div><div class="db-custom-clear-row"><button type="button" class="db-custom-clear" id="dbCustomClear">${t('LEGACY_TEXT_033')}</button></div><div class="db-custom-summary"><strong>${t('LEGACY_TEXT_034')}：</strong>${activeText}<div><strong>${t('LEGACY_TEXT_035')}：</strong>${matchText}</div><div><strong>${t('LEGACY_TEXT_036')}：</strong><span class="db-custom-formula-scroll"><span class="db-custom-formula-content">${chosen.length?dbMath(dbLocalizedFormula(dbComboFormula(dbCustomLevels))):(t('LEGACY_TEXT_037'))}</span></span></div><div><strong>${t('LEGACY_TEXT_038')}：</strong><span class="db-custom-model-ratio">${chosen.length?dbNumber(dbComboModel(dbCustomLevels)):'×1.000'}</span></div></div>`;

 }else{area.innerHTML=`<div class="db-legend">${t('LEGACY_TEXT_039')}<strong>x</strong> ${t('LEGACY_TEXT_040')} <strong>R</strong> = ${t('LEGACY_TEXT_041')}；<strong>k</strong> = ${dbEffectiveK().toPrecision(5)}；<strong>q</strong> = ${val('qCombined').toPrecision(5)}；<strong>P<sub>max</sub></strong> = ${val('power').toPrecision(5)}；<strong>r<sub>spark</sub></strong> = ${val('rs').toPrecision(5)}。<div class="db-model-note">${t('LEGACY_TEXT_042')}</div></div><div class="db-scroll-shell"><div class="db-scroll-top" aria-label="${t('LEGACY_TEXT_043')}"><div class="db-scroll-top-track"></div></div><div class="table-scroll"><table class="db-table db-table-page-${dbPage}"><thead><tr>${th.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;}
 $('dbFootnote').textContent=t('LEGACY_TEXT_044');
 if(dbPage!==3)buildDebuffMobileCards(area,th);
 setupDebuffScroll(area);
 if(dbPage!==3)setupDebuffColumns(area,th);
 area.querySelectorAll('[data-db-level]').forEach(el=>el.addEventListener('change',()=>{dbLevels[+el.dataset.dbLevel]=+el.value;safeStorage.setItem('og-dbLevels',JSON.stringify(dbLevels));renderDebuffsV14()}));
 area.querySelector('#dbCustomClear')?.addEventListener('click',()=>{dbCustomLevels=Array(8).fill(0);safeStorage.setItem('og-dbCustomLevels',JSON.stringify(dbCustomLevels));renderDebuffsV14();computeFreeze()});
 area.querySelectorAll('[data-db-custom-level]').forEach(el=>el.addEventListener('change',()=>{const i=+el.dataset.dbCustomLevel,l=+el.value;if(l>0&&dbCustomLevels[i]===0&&dbCustomLevels.filter(x=>x>0).length>=4){renderDebuffsV14();return;}dbCustomLevels[i]=l;safeStorage.setItem('og-dbCustomLevels',JSON.stringify(dbCustomLevels));renderDebuffsV14();computeFreeze()}));
 dbRenderMath();}
$('dbStageToggle').addEventListener('click',()=>{dbStageAbove20=!dbStageAbove20;safeStorage.setItem('og-dbStageAbove20',String(dbStageAbove20));renderDebuffsV14();});
for(const [id,same] of [['dbPreviousOff',false],['dbPreviousSame',true]])$(id).addEventListener('click',()=>{dbSameInheritance=same;safeStorage.setItem('og-dbSameInheritance',String(same));renderDebuffsV14();computeFreeze();});
for(const [id,same] of [['freezePreviousOff',false],['freezePreviousSame',true]])$(id).addEventListener('click',()=>{dbSameInheritance=same;safeStorage.setItem('og-dbSameInheritance',String(same));renderDebuffsV14();computeFreeze();});
for(let i=0;i<4;i++)$('dbTab'+i).addEventListener('click',()=>{dbPage=i;safeStorage.setItem('og-dbPage',String(dbPage));renderDebuffsV14()});
$('freezeGoCustom').addEventListener('click',()=>{freezeCustomExpanded=!freezeCustomExpanded;renderFreezeInlineCustom();});


