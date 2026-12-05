// Initial load must calibrate after localStorage inputs are restored.
// Later language switches do not recalibrate; direct K_obs edits remain manual.
pendingUserCalibration=true;
translate();recalc();setView(safeStorage.getItem('og-view')||'parameters');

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

/* v133: Auto-Genesis mode uses a styled popup rather than OS-painted native options. */

