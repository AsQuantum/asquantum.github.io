// Initial load must calibrate after localStorage inputs are restored.
// Later language switches do not recalibrate; direct K_obs edits remain manual.
pendingUserCalibration=true;
translate();recalc();setView(safeStorage.getItem('og-view')||'parameters');

// v135: user-controlled reset (two clicks within the confirmation window).
(function(){
 const button=$('resetData'),label=$('resetDataText');let timer=null,armed=false;
 function disarm(){armed=false;button.classList.remove('armed');label.textContent=t('RESET_DATA');clearTimeout(timer);}
 button.addEventListener('click',()=>{
  if(armed){clearTimeout(timer);for(const key of Object.keys(localStorage))if(key.startsWith('og-'))safeStorage.removeItem(key);location.reload();return;}
  armed=true;button.classList.add('armed');label.textContent=t('CONFIRM_RESET');
  // One-second right-to-left countdown, then confirmation expires.
  timer=setTimeout(disarm,1000);
 });
 $('freezeTableToggle').addEventListener('click',()=>{
  const panel=$('freezeTableContainer'),collapsed=!panel.hidden;panel.hidden=collapsed;
  $('freezeTableToggle').textContent=collapsed?'⌄':'⌃';$('freezeTableToggle').setAttribute('aria-expanded',String(!collapsed));
  safeStorage.setItem('og-freezeTableCollapsed',String(collapsed));
 });
 const collapsed=safeStorage.getItem('og-freezeTableCollapsed')==='true';
 $('freezeTableContainer').hidden=collapsed;$('freezeTableToggle').textContent=collapsed?'⌄':'⌃';$('freezeTableToggle').setAttribute('aria-expanded',String(!collapsed));
})();


// v69: fixed two-section navigation and body-level tooltips that cannot be clipped by cards or sticky header.
(function(){
 const popup=document.createElement('div');popup.className='global-tooltip';popup.setAttribute('role','tooltip');popup.hidden=true;document.body.appendChild(popup);let anchor=null;
 function position(){if(!anchor||popup.hidden)return;const r=anchor.getBoundingClientRect();const w=popup.offsetWidth,h=popup.offsetHeight;const left=Math.min(Math.max(12,r.left+r.width/2-w/2),innerWidth-w-12);let top=r.top-h-10;if(top<12)top=Math.min(innerHeight-h-12,r.bottom+10);popup.style.left=left+'px';popup.style.top=Math.max(12,top)+'px';}
 function show(el){const message=el.dataset.tooltip||el.getAttribute('title')||el.getAttribute('aria-label');if(!message)return;anchor=el;popup.textContent=message;popup.hidden=false;position();}
 function hide(){popup.hidden=true;anchor=null;if(document.activeElement?.classList?.contains('hint'))document.activeElement.blur();}
 document.addEventListener('pointerover',e=>{const el=e.target.closest?.('.hint');if(el)show(el);});
 document.addEventListener('pointerout',e=>{if(anchor&&(e.target===anchor||anchor.contains(e.target))&&!anchor.contains(e.relatedTarget))hide();});
 document.addEventListener('focusin',e=>{const el=e.target.closest?.('.hint');if(el)show(el);});
 document.addEventListener('focusout',e=>{if(anchor&&(e.target===anchor||anchor.contains(e.target)))hide();});
 document.addEventListener('scroll',()=>{if(anchor)hide();},true);
 document.addEventListener('touchmove',()=>{if(anchor)hide();},{passive:true});
 document.addEventListener('pointerdown',e=>{if(anchor&&!e.target.closest?.('.hint'))hide();});
 document.addEventListener('click',e=>{const el=e.target.closest?.('.hint');if(!el)return;if(anchor===el&&!popup.hidden)hide();else show(el);});
 window.addEventListener('resize',()=>{if(anchor)position();});
 document.addEventListener('og:language',()=>{if(anchor)show(anchor);});

})();

/* v124: portal level menus to document.body so table overflow cannot clip them. */
(function(){
 const root=document.getElementById('dbContent');if(!root)return;
 const menus=new Set();let active=null;
 function closeAll(){for(const entry of menus){entry.menu.hidden=true;entry.btn.setAttribute('aria-expanded','false')}active=null}
 function place(entry){
  const {btn,menu}=entry;const r=btn.getBoundingClientRect();
  const width=Math.max(r.width,72);menu.style.minWidth=width+'px';
  const h=menu.offsetHeight;const below=window.innerHeight-r.bottom;
  const top=below>=h+5||r.top< h+5?r.bottom+3:r.top-h-3;
  menu.style.top=Math.max(4,top)+'px';
  menu.style.left=Math.max(4,Math.min(r.left,window.innerWidth-width-4))+'px';
 }
 function enhance(){
  for(const entry of [...menus]){if(!entry.btn.isConnected){entry.menu.remove();menus.delete(entry);if(active===entry)active=null}}
  root.querySelectorAll('select.db-title-level:not([data-v121-enhanced])').forEach(sel=>{
   sel.dataset.v121Enhanced='1';
   const wrap=document.createElement('span');wrap.className='db-level-menu-wrap';
   const btn=document.createElement('button');btn.type='button';btn.className='db-level-menu-trigger';btn.setAttribute('aria-haspopup','listbox');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label',sel.getAttribute('aria-label')||'Level');
   const menu=document.createElement('span');menu.className='db-level-menu-popup db-level-menu-portal';menu.hidden=true;menu.setAttribute('role','listbox');
   const entry={btn,menu};menus.add(entry);
   function fill(){btn.textContent=sel.value+' ▾';menu.replaceChildren();for(const opt of sel.options){const item=document.createElement('button');item.type='button';item.className='db-level-menu-item';item.textContent=opt.textContent;item.disabled=opt.disabled;item.setAttribute('role','option');item.setAttribute('aria-selected',String(opt.value===sel.value));item.addEventListener('click',()=>{if(item.disabled)return;sel.value=opt.value;closeAll();sel.dispatchEvent(new Event('change',{bubbles:true}))});menu.append(item)}}
   fill();sel.parentNode.insertBefore(wrap,sel);wrap.append(sel,btn);document.body.append(menu);sel.classList.add('db-level-native-hidden');
   btn.addEventListener('click',()=>{const opening=menu.hidden;closeAll();if(opening){fill();menu.hidden=false;active=entry;btn.setAttribute('aria-expanded','true');place(entry)}});
   btn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='Enter'||e.key===' '){e.preventDefault();if(menu.hidden)btn.click();menu.querySelector('button:not(:disabled)')?.focus()}});
   menu.addEventListener('keydown',e=>{if(e.key==='Escape'){closeAll();btn.focus()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const items=[...menu.querySelectorAll('button:not(:disabled)')];const i=items.indexOf(document.activeElement);items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}});
  });
 }
 document.addEventListener('pointerdown',e=>{if(active&&!active.menu.contains(e.target)&&!active.btn.contains(e.target))closeAll()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
 window.addEventListener('scroll',closeAll,true);window.addEventListener('resize',closeAll);
 const observer=new MutationObserver(enhance);observer.observe(root,{childList:true,subtree:true});enhance();
})();

/* v133: Auto-Genesis mode uses a styled popup rather than OS-painted native options. */

