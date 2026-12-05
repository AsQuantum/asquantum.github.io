let orbitalSection=safeStorage.getItem('og-orbital-section')==='map'?'map':'orbit';
function setView(view){
 const views=['parameters','simulation','orbital','supernova','blackhole','multiverse','freeze'];if(!views.includes(view))view='parameters';
 document.querySelectorAll('[data-view]').forEach(el=>{el.hidden=el.dataset.view!==view});
 document.querySelectorAll('[data-view-target]').forEach(el=>{const active=el.dataset.viewTarget===view&&(!el.dataset.orbitalSection||el.dataset.orbitalSection===orbitalSection);el.classList.toggle('active',active);el.setAttribute('aria-current',active?'page':'false')});
 $('freezePanel').classList.toggle('hidden',view!=='freeze');
 $('debuffPanel').classList.toggle('hidden',view!=='multiverse');
 safeStorage.setItem('og-view',view);
 if(view==='freeze')requestAnimationFrame(()=>{computeFreeze();syncFreezeScrollSize()});
 document.dispatchEvent(new CustomEvent('og:view',{detail:view}));
}
function setTab(tab){setView(tab==='debuff'?'multiverse':tab)}
document.querySelectorAll('[data-view-target]').forEach(el=>el.addEventListener('click',()=>{const wasOrbital=!$('view-orbital').hidden;if(el.dataset.viewTarget==='orbital'&&!el.dataset.orbitalSection){orbitalSection='orbit';safeStorage.setItem('og-orbital-section',orbitalSection)}if(el.dataset.orbitalSection){orbitalSection=el.dataset.orbitalSection;safeStorage.setItem('og-orbital-section',orbitalSection)}setView(el.dataset.viewTarget);if(el.dataset.orbitalSection==='map'){requestAnimationFrame(()=>{const y=$('starSection').getBoundingClientRect().top+window.scrollY-document.querySelector('.app-header').getBoundingClientRect().height-12;window.scrollTo({top:Math.max(0,y),behavior:'smooth'})})}else window.scrollTo({top:0,behavior:wasOrbital&&el.dataset.orbitalSection==='orbit'?'smooth':'instant'})}));
