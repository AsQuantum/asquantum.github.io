/* Winter event reference. Chart coordinates are the game's RA/Dec, not a live save. */
(function(){
'use strict';
const root=document.getElementById('winterEvents'),D=OGEventsData,L=D.lights,NS='http://www.w3.org/2000/svg';let host=root;
const {el,label,btn,row,panel,tabs:tabBar,card}=OGReferencePanel;
const fmt=n=>n>=1e6?Number(n.toPrecision(4)).toExponential().replace('e+','e'):Number(n.toPrecision(6)).toLocaleString('en-US');
const read=(key,allowed,fallback)=>{const val=safeStorage.getItem('og-events-'+key);return allowed.includes(val)?val:fallback};
const remember=(key,value)=>safeStorage.setItem('og-events-'+key,String(value));
function nearestSeason(date=new Date()){
 const today=new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime(), specs=[['halloween',D.halloween],['christmas',D.winterBoard]];
 let best='halloween',distance=Infinity;
 for(const [id,w] of specs){for(const year of [date.getFullYear()-1,date.getFullYear(),date.getFullYear()+1]){
  const start=new Date(year,w.fromM-1,w.fromD).getTime(),end=new Date(year+(w.toM<w.fromM?1:0),w.toM-1,w.toD,23,59,59,999).getTime();
  const gap=today<start?start-today:today>end?today-end:0;if(gap<distance){distance=gap;best=id}
 }}return best;
}
let tab=read('winter-tab',['lights','santa','ornaments'],'lights'),idx=0,light=0,level=0;
let winterPanel=read('winter-panel',['board','scope'],'board'),ornament=0,calendarDay=0,snowCount=0,santaTimer=null;
let season=read('season',['halloween','christmas'],nearestSeason()),halloweenTab=read('halloween-tab',['board','sky','farm','daily','parade','road','shop'],'board'),halloweenDay=0;
if(!['board','sky','farm'].includes(halloweenTab))halloweenTab='board';
let skyPage=read('sky-page',D.pages.map(p=>p.id),'WIN');
function setSkyPage(id){skyPage=id;remember('sky-page',id)}
const pageCenter={AUT:0,WIN:90,SPR:180,SUM:270};
const wrapAngle=a=>((a+180)%360+360)%360-180;
const onPage=(page,ra,dec)=>page.kind==='strip'?Math.abs(wrapAngle(ra-pageCenter[page.id]))<=57&&Math.abs(dec)<=50:page.id==='N'?90-dec<=50:90+dec<=50;
const project=(page,ra,dec)=>{const scale=6.5;if(page.kind==='strip')return [390-wrapAngle(ra-pageCenter[page.id])*scale,345-dec*scale];const r=(page.id==='N'?90-dec:90+dec)*scale,a=ra*Math.PI/180;return [390-r*Math.sin(a),345+(page.id==='N'?1:-1)*r*Math.cos(a)]};
const stars=new Map(D.stars.map(s=>[s[0],s]));
const txt=(key,fallback)=>{const v=t(key);return v===key||!v?fallback:v};
function renderSky(){
 const layout=el('div','cw-layout',host),plot=panel(layout),detail=panel(layout);
 const page=D.pages.find(p=>p.id===skyPage);label(plot,'EV_CHART','h3');
 const pages=tabBar(plot);D.pages.forEach(p=>{const b=btn(pages,'EV_PAGE_'+p.id,()=>{setSkyPage(p.id);render()});b.dataset.skyPage=p.id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(p.id===skyPage))});
 label(plot,'EV_PAGE_RANGE_'+skyPage,'small');
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 780 690');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('EV_PAGE_'+skyPage));svg.classList.add('cw-map','ev-chart');plot.append(svg);
 const se=(tag,attrs,p=svg)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);p.append(e);return e};
 const xy=(ra,dec)=>project(page,ra,dec),pos=s=>xy(s[2],s[3]),visible=s=>onPage(page,s[2],s[3]),current=D.objects[idx],active=new Set(current.from);
 if(page.kind==='cap')se('circle',{cx:390,cy:345,r:325,class:'ev-page-boundary',fill:'none'});
 for(const c of D.cons){
  for(const pair of c[4].split(' ')){const [a,b]=pair.split('-').map(k=>stars.get(k));if(!a||!b||!visible(a)||!visible(b))continue;const [x1,y1]=pos(a),[x2,y2]=pos(b);se('line',{x1,y1,x2,y2,class:'ev-constellation'+(c[0]===current.con?' ev-constellation-active':'')})}
  if(onPage(page,c[2],c[3])){const [x,y]=xy(c[2],c[3]);se('text',{x,y,class:'ev-constellation-label','text-anchor':'middle'}).textContent=txt('EV_CON_'+c[0],c[1])}
 }
 for(const s of D.stars){if(!visible(s))continue;const [x,y]=pos(s);const color={w:'#e9e6dd',b:'#a4c5ff',r:'#f1a689',y:'#f8df99',o:'#f8ba81'}[s[5]]||'#c7d5ea';se('circle',{cx:x,cy:y,r:Math.max(.7,3.5-s[4]*.55),fill:color,opacity:active.has(s[0])?1:.8,'data-sky-star':s[0]});if(active.has(s[0]))se('text',{x:x+6,y:y-6,class:'ev-star-label'}).textContent=txt('EV_STAR_'+s[0],s[1]||s[0]);}
 for(const s of D.bodies){if(!visible(s))continue;const [x,y]=pos(s);se('circle',{cx:x,cy:y,r:Math.max(2,s[4]*5),class:'ev-sky-body'});se('text',{x:x+6,y:y-6,class:'ev-constellation-label'}).textContent=txt('EV_STAR_'+s[0],s[1]);}
 const santaLayer=se('g',{'data-santa-chart':''});
 const updateSanta=()=>{
  const x=santaSchedule();santaLayer.replaceChildren();if(!x)return;
  const route=D.winterBoard.santa.routes[x.route];if(!route||!route.ra.every((ra,i)=>onPage(page,ra,route.dec[i])))return;
  se('polyline',{points:route.ra.map((ra,i)=>xy(ra,route.dec[i]).join(',')).join(' '),class:'ev-santa-route',fill:'none','data-santa-route':x.route},santaLayer);
  if(x.active){const [cx,cy]=xy(x.ra,x.dec),m=se('g',{'data-santa-marker':'','transform':'translate('+cx+' '+cy+')'},santaLayer);se('circle',{r:5,class:'ev-santa-marker'},m);se('text',{x:9,y:-8,class:'ev-star-label'},m).textContent=t('EV_SANTA')}
 };
 updateSanta();santaTimer=setInterval(()=>{if(!host.closest('[hidden]'))updateSanta()},1000);
 const points=current.places.map((p,i)=>({i,p,xy:xy(p[0],p[1])})).filter(x=>onPage(page,x.p[0],x.p[1]));
 if(points.length===current.places.length&&points.length>1)se('polyline',{points:(current.join===2?[...points,points[0]]:points).map(p=>p.xy.join(',')).join(' '),class:'ev-target-line',fill:'none'});
 points.forEach(({xy:[x,y],i})=>{const g=se('g',{'data-event-point':i});se('circle',{cx:x,cy:y,r:9,class:'ev-target'},g);se('circle',{cx:x,cy:y,r:2.4,class:'ev-target-core'},g);se('text',{x:x+12,y:y+5,class:'ev-star-label'},g).textContent=current.places.length>1?String(i+1):t('EV_NAME_'+idx)});
 if(page.kind==='strip'){for(let delta=-45;delta<=45;delta+=15){const h=((pageCenter[page.id]+delta)/15+24)%24,[x]=xy(h*15,0);se('text',{x,y:685,class:'ev-constellation-label','text-anchor':'middle'}).textContent=h+'h'}}
 else for(let h=0;h<24;h+=6){const [x,y]=xy(h*15,page.id==='N'?41:-41);se('text',{x,y,class:'ev-constellation-label','text-anchor':'middle'}).textContent=h+'h'}
 el('p','',plot,fill('EV_PAGE_WINTER_HINT',t('EV_PAGE_WIN')));
 label(plot,'EV_HELP','p');label(plot,'EV_SCOPE_HELP','p');
 const grid=el('div','cw-link-grid',detail);D.objects.forEach((o,i)=>{const b=btn(grid,'EV_NAME_'+i,()=>{idx=i;setSkyPage('WIN');render()},'cw-link');b.dataset.winterObject=o.id;b.setAttribute('aria-pressed',String(i===idx))});
 label(detail,'EV_NAME_'+idx,'h3');label(detail,'EV_CAT_'+idx,'small');label(detail,'EV_DESC_'+idx,'p');label(detail,'EV_CLUE_'+idx,'p');
 const ways=[...new Set(current.places.flatMap(p=>p[2].split(' ').filter(Boolean)))];if(current.join>0)ways.push('J');
 const names={p1:'EV_HIGH',Ln:'EV_FILTER',J:'EV_JOIN'};
 row(detail,'EV_NEED',ways.length?ways.map(w=>t(names[w])).join(' + '):t('EV_LOW')+' · '+t('EV_VISIBLE'));
 const required=Math.max(0,...ways.map(w=>D.ways[w]||0));row(detail,'EV_FOUND_REQ',required?String(required):t('EV_1ST'));
 label(detail,'EV_POSITION','h4');current.places.forEach(([ra,dec],i)=>{const p=el('div','cw-data-row',detail);el('span','',p,(i+1)+'.');const h=Math.floor(ra/15),m=Math.floor((ra/15-h)*60),s=Math.round(((ra/15-h)*60-m)*60);el('strong','',p,h+'h '+m+'m '+s+'s · '+(dec>=0?'+':'')+dec.toFixed(4)+'°')});
 if(current.join>0){label(detail,'EV_JOIN_HINT','p');label(detail,current.join===1?'EV_ORDER_SEQ':'EV_ORDER_FREE','p')}else label(detail,'EV_FIND','p');
 label(detail,'EV_CHART_REWARD','p');const tools=panel(layout);label(tools,'EV_SCOPE_TOOLS','h3');for(const [key,w] of [['EV_HIGH','p1'],['EV_FILTER','Ln'],['EV_JOIN','J']])row(tools,key,D.ways[w]);label(tools,'EV_SCOPE_BONUS','p').textContent=fill('EV_SCOPE_BONUS',t('EV_CHART'));
}
function renderLights(){
 const layout=el('div','cw-layout ev-winter-lights',host),left=el('div','ev-hw-column',layout),right=panel(layout),intro=panel(left);
 label(intro,'EV_LIGHTS','h3');label(intro,'EV_LIGHT_INTRO','p');label(intro,'EV_LIGHT_TIME','p');row(intro,'EV_LIGHT_INITIAL',fmt(L.start));row(intro,'EV_LIGHT_ALL_LEVELS',L.ids.length*L.top);label(intro,'EV_LIGHT_MAX_RULE','p');
 row(intro,'EV_LIGHT_REWARD',t('EV_TITLE_LAMP'));label(intro,'EV_SIGHT_BONUS','p');label(intro,'EV_SKY_RULE','p');label(intro,'EV_LIGHT_MILESTONE','p');label(intro,'EV_AREA_BONUS','p');
 const extras=panel(left);label(extras,'EV_ELF','h3');L.elfCost.forEach((c,i)=>{const r=el('div','cw-data-row',extras);el('span','',r,'Lv '+(i+1));el('strong','',r,fmt(c)+' · '+L.elfEvery[i]+'s')});label(extras,'EV_ELF_DESC','p').textContent=fill('EV_ELF_DESC',L.elfEvery.join('/'));
 const snow=panel(left);label(snow,'EV_SNOW','h3');label(snow,'EV_SNOW_REQ','p');row(snow,'EV_BASE_COST',fmt(L.snowC));row(snow,'EV_SNOW_LIMIT',64);const sr=el('div','cw-data-row',snow);label(sr,'EV_SNOW_NEXT');const sn=el('select','',sr);for(let i=0;i<=64;i++){const op=el('option','',sn,String(i));op.value=i;op.selected=i===snowCount}sn.onchange=()=>{snowCount=Number(sn.value);render()};if(snowCount<64)row(snow,'EV_SNOW_PRICE',fmt(Math.floor(L.snowC*Math.pow(L.snowGrowth,snowCount)+.5)));
 label(right,'EV_LIGHTS','h3');
 const list=el('div','ev-winter-light-list',right);
 L.ids.forEach((id,i)=>{
  const b=btn(list,'EV_STRING_'+i,()=>{light=i;level=0;render()},'cw-link ev-winter-light-row');b.dataset.lightString=id;b.setAttribute('aria-pressed',String(i===light));delete b.dataset.i;b.replaceChildren();
  const info=el('span','',b);label(info,'EV_STRING_'+i,'b');label(info,'EV_AREA_'+L.area[i],'small');el('span','',b,'Lv 0–'+L.top);el('strong','',b,'+'+fmt(L.p[i])+'/s');el('strong','',b,fmt(L.c[i]));
  if(i!==light)return;
  const detail=el('div','late-detail ev-winter-light-detail',list);label(detail,i?'EV_PREVIOUS':'EV_1ST','p');
  const picker=el('div','cw-data-row',detail);label(picker,'EV_LEVEL');const select=el('select','',picker);select.setAttribute('aria-label',t('EV_LEVEL'));for(let j=0;j<=L.top;j++){const option=el('option','',select,String(j));option.value=j;option.selected=j===level}select.onchange=()=>{level=Number(select.value);render()};
  if(level<L.top)row(detail,'EV_PRICE',fmt(Math.floor(L.c[i]*Math.pow(L.growth,level)+.5)));
  const rate=L.p[i]*level*L.msAt.reduce((n,m,j)=>n*(level>=m?L.msMul[j]:1),1);row(detail,'EV_LIGHT',fmt(rate)+'/s');
 });
}
function fill(key,...args){return t(key).replace(/\{(\d+)\}/g,(_,i)=>args[i]??'')}
function renderOrnaments(){
 const W=D.winterBoard,layout=el('div','cw-layout',host),left=panel(layout),right=panel(layout);
 label(left,'EV_HUNT','h3');label(left,'EV_HUNT_12','p');label(left,'EV_HUNT_TOUCH','p');label(left,'EV_HUNT_LINK','p');label(left,'EV_HUNT_TIER','p');label(left,'EV_SKY_RULE','p');label(left,'EV_TREE_STAR','p');if(!W.daysOn)label(left,'EV_HUNT_ALL','p');
 const rewards=['EV_TREE_MORE','EV_TITLE_SEEK','EV_SNOW_GLOBE','EV_TITLE_GUIDE'];W.tierAt.forEach((n,i)=>{const r=el('div','cw-data-row',left);el('span','',r,n+' / 12');el('strong','',r,i===3?fill('EV_TREE_TIER4',t(rewards[i])):t(rewards[i]))});
 label(right,'EV_ORN_HINTS','h3');label(right,'EV_HUNT_HINT','p');
 const grid=el('div','cw-link-grid',right);D.objects.forEach((o,i)=>{const b=btn(grid,'EV_NAME_'+i,()=>{ornament=i;render()},'cw-link');b.dataset.ornamentId=o.id;b.setAttribute('aria-pressed',String(i===ornament))});
 label(right,'EV_NAME_'+ornament,'h3');label(right,'EV_ORN_HINT_'+ornament,'p');label(right,'EV_CAT_'+ornament,'small');
 const scope=btn(right,'EV_TELESCOPE',()=>{winterPanel='scope';remember('winter-panel',winterPanel);idx=ornament;setSkyPage('WIN');render()},'cw-link');scope.dataset.ornamentScope='';
}
function santaSchedule(now=Date.now()){
 const S=D.winterBoard.santa,epoch=Date.UTC(2026,S.epoch[0]-1,S.epoch[1],S.epoch[2]-9),seconds=(now-epoch)/1000,pass=Math.floor(seconds/S.period),phase=seconds-pass*S.period;
 if(pass<0)return {active:false,next:epoch,route:0};
 const jst=new Date(now+9*3600000),m=jst.getUTCMonth()+1,d=jst.getUTCDate(),w=D.winterBoard,inSeason=m===w.fromM&&d>=w.fromD||m===w.toM&&d<=w.toD;
 if(!inSeason)return null;
 const active=phase<S.dur,route=pass%4,next=epoch+(pass+1)*S.period*1000,end=epoch+(pass*S.period+S.dur)*1000;
 if(!active)return {active:false,route:(pass+1)%4,next,end};
 const R=S.routes[route];let remaining=Math.min(1,phase/S.dur)*R.total,i=0;while(i<R.seg.length-1&&remaining>R.seg[i]){remaining-=R.seg[i];i++}
 const u=Math.min(1,remaining/R.seg[i]);return {active,route,next,end,near:R.cons[i],ra:R.ra[i]+(R.ra[i+1]-R.ra[i])*u,dec:R.dec[i]+(R.dec[i+1]-R.dec[i])*u};
}
function renderSanta(){
 const W=D.winterBoard,S=W.santa,C=W.cal,layout=el('div','ev-winter-calendar',host),santa=panel(layout),calendar=panel(layout);
 label(santa,'EV_SANTA','h3');label(santa,'EV_SANTA_RULE','p');
 const live=el('div','late-detail',santa);live.dataset.santaSchedule='';
 const routes=[[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
 const routeName=r=>routes[r].map(i=>t('EV_SANTA_ROUTE_'+i)).join(' → ');
 const update=()=>{live.replaceChildren();const x=santaSchedule();if(!x){label(live,'EV_SANTA_OFFSEASON','p');return}const local=ms=>new Date(ms).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});if(x.active){el('p','',live,fill('EV_SANTA_ACTIVE',local(x.end)));el('p','',live,fill('EV_SANTA_NEAR',t('EV_SANTA_ROUTE_'+routes[x.route][x.near])));row(live,'EV_SLEIGH_ROUTE',routeName(x.route))}row(live,'EV_TIMER_NEXT',local(x.next))};
 update();santaTimer=setInterval(update,1000);
 row(santa,'EV_TITLE_REWARD',S.titleAt+' · '+t('EV_TITLE_SANTA'));row(santa,'EV_TITLE_REWARD',S.keepAt+' · '+t('EV_SANTA_MODEL'));
 label(calendar,'EV_CAL','h3');el('p','',calendar,fill('EV_CAL_RULE','1/3'));row(calendar,'EV_CAL_KEEP',t('EV_CAL'));label(calendar,'EV_CAL_REWARD','p');
 const grid=el('div','cw-link-grid ev-calendar-grid',calendar);
 const date=i=>{const d=new Date(Date.UTC(2026,C.fromM-1,C.fromD+i));return (d.getUTCMonth()+1)+'/'+d.getUTCDate()};
 C.kind.forEach((kind,i)=>{const b=btn(grid,'EV_CAL_PIC_'+i,()=>{calendarDay=i;render()},'cw-link');delete b.dataset.i;b.replaceChildren();el('small','',b,date(i));label(b,'EV_CAL_PIC_'+i,'b');const n=C.n[i];el('span','',b,fill('EV_CAL_REQ_'+kind,kind===5?t('EV_AREA_'+n):kind===6?n/(L.top*L.ids.length)*100:n));b.dataset.calendarDay=i;b.setAttribute('aria-pressed',String(i===calendarDay))});
}

