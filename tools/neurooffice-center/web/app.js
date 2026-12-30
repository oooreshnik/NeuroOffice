"use strict";
const $=x=>document.getElementById(x), view=$("view"), tabs=[["home","⌂","Обзор"],["stories","▤","Сценарии"],["episodes","▶","Серии"],["bible","◇","Визуальная библия"],["cast","◉","Персонажи"],["motion","✦","Анимации"],["lottie","◈","Lottie"],["audio","♫","Звук и озвучка"],["qa","✓","Сборка и QA"],["youtube","▶","YouTube"],["context","≋","Контекст"]];
let data={},cur="home",query="",filter="all",ytCache=null;const root="/repo/",center="/center/";
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=String(text);return e}
function add(parent,...kids){kids.filter(Boolean).forEach(k=>parent.append(k));return parent}
function link(path,kind="repo",label="Источник"){const a=el("a","",label);a.href=(kind==="center"?center:root)+path.split("/").map(encodeURIComponent).join("/");a.target="_blank";a.rel="noopener";return a}
function button(text,fn){const b=el("button","button",text);b.type="button";b.addEventListener("click",fn);return b}
function badge(text,t=""){return el("span","badge "+t,text)}
function source(path,kind="repo"){return add(el("div","source"),link(path,kind,path))}
function image(path,kind="repo",cls="cover"){if(!path)return null;const img=el("img",cls);img.src=(kind==="center"?center:root)+path.split("/").map(encodeURIComponent).join("/");img.loading="lazy";img.alt="Визуальный материал";img.addEventListener("error",()=>{img.replaceWith(el("div","empty","Превью недоступно"))});return img}
function title(big,desc){add(view,el("div","eyebrow","НЕЙРООФИС / ЦЕНТР"),el("h1","",big),el("p","pageIntro",desc))}
function showDetail(name,...nodes){const d=$("detail");$("detail-content").replaceChildren(el("h2","",name),...nodes.filter(Boolean));d.showModal()}
function formatStatus(s){return {canon:"Канон",draft:"Черновик",proposed:"Предложено",approved:"Одобрено",ready:"Готовый клип",prototype:"Прототип",animated:"Риг существует",static:"Статичные слои",reference:"Референс",unknown:"Неизвестно"}[s]||String(s||"Не подтверждено")}
function type(s){return ["canon","ready","approved","animated","pass"].includes(s)?"good":["prototype","proposed","static","reference","unknown","warn"].includes(s)?"warn":s==="fail"?"bad":""}
function card(...nodes){return add(el("article","card"),...nodes)}
function grid(items){return add(el("div","grid"),...items)}
function empty(str){return el("div","empty",str)}
function metric(n,label,tab){const b=add(el("button","metric"),el("strong","",n),el("span","",label));b.onclick=()=>go(tab);return b}
function toolbar(opts,change){const box=el("div","toolbar"),input=el("input"),sel=el("select");input.placeholder="Поиск…";input.value=query;input.setAttribute("aria-label","Поиск");for(const [id,label] of opts){const opt=el("option","",label);opt.value=id;sel.append(opt)}sel.value=filter;sel.setAttribute("aria-label","Фильтр");input.oninput=()=>{query=input.value;change()};sel.onchange=()=>{filter=sel.value;change()};add(box,input,sel);view.append(box)}
function matching(x){return !query||JSON.stringify(x).toLowerCase().includes(query.toLowerCase())}
const allExt=(...groups)=>groups.flatMap(g=>data.extensions?.[g]||[]);
const manifest=(group)=>allExt(group).find(x=>Array.isArray(x.data?.characters));
function moveList(){return ["robots","humans"].flatMap(g=>{const m=manifest(g);return (m?.data?.characters||[]).map(c=>({...c,folder:m.path.replace(/\/[^/]+$/,"")}))})}
function countClip(status){return moveList().flatMap(c=>c.clips||[]).filter(c=>c.status===status).length}
function home(){const hero=el("div","hero");add(hero,add(el("div"),el("div","eyebrow","ЕДИНЫЙ ЦЕНТР / ОФЛАЙН"),el("h1","","Мультсериал становится системой."),el("p","","От сценария до готового кадра. Все материалы привязаны к текущему локальному checkout; данные не редактируются и не публикуются из интерфейса."),button("Открыть сценарную мастерскую →",()=>go("stories"))),image("branding/banner.jpg","repo",""));view.append(hero);add(view,add(el("div","counts"),metric(data.stories.length,"Сценариев в подборке","stories"),metric(data.episodes.length,"Серий в каталоге","episodes"),metric(data.cast.length,"Персонажей в реестре","cast"),metric(countClip("ready"),"Готовых клипов в манифестах","motion")),el("h2","subhead","Производственный контур"),grid([["Сценарий","13 вариантов из Writers Room, редакционные версии и решения.","stories"],["Визуальная библия","Канон, характеры, образы и референсы.","bible"],["Анимационная библиотека","Риги, проверенные клипы, прототипы и ограничения.","motion"],["Звук","Голосовой каст, каталог оригинальных аудио и права.","audio"],["Контекст","Сокращённые манифесты, стадии и пилотные проверки.","context"],["Сборка и QA","Доступные артефакты и отчёты без запуска рендера.","qa"]].map(([t,s,n])=>card(el("h3","",t),el("p","",s),button("Открыть →",()=>go(n))))));}
function stories(){title("Сценарная мастерская","13 карточек из scripts-13. Оригинальные JSON и Markdown остаются источником версий. Статус взят из записи origin, не предполагает утверждения.");const place=el("div");toolbar([["all","Все подборки"],["Офис","Офис"],["Сквозь века","Сквозь века"],["Ностальгия","Ностальгия"]],draw);view.append(place);function draw(){const arr=data.stories.filter(s=>matching(s)&&(filter==="all"||s.category===filter));place.replaceChildren(el("div","statusline",arr.length+" из "+data.stories.length+" сценариев"),arr.length?grid(arr.map(s=>card(add(el("div","meta"),badge("№ "+s.number),badge(s.category),badge(formatStatus(s.status),type(s.status))),el("h3","",s.title),el("p","",s.hook||s.setup),el("div","small",(s.characters||[]).join(" · ")+" / "+(s.duration||"—")+" с"),button("Читать сценарий",()=>showDetail(s.title,add(el("div","meta"),badge(s.category),badge(formatStatus(s.status),type(s.status)),badge("Версия "+(s.version||"—"))),el("h3","","Завязка"),el("p","",s.setup),el("h3","","Сцены"),...((s.beats||[]).map((b,i)=>el("p","",(i+1)+". "+b))),el("h3","","Панчлайн"),el("p","",s.punchline),el("h3","","Полный документ"),el("pre","",s.text||"Нет Markdown"),source(s.source),source(s.script))),source(s.script)))):empty("По этим условиям ничего не найдено."))}draw()}
function episodes(){title("Каталог серий","Существующие мастера из episodes/. Публикация показывается как последний статус из editorial/REELS.md; это не текущая проверка площадок.");const place=el("div");toolbar([["all","Все серии"],["master","Есть мастер"],["unknown","Статус публикации не подтверждён"]],draw);view.append(place);function draw(){const arr=data.episodes.filter(s=>matching(s)&&(filter==="all"||filter==="master"&&s.video||filter==="unknown"&&s.publication.startsWith("Нет")));place.replaceChildren(arr.length?grid(arr.map(e=>card(image(e.cover),add(el("div","meta"),badge(e.status,e.video?"good":"warn"),badge(e.duration||"—")),el("h3","",e.title),el("p","",e.publication),button("Открыть серию",()=>{const nodes=[el("p","",e.publication),image(e.cover,"repo","docimg")];if(e.video){const v=el("video");v.src=root+e.video;v.controls=true;v.preload="metadata";nodes.push(v)}nodes.push(el("pre","",e.text),source(e.source));if(e.video)nodes.push(source(e.video));if(e.subtitles)nodes.push(source(e.subtitles));showDetail(e.title,...nodes)}),source(e.source)))):empty("Серии не найдены."))}draw();add(view,el("h2","subhead","Журнал публикаций (снимок из репозитория)"),el("pre","",data.publication_log))}
function bible(){title("Визуальная библия","Только действующий канон, оригинальные образы и документированные альтернативы. Не подменяем утверждённые файлы.");add(view,grid(data.branding.map(p=>card(image(p),source(p)))),...data.bible.map(d=>card(el("h3","",d.title),el("pre","",d.text),source(d.path))))}
const familyOrder=["planchik","fact","iskra","bukva","buffer","econom","tick","zen"];
function familyPortrait(c,large=false){
  const n=familyOrder.indexOf(c.id);
  if(n<0)return image(c.portrait,"repo",large?"docimg":"cover");
  const block=el("div","familyPortrait"+(large?" big":""));
  block.setAttribute("role","img");
  block.setAttribute("aria-label",c.name+" · семейство Чатика");
  block.style.backgroundPosition=((n%4)*100/3)+"% "+Math.floor(n/4)*100+"%";
  return block;
}
function cast(){
 title("Персонажи","Семейство Чатика · образы 17–24. Восемь прежних вариантов сохранены в резерве. Референс показывает образ героя, движения для него готовятся отдельно.");
 const place=el("div");
 toolbar([["all","Все "+data.cast.length],["humans","Люди"],["robots","ИИ-роботы"],["animated","Анимируемые"],["static","Статичные"],["reference","Референсы"]],draw);
 view.append(place);
 function draw(){
  const arr=data.cast.filter(c=>matching(c)&&(filter==="all"||[c.group,c.asset_state].includes(filter)));
  const cards=arr.map(c=>{
   const i=familyOrder.indexOf(c.id);
   return card(familyPortrait(c),add(el("div","meta"),badge(formatStatus(c.status),type(c.status)),badge(formatStatus(c.asset_state),type(c.asset_state)),i>=0?badge("Образ "+(i+17)):null),el("h3","",c.name),el("div","eyebrow",c.role),el("p","",c.summary),
    button("Паспорт",()=>showDetail(c.name,familyPortrait(c,true),el("p","",c.role+" · "+formatStatus(c.status)),el("pre","",i<0?c.text:c.summary+"\nСемейство Чатика · "+(i+17)+". Изображение в исходном паспорте относится к резерву."),el("p","","Голос: "+(c.voice||"нет подтверждения")),source(c.page))),source(c.page));
  });
  place.replaceChildren(el("div","statusline","Персонажей · "+arr.length),cards.length?grid(cards):empty("Персонажи не найдены."));
  const old=arr.filter(c=>familyOrder.includes(c.id));
  if(old.length){
    const fold=el("details","clipgroup castReserve");
    add(fold,el("summary","","Запасные образы · "+old.length),grid(old.map(c=>card(image(c.portrait),el("h3","",c.name),badge("Резерв")))));
    place.append(fold);
  }
 }
 draw();
}
function motion(){title("Библиотека анимаций","Заготовки движений из отдельных манифестов. Готовый клип, прототип карточки и предложенное движение не равнозначны. Только ready-клипы считаются готовыми; отсутствие файла отмечается.");const list=moveList();add(view,add(el("div","counts"),metric(countClip("ready"),"Готовые клипы","motion"),metric(countClip("prototype"),"Прототипы","motion"),metric(countClip("proposed"),"Предложенные","motion"),metric(list.length,"Персонажей учтено","motion")));if(!list.length){view.append(empty("Манифесты движения пока не найдены. Обновите после работы агентов."));return}const place=el("div");toolbar([["all","Все клипы"],["ready","Готовые"],["prototype","Прототипы"],["proposed","Предложенные"],...list.map(c=>[c.id,c.name])],draw);view.append(place);function draw(){const groups=list.map(c=>({...c,visible:(c.clips||[]).filter(x=>matching({name:c.name,...x})&&(filter==="all"||filter===c.id||filter===x.status))})).filter(c=>c.visible.length);place.replaceChildren(...groups.map(c=>{const group=el("details","clipgroup");group.open=filter!=="all"||["chatik","vera","pasha"].includes(c.id);const sum=el("summary","",c.name+" · "+c.visible.length+" клипов · "+(c.rig?.id||"риг не подтверждён"));const gallery=link(c.folder+"/preview.html","center","Интерактивное превью группы ↗");const cards=c.visible.map(x=>{const q=x.preview;let path=x.sprite?.file||(typeof q==="string"?q:q?.sprite||q?.path||q?.image);if(q?.startsWith?.("preview.html#chatik."))path="previews/"+x.id+".png";const spr=path&&/\.png$/i.test(path)?image(c.folder+"/"+path,"center","preview-strip"):null;return card(add(el("div","meta"),badge(formatStatus(x.status),type(x.status)),badge(String(x.frames||"—")+" кадров")),el("h3","",x.label||x.action||x.id),spr,el("p","",(x.startPosture||"—")+" → "+(x.endPosture||"—")),el("div","small",x.id),x.status!=="proposed"?button("Подробности",()=>{const a=el("a","","Открыть анимационное превью ↗");a.href=center+c.folder+"/"+(q?.includes?.(".html")?q:"preview.html");a.target="_blank";a.rel="noopener";showDetail(x.label||x.id,el("pre","",JSON.stringify(x,null,2)),spr?image(c.folder+"/"+path,"center","docimg"):null,a)}):null)});return add(group,sum,gallery,grid(cards))}));if(!groups.length)place.append(empty("Нет клипов по фильтру."))}draw()}
function audio(){title("Звук и озвучка","Оригинальные материалы локальной медиатеки. Прослушивание только по явному нажатию. Права и повторное использование — по манифесту; без скачивания сторонних треков.");const docs=allExt("audio","audio_engine","sound");const m=docs.find(x=>Array.isArray(x.data?.entries));if(m){const entries=m.data.entries,place=el("div");toolbar([["all","Все аудио"],...Array.from(new Set(entries.map(x=>x.type).filter(Boolean))).map(x=>[x,x])],draw);view.append(place);function draw(){const arr=entries.filter(x=>matching(x)&&(filter==="all"||filter===x.type));place.replaceChildren(grid(arr.map(x=>{const c=card(add(el("div","meta"),badge(x.type||"аудио"),badge(x.rights?.status||"Права неизвестны","warn")),el("h3","",x.id),el("p","",[x.character_id,x.voice,x.role,x.episode].filter(Boolean).join(" · ")),el("div","small",x.reuse?.reason||x.reuse?.status||"Повторное использование не подтверждено"));if(x.preview?.allowed===true){c.append(button("Прослушать",()=>{const player=el("audio");player.controls=true;player.preload="none";player.src="/audio/"+encodeURIComponent(x.id);c.append(player)}))};return c})));if(!arr.length)place.append(empty("Нет аудио по фильтру."))}draw();view.append(source(m.path,"center"))}else view.append(empty("Манифест звуков ещё не получен; доступен подтверждённый голосовой каст ниже."));add(view,el("h2","subhead","Голосовой каст"),grid(data.voices.map(x=>card(el("h3","",x.name),el("p","",x.voice||"Голос не указан")))))}
function docSection(d,kind="center"){return card(el("h3","",d.path.split("/").pop()),el("pre","",JSON.stringify(d.data,null,2)),source(d.path,kind))}
function qa(){title("Сборка и QA","Существующие проектные JSON, мастера, превью и результаты проверок. Интерфейс не запускает рендер и не присваивает статус готовности без отчёта.");const docs=allExt("pipeline","production","qa");if(docs.length){for(const d of docs){const val=d.data;if(Array.isArray(val.checks))view.append(card(el("h3","",val.episode_id||d.path),badge(val.status||"unknown",type(val.status)),el("p","",val.render_performed?"Проверен фактический лист из трёх кадров; новый полный ролик не рендерился.":"Новый рендер не выполнялся."),...((val.artifacts||[]).map(a=>a.kind==="actual-motion-studio-tiny-silent-sheet"?card(el("h3","","Проверенные кадры: 0, 60, 150"),image("integration-qa/"+a.path,"center","docimg"),source("integration-qa/"+a.path,"center")):card(el("h3","",a.kind),badge(a.status,type(a.status)),source(a.path)))),...val.checks.map(c=>add(el("div","row"),el("strong","",c.id||c.message),badge(c.status,type(c.status)),el("div","small",c.message))),source(d.path,"center")));else view.append(docSection(d))}}else view.append(empty("Новых отчётов QA пока нет."));add(view,el("h2","subhead","Артефакты Motion Studio"),add(el("div","list"),...data.artifacts.map(a=>add(el("div","row"),add(el("div"),el("strong","",a.name),el("div","small",a.group+" · "+Math.round(a.size/1024)+" КБ")),source(a.file)))));}
function context(){title("Контекст и оптимизация","Машиночитаемые каталоги и компактные выборки. Числа экономии не показываются до подтверждённого измерения.");const docs=allExt("context");if(!docs.length){view.append(empty("Context Engine ещё не передал отчёты."));return}for(const d of docs){if(Array.isArray(d.data.stages)){view.append(card(el("h3","","Каталог стадий"),...d.data.stages.map(s=>add(el("div","row"),el("strong","",s.title||s.name||s.id||s.key),el("div","small",s.description||s.summary||""))),source(d.path,"center")));const detail=el("details");add(detail,el("summary","","Полный JSON каталога"),el("pre","",JSON.stringify(d.data,null,2)));view.append(detail)}else view.append(docSection(d))}}
const pages={lottie:lottiePage,home,stories,episodes,bible,cast,motion,audio,qa,context,youtube};
function render(){releaseLottie();view.replaceChildren();$("crumb").textContent=tabs.find(t=>t[0]===cur)?.[2]||"";$("nav").querySelectorAll("button").forEach(b=>{b.classList.toggle("active",b.dataset.page===cur);b.setAttribute("aria-current",b.dataset.page===cur?"page":"false")});pages[cur]();if(cur==="home")ytHome();}
function go(name){cur=name;query="";filter="all";location.hash=name;render();window.scrollTo(0,0)}
async function load(){ytCache=null;const b=$("refresh");b.disabled=true;b.textContent="Обновление…";try{const r=await fetch("/api/index",{cache:"no-store"});if(!r.ok)throw Error(r.status);data=await r.json();$("source").textContent="Локальный checkout NeuroOffice · revision "+data.source_revision+" · индекс обновлён "+new Date().toLocaleTimeString("ru-RU")+" · без изменений источников";render()}catch(e){view.replaceChildren(empty("Не удалось прочитать каталог: "+e.message))}finally{b.disabled=false;b.textContent="↻ Обновить данные"}}
for(const [id,i,t] of tabs){const b=add(el("button"),el("span","ico",i),el("span","",t));b.dataset.page=id;b.onclick=()=>go(id);$("nav").append(b)}
$("refresh").onclick=load;$("close").onclick=()=>$("detail").close();window.addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(pages[h]&&cur!==h&&data.stories){cur=h;query="";filter="all";render()}});if(pages[location.hash.slice(1)])cur=location.hash.slice(1);load();

