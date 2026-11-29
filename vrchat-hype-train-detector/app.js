/* Browser-only prototype. Authentication never reads or stores VRChat credentials. */
"use strict";
const API = "https://api.vrchat.cloud/api/1";
const $ = id => document.getElementById(id);
const defaults = {worlds:["wrld_005f92e8-140d-4e67-8d09-f64a3acfa333"], requestInterval:1, hypeInterval:1, roundInterval:30};
const state = {mode:"locked", settings:{...defaults}, trains:new Map(), run:null, auth:null, waitingForLogin:false, previewStarted:0};
try {
  const saved = JSON.parse(localStorage.getItem("hype-detector-settings") || "null");
  if (saved && Array.isArray(saved.worlds)) state.settings = {...defaults,...saved};
} catch {}
const sleep = (ms, signal) => new Promise((resolve,reject) => {
  if(signal?.aborted) return reject(new DOMException("Stopped","AbortError"));
  const finish = () => {signal?.removeEventListener("abort",abort);resolve()};
  const timer = setTimeout(finish,ms);
  function abort(){clearTimeout(timer);signal?.removeEventListener("abort",abort);reject(new DOMException("Stopped","AbortError"))}
  signal?.addEventListener("abort",abort,{once:true});
});
class ApiError extends Error {
  constructor(status,retryAfter){super("HTTP "+status);this.status=status;this.retryAfter=retryAfter}
}
async function request(path, signal) {
  const response = await fetch(API+path,{method:"GET",credentials:"include",headers:{Accept:"application/json"},cache:"no-store",redirect:"error",signal});
  if (!response.ok) {
    const retry = Number(response.headers.get("Retry-After")) || 60;
    throw new ApiError(response.status,retry);
  }
  return response.json();
}
function authStatus(text,kind="pending") {
  $("auth-status").dataset.state=kind;
  $("auth-status").lastElementChild.textContent=text;
}
function enter(mode,name) {
  state.mode=mode; $("app").inert=false; $("login-overlay").hidden=true;
  $("preview-banner").hidden=mode!=="preview";
  $("account-name").textContent=name; $("account-dot").classList.add("online");
  $("scan-status").textContent=mode==="preview"?"模拟数据":"已连接 · 等待开始";
  $("monitor").disabled=mode==="preview";
  $("notify").disabled=mode==="preview"; $("recheck").disabled=mode==="preview";
  render(); showTab("live"); $("monitor").focus();
}
async function verifySession() {
  if(state.auth) return;
  const controller=new AbortController();state.auth=controller;
  $("verify").disabled=true;authStatus("正在向官方 API 验证会话…");
  const timer=setTimeout(()=>controller.abort(),12000);
  try {
    const user=await request("/auth/user",controller.signal);
    if(state.auth!==controller)return;
    if(Array.isArray(user?.requiresTwoFactorAuth)) {
      authStatus("请先在 VRChat 官网完成双重认证。","error");return;
    }
    if(typeof user?.id!=="string" || !user.id.startsWith("usr_")) {
      authStatus("接口已响应，但未返回有效用户会话。","error");return;
    }
    state.waitingForLogin=false;
    enter("connected",typeof user.displayName==="string"?user.displayName:"VRChat 用户");
  } catch(error) {
    if(state.auth!==controller)return;
    authStatus(error.status===401?"未取得有效登录会话，请先完成官网登录。":
      error.status?"官方 API 返回 HTTP "+error.status+"。":
      error.name==="AbortError"?"验证超时，请检查网络。":"浏览器无法读取官方 API（可能为 CORS、Cookie 策略或网络限制）。","error");
  } finally {
    clearTimeout(timer);
    if(state.auth===controller){state.auth=null;$("verify").disabled=false}
  }
}
function lock(message="等待验证") {
  stopMonitor(); state.auth?.abort();state.auth=null;state.waitingForLogin=false;
  $("verify").disabled=false;state.mode="locked";state.trains.clear();
  $("app").inert=true;$("login-overlay").hidden=false;
  $("account-dot").classList.remove("online");$("account-name").textContent="未连接";
  authStatus(message,message==="等待验证"?"pending":"error");render();$("official-login").focus();
}
function showTab(tab) {
  for(const button of document.querySelectorAll(".tab"))button.classList.toggle("selected",button.dataset.tab===tab);
  $("live-panel").hidden=tab!=="live";$("settings-panel").hidden=tab!=="settings";
}
function loadSettings() {
  $("world-ids").value=state.settings.worlds.join("\n");
  $("request-interval").value=state.settings.requestInterval;
  $("hype-interval").value=state.settings.hypeInterval;
  $("round-interval").value=state.settings.roundInterval;
  updatePermission();
}
function saveSettings() {
  const worlds=[...new Set($("world-ids").value.split(/\s+/).filter(Boolean))];
  if(worlds.some(id=>!/^wrld_[0-9a-f-]{36}$/i.test(id))){
    $("settings-status").textContent="World ID 格式不正确。";return;
  }
  const number=(id,min,max)=>Math.min(max,Math.max(min,Number($(id).value)||min));
  state.settings={worlds,requestInterval:number("request-interval",1,60),hypeInterval:number("hype-interval",1,60),roundInterval:number("round-interval",5,3600)};
  try {localStorage.setItem("hype-detector-settings",JSON.stringify(state.settings))}catch{}
  stopMonitor();if(state.mode==="connected")state.trains.clear();
  $("settings-status").textContent="已保存；修改后请重新开始监控。";loadSettings();render();
}
function el(tag,cls,text){
  const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text);return node;
}
function countdown(train) {
  if(!Number.isFinite(train.deadline))return "—";
  const left=Math.max(0,Math.ceil((train.deadline-Date.now())/1000));
  return left===0?"Expired":Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
}
function updateStage(stage,train){
  const value=countdown(train);
  const expired=value==="Expired";
  stage.classList.toggle("expired",expired);
  stage.firstElementChild.hidden=expired;
  stage.lastElementChild.textContent=value;
  stage.title=!expired&&train.estimated?"预计截止时间":"";
}

