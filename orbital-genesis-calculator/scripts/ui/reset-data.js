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
})();