// YouTube tab: stored snapshots only. No collection trigger, no provider keys.
const ytNum=n=>typeof n==="number"?n.toLocaleString("ru-RU"):"—";
const ytTime=s=>s?new Date(s).toLocaleString("ru-RU",{timeZone:"Europe/Moscow",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+" МСК":"—";
function ytGraph(rows,field,caption){
 const box=el("div","yt-chart"), points=rows.map(x=>x[field]), values=points.filter(x=>typeof x==="number");
 add(box,el("h3","",caption));
 if(values.length<2){box.append(empty("Недостаточно сопоставимых измерений"));return box}
 const ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 720 220");svg.setAttribute("role","img");svg.setAttribute("aria-label",caption);
 let min=Math.min(...values,0),max=Math.max(...values,0);if(max===min)max=min+1;
 const x=i=>54+i/(points.length-1)*650,y=v=>12+(max-v)/(max-min)*170;
 const node=(t,a)=>{let n=document.createElementNS(ns,t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));svg.append(n);return n};
 for(let i=0;i<5;i++){const v=min+(max-min)*i/4;node("line",{x1:54,x2:704,y1:y(v),y2:y(v),stroke:"#31414b","stroke-width":1});node("text",{x:48,y:y(v)+5,"text-anchor":"end",fill:"#9bb2ba","font-size":11}).textContent=ytNum(Math.round(v))}
 if(field==="delta_views"){const cy=y(0),bw=Math.max(1,Math.min(28,650/points.length*.72));points.forEach((v,i)=>{if(typeof v==="number"){const r=node("rect",{x:x(i)-bw/2,y:Math.min(cy,y(v)),width:bw,height:Math.max(1,Math.abs(cy-y(v))),fill:v<0?"#ff917d":"#68e8c8"});const t=document.createElementNS(ns,"title");t.textContent=ytTime(rows[i].at)+": "+ytNum(v);r.append(t)}})}
 else {let path="",active=false;points.forEach((v,i)=>{if(typeof v==="number"){path+=(active?" L":" M")+x(i)+" "+y(v);active=true}else active=false});node("path",{d:path,fill:"none",stroke:"#68e8c8","stroke-width":2.6});}
 node("text",{x:54,y:206,fill:"#9bb2ba","font-size":11}).textContent=ytTime(rows[0].at);node("text",{x:704,y:206,"text-anchor":"end",fill:"#9bb2ba","font-size":11}).textContent=ytTime(rows.at(-1).at);
 box.append(svg);return box
}
let ytGeneration=0,ytDays=7;
async function youtube(){
 const epoch=++ytGeneration;
 title("YouTube / Аналитика","Нейроофис · @neuro_office. Используются существующие сборы Media Control Center. Обновление только перечитывает локальные снимки, не запускает Google API.");
 const shell=el("div","yt-shell"),wait=empty("Читаем локальные снимки…");view.append(shell);shell.append(wait);
 try{
 const d=await ytData();if(epoch!==ytGeneration||cur!=="youtube")return;
 shell.replaceChildren();
 const status=d.status==="ok"?"Актуальный снимок":d.status==="stale"?"Устаревшие данные (>2 ч)":"Нет данных";
 add(shell,add(el("div","yt-controls"),badge(status,d.status==="ok"?"good":"warn"),button("↻ Перечитать данные",ytReload),el("span","small","Последний сбор: "+ytTime(d.latest?.at))));
 if(!d.latest){shell.append(empty(d.reason||"Нет измерений."));return}
 const latest=d.latest,nums=el("div","counts");
 for(const [field,label] of [["views","Просмотры видео"],["likes","Лайки"],["comments","Комментарии"],["followers","Подписчики канала"]]){
  const m=add(el("div","metric"),el("strong","",ytNum(latest[field])),el("span","",label));nums.append(m);
 }
 add(shell,nums,el("p","small","Просмотры, лайки и комментарии — сумма публикаций, измеренных в конкретном сборе. Покрытие "+latest.covered+"/"+latest.expected+"; подписчики — показатель канала, не сумма. Данные YouTube могут быть округлены. «—» означает отсутствие измерения."));
 const f=el("div","yt-controls"),chart=el("div");for(let n of [7,14,30]){const b=button(n+" дней",()=>{ytDays=n;draw()});b.dataset.days=n;f.append(b)}
 add(shell,f,chart);
 function draw(){f.querySelectorAll("button").forEach(b=>b.classList.toggle("active",Number(b.dataset.days)===ytDays));const start=new Date(latest.at).getTime()-ytDays*864e5,rows=d.runs.filter(x=>new Date(x.at).getTime()>=start&&new Date(x.at).getTime()<=new Date(latest.at).getTime());chart.replaceChildren(el("p","small","Фактическое окно: "+ytTime(rows[0]?.at)+" — "+ytTime(rows.at(-1)?.at)+" · "+rows.length+" сборов"),ytGraph(rows,"views","Накопительные просмотры"),ytGraph(rows,"delta_views","Изменение просмотров между сопоставимыми сборами"),el("p","small","Оранжевые столбцы — отрицательные корректировки YouTube. Разрыв — нет сопоставимой суммы или изменился состав публикаций."))}
 draw();
 shell.append(el("h2","subhead","Библиотека видео · "+d.videos.length));
 const videos=d.videos.map(v=>{const c=card();if(v.thumbnail){const im=el("img","cover yt-thumb");im.src=v.thumbnail;im.alt="Обложка "+v.title;im.loading="lazy";im.referrerPolicy="no-referrer";im.onerror=()=>im.replaceWith(empty("Обложка недоступна"));c.append(im)}else c.append(empty("Обложка не сохранена"));const a=el("a","","Открыть на YouTube ↗");a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";add(c,el("h3","",v.title),el("p","small","Опубликовано "+ytTime(v.published_at)),add(el("div","meta"),badge("Просмотры "+ytNum(v.measurement?.views)),badge("Лайки "+ytNum(v.measurement?.likes)),badge("Комментарии "+ytNum(v.measurement?.comments))),el("p","small","Снимок: "+ytTime(v.measurement?.at)),a);return c});shell.append(grid(videos));
 const logs=el("details");logs.open=true;add(logs,el("summary","","Сборы · "+d.runs.length),...d.runs.slice(-30).reverse().map(z=>add(el("div","row yt-run"),el("strong","",ytTime(z.at)),badge(z.status,z.status==="ok"?"good":"warn"),el("span","",z.covered+"/"+z.expected+" видео · "+ytNum(z.views)+" просмотров"),el("span",z.delta_views<0?"yt-neg":"",z.delta_views===null?"—":(z.delta_views>0?"+":"")+ytNum(z.delta_views)))));shell.append(logs)
 }catch(e){if(epoch===ytGeneration&&cur==="youtube")shell.replaceChildren(empty("Локальные снимки недоступны. Повторите чтение кнопкой обновления."),button("Повторить",ytReload))}
}

let ytHomeGeneration=0;
function ytData(){if(!ytCache)ytCache=fetch("/api/youtube",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("YouTube data unavailable");return r.json()});return ytCache}
function ytReload(){ytCache=null;render()}
async function ytHome(){
 const epoch=++ytHomeGeneration;
 const box=el("section","yt-home"), heading=add(el("div","yt-home-head"),add(el("div"),el("div","eyebrow","СТАТИСТИКА КАНАЛА"),el("h2","","YouTube · Нейроофис")),button("Вся аналитика →",()=>go("youtube")));
 const content=el("div","yt-home-content");add(box,heading,content);content.append(empty("Читаем последний сохранённый сбор…"));const before=view.querySelector("h2.subhead");if(before)view.insertBefore(box,before);else view.append(box);
 try{const d=await ytData();if(epoch!==ytHomeGeneration||cur!=="home"||!box.isConnected)return;
  if(!d.latest){content.replaceChildren(empty(d.reason||"Снимков пока нет."),button("Перечитать данные",ytReload));return}
  const last=d.latest,meta=add(el("div","yt-home-meta"),badge(d.status==="stale"?"Устаревший снимок":"Последний снимок",d.status==="ok"?"good":"warn"),el("span","small",ytTime(last.at)+" · "+last.covered+"/"+last.expected+" видео"));
  const metrics=el("div","counts");for(const [f,label] of [["views","Просмотры"],["likes","Лайки"],["comments","Комментарии"],["followers","Подписчики"]])metrics.append(add(el("div","metric"),el("strong","",ytNum(last[f])),el("span","",label)));
  const trend=d.runs.filter(x=>x.views!==null).slice(-24),mini=el("div","yt-home-trend");
  if(trend.length>=2){
   const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),a=trend.map(x=>x.views),lo=Math.min(...a),hi=Math.max(...a),range=Math.max(1,hi-lo);
   svg.setAttribute("viewBox","0 0 300 52");svg.setAttribute("role","img");svg.setAttribute("aria-label","Накопительные просмотры по последним сопоставимым сборам");
   const line=document.createElementNS(ns,"polyline");line.setAttribute("points",a.map((v,i)=>(4+i*292/(a.length-1))+","+(48-44*(v-lo)/range)).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke","#68e8c8");line.setAttribute("stroke-width","2");svg.append(line);
   add(mini,add(el("div"),el("strong","","Последние "+trend.length+" сборов"),el("div","small","Накопительные просмотры · "+ytTime(trend[0].at)+" — "+ytTime(trend.at(-1).at))),svg);
  }else mini.append(el("p","small","Недостаточно измерений для графика."));
  content.replaceChildren(meta,metrics,mini,el("p","small","Источник: сохранённые снимки MCC. Обновление не запускает новый сбор Google API."));
 }catch(e){if(epoch===ytHomeGeneration&&cur==="home"&&box.isConnected)content.replaceChildren(empty("Локальные данные YouTube сейчас недоступны."),button("Перечитать данные",ytReload))}
}
