/* Telescope chart projection: OGScope serialized page geometry.
 * Render the astronomical reference as SVG, not copied game textures. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
const W=1200,H=900,CX=W/2,CY=H/2,scale=W/151.7037,halfW=57,halfH=50,capR=50;
const centers={AUT:0,WIN:90,SPR:180,SUM:270},rad=Math.PI/180;
// Normalized positions and text alignment from the six desk Labels_* groups.
const chartLabels={"N":[["Star_deneb",0.732191,0.75452,"start",16.5],["Con_per",0.266252,0.743499,"middle",22.5],["Con_uma",0.478169,0.167287,"middle",22.5],["Star_capella",0.222681,0.572651,"start",16.5],["Con_aur",0.180145,0.53007,"middle",22.5],["Con_umi",0.557087,0.456055,"middle",22.5],["Con_cep",0.579102,0.682677,"middle",22.5],["Star_polaris",0.50458,0.5051,"start",16.5],["Con_dra",0.654134,0.381348,"middle",22.5],["Con_cas",0.453936,0.729219,"middle",22.5]],"S":[["Con_cra",0.813404,0.395813,"middle",22.5],["Con_lup",0.721763,0.77573,"middle",22.5],["Con_gru",0.628147,0.133583,"middle",22.5],["Star_acrux",0.512972,0.734843,"end",16.5],["Star_achernar",0.410686,0.213986,"middle",16.5],["Con_tuc",0.533195,0.248989,"middle",22.5],["Con_cru",0.523297,0.812716,"middle",22.5],["Con_dor",0.299387,0.413089,"middle",22.5],["Star_canopus",0.263002,0.534203,"start",16.5],["Star_rigilkent",0.623371,0.672757,"middle",16.5],["Con_cen",0.617004,0.864422,"middle",22.5],["Star_mimosa",0.548867,0.760653,"start",16.5],["Con_ara",0.739415,0.56205,"middle",22.5],["Con_tra",0.632602,0.598004,"middle",22.5],["Con_phe",0.4434,0.111759,"middle",22.5],["Con_car",0.358611,0.658186,"middle",22.5],["Star_hadar",0.608018,0.723304,"start",16.5],["Con_vel",0.308895,0.754807,"middle",22.5],["Star_gacrux",0.536952,0.786381,"start",16.5],["Con_hyi",0.437378,0.355381,"middle",22.5],["Con_pav",0.648425,0.385742,"middle",22.5]],"AUT":[["Body_saturn",0.438183,0.493184,"end",17.25],["Body_pluto",0.856932,0.706026,"start",17.25],["Con_scl",0.434082,0.78125,"middle",22.5],["Star_acamar",0.213796,0.854241,"start",16.5],["Con_eri",0.137451,0.675781,"middle",22.5],["Con_psc",0.447266,0.429688,"middle",22.5],["Con_cyg",0.862549,0.148438,"middle",22.5],["Con_cap",0.790039,0.666992,"middle",22.5],["Con_per",0.157227,0.104492,"middle",22.5],["Con_cet",0.335205,0.552734,"middle",22.5],["Star_fomalhaut",0.610317,0.760348,"start",16.5],["Con_aqr",0.671387,0.570312,"middle",22.5],["Con_del",0.82959,0.368164,"middle",22.5],["Con_phe",0.42749,0.895508,"middle",22.5],["Con_peg",0.631836,0.333008,"middle",22.5],["Con_tri",0.289062,0.21875,"middle",22.5],["Con_for",0.203369,0.763672,"middle",22.5],["Con_ari",0.295654,0.31543,"middle",22.5],["Con_and",0.394531,0.166016,"middle",22.5],["Con_psa",0.631836,0.811117,"middle",22.5],["Body_neptune",0.497306,0.506705,"start",17.25],["Con_gru",0.664795,0.886719,"middle",22.5],["Star_deneb",0.834792,0.102029,"start",16.5]],"WIN":[["Con_cnc",0.236328,0.341797,"middle",22.5],["Con_pup",0.35498,0.807617,"middle",22.5],["Con_mon",0.407715,0.517578,"middle",22.5],["Body_ceres",0.358415,0.249577,"start",17.25],["Con_lep",0.546143,0.710938,"middle",22.5],["Star_betelgeuse",0.515519,0.434899,"start",16.5],["Con_vel",0.203369,0.930664,"middle",22.5],["Body_uranus",0.705676,0.320254,"start",17.25],["Con_cma",0.414307,0.693359,"middle",22.5],["Body_moon",0.445499,0.265984,"start",17.25],["Star_sirius",0.433151,0.646892,"start",16.5],["Con_for",0.796631,0.763672,"middle",22.5],["Con_ori",0.539551,0.533366,"middle",22.5],["Con_per",0.750488,0.104492,"middle",22.5],["Con_eri",0.730713,0.675781,"middle",22.5],["Con_cmi",0.348389,0.391032,"middle",22.5],["Star_acamar",0.807057,0.854241,"start",16.5],["Star_aldebaran",0.646122,0.354894,"start",16.5],["Star_procyon",0.336343,0.430222,"middle",16.5],["Star_castor",0.344104,0.195896,"middle",16.5],["Star_nihal",0.559892,0.682454,"start",16.5],["Star_adhara",0.41095,0.754638,"start",16.5],["Con_col",0.526367,0.807617,"middle",22.5],["Con_gem",0.394531,0.292562,"middle",22.5],["Star_arneb",0.552502,0.656641,"start",16.5],["Con_tau",0.618652,0.306641,"middle",22.5],["Star_alnilam",0.539199,0.48673,"middle",16.5],["Star_capella",0.578938,0.079945,"start",16.5],["Con_aur",0.552734,0.139648,"middle",22.5],["Star_pollux",0.318871,0.253675,"end",16.5],["Star_rigel",0.582482,0.572084,"start",16.5]],"SPR":[["Con_crt",0.57251,0.649414,"middle",22.5],["Con_vir",0.420898,0.482422,"middle",22.5],["Con_leo",0.631836,0.341797,"middle",22.5],["Con_crv",0.467041,0.68457,"middle",22.5],["Con_lib",0.183594,0.661703,"middle",22.5],["Con_crb",0.137451,0.206461,"middle",22.5],["Body_venus",0.216284,0.618303,"start",17.25],["Con_hya",0.697754,0.587891,"middle",22.5],["Con_com",0.414307,0.297852,"middle",22.5],["Con_cen",0.335205,0.921875,"middle",22.5],["Body_jupiter",0.713139,0.380892,"start",17.25],["Con_boo",0.24292,0.253906,"middle",22.5],["Star_spica",0.352043,0.598097,"end",16.5],["Body_mars",0.633057,0.401178,"start",17.25],["Con_cnc",0.82959,0.341797,"middle",22.5],["Con_vel",0.796631,0.930664,"middle",22.5],["Star_regulus",0.691516,0.410586,"start",16.5],["Con_lup",0.190186,0.886719,"middle",22.5],["Star_arcturus",0.283981,0.331362,"start",16.5],["Con_cvn",0.42749,0.139648,"middle",22.5]],"SUM":[["Body_venus",0.809546,0.618303,"start",17.25],["Con_cap",0.196777,0.666992,"middle",22.5],["Con_lyr",0.42749,0.183594,"middle",22.5],["Con_sco",0.618652,0.78125,"middle",22.5],["Con_aql",0.328613,0.447266,"middle",22.5],["Con_sct",0.434082,0.561523,"middle",22.5],["Con_cra",0.407715,0.860352,"middle",22.5],["Star_antares",0.656854,0.732312,"start",16.5],["Con_boo",0.836182,0.253906,"middle",22.5],["Star_deneb",0.241531,0.102029,"start",16.5],["Con_cyg",0.269287,0.148438,"middle",22.5],["Con_sgr",0.434082,0.763672,"middle",22.5],["Con_ser",0.697754,0.429688,"middle",22.5],["Body_mercury",0.525751,0.715641,"start",17.25],["Con_oph",0.598877,0.517578,"middle",22.5],["Con_crb",0.730713,0.206461,"middle",22.5],["Star_altair",0.325006,0.422064,"start",16.5],["Star_vega",0.446693,0.159134,"start",16.5],["Con_lib",0.776856,0.661703,"middle",22.5],["Con_del",0.236328,0.368164,"middle",22.5],["Body_pluto",0.26367,0.706026,"start",17.25],["Body_sun",0.492062,0.689125,"start",17.25],["Con_vul",0.328613,0.280273,"middle",22.5],["Con_sge",0.322022,0.324219,"middle",22.5],["Con_lup",0.783447,0.886719,"middle",22.5],["Con_her",0.598877,0.257406,"middle",22.5]]};
const wrap=a=>((a+180)%360+360)%360-180;
function projection(page){
 const strip=page.kind==='strip';
 const onPage=(ra,dec)=>strip?Math.abs(wrap(ra-centers[page.id]))<=halfW&&Math.abs(dec)<=halfH:90+(page.id==='N'?-dec:dec)<=capR;
 const xy=(ra,dec)=>{
  if(strip)return [CX-wrap(ra-centers[page.id])*scale,CY-dec*scale];
  const r=(90+(page.id==='N'?-dec:dec))*scale,a=ra*rad;
  return [CX-r*Math.sin(a),CY+(page.id==='N'?1:-1)*r*Math.cos(a)];
 };
 return {strip,onPage,xy};
}
function render(parent,{page,data,current,name}){
 const {strip,onPage,xy}=projection(page),svg=document.createElementNS(NS,'svg');
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');
 svg.classList.add('ev-chart');parent.append(svg);
 const se=(tag,attrs={},p=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);p.append(e);return e};
 const line=(a,b,cls,p)=>se('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:cls},p);
 const text=(at,value,cls,p=svg,anchor='middle')=>{const e=se('text',{x:at[0],y:at[1],class:cls,'text-anchor':anchor,'dominant-baseline':'middle'},p);e.textContent=value;return e};
 const shape=strip?{x:CX-halfW*scale,y:CY-halfH*scale,width:2*halfW*scale,height:2*halfH*scale}:{cx:CX,cy:CY,r:capR*scale};
 const tag=strip?'rect':'circle';
 const defs=se('defs'),clip=se('clipPath',{id:'ev-scope-chart-clip'},defs);se(tag,shape,clip);
 const glow=se('filter',{id:'ev-scope-galaxy-glow',x:'-50%',y:'-50%',width:'200%',height:'200%'},defs);se('feGaussianBlur',{stdDeviation:23},glow);
 se('rect',{width:W,height:H,class:'ev-chart-back'});
 se(tag,{...shape,class:'ev-chart-sky'});
 const plot=se('g',{'clip-path':'url(#ev-scope-chart-clip)'});
 const curve=(samples,cls,p)=>{let last=null,d='';for(const [ra,dec] of samples){const pos=xy(ra,dec);d+=(last&&Math.abs(pos[0]-last[0])<W/2?' L ':' M ')+pos[0].toFixed(2)+' '+pos[1].toFixed(2);last=pos}return se('path',{d,class:cls,fill:'none'},p)};
 // Galactic great circle and ecliptic are astronomical coordinates, not time zones.
 const galactic=Array.from({length:361},(_,ra)=>[ra,Math.atan(-Math.cos((ra-192.85948)*rad)/Math.tan(27.12825*rad))/rad]);
 curve(galactic,'ev-galactic-band',plot);
 const grid=se('g',{'data-scope-grid':strip?'equatorial':'polar'},plot);
 const deg=d=>(d>0?'+':d<0?'−':'')+Math.abs(d)+'°';
 if(strip){
  const center=centers[page.id],left=shape.x,right=left+shape.width,top=shape.y,bottom=top+shape.height;
  for(let dec=-50;dec<=50;dec+=10){const y=xy(center,dec)[1];line([left,y],[right,y],dec===0?'ev-grid-major':'ev-grid-line',grid);text([left-13,y],deg(dec),'ev-axis-label',svg,'end')}
  for(let d=-45;d<=45;d+=15){const ra=center+d,x=xy(ra,0)[0];line([x,top],[x,bottom],d===0?'ev-grid-major':'ev-grid-line',grid);text([x,bottom+24],((ra/15+24)%24)+'h','ev-axis-label')}
  const ecliptic=Array.from({length:115},(_,i)=>{const ra=center-57+i;return [ra,Math.atan(Math.sin(ra*rad)*Math.tan(23.4393*rad))/rad]});
  curve(ecliptic,'ev-ecliptic',plot).dataset.ecliptic='';
 }else{
  const sign=page.id==='N'?1:-1;
  for(let r=10;r<=50;r+=10){se('circle',{cx:CX,cy:CY,r:r*scale,class:'ev-grid-line',fill:'none'},grid);if(r<50)text([CX+8,CY+r*scale-10],deg(sign*(90-r)),'ev-axis-label',svg,'start')}
  for(let hour=0;hour<24;hour++){
   const ra=hour*15;line(xy(ra,sign*80),xy(ra,sign*40),hour%6===0?'ev-grid-major':'ev-grid-line',grid);
   if(hour%2===0)text(xy(ra,sign*35),hour+'h','ev-axis-label');
  }
 }
 const starMap=new Map(data.stars.map(s=>[s[0],s]));
 const stars=se('g',{'data-scope-stars':''},plot);
 for(const c of data.cons){
  for(const pair of c[4].split(' ')){
   const [a,b]=pair.split('-').map(k=>starMap.get(k));if(!a||!b)continue;
   if(strip&&Math.abs(wrap(a[2]-centers[page.id])-wrap(b[2]-centers[page.id]))>180)continue;
   line(xy(a[2],a[3]),xy(b[2],b[3]),'ev-constellation',stars);
  }
 }
 const colors={w:'#f2f2f3',b:'#c7ddff',r:'#ffb58f',y:'#fff0b1',o:'#ffd6a1'};
 for(const s of data.stars){
  if(!onPage(s[2],s[3]))continue;
  const [x,y]=xy(s[2],s[3]),r=Math.max(1.05,4.1*Math.pow(10,-.18*s[4]));
  if(r>3.8)se('circle',{cx:x,cy:y,r:r*1.9,fill:colors[s[5]]||colors.w,opacity:.10},stars);
  se('circle',{cx:x,cy:y,r,fill:colors[s[5]]||colors.w,'data-sky-star':s[0]},stars);

 }

 for(const s of data.bodies){
  if(!onPage(s[2],s[3]))continue;
  const [x,y]=xy(s[2],s[3]),r=Math.max(2.6,Math.min(6,s[4]*4));
  se('circle',{cx:x,cy:y,r:r+2.2,class:'ev-body-ring',fill:'none'},stars);
  se('circle',{cx:x,cy:y,r,class:'ev-sky-body'},stars);

 }
 se(tag,{...shape,class:'ev-page-boundary',fill:'none'},svg);
 const labelLayer=se('g',{'data-scope-labels':''});
 const conMap=new Map(data.cons.map(c=>[c[0],c])),bodyMap=new Map(data.bodies.map(b=>[b[0],b]));
 for(const [key,x,y,align,size] of chartLabels[page.id]){
  const [kind,id]=key.split('_'),item=(kind==='Con'?conMap:kind==='Body'?bodyMap:starMap).get(id);
  if(!item)continue;
  const labelKey=key==='Star_alnilam'?'EV_CHART_BELT':(kind==='Con'?'EV_CON_':'EV_STAR_')+id;
  const e=text([x*W,y*H],name(labelKey,item[1]||id),kind==='Con'?'ev-constellation-label':kind==='Body'?'ev-body-label':'ev-star-label',labelLayer,align);
  e.setAttribute('font-size',String(size));e.dataset.scopeLabel=key;
 }
 const santaLayer=se('g',{'data-santa-chart':'','clip-path':'url(#ev-scope-chart-clip)'});
 const targets=se('g',{'data-scope-targets':'','clip-path':'url(#ev-scope-chart-clip)'});
 const points=current.places.map((p,i)=>({i,p,xy:xy(p[0],p[1])})).filter(x=>onPage(x.p[0],x.p[1]));
 if(points.length===current.places.length&&points.length>1){
  const seq=current.join===2?[...points,points[0]]:points;
  se('polyline',{points:seq.map(x=>x.xy.join(',')).join(' '),class:'ev-target-line',fill:'none'},targets);
 }
 for(const {xy:[x,y],i} of points){
  const g=se('g',{'data-event-point':i},targets),r=.9*scale;
  se('circle',{cx:x,cy:y,r:r*1.65,class:'ev-target-glow'},g);
  se('circle',{cx:x,cy:y,r,class:'ev-target'},g);se('circle',{cx:x,cy:y,r:2.3,class:'ev-target-core'},g);
  if(current.join===1||points.length===1)text([x+14,y+8],current.join===1?String(i+1):name('EV_NAME_'+data.objects.indexOf(current),current.id),'ev-target-label',g,'start');
 }
 function santa(route,state){
  santaLayer.replaceChildren();
  if(!route||!route.ra.every((ra,i)=>onPage(ra,route.dec[i])))return;
  se('polyline',{points:route.ra.map((ra,i)=>xy(ra,route.dec[i]).join(',')).join(' '),class:'ev-santa-route',fill:'none','data-santa-route':state.route},santaLayer);
  if(state.active){const [cx,cy]=xy(state.ra,state.dec),m=se('g',{'data-santa-marker':'',transform:'translate('+cx+' '+cy+')'},santaLayer);se('circle',{r:9,class:'ev-santa-marker'},m);se('path',{d:'M -5 1 L 4 1 Q 7 1 7 -2 M -5 4 L 5 4 M -2 -1 L -2 -4 L 2 -4 L 3 -1',class:'ev-santa-symbol',fill:'none'},m);text([14,-11],name('EV_SANTA','Santa'),'ev-santa-label',m,'start')}
 }
 return {svg,santa};
}
globalThis.OGScopeChart=Object.freeze({render,projection});
})();
