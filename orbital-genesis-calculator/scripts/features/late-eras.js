/* V–VII preview UI. Read-only presentation; no effects applied to I–IV.
 * Never hydrate actual simulation state from late-game recording examples.
 * Numeric data and rules will move into dedicated model modules when validated. */
(function(){
'use strict';
const $=id=>document.getElementById(id),key=(group,i)=>'LATE_'+group+'_'+i;
function node(tag,cls,parent,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(parent)parent.append(e);return e}
function formulaClick(e,p,g){e.tabIndex=0;e.setAttribute('role','button');const action=()=>globalThis.OGFormulaPrefab?.selectCurrent(p,g);e.addEventListener('click',action);e.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();action()}})}
function label(parent,k,tag='span',cls=''){const e=node(tag,cls,parent,t(k));e.dataset.i=k;return e}
function metric(parent,k,value='—'){const e=node('div','late-metric',parent);label(e,k);return node('strong','late-value',e,value)}
function panel(parent,k){const e=node('section','late-panel',parent);e.id=parent.id+'-'+k.toLowerCase();label(e,k,'h2');return e}
function note(parent,k){return label(parent,k,'p','late-note')}
function group(parent,k){return label(parent,k,'h3','late-group-title')}
// Stable route names for each independently visible tab group.
const lateTabRoutes={
 LATE_INHERIT:{prefix:'origin-tree',ids:['inherit','acceleration','exploration','repeat','end'],jump:true},
 LATE_NEXT_UNIVERSE:{prefix:'universe',ids:['next','current','constants','tree','primordial'],primary:true},
 LATE_CATALOG:{prefix:'observatory',ids:['catalog','probe'],jump:true},
 LATE_FREEZE:{prefix:'console',ids:['freeze','laws','history'],primary:true},
 LATE_FREEZE_TAB_OPTIMAL:{prefix:'calculator',ids:['optimal','high'],jump:true}
};
function tabs(parent,items){
 const bar=OGReferencePanel.tabs(parent),content=node('div','late-tab-content',parent),panes=[];
 const spec=lateTabRoutes[items[0][0]],view=parent.closest('[data-view]')?.dataset.view;
 items.forEach(([k,build],i)=>{
  const btn=node('button','',bar);label(btn,k);btn.type='button';btn.role='tab';
  const pane=node('div','late-tab-pane',content);pane.id=parent.id+'-pane-'+i;pane.role='tabpanel';
  btn.setAttribute('aria-controls',pane.id);pane.hidden=i!==0;btn.setAttribute('aria-selected',String(i===0));
  btn.addEventListener('click',()=>{
   for(const [b,p] of panes){p.hidden=p!==pane;b.setAttribute('aria-selected',String(p===pane))}
   if(spec&&view)OGPageRoute.changed(view,spec.prefix);
  });
  panes.push([btn,pane]);build(pane);
 });
 if(spec&&view)OGPageRoute.register(view,spec.prefix,{primary:!!spec.primary,
  read:()=>[spec.ids[panes.findIndex(([,p])=>!p.hidden)]],
  apply:parts=>{const i=spec.ids.indexOf(parts[0]);if(parts.length!==1||i<0||!panes[i])return false;panes[i][0].click();return true},
  anchor:spec.jump?()=>spec.prefix==='calculator'?document.getElementById('freezeOptimalTitle').closest('.og-analysis-heading'):parent.closest('.late-panel'):null});
 return content;
}
function list(parent,items,{grid=false,onSelect=null,onDetail=null}={}){const box=node('div','late-inspect-layout',parent),left=node('div',grid?'late-node-grid':'late-node-list',box),right=node('div','late-detail',box);let selected=-1;
 function pick(i){selected=i;right.replaceChildren();const [k,eff,raw]=items[i];label(right,k,'h3');if(eff)label(right,eff,'p');else if(raw)node('p','',right,raw);else node('p','late-note',right,'—');for(const [j,b] of [...left.children].entries())b.setAttribute('aria-pressed',String(i===j));sourceCost(right,k,{showCost:k!=='LATE_REPEAT_A'&&k!=='LATE_REPEAT_B'});onDetail?.(right,i)}
 items.forEach(([k,eff,raw],i)=>{const b=node('button','late-node',left);b.type='button';b.setAttribute('aria-pressed','false');label(b,k,'strong');if(eff)label(b,eff,'small');else if(raw)node('small','',b,raw);b.onclick=()=>{pick(i);onSelect?.(i)}});
 if(items.length)pick(0);else node('p','late-note',right,'—');
 // The details are dynamic and must follow the active locale.
 document.addEventListener('og:language',()=>{if(selected>=0)pick(selected)});return box}
// Price and unlock conditions from the actual game configuration, not recording estimates.
function sourceCost(parent,k,{showCost=true,requirementKey='LATE_PURCHASE_REQUIREMENT'}={}){const r=globalThis.OGSourceLateCosts?.[k];if(!r)return;
 const add=(title,value)=>{const line=node('div','late-rule-line',parent);label(line,title);node('b','',line,value)};
 if(showCost){const line=node('div','late-rule-line',parent);label(line,'LATE_COST');const b=node('b','og-resource-value',line,r.cost.toLocaleString('en-US'));b.dataset.resource=({LATE_ORIGIN:'origin',SOURCE_SHARDS:'shards',LATE_HEAT:'heat'})[r.currency];b.dataset.resourceLabel=r.currency;b.title=t(r.currency);b.setAttribute('aria-label',t(r.currency)+' '+b.textContent);}
 const prerequisites=[...(r.requires||[])];
 if(r.multiverse&&k!=='SOURCE_MULTIVERSE_GATE'&&!prerequisites.includes('SOURCE_MULTIVERSE_GATE'))prerequisites.push('SOURCE_MULTIVERSE_GATE');
 if(prerequisites.length)add(requirementKey,prerequisites.map(x=>t(x)).join(' / '));
 if(r.genesis)add('LATE_GENESIS_COUNT','≥ '+r.genesis);
 if(r.freeze)add('LATE_FREEZE_COUNT','≥ '+r.freeze);
 if(r.own16)add('LATE_CONST_COUNT','≥ 16');
 if(r.crown)add(requirementKey,t('SOURCE_CROWN_READY',{NUMBER:['①','②','③'][r.crown-1]??r.crown}));
}
function rows(g,n){return Array.from({length:n},(_,i)=>[key(g,i),hasTranslation('LATE_E_'+g+'_'+i)?'LATE_E_'+g+'_'+i:null])}
const count=(parent,k,n)=>metric(parent,k,'— / '+n);
const countPlain=(parent,k)=>metric(parent,k);
function shell(id){return $(id)}
function unknown(parent,k){const e=node('div','late-empty',parent);note(e,k);return e}
function disabled(parent,k){const b=label(parent,k,'button','late-action');b.type='button';b.disabled=true;return b}
function prestige(parent,k,resource){return OGPrestigeAction.mount(parent,{classes:'late-action',title:k,resource,reward:'+0',disabled:true,translate:t})}
function stats(parent,keys){const g=node('div','late-stats',parent);for(const k of keys)metric(g,k);return g}
function dial(parent,k){const box=node('div','late-dial',parent);const core=node('div','late-dial-core',box);node('strong','',core,'—');label(core,k);return box}
function progress(parent,k){label(parent,k,'div','late-progress-label');const bar=node('div','late-progress',parent);node('i','',bar);return bar}
const D=OGLateEraData;
const rewardPrefix=kind=>kind==='CONST'?'DB_CONSTANT':'DB_PAIR_CONSTANT';
function rewardCard(parent,kind,i,{detail=false,members=false}={}){
 const pre=rewardPrefix(kind),c=node('div','late-reward-card',parent);
 const item=dbConstant(pre,i,true,true),color=kind==='CONST'?dbColors[i]:dbPairColors[i];
 c.dataset.rewardKind=kind;c.style.setProperty('--reward-accent',color);
 const [a,b]=kind==='COMBO'?D.comboPairs[i]:[i,i];
 // One source of truth for reward accents and the two endpoints of every pair.
 for(const e of [parent,c]){e.style.setProperty('--reward-a',dbColors[a]);e.style.setProperty('--reward-b',dbColors[b]);e.style.setProperty('--reward-accent',color);}
 parent.dataset.rewardTheme=kind;
 const top=node('div','late-reward-top',c);
 node('span','late-reward-symbol',top,item[0]);
 const info=node('div','late-reward-name',top);
 node('strong','late-reward-constant-name',info,item[1]);
 if(members){
  const sources=node('div','late-reward-sources',top);
  if(kind==='COMBO')node('strong','late-pair-name',info,debuffName(8+i));
  const badges=node('div','late-reward-source-badges',sources);
  for(const j of kind==='COMBO'?D.comboPairs[i]:[i])distortionBadge(badges,j);
 }
 const body=node('div','late-reward-body',c);
 const effect=(name,value)=>{
  const row=node('div','late-reward-main',body);
  node('span','late-reward-effect-label',row,name);
  node('strong','late-reward-effect-value',row,value);
 };
 if(kind==='CONST'){
  const main=OGUniverseConstants.effect(i,true,true);
  const keys=['allOrbit','energy','orbitSpeed','dust','nova','dark','syzygy','origin'];
  effect(t('LATE_RELIC_EFFECT_'+keys[i]),'×'+OGUniverseConstants.format(main.main));
  const req=node('div','late-reward-requirement',body);label(req,'LATE_REQUIREMENT');node('strong','',req,'×0.98');
  if(detail){
   const base=node('div','late-reward-base',body);label(base,'LATE_CONST_BASE');node('strong','',base,'×'+OGUniverseConstants.format(OGUniverseConstants.base[i]));
   const amp=node('div','late-reward-base',body);label(amp,'LATE_CONST_BOTH');node('strong','',amp,'^3');
  }
 }else{
  // Preserve the localized effect label and separate only its numerical value.
  const match=item[2].match(/^(.*?)\s*([+×−-]\s*\d[^\n]*)$/u);
  effect(match?match[1].trim():item[2],match?match[2]:'');
 }
 return c;
}
function distortionBadge(parent,i){
 const c=node('span','late-dist-badge',parent);c.innerHTML=dbBadge(i);return c;
}
function pairBadges(parent,i){
 const pair=node('div','late-combo-pair late-named-pair',parent);
 node('strong','late-pair-name',pair,debuffName(8+i));
 const members=node('div','late-pair-members',pair);
 for(const j of D.comboPairs[i])distortionBadge(members,j);
 return pair;
}
function currentDistortionEffect(parent,i,lv){
 const h=node('div','late-dist-current-head late-reward-top',parent);
 const name=node('div','late-dist-current-name',h);
 const glyph=node('span','late-dist-current-glyph late-reward-symbol',name,dbGlyphs[i]);glyph.setAttribute('aria-hidden','true');
 node('strong','',name,debuffName(i));node('span','late-dist-current-level',h,'Lv '+lv);
 const body=node('div','late-reward-body late-dist-effect-body',parent);
 const effect=node('div','late-dist-current-effect late-reward-main',body);
 if(lv>0){
  const text=dbLevelRule(i,lang,lv),match=text.match(/^(.*?)\s*([+×^−-]\s*\d[^\n]*)$/u);
  node('span','late-reward-effect-label',effect,match?match[1].trim():text);
  if(match)node('strong','late-reward-effect-value',effect,match[2]);
 }else label(effect,'LATE_NO_ACTIVE_DISTORTION');

}

