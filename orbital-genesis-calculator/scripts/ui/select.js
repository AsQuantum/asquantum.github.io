/* Theme-native grouped selects; keep the real select as the source of truth. */
(function(){
'use strict';
const entries=new Map();let current=null;
const by=(tag,cls,parent)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(parent)parent.append(node);return node};
function sync(entry){
 const {select,trigger,label}=entry;label.textContent=select.selectedOptions[0]?.textContent||'—';
 trigger.disabled=select.disabled;trigger.setAttribute('aria-label',(select.getAttribute('aria-label')||select.labels?.[0]?.textContent||'').trim()+' '+label.textContent);
}
globalThis.syncStyledSelect=select=>{const e=entries.get(select);if(e)sync(e)};
function close(restore=false){if(!current)return;const e=current;current=null;e.popup.hidden=true;e.trigger.setAttribute('aria-expanded','false');if(restore)e.trigger.focus()}
function position(e){
 const r=e.trigger.getBoundingClientRect(),below=innerHeight-r.bottom-10,above=r.top-10,down=below>=Math.min(260,above)||below>=above;
 const width=Math.min(innerWidth-16,Math.max(r.width,e.select.id==='starNodePicker'?240:e.select.id==='language'?142:100));
 e.popup.style.width=width+'px';e.popup.style.maxHeight=Math.max(72,Math.min(390,down?below:above))+'px';
 e.popup.style.left=Math.max(8,Math.min(r.left,innerWidth-width-8))+'px';
 e.popup.style.top=Math.max(8,Math.min(innerHeight-e.popup.offsetHeight-8,down?r.bottom+6:r.top-e.popup.offsetHeight-6))+'px';
}
function open(e){
 close();const {select,popup,trigger}=e;if(trigger.disabled)return;popup.replaceChildren();
 const add=(opt,parent)=>{
  const item=by('button','og-select-option',parent);item.type='button';item.disabled=opt.disabled||opt.parentElement.disabled===true;item.role='option';item.setAttribute('aria-selected',String(opt.selected));item.textContent=opt.textContent;
  if(opt.selected){const mark=by('span','og-select-check',item);mark.textContent='✓';mark.setAttribute('aria-hidden','true')}
  item.addEventListener('click',()=>{const changed=select.value!==opt.value;select.value=opt.value;sync(e);close(true);if(changed)select.dispatchEvent(new Event('change',{bubbles:true}))});
 };
 for(const child of select.children){if(child.tagName==='OPTGROUP'){const g=by('div','og-select-group',popup);g.role='group';g.setAttribute('aria-label',child.label);const h=by('div','og-select-group-label',g);h.textContent=child.label;for(const opt of child.children)add(opt,g)}else if(child.tagName==='OPTION')add(child,popup)}
 popup.hidden=false;current=e;trigger.setAttribute('aria-expanded','true');position(e);
 const target=popup.querySelector('[aria-selected="true"]:not(:disabled)')||popup.querySelector('button:not(:disabled)');target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
}
function enhance(select){
 if(!select||entries.has(select))return;
 const wrap=by('span','og-select-wrap');select.before(wrap);wrap.append(select);select.classList.add('og-select-native');select.tabIndex=-1;
 const trigger=by('button','og-select-trigger',wrap);trigger.type='button';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const label=by('span','og-select-value',trigger);by('span','og-select-chevron',trigger).setAttribute('aria-hidden','true');
 const popup=by('div','og-select-popup',document.body);popup.id='og-menu-'+select.id;popup.role='listbox';popup.hidden=true;trigger.setAttribute('aria-controls',popup.id);
 const entry={select,trigger,label,popup};entries.set(select,entry);sync(entry);
 trigger.addEventListener('click',()=>current===entry?close():open(entry));trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open(entry)}});
 popup.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();close(true);return}if(e.key==='Tab'){close(true);return}
  const buttons=[...popup.querySelectorAll('button:not(:disabled)')],i=buttons.indexOf(document.activeElement);
  let target;if(e.key==='ArrowDown')target=buttons[(i+1+buttons.length)%buttons.length];else if(e.key==='ArrowUp')target=buttons[(i-1+buttons.length)%buttons.length];else if(e.key==='Home')target=buttons[0];else if(e.key==='End')target=buttons.at(-1);else if(e.key.length===1&&e.key!==' ')target=buttons.slice(i+1).concat(buttons.slice(0,i+1)).find(b=>b.textContent.trim().toLocaleLowerCase().startsWith(e.key.toLocaleLowerCase()));
  if(target){e.preventDefault();target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
 });
 select.addEventListener('change',()=>sync(entry));new MutationObserver(()=>{sync(entry);if(current===entry)close()}).observe(select,{subtree:true,childList:true,characterData:true,attributes:true});
}
for(const id of ['language','starNodePicker','orbSpeed','snSpeeds'])enhance(document.getElementById(id));
document.addEventListener('og:language',()=>{for(const e of entries.values())sync(e);close()});
document.addEventListener('pointerdown',e=>{if(current&&!current.popup.contains(e.target)&&!current.trigger.contains(e.target))close()});
window.addEventListener('scroll',e=>{if(current&&!current.popup.contains(e.target))close()},true);
window.addEventListener('resize',()=>{if(current)position(current)});
})();
