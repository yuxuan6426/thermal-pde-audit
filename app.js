"use strict";
const navText={zh:{switch:"EN",theme:"深色",light:"浅色"},en:{switch:"中文",theme:"Dark",light:"Light"}};
const c=window.COURSE, all=window.ENTRIES;
const $=id=>document.getElementById(id);
const loc=new URL(location.href);
let en=loc.searchParams.get("lang")==="en", dark=loc.searchParams.has("theme")?loc.searchParams.get("theme")==="dark":matchMedia("(prefers-color-scheme:dark)").matches;
const t=(zh,eng)=>en?eng:zh, pair=a=>a[Number(en)];
const msg=(id,text)=>$(id).textContent=text;
const add=(parent,tag,text,cls)=>{
 const el=document.createElement(tag);
 el.textContent=text;
 if(cls)el.className=cls;
 parent.appendChild(el);
 return el;
};
const toggle=(button,yes)=>button.setAttribute("aria-pressed",String(yes));
const norm=s=>s.normalize("NFKC").toLowerCase().replace(/[\s·–—-]/gu,"");
let selected=all.find(x=>x.id===loc.searchParams.get("id"))||all.find(x=>x.id===c.first)||all[0],mode="question";
function sync(){
 loc.searchParams.set("lang",en?"en":"zh");
 loc.searchParams.set("theme",dark?"dark":"light");
 if(selected)loc.searchParams.set("id",selected.id);
 else loc.searchParams.delete("id");
 loc.hash=location.hash;
 if(location.protocol!=="file:")history.replaceState(null,"",loc);
}
function link(el,url,label){
 el.href=url;el.textContent=label;
}
function prompt(item,cmd){
 const intent=c.drill?(mode==="question"?
 t("只返回题面、题图路径、题号和题源。保留原条件，等我作答后再给提示或解答。","Return only the problem, figure paths, ID and source. Preserve the given conditions. Wait for my attempt before giving hints or solutions."):
 t("只解释选定的"+pair(c.views[mode])+"，标明题源及 answer.origin。","Explain only the requested view ("+pair(c.views[mode])+"). Cite the source and answer.origin.")):
 pair(item.request);
 return t("使用 "+c.repo+" 的本地副本。先读 AGENTS.md，保留已有改动。在仓库根目录运行 "+cmd+"。"+intent+"附上实测命令和出处。"+c.guard[0]+" 执行失败就报告原因。",
 "Use a local checkout of "+c.repo+". Read AGENTS.md and preserve existing changes. From the root run "+cmd+". "+intent+" Cite the command and sources. "+c.guard[1]+" Report any failure.");
}
function pick(){
 msg("confirmation","");
 const panel=$("selection"), methods=$("methods");
 panel.replaceChildren();methods.replaceChildren();
 const none=!selected;
 for(const id of ["copy","prompt-copy"])$(id).disabled=none;
 $("visit").hidden=none;
 if(none){
  add(panel,"b",t("没有找到匹配内容","No matching results"));
  msg("note",t("试试更短的关键词，或清除搜索框。","Shorten or clear the search term."));
  msg("example","—");msg("prompt","—");return;
 }
 const x=selected;
 add(panel,"span",x.id,"tag");
 add(panel,"b",t(x.title,x.en));
 add(panel,"p",c.drill?x.source.section+" · "+x.source.page:pair(x.evidence));
 if(c.drill){
  for(const view of ["question",...x.methods]){
   const b=add(methods,"button",pair(c.views[view]));
   toggle(b,view===mode);
   b.onclick=()=>{mode=view;pick();methods.querySelector('[aria-pressed="true"]').focus({preventScroll:true})};
  }
 }
 const cmd=c.drill?"node cli.mjs show "+x.id+(mode==="question"?"":" "+mode):x.command;
 const note=c.drill?(mode==="question"?t("先独立作答。此命令只取题面和出处。","Try it first. This command retrieves the prompt and source only."):t("这条命令包含所选解答。","This command includes the selected answer.")):pair(x.expected);
 msg("note",note);
 link($("visit"),c.drill?"../?q="+encodeURIComponent(x.id):x.url,c.drill?t("打开练习题 ↗","Open exercise ↗"):t("查看源文件 ↗","Inspect source ↗"));
 msg("example",cmd);msg("prompt",prompt(x,cmd));
}
function find(reset){
 const terms=$("lookup").value.trim().split(/\s+/u).map(norm).filter(Boolean);
 const matches=all.filter(x=>{
  const text=norm([x.id,x.title,x.en,...(x.tags||[]),x.chapter,x.source?.section,x.path].join("|"));
  return terms.every(k=>text.includes(k));
 });
 const exact=matches.find(x=>x.id.toLowerCase()===$("lookup").value.trim().toLowerCase());
 if(exact)selected=exact;
 else if(reset||!matches.includes(selected))selected=matches[0];
 if(reset)mode="question";
 msg("hits",matches.length+" / "+all.length);
 const block=$("items");
 block.replaceChildren();
 for(const x of matches){
  const b=add(block,"button","");
  add(b,"span",x.id,"tag");add(b,"span",t(x.title,x.en));
  toggle(b,x===selected);
  b.onclick=()=>{
   selected=x;mode="question";
   for(const other of block.children)toggle(other,other===b);
   pick();sync();
  };
 }
 const chosen=block.querySelector('[aria-pressed="true"]');
 if(chosen)block.scrollTop=Math.max(0,chosen.offsetTop-block.firstElementChild.offsetTop-50);
 pick();
}
const furnace=window.PRODUCT_DATA;
let trial=1, asError=false;
function heatModel(kind,n,m){
 const input={...furnace.inputs[kind],spatial_points:n,time_steps:m};
 const {thermal_diffusivity_m2_s:alpha,length_m:L,duration_s:duration,initial_amplitude_k:A}=input;
 const dx=L/(n+1), factor=alpha*duration/(dx*dx), least=Math.ceil(factor/0.5);
 const valid=Number.isInteger(m)&&m>=1&&m<=2048, r=valid?factor/m:null;
 const stable=valid&&r<=0.5+1e-15;
 const xs=Array.from({length:n+2},(_,i)=>dx*i);
 const wave=(i,k)=>i===0||i===k?0:A*Math.sin(Math.PI*i/k);
 const decay=Math.exp(-alpha*duration*(Math.PI/L)**2);
 const initial=xs.map((_,i)=>wave(i,n+1)), exact=initial.map(y=>y*decay);
 const state={input,valid,r,least,dx,stable,initial,exact,decay,xs,alpha,duration,n,m,factor};
 if(!stable)return state;
 let u=initial.slice(), temp=new Array(n+2).fill(0);
 for(let j=0;j<m;j++){
   for(let i=1;i<=n;i++)temp[i]=u[i]+r*(u[i+1]-2*u[i]+u[i-1]);
   [u,temp]=[temp,u];
 }
 const diff=u.map((x,i)=>Math.abs(x-exact[i]));
 return {...state,field:u,diff,max:Math.max(...diff),l2:Math.hypot(...diff)/Math.hypot(...exact)};
}
function heatChart(z) {
 const svg=$("chart");svg.replaceChildren();
 const narrow=svg.clientWidth<440;
 const W=narrow?334:518,H=narrow?237:273,left=42,right=W-19,top=32,bottom=H-42;
 svg.setAttribute("viewBox","0 0 "+W+" "+H);
 svg.style.fontSize=narrow?"13px":"15px";
 function draw(type,attrs,text){
   const el=document.createElementNS("http://www.w3.org/2000/svg",type);
   for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);
   if(text!==undefined)el.textContent=text;
   svg.append(el);return el;
 }
 const X=s=>left+(right-left)*s;
 const err=asError&&z.stable;
 const scale=err?Math.pow(10,Math.floor(Math.log10(z.max))):1;
 const max=err?Math.ceil(z.max/scale*2)/2:100;
 const Y=y=>bottom-(bottom-top)*y/(max*scale);
 const label=(x,y,v,pos="middle")=>draw('text',{x,y,fill:'currentColor','text-anchor':pos},v);
 const horiz=y=>draw('path',{d:'M'+left+' '+y+'H'+right,stroke:'var(--line)'});
 const unit=err?t('绝对误差','Abs. error')+' / '+scale.toExponential(0)+' K':t('温升','Rise')+' / K';
 label(left,17,unit,"start");
 label(right,17,"t = "+z.duration+" s","end");
 for(let j=0;j<=4;j++){
   const v=max*j/4,y=Y(v*scale);
   horiz(y);
   if(!err||j%2===0)label(left-7,y+5,String(v),"end");
 }
 for(const mm of [0,2,4,6,8,10]){
  const x=X(mm/10);
  draw("path",{d:"M"+x+" "+top+"V"+bottom,stroke:"var(--line)","stroke-dasharray":"2 5"});
  label(x,bottom+17,mm);
 }
 label((left+right)/2,H-3,"x / mm");
 function curve(samples,color,dashed=false){
   const d=samples.map((v,i)=>(i?"L":"M")+X(i/(samples.length-1)).toFixed(3)+" "+Y(v).toFixed(3)).join(" ");
   draw("path",{d,fill:"none",stroke:color,"stroke-width":dashed?1.7:2.6,"stroke-dasharray":dashed?"5 5":"none"});
 }
 const wave=Array.from({length:171},(_,i)=>100*Math.sin(Math.PI*i/170));
 if(!err){curve(wave,'var(--quiet)',true);curve(wave.map(y=>y*z.decay),'var(--accent)')}
 if(z.stable){
   if(err)curve(z.diff,'var(--accent)');
   const values=err?z.diff:z.field;
   values.forEach((y,i)=>{
     const dot=draw('circle',{cx:X(i/(z.n+1)),cy:Y(y),r:z.n>64?1.4:z.n>32?1.95:3.15,fill:'var(--paper)',stroke:'var(--ink)','stroke-width':z.n>64?1.2:1.6});
     const desc=document.createElementNS(svg.namespaceURI,'title');
     desc.textContent=(1000*z.xs[i]).toFixed(3)+" mm · "+y.toPrecision(7)+" K";dot.append(desc);
   });
 }
 const key=$("key");key.replaceChildren();
 if(!err){
   add(key,'span',t('初始温升','Initial'));
   add(key,'span',t('解析解','Exact'),'exact');
 }
 if(z.stable)add(key,"span",err?t("各点绝对误差","Pointwise absolute error"):t("显式差分","Explicit FD"),"sample");
 else add(key,"span",t("已暂停差分计算","FD paused"),"wrong");
 msg("what",err?t("误差放大图","Error close-up"):t("沿棒温升","Rod profile"));
 msg("plotdesc",z.stable?t("最大温差 ","Maximum error ")+z.max.toPrecision(5)+" K":t("当前只显示初始温升和解析解。","Initial and exact fields only."));
 toggle($("fieldMode"),!err);toggle($("errorMode"),err);
 $("errorMode").disabled=!z.stable;
}
function heatDownload(name,body,type){
 const blob=new Blob([body],{type:type+";charset=utf-8"});
 const a=document.createElement("a"),url=URL.createObjectURL(blob);
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function heatUpdate(){
 const z=heatModel(trial,Number($("points").value),$("steps").valueAsNumber);
 heatChart(z);
 const fmt=v=>v.toExponential(3);
 const reset=z.valid&&z.m===z.least;
 $("status").classList.toggle("alert",!z.stable);
 msg("ratio",z.valid?z.r.toFixed(5):"—");
 msg("rel",z.stable?fmt(z.l2):"—");
 msg("maxval",z.stable?fmt(z.max)+" K":"—");
 msg("constant","α = "+z.alpha.toExponential()+" m²/s · Δx = "+(z.dx*1000).toFixed(4)+" mm");
 msg("derived",t("现在有 "+z.n+" 个内部点，步数下限为 ","For "+z.n+" interior points the minimum is ")+"⌈2αt / Δx²⌉ = ⌈"+Number((z.factor*2).toFixed(6))+"⌉ = "+z.least+t(" 步。"," steps."));
 msg("verdict",!z.valid?t("请填 1 到 2048 之间的整数。","Enter an integer from 1 to 2048."):z.stable?t("可以计算，稳定比不超过 0.5。","Stable at this resolution. The ratio stays within 0.5."):t("时间步太大，已暂停差分计算。","Time step too large. Finite differences paused."));
 msg("why",t("这组网格至少需要 "+z.least+" 步。","This grid needs at least "+z.least+" steps. ")+(z.stable?t("两条曲线靠得很近，切到“误差”能看出差别。","Select Error to see the gap between the two curves."):t("保留当前输入，可用建议步数重算。","The input is unchanged. Use the minimum to retry.")));
 msg("minimum",reset?t("已取下限","At minimum"):t("用 "+z.least+" 步重算","Use "+z.least+" steps"));
 $("minimum").disabled=reset;
 $("minimum").onclick=()=>{$("steps").value=String(z.least);heatUpdate()};
 for(const id of ["standard","minimal"]){
   const d=Number(id==="standard");
   toggle($(id),d===trial);
   $(id).onclick=()=>heatPreset(d);
 }
 for(const id of ["parameters","again","copyrun"])$(id).disabled=!z.valid;
 $("csv").disabled=!z.stable;
 const name="heat-"+(trial?"standard":"short")+"-"+z.n+"x"+z.m;
 const command="python -m thermal_pde_audit.cli baseline --input "+name+".json";
 msg("runline",z.valid?command:t("请先修正步数。","Enter a valid step count first."));
 msg("cmdhint",z.valid?t("命令使用你刚下载的 "+name+".json。","This command uses the downloaded "+name+".json."):t("步数超出页面范围。","Step count outside the demo range."));
 msg("expected",z.stable?"L₂ ≈ "+fmt(z.l2)+" · "+t("最大误差 ","Max. ")+fmt(z.max)+" K":z.valid?"FINITE_DIFFERENCE_UNSTABLE · M ≥ "+z.least:"—");
 $("copyrun").onclick=()=>take(command);
 $("parameters").onclick=$("again").onclick=()=>heatDownload(name+".json",JSON.stringify(z.input,null,2)+"\n","application/json");
 $("csv").onclick=()=>{
   const rows=z.xs.map((x,i)=>[x,z.initial[i],z.exact[i],z.field[i],z.diff[i]].join(","));
   heatDownload(name+".csv",["x_m,initial_rise_k,analytic_k,classical_k,absolute_error_k",...rows,""].join("\n"),"text/csv");
 };
}
function heatPreset(kind,n=furnace.inputs[kind].spatial_points) {
 trial=kind;asError=false;
 $("points").value=String(n);$("steps").value=String(furnace.inputs[kind].time_steps);heatUpdate();
}
function traceView() {
 const rows=furnace.rows, i=Number($("probe").value)-1;
 const diffs=rows.map(row=>Math.abs(row[3]-row[4]));
 const largest=Math.max(...diffs);
 const bars=$("bars");bars.replaceChildren();
 diffs.forEach((value,j)=>{
   const el=add(bars,"i","",j===i?"on":"");
   el.style.height=(100*value/largest)+"%";
 });
 const [x,analytic,,cpu,gpu]=rows[i];
 msg("pointNo",t("第 "+(i+1)+" / 32 点","Point "+(i+1)+" / 32"));
 msg("xread","x = "+(x*1000).toFixed(4)+" mm");
 const table=$("traceData");table.replaceChildren();
 for (const [key,value] of [[t("解析解","Exact"),analytic],["UnitaryLab · CPU",cpu],["UnitaryLab · GPU",gpu]]){
   const line=add(table,"div","");
   add(line,"dt",key);add(line,"dd",value.toFixed(7)+" K");
 }
 msg("gap",diffs[i].toFixed(8)+" K");
 msg("distance",t("同一点的 GPU 温升与解析解相差 ","At this point the GPU result differs from the exact solution by ")+Math.abs(gpu-analytic).toFixed(7)+" K"+t("。","."));
 $("peak").onclick=()=>{$("probe").value=String(diffs.indexOf(largest)+1);traceView()};
}
function product(){
 $("probe").oninput=traceView;
 $("challenge").onclick=()=>{heatPreset(1,64);$("plot").scrollIntoView({block:"start"})};
 $("steps").oninput=heatUpdate;
 $("points").onchange=heatUpdate;
 $("fieldMode").onclick=()=>{asError=false;heatUpdate()};
 $("errorMode").onclick=()=>{asError=true;heatUpdate()};
 traceView();heatUpdate();
}
new ResizeObserver(()=>{if(document.body.dataset.ready)heatUpdate()}).observe($("plot"));

function render(){
 document.documentElement.lang=en?"en":"zh-CN";
 document.documentElement.dataset.theme=dark?"dark":"light";
 document.title=c.name+" · "+pair(c.title);
 const nav=navText[en?"en":"zh"];
 msg("language",nav.switch);msg("theme",dark?nav.light:nav.theme);
 toggle($("theme"),dark);
 msg("runtime",c.runtime);
 msg("heading",pair(c.heading)); msg("introSearch",pair(c.search));
 $("lookup").placeholder=pair(c.placeholder);
 msg("source-title",pair(c.sourceTitle));msg("source",pair(c.source));
 msg("limits",pair(c.limits));msg("rights",pair(c.rights));
 link($("docs"),c.docs[Number(en)],t("使用手册 ↗","User guide ↗"));
 link($("maintain"),c.maintain,t("维护说明 ↗","Maintenance ↗"));
 $("assets").replaceChildren();
 for(const [name,url] of c.assets)link(add($("assets"),"a",name),url,name);
 for(const el of document.querySelectorAll("[data-label]")){
   el.setAttribute("aria-label",pair(el.dataset.label.split("|")));
 }
 if(typeof product==="function")product();
 find(false);
 document.body.dataset.ready="true";
}
let notification;
async function take(text){
 try{
   await navigator.clipboard.writeText(text);
   msg("notice",t("已复制","Copied"));
   $("notice").hidden=false;
   clearTimeout(notification);
   notification=setTimeout(()=>$("notice").hidden=true,2400);
 }catch{
   const manual=add(document.body,"dialog","","manual");
   const field=add(manual,"textarea",text);
   field.value=text;
   const done=add(manual,"button",t("完成","Done"));
   done.onclick=()=>manual.close();
   manual.onclose=()=>manual.remove();
   manual.showModal();field.focus();field.select();
 }
}
function chooseTask(id,scroll=true){
 $("lookup").value=id;find(true);sync();
 if(scroll)$("find").scrollIntoView();
}
for(const button of document.querySelectorAll("[data-task]"))button.onclick=()=>chooseTask(button.dataset.task);
for(const button of document.querySelectorAll("[data-prompt]"))button.onclick=()=>{
 const x=all.find(a=>a.id===button.dataset.prompt);
 if(!x)return;
 const command=c.drill?"node cli.mjs show "+x.id:x.command;
 const prev=mode;mode="question";
 const text=prompt(x,command);mode=prev;
 take(text);
};
$("lookup").oninput=()=>{find(true);sync()};
$("copy").onclick=()=>take($("example").textContent);
$("prompt-copy").onclick=()=>take($("prompt").textContent);
$("language").onclick=()=>{en=!en;render();sync()};
$("theme").onclick=()=>{dark=!dark;render();sync()};
render();