function header(p,kicker,key){return OGReferencePanel.header(p,kicker,key)}
function bar(parent,k){const e=node('div','late-progress-meta',parent);label(e,k);node('strong','',e,'—');const track=node('div','late-progress',parent);node('i','',track);return track}
function status(parent,k,value='—'){const e=node('div','late-status',parent);label(e,k);node('strong','',e,value);return e}
function actions(parent,keys){const a=node('div','late-actions',parent);keys.forEach(k=>disabled(a,k));return a}
function titleless(parent,k,cls=''){const p=panel(parent,k);p.firstElementChild.remove();if(cls)p.classList.add(cls);return p}
function strip(parent,fields){const p=node('div','late-inline-stats',parent);for(const [k,v] of fields)status(p,k,v);return p}
function blankLine(p,k){const a=node('div','late-rule-line',p);label(a,k);node('b','',a,'—');return a}
function textCard(parent,k,eff,cls=''){const c=node('div','late-detail '+cls,parent);label(c,k,'h3');if(eff)label(c,eff,'p');else node('p','late-note',c,'—');return c}
const V=shell('lateV');
const genesis=titleless(V,'LATE_GENESIS','late-genesis-panel');header(genesis,'01 / V','LATE_GENESIS');
const g=node('div','late-genesis-main',genesis),d=dial(g,'LATE_PROGRESS');
const originGlyph=d.querySelector('strong');originGlyph.textContent='';originGlyph.className='og-resource-icon';originGlyph.dataset.resource='origin';originGlyph.setAttribute('aria-hidden','true');d.querySelector('span').remove();d.classList.add('late-genesis-progress-dial');d.setAttribute('role','progressbar');d.setAttribute('aria-valuemin','0');d.setAttribute('aria-valuemax','100');
const detail=node('div','late-genesis-info',g);
const genesisTop=node('div','late-genesis-top',detail);
const genesisSlot=node('div','late-genesis-reset-slot',detail),genesisPending=node('div','late-genesis-pending',genesisSlot);
const genesisProgress=bar(genesisPending,'LATE_PROGRESS'),genesisProgressText=genesisProgress.previousElementSibling.querySelector('strong');genesisProgress.setAttribute('role','progressbar');genesisProgress.setAttribute('aria-valuemin','0');genesisProgress.setAttribute('aria-valuemax','100');
label(genesisPending,'LATE_GENESIS_FLAVOR','p','late-genesis-flavor');
const genesisReady=node('div','late-genesis-ready',genesisSlot);const genesisReadyLabel=label(genesisReady,'LATE_GENESIS_READY','div','late-progress-meta');
const genesisAction=prestige(genesisReady,'LATE_GENESIS','origin');genesisAction.button.onclick=()=>globalThis.ogNovaControls?.branch({kind:'genesis'});
const genesisMeta=node('div','late-genesis-meta',genesisTop);
const genesisAge=blankLine(genesisMeta,'SN_NOVA_AGE').querySelector('b');
const genesisCondition=strip(genesisMeta,[['LATE_RUNG','0'],['LATE_REQUIREMENT','—']]);const genesisConditionValues=genesisCondition.querySelectorAll('strong');
genesisCondition.children[1].tabIndex=0;genesisCondition.children[1].setAttribute('role','button');const showMechanics=()=>{OGGenesisFormulas.setMechanics();OGFormulaPrefab.selectCurrent('V')};genesisCondition.children[1].onclick=showMechanics;genesisCondition.children[1].onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showMechanics()}};
const bonus=node('div','late-bonus-table',detail),bonusValues=[];
for(const k of ['LATE_CURRENT_BONUS','LATE_NEXT_BONUS']){const row=node('div','late-bonus-row',bonus);label(row,k,'strong');bonusValues.push([blankLine(row,'LATE_OUTPUT').querySelector('b'),blankLine(row,'LATE_FLOW').querySelector('b')]);row.tabIndex=0;row.setAttribute('role','button');const choose=()=>{OGGenesisFormulas.setBonus();OGFormulaPrefab.selectCurrent('V')};row.onclick=choose;row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}}}

const genesisFooter=node('div','late-genesis-footer',detail);const genesisWallet=node('div','late-genesis-wallet',genesisFooter);label(genesisWallet,'LATE_ORIGIN');const genesisBalance=node('strong','og-resource-value',genesisWallet,'0');genesisBalance.dataset.resource='origin';const genesisCount=blankLine(genesisFooter,'LATE_GENESIS_COUNT').querySelector('b');
const genesisOriginNote=label(detail,'LATE_ORIGIN_NOTE','p','late-note late-origin-note');
const origin=titleless(V,'LATE_ORIGIN_TREE','late-tree-panel');header(origin,'02 / V','LATE_ORIGIN_TREE');

const sub=node('div','late-inner',origin);sub.id='late-origin-tree';
const treeGroups=['INHERIT','ACCEL','EXPLORE','REPEAT','END'];
let repeatUI=null;
function treeSelect(g,i){OGGenesisFormulas.setTree(g,i);OGFormulaPrefab.selectCurrent('V')}
tabs(sub,[
 ['LATE_INHERIT',q=>list(q,rows('INHERIT',12),{onSelect:i=>treeSelect('INHERIT',i)})],
 ['LATE_ACCEL',q=>list(q,rows('ACCEL',12),{onSelect:i=>treeSelect('ACCEL',i)})],
 ['LATE_EXPLORE',q=>list(q,rows('EXPLORE',10),{onSelect:i=>treeSelect('EXPLORE',i)})],
 ['LATE_REPEAT',q=>{
 const R=OGOriginRepeat,W=OGWide;let selected=0,detailFields=null;
 const get=()=>{const f=globalThis.OGSimulationSession?.frame(),state=globalThis.OGSimulationSession?.state()||{};return {available:!!f?.genesis,balance:f?.genesis?.origin??0,levels:f?.genesis?.repeat??[0,0],enabled:!!f?.genesis&&!!state.started&&globalThis.ogSimulationMode!=='case'&&!globalThis.ogOrbitalSession}};
 const fmt=v=>W.formatSimulationValue(v,lang);
 const purchase=(index)=>{const {balance,levels,enabled}=get();if(!enabled)return;const can=index==null?levels.some((v,i)=>W.cmp(balance,R.nextCost(i,v))>=0):W.cmp(balance,R.nextCost(index,levels[index]))>=0;if(can)globalThis.ogNovaControls?.branch(index==null?{kind:'originRepeat'}:{kind:'originRepeat',index})};
 const box=list(q,[['LATE_REPEAT_A','LATE_E_REPEAT_A'],['LATE_REPEAT_B','LATE_E_REPEAT_B']],{onSelect:i=>treeSelect('REPEAT',i),onDetail:(right,i)=>{
  selected=i;
  const lv=node('p','late-note',right),effect=blankLine(right,'LATE_REPEAT_NEXT_EFFECT').querySelector('b');
  const cost=blankLine(right,'LATE_COST').querySelector('b');cost.classList.add('og-resource-value');cost.dataset.resource='origin';
  const acquire=label(right,'LATE_ACQUIRE','button','late-action');acquire.type='button';acquire.onclick=()=>purchase(i);
  detailFields={lv,effect,cost,acquire};if(repeatUI)repeatUI.paint();
 }});
 box.classList.add('late-repeat-layout');
 const left=box.firstElementChild,buttons=[...left.children],fields=buttons.map((b,i)=>{
  b.dataset.originRepeat=i;const rhs=node('span','late-node-values',b),cost=node('strong','og-resource-value',rhs);cost.dataset.resource='origin';const lv=node('small','',rhs);b.ondblclick=()=>purchase(i);return {cost,lv}
 });
 const batch=node('div','late-detail',left),availability=label(batch,'LATE_REPEAT_UNAVAILABLE','p','late-note'),summary=node('div','late-rule-line',batch);label(summary,'LATE_REPEAT_AVAILABLE');const number=node('b','',summary);
 const all=label(batch,'LATE_BUY_ALL','button','late-action');all.type='button';all.onclick=()=>purchase();
 const autoRow=node('div','og-auto-box',batch),head=node('div','og-auto-head',autoRow);label(head,'LATE_AUTO_REPEAT','strong');const controls=node('div','og-auto-control',head),toggle=node('button','og-auto-switch',controls);toggle.type='button';toggle.dataset.originRepeatAuto='';node('span','og-switch-indicator',toggle);toggle.onclick=()=>{globalThis.ogSetGenesisAuto?.('repeat',!globalThis.ogGenesisAutoState?.('repeat'));paint()};label(autoRow,'LATE_REPEAT_AUTO_DESC','small');
 let lastKey=null;
 function paint(){
  const {balance,levels,enabled,available:modeled}=get(),auto=!!globalThis.ogGenesisAutoState?.('repeat');
  const k=JSON.stringify([lang,String(balance),levels.map(String),enabled,modeled,auto,selected]);if(lastKey===k&&detailFields?.lv.textContent)return;lastKey=k;
  availability.hidden=modeled;const prices=levels.map((v,i)=>R.nextCost(i,v)),available=prices.map(v=>modeled&&W.cmp(balance,v)>=0);
  fields.forEach((f,i)=>{f.cost.textContent=modeled?fmt(prices[i]):'—';f.lv.textContent=modeled?'Lv '+levels[i]:'Lv —';buttons[i].classList.toggle('is-affordable',enabled&&available[i])});
  const total=W.intAdd(levels[0],levels[1]);const tab=sub.querySelectorAll('.late-tabs button')[3];if(tab){let lv=tab.querySelector('.late-repeat-tab-level');if(!lv)lv=node('small','late-repeat-tab-level',tab);lv.textContent=modeled?'Lv '+total:'Lv —'}
  if(detailFields){const i=selected,next=W.intAdd(levels[i],1);detailFields.lv.textContent=modeled?'Lv '+levels[i]+' → '+next+' · '+t(available[i]?'LATE_REPEAT_AFFORDABLE':'LATE_REPEAT_INSUFFICIENT'):t('LATE_REPEAT_UNAVAILABLE');detailFields.effect.textContent=modeled?'×'+fmt(R.bonus(i,levels[i]))+' → ×'+fmt(R.bonus(i,next)):'—';detailFields.cost.textContent=modeled?fmt(prices[i]):'—';detailFields.acquire.disabled=!enabled||!available[i]}
  all.disabled=!enabled||!available.some(Boolean);number.textContent=modeled?'0':'—';
  if(available.some(Boolean)){const preview=R.buyCheapest(balance,levels);number.textContent=String(W.add(W.sub(preview.levels[0],levels[0]),W.sub(preview.levels[1],levels[1])))}
  toggle.setAttribute('aria-pressed',String(auto));toggle.setAttribute('aria-label',t('LATE_AUTO_REPEAT'));toggle.disabled=globalThis.ogSimulationMode==='case';
 }
 repeatUI={paint:()=>{lastKey=null;paint()},update:paint};document.addEventListener('og:genesis-auto',paint);paint();
 }],
 ['LATE_END',q=>list(q,rows('END',2),{onSelect:i=>treeSelect('END',i)})]
]);
globalThis.ogInspectOriginTree=id=>{const [g,i]=String(id).split(':');const j=treeGroups.indexOf(g);if(j<0)return;document.querySelector('[data-view-target=genesis]').click();sub.querySelectorAll('.late-tabs button')[j].click();const b=sub.querySelectorAll('.late-tab-pane')[j].querySelectorAll('.late-node')[Number(i)];b?.click();b?.scrollIntoView({block:'nearest'})};

