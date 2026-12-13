/* Theme-native grouped selects; keep the real select as the source of truth. */
(function(){
'use strict';
const entries=new Map();let current=null,serial=0;
const by=(tag,cls,parent)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(parent)parent.append(node);return node};
function sync(entry){
 const {select,trigger,label}=entry;const text=select.selectedOptions[0]?.textContent||'—';if(label.textContent!==text)label.textContent=text;
 trigger.disabled=select.disabled;trigger.setAttribute('aria-label',(select.getAttribute('aria-label')||select.labels?.[0]?.textContent||'').trim()+' '+label.textContent);
}
globalThis.syncStyledSelect=select=>{const e=entries.get(select);if(e)sync(e)};
function close(restore=false){if(!current)return;const e=current;current=null;e.popup.hidden=true;e.trigger.setAttribute('aria-expanded','false');if(restore)e.trigger.focus()}
function position(e){
 const r=e.trigger.getBoundingClientRect(),below=innerHeight-r.bottom-10,above=r.top-10,down=below>=Math.min(260,above)||below>=above;
 const formula=e.select.matches('.og-formula-index');
 const longest=formula?Math.max(0,...[...e.select.options].map(o=>[...o.textContent].reduce((n,c)=>n+(c.charCodeAt(0)>255?14:7.5),0))):0;
 const width=Math.min(innerWidth-16,Math.max(r.width,formula?Math.min(420,Math.max(200,longest+62)):e.select.id==='language'?142:100));
 e.popup.style.width=width+'px';e.popup.style.maxHeight=Math.max(72,Math.min(390,down?below:above))+'px';
 e.popup.style.left=Math.max(8,Math.min(r.left,innerWidth-width-8))+'px';
 e.popup.style.top=Math.max(8,Math.min(innerHeight-e.popup.offsetHeight-8,down?r.bottom+6:r.top-e.popup.offsetHeight-6))+'px';
}
// Scroll only the menu viewport; scrollIntoView can also scroll the
// underlying document and dismiss a freshly opened popup.
function reveal(e,target){
 if(!target)return;
 target.focus({preventScroll:true});
 const r=target.getBoundingClientRect(),p=e.popup.getBoundingClientRect();
 if(r.top<p.top+6)e.popup.scrollTop+=r.top-p.top-6;
 else if(r.bottom>p.bottom-6)e.popup.scrollTop+=r.bottom-p.bottom+6;
}
function open(e){
 close();const {select,popup,trigger}=e;if(!select.isConnected||!trigger.isConnected||trigger.disabled)return;popup.replaceChildren();
 const add=(opt,parent)=>{
  if(!opt.value&&opt.disabled&&select.matches('.og-formula-index'))return;
  const item=by('button','og-select-option',parent);item.type='button';item.disabled=opt.disabled||opt.parentElement.disabled===true;item.role='option';item.setAttribute('aria-selected',String(opt.selected));item.textContent=opt.textContent;
  if(opt.selected){const mark=by('span','og-select-check',item);mark.textContent='✓';mark.setAttribute('aria-hidden','true')}
  item.addEventListener('click',()=>{if(!select.isConnected||current!==e||!opt.isConnected)return;const changed=select.value!==opt.value;select.value=opt.value;sync(e);close(true);if(changed)select.dispatchEvent(new Event('change',{bubbles:true}))});
 };
 for(const child of select.children){if(child.tagName==='OPTGROUP'){const g=by('div','og-select-group',popup);g.role='group';g.setAttribute('aria-label',child.label);const h=by('div','og-select-group-label',g);h.textContent=child.label;for(const opt of child.children)add(opt,g)}else if(child.tagName==='OPTION')add(child,popup)}
 popup.hidden=false;current=e;trigger.setAttribute('aria-expanded','true');position(e);
 const target=popup.querySelector('[aria-selected="true"]:not(:disabled)')||popup.querySelector('button:not(:disabled)');reveal(e,target);
}
function enhance(select){
 if(!select?.isConnected||entries.has(select)||select.matches('[data-native-select]'))return;
 // A shared panel already clones the canonical wrapper. Adopt it instead
 // of nesting a second wrapper; both views use the very same themed select.
 const existing=select.hasAttribute('data-mirror-id')&&select.parentElement?.matches('.og-select-wrap')?select.parentElement:null;
 const wrap=existing||by('span','og-select-wrap');if(!existing){select.before(wrap);wrap.append(select)}select.classList.add('og-select-native');select.tabIndex=-1;
 const trigger=by('button','og-select-trigger',wrap);trigger.type='button';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const label=by('span','og-select-value',trigger);by('span','og-select-chevron',trigger).setAttribute('aria-hidden','true');
 if(select.matches('.db-title-level, [data-db-level], [data-db-custom-level], [data-freeze-custom-level], .db-level'))wrap.classList.add('og-select-compact');
 const popup=by('div','og-select-popup',document.body);popup.id='og-menu-'+(select.id||'dynamic-'+(++serial));popup.role='listbox';popup.hidden=true;trigger.setAttribute('aria-controls',popup.id);
 const entry={select,trigger,label,popup};entries.set(select,entry);sync(entry);
 trigger.addEventListener('click',()=>current===entry?close():open(entry));trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open(entry)}});
 popup.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();close(true);return}if(e.key==='Tab'){close(true);return}
  const buttons=[...popup.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);
  let target;if(e.key==='ArrowDown')target=buttons[(i+1+buttons.length)%buttons.length];else if(e.key==='ArrowUp')target=buttons[(i-1+buttons.length)%buttons.length];else if(e.key==='Home')target=buttons[0];else if(e.key==='End')target=buttons.at(-1);else if(e.key.length===1&&e.key!==' ')target=buttons.slice(i+1).concat(buttons.slice(0,i+1)).find(b=>b.textContent.trim().toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()));
  if(target){e.preventDefault();reveal(entry,target)}
 });
 select.addEventListener('change',()=>sync(entry));entry.observer=new MutationObserver(()=>{sync(entry);if(current===entry)close()});entry.observer.observe(select,{subtree:true,childList:true,characterData:true,attributes:true});
}
function scan(){for(const [select,entry] of entries)if(!select.isConnected){if(current===entry)close();entry.observer.disconnect();entry.popup.remove();entries.delete(select)}document.querySelectorAll('select:not([data-native-select])').forEach(enhance)}
 globalThis.OGThemeSelect={enhance,scan,sync:globalThis.syncStyledSelect};
 scan();
 // A simulation frame can replace dozens of unrelated DOM nodes. Enhance only
 // added selects; scan entries for cleanup only when a removed subtree contains one.
 const visitSelects=(n,fn)=>{if(n.nodeType!==1)return;if(n.matches('select:not([data-native-select])'))fn(n);for(const select of n.querySelectorAll('select:not([data-native-select])'))fn(select)};
 new MutationObserver(records=>{
  let removed=false;
  for(const record of records){for(const n of record.removedNodes)visitSelects(n,()=>{removed=true});for(const n of record.addedNodes)visitSelects(n,enhance)}
  if(removed)for(const [select,entry] of entries)if(!select.isConnected){if(current===entry)close();entry.observer.disconnect();entry.popup.remove();entries.delete(select)}
 }).observe(document.body,{childList:true,subtree:true});
document.addEventListener('og:language',()=>{for(const e of entries.values())sync(e);close()});
// Route native label activation to the themed menu instead of the OS picker.
const labelEntry=target=>{const caption=target.closest?.('.og-formula-menu-caption');if(caption)return entries.get(caption.closest('.og-formula-menu')?.querySelector('select'));const label=target.closest?.('label');return label?entries.get(label.control):null};
document.addEventListener('click',e=>{
 const native=entries.get(e.target);if(native){e.preventDefault();return}
 const entry=labelEntry(e.target);if(!entry||e.target.closest('button,input,textarea,a,select,[role="button"]'))return;
 e.preventDefault();if(!entry.trigger.disabled){if(current===entry)close(true);else open(entry)}
},true);
document.addEventListener('pointerdown',e=>{if(current&&!current.popup.contains(e.target)&&!current.trigger.contains(e.target)&&labelEntry(e.target)!==current)close()});
window.addEventListener('scroll',e=>{if(!current||current.popup.contains(e.target))return;const r=current.trigger.getBoundingClientRect();if(!current.trigger.isConnected||r.bottom<0||r.top>innerHeight||!r.width||!r.height)close();else position(current)},true);
window.addEventListener('resize',()=>{if(current)position(current)});
})();
