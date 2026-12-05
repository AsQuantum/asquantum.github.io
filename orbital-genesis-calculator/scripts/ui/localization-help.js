function enhanceFields(){document.querySelectorAll('input[id]:not([data-orbital]):not([data-orbital-ui])').forEach(input=>{const label=input.parentElement.querySelector('label');if(!label)return;const meta=hasTranslation("FIELD_"+input.id+"_1")?[0,1,2].map(i=>t("FIELD_"+input.id+"_"+i)):null;if(meta){let title=label.querySelector('[data-field-name]');if(!title){title=document.createElement('span');title.dataset.fieldName=input.id;label.prepend(title);}title.textContent=meta[0] ? meta[0]+' · '+meta[1] : meta[1];/* Replace, rather than prepend to, the original translated label text. */for(const node of [...label.childNodes]){if(node!==title&&!node.classList?.contains('hint'))node.remove();}label.removeAttribute('data-i');}if(!label.querySelector('.hint')){const hint=document.createElement('span');hint.className='hint param-hint';hint.tabIndex=0;hint.textContent=' ?';hint.dataset.tipKey=input.id;label.append(hint);}});}


function updateParameterHints(){enhanceFields();document.querySelectorAll('[data-tip-key]').forEach(el=>{el.dataset.tooltip=(["CAL_HINT_","HINT_","FIELD_"].map(p=>p+el.dataset.tipKey+(p==="FIELD_"?"_2":"")).filter(hasTranslation).map(k=>t(k))[0]||"").replace(/\$\{?maxPoll\}?/gi,String(Math.max(1,Math.trunc(Number($('instantMax')?.value)||10))));el.removeAttribute('title');el.setAttribute('aria-label',el.dataset.tooltip)});}

function updateTooltips(){
 updateParameterHints();
 const tips={sparkHelp:t("sparkHint"),bhHelp:t("bhHint")};
 document.querySelectorAll('.hint').forEach(el=>{
  const t=tips[el.id]||el.dataset.tooltip||el.getAttribute('title');
  if(t){el.dataset.tooltip=t;el.removeAttribute('title');el.tabIndex=0;el.setAttribute('aria-label',t);}
 });
}