const relic=titleless(V,'LATE_RELIC_EFFECTS','late-relic-panel');header(relic,'03 / V','LATE_RELIC_EFFECTS');OGPageRoute.section('genesis','relics',()=>relic);
const relicInfo=node('div','late-detail late-relic-mechanism',relic);group(relicInfo,'LATE_RELIC_ALTAR');note(relicInfo,'SOURCE_RELIC_DELIVERY_RULE');note(relicInfo,'SOURCE_RELIC_SELECTION_RULE');formulaClick(relicInfo,'combined','relic-mechanism');
const relicControl=node('label','late-relic-slider',relic);
label(relicControl,'LATE_RELIC_LEVEL');const relicRange=node('input','',relicControl);relicRange.type='range';relicRange.min='1';relicRange.max='20';relicRange.step='1';relicRange.id='lateRelicLevel';relicRange.value='12';
const relicLevel=node('strong','',relicControl,'Lv 12');
const relicLegend=node('div','late-rarity-legend late-relic-legend',relic);
const relicRarityKey=r=>r>=2?'LATE_RARITY_3':r===1?'LATE_RARITY_2':'LATE_RARITY_0';
for(const r of [0,1,3]){const item=node('span','',relicLegend);node('i','late-rarity rarity-'+r,item);label(item,relicRarityKey(r))}
const relicRender=[],relicSelect=[];
const relicPage=p=>{
 const sets=node('div','late-relic-sets',p),buttons=[],values=[],levels=[];let selected=0;
 function draw(){const lv=+relicRange.value;buttons.forEach(({b,i})=>{b.setAttribute('aria-pressed',String(selected===i));const dot=b.querySelector('[data-rarity-label]');if(dot)dot.title=t(dot.dataset.rarityLabel)});values.forEach(({e,i})=>e.textContent=OGRelicEffects.display(D.relics[i],lv,2));levels.forEach(e=>e.textContent=' Lv '+lv);sets.querySelectorAll('[data-relic-scope]').forEach(e=>e.textContent=OGRelicEffects.orbitScope(+e.dataset.relicScope).map(orbitName).join(' · ')+' '+t('LATE_RELIC_EFFECT_orbit'))}
 function pick(i=selected){selected=i;sets.querySelectorAll('.late-relic-set-pick').forEach(b=>b.setAttribute('aria-pressed','false'));OGGenesisFormulas.setSelection(i,+relicRange.value);OGFormulaPrefab.selectCurrent('V');draw()}
 for(let set=0;set<8;set++){
  const group=node('section','late-relic-set',sets);group.dataset.relicSet=set;
  const heading=node('div','late-relic-set-title',group);const setButton=label(heading,'LATE_RELIC_SET_'+set,'button','late-relic-set-pick');setButton.type='button';setButton.dataset.setSelect=set;setButton.setAttribute('aria-pressed','false');setButton.onclick=()=>{selected=-1;sets.querySelectorAll('.late-relic-set-pick').forEach(b=>b.setAttribute('aria-pressed',String(b===setButton)));OGGenesisFormulas.setSet(set);OGFormulaPrefab.selectCurrent('V');draw()};
  const grid=node('div','late-relic-grid',group);
  // Original bookshelf: blue/blue/yellow above white/white/white.
  for(const j of [3,4,5,0,1,2]){
   const i=set*6+j,item=D.relics[i],b=node('button','late-relic-item',grid);b.type='button';b.dataset.relic=i;
   const title=node('div','late-relic-title',b);const dot=node('i','late-rarity rarity-'+D.relicRarity[i],title);dot.title=t(relicRarityKey(D.relicRarity[i]));dot.dataset.rarityLabel=relicRarityKey(D.relicRarity[i]);label(title,'LATE_RELIC_'+i);levels.push(node('span','late-relic-lv',title));
   const effect=node('span','late-relic-effect',b);const scope=OGRelicEffects.orbitScope(i);if(scope){const scoped=node('span','',effect);const updateScope=()=>scoped.textContent=scope.map(orbitName).join(' · ')+' '+t('LATE_RELIC_EFFECT_orbit');updateScope();scoped.dataset.relicScope=i;}else label(effect,'LATE_RELIC_EFFECT_'+item[0]);values.push({e:node('strong','late-relic-number',effect),i});b.onclick=()=>pick(i);buttons.push({b,i})
  }
  const rewards=node('div','late-relic-set-rewards',group);
  D.relicSetRewards[set].forEach(([effect,display],j)=>{const row=node('button','late-relic-set-reward',rewards);row.type='button';row.dataset.setPieces=(j+1)*2;const title=node('span','late-set-pieces',row);node('span','',title,String((j+1)*2));label(title,'LATE_RELIC_SET_PIECES');node('span','',row,' · ');label(row,'LATE_RELIC_EFFECT_'+effect);node('strong','',row,' '+display);row.onclick=()=>setButton.click()})
 }
 relicRender.push(draw);relicSelect.push(pick);draw();document.addEventListener('og:language',draw);
};
relicPage(relic);
relicRange.addEventListener('input',()=>{relicLevel.textContent='Lv '+relicRange.value;relicRender.forEach(f=>f());updateResources()});
globalThis.ogInspectRelic=i=>{if(!Number.isInteger(i)||i<0||i>=48)return;document.querySelector('[data-view-target=genesis]').click();relicSelect[0](i);relic.querySelector('[data-relic="'+i+'"]').scrollIntoView({block:'nearest'})};
globalThis.ogInspectRelicSet=i=>{document.querySelector('[data-view-target=genesis]').click();const b=relic.querySelector('[data-set-select="'+i+'"]');b?.click();b?.scrollIntoView({block:'nearest'})};
const VI=shell('lateVI');
const multi=titleless(VI,'LATE_MULTI','late-multi-panel');header(multi,'01 / VI','LATE_MULTI_CONSOLE');