function renderHalloween(){
 const H=D.halloween,format=(k,...args)=>t(k).replace(/\{(\d+)\}/g,(_,i)=>args[i]??'');
 const textRow=(p,name,value)=>{const r=el('div','cw-data-row',p);el('span','',r,name);el('strong','',r,value);return r};
 const candy=n=>'🍬'+fmt(n),date=(i)=>{const d=new Date(2026,H.fromM-1,H.fromD+i);return new Intl.DateTimeFormat({zh:'zh-CN',en:'en-GB',ja:'ja-JP',ko:'ko-KR'}[lang]??'en-GB',{month:'numeric',day:'numeric'}).format(d)};
 if(halloweenTab==='board'){
  // Recovered UI_EventBoard: missions/daily, road, parade/candy shop;
  // the blessing and haunted-universe lines span the full board.
  const board=el('div','late-three ev-hw-board',host);
  const [left,center,right]=[0,1,2].map(()=>el('div','ev-hw-column',board));
  const missions=panel(left);label(missions,'HW_MISSIONS','h3');
  const day=el('div','cw-data-row',missions);label(day,'HW_DAILY_DAY');const select=el('select','',day);select.setAttribute('aria-label',t('HW_DAILY_DAY'));
  H.misDays.forEach((_,i)=>{const op=el('option','',select,date(i));op.value=i;op.selected=i===halloweenDay});
  select.onchange=()=>{halloweenDay=Number(select.value);render()};
  H.misDays[halloweenDay].forEach(([kind,num,alt,altNum],i)=>{
   const r=el('div','cw-data-row',missions),p=el('span','',r,format('HW_MISSION_'+kind,num));if(alt>=0)el('small','ev-hw-alt',p,t('HW_MISSION_OR')+' '+format('HW_MISSION_'+alt,altNum));el('strong','',r,candy(H.misCandy[i]))
  });el('p','late-note',missions,format('HW_DAILY_TOTAL',H.misAll));
  const daily=panel(left);label(daily,'HW_DAILY','h3');label(daily,'HW_DAILY_CLOCK','p');
  const tiles=el('div','cw-link-grid ev-hw-daily-grid',daily);H.dailyBonus.forEach((n,i)=>{const tile=el('div','late-status',tiles);el('span','',tile,(i+1)+' '+t('HW_DAYS'));el('strong','',tile,candy(H.dailyBase+n))});
  const road=panel(center);label(road,'HW_ROAD','h3');label(road,'HW_ROAD_EXCLUDE','p');
  H.roadAt.forEach((n,i)=>{const kind=H.roadKind[i],arg=H.roadArg[i],r=textRow(road,candy(n),kind===1?candy(arg):kind===2?t('HW_TITLE_'+(arg-1001)):t('HW_MEMENTO'));r.dataset.halloweenRoad=i;});
  const parade=panel(right);label(parade,'HW_PARADE','h3');label(parade,'HW_PARADE_DESC','p');
  row(parade,'HW_PARADE_INTERVAL',H.paradeEvery/60+' '+t('minutes'));row(parade,'HW_PARADE_DURATION',H.paradeDur/60+' '+t('minutes'));row(parade,'HW_PAR_N',H.paradeN);row(parade,'HW_REWARD',candy(H.paradeCandy));row(parade,'HW_PAR_CAP',H.paradeDayCap);
  const shop=panel(right);label(shop,'HW_SHOP','h3');
  function shopItem(parent,i){const o=H.shop[i],line=el('div','cw-data-row',parent);line.dataset.halloweenShop=o.id;const text=el('span','',line);el('b','',text,t('HW_SHOP_'+i));el('small','ev-hw-alt',text,format('HW_SHOP_DESC_'+i,o.mul,o.sec/60));if(!o.sale)el('small','ev-hw-alt',text,t('HW_NOT_SOLD'));el('strong','',line,candy(o.cost))}
  // Actual OGEventBoard.shopIdx in the scene: 5, 4, 2, 3.
  [5,4,2,3].forEach(i=>shopItem(shop,i));
  const previous=el('details','late-transient-forecast',shop);label(previous,'HW_SHOP_LEGACY','summary');[0,1].forEach(i=>shopItem(previous,i));
  const effects=el('div','late-two ev-hw-footer',host),bless=panel(effects),haunt=panel(effects);
  label(bless,'HW_BLESS','h3');el('p','',bless,format('HW_BLESS_DESC',H.blessing));
  label(haunt,'HW_HAUNT','h3');el('p','',haunt,format('HW_HAUNT_DESC',H.hauntProd,H.hauntMinSec/60,H.hauntCandy,H.hauntPerDay));
 }else if(halloweenTab==='sky'){
  // Actual OGSeasonPanel groups: Hunt, Sky, Mementos.
  const layout=el('div','late-three ev-hw-board',host),hunt=panel(layout),sky=panel(layout),mem=panel(layout);
  label(hunt,'HW_HUNT','h3');row(hunt,'HW_HUNT',String(H.huntN));row(hunt,'HW_HUNT_CANDY',candy(H.candyHunt));row(hunt,'HW_REWARD',t('HW_LANTERN'));
  label(hunt,'HW_COMET','h3');row(hunt,'HW_COMET_CANDY',candy(H.candyComet));row(hunt,'HW_REWARD',t('HW_TITLE_0'));
  label(sky,'HW_SKY','h3');label(sky,'HW_SKY_RULE','p');
  H.page.forEach((o,i)=>{const r=textRow(sky,t('HW_OBJ_'+i),o.cat||'—');r.dataset.halloweenObject=o.id});
  row(sky,'HW_REWARD',t('HW_TITLE_1'));
  label(mem,'HW_MEMENTOS','h3');for(const [i,o] of H.titles.entries())textRow(mem,t('HW_TITLE_'+i),'');label(mem,'HW_MEMENTO','p');
 }else{
  // Recovered UI_FarmBoard: left cultivation/level path, right milestones/extra harvest.
  const layout=el('div','cw-layout ev-hw-board',host),left=el('div','ev-hw-column',layout),right=el('div','ev-hw-column',layout);
  const farm=panel(left);label(farm,'HW_FARM','h3');label(farm,'HW_FARM_PASSIVE','p');row(farm,'HW_PLOTS',H.farmPlots);label(farm,'HW_FIELD_LEVEL','h3');
  const grid=el('div','late-two ev-hw-farm-grid',farm);
  H.farmNames.forEach((_,i)=>{const r=el('div','cw-data-row',grid);r.dataset.halloweenCrop=i;const info=el('span','',r);el('b','',info,'Lv '+i+' · '+t('HW_CROP_'+i));el('small','ev-hw-alt',info,t('HW_CROP_RATE')+' '+fmt(H.farmRate*Math.pow(H.farmMul,i))+'/s');el('strong','',r,i?'🎃'+fmt(H.farmCost[i-1]):'—')});
  const milestone=panel(right);label(milestone,'HW_REWARD','h3');label(milestone,'HW_FARM_MILESTONE_NOTE','p');
  H.farmMsAt.forEach((n,i)=>textRow(milestone,'🎃'+fmt(n),[H.farmMsCandy[i]?candy(H.farmMsCandy[i]):'',H.farmMsTitle[i]?t('HW_TITLE_'+(H.farmMsTitle[i]-1001)):'',H.farmMsMemento[i]?t('HW_MEMENTO'):''].filter(Boolean).join(' · ')));
  const extra=panel(right);label(extra,'HW_FARM_EXTRA','h3');
  for(const [key,value] of [['HW_FARM_GHOST',H.farmWarpGhost],['HW_FARM_MISSION',H.farmWarpMission],['HW_FARM_ALL',H.farmWarpAll]])el('p','',extra,format(key,value/60));
  label(extra,'HW_ROAD_EXCLUDE','p');
 }
}

