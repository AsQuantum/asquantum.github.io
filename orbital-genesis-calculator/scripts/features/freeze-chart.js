function drawFreezeChart(points){
 const canvas=$('freezeChart');if(!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const rect=canvas.getBoundingClientRect();
 if(rect.width<1||rect.height<1)return;
 const W=rect.width,H=rect.height,pad=Math.min(65,Math.max(42,W*0.13));
 const dpr=Math.max(1,window.devicePixelRatio||1);
 const pw=Math.round(W*dpr),ph=Math.round(H*dpr);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,W,H);
 const valid=points.filter(p=>Number.isFinite(p.eff));
 ctx.font='17px sans-serif';ctx.textBaseline='middle';
 if(!valid.length){ctx.fillStyle='#b4d8e9';ctx.textAlign='center';ctx.fillText(t('LEGACY_TEXT_001'),W/2,H/2);return;}
 const lo=points[0].n,hi=points[points.length-1].n;
 const values=valid.map(p=>p.eff),minV=Math.min(0,...values),maxV=Math.max(...values);
 const upper=maxV>minV?Math.max(1,Math.ceil(maxV*1.08)):Math.max(1,maxV+1);
 ctx.font='13px sans-serif';
 const labelWidth=ctx.measureText(String(Math.floor(upper))).width;
 const leftPad=Math.max(pad,labelWidth+20),rightPad=Math.min(28,Math.max(16,W*0.05));
 const xx=n=>leftPad+(n-lo)/Math.max(1,hi-lo)*(W-leftPad-rightPad);
 const yy=v=>H-pad-(v-minV)/Math.max(1e-12,upper-minV)*(H-2*pad);
 ctx.textAlign='right';
 for(let i=0;i<=4;i++){
  const v=Math.floor(minV+(upper-minV)*i/4),y=yy(v);
  ctx.beginPath();ctx.strokeStyle='#244a62';ctx.lineWidth=1;ctx.moveTo(leftPad,y);ctx.lineTo(W-rightPad,y);ctx.stroke();
  ctx.fillStyle='#b4d8e9';ctx.fillText(String(v),leftPad-8,y);
 }
 ctx.beginPath();ctx.strokeStyle='#6ce1e6';ctx.lineWidth=3;
 valid.forEach((p,i)=>{const x=xx(p.n),y=yy(p.eff);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.stroke();
 ctx.fillStyle='#b4d8e9';ctx.textAlign='left';ctx.fillText('Lv '+lo,leftPad,H-22);
 ctx.textAlign='right';ctx.fillText('Lv '+hi,W-rightPad,H-22);
}


function syncFreezeScrollSize(){
 const shell=$('freezeTableContainer');if(!shell)return;
 const top=shell.querySelector('.freeze-scroll-top'),track=shell.querySelector('.freeze-scroll-top-track'),viewport=shell.querySelector('.freeze-table-viewport'),table=viewport?.querySelector('table');
 if(!top||!track||!viewport||!table)return;
 track.style.width=table.scrollWidth+'px';
 top.style.visibility=table.scrollWidth>viewport.clientWidth+1?'visible':'hidden';
}
(function setupFreezeScroll(){
 const shell=$('freezeTableContainer');if(!shell)return;
 const top=shell.querySelector('.freeze-scroll-top'),viewport=shell.querySelector('.freeze-table-viewport');
 if(!top||!viewport)return;let lock=false;
 function sync(from,to){if(lock)return;lock=true;to.scrollLeft=from.scrollLeft;lock=false;}
 top.addEventListener('scroll',()=>sync(top,viewport),{passive:true});
 viewport.addEventListener('scroll',()=>sync(viewport,top),{passive:true});
 window.addEventListener('resize',syncFreezeScrollSize);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(syncFreezeScrollSize).observe(viewport);
 requestAnimationFrame(syncFreezeScrollSize);
})();

window.addEventListener('resize',()=>{if(!$('freezePanel').classList.contains('hidden'))computeFreeze();});