tabs(multi,[
 ['LATE_NEXT_UNIVERSE',p=>{
  const S=OGMultiverseSelection,draft=OGDistortionDraft;let {levels,power}=draft.snapshot();
  const box=node('div','late-inspect-layout late-distortion-layout',p),left=node('div','late-distortions',box),right=node('div','late-detail late-dist-detail',box);let selected=0;
  const buttons=[],controls=[];
  const slots=node('div','late-inline-stats late-slot-status',left),slotValue=node('div','late-status',slots);label(slotValue,'LATE_SLOTS');const slotNumber=node('strong','',slotValue);
  right.classList.add('late-draft-viewport');const scroll=node('div','late-draft-scroll',right);const effectsHost=node('div','late-draft-effects',scroll),rewards=node('div','late-draft-rewards',scroll);
  const footer=node('div','late-panel-footer late-dist-summary',p);
  const totals=node('div','late-dist-summary-grid',footer);
  const head=node('div','late-dist-summary-caption',totals);
  const selectedCount=node('span','',head),powerSource=node('small','late-dist-power-source',head);
  const cells=[];
  function summaryMetric(k){const cell=node('div','late-dist-summary-metric',totals);label(cell,k,'span');const value=node('strong','',cell);cells.push(value);return value}
  summaryMetric('DA_FIRST_SHORT');summaryMetric('DA_SAME_SHORT');summaryMetric('LATE_ORIGIN_BONUS');summaryMetric('LATE_SHARD_BONUS');summaryMetric('SOURCE_GAME_DISTORTION_ESTIMATE');
  const removalRows=Array.from({length:4},()=>({title:node('div','late-dist-summary-caption late-dist-removal-title',totals),values:Array.from({length:5},()=>node('div','late-dist-removal-value',totals))}));
  const clear=label(footer,'LATE_NEXT_NO_DIST','button','late-action late-dist-clear');clear.type='button';
  const multiplier=v=>'×'+(Math.round((v+Number.EPSILON)*100)/100).toFixed(2);
  // The draft estimates the NEXT universe, so remove the CURRENT
  // distortion's power penalty before applying the draft penalty.
  // The independent lower calculator retains its own input.
  function summaryPower(){
   const session=globalThis.OGSimulationSession,f=session?.frame(),b=f?.blackhole;
   if(!session?.state()?.started||!b?.born||!f?.genesis)return {value:power,source:'input'};
   const d=OGBlackHole.spinPower(b,undefined,true).power;
   const reduction=S.effects(f.genesis.distortions).powerReduction;
   const raw=d.override?.id==='fixedPower'?d.value:OGWide.add(d.raw,reduction);
   const value=Number(raw);
   return {value:Number.isFinite(value)?Math.max(1,value):null,source:'simulation'};
  }
  let summaryPowerKey='';
  const timeDisplay=(a,p)=>{const r=p===null?null:OGDistortionAnalytic.calculate(a,p);return r?[multiplier(r.first),multiplier(r.same)]:['—','—']};
  function refreshPower(){if(totals.closest('[hidden]'))return;const p=summaryPower(),key=JSON.stringify(p);if(key!==summaryPowerKey)renderSummary()}

  function renderSummary(){
   const p=summaryPower();summaryPowerKey=JSON.stringify(p);totals.dataset.powerSource=p.source;totals.dataset.power=String(p.value??'');
   const r=S.rewardMultipliers(levels),active=levels.flatMap((lv,i)=>lv>0?[i]:[]);
   selectedCount.textContent=active.length?t('LATE_DIST_SELECTED_COUNT',{COUNT:active.length}):t('LATE_DIST_NO_DISTORTION');
   powerSource.textContent=t(p.source==='simulation'?'DA_POWER_SIMULATION':'DA_POWER_INPUT')+' ('+(p.value==null?'—':Number(p.value.toPrecision(5)))+')';
   powerSource.title=t('DA_MODEL_SCOPE');
   const [first,same]=timeDisplay(levels,p.value);cells[0].title=cells[1].title=t('DA_LEGACY_WARNING')+' · '+t(p.source==='simulation'?'DA_POWER_SIMULATION':'DA_POWER_INPUT')+': '+(p.value??'—');cells[0].textContent=first;cells[1].textContent=same;cells[2].textContent=multiplier(r.origin);cells[3].textContent=multiplier(r.shards);cells[4].textContent=multiplier(S.gameLoopMultiplier(levels));
   removalRows.forEach(({title,values},j)=>{
    const i=active[j],preview=i===undefined?null:S.removalPreview(levels,i);
    title.hidden=!preview;values.forEach(e=>e.hidden=!preview);if(!preview)return;
    title.textContent=t('LATE_DIST_REMOVE_PREVIEW',{NAME:debuffName(i)});title.style.setProperty('--removal-accent',dbColors[i]);
    const before=[...timeDisplay(levels,p.value),multiplier(preview.before.origin),multiplier(preview.before.shards),multiplier(S.gameLoopMultiplier(levels))];
    const after=[...timeDisplay(preview.levels,p.value),multiplier(preview.after.origin),multiplier(preview.after.shards),multiplier(S.gameLoopMultiplier(preview.levels))];
    values.forEach((e,k)=>{e.textContent=before[k]+' → '+after[k];e.dataset.direction=k<2||k===4?'neutral':'loss'});
   });
  }
  function inspect(i){selected=i;effectsHost.replaceChildren();rewards.replaceChildren();
   group(effectsHost,'LATE_SELECTED_DISTORTIONS');
   const active=levels.flatMap((lv,j)=>lv>0?[j]:[]);
   const effects=node('div','late-dist-current-list',effectsHost);
   if(!active.length)label(effects,'LATE_DIST_NO_DISTORTION','p','late-note');
   const matched=D.comboPairs.flatMap((m,j)=>m.every(k=>levels[k]>0)?[j]:[]);
    // Pair order follows the catalog; repeated members are display-only.
    const paired=new Set();
    const effect=(parent,j)=>{
     const section=node('section','late-dist-selected-effect',parent);section.dataset.effectDistortion=j;section.style.setProperty('--dist',dbColors[j]);
     currentDistortionEffect(section,j,levels[j]);return section;
    };
    for(const j of matched){
     const members=D.comboPairs[j],pair=node('section','late-selected-pair',effects);
     pair.dataset.selectedPair=j;
     pair.style.setProperty('--pair-a',dbColors[members[0]]);pair.style.setProperty('--pair-b',dbColors[members[1]]);
     node('div','late-selected-pair-title',pair,debuffName(8+j));
     const body=node('div','late-selected-pair-body',pair);
     for(const k of members){paired.add(k);effect(body,k).dataset.pairMember=k}
    }
    for(const j of active)if(!paired.has(j))effect(effects,j);
    const eligible=S.rewards(levels);
   rewards.hidden=!eligible.constants.length&&!eligible.combinations.length;
   if(eligible.constants.length){
    const region=node('section','late-draft-reward-region',rewards);group(region,'LATE_SINGLE_CONSTANTS');
    const grid=node('div','late-eligible-grid late-draft-reward-grid',region);
    for(const j of eligible.constants){const row=node('div','late-related-combo',grid);row.dataset.eligibleConstant=j;rewardCard(row,'CONST',j,{members:true});formulaClick(row,'VI','constant:'+j)}
   }
   if(eligible.combinations.length){
    const region=node('section','late-draft-reward-region',rewards);group(region,'LATE_COMBINATIONS');
    const grid=node('div','late-eligible-grid late-draft-reward-grid',region);
    for(const j of eligible.combinations){const row=node('div','late-related-combo',grid);row.dataset.eligibleCombo=j;rewardCard(row,'COMBO',j,{members:true});formulaClick(row,'VI','combo:'+j)}
   }
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));renderSummary()}
  function render(){slotNumber.textContent=S.used(levels)+' / '+S.slots;clear.disabled=S.used(levels)===0;controls.forEach(({dots,level,minus,plus},i)=>{level.textContent='Lv '+levels[i];dots.forEach((d,k)=>d.classList.toggle('filled',k<levels[i]));minus.disabled=!S.canAdjust(levels,i,-1);plus.disabled=!S.canAdjust(levels,i,1)});inspect(selected)}
  function commit(a){draft.update({levels:a})}
  for(let i=0;i<8;i++){const row=node('div','late-distortion',left);row.dataset.distortion=i;row.style.setProperty('--dist',dbColors[i]);const b=node('button','late-dist-button',row);b.type='button';distortionBadge(b,i);const dots=node('span','late-dist-dots',b),dotsList=[];for(let k=0;k<S.maxLevel;k++)dotsList.push(node('i','',dots));const level=node('span','late-dist-level',b);b.onclick=()=>{inspect(i);OGFormulaPrefab.selectCurrent('VI','distortion:'+i)};buttons.push(b);
   const minus=node('button','late-dist-adjust',row,'−'),plus=node('button','late-dist-adjust',row,'+');minus.type=plus.type='button';minus.dataset.delta='-1';plus.dataset.delta='1';for(const [button,delta] of [[minus,-1],[plus,1]]){button.setAttribute('aria-label',t('A11Y_DEBUFF_LEVEL',{NAME:debuffName(i)})+' '+button.textContent);button.onclick=()=>{if(S.canAdjust(levels,i,delta)){selected=i;commit(S.adjust(levels,i,delta));OGFormulaPrefab.selectCurrent('VI','distortion:'+i)}}}
   controls.push({dots:dotsList,level,minus,plus})
  }
  clear.onclick=()=>{commit(S.empty());OGFormulaPrefab.selectCurrent('VI','multiverse-mechanism')};render();for(const name of ['og:simulation-frame','og:view'])document.addEventListener(name,refreshPower);document.addEventListener('og:distortion-draft',()=>{({levels,power}=draft.snapshot());render()});document.addEventListener('og:language',()=>{buttons.forEach((b,i)=>{b.querySelector('.late-dist-badge').innerHTML=dbBadge(i);for(const el of [controls[i].minus,controls[i].plus])el.setAttribute('aria-label',t('A11Y_DEBUFF_LEVEL',{NAME:debuffName(i)})+' '+el.textContent)});render()});
 }],
 ['LATE_CURRENT_UNIVERSE',p=>{
  const g=node('div','late-inspect-layout late-current-layout',p),l=node('div','',g),r=node('div','',g),card=node('div','late-detail late-nature-feature',l);const grid=node('div','late-nature-grid',l);
  let selected=0;const buttons=[];
  const actual=label(l,'LATE_NATURE','p','late-note');
   const history=node('div','late-nature-history',l),detail=node('div','late-nature-history-detail',l);
   let historyOffset=0,historyData=[],historyKey='';
   const dots=Array.from({length:10},(_,i)=>{
    const b=node('button','late-nature-dot',history);b.type='button';
    b.onclick=()=>{historyOffset=9-i;paintHistoryDetail()};return b;
   });
   function paintHistoryDetail(){
    const entry=historyData[historyData.length-1-historyOffset];
    dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(9-i===historyOffset&&!!entry)));
    detail.replaceChildren();
    if(!entry){label(detail,'LATE_NATURE_UNAVAILABLE','p');return}
    const title=node('b','',detail);title.textContent=(historyOffset===0?t('LATE_NATURE_NOW'):String(historyOffset)+' '+t('LATE_NATURE_AGO'))+' · '+t(key('NATURE',entry.nature));
    label(detail,'LATE_E_NATURE_'+entry.nature,'p');
   }
   function paintHistory(v){
    const started=!!globalThis.OGSimulationSession?.state()?.started;
    const data=started&&v?.natureEnabled?v.natureHistory??[]:[];
    const signature=lang+':'+JSON.stringify(data);
    if(signature===historyKey)return;
    historyKey=signature;historyData=data;historyOffset=0;
    dots.forEach((b,i)=>{
     const entry=data[data.length-10+i];
     b.disabled=!entry;b.classList.toggle('is-normal',!!entry&&entry.nature<7);b.classList.toggle('is-gold',!!entry&&entry.nature>=7);
     const title=entry?t(key('NATURE',entry.nature)):t('LATE_NATURE_UNAVAILABLE');
     b.title=title;b.setAttribute('aria-label',title);
    });
    paintHistoryDetail();
   }

  function pick(i){selected=i;card.replaceChildren();if(i<0){metric(card,'LATE_NATURE');return}label(card,key('NATURE',i),'h3');label(card,'LATE_E_NATURE_'+i,'p');buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
  for(let i=0;i<10;i++){const b=label(grid,key('NATURE',i),'button','late-node'+(i>=7?' late-rare':'') );b.type='button';b.onclick=()=>{pick(i);globalThis.OGFormulaPrefab?.selectCurrent('VI','nature:'+i)};buttons.push(b)}

  group(r,'LATE_CURRENT_DIST');const current=node('div','late-current-effects',r);
   const remove=disabled(r,'LATE_REMOVE_CURRENT_DIST');remove.onclick=()=>globalThis.ogNovaControls?.branch({kind:'removeDistortion'});
   group(r,'LATE_REQUIREMENT');const calc=node('div','late-detail late-requirement-chain',r);const fields=['LATE_RUNG','LATE_BASE_REQUIREMENT','LATE_CONSTANT_FACTOR','LATE_DIST_FACTOR','LATE_FINAL_REQUIREMENT'].map(k=>blankLine(calc,k).querySelector('b'));
   const shards=blankLine(r,'LATE_SHARD_REWARD').querySelector('b');let previousKey='';
   function refreshCurrent(){
    const f=globalThis.OGSimulationSession?.frame(),v=f?.genesis,levels=v?.distortions??S_EMPTY(),currentKey=lang+':'+levels.join(',');
    const available=!!v?.natureEnabled&&!!globalThis.OGSimulationSession?.state()?.started;
    actual.textContent=available?t('LATE_NATURE')+': '+t(key('NATURE',v.nature)):t('LATE_NATURE_UNAVAILABLE');
    paintHistory(v);
    buttons.forEach((b,i)=>b.classList.toggle('is-current',available&&i===v?.nature));
    if(previousKey!==currentKey){previousKey=currentKey;current.replaceChildren();for(let i=0;i<8;i++)if(levels[i]){const row=node('section','late-dist-selected-effect',current);row.style.setProperty('--dist',dbColors[i]);currentDistortionEffect(row,i,levels[i])}if(!levels.some(Boolean))label(current,'LATE_DIST_NO_DISTORTION','p')}
    remove.disabled=!v||!levels.some(Boolean)||!globalThis.OGSimulationSession?.state()?.started;
    const G=OGGenesisBonuses,rung=v?.rung??0,config=v?.requirementConfig??(OGSimulationSettings.earlyUniverse()?{}:{...G.fullRequirement,relicLevel:Number(relicRange.value)});
    fields[0].textContent=String(rung);fields[1].textContent=G.formatRequirement(G.requirementLog(rung));
    fields[2].textContent='×'+G.requirementMultiplier({...config,distortionLevel:0}).toFixed(5);
    fields[3].textContent='×'+(1+.05*levels[7]).toFixed(2);fields[4].textContent=G.formatRequirement(v?.requirementLog??G.requirementLog(rung,config));
    shards.textContent='+'+OGWide.formatSimulationValue(f?.multiverse?.reward??0,lang);
   }
   function S_EMPTY(){return OGMultiverseSelection.empty()}
   for(const name of ['og:simulation-frame','og:language','og:view'])document.addEventListener(name,refreshCurrent);refreshCurrent();
  pick(0);document.addEventListener('og:language',()=>pick(selected))
 }],
 ['LATE_CONSTANTS',p=>{
  const g=node('div','late-constant-columns',p),l=node('div','late-constant-section',g),r=node('div','late-constant-section',g);group(l,'LATE_SINGLE_CONSTANTS');group(r,'LATE_COMBINATIONS');
  const buttons=[],selected=node('div','late-detail late-constant-detail',p);let current=null;
  const engrave=OGSourceEngraving,ed=engrave.data;
  function price(parent,amount,resource){const b=node('b','og-resource-value',parent,String(amount));b.dataset.resource=resource;return b}
  function pick(kind,i){current=[kind,i];selected.replaceChildren();rewardCard(selected,kind,i,{detail:true,members:true});if(kind==='CONST')note(selected,'LATE_CONST_RULE');
   const bought=node('div','late-rule-line',selected);label(bought,'LATE_USE_SHARDS');price(bought,engrave.engravingCost(kind),'shards');
   const free=node('div','late-rule-line',selected);label(free,'SOURCE_ENGRAVE_FREE');const ids=kind==='CONST'?[i]:ed.pairs[i];node('b','',free,ids.map(j=>debuffName(j)+' Lv'+(kind==='CONST'?ed.constLevel:ed.comboLevel)).join(' + '));
   note(selected,'SOURCE_ENGRAVE_DURATION');buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.item===kind+i)))}

  function drawButton(b,kind,i){b.replaceChildren();rewardCard(b,kind,i,{members:true})}
  for(const [kind,parent] of [['CONST',l],['COMBO',r]]){const list=node('div','late-constant-list',parent);for(let i=0;i<8;i++){const b=node('button','late-constant-row',list);b.type='button';b.dataset.item=kind+i;drawButton(b,kind,i);b.onclick=()=>{pick(kind,i);OGFormulaPrefab.selectCurrent('VI',(kind==='CONST'?'constant:':'combo:')+i)};buttons.push(b)}}
  const polish=node('details','late-detail late-polish-rules',p);p.insertBefore(polish,g);
  function paintPolish(){polish.replaceChildren();const summary=node('summary','late-polish-summary',polish);label(summary,'LATE_POLISH','strong');label(summary,'SOURCE_POLISH_UNLOCK','span');const content=node('div','late-polish-content',polish),table=node('table','late-history-table',content),head=node('tr','',node('thead','',table));
   for(const k of ['LATE_POLISH','SN_ELEMENT_UNLOCK_CONDITION','MAIN_SHARDS','LATE_HEAT'])label(head,k,'th');
   const body=node('tbody','',table);for(let i=0;i<ed.polish.costs.length;i++){const tr=node('tr','',body);node('td','',tr,'★'+(i+1));const rule=node('td','',tr);
    if(i===0)label(rule,'SOURCE_POLISH_FREE_STEPS');else {label(rule,'SOURCE_POLISH_TREE');node('span','',rule,' · '+t('SOURCE_POLISH_COUNTED_FREEZE')+' ≥ '+ed.polish.heat[i]);}
    const shard=node('td','',tr);price(shard,engrave.polishShardCost(i),'shards');
    if(i===0){node('span','',shard,' / ');price(shard,engrave.polishShardCost(i,1),'shards');node('span','',shard,' / ');price(shard,engrave.polishShardCost(i,2),'shards')}
    const heat=node('td','',tr);const v=engrave.polishLatentCost(i,{mainLaws:12});if(v==null)node('span','',heat,'—');else price(heat,v,'heat');
   }note(content,'SOURCE_POLISH_LATENT');note(content,'MAIN_POLISH_STAR1_NOTE');
  }paintPolish();
  pick('CONST',0);document.addEventListener('og:language',()=>{for(const b of buttons){const kind=b.dataset.item.slice(0,-1),i=Number(b.dataset.item.slice(-1));drawButton(b,kind,i)}pick(...current);paintPolish()});
 }],
 ['LATE_MULTI_TREE',p=>{list(p,rows('MULTI',7),{onSelect:i=>OGFormulaPrefab.selectCurrent('VI','tree:'+i)});}],
 ['LATE_PRIMORDIAL',p=>{group(p,'LATE_PRIMORDIAL_CHALLENGES');const challenge=node('div','late-primordial-achievements',p);for(const k of ['LATE_LIGHTSPEED','LATE_UNMOVED','LATE_PRIMORDIAL_TRIALS','LATE_PRIMORDIAL_GENESIS','LATE_PRIMORDIAL_TRIPLE_CROWN'])label(challenge,k,'div','late-detail');
 const card=node('div','late-detail late-veteran',p);group(card,'LATE_VETERAN');const field=node('label','late-veteran-field',card);label(field,'LATE_VETERAN_INPUT');const input=node('input','',field);input.id='primordialVeteran';input.type='number';input.min='1';input.max='3';input.step='.01';input.value=safeStorage.getItem('og-veteran-display')??'2.53';const result=node('div','late-veteran-result',card);result.id='primordialVeteranResult';
 function render(){const v=OGPrimordialVeteran.infer(input.value);result.replaceChildren();result.classList.toggle('invalid',!v.valid);input.setAttribute('aria-invalid',String(!v.valid));if(v.valid){status(result,'LATE_VETERAN_COUNT',String(v.count));status(result,'LATE_VETERAN_ACTUAL','×'+Number(v.flow.toPrecision(12)))}else note(result,'LATE_VETERAN_INVALID')}
 input.addEventListener('focus',()=>OGFormulaPrefab.selectCurrent('VI','primordial:veteran'));input.addEventListener('input',render);input.addEventListener('change',()=>{safeStorage.setItem('og-veteran-display',input.value);render();document.dispatchEvent(new CustomEvent('og:veteran-change'))});document.addEventListener('og:language',render);render();} ]
]);
// Observatory is a separate game panel, with a shared left sidebar and two right-hand tabs.
const obs=titleless(VI,'LATE_OBSERVATORY','late-observatory-panel');header(obs,'02 / VI','LATE_OBSERVATORY');
const obsGrid=node('div','late-observatory-layout',obs),side=node('aside','late-observatory-side',obsGrid),main=node('div','late-observatory-main',obsGrid);main.id='late-observatory';

