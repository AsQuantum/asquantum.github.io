(function(){
 $('freezeTableToggle').addEventListener('click',()=>{
  const panel=$('freezeTableContainer'),collapsed=!panel.hidden;panel.hidden=collapsed;
  $('freezeTableToggle').textContent=collapsed?'⌄':'⌃';$('freezeTableToggle').setAttribute('aria-expanded',String(!collapsed));
  safeStorage.setItem('og-freezeTableCollapsed',String(collapsed));
 });
 const collapsed=safeStorage.getItem('og-freezeTableCollapsed')==='true';
 $('freezeTableContainer').hidden=collapsed;$('freezeTableToggle').textContent=collapsed?'⌄':'⌃';$('freezeTableToggle').setAttribute('aria-expanded',String(!collapsed));
})();
