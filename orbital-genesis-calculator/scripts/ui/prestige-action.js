/* All prestige actions use one markup contract, both static build and runtime. */
(function(root){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=(k,v)=>v==null||v===''?'':' '+k+'="'+esc(v)+'"';
function markup({id,classes='',title,resource,rewardId,reward='',recommendId,recommended=false,hasRecommendation=false,hidden=false,disabled=false,action,translate}){
 const tr=k=>translate?esc(translate(k)):'';
 return '<button type="button" class="og-prestige-action '+esc(classes)+'"'+attr('id',id)+attr('data-prestige',resource)+attr('data-bh-action',action)+(hidden?' hidden':'')+(disabled?' disabled':'')+'><strong class="og-prestige-title"'+attr('data-i',title)+'>'+tr(title)+'</strong><b class="og-prestige-reward og-resource-value"'+attr('id',rewardId)+attr('data-resource',resource)+'>'+esc(reward)+'</b>'+((hasRecommendation||recommendId)?'<small class="og-reset-recommendation"'+attr('id',recommendId)+' data-i="RESET_RECOMMENDED"'+(!recommended?' hidden':'')+'>'+tr('RESET_RECOMMENDED')+'</small>':'')+'</button>';
}
function mount(parent,opts){const template=document.createElement('template');template.innerHTML=markup(opts);const button=template.content.firstElementChild;parent.append(button);return {button,reward:button.querySelector('.og-prestige-reward')}}
const api=Object.freeze({markup,mount});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OGPrestigeAction=api;
})(globalThis);