const volumes=node('div','late-volume-tabs',side),volButtons=[];let volume=0,picked=null,pickedCategory=null;
for(let i=0;i<5;i++){const b=node('button','late-volume',volumes);b.type='button';node('strong','',b,String(i+1));label(b,'LATE_CATALOG_BOOK');b.onclick=()=>{volume=i;picked=null;pickedCategory=null;drawCatalog();showObject(null);OGFormulaPrefab.selectCurrent('VI','catalog:VI:catalog')};volButtons.push(b)}
const objectDetail=node('div','late-detail late-object-detail',side),catalog=node('div','late-catalog-content'),route=node('div','late-route-content');
const transientPanel=node('div','late-detail late-transient-schedule',side);group(transientPanel,'LATE_TRANSIENT');
const transientName=status(transientPanel,'LATE_TRANSIENT'),transientState=status(transientPanel,'LATE_NEXT_TRANSIENT'),transientStart=status(transientPanel,'SOURCE_TRANSIENT_START'),transientDuration=status(transientPanel,'SOURCE_TRANSIENT_DURATION'),transientBoost=status(transientPanel,'SOURCE_TRANSIENT_BOOST'),transientBoostDuration=status(transientPanel,'SOURCE_TRANSIENT_BOOST_DURATION');
const setTransient=(row,value)=>{row.querySelector('strong').textContent=value};
const forecast=node('details','late-transient-forecast',transientPanel);label(forecast,'SOURCE_TRANSIENT_FORECAST','summary');
const forecastList=node('div','late-transient-list',forecast);let forecastKey='';
function refreshTransients(){
 if(document.hidden||$('view-multiverse')?.hidden)return;
 const now=Date.now(),{active,upcoming}=OGSourceObservation.transientSchedule(now,1),event=active??upcoming[0],deadline=active?.end??event?.start,seconds=Math.max(0,Math.ceil(((deadline??now)-now)/1000));
 const state=transientState.firstElementChild;state.dataset.i=active?'SOURCE_TRANSIENT_REMAINING':'LATE_NEXT_TRANSIENT';state.textContent=t(state.dataset.i);
 const fmt=new Intl.DateTimeFormat({zh:'zh-CN',en:'en-GB',ja:'ja-JP',ko:'ko-KR'}[lang]??'en-GB',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
 const dur=v=>[Math.floor(v/3600)+t('SOURCE_TRANSIENT_HOUR'),Math.floor(v%3600/60)+t('SOURCE_TRANSIENT_MINUTE'),v%60+t('SOURCE_TRANSIENT_SECOND')].join(lang==='en'?' ':'');
 setTransient(transientName,event?t(event.nameKey):'—');setTransient(transientState,event?dur(seconds):'—');setTransient(transientStart,event?fmt.format(event.start):'—');setTransient(transientDuration,event?dur((event.end-event.start)/1000):'—');setTransient(transientBoost,event?'×'+event.boost.toFixed(1):'—');setTransient(transientBoostDuration,dur(OGSourceObservation.data.transients.boostSec));
 if(forecast.open){const next=OGSourceObservation.transientSchedule(now,49).upcoming.filter(x=>x.start<now+86400000),key=lang+'|'+fmt.resolvedOptions().timeZone+'|'+next.map(x=>x.slot).join(',');
  if(key!==forecastKey){forecastKey=key;forecastList.replaceChildren();
   for(const e of next){const item=node('div','late-transient-entry',forecastList);node('strong','',item,t(e.nameKey)+' ×'+e.boost.toFixed(1));const time=node('small','',item,fmt.format(e.start)+' – '+fmt.format(e.end));time.title=fmt.resolvedOptions().timeZone;}
   if(!next.length)node('small','late-note',forecastList,t('SOURCE_TRANSIENT_NO_EVENTS'));
  }
 }
}
forecast.addEventListener('toggle',refreshTransients);for(const event of ['og:view','og:language'])document.addEventListener(event,refreshTransients);setInterval(refreshTransients,1000);refreshTransients();
let probePick=null,probeSelected=0;

const objectKey=(c,i)=>'LATE_OBJECT_'+(volume?volume+'_':'')+c+'_'+i;
 const objectEffectKey=(c,i)=>'LATE_E_OBJECT_'+c+'_'+i;
const categoryKey=c=>'LATE_CAT_'+(volume?volume+'_':'')+c;
const volumeRarity=()=>D.catalogVolumesRarity[volume];
function showObject(pair){picked=pair;pickedCategory=null;objectDetail.replaceChildren();if(!pair){label(objectDetail,'LATE_DETAIL','h3');if(!volumeRarity())note(objectDetail,'MAIN_CATALOG_VOLUME_UNVERIFIED');return}const [c,i]=pair,r=volumeRarity()[c][i];const title=node('h3','late-object-title',objectDetail);node('i','late-rarity rarity-'+r,title);label(title,objectKey(c,i));const meta=node('div','late-object-meta',objectDetail);label(meta,categoryKey(c));node('span','',meta,' · ');label(meta,'LATE_RARITY_'+r);if(volume){label(objectDetail,'LATE_CATALOG_NO_EFFECT','p','late-object-description');return}const effect=objectEffectKey(c,i),desc='LATE_D_OBJECT_'+c+'_'+i;if(hasTranslation(effect))label(objectDetail,effect,'span','late-object-effect');else node('p','late-note',objectDetail,'—');if(hasTranslation(desc))label(objectDetail,desc,'p','late-object-description')}
function drawCatalog(){catalog.replaceChildren();volButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===volume)));const rarity=volumeRarity();if(!rarity)note(catalog,'MAIN_CATALOG_VOLUME_UNVERIFIED');const legend=node('div','late-rarity-legend',catalog);for(let i=0;i<4;i++){const item=node('span','',legend);node('i','late-rarity rarity-'+i,item);label(item,'LATE_RARITY_'+i)}const grid=node('div','late-catalog-matrix',catalog);grid.classList.toggle('late-catalog-with-effects',volume===0);
 for(let c=0;c<5;c++){const col=node('div','late-catalog-column',grid),h=node('div','late-catalog-category',col);if(rarity)label(h,categoryKey(c),'strong');else node('strong','',h,'—');if(volume===0){label(h,'LATE_CAT_EFFECT_'+c,'small','late-category-effect');h.dataset.catalogCategory=c;h.setAttribute('aria-pressed',String(pickedCategory===c));formulaClick(h,'VI','catalog:'+c);const selectCategory=()=>{picked=null;pickedCategory=c;catalog.querySelectorAll('.late-object,[data-catalog-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===h)));objectDetail.replaceChildren();label(objectDetail,categoryKey(c),'h3');label(objectDetail,'LATE_CAT_EFFECT_'+c,'strong','late-object-effect')};h.addEventListener('click',selectCategory);h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')selectCategory()})}for(let i=0;i<8;i++){const b=node('button','late-object',col);b.type='button';b.dataset.objectIndex=c+':'+i;if(rarity){const name=node('span','late-object-name',b);node('i','late-rarity rarity-'+rarity[c][i],name);label(name,objectKey(c,i),'span');if(volume===0&&hasTranslation(objectEffectKey(c,i)))label(b,objectEffectKey(c,i),'small','late-object-inline-effect');b.onclick=()=>{catalog.querySelectorAll('.late-object,[data-catalog-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));showObject([c,i]);if(volume===0&&hasTranslation(objectEffectKey(c,i)))OGFormulaPrefab.selectCurrent('VI','object:'+c+':'+i);else OGFormulaPrefab.selectCurrent('VI','catalog:VI:catalog')}}else{node('span','late-object-unknown',b,String(c*8+i+1).padStart(2,'0'));label(b,'LATE_UNKNOWN_OBJECT','small');b.disabled=true}}}
}
function probePanel(p){group(p,'LATE_PROBE_RANKS');const ranks=node('div','late-probe-ranks',p);for(let i=0;i<4;i++){const card=node('div','late-detail',ranks);node('strong','',card,String((i+1)*5));label(card,'LATE_PROBE_RANK_'+i,'small');formulaClick(card,'VI','probe:rank:'+i)}group(p,'LATE_PROBE_ROUTE');const grid=node('div','late-probe-route',p),detail=objectDetail;const buttons=[];function pick(i){probeSelected=i;detail.replaceChildren();node('span','late-kicker',detail,String(i+1).padStart(2,'0')+' / 20');label(detail,'LATE_PROBE_'+i,'h3');label(detail,'LATE_PROBE_E_'+D.probeEffects[i],'p');buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}for(let i=0;i<20;i++){const b=node('button','late-route-node',grid);b.type='button';b.dataset.probeIndex=String(i);node('span','late-route-num',b,String(i+1));label(b,'LATE_PROBE_'+i,'strong');label(b,'LATE_PROBE_E_'+D.probeEffects[i],'small');b.onclick=()=>{pick(i);OGFormulaPrefab.selectCurrent('VI','probe:destination:'+i)};buttons.push(b)}probePick=pick;document.addEventListener('og:language',()=>{if(!route.closest('.late-tab-pane')?.hidden)pick(probeSelected)})}
tabs(main,[['LATE_CATALOG',p=>p.append(catalog)],['LATE_PROBE',p=>{p.append(route);probePanel(route)}]]);
const [catalogTab,probeTab]=main.querySelectorAll(':scope > .late-tabs button');
function restoreCatalog(){volumes.hidden=false;const prev=picked,cat=pickedCategory;if(cat!==null&&volume===0){catalog.querySelector('[data-catalog-category="'+cat+'"]')?.click();return}showObject(prev);if(prev)catalog.querySelector('[data-object-index="'+prev.join(':')+'"]')?.setAttribute('aria-pressed','true')}
catalogTab.addEventListener('click',restoreCatalog);probeTab.addEventListener('click',()=>{volumes.hidden=true;probePick?.(probeSelected)});
drawCatalog();showObject([0,0]);catalog.querySelector('.late-object')?.setAttribute('aria-pressed','true');document.addEventListener('og:language',()=>{drawCatalog();if(!catalog.closest('.late-tab-pane')?.hidden)restoreCatalog()});
function lawGrid(p){
 note(p,'SOURCE_LAW_PURCHASE_RULE');
 const grid=node('div','late-law-grid',p),detail=node('div','late-detail late-law-detail',p),items=rows('LAW',12),buttons=[];let selected=0;
 function pick(i){selected=i;detail.replaceChildren();label(detail,items[i][0],'h3');if(items[i][1])label(detail,items[i][1],'p');else node('p','late-note',detail,'—');sourceCost(detail,items[i][0]);buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
 for(let row=0;row<2;row++){const line=node('div','late-law-row',grid);node('span','late-law-axis',line,row?'B':'A');for(let i=row*6;i<row*6+6;i++){const b=node('button','late-node',line);b.type='button';b.dataset.lawIndex=i;label(b,items[i][0],'strong');b.onclick=()=>{pick(i);OGFormulaPrefab.selectCurrent('VII','law:'+i)};buttons.push(b)}}
 pick(0);document.addEventListener('og:language',()=>pick(selected))
}
const VII=shell('lateVII');let freezeFields=null,freezeHistoryFields=null,freezeHistoryKey='';
// Same outside-the-card era headings as Orbital / Star Map.
function eraHeading(parent,era,key,id){
 const h=node('div','view-heading og-star-heading late-mechanism-heading',parent);h.id=id;h.dataset.lateEra=era;
 node('span','view-index',h,era+' / ORBITAL GENESIS');label(h,key,'h2');return h;
}
const freeze=titleless(VII,'LATE_FREEZE','late-freeze-panel');
header(freeze,'01','LATE_HEAT_ALTAR');
tabs(freeze,[
 ['LATE_FREEZE',p=>{
 const grid=node('div','late-two late-freeze-main',p),a=node('div','late-detail late-heat-reward',grid),b=node('div','late-detail late-freeze-status',grid);
 const heatNumber=node('strong','late-heat-number',a,'+0');label(a,'LATE_HEAT','h3');const heatStats=strip(a,[['LATE_RUNG','0'],['LATE_REQUIRED_RUNG','55'],['LATE_HEAT_PER_RUNG','—']]);note(a,'LATE_FREEZE_RULE');const freezeReset=prestige(a,'LATE_FREEZE','heat'),freezeAction=freezeReset.button;freezeAction.onclick=e=>{e.stopPropagation();globalThis.ogNovaControls?.branch({kind:'freeze'})};
 const stageRows=[];for(const k of ['LATE_FREEZE_NOT_YET','LATE_FREEZE_WAIT','LATE_FREEZE_READY']){const r=node('div','late-freeze-stage',b);node('i','',r);label(r,k);stageRows.push(r)}
 const statusText=node('p','late-freeze-status-text',b),hourlyText=node('p','late-freeze-hourly-text',b);
  const resetRung=blankLine(b,'LATE_RUNG'),baseRequirement=blankLine(b,'LATE_BASE_REQUIREMENT'),constantFactor=blankLine(b,'LATE_CONSTANT_FACTOR'),distFactor=blankLine(b,'LATE_DIST_FACTOR'),requirement=blankLine(b,'LATE_FINAL_REQUIREMENT');
  requirement.classList.add('late-freeze-requirement');
  freezeFields={action:freezeAction,reward:freezeReset.reward,heatNumber,stageRows,statusText,hourlyText,stats:heatStats.querySelectorAll('strong'),requirement:requirement.querySelector('b'),baseRequirement:baseRequirement.querySelector('b'),constantFactor:constantFactor.querySelector('b'),distFactor:distFactor.querySelector('b'),resetRung:resetRung.querySelector('b')};a.tabIndex=0;a.setAttribute('role','button');const choose=()=>{OGGenesisFormulas.setFreeze();OGFormulaPrefab.selectCurrent('VII','freeze:mechanics')};a.onclick=choose;a.onkeydown=e=>{if(e.target===a&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose()}};
 }],
 ['LATE_LAWS',p=>{lawGrid(p);}],
 ['LATE_HISTORY',p=>{
  const stats=strip(p,[['LATE_FREEZE_COUNT','0'],['LATE_DEEPEST','0'],['LATE_FASTEST','0'],['LATE_LARGEST_REWARD','0'],['LATE_TOTAL_HEAT','0']]);
  const wrap=node('div','late-history-scroll',p),table=node('table','late-history-table',wrap),thead=node('thead','',table),tr=node('tr','',thead);
  node('th','',tr,'#');for(const k of ['LATE_RUNG','LATE_HEAT','LATE_CYCLE_TIME','LATE_HOURLY','LATE_SIM_RECORDED_AT'])label(tr,k,'th');
  const body=node('tbody','',table);freezeHistoryFields={stats:stats.querySelectorAll('strong'),body};
 }],

]);
const heavyHeading=eraHeading(VII,'VIII','CF_SUPERHEAVY_CRAFT','heavyElementSection');
OGPageRoute.section('freeze','superheavy-elements',()=>heavyHeading);
const eternity=titleless(VII,'LATE_ETERNITY','late-eternity-panel');eternity.dataset.lateEra='VIII';
const heavySymbols=Object.keys(D.heavyDepths);
note(eternity,'LATE_SUPERHEAVY_DESC');
const heavyGrid=node('div','late-superheavy-grid',eternity);
for(const [i,symbol] of heavySymbols.entries()){
 const card=node('button','late-detail late-superheavy-card',heavyGrid);card.type='button';card.dataset.superheavy=symbol;
 node('small','late-kicker',card,String(113+i));node('strong','late-element-symbol',card,symbol);
 label(card,'ELEMENT_'+symbol.toUpperCase()+'_NAME','h3');
 const condition=node('div','late-superheavy-condition',card);label(condition,'LATE_REQUIRED_RUNG');const value=node('strong','',condition);
 const refresh=()=>{value.textContent=t('MAIN_FREEZE_REQUIRED')+' + '+D.heavyDepths[symbol];condition.title=i>0?t('SN_ELEMENT_UNLOCK_CONDITION')+': '+heavySymbols[i-1]:t('LATE_SUPERHEAVY_DESC')};refresh();document.addEventListener('og:language',refresh);
 label(card,'LATE_ELEMENT_'+symbol,'p');
 card.onclick=()=>{globalThis.OGFormulaPrefab?.selectCurrent('VIII','heavy:'+symbol)};
}
const crownHeading=eraHeading(VII,'IX','LATE_CROWN_STAR','crownStarSection');
OGPageRoute.section('freeze','crown-star',()=>crownHeading);
const rebirth=titleless(VII,'LATE_REBIRTH','late-rebirth-panel');rebirth.dataset.lateEra='IX';
const CROWN=OGSourceCrown.data,crown=node('div','late-crown-stages',rebirth);
const crownDuration=seconds=>{const s=Math.round(seconds);return [Math.floor(s/3600)+t('SOURCE_TRANSIENT_HOUR'),Math.floor(s%3600/60)+t('SOURCE_TRANSIENT_MINUTE'),s%60+t('SOURCE_TRANSIENT_SECOND')].join(lang==='en'?' ':'')};
for(let i=0;i<3;i++){
 const step=node('button','late-detail late-crown-stage',crown);step.type='button';step.dataset.crownStage=String(i+1);
 node('span','late-crown-stage-index',step,String(i+1).padStart(2,'0'));
 const heading=label(step,'LATE_CROWN_STAR','h3');delete heading.dataset.i;heading.textContent=t('LATE_CROWN_STAR')+['①','②','③'][i];
 if(i<2)label(step,'LATE_E_REBIRTH_'+i,'strong','late-crown-reward');
 label(step,'LATE_REBIRTH_'+i,'span');sourceCost(step,'LATE_REBIRTH_'+i,{requirementKey:'SOURCE_CROWN_LAW_REQUIREMENT'});
 const mass=CROWN.stars[i];
 const readout=node('div','late-crown-readout',step);const line=key=>{const row=node('div','late-rule-line',readout);label(row,key);return node('b','',row)};const initial=line('SOURCE_CROWN_SEED_MASS'),goal=line('SOURCE_CROWN_TARGET'),limit=line('SOURCE_CROWN_IGNITION_TIME'),natural=line('SOURCE_CROWN_NATURAL_TIME');
 const refreshTime=()=>{heading.textContent=t('LATE_CROWN_STAR')+['①','②','③'][i];initial.textContent=mass.m0+' '+t('SOURCE_CROWN_SOLAR_MASS');goal.textContent=mass.m1+' '+t('SOURCE_CROWN_SOLAR_MASS');limit.textContent=crownDuration(OGSourceCrown.ignitionSeconds({mass:mass.m0,target:mass.m1}));natural.textContent=crownDuration(OGSourceCrown.ignitionSeconds({mass:mass.m0,target:mass.m1,feed:false}));};refreshTime();document.addEventListener('og:language',refreshTime);

 step.onclick=()=>globalThis.OGFormulaPrefab?.selectCurrent('IX',i<2?'crown:reward:'+i:'crown:stage:2');
}

note(rebirth,'SOURCE_CROWN_ETA_NOTE');
const jet=titleless(rebirth,'SOURCE_CROWN_JET','late-detail');jet.dataset.crownJet='';
label(jet,'SOURCE_CROWN_JET','h3');
const jetStats=node('div','late-inline-stats',jet);
status(jetStats,'SOURCE_CROWN_JET_INTERVAL',String(CROWN.jetSlotS/60)+' '+t('minutes'));
status(jetStats,'SOURCE_CROWN_JET_WINDOW',String(CROWN.jetDurS/60)+' '+t('minutes'));
status(jetStats,'SOURCE_CROWN_JET_MANUAL',String(CROWN.jetBonus*100)+'%');
status(jetStats,'SOURCE_CROWN_JET_AUTO',String(CROWN.jetAuto*100)+'%');

label(jet,'SOURCE_CROWN_JET_SUMMARY','p','late-note');
const jetUpgrades=node('div','late-two',jet);
for(const [kind,title,desc] of [['disk','SOURCE_CROWN_GAS_CLOUD','SOURCE_CROWN_GAS_DESC'],['way','SOURCE_CROWN_JET_CHANNEL','SOURCE_CROWN_CHANNEL_DESC']]){
 const card=node('div','late-detail',jetUpgrades);card.dataset.crownWork=kind;label(card,title,'h3');
 const line=key=>{const row=node('div','late-rule-line',card);label(row,key);return node('b','',row)};
 const per=line('SOURCE_CROWN_PER_EXPANSION');per.textContent=kind==='disk'?'×'+CROWN.works.disk.mul:'+'+CROWN.works.way.add*100+'%';
 const picker=node('div','crown-level-picker',card),left=node('div','crown-level-select',picker),right=node('div','crown-level-result',picker);
 label(left,'SOURCE_CROWN_VIEW_LEVEL');const select=node('select','',left);select.setAttribute('aria-label',t(title));CROWN.works[kind].price.forEach((_,i)=>{const o=node('option','',select,'Lv '+(i+1));o.value=String(i+1)});
 const result=(key,resource)=>{const line=node('div','late-rule-line',right);label(line,key);const value=node('b','',line);if(resource){value.classList.add('og-resource-value');value.dataset.resource=resource}return value};
 const amount=result('SOURCE_CROWN_EXPAND_COST','heat'),effect=result('SOURCE_CROWN_LEVEL_EFFECT'),condition=result('SOURCE_CROWN_UNLOCK');
 function refreshWork(){const x=OGSourceCrown.workLevel(kind,Number(select.value)),star=['①','②','③'][x.star-1];select.setAttribute('aria-label',t(title));amount.textContent=x.cost.toLocaleString('en-US');effect.textContent=kind==='disk'?'×'+Number(OGSourceCrown.growthMultiplier(x.level).toFixed(3)):Number((OGSourceCrown.jetFraction(true,x.level)*100).toFixed(2))+'%';condition.textContent=x.mass>0?t('SOURCE_CROWN_UNLOCK_MASS',{STAR:star,MASS:Number(x.mass.toPrecision(5))}):t('SOURCE_CROWN_UNLOCK_STAR',{STAR:star})}
 select.onchange=refreshWork;document.addEventListener('og:language',refreshWork);refreshWork();
}
document.addEventListener('og:language',()=>{jetStats.children[0].querySelector('strong').textContent=String(CROWN.jetSlotS/60)+' '+t('minutes');jetStats.children[1].querySelector('strong').textContent=String(CROWN.jetDurS/60)+' '+t('minutes')});

// Independent mathematical optimum; does not change the live game-like automation.
const {title:optimalTitle}=OGReferencePanel.analysisHeading(VII,'LATE_FREEZE_OPTIMAL');optimalTitle.id='freezeOptimalTitle';
const optimal=titleless(VII,'LATE_FREEZE_OPTIMAL','late-optimal-freeze');optimal.setAttribute('aria-labelledby',optimalTitle.id);
const sharedInputs=node('div','fields',optimal);
let optPane,highPane;
const optTabs=tabs(optimal,[['LATE_FREEZE_TAB_OPTIMAL',pane=>{optPane=pane}],['LATE_FREEZE_TAB_HIGH',pane=>{highPane=pane}]]);
note(optPane,'LATE_FREEZE_OPTIMAL_NOTE');
function optField(id,k,value,min,max,step,parent=sharedInputs){
 const field=node('div','field',parent),lab=label(field,k,'label');lab.htmlFor=id;
 const input=node('input','',field);input.id=id;input.type='number';input.min=min;input.max=max;input.step=step;input.value=value;return input
}
function savedTarget(id,min,max,fallback){
 const storageKey='og-'+id;
 let saved=null;try{saved=localStorage.getItem(storageKey)}catch{}
 const value=Number(saved),valid=n=>Number.isInteger(n)&&n>=min&&n<=max;
 const input=optField(id,'LATE_FREEZE_OPTIMAL_MAX',saved!==null&&valid(value)?value:fallback,min,max,1);
 input.addEventListener('input',()=>{const n=Number(input.value);if(valid(n))try{localStorage.setItem(storageKey,String(n))}catch{}});
 return input;
}
const optMax=savedTarget('freezeOptimalMax',55,100,70);
const highMax=savedTarget('highRungTarget',1,1000,100);
highMax.parentElement.hidden=true;
const optPower=optField('freezeOptimalPower','BH_F_POWER',OGDistortionDraft.snapshot().power,OGDistortionDraft.minPower,1000000,'any',sharedInputs);
optimal.insertBefore(sharedInputs,optimal.querySelector('.late-tabs'));
// One physical toolbar, dispatching to the selected independent calculator.
const calcActions=node('div','freeze-calc-actions',optimal);
optimal.insertBefore(calcActions,optimal.querySelector('.late-tab-content'));
const calcPrimary=node('button','late-action freeze-calc-primary',calcActions),calcReset=node('button','late-action freeze-calc-reset',calcActions);
calcPrimary.id='freezeCalcPrimary';calcReset.id='freezeCalcReset';calcPrimary.type=calcReset.type='button';
label(calcPrimary,'HIGH_RUNG_START');label(calcReset,'HIGH_RUNG_RESET');
const optStatus=node('p','late-note',optPane),optResult=node('div','late-optimal-result',optPane);
let activeCalc=0,highController=null;
function activeController(){return activeCalc===0?optController:highController}
function renderControls(){
 const c=activeController();if(!c)return;
 const v=c.state(),key=v.running?'HIGH_RUNG_PAUSE':v.resumable?'HIGH_RUNG_RESUME':'HIGH_RUNG_START';
 const caption=calcPrimary.firstElementChild,txt=t(key);
 if(caption.dataset.i!==key)caption.dataset.i=key;
 if(caption.textContent!==txt)caption.textContent=txt;
 const disabled=!v.running&&!v.valid,running=String(v.running),resetDisabled=!v.hasResult&&!v.running;
 if(calcPrimary.disabled!==disabled)calcPrimary.disabled=disabled;
 if(calcPrimary.dataset.running!==running)calcPrimary.dataset.running=running;
 if(calcReset.disabled!==resetDisabled)calcReset.disabled=resetDisabled;
}
const optWorker=OGForecastRunner('freeze-optimal-slice');let optValue=null,optStatusKey='LATE_FREEZE_OPTIMAL_IDLE',optRunState=null,optGeneration=0,optRunning=false;
const optFmt=n=>OGWide.formatSimulationValue(n,lang);
const optInt=n=>Math.floor(n).toLocaleString(lang,{maximumFractionDigits:0});
// Responsive SVG: no simulation timeline or canvas redraw loop required.
function drawOptimalChart(parent,rows,best){
 const chart=node('div','late-optimal-chart',parent);
 label(chart,'LATE_HOURLY','h3');
 const ns='http://www.w3.org/2000/svg',W=720,H=276,l=70,r=22,top=22,bottom=45;
 const make=(tag,attrs={},txt=null,host=null)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==null)el.textContent=txt;if(host)host.append(el);return el};
 const svg=make('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':t('LATE_HOURLY')+' / '+t('LATE_RUNG')},null,chart);
 const max= Math.max(1,...rows.map(v=>v.hourly)),unit=10**Math.floor(Math.log10(max/4)),step=[1,2,2.5,5,10].map(v=>v*unit).find(v=>v>=max/4)||unit*10,upper=step*4;
 const lo=rows[0].rung,hi=rows.at(-1).rung,xx=n=>lo===hi?(l+W-r)/2:l+(n-lo)/(hi-lo)*(W-l-r),yy=n=>H-bottom-n/upper*(H-bottom-top);
 for(let j=0;j<=4;j++){
  const v=j*step,y=yy(v);
  make('line',{x1:l,x2:W-r,y1:y,y2:y,class:'late-opt-chart-grid'},null,svg);
  make('text',{x:l-10,y:y+4,'text-anchor':'end',class:'late-opt-chart-label'},optFmt(v),svg);
 }
 const stride=Math.max(1,Math.ceil((hi-lo)/8)),ticks=[...new Set([...rows.filter(v=>(v.rung-lo)%stride===0).map(v=>v.rung),hi])];
 for(const n of ticks)make('text',{x:xx(n),y:H-bottom+19,'text-anchor':'middle',class:'late-opt-chart-label'},n,svg);
 make('text',{x:(l+W-r)/2,y:H-6,'text-anchor':'middle',class:'late-opt-chart-label'},t('LATE_RUNG'),svg);
 make('path',{d:rows.map((v,i)=>(i?'L':'M')+xx(v.rung)+','+yy(v.hourly)).join(' '),class:'late-opt-chart-line'},null,svg);
 make('line',{x1:xx(best.rung),x2:xx(best.rung),y1:yy(best.hourly),y2:H-bottom,class:'late-opt-chart-best-guide'},null,svg);
 for(const v of rows){
  const selected=v.rung===best.rung,g=make('g',{'data-rung':v.rung},null,svg);
  make('circle',{cx:xx(v.rung),cy:yy(v.hourly),r:selected?5:3,class:selected?'late-opt-chart-best-point':'late-opt-chart-point'},null,g);
  make('title',{},t('LATE_RUNG')+' '+v.rung+' · '+optFmt(v.time)+' s · '+t('LATE_HEAT')+' '+v.heat+' · '+t('LATE_HOURLY')+' '+optInt(v.hourly),g);
 }
 const bx=xx(best.rung),by=yy(best.hourly);
 make('text',{x:bx,y:Math.max(12,by-11),'text-anchor':bx>W-100?'end':bx<100?'start':'middle',class:'late-opt-chart-best-label'},String(best.rung)+' · '+optInt(best.hourly),svg);
}
let optPaintTimer=null,optPaintAt=-Infinity,optPainted=null,optPaintedRows=0,optPaintedLang=null,optDom=null;
function renderOptimal(){
 if(optPaintTimer!==null){clearTimeout(optPaintTimer);optPaintTimer=null}
 optPaintAt=performance.now();
 const text=t(optStatusKey)+(optRunState?' · '+t(optRunState.phase==='warmup'?'FREEZE_OPT_WARMUP':'HIGH_RUNG_PROGRESS')+' '+optRunState.rung+' / '+(optRunState.phase==='warmup'?optRunState.minimum:optRunState.options.maxRung):'');
 if(optStatus.textContent!==text)optStatus.textContent=text;
 renderControls();
 const count=optValue?.rows.length??0,changed=optPainted!==optValue||optPaintedLang!==lang;
 if(!changed&&optPaintedRows===count)return;
 const scrollTop=optDom?.wrap.scrollTop??0;
 if(changed){optResult.replaceChildren();optDom=null;optPaintedRows=0}
 optPainted=optValue;optPaintedLang=lang;
 if(!optValue?.best)return;
 const v=optValue,b=v.best,fields=[['LATE_FREEZE_OPTIMAL_BEST',String(b.rung)],['LATE_CYCLE_TIME',optFmt(b.time)+' s'],['LATE_HEAT',optFmt(b.heat)],['LATE_HOURLY',optInt(b.hourly)]];
 if(!optDom){
  const values=[...strip(optResult,fields).querySelectorAll('strong')];
  const wrap=node('div','late-history-scroll',optResult),table=node('table','late-history-table',wrap),head=node('tr','',node('thead','',table));
  for(const k of ['LATE_RUNG','LATE_CYCLE_TIME','LATE_HEAT','LATE_HOURLY'])label(head,k,'th');
  optDom={values,wrap,body:node('tbody','',table),chart:null,bestRow:null};
 }else fields.forEach(([,value],i)=>{if(optDom.values[i].textContent!==value)optDom.values[i].textContent=value});
 for(;optPaintedRows<count;optPaintedRows++){
  const r=v.rows[optPaintedRows],tr=node('tr','',optDom.body);
  tr.dataset.rung=r.rung;
  for(const value of [r.rung,optFmt(r.time)+' s',r.heat,optInt(r.hourly)])node('td','',tr,String(value));
 }
 if(optDom.bestRow?.dataset.rung!==String(b.rung)){
  optDom.bestRow?.classList.remove('late-optimal-best');
  optDom.bestRow=optDom.body.querySelector('[data-rung="'+b.rung+'"]');
  optDom.bestRow?.classList.add('late-optimal-best');
 }
 optDom.chart?.remove();
 drawOptimalChart(optResult,v.rows,b);
 optDom.chart=optResult.lastElementChild;optResult.insertBefore(optDom.chart,optDom.wrap);
 if(changed)optDom.wrap.scrollTop=scrollTop;
}
function queueOptimalRender(){
 if(optPaintTimer!==null)return;
 optPaintTimer=setTimeout(()=>{optPaintTimer=null;renderOptimal()},Math.max(0,250-(performance.now()-optPaintAt)));
}
function stopOptimal(key){optGeneration++;optWorker.cancel();optRunning=false;optStatusKey=key;renderOptimal()}
function clearOptimal(){optRunState=null;optValue=null;stopOptimal('LATE_FREEZE_OPTIMAL_IDLE')}
optMax.addEventListener('input',clearOptimal);
 $('simStartPreset')?.addEventListener('change',clearOptimal);
relicRange.addEventListener('input',clearOptimal);
optPower.addEventListener('input',()=>{const power=Number(optPower.value);if(optPower.value.trim()&&Number.isFinite(power)&&power>=OGDistortionDraft.minPower)OGDistortionDraft.update({power})});
optPower.addEventListener('change',()=>{const v=Number(optPower.value);if(optPower.value.trim()&&Number.isFinite(v))OGDistortionDraft.update({power:v});optPower.value=OGDistortionDraft.snapshot().power});
let lastOptPower=OGDistortionDraft.snapshot().power;
document.addEventListener('og:distortion-draft',()=>{const power=OGDistortionDraft.snapshot().power;if(power!==lastOptPower){lastOptPower=power;optPower.value=power;clearOptimal()}});
document.addEventListener('og:language',renderOptimal);
function optSchedule(id){
 if(!optRunning||id!==optGeneration)return;
 const state=optRunState,started=performance.now();
 if(!optWorker.submit({...state.options,resume:state.frame,phase:state.phase,elapsed:state.elapsed,simulated:state.simulated,sliceSeconds:state.slice},v=>{
  if(!optRunning||id!==optGeneration)return;
  Object.assign(state,{frame:v.frame,phase:v.phase,elapsed:v.elapsed,simulated:v.simulated,rung:v.rung,minimum:v.minimum});
  state.slice=Math.min(300,Math.max(.25,state.slice*250/Math.max(50,performance.now()-started)));
  for(const row of v.rows){optValue.rows.push(row);if(!optValue.best||row.hourly>optValue.best.hourly)optValue.best=row}
  if(v.complete||v.limit){stopOptimal(v.complete?'LATE_FREEZE_OPTIMAL_DONE':'LATE_FREEZE_OPTIMAL_PARTIAL');return}
  optSchedule(id);if(optRunning&&id===optGeneration)queueOptimalRender();
 },()=>stopOptimal('LATE_FREEZE_OPTIMAL_ERROR')))stopOptimal('LATE_FREEZE_OPTIMAL_ERROR');
}
function beginOptimal(){
 const maxRung=Number(optMax.value),power=OGDistortionDraft.snapshot().power;
 if(!Number.isInteger(maxRung)||maxRung<55||maxRung>100){optStatusKey='LATE_FREEZE_OPTIMAL_INVALID';renderOptimal();return}
 const options={startPreset:$('simStartPreset').value,lateProfile:OGGenesisRuntime.profile(Number(relicRange.value)),power,maxRung,achievementEffects:OGSimulationSettings.achievement()};
 const key=JSON.stringify([maxRung,power,options.lateProfile.L,options.achievementEffects,options.startPreset]);
 if(!optRunState||optRunState.key!==key||optStatusKey!=='HIGH_RUNG_STOPPED'){
  optRunState={options,key,phase:'warmup',frame:null,elapsed:0,simulated:0,slice:2,rung:0,minimum:OGGenesisBonuses.freezeRequiredRung(options.lateProfile.freeze)};
  optValue={rows:[],best:null};
 }
 optRunning=true;optStatusKey='LATE_FREEZE_OPTIMAL_RUNNING';renderOptimal();optSchedule(++optGeneration);
}
const optController=Object.freeze({begin:beginOptimal,pause:()=>{if(optRunning)stopOptimal('HIGH_RUNG_STOPPED')},reset:clearOptimal,state:()=>({running:optRunning,resumable:!!optRunState&&optStatusKey==='HIGH_RUNG_STOPPED'&&JSON.stringify(optRunState.options.achievementEffects)===JSON.stringify(OGSimulationSettings.achievement()),hasResult:!!optRunState,valid:Number.isInteger(Number(optMax.value))&&Number(optMax.value)>=55&&Number(optMax.value)<=100})});
highController=globalThis.OGHighRungCalculator.mount(highPane,{node,label,note,strip,target:highMax,relicRange,power:()=>OGDistortionDraft.snapshot().power,onChange:renderControls});
calcPrimary.onclick=()=>{const c=activeController();if(c.state().running)c.pause();else c.begin()};
calcReset.onclick=()=>activeController().reset();
for(const [i,b] of [...optimal.querySelectorAll('[role=tab]')].entries())b.addEventListener('click',()=>{
 if(i!==activeCalc)activeController().pause();
 activeCalc=i;optMax.parentElement.hidden=i!==0;highMax.parentElement.hidden=i!==1;renderControls();
});
document.addEventListener('og:language',renderControls);renderOptimal();renderControls();
let bonusPreviewCache=null;
let priorGenesisProgress={pct:0,peak:0,roundKey:null};
function updateResources(){
 const f=globalThis.OGSimulationSession?.frame(),state=globalThis.OGSimulationSession?.state()||{};
 repeatUI?.update();
 const G=OGGenesisBonuses,primordial=OGSimulationSettings.earlyUniverse();
 const rung=f?.genesis?.rung??0;
 const earlyProgress=primordial&&!f?.genesis&&globalThis.ogSimulationMode!=='case'&&!globalThis.ogOrbitalSession?SupernovaModel.primordialGenesis(f):null;
 const ready=!!(f?.genesis?.ready??earlyProgress?.ready)&&!!state.started;genesisAction.button.disabled=!ready||!!state.primordialCompleted;
 genesisReadyLabel.dataset.i=state.primordialCompleted?'LATE_PRIMORDIAL_COMPLETE':'LATE_GENESIS_READY';genesisReadyLabel.textContent=t(genesisReadyLabel.dataset.i);
 genesisAction.reward.hidden=!!earlyProgress;
genesisReady.hidden=!ready;genesisPending.hidden=ready;genesisAction.reward.textContent='+'+OGWide.formatSimulationValue(f?.genesis?.reward??0,lang);genesisAge.textContent=OGResetTimers.format(f?.genesis?.roundAge??(earlyProgress?state.cursor??0:0));
 const level=Number(relicRange.value);
 const config=f?.genesis?.requirementConfig??(primordial?{}:{...G.fullRequirement,relicLevel:level});
 const req=f?.genesis?.requirementLog??earlyProgress?.requirementLog??G.requirementLog(rung,config);
 const ratio=state.started?(f?.genesis?.progress??earlyProgress?.progress??0):0,pct=Math.max(0,Math.min(100,ratio*100)),pctText=pct.toFixed(1)+'%';
 const peak=state.started?f?.genesis?.peakGenesis??0:0,priorPct=priorGenesisProgress.pct,priorPeak=priorGenesisProgress.peak,roundKey=String(f?.totalGenesis??0)+'/'+String(f?.totalFreezes??0);
 const rising=state.started&&state.playing&&priorGenesisProgress.roundKey===roundKey&&OGWide.cmp(peak,priorPeak)>=0&&pct>priorPct;
 if(pct!==priorPct||priorGenesisProgress.roundKey!==roundKey||OGWide.cmp(peak,priorPeak)<0||!state.playing){
  d.classList.toggle('late-progress-rising',!!rising);genesisProgress.classList.toggle('late-progress-rising',!!rising);
 }
 priorGenesisProgress={pct,peak,roundKey};
 genesisProgressText.textContent=pctText;genesisProgress.firstElementChild.style.width=pct+'%';d.style.setProperty('--genesis-progress',pct+'%');
 for(const el of [d,genesisProgress]){el.setAttribute('aria-valuenow',String(pct));el.setAttribute('aria-label',t('LATE_PROGRESS'))}
 genesisConditionValues[0].textContent=String(rung);genesisConditionValues[1].textContent=G.formatRequirement(req);
 const mul=v=>'×'+(OGWide.formatSimulationValue(v,lang));
 genesisOriginNote.dataset.i=f?.genesis?'LATE_ORIGIN_NOTE':earlyProgress?'LATE_PRIMORDIAL_END_NOTE':'LATE_REPEAT_UNAVAILABLE';genesisOriginNote.textContent=t(genesisOriginNote.dataset.i);
 bonus.hidden=!!earlyProgress;genesisFooter.hidden=!!earlyProgress;
 const total=f?.genesis?.totalOrigin??0;genesisBalance.textContent=f?.genesis?OGWide.formatSimulationValue(f.genesis.origin??0,lang):'—';const count=f?.totalGenesis??f?.genesis?.totalGenesis??0;genesisCount.textContent=!f?.genesis?'—':Number.isSafeInteger(count)?String(count):OGWide.formatSimulationValue(count,lang);
 // A stopped/unstarted simulation still has the stage-0 and stage-1 preview.
 let defaultGain=9;if(!primordial&&!f?.genesis){if(bonusPreviewCache?.level!==level){const p=OGGenesisRuntime.profile(level),s=OGGenesisRuntime.initial(p);bonusPreviewCache={level,gain:OGGenesisRuntime.reward({blackhole:OGGenesisRuntime.lowerSeed(s,p).blackhole},s,p)}}defaultGain=bonusPreviewCache.gain}
 const nextTotal=total+(f?.genesis?.reward??defaultGain);
 const values0=[f?.genesis?.production??G.productionFromOrigin(total),f?.genesis?.timeFlow??G.timeFlowFromOrigin(total)],values1=[f?.genesis?.nextProduction??G.productionFromOrigin(nextTotal),f?.genesis?.nextTimeFlow??G.timeFlowFromOrigin(nextTotal)];
 [values0,values1].forEach((v,i)=>v.forEach((x,j)=>{const text=mul(x);if(bonusValues[i][j].textContent!==text)bonusValues[i][j].textContent=text}));
 if(freezeFields){
   freezeFields.action.disabled=!f?.freeze?.ready||!state.started;
  const freezeConfig=f?.freeze?.config??(primordial?{}:G.fullFreeze);
  const preview=G.freezePreview({rung,requirementConfig:config,requirementLog:req,freezeConfig,requiredRung:f?.freeze?.requiredRung,heatPerRung:f?.freeze?.heatPerRung,resetRequirementLog:f?.freeze?.resetRequirementLog??G.requirementLog(0,{...config,distortionLevel:0})});
  const heatText=n=>OGWide.formatSimulationValue(n,lang);
  freezeFields.stats[0].textContent=String(rung);freezeFields.stats[1].textContent=String(preview.minimum);
  freezeFields.stats[2].textContent=heatText(preview.perRung);
  freezeFields.heatNumber.textContent='+'+heatText(Math.floor(preview.reward));freezeFields.reward.textContent=freezeFields.heatNumber.textContent;
  const stage=f?.freeze?.stage??0;
  freezeFields.stageRows.forEach((row,i)=>{row.classList.toggle('is-current',i===stage);row.setAttribute('aria-current',i===stage?'step':'false')});
  const passed=!!f?.freeze?.passed;
  const waitLabel=freezeFields.stageRows[1].querySelector('span');
  waitLabel.dataset.i='LATE_FREEZE_WAIT';waitLabel.textContent=t('LATE_FREEZE_WAIT');
   const opportunityLabel=freezeFields.stageRows[2].querySelector('span');
   const opportunityKey=passed?'LATE_FREEZE_PASSED':'LATE_FREEZE_READY';
   opportunityLabel.dataset.i=opportunityKey;opportunityLabel.textContent=t(opportunityKey);
  const next=f?.freeze?.nextReward??G.freezeReward(rung+1,preview.minimum,preview.perRung);
  freezeFields.statusText.textContent=stage===0?t('LATE_FREEZE_BELOW',{MIN:preview.minimum,RUNG:rung}):t('LATE_FREEZE_NOW_NEXT',{NOW:heatText(preview.reward),NEXT:heatText(next)});
  const previous=heatText(f?.freeze?.previousHourly??0);
  freezeFields.hourlyText.textContent=stage===0?t('LATE_FREEZE_PREVIOUS_ONLY',{PREVIOUS:previous}):t('LATE_FREEZE_CURRENT_HOURLY',{CURRENT:heatText(f?.freeze?.currentHourly??0),PREVIOUS:previous});
  freezeFields.baseRequirement.textContent=G.formatRequirement(G.requirementLog(rung))+' → '+G.formatRequirement(G.requirementLog(0));
  const constant=G.requirementMultiplier({...config,distortionLevel:0});
  freezeFields.constantFactor.textContent='×'+constant.toFixed(5)+' → ×'+constant.toFixed(5);
  freezeFields.distFactor.textContent='×'+(1+.05*(config.distortionLevel??0)).toFixed(2)+' → ×1.00';
  freezeFields.requirement.textContent=G.formatRequirement(preview.requirementLog)+' → '+G.formatRequirement(preview.resetRequirementLog);
  freezeFields.resetRung.textContent=rung+' → 0';
 }
 const fmt=v=>OGWide.formatSimulationValue(v??0,lang);
 const ms=Math.max(0,Math.round((state.cursor||0)*1000)),time=String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
 if(freezeHistoryFields){
  const history=state.started?(f?.freeze?.history??[]):[],stats=state.started?f?.freeze:null;
  const stamp=seconds=>{const ms=Math.max(0,Math.round((seconds??0)*1000));return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
  const key=JSON.stringify([lang,history,stats?.deepest,stats?.fastest,stats?.largest,state.started?f?.totalFreezes:0,state.started?f?.totalHeat:0]);
  if(key!==freezeHistoryKey){
   freezeHistoryKey=key;const {body}=freezeHistoryFields;
   const vals=[state.started?(f?.totalFreezes??0):0,stats?.deepest??0,stamp(stats?.fastest),stats?.largest??0,state.started?(f?.totalHeat??0):0];
   vals.forEach((v,i)=>freezeHistoryFields.stats[i].textContent=typeof v==='string'?v:fmt(v));
   body.replaceChildren();
   if(!history.length){const td=label(node('tr','',body),'LATE_RECORD_EMPTY','td');td.colSpan=6}
   else for(const e of history.slice().reverse()){
    const tr=node('tr','',body);
    for(const v of [e.number,e.rung,fmt(e.gain),stamp(e.duration),fmt(e.hourly),stamp(e.at)])node('td','',tr,String(v))
   }
  }
 }
 const values={lateVOrigin:f?.genesis?.origin,lateVTotalOrigin:f?.genesis?.totalOrigin,lateVTotalGenesis:f?.genesis?.totalGenesis,lateVIShards:f?.multiverse?.shards,lateVITotalShards:f?.totalShards,lateVIIHeat:f?.freeze?.heat,lateVIITotalHeat:f?.totalHeat,lateVIITotalFreeze:f?.totalFreezes};
 for(const era of ['V','VI','VII']){values['late'+era+'Energy']=f?.energy;values['late'+era+'Time']=time}
 for(const [id,value] of Object.entries(values)){const e=$(id);if(e){const v=id.endsWith('Time')?value:value==null&&['lateVOrigin','lateVTotalOrigin','lateVTotalGenesis'].includes(id)?'—':fmt(value);if(e.textContent!==v)e.textContent=v}}
}
$('simStartPreset')?.addEventListener('change',updateResources);document.addEventListener('og:distortion-draft',()=>{if(globalThis.OGSimulationSession?.frame()?.genesis)globalThis.ogNovaControls?.refreshAutomation()});document.addEventListener('og:simulation-frame',updateResources);document.addEventListener('og:view',updateResources);document.addEventListener('og:language',updateResources);updateResources();

})();