function render(){
 OGPageRoute.changed('events');
 if(santaTimer!==null){clearInterval(santaTimer);santaTimer=null}
 root.closest('#view-events').dataset.season=season;root.replaceChildren();const events=tabBar(root);
 for(const [id,key] of [['halloween','HW_TITLE'],['christmas','EV_CHRISTMAS']]){const b=btn(events,key,()=>{season=id;remember('season',id);render()});b.dataset.eventSeason=id;b.textContent='2026 '+t(key);delete b.dataset.i;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(season===id))}
 host=card(root,'01',season==='christmas'?'EV_CHRISTMAS':'HW_TITLE','event-console-panel');
 if(season==='christmas'){
  const panels=tabBar(host);
  for(const [id,key] of [['board','EV_BOARD'],['scope','EV_TELESCOPE']]){const b=btn(panels,key,()=>{winterPanel=id;remember('winter-panel',id);render()});b.dataset.winterPanel=id;b.setAttribute('aria-selected',String(winterPanel===id))}
  label(host,'EV_TIME','span','cw-reference');
  if(winterPanel==='scope'){renderSky();return}
  const tabs=tabBar(host);
  for(const [id,key] of [['lights','EV_LIGHTS'],['santa','EV_SANTA_CAL'],['ornaments','EV_ORNAMENTS']]){const b=btn(tabs,key,()=>{tab=id;remember('winter-tab',id);render()});b.dataset.eventTab=id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(id===tab))}
  label(host,'EV_LOCATION','span','cw-reference');
  if(tab==='ornaments')renderOrnaments();else if(tab==='santa')renderSanta();else renderLights();
 }else{
  const tabs=tabBar(host);
  for(const [id,key] of [['board','HW_BOARD'],['sky','HW_SKY'],['farm','HW_FARM']]){const b=btn(tabs,key,()=>{halloweenTab=id;remember('halloween-tab',id);render()});b.dataset.eventTab=id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(id===halloweenTab))}
  label(host,'HW_TIME','span','cw-reference');renderHalloween();
 }
}
const skyRouteNames={N:'northern-sky',AUT:'autumn',WIN:'winter',SPR:'spring',SUM:'summer',S:'southern-sky'};
const skyRouteIds=new Map(Object.entries(skyRouteNames).map(([id,name])=>[name,id]));
OGPageRoute.register('events','',{primary:true,
 read:()=>season==='halloween'?[season,halloweenTab]:winterPanel==='scope'?[season,'telescope',skyRouteNames[skyPage]]:[season,'board',tab],
 apply:parts=>{
  const [s,p,q]=parts;
  if(s==='halloween'&&parts.length<=2&&(!p||['board','sky','farm'].includes(p))){
   season=s;halloweenTab=p||'board';remember('halloween-tab',halloweenTab);
  }else if(s==='christmas'&&parts.length<=3&&(!p||['board','telescope'].includes(p))){
   if(p==='telescope'){if(q&&!skyRouteIds.has(q))return false;skyPage=q?skyRouteIds.get(q):'WIN';remember('sky-page',skyPage)}
   else{if(q&&!['lights','santa','ornaments'].includes(q))return false;tab=q||'lights';remember('winter-tab',tab)}
   season=s;winterPanel=p==='telescope'?'scope':'board';remember('winter-panel',winterPanel);
  }else return false;
  remember('season',season);render();return true;
 }});
document.addEventListener('og:language',render);render();
})();