// Canonical VRChat regions: us = West, use = East, jp, eu.
const regions = {
  us:{flag:"us",suffix:"W",label:"美国西部"},
  usw:{flag:"us",suffix:"W",label:"美国西部"},
  use:{flag:"us",suffix:"E",label:"美国东部"},
  jp:{flag:"jp",suffix:"",label:"日本"},
  eu:{flag:"eu",suffix:"",label:"欧洲"}
};
function regionBadge(code){
  const region=regions[String(code||"").toLowerCase()];
  const badge=el("span","region-badge");
  if(!region){badge.textContent=code||"—";return badge}
  badge.title=region.label;badge.setAttribute("aria-label",region.label);
  const flag=el("img","region-flag");
  flag.src="./assets/region-"+region.flag+".svg";flag.alt=region.label;
  badge.append(flag);
  if(region.suffix)badge.append(el("span","",region.suffix));
  return badge;
}
function nonnegative(value){
  if(value===null||value===undefined||value===""||typeof value==="boolean")return null;
  const n=Number(value);return Number.isFinite(n)&&n>=0?Math.floor(n):null;
}
// Legacy API supplies currentGiftCount/totalGiftGoal without levels.
// New levels are optional; absent progress is unknown, not zero.
function readProgress(raw){
  const count=nonnegative(raw.currentGiftCount);
  const goal=nonnegative(raw.totalGiftGoal);
  const levels=[...new Set([...(Array.isArray(raw.levels)?raw.levels.map(l=>nonnegative(l?.giftsNeededToUnlock)):[]),goal].filter(n=>n!==null&&n>0))].sort((a,b)=>a-b);
  return {count,goal,levels};
}
// Segment widths follow actual gift thresholds. Each segment has its own lock icon.
function segmentedProgress(train) {
  const track=el("div","segmented-track");
  const goal=Math.max(0,Number(train.goal)||0);
  const count=Math.max(0,Number(train.count)||0);
  const targets=[...new Set([...train.levels,goal].filter(n=>Number.isFinite(n)&&n>0&&n<=goal))].sort((a,b)=>a-b);
  track.setAttribute("role","progressbar");
  track.setAttribute("aria-label","列车进度");
  track.setAttribute("aria-valuemin","0");
  track.setAttribute("aria-valuemax",String(goal||1));
  if(train.count!==null&&train.goal!==null)track.setAttribute("aria-valuenow",String(Math.min(count,goal)));
  let previous=0;
  for(const target of targets.length?targets:[1]){
    const span=target-previous;
    const unlocked=goal>0&&train.count!==null&&count>=target;
    const segment=el("div","progress-segment"+(unlocked?" unlocked":""));
    segment.style.flexGrow=String(span);
    const fill=el("span","segment-fill");
    fill.style.width=(goal?Math.max(0,Math.min(1,(count-previous)/span))*100:0)+"%";
    segment.append(fill);
    const marker=el("span","level-lock");
    marker.title=goal?(train.count===null?"进度未知":unlocked?"已解锁":"未解锁")+" · 门槛 "+target:"等待目标";
    marker.setAttribute("aria-label",marker.title);
    // SVG path is fixed, not constructed from API text.
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("fill","none");
    svg.setAttribute("stroke","currentColor");
    svg.setAttribute("stroke-width","2");
    svg.setAttribute("stroke-linecap","round");
    svg.setAttribute("stroke-linejoin","round");
    svg.setAttribute("aria-hidden","true");
    const body=document.createElementNS(svg.namespaceURI,"rect");
    body.setAttribute("x","5");body.setAttribute("y","11");body.setAttribute("width","14");body.setAttribute("height","10");body.setAttribute("rx","2");
    const shackle=document.createElementNS(svg.namespaceURI,"path");
    shackle.setAttribute("d",unlocked?"M8 11V7a4 4 0 0 1 7.8-1.2":"M8 11V7a4 4 0 0 1 8 0v4");
    svg.append(body,shackle);marker.append(svg);segment.append(marker);track.append(segment);
    previous=target;
  }
  return track;
}
function render() {
  const trains=[...state.trains.values()];
  $("active-count").textContent=trains.filter(t=>t.phase==="current").length;
  $("potential-count").textContent=trains.filter(t=>t.phase==="potential").length;
  $("world-count").textContent=state.mode==="preview"?3:state.settings.worlds.length;
  $("total-count").textContent=trains.length;$("empty").hidden=trains.length>0;
  const list=$("train-list");list.replaceChildren();
  for(const train of trains){
    const card=el("article","train-card "+train.phase);
    const top=el("div","train-top"),title=el("h3","","");
    const titleText=train.name+" ("+(train.instanceName||train.instance)+")";
    if(state.mode==="connected"){
      const link=el("a","train-link",titleText);
      link.href="https://vrchat.com/home/launch?"+new URLSearchParams({worldId:train.worldId,instanceId:train.instance});
      link.target="_blank";link.rel="noopener noreferrer";link.title="打开实例";
      title.append(link);
    }else title.textContent=titleText;
    const stage=el("div","train-stage");
    stage.dataset.location=train.location;
    const phase=el("strong","stage-phase",train.phase==="current"?"进行中":"预热中");
    const time=el("span","countdown");
    stage.append(phase,time);updateStage(stage,train);
    top.append(title,stage);card.append(top);
    const meta=el("div","train-meta");
    const people=el("span","","👤"+train.users+"/"+train.capacity);people.title="实例人数 / 容量";
    meta.append(el("span","",train.type),people);
    if(train.queueEnabled===false){
      const queue=el("span","queue-info","👥❌");queue.title="无法排队";queue.setAttribute("aria-label","无法排队");meta.append(queue);
    }else if(train.queueEnabled===true&&nonnegative(train.queueSize)>0){
      const queue=el("span","queue-info","⏳"+train.queueSize);queue.title="排队人数";meta.append(queue);
    }
        meta.append(regionBadge(train.region));
    card.append(meta);
    const label=el("div","progress-label");label.append(el("strong","",(train.count??"—")+" / "+(train.goal??"—")));card.append(label);
    card.append(segmentedProgress(train));list.append(card);
  }
}
function observe(worldId,instance,detail) {
  const location=worldId+":"+instance,old=state.trains.get(location);
  if(!detail||typeof detail!=="object"||detail.error)return;
  const users=detail.userCount??detail.n_users;
  if(detail.active===false||detail.closedAt!=null||users===0){state.trains.delete(location);render();return}
  if(typeof users!=="number"||users<0||!("hypeTrain" in detail))return;
  const h=detail.hypeTrain;
  if(h!==null&&(typeof h!=="object"||Array.isArray(h)))return;
  const valid=t=>t&&typeof t==="object"&&!Array.isArray(t)&&Object.keys(t).length>0;
  const phase=valid(h?.current)?"current":valid(h?.potentialTrain)?"potential":null;
  if(!phase){
    if([h?.current,h?.potentialTrain].some(t=>t!=null&&(typeof t!=="object"||Array.isArray(t))))return;
    state.trains.delete(location);render();return;
  }
  const raw=phase==="current"?h.current:h.potentialTrain;
  const id=String(raw.hypeTrainId||raw.campaignId||"unknown");
  const {count,goal,levels}=readProgress(raw);
  const same=old?.id===id, changed=!same||old.phase!==phase;
  let deadline=Date.parse(raw.endDate),estimated=!Number.isFinite(deadline);
  if(estimated){
    if(same&&Number.isFinite(old.deadline)&&(!old.estimated||(old.count===count&&old.goal===goal))){deadline=old.deadline;estimated=old.estimated}
    else deadline=Date.now()+300000;
  }
  const train={location,worldId,instance,instanceName:detail.displayName||detail.name||instance,id,phase,name:detail.world?.name||worldId,type:detail.type==="group"?({"public":"群组公开","plus":"群组+","members":"群组成员"}[detail.groupAccessType]||"群组实例"):detail.type==="public"?"公开":detail.type||"实例",region:String(detail.region||"—").toUpperCase(),users,capacity:detail.capacity??"—",queueEnabled:detail.queueEnabled,queueSize:detail.queueSize,count,goal,deadline,estimated,levels};
  state.trains.set(location,train);render();
  if(changed)void notifyTrain(train);
}
let notificationRegistration=null;
function updatePermission(){
  $("notify-status").textContent=!("Notification" in window)?"当前浏览器不提供通知 API。":Notification.permission==="granted"?"已允许通知。":Notification.permission==="denied"?"通知已被浏览器拒绝。":"尚未授权。";
}
async function enableNotification(){
  if(state.mode!=="connected")return;
  try{
    if(!("Notification" in window))throw new Error("unsupported");
    const permission=await Notification.requestPermission();
    if(permission==="granted"&&"serviceWorker" in navigator&&location.protocol==="https:"){
      await navigator.serviceWorker.register("./sw.js");notificationRegistration=await navigator.serviceWorker.ready;
    }
    updatePermission();
  }catch{$("notify-status").textContent="此环境不支持系统通知或未获得权限。"}
}
async function notifyTrain(train){
  if(state.mode!=="connected"||!("Notification" in window)||Notification.permission!=="granted")return;
  const title=train.phase==="current"?"Hype Train 已开启":"Hype Train 预热中";
  const options={body:train.name+" · "+(train.count??"—")+"/"+(train.goal??"—"),tag:train.location+":"+train.id+":"+train.phase,data:{url:"https://vrchat.com/home/launch?"+new URLSearchParams({worldId:train.worldId,instanceId:train.instance})}};
  try{
    if(notificationRegistration)await notificationRegistration.showNotification(title,options);
    else if("serviceWorker" in navigator&&location.protocol==="https:"&&(notificationRegistration=await navigator.serviceWorker.getRegistration()))await notificationRegistration.showNotification(title,options);
    else {const n=new Notification(title,options);n.onclick=()=>{window.open(options.data.url,"_blank","noopener");n.close()}}
  }catch{}
}
/* A single serialized request scheduler, including active trains, avoids overlapping API calls.
   This prototype does not promise the desktop scanner's independent 0.5s/1s scheduling. */
async function runMonitor(controller){
  const signal=controller.signal;
  let nextRound=0, ordinary=[], nextRequest=0, lastWasActive=false;
  const nextHype=new Map();
  try{
    while(!signal.aborted){
      const now=Date.now();
      if(now>=nextRound&&ordinary.length===0){
        ordinary=state.settings.worlds.map(worldId=>({worldId,kind:"world"}));
        nextRound=now+state.settings.roundInterval*1000;
      }
      for(const location of nextHype.keys())if(!state.trains.has(location))nextHype.delete(location);
      const due=[...state.trains.values()].filter(t=>(nextHype.get(t.location)||0)<=now).sort((a,b)=>(nextHype.get(a.location)||0)-(nextHype.get(b.location)||0))[0];
      const chooseActive=due&&(!ordinary.length||!lastWasActive);
      let item=chooseActive?{kind:"instance",worldId:due.worldId,instance:due.instance,location:due.location,active:true}:ordinary.shift();
      if(!item){await sleep(200,signal);continue}
      if(item.kind==="instance"&&!item.active&&state.trains.has(item.location))continue;
      lastWasActive=Boolean(item.active);
      await sleep(Math.max(0,nextRequest-Date.now()),signal);
      nextRequest=Date.now()+state.settings.requestInterval*1000;
      try{
        if(item.kind==="world"){
          const world=await request("/worlds/"+encodeURIComponent(item.worldId),signal);
          if(signal.aborted)break;
          const seen=new Set();
          for(const entry of Array.isArray(world?.instances)?world.instances:[]){
            const instance=Array.isArray(entry)?entry[0]:entry?.instanceId, users=Array.isArray(entry)?entry[1]:entry?.userCount;
            const location=item.worldId+":"+instance;
            if(instance&&users>0&&!seen.has(location)){seen.add(location);ordinary.push({kind:"instance",worldId:item.worldId,instance,location})}
          }
          $("scan-status").textContent="扫描 "+(world?.name||item.worldId);
        }else{
          const detail=await request("/instances/"+encodeURIComponent(item.location),signal);
          if(signal.aborted)break;
          observe(item.worldId,item.instance,detail);
          if(state.trains.has(item.location))nextHype.set(item.location,Date.now()+state.settings.hypeInterval*1000);
        }
      }catch(error){
        if(signal.aborted)break;
        if(error.status===401){lock("登录会话已失效，请重新验证。");break}
        $("scan-status").textContent=error.status===429?"API 限流 · 退避等待":error.status?"API 错误 "+error.status:"浏览器无法访问 API，监控已停止";
        if(error.status===429){await sleep(Math.max(60000,error.retryAfter*1000),signal);continue}
        if(!error.status){break}
        if(item.active)nextHype.set(item.location,Date.now()+Math.max(5000,state.settings.hypeInterval*1000));
      }
    }
  }catch(error){if(!signal.aborted)$("scan-status").textContent="监控异常，已停止"}
  finally{if(state.run===controller){state.run=null;$("monitor").textContent="开始监控"}}
}
function stopMonitor(){
  if(state.run){state.run.abort();state.run=null;$("monitor").textContent="开始监控";$("scan-status").textContent="监控已停止"}
}
function toggleMonitor(){
  if(state.mode!=="connected")return;
  if(state.run){stopMonitor();return}
  if(!state.settings.worlds.length){showTab("settings");$("settings-status").textContent="请添加监控世界。";return}
  state.run=new AbortController();$("monitor").textContent="停止监控";$("scan-status").textContent="监控运行中";void runMonitor(state.run);
}
function preview(){
  state.auth?.abort();state.auth=null;$("verify").disabled=false;state.waitingForLogin=false;stopMonitor();state.trains.clear();state.previewStarted=Date.now();
  const examples=[["Aurora Lounge","current",24,30,330],["Midnight Station","potential",3,10,110],["Starlight Café","current",42,60,0]];
  examples.forEach(([name,phase,count,goal,seconds],i)=>{
    const location="demo:"+i;state.trains.set(location,{location,name,phase,instance:"test",type:"群组公开",region:["jp","us","use"][i],users:18+i*7,capacity:40,queueEnabled:i===1,queueSize:0,count,goal,levels:[10,20,30,60].filter(x=>x<=goal),deadline:Date.now()+seconds*1000,estimated:false});
  });
  enter("preview","演示模式");
}
$("official-login").addEventListener("click",()=>{state.waitingForLogin=true;authStatus("完成官网登录后，返回此页自动检查。")});
window.addEventListener("focus",()=>{if(state.mode==="locked"&&state.waitingForLogin){state.waitingForLogin=false;void verifySession()}});
$("verify").onclick=verifySession;$("preview").onclick=preview;$("disconnect").onclick=()=>lock();$("exit-preview").onclick=()=>lock();
$("recheck").onclick=()=>{lock();void verifySession()};$("monitor").onclick=toggleMonitor;$("notify").onclick=enableNotification;$("save-settings").onclick=saveSettings;
for(const button of document.querySelectorAll(".tab"))button.onclick=()=>showTab(button.dataset.tab);
setInterval(()=>{
  if(state.mode==="preview"){
    const seconds=Math.floor((Date.now()-state.previewStarted)/1000);
    if(seconds%4===0&&seconds>0){for(const t of state.trains.values())t.count=Math.min(t.goal,t.count+1);render()}
  }
  for(const node of document.querySelectorAll(".train-stage")){const train=state.trains.get(node.dataset.location);if(train)updateStage(node,train)}
},1000);
loadSettings();render();
if(new URLSearchParams(location.search).get("preview")==="1")preview();else $("official-login").focus();
